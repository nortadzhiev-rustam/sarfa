import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { ActionSheetIOS, Alert, Linking, Platform } from 'react-native';
import ReceiptReader from '../../modules/receipt-reader/src/ReceiptReaderModule';
import { today } from '@/lib/format';
import type { Lang } from '@/lib/lang';
import { parseReceipt, toRows, type ReceiptGuess } from '@/lib/receipt';
import { STRINGS } from '@/lib/strings';
import { useData } from '@/store/useData';

/**
 * Receipts are read on the phone by the app's own native module (Vision on iOS, ML Kit on
 * Android), which Expo Go and web don't have.
 */
export const SCAN_AVAILABLE = ReceiptReader != null;

const strings = () => STRINGS[useData.getState().lang].scan;

/**
 * Languages Vision reads first. Receipts here are mostly Russian; Uzbek and English ones are in
 * Latin letters, so those app languages put English first.
 */
const LANGUAGES: Record<Lang, string[]> = {
  ru: ['ru-RU', 'en-US'],
  tg: ['ru-RU', 'en-US'],
  uz: ['en-US', 'ru-RU'],
  en: ['en-US', 'ru-RU'],
};

/** Camera or photo library: an action sheet on iOS, a dialog on Android. */
function chooseSource(): Promise<'camera' | 'library' | null> {
  const s = strings();
  const cancel = STRINGS[useData.getState().lang].common.cancel;
  return new Promise((resolve) => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [s.camera, s.library, cancel], cancelButtonIndex: 2 },
        (i) => resolve(i === 0 ? 'camera' : i === 1 ? 'library' : null),
      );
      return;
    }
    Alert.alert(
      s.button,
      undefined,
      [
        { text: cancel, style: 'cancel', onPress: () => resolve(null) },
        { text: s.library, onPress: () => resolve('library') },
        { text: s.camera, onPress: () => resolve('camera') },
      ],
      { cancelable: true, onDismiss: () => resolve(null) },
    );
  });
}

/** Asks for the camera; when it was refused for good, offers the phone's settings. */
async function cameraAllowed(): Promise<boolean> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (permission.granted) return true;
  const s = strings();
  if (!permission.canAskAgain) {
    Alert.alert(s.noCamera, s.noCameraText, [
      { text: STRINGS[useData.getState().lang].common.cancel, style: 'cancel' },
      { text: s.openSettings, onPress: () => Linking.openSettings() },
    ]);
  }
  return false;
}

/**
 * Lets the person photograph a receipt or pick a photo of one. Resolves to the photo's file in
 * the cache, or null when they cancelled.
 */
export async function pickReceiptPhoto(): Promise<string | null> {
  const source = await chooseSource();
  if (!source) return null;
  // The receipt is read as taken: the system crop is square on iOS and would cut a long receipt.
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
  try {
    if (source === 'camera' && !(await cameraAllowed())) return null;
    const result =
      source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    return result.canceled ? null : (result.assets[0]?.uri ?? null);
  } catch {
    // No camera (the iOS Simulator) or the picker failed.
    Alert.alert(strings().failed, strings().noPhoto);
    return null;
  }
}

/** Reads the receipt in the photo on the phone: its total, shop, date and expense category. */
export async function readReceipt(uri: string): Promise<ReceiptGuess> {
  if (!ReceiptReader) throw new Error('Receipt scanning needs the app’s native module');
  const { lang, categories, overrides } = useData.getState();
  const lines = await ReceiptReader.recognizeText(uri, LANGUAGES[lang]);
  return parseReceipt(toRows(lines), categories, overrides, today());
}

/** Deletes a receipt photo the picker copied into the cache; the photo itself is never kept. */
export function discardPhoto(uri: string) {
  if (!uri.startsWith(Paths.cache.uri) && !uri.includes('/ImagePicker/')) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // The system clears the cache in time.
  }
}
