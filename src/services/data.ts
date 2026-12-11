import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Alert, Platform } from 'react-native';
import { repo } from '@/db/repo';
import { BackupError, makeBackup, parseBackup, toCsv } from '@/lib/backup';
import { fullDate, toDateKey, today } from '@/lib/format';
import { STRINGS } from '@/lib/strings';
import { useData } from '@/store/useData';

/** Exporting and restoring need the phone's share sheet and files, which web doesn't give. */
export const FILES_AVAILABLE = Platform.OS !== 'web';

const strings = () => STRINGS[useData.getState().lang];

function database() {
  const db = useData.getState().db;
  if (!db) throw new Error('Database is not ready');
  return db;
}

/** Writes `text` to a file in the cache and opens the share sheet for it. */
async function share(name: string, text: string, mimeType: string, title: string) {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  await file.write(text);
  // iOS reads the type from the extension; given a type it would append a second one.
  await Sharing.shareAsync(file.uri, Platform.OS === 'android' ? { mimeType, dialogTitle: title } : {});
}

/** All records as a CSV file, shared to Files, Excel, Telegram… */
export async function exportCsv() {
  const { categories, lang } = useData.getState();
  const records = await repo.allRecords(database());
  await share(`sarfa-${today()}.csv`, toCsv(records, categories, lang), 'text/csv', strings().data.exportCsv);
}

/** Everything on the phone as one JSON file, to keep or to move to a new phone. */
export async function saveBackup() {
  const backup = makeBackup(await repo.backupData(database()));
  await share(`sarfa-backup-${today()}.json`, JSON.stringify(backup), 'application/json', strings().data.backup);
}

/** Picks a backup file, asks before replacing everything, and restores it. */
export async function restoreFromFile() {
  const s = strings();
  const picked = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (picked.canceled || !picked.assets[0]) return;

  let backup;
  try {
    backup = parseBackup(await new File(picked.assets[0].uri).text());
  } catch (error) {
    if (error instanceof BackupError && error.reason === 'newer') Alert.alert(s.data.newerFile, s.data.newerText);
    else Alert.alert(s.data.invalidFile, s.data.invalidText);
    return;
  }

  const lang = useData.getState().lang;
  const date = fullDate(toDateKey(new Date(backup.exportedAt)), lang);
  Alert.alert(s.data.restoreTitle, s.data.restoreText(s.recordCount(backup.records.length), date), [
    { text: s.common.cancel, style: 'cancel' },
    {
      text: s.data.restoreButton,
      style: 'destructive',
      onPress: async () => {
        try {
          await useData.getState().restoreBackup(backup);
          Alert.alert(strings().data.restored);
        } catch {
          Alert.alert(s.data.failed, s.data.failedText);
        }
      },
    },
  ]);
}
