import { router } from 'expo-router';
import { Alert } from 'react-native';
import { useI18n } from '@/i18n';
import { exportCsv, FILES_AVAILABLE, restoreFromFile, saveBackup } from '@/services/data';
import { LOCK_AVAILABLE, setLockEnabled } from '@/services/lock';
import { useData } from '@/store/useData';
import { usePro } from '@/store/usePro';

/**
 * What the Pro and data rows of Настройки show and do, shared by the iOS and Android forms.
 * A Pro feature opened without Pro leads to the Pro screen instead.
 */
export function useProSettings() {
  const { s } = useI18n();
  const pro = useData((st) => st.pro);
  const lock = useData((st) => st.lock);
  const price = usePro((st) => st.price);

  /** Runs `action` with Pro, or opens the Pro screen. Failures get one plain message. */
  const proOnly = (action: () => unknown) => () => {
    if (!useData.getState().pro) {
      router.push('/pro');
      return;
    }
    run(action);
  };
  const run = (action: () => unknown) => {
    Promise.resolve()
      .then(action)
      .catch(() => Alert.alert(s.data.failed, s.data.failedText));
  };

  return {
    pro,
    lock,
    /** "On" with Pro, otherwise the price once the store gave it */
    proDetail: pro ? s.settings.proOn : (price ?? s.settings.proMore),
    filesAvailable: FILES_AVAILABLE,
    lockAvailable: LOCK_AVAILABLE,
    openPro: () => router.push('/pro'),
    openRecurring: proOnly(() => router.push('/recurring')),
    exportCsv: proOnly(exportCsv),
    saveBackup: proOnly(saveBackup),
    /** Free: a backup made with Pro can always be brought back. */
    restore: () => run(restoreFromFile),
    /** Resolves to the lock's state afterwards, which stays off when unlocking failed. */
    setLock: async (on: boolean): Promise<boolean> => {
      if (!useData.getState().pro) {
        router.push('/pro');
        return false;
      }
      return setLockEnabled(on);
    },
  };
}
