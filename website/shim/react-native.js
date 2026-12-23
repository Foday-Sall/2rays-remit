export * from 'react-native-web';
// the app screens size themselves from the window; here the "window" is the phone frame
export const useWindowDimensions = () => ({ width: 390, height: 780, scale: 2, fontScale: 1 });
// react-native-svg asks for this native helper; taps on SVG shapes are not used here
export const Touchable = { Mixin: {} };
