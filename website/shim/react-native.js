export * from 'react-native-web';
// The app's screens size themselves from the window; here that is the phone frame.
export const useWindowDimensions = () => ({ width: 390, height: 780, scale: 2, fontScale: 1 });
// react-native-svg asks for this helper. Taps on drawings are not used here.
export const Touchable = { Mixin: {} };
