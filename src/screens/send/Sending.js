// Sending screen: the money flies to The Gambia under the intro's sky, then the white sheet rises with the receipt.
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, BackHandler, Animated, Easing, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import BrandScene, { useScene } from '../../components/brand/BrandScene';
import MoneyFlight from '../../components/send/MoneyFlight';
import WIcon from '../../components/ui/Icon';
import PrimaryButton from '../../components/ui/PrimaryButton';
import RollingNumber from '../../components/ui/RollingNumber';
import SuccessBurst from '../../components/ui/SuccessBurst';
import { FadeIn, useReduceMotion } from '../../components/ui/Motion';
import { paymentsAreLive } from '../../services/payments';
import { colors, fonts } from '../../theme';
import { success as hapticSuccess, tap } from '../../utils/haptics';
import { fmtGmd, fmtUsd } from '../../utils/format';
import { hasRealName } from '../../utils/recipients';

const HALF_WAY = 1900;
const LANDED = 4200;

function Pulse({ children }) {
  const still = useReduceMotion();
  const beat = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return undefined;
    const loop = Animated.loop(Animated.timing(beat, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [still, beat]);
  return (
    <>
      <Animated.View style={[styles.pulse, { opacity: beat.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }), transform: [{ scale: beat.interpolate({ inputRange: [0, 1], outputRange: [0.6, 2] }) }] }]} />
      {children}
    </>
  );
}

function Step({ title, state, size }) {
  return (
    <View style={styles.step} accessible accessibilityLabel={`${title}, ${state === 'done' ? 'done' : state === 'active' ? 'in progress' : 'waiting'}`}>
      <View style={styles.stepIcon}>
        {state === 'done' ? <FadeIn><WIcon name="checkcircle" size={24} color="#62DDFB" /></FadeIn>
          : state === 'active' ? <Pulse><View style={styles.dot} /></Pulse>
            : <View style={[styles.dot, styles.dotWait]} />}
      </View>
      <Text style={[styles.stepTitle, { fontSize: size }, state === 'wait' && styles.stepWait]} numberOfLines={1}>{title}</Text>
    </View>
  );
}

