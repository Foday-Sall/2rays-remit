// Web only: load the app's fonts, and make Alert.alert work (React Native Web ignores it).
import { Alert } from 'react-native';
import * as Font from 'expo-font';
import { colors } from '../../../src/theme';
import { el, sheet } from './dom';

Font.loadAsync({
  GTWalsheimRegular: require('../../../assets/fonts/GTWalsheimRegular.ttf'),
  GTWalsheimBold: require('../../../assets/fonts/GTWalsheimBold.ttf'),
  GTWalsheimBlack: require('../../../assets/fonts/GTWalsheimBlack.ttf'),
}).catch(() => {});

Alert.alert = (title, message, buttons, options) => {
  const list = buttons?.length ? buttons : [{ text: 'OK' }];
  const nodes = [el('h2', 'margin:0 0 8px;font:700 19px GTWalsheimBold,sans-serif;text-align:center', title)];
  if (message) nodes.push(el('p', 'margin:0 0 14px;color:#6B7280;font:15px/1.45 GTWalsheimRegular,sans-serif;text-align:center', message));
  let close = () => {};
  const pick = (button) => { close(); button?.onPress?.(); };
  for (const button of list) {
    const quiet = button.style === 'cancel';
    const node = el('button', `width:100%;height:48px;border:0;border-radius:24px;margin-top:8px;cursor:pointer;font:700 16px GTWalsheimBold,sans-serif;background:${quiet ? '#EEF1F8' : button.style === 'destructive' ? colors.brandRed : colors.blue};color:${quiet ? '#101938' : '#fff'}`, button.text);
    node.onclick = () => pick(button);
    nodes.push(node);
  }
  const cancel = list.find((b) => b.style === 'cancel');
  close = sheet(nodes, options?.cancelable === false ? undefined : () => pick(cancel), { center: true });
};

// Sign-in and the API know this site by one address, so the www one hands over to it.
if (window.location.hostname === 'www.2raysremit.com') window.location.replace(window.location.href.replace('//www.', '//'));
