// Welcome: brand moment + the device-transfer Lottie extracted from the
// Wave APK (phone-to-phone money animation), then Get started / Log in.
import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import LottieView from 'lottie-react-native';
import Logo from '../components/Logo';
import PrimaryButton from '../components/PrimaryButton';
import { colors, fonts } from '../theme';

export default function Welcome() {
  const nav = useNavigation();
  return (
    <View style={styles.wrap}>
      <ScrollView contentContainerStyle={styles.scroll} bounces={false}>
        <View style={styles.logoWrap}>
          <Logo width={160} />
        </View>
        <Text style={styles.headline}>Money from{'\n'}The Gambia to the USA</Text>
        <Text style={styles.sub}>
          Register with your US number, set a 4-digit PIN and send dalasi{'\n'}
          straight to the people who matter.
        </Text>
        <LottieView
          source={require('../../assets/lottie/device_transfer.json')}
          autoPlay
          loop
          style={styles.lottie}
        />
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton label="Get started" onPress={() => nav.navigate('Register')} style={styles.btn} />
        <Text
          style={styles.login}
          onPress={() => nav.navigate('Unlock')}
          accessibilityRole="button"
          accessibilityLabel="Log in with PIN"
        >
          I already have an account
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.white },
  scroll: { alignItems: 'center', paddingTop: 56 },
  logoWrap: { marginTop: 12 },
  headline: {
    fontFamily: fonts.black,
    fontSize: 28,
    color: colors.ink,
    textAlign: 'center',
    lineHeight: 35,
    marginTop: 22,
  },
  sub: {
    fontFamily: fonts.regular,
    fontSize: 14.5,
    color: colors.grayBlue,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 12,
    paddingHorizontal: 30,
  },
  lottie: { width: 250, height: 130, marginTop: 18 },
  footer: { padding: 24 },
  btn: { width: '100%' },
  login: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.blue,
    textAlign: 'center',
    marginTop: 18,
  },
});
