// HomeScreen — modelled on the reference home screen, simplified so
// anyone can use it at a glance:
//   indigo hero  : settings, big balance with hide/show eye, exchange-rate card
//   brand card   : sky-blue patterned card with our 2Rays Remit logo
//   two actions  : Send and Top Up (big circles, big labels)
//   activity     : last three transactions in plain words
// Motion: sections fade/rise in one after another, the balance counts up, the
// logo floats gently. All motion is skipped when the OS "reduce motion" is on.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, StatusBar, Animated, Platform } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import QuickActions from '../components/QuickActions';
import TransactionRow from '../components/TransactionRow';
import BrandCard from '../components/BrandCard';
import RateCard from '../components/RateCard';
import WIcon from '../components/Icon';
import { EyeIcon, EyeOffIcon } from '../components/EyeIcon';
import { FadeIn, useReduceMotion } from '../components/Motion';
import { useStore } from '../store';
import { fonts } from '../theme';
import useExchangeRate from '../lib/useExchangeRate';
import { fmtGmd, fmtUsd } from '../lib/format';

const HERO = '#4F40E2';

// Animates a number from 0 up to `target` (and between later values).
function useCountUp(target, duration = 900) {
  const reduce = useReduceMotion();
  const anim = useRef(new Animated.Value(0)).current;
  const [value, setValue] = useState(0);

  useEffect(() => {
    const id = anim.addListener(({ value: v }) => setValue(v));
    return () => anim.removeListener(id);
  }, [anim]);

  useEffect(() => {
    if (reduce) {
      anim.setValue(target);
      return;
    }
    Animated.timing(anim, { toValue: target, duration, useNativeDriver: false }).start();
  }, [target, reduce, duration, anim]);

  return value;
}

export default function HomeScreen() {
  const nav = useNavigation();
  const { state, dispatch } = useStore();
  const { rate } = useExchangeRate();
  const validRate = Number(rate) > 0 ? Number(rate) : 74.75;
  const recent = state.txs.slice(0, 3);
  const hidden = state.hideBalance;

  // Light status-bar icons only while this indigo screen is focused; restore dark
  // icons when leaving, otherwise they vanish on the white screens that follow.
  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle('light-content');
      if (Platform.OS === 'android') StatusBar.setBackgroundColor(HERO);
      return () => {
        StatusBar.setBarStyle('dark-content');
        if (Platform.OS === 'android') StatusBar.setBackgroundColor('#FFFFFF');
      };
    }, [])
  );

  const usdValue = useCountUp(state.balance / validRate);
  const gmdValue = useCountUp(state.balance);
  // fmtUsd adds the "$", fmtGmd adds the "D " — don't add them again.
  const usdText = hidden ? '$•••••' : fmtUsd(usdValue);
  const gmdText = hidden ? 'D •••••' : fmtGmd(gmdValue);

  return (
    <SafeAreaView edges={['top', 'right', 'bottom', 'left']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} bounces={false}>
        <View style={styles.hero}>
          <Pressable
            onPress={() => nav.navigate('Settings')}
            hitSlop={8}
            style={styles.gear}
            accessibilityRole="button"
            accessibilityLabel="Settings"
          >
            <WIcon name="settings" size={30} color="#FFFFFF" />
          </Pressable>

          <FadeIn delay={40}>
            <Text style={styles.caption}>Your money</Text>
            <View style={styles.balanceRow}>
              <Text style={styles.balance} accessibilityLabel={hidden ? 'Balance hidden' : `Balance ${usdText} US dollars`}>
                {usdText} <Text style={styles.currency}>USD</Text>
              </Text>
              <Pressable
                style={styles.eye}
                onPress={() => dispatch({ type: 'TOGGLE_HIDE' })}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}
              >
                {hidden ? <EyeOffIcon size={30} color="#FFFFFF" /> : <EyeIcon size={30} color="#FFFFFF" />}
              </Pressable>
            </View>
          </FadeIn>

          <FadeIn delay={140}>
            <RateCard rate={validRate} gmdText={gmdText} style={styles.rateCard} />
          </FadeIn>
        </View>

        <View style={styles.cardZone}>
          <View style={styles.cardZoneWhite} />
          <BrandCard style={styles.brandCard} />
        </View>

        <View style={styles.body}>
          <FadeIn delay={260}>
            <QuickActions onAction={(key) => nav.navigate(key === 'send' ? 'SendMoney' : 'TopUp')} />
          </FadeIn>

          <FadeIn delay={360}>
            <View style={styles.activityHead}>
              <Text style={styles.sectionTitle}>Recent activity</Text>
              <Pressable
                onPress={() => nav.navigate('History')}
                accessibilityRole="button"
                accessibilityLabel="See all activity"
                hitSlop={10}
                style={styles.seeAllBtn}
              >
                <Text style={styles.seeAll}>See all</Text>
              </Pressable>
            </View>
          </FadeIn>

          {recent.length === 0 ? (
            <FadeIn delay={420}>
              <Text style={styles.empty}>Nothing here yet. Tap Send to send money home.</Text>
            </FadeIn>
          ) : (
            recent.map((tx, i) => (
              <FadeIn key={tx.id} delay={420 + i * 90}>
                <TransactionRow
                  tx={tx}
                  compact
                  onPress={() => nav.navigate('TransactionDetail', { transactionId: tx.id })}
                />
                {i < recent.length - 1 ? <View style={styles.line} /> : null}
              </FadeIn>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: HERO },
  scroll: { flexGrow: 1 },
  hero: { backgroundColor: HERO, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 22 },
  gear: { width: 48, height: 48, alignItems: 'flex-start', justifyContent: 'center' },
  caption: { fontFamily: fonts.bold, fontSize: 16, color: '#D6D3FA', textAlign: 'center', marginTop: 2 },
  balanceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  balance: { fontFamily: fonts.black, fontSize: 46, color: '#FFFFFF' },
  currency: { fontFamily: fonts.bold, fontSize: 22, color: '#D6D3FA' },
  eye: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginLeft: 6 },
  rateCard: { marginTop: 16 },
  // The brand card straddles the indigo hero and the white body, like the
  // reference: indigo behind its top half, white (with rounded top) behind its bottom.
  cardZone: { backgroundColor: HERO, paddingHorizontal: 20, paddingBottom: 4 },
  cardZoneWhite: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '58%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
  },
  brandCard: {},
  body: { backgroundColor: '#FFFFFF', flexGrow: 1, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 28 },
  activityHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 4,
  },
  sectionTitle: { fontFamily: fonts.black, color: '#14275E', fontSize: 21 },
  seeAllBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  seeAll: { fontFamily: fonts.bold, color: '#5B4DE8', fontSize: 17 },
  empty: { fontFamily: fonts.regular, color: '#46506B', fontSize: 17, lineHeight: 24, paddingVertical: 16 },
  line: { height: 1, backgroundColor: '#EFF2F6' },
});
