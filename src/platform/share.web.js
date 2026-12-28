// Phone browsers have a share sheet; many computer browsers do not, so the text is copied there.
import { Alert } from 'react-native';

export async function shareText(message) {
  try {
    if (navigator.share) return await navigator.share({ text: message });
    await navigator.clipboard.writeText(message);
    Alert.alert('Copied', 'The receipt is copied. Paste it wherever you like.');
  } catch (e) {
    // closing the share sheet is not an error
    if (e?.name !== 'AbortError') Alert.alert('Could not share', 'Your browser did not allow it.');
  }
}
