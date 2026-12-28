// Phones use the whole window. On a laptop, desktop or tablet browser the app is a centred
// column of phone size, so screens measure the column and not the window.
import { useWindowDimensions } from 'react-native';

export const WIDE = 600;
export const COLUMN = { width: 430, height: 932 };

export function useAppWindow() {
  const window = useWindowDimensions();
  if (window.width <= WIDE) return window;
  return { ...window, width: COLUMN.width, height: Math.min(window.height - 32, COLUMN.height) };
}