export default function Sending() {
  const nav = useNavigation();
  const { contact, quote, payoutName, reference } = useRoute().params || {};
  const { width, height, unit, under, sentSheet } = useScene();
  const { bottom } = useSafeAreaInsets();
  const still = useReduceMotion();
  const [step, setStep] = useState(1); // 1 paid, 2 with the wallet, 3 done
  const done = step >= 3;
  const k = Math.min(unit, 1.45);
  const short = height < 700;
  const who = hasRealName(contact.name) ? contact.name.split(' ')[0] : contact.name;
  const wide = Math.min(width - 48, 460 * (k > 1.2 ? 1.2 : 1));
  const goHome = useCallback(() => nav.reset({ index: 0, routes: [{ name: 'Main' }] }), [nav]);

  // The money is already on its way: Android back must not return to the review
  // screen. It is ignored while sending and goes Home once the transfer is done.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (done) goHome();
        return true;
      });
      return () => sub.remove();
    }, [done, goHome])
  );

  useEffect(() => {
    const timers = [setTimeout(() => { setStep(2); tap(); }, HALF_WAY), setTimeout(() => { setStep(3); hapticSuccess(); }, LANDED)];
    return () => timers.forEach(clearTimeout);
  }, []);

  // With a live backend the wallet confirms later, so the app must not claim it arrived.
  const lastStep = paymentsAreLive ? `On its way to ${who}` : `Delivered to ${who}`;
  const receipt = [
    ['You sent', fmtUsd(quote.sendUsd)],
    ['Fee', fmtUsd(quote.feeUsd)],
    ['You paid', fmtUsd(quote.totalUsd)],
    [paymentsAreLive ? 'Going to' : 'Received in', payoutName],
    ...(reference ? [['Reference', reference]] : []),
  ];

  return (
    <View style={styles.wrap}>
      <StatusBar style="light" />
      <BrandScene from="sending" to="sent" play={done} sway ms={720} />
      {!done ? (
        <View style={[styles.stage, { paddingTop: under + 20 * unit, paddingBottom: bottom + 24 }]}>
          <FadeIn delay={still ? 0 : 120}><MoneyFlight width={Math.min(wide, height * 0.5)} ms={LANDED} /></FadeIn>
          <FadeIn delay={200} style={styles.middle}>
            <Text style={[styles.sending, { fontSize: 18 * k }]}>Sending</Text>
            <RollingNumber text={fmtGmd(quote.receiveGmd)} size={(short ? 38 : 46) * k} maxWidth={wide} color={colors.white} />
            <Text style={[styles.to, { fontSize: 16 * k }]} numberOfLines={1}>to {contact.name}</Text>
          </FadeIn>
          <View style={[styles.steps, { gap: (short ? 12 : 18) * k }]}>
            <Step size={16 * k} title={`${fmtUsd(quote.totalUsd)} payment received`} state="done" />
            <Step size={16 * k} title={`Sending to ${payoutName}`} state={step > 1 ? 'done' : 'active'} />
            <Step size={16 * k} title={lastStep} state={step > 1 ? 'active' : 'wait'} />
          </View>
        </View>
      ) : (
        <>
          <View style={[styles.hero, { top: under, height: sentSheet - under - 24 * unit }]}>
            <SuccessBurst size={(short ? 46 : 64) * k} delay={40} />
            <FadeIn delay={180} style={styles.middle}>
              <RollingNumber text={fmtGmd(quote.receiveGmd)} size={(short ? 28 : 36) * k} maxWidth={wide} color={colors.white} label={`${fmtGmd(quote.receiveGmd)} sent`} />
              <Text style={[styles.to, { fontSize: 16 * k }]} numberOfLines={1}>{paymentsAreLive ? 'on its way to' : 'sent to'} {contact.name}</Text>
            </FadeIn>
          </View>
          <View style={[styles.sheet, { height: height - sentSheet, paddingBottom: bottom + 14 }]}>
            <ScrollView style={styles.fill} contentContainerStyle={styles.receipt} showsVerticalScrollIndicator={false}>
              {receipt.map(([label, value], i) => (
                <FadeIn key={label} delay={400 + i * 60} style={[styles.row, i > 0 && styles.rowLine, { paddingVertical: (short ? 10 : 14) * k }]}>
                  <Text style={[styles.rowLabel, { fontSize: 16 * k }]}>{label}</Text>
                  <Text style={[styles.rowValue, { fontSize: 16 * k }]}>{value}</Text>
                </FadeIn>
              ))}
              <FadeIn delay={900}><Text style={[styles.thanks, { fontSize: 15 * k }]}>Thank you for choosing 2Rays Remit.</Text></FadeIn>
            </ScrollView>
            <FadeIn delay={700}><PrimaryButton label="Done" onPress={goHome} /></FadeIn>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.blue },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'space-evenly', paddingHorizontal: 24 },
  middle: { alignItems: 'center', maxWidth: '100%' },
  sending: { fontFamily: fonts.regular, color: 'rgba(255,255,255,0.85)' },
  to: { fontFamily: fonts.regular, color: 'rgba(255,255,255,0.88)', marginTop: 2 },
  steps: { alignSelf: 'center', maxWidth: '100%' },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepIcon: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  pulse: { position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: '#62DDFB' },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#62DDFB' },
  dotWait: { backgroundColor: 'rgba(255,255,255,0.3)' },
  stepTitle: { flexShrink: 1, fontFamily: fonts.bold, color: colors.white },
  stepWait: { color: 'rgba(255,255,255,0.6)' },
  hero: { position: 'absolute', left: 24, right: 24, alignItems: 'center', justifyContent: 'center' },
  sheet: { position: 'absolute', bottom: 0, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 24 },
  fill: { flex: 1 },
  receipt: { paddingBottom: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16 },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.hairline },
  rowLabel: { fontFamily: fonts.regular, color: colors.gray },
  rowValue: { flexShrink: 1, fontFamily: fonts.bold, color: colors.ink, textAlign: 'right' },
  thanks: { fontFamily: fonts.regular, color: colors.gray, marginTop: 16, textAlign: 'center' },
});
