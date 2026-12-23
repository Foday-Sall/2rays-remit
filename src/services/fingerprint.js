// Fingerprint (or Face ID) is a shortcut for the PIN, never a replacement: the PIN always works.
import * as LocalAuthentication from 'expo-local-authentication';

export async function canUseFingerprint() {
  try {
    return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
  } catch (e) {
    return false;
  }
}

export async function askFingerprint(promptMessage) {
  try {
    // no device-passcode fallback: whoever knows the phone's code must still know the 2Rays PIN
    const result = await LocalAuthentication.authenticateAsync({ promptMessage, cancelLabel: 'Use PIN', disableDeviceFallback: true });
    return result.success;
  } catch (e) {
    return false;
  }
}
