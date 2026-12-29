import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import RemitLogo from '../components/brand/RemitLogo';
import { colors, fonts } from '../theme';
import { useRouteName } from './route';
import SideMenu from './SideMenu';
import { useAppWindow, PHONE, LAPTOP, MENU_SCREENS, SOLO_SCREENS } from './window';

// screens with a grey background fill the whole page with it, so no grey strip shows
const GREY = ['Settings', 'Devices'];

// The app sits in the same place at every size, so resizing the window never restarts it.
export default function Frame({ children }) {
  const window = useWindowDimensions();
  const { width, height } = useAppWindow();
  const route = useRouteName();
  const wide = window.width > PHONE;
  const laptop = window.width >= LAPTOP;
  const menu = laptop && MENU_SCREENS.includes(route);
  // on a laptop these are a plain page, not a phone-shaped box
  const plain = menu || (laptop && route === 'Sending');
  return (
    <View style={[{ flex: 1 }, wide && styles.page, plain && (GREY.includes(route) ? styles.grey : styles.white)]}>
      {menu ? <SideMenu route={route} /> : laptop && !SOLO_SCREENS.includes(route) ? (
        <View style={styles.intro}>
          <RemitLogo width={72} />
          <Text style={styles.headline}>Send money home to The Gambia</Text>
          <Text style={styles.sub}>From the USA to Wave, Afrimoney, QMoney, APS, Yonna, banks and cash pickup.</Text>
        </View>
      ) : null}
      <View style={wide ? styles.stage : { flex: 1 }}>
        <View style={wide ? [styles.card, { width, height }, plain && styles.plain] : { flex: 1 }}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flexDirection: 'row', backgroundColor: colors.bg },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { overflow: 'hidden', borderRadius: 28, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  // signed in on a laptop: a plain page, not a phone-shaped box
  plain: { borderWidth: 0, borderRadius: 0 },
  white: { backgroundColor: colors.white },
  grey: { backgroundColor: colors.bg },
  intro: { flex: 1, justifyContent: 'center', paddingHorizontal: 64, maxWidth: 620 },
  headline: { fontFamily: fonts.black, fontSize: 44, lineHeight: 50, color: colors.ink, marginTop: 24 },
  sub: { fontFamily: fonts.regular, fontSize: 18, lineHeight: 26, color: colors.gray, marginTop: 14 },
});
