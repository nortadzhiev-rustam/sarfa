import * as LocalAuthentication from 'expo-local-authentication';
import { Alert, Platform } from 'react-native';
import { STRINGS } from '@/lib/strings';
import { useData } from '@/store/useData';

/** Face ID, Touch ID, a fingerprint or the passcode; web has none of them. */
export const LOCK_AVAILABLE = Platform.OS !== 'web';

/** Asks for Face ID, a fingerprint or the passcode. The system falls back to the passcode. */
export async function authenticate(promptMessage: string): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: STRINGS[useData.getState().lang].common.cancel,
    });
    return result.success;
  } catch {
    return false;
  }
}

/**
 * Turns the app lock on after the person proves they can unlock it, so nobody locks themselves
 * out; turning it off needs nothing, since the app is already open. Returns the new state.
 */
export async function setLockEnabled(on: boolean): Promise<boolean> {
  const { setLock, lang } = useData.getState();
  const s = STRINGS[lang].lock;
  if (!on) {
    await setLock(false);
    return false;
  }
  const level = await LocalAuthentication.getEnrolledLevelAsync().catch(() => LocalAuthentication.SecurityLevel.NONE);
  if (level === LocalAuthentication.SecurityLevel.NONE) {
    Alert.alert(s.noPasscode, s.noPasscodeText);
    return false;
  }
  if (!(await authenticate(s.confirm))) return false;
  await setLock(true);
  return true;
}
