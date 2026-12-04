// HomeScreen — compact, modern and easy to read at a glance.
// Design rules (mobile-app-ui-design skill): 4 text sizes (40 / 20 / 16 / 13),
// 2 weights, 8-pt spacing grid, one accent colour, soft brand-tinted shadows,
// primary actions in the thumb zone (floating dock at the bottom).
//   hero      : greeting + settings, total balance with hide/show, exchange-rate pill
//   brand card: slim patterned card with the 2Rays Remit logo
//   activity  : last three transactions in one rounded card
//   dock      : Send money / Top up
// Motion (transform + opacity only): staggered fade-up, balance count-up, floating
// logo. Everything is skipped when the OS "reduce motion" setting is on.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, StatusBar, Animated } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import TransactionRow from '../components/TransactionRow';
import BrandCard from '../components/BrandCard';
import RateCard from '../components/RateCard';
import ActionDock, { DOCK_HEIGHT } from '../components/ActionDock';
import RecentRecipients from '../components/RecentRecipients';
import WIcon from '../components/Icon';
import { EyeIcon, EyeOffIcon } from '../components/EyeIcon';
import { FadeIn, useReduceMotion } from '../components/Motion';
import { useStore } from '../store';
import { fonts } from '../theme';
import useExchangeRate from '../lib/useExchangeRate';
import { fmtGmd, fmtUsd } from '../lib/format';

const HERO = '#4F40E2';
const SOFT = '#D6D3FA';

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

function greeting(name) {
  const h = new Date().getHours();
  const part = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const first = String(name || '').trim().split(/\s+/)[0];
  return { part, first };
}

export default function HomeScreen() {
  const nav = useNavigation();
  const { state, dispatch } = useStore();
  const { rate } = useExchangeRate();
  const validRate = Number(rate) > 0 ? Number(rate) : 74.75;
  const recent = state.txs.slice(0, 3);
  const hidden = state.hideBalance;
  const { part, first } = greeting(state.profile?.name);

  // Light status-bar icons only while this indigo screen is focused; restore dark
  // icons when leaving, otherwise they vanish on the white screens that follow.
  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle('light-content');
      return () => StatusBar.setBarStyle('dark-content');
    }, [])
  );

  const usdValue = useCountUp(state.balance / validRate);
  const gmdValue = useCountUp(state.balance);
  // fmtUsd adds the "$", fmtGmd adds the "D " — don't add them again.
  const usdText = hidden ? '$•••••' : fmtUsd(usdValue);
  const gmdText = hidden ? 'D •••••' : fmtGmd(gmdValue);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: DOCK_HEIGHT + 56 }]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.hero}>
          <View style={styles.topRow}>
            <View style={styles.hello}>
              <Text style={styles.helloSmall}>{part}</Text>
              {first ? <Text style={styles.helloName} numberOfLines={1}>{first}</Text> : null}
            </View>
            <Pressable
              onPress={() => nav.navigate('Settings')}
              style={({ pressed }) => [styles.iconButton, pressed ? styles.pressed : null]}
              accessibilityRole="button"
              accessibilityLabel="Settings"
            >
              <WIcon name="settings" size={24} color="#FFFFFF" />
            </Pressable>
          </View>

          <FadeIn delay={40}>
            <Text style={styles.caption}>Total balance</Text>
            <View style={styles.balanceRow}>
              <Text
                style={styles.balance}
                numberOfLines={1}
                adjustsFontSizeToFit
                accessibilityLabel={hidden ? 'Balance hidden' : `Balance ${usdText} US dollars`}
              >
                {usdText}
              </Text>
              <Pressable
                style={({ pressed }) => [styles.iconButton, pressed ? styles.pressed : null]}
                onPress={() => dispatch({ type: 'TOGGLE_HIDE' })}
                accessibilityRole="button"
                accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}
              >
                {hidden ? <EyeOffIcon size={24} color="#FFFFFF" /> : <EyeIcon size={24} color="#FFFFFF" />}
              </Pressable>
            </View>
          </FadeIn>

          <FadeIn delay={140}>
            <RateCard rate={validRate} gmdText={gmdText} style={styles.rateCard} />
          </FadeIn>
        </View>

        <View style={styles.cardZone}>
          <View style={styles.cardZoneWhite} />
          <BrandCard />
        </View>

        <View style={styles.body}>
          <FadeIn delay={200}>
            <RecentRecipients txs={state.txs} onSelect={(contact) => nav.navigate('Wallets', { contact })} />
          </FadeIn>

          <FadeIn delay={260}>
            <View style={styles.activityHead}>
              <Text style={styles.sectionTitle}>Recent activity</Text>
              <Pressable
                onPress={() => nav.navigate('History')}
                accessibilityRole="button"
                accessibilityLabel="See all activity"
                style={({ pressed }) => [styles.seeAllBtn, pressed ? styles.pressed : null]}
              >
                <Text style={styles.seeAll}>See all</Text>
              </Pressable>
            </View>
          </FadeIn>

          {recent.length === 0 ? (
            <FadeIn delay={320}>
              <Text style={styles.empty}>Nothing here yet. Tap "Send money" to send money home.</Text>
            </FadeIn>
          ) : (
            <FadeIn delay={320}>
              <View style={styles.activityCard}>
                {recent.map((tx, i) => (
                  <View key={tx.id}>
                    <TransactionRow
                      tx={tx}
                      compact
                      onPress={() => nav.navigate('TransactionDetail', { transactionId: tx.id })}
                    />
                    {i < recent.length - 1 ? <View style={styles.line} /> : null}
                  </View>
                ))}
              </View>
            </FadeIn>
          )}
        </View>
      </ScrollView>

      <ActionDock onSend={() => nav.navigate('SendMoney')} onTopUp={() => nav.navigate('TopUp')} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: HERO },
  scroll: { flexGrow: 1, backgroundColor: '#FFFFFF' },
  hero: { backgroundColor: HERO, paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 },
  hello: { flex: 1, marginRight: 16 },
  helloSmall: { fontFamily: fonts.regular, fontSize: 13, color: SOFT },
  helloName: { fontFamily: fonts.bold, fontSize: 20, color: '#FFFFFF', marginTop: 2 },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  caption: { fontFamily: fonts.regular, fontSize: 13, color: SOFT, marginTop: 16 },
  balanceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  balance: { flex: 1, fontFamily: fonts.bold, fontSize: 40, lineHeight: 50, color: '#FFFFFF', marginRight: 8 },
  rateCard: { marginTop: 16 },
  // The brand card straddles the indigo hero and the white body.
  cardZone: { backgroundColor: HERO, paddingHorizontal: 24 },
  cardZoneWhite: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '55%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
  },
  body: { backgroundColor: '#FFFFFF', flexGrow: 1, paddingHorizontal: 24, paddingTop: 24 },
  activityHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, marginBottom: 8 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 20, color: '#14275E' },
  seeAllBtn: { minHeight: 44, justifyContent: 'center', paddingLeft: 16 },
  seeAll: { fontFamily: fonts.bold, fontSize: 16, color: '#5B4DE8' },
  activityCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: '#EEF1F8',
    paddingHorizontal: 16,
    shadowColor: '#4F40E2',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  empty: { fontFamily: fonts.regular, color: '#46506B', fontSize: 16, lineHeight: 24, paddingVertical: 16 },
  line: { height: 1, backgroundColor: '#EFF2F6' },
});
