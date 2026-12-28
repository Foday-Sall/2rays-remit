// The phone's share sheet. The web version is share.web.js.
import { Share } from 'react-native';

export const shareText = (message) => Share.share({ message });
