// Screens measure the column they are in, not the window.
import { useWindowDimensions } from 'react-native';
import { useRouteName } from '../../../src/platform/route';

export const PHONE = 600;
export const WIDE = 700; // tablets and up get the wide layouts and the side menu
export const LAPTOP = 1000;
export const SIDE = 240;
// On a tablet the menu shows only its icons.
export const menuWidth = (width) => (width >= LAPTOP ? SIDE : width >= WIDE ? 84 : 0);
// Screens that show the side menu.
export const MENU_SCREENS = ['Main', 'SendMoney', 'Wallets', 'Amount', 'ConfirmSend', 'History', 'TransactionDetail', 'Settings', 'Devices', 'ResetPin', 'VerifyIdentity', 'CloseAccount'];
const WIDE_SCREENS = ['Main', 'Wallets', 'Amount', 'ConfirmSend', 'History', 'Settings'];
export const SIGN_IN = ['Welcome', 'Register'];
// Screens shown alone in the middle, without the headline beside them.
export const SOLO_SCREENS = ['Splash', 'ForgotPin', 'EnterPin', 'CreatePin', 'ConfirmPin', 'Unlock', 'Sending', 'Legal'];
const PIN_SCREENS = ['ForgotPin', 'EnterPin', 'CreatePin', 'ConfirmPin', 'Unlock'];

export function useAppWindow() {
  const window = useWindowDimensions();
  const route = useRouteName();
  if (window.width <= PHONE) return window;
  const height = window.height - 32;
  if (PIN_SCREENS.includes(route)) return { ...window, width: 430, height: Math.min(height, 680), big: true };
  if (window.width >= WIDE) {
    // The opening animation and sign in fill the whole screen.
    if (route === 'Splash' || SIGN_IN.includes(route)) return window;
    if (WIDE_SCREENS.includes(route)) return { ...window, width: window.width - menuWidth(window.width) };
    if (MENU_SCREENS.includes(route)) return { ...window, width: 520, big: true, menu: true };
  }
  if (window.width < LAPTOP) return { ...window, width: Math.min(window.width - 32, 560), height, big: true };
  if (route === 'Legal') return { ...window, width: 720, height };
  return { ...window, width: 430, height: Math.min(height, 932) };
}
