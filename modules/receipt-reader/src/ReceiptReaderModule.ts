import { NativeModule, requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

/** One line of text found in a photo, with its box (origin top left, any unit). */
export interface TextLine {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

declare class ReceiptReaderModule extends NativeModule<{}> {
  /**
   * Reads the text of the image at `uri` on the device: Vision on iOS, ML Kit on Android.
   * `languages` are BCP 47 tags in order of preference, such as "ru-RU"; iOS skips ones it can't read.
   */
  recognizeText(uri: string, languages: string[]): Promise<TextLine[]>;
}

/** Null in Expo Go and on web, which don't have this app's native code. */
export default Platform.OS === 'web' ? null : requireOptionalNativeModule<ReceiptReaderModule>('ReceiptReader');
