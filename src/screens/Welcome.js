import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SvgXml } from 'react-native-svg';
import RemitLogo from '../components/RemitLogo';
import { colors, fonts } from '../theme';
import transferArt from '../lib/custom/transfer_arrows_coins_stars';

export default function Welcome() {
  const nav = useNavigation();
  return (
    <View style={styles.wrap}>
      <ScrollView contentContainerStyle={styles.scroll} bounces={false} showsVerticalScrollIndicator={false}>
        <RemitLogo width={164} height={182} style={styles.logo} />
        <Text style={styles.headline}>Fast, reliable transfers{`\n`}from the USA to The Gambia</Text>
        <Text style={styles.sub}>Register with your US number, set a 4-digit PIN,{`\n`}and send dalasi straight to the people who matter.</Text>
        <SvgXml xml={transferArt} width={360} height={195} style={styles.transferArt} accessibilityLabel="Transfer from the USA to The Gambia" accessible />
      </ScrollView>
      <View style={styles.footer}>
        <Pressable style={({ pressed }) => [styles.button, pressed && styles.pressed]} onPress={() => nav.navigate('Register')} accessibilityRole="button" accessibilityLabel="Get started">
          <Text style={styles.buttonText}>Get started</Text>
        </Pressable>
        <Pressable onPress={() => nav.navigate('Unlock')} accessibilityRole="button" accessibilityLabel="I already have an account">
          <Text style={styles.login}>I already have an account</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.white },
  scroll: { alignItems: 'center', paddingTop: 70, paddingBottom: 12 },
  logo: { marginBottom: 28 },
  headline: { maxWidth: 700, paddingHorizontal: 26, fontFamily: fonts.black, fontSize: 30, lineHeight: 38, color: '#12224E', textAlign: 'center' },
  sub: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: '#4E5564', textAlign: 'center', marginTop: 22, paddingHorizontal: 28 },
  transferArt: { marginTop: 28 },
  footer: { paddingHorizontal: 34, paddingBottom: 28, paddingTop: 12 },
  button: { height: 64, borderRadius: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: '#2638DB', shadowColor: '#2638DB', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 7 }, elevation: 5 },
  buttonText: { fontFamily: fonts.bold, fontSize: 20, color: colors.white },
  login: { fontFamily: fonts.bold, fontSize: 16, color: '#142B96', textAlign: 'center', marginTop: 23 },
  pressed: { opacity: 0.8 },
});
