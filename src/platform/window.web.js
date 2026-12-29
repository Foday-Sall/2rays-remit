// Phones use the whole window. A tablet shows one wider centred column. A laptop gets a side menu
// after sign-in and a wide Home. Screens measure the column they are in, not the window.
import { useWindowDimensions } from 'react-native';
import { useRouteName } from './route';

export const PHONE = 600;
export const LAPTOP = 1000;
export const SIDE = 240;
// Screens that show the side menu on a laptop. Sign-in, PIN and the sending animation do not.
export const MENU_SCREENS = ['Main', 'SendMoney', 'Wallets', 'Amount', 'ConfirmSend', 'Bank', 'History', 'TransactionDetail', 'Settings', 'Devices'];

export function useAppWindow() {
  const window = useWindowDimensions();
  const route = useRouteName();
  if (window.width <= PHONE) return window;
  const height = window.height - 32;
  if (window.width < LAPTOP) return { ...window, width: Math.min(window.width - 32, 560), height };
  if (route === 'Main') return { ...window, width: Math.min(window.width - SIDE - 32, 800), height: window.height, laptop: true };
  if (MENU_SCREENS.includes(route)) return { ...window, width: 520, height: window.height };
  return { ...window, width: 430, height: Math.min(height, 932) };
}
