// Phones use the whole window. A tablet shows one wider centred column. A laptop gets a side menu
// after sign-in and a wide Home. Screens measure the column they are in, not the window.
import { useWindowDimensions } from 'react-native';
import { useRouteName } from '../../../src/platform/route';

export const PHONE = 600;
export const LAPTOP = 1000;
export const SIDE = 240;
// Screens that show the side menu on a laptop. Sign-in, PIN and the sending animation do not.
export const MENU_SCREENS = ['Main', 'SendMoney', 'Wallets', 'Amount', 'ConfirmSend', 'Bank', 'History', 'TransactionDetail', 'Settings', 'Devices', 'ResetPin'];
// Screens shown alone in the middle, without the headline beside them.
export const SOLO_SCREENS = ['Splash', 'ForgotPin', 'EnterPin', 'CreatePin', 'ConfirmPin', 'Unlock', 'Sending', 'Legal'];
const PIN_SCREENS = ['ForgotPin', 'EnterPin', 'CreatePin', 'ConfirmPin', 'Unlock'];

export function useAppWindow() {
  const window = useWindowDimensions();
  const route = useRouteName();
  if (window.width <= PHONE) return window;
  const height = window.height - 32;
  if (PIN_SCREENS.includes(route)) return { ...window, width: 430, height: Math.min(height, 680), big: true };
  if (window.width < LAPTOP) return { ...window, width: Math.min(window.width - 32, 560), height, big: true };
  if (route === 'Main') return { ...window, width: window.width - SIDE, height: window.height, laptop: true };
  if (MENU_SCREENS.includes(route)) return { ...window, width: 520, height: window.height, big: true, menu: true };
  if (route === 'Legal') return { ...window, width: 720, height };
  return { ...window, width: 430, height: Math.min(height, 932) };
}
