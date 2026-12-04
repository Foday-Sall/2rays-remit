// Sending screen — the "animation stuff" learned from Wave: two real
// Lottie animations extracted from the Wave APK.
// 1) flight loading (plane + clouds) while the transfer "processes"
// 2) device_transfer (phone-to-phone delivery)
// then a final success state with the green check.
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, BackHandler } from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import LottieView from 'lottie-react-native';
import Logo from '../components/Logo';
import WIcon from '../components/Icon';
import PrimaryButton from '../components/PrimaryButton';
import SuccessBurst from '../components/SuccessBurst';
import { colors, fonts, FEE_GMD } from '../theme';
import { success as hapticSuccess } from '../lib/haptics';
import { fmtGmd } from '../lib/format';

function SummaryRow({ label, value }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

export default function Sending() {
  const nav = useNavigation();
  const route = useRoute();
  const { contact, amount, wallet, bank, reference } = route.params || {};
  const [stage, setStage] = useState('loading'); // loading -> delivering -> done
  const lottie2 = useRef(null);
  const destination = contact?.country || (contact?.city === 'The Gambia' ? 'The Gambia' : 'the USA');
  const handover = wallet
    ? `Handing over to their ${wallet.name} wallet`
    : bank
      ? `Handing over to ${bank.name}`
      : 'Handing over to their 2Rays wallet';

  // The money is already on its way: Android back must not return to the review
  // screen. It is ignored while sending and goes Home once the transfer is done.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (stage === 'done') nav.reset({ index: 0, routes: [{ name: 'Main' }] });
        return true;
      });
      return () => sub.remove();
    }, [stage, nav])
  );

  useEffect(() => {
    const t1 = setTimeout(() => setStage('delivering'), 1500);
    return () => clearTimeout(t1);
  }, []);

  useEffect(() => {
    if (stage === 'done') hapticSuccess();
  }, [stage]);

  useEffect(() => {
    if (stage === 'delivering') {
      const t2 = setTimeout(() => setStage('done'), 3400);
      lottie2.current?.play();
      return () => clearTimeout(t2);
    }
  }, [stage]);

  return (
    <View style={styles.wrap}>
      {stage !== 'done' ? <Logo width={110} style={styles.logo} /> : null}

      {stage === 'loading' ? (
        <View style={styles.stage}>
          <LottieView
            source={require('../../assets/lottie/flight_loading.json')}
            autoPlay
            loop
            style={styles.lottieWide}
          />
          <Text style={styles.statusText}>Sending to {contact.name}…</Text>
          <Text style={styles.statusSub}>{fmtGmd(amount)} on its way to {destination}</Text>
        </View>
      ) : null}

      {stage === 'delivering' ? (
        <View style={styles.stage}>
          <LottieView
            ref={lottie2}
            source={require('../../assets/lottie/device_transfer.json')}
            autoPlay
            style={styles.lottieWide}
          />
          <Text style={styles.statusText}>Transfer in flight</Text>
          <Text style={styles.statusSub}>{handover}</Text>
        </View>
      ) : null}

      {stage === 'done' ? (
        <View style={styles.doneStage}>
          <SuccessBurst />
          <Text style={styles.doneAmount}>{fmtGmd(amount)} sent</Text>
          <Text style={styles.doneTo}>to {contact.name}</Text>
          <View style={styles.summary}>
            <SummaryRow label="Transfer fee" value={fmtGmd(FEE_GMD)} />
            <SummaryRow label="Total taken" value={fmtGmd(amount + FEE_GMD)} />
            <SummaryRow label="Arrives in" value={destination} />
            {reference ? <SummaryRow label="Reference" value={reference} /> : null}
          </View>
          <Text style={styles.thanks}>Thank you for choosing 2Rays Remit.</Text>
          <PrimaryButton
            label="Done"
            onPress={() => nav.reset({ index: 0, routes: [{ name: 'Main' }] })}
            style={styles.doneBtn}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  doneStage: { alignItems: 'center', width: '100%', maxWidth: 420 },
  summary: { width: '100%', backgroundColor: '#F5F9FF', borderRadius: 20, borderCurve: 'continuous', padding: 16, gap: 12, marginTop: 24 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16 },
  summaryLabel: { fontFamily: fonts.regular, fontSize: 16, color: colors.grayBlue },
  summaryValue: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink, flexShrink: 1, textAlign: 'right' },
  thanks: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray, marginTop: 24, textAlign: 'center' },
  wrap: { flex: 1, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', padding: 24 },
  logo: { marginBottom: 26 },
  stage: { alignItems: 'center' },
  lottieWide: { width: 230, height: 130 },
  statusText: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink, marginTop: 10 },
  statusSub: { fontFamily: fonts.regular, fontSize: 16, color: colors.grayBlue, marginTop: 6 },
  checkCircle: { marginBottom: 12 },
  doneAmount: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink, marginTop: 8 },
  doneTo: { fontFamily: fonts.bold, fontSize: 16, color: colors.grayBlue, marginTop: 4 },
  doneSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: 10 },
  doneBtn: { alignSelf: 'stretch', marginTop: 30 },
});
