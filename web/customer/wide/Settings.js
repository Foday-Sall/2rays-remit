import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import WIcon from '../../../src/components/ui/Icon';
import { PressScale } from '../../../src/components/ui/Motion';
import useSettings, { APP_VERSION, showLimits, soon } from '../../../src/screens/account/useSettings';
import { colors, fonts } from '../../../src/theme';
import { WidePage, Columns, Card } from './parts';

function Row({ icon, label, note, first, onPress }) {
  return (
    <PressScale onPress={onPress} accessibilityLabel={`${label}, ${note}`} style={[styles.row, !first && styles.line]}>
      <WIcon name={icon} size={26} color={colors.ink} />
      <View style={styles.words}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.note}>{note}</Text>
      </View>
    </PressScale>
  );
}

function Group({ title, children }) {
  return (
    <View style={styles.group}>
      <Text style={styles.title}>{title}</Text>
      <Card style={styles.card}>{children}</Card>
    </View>
  );
}

export default function Settings() {
  const nav = useNavigation();
  const { logout } = useSettings();
  const link = (label, onPress) => <Text style={styles.link} accessibilityRole="link" onPress={onPress}>{label}</Text>;
  return (
    <WidePage title="Settings" grey>
      <Columns>
        <View>
          <Group title="Security">
            <Row first icon="assignment" label="Verify your identity" note="With your driver's license, passport or state ID" onPress={() => nav.navigate('VerifyIdentity')} />
            <Row icon="smartphone" label="Your connected devices" note="See where you are signed in" onPress={() => nav.navigate('Devices')} />
            <Row icon="security" label="Reset secret code" note="Choose a new 6-digit code" onPress={() => nav.navigate('ResetPin')} />
          </Group>
          <Card style={styles.card}><Row first icon="logout" label="Log out" note="Your transfers stay safe in your account" onPress={logout} /></Card>
        </View>
        <View>
          <Group title="Support">
            <Row first icon="call" label="Contact support" note="Get help from 2Rays" onPress={soon('2Rays support', 'Support chat is coming soon.')} />
            <Row icon="assignment" label="Check limits" note="How much you can send" onPress={showLimits} />
          </Group>
          <Group title="Share">
            <Row first icon="share" label="Invite a friend to join 2Rays Remit" note="Tell someone about the app" onPress={soon('Invite a friend', 'Invitations are coming soon.')} />
            <Row icon="sparkle" label="Redeem promo code" note="Use a code you were given" onPress={soon('Promo codes', 'Promo codes are coming soon.')} />
          </Group>
        </View>
      </Columns>
      <View style={styles.footer}>
        <Text style={styles.version}>Version {APP_VERSION}</Text>
        {link('Terms & Conditions', () => nav.navigate('Legal', { doc: 'terms' }))}
        {link('Privacy Policy', () => nav.navigate('Legal', { doc: 'privacy' }))}
        {link('Delete my 2Rays Remit account', () => nav.navigate('CloseAccount'))}
      </View>
    </WidePage>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: 24 },
  title: { fontFamily: fonts.bold, fontSize: 16, color: colors.grayBlue, marginLeft: 4, marginBottom: 10 },
  card: { paddingVertical: 4, paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingVertical: 16 },
  line: { borderTopWidth: 1, borderTopColor: colors.hairline },
  words: { flex: 1 },
  label: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  note: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19, color: colors.grayBlue, marginTop: 3 },
  footer: { flexDirection: 'row', flexWrap: 'wrap', gap: 24, marginTop: 8, paddingHorizontal: 4 },
  version: { flexGrow: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.grayBlue },
  link: { fontFamily: fonts.regular, fontSize: 15, color: colors.grayBlue },
});
