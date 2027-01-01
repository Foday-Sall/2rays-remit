import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import RemitLogo from '../../../src/components/brand/RemitLogo';
import { colors, fonts } from '../../../src/theme';
import { useRouteName } from '../../../src/platform/route';
import SideMenu from './SideMenu';
import OpenInBrowser from './OpenInBrowser';
import { isInApp } from './inApp';
import { useAppWindow, PHONE, WIDE, LAPTOP, MENU_SCREENS, SIGN_IN, SOLO_SCREENS } from '../../../src/platform/window';

// These have a grey background, so the whole page gets it.
const GREY = ['Settings', 'Devices', 'History', 'TransactionDetail', 'VerifyIdentity', 'CloseAccount'];

const IN_APP = typeof navigator !== 'undefined' && isInApp(navigator.userAgent || '', navigator.standalone);

// The app sits in the same place at every size, so resizing the window never restarts it.
export default function Frame({ children }) {
  const window = useWindowDimensions();
  const { width, height } = useAppWindow();
  const route = useRouteName();
  const wide = window.width > PHONE;
  const laptop = window.width >= LAPTOP;
  const menu = window.width >= WIDE && MENU_SCREENS.includes(route);
  const signIn = window.width >= WIDE && SIGN_IN.includes(route);
  const opening = window.width >= WIDE && route === 'Splash';
  // These are a plain page, not a phone-shaped box.
  const plain = menu || signIn || opening || (laptop && route === 'Sending');
  if (IN_APP) return <OpenInBrowser />;
  return (
    <View style={[{ flex: 1 }, wide && styles.page, plain && (GREY.includes(route) ? styles.grey : styles.white)]}>
      {menu ? <SideMenu route={route} /> : laptop && !signIn && !opening && !SOLO_SCREENS.includes(route) ? (
        <View role="complementary" style={styles.intro}>
          <RemitLogo width={72} />
          <Text style={styles.sub}>From the USA to Wave, Afrimoney, QMoney, APS, Yonna, banks and cash pickup.</Text>
        </View>
      ) : null}
      <View role="main" style={wide ? styles.stage : { flex: 1 }}>
        <View style={wide ? [styles.card, { width, height }, plain && styles.plain] : { flex: 1 }}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flexDirection: 'row', backgroundColor: colors.bg },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { overflow: 'hidden', borderRadius: 28, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  plain: { borderWidth: 0, borderRadius: 0 },
  white: { backgroundColor: colors.white },
  grey: { backgroundColor: colors.bg },
  intro: { flex: 1, justifyContent: 'center', paddingHorizontal: 64, maxWidth: 620 },
  sub: { fontFamily: fonts.regular, fontSize: 18, lineHeight: 26, color: colors.gray, marginTop: 14 },
});
