// Some phones have no motor, and a missed buzz must never break a tap.
import * as Haptics from 'expo-haptics';

function run(fn) {
  try {
    const result = fn();
    if (result && typeof result.catch === 'function') result.catch(() => {});
  } catch (e) {
    /* ignore */
  }
}

export const tap = () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
export const success = () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
export const failure = () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
