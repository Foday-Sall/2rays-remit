import React from 'react';
import { View, Text, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import WIcon from '../components/ui/Icon';
import RemitLogo from '../components/brand/RemitLogo';
import { colors, fonts } from '../theme';
import { navRef, useRouteName } from './route';
import { useAppWindow, PHONE, LAPTOP, SIDE, MENU_SCREENS } from './window';

const MENU = [
  { to: 'Main', label: 'Home', icon: 'bank', on: ['Main'] },
  { to: 'SendMoney', label: 'Send money', icon: 'sendplane', on: ['SendMoney', 'Wallets', 'Amount', 'ConfirmSend', 'Bank'] },
  { to: 'History', label: 'History', icon: 'checkcircle', on: ['History', 'TransactionDetail'] },
  { to: 'Settings', label: 'Settings', icon: 'settings', on: ['Settings', 'Devices'] },
];

function SideMenu({ route }) {
  return (
    <View style={styles.side}>
      <View style={styles.brand}><RemitLogo width={40} /><Text style={styles.name}>2Rays Remit</Text></View>
      {MENU.map((item) => {
        const here = item.on.includes(route);
        return (
          <Pressable key={item.to} onPress={() => navRef.navigate(item.to)} accessibilityRole="link" aria-current={here ? 'page' : undefined}
            style={({ hovered }) => [styles.item, hovered && styles.hover, here && styles.here]}>
            <WIcon name={item.icon} size={20} color={here ? colors.white : colors.ink} />
            <Text style={[styles.label, here && styles.labelHere]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// The app sits in the same place at every size, so resizing the window never restarts it.
export default function Frame({ children }) {
  const window = useWindowDimensions();
  const { width, height } = useAppWindow();
  const route = useRouteName();
  const wide = window.width > PHONE;
  const laptop = window.width >= LAPTOP;
  const menu = laptop && MENU_SCREENS.includes(route);
  return (
    <View style={[{ flex: 1 }, wide && styles.page]}>
      {menu ? <SideMenu route={route} /> : laptop ? (
        <View style={styles.intro}>
          <RemitLogo width={72} />
          <Text style={styles.headline}>Send money home to The Gambia</Text>
          <Text style={styles.sub}>From the USA to Wave, Afrimoney, QMoney, APS, Yonna and banks.</Text>
        </View>
      ) : null}
      <View style={wide ? styles.stage : { flex: 1 }}>
        <View style={wide ? [styles.card, { width, height }] : { flex: 1 }}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flexDirection: 'row', backgroundColor: colors.bg },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { overflow: 'hidden', borderRadius: 28, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  side: { width: SIDE, paddingHorizontal: 16, paddingVertical: 24, gap: 6, backgroundColor: colors.white, borderRightWidth: 1, borderRightColor: colors.border },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, marginBottom: 18 },
  name: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  item: { height: 48, borderRadius: 14, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  hover: { backgroundColor: colors.bg },
  here: { backgroundColor: colors.blue },
  label: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  labelHere: { color: colors.white },
  intro: { flex: 1, justifyContent: 'center', paddingHorizontal: 64, maxWidth: 620 },
  headline: { fontFamily: fonts.black, fontSize: 44, lineHeight: 50, color: colors.ink, marginTop: 24 },
  sub: { fontFamily: fonts.regular, fontSize: 18, lineHeight: 26, color: colors.gray, marginTop: 14 },
});
