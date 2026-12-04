// Cash out to bank — real Gambian bank logos extracted from the Wave APK
// (Ecobank, Orabank, Access Bank, Megabank). Demo withdrawal: D 1,000.
import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Page, FadeIn } from '../components/Motion';
import { SvgXml } from 'react-native-svg';
import WIcon from '../components/Icon';
import { useStore } from '../store';
import { colors, fonts } from '../theme';
import { BANKS } from '../lib/contacts';
import { BANK_LOGOS } from '../lib/providers';

export default function Bank() {
  const nav = useNavigation();
  const { state, dispatch } = useStore();

  const withdraw = (bank) => {
    if (state.balance < 1000) {
      Alert.alert('Not enough balance', 'You need at least D 1,000 to withdraw.');
      return;
    }
    Alert.alert(
      'Confirm withdrawal',
      `Demo: D 1,000 will be withdrawn to your ${bank.name} account.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Withdraw D 1,000',
          onPress: () => {
            const tx = {
              id: 'tx' + Date.now(),
              type: 'bank',
              title: `${bank.name} withdrawal`,
              provider: 'Bank',
              amount: -1000,
              date: new Date().toISOString(),
            };
            dispatch({ type: 'ADD_TX', tx, delta: -1000 });
            nav.goBack();
          },
        },
      ]
    );
  };

  return (
    <Page edges={['top', 'right', 'bottom', 'left']} bg={colors.white}>
      <FadeIn style={{ flex: 1 }}><ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Pressable style={styles.back} onPress={() => nav.goBack()} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }} accessibilityLabel="Back">
            <WIcon name="back" size={24} color={colors.ink} />
          </Pressable>
          <Text style={styles.title}>Cash out to bank</Text>
        </View>
        <Text style={styles.sub}>Move dalasi from your 2Rays balance to a Gambian bank account.</Text>

        {BANKS.map((b) => (
          <Pressable
            key={b.id}
            style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}
            android_ripple={{ color: '#E4EDFB', borderless: false }}
            onPress={() => withdraw(b)}
            accessibilityRole="button"
            accessibilityLabel={`Withdraw to ${b.name}`}
          >
            <View style={styles.logoWrap}>
              <SvgXml xml={BANK_LOGOS[b.svg]} width={90} height={34} />
            </View>
            <View style={styles.mid}>
              <Text style={styles.cardTitle}>{b.name}</Text>
              <Text style={styles.cardSub}>{b.note}</Text>
            </View>
            <WIcon name="chevron" size={22} color={colors.grayBlue} />
          </Pressable>
        ))}
      </ScrollView></FadeIn>
    </Page>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  scroll: { paddingHorizontal: 20, paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 12 },
  back: { marginRight: 12 },
  title: { fontFamily: fonts.black, fontSize: 24, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue, lineHeight: 20, marginBottom: 18 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    minHeight: 88,
    overflow: 'hidden',
  },
  cardPressed: { opacity: 0.8 },
  logoWrap: {
    width: 96,
    height: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mid: { flex: 1, marginLeft: 14, marginRight: 8 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  cardSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: 3 },
});
