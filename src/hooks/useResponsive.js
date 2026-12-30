import { useAppWindow } from '../platform/window';

export const MAX_CONTENT_WIDTH = 480;
const BASE_WIDTH = 390;
const BASE_HEIGHT = 800;

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export default function useResponsive() {
  const { width, height, fontScale } = useAppWindow();
  const shortSide = Math.min(width, height);
  const isLandscape = width > height;
  const isTablet = shortSide >= 600;
  const isShort = height < 700;
  const widthScale = clamp(width / BASE_WIDTH, 0.88, 1.15);
  const heightScale = clamp(height / BASE_HEIGHT, 0.8, 1.1);
  // Text and controls grow with the screen: gently on phones, more on tablets.
  const ui = isTablet ? clamp(Math.min(width / 600, height / 900), 1.15, 1.45) : clamp(Math.min(width / 390, height / 844), 0.9, 1.1);
  return {
    ui,
    width,
    height,
    fontScale,
    isTablet,
    isLandscape,
    isShort,
    compact: isShort || isLandscape,
    contentWidth: Math.min(width - 40, MAX_CONTENT_WIDTH),
    size: (n) => Math.round(n * widthScale),
    vsize: (n) => Math.round(n * heightScale),
  };
}
