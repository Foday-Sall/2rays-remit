// What the Settings rows do.
import { Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useStore } from '../../store';
import { fmtUsd } from '../../utils/money';
import { fetchLimits } from '../../services/send/limits';

export const APP_VERSION = '1.5.0';

export const soon = (title, message) => () => Alert.alert(title, message);

export const showLimits = async () => {
  const now = await fetchLimits().catch(() => null);
  Alert.alert('Your limits', now
    ? `Each transfer: up to ${fmtUsd(now.maxUsd)}\nIn 24 hours: up to ${fmtUsd(now.dailyUsd)}\nIn 30 days: up to ${fmtUsd(now.monthlyUsd)}\n\nYou can send ${fmtUsd(now.leftUsd)} right now.`
    : 'Could not load your limits. Check your connection and try again.');
};

export default function useSettings() {
  const nav = useNavigation();
  const { state, dispatch } = useStore();

  const logout = () => {
    Alert.alert('Log out?', 'Your transfers stay safe in your account. Sign in again to see them.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          dispatch({ type: 'LOGOUT' });
          nav.reset({ index: 0, routes: [{ name: 'Welcome' }] });
        },
      },
    ]);
  };

  return { profile: state.profile, logout };
}
