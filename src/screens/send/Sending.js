import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, BackHandler } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import SendMark from '../../components/send/SendMark';
import ProviderLogo from '../../components/brand/ProviderLogo';
import WIcon from '../../components/ui/Icon';
import PrimaryButton from '../../components/ui/PrimaryButton';
import { FadeIn } from '../../components/ui/Motion';
import useReduceMotion from '../../hooks/useReduceMotion';
import { transferStatus } from '../../services/send/transfers';
import { colors, fonts } from '../../theme';
import { success as hapticSuccess } from '../../utils/haptics';
import { fmtGmd, fmtUsd } from '../../utils/money';
import { BANK_LOGOS } from '../../utils/providers';
import { hasRealName } from '../../utils/recipients';

const SENDING_MS = 1800;
const CHECK_FIRST = 4000; // then a little longer each time, up to
const CHECK_SLOWEST = 30000;
const GREEN = '#17914E';
const RED = '#C2410C';

// Each step is a third of the row, with half a line on both sides of its circle, so the words sit right under it.
function Step({ title, state, before, last }) {
  return (
    <View style={styles.step} accessibilityLabel={`${title}, ${state === 'done' ? 'done' : state === 'now' ? 'in progress' : 'waiting'}`}>
      <View style={styles.stepTop}>
        <View style={[styles.bar, styles.barIn, before === 'done' && styles.barDone, !before && styles.barNone]} />
        <View style={[styles.dot, state === 'done' && styles.dotDone, state === 'now' && styles.dotNow]}>
          {state === 'done' ? <WIcon name="checkcircle" size={26} color={GREEN} /> : null}
        </View>
        <View style={[styles.bar, styles.barOut, state === 'done' && styles.barDone, last && styles.barNone]} />
      </View>
      <Text style={[styles.stepTitle, state === 'wait' && styles.stepWait]}>{title}</Text>
    </View>
  );
}

export default function Sending() {
  const nav = useNavigation();
  const { contact, wallet, bank, quote, payoutName, reference, transferId } = useRoute().params || {};
  const still = useReduceMotion();
  const { top, bottom } = useSafeAreaInsets();
  const [sent, setSent] = useState(false);
  const [status, setStatus] = useState('On its way');
  const lost = !quote || !contact; // the page was opened or refreshed without a transfer
  const goHome = useCallback(() => nav.reset({ index: 0, routes: [{ name: 'Main' }] }), [nav]);

  // The money is already on its way: Android back must not return to the review screen.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (sent) goHome();
        return true;
      });
      return () => sub.remove();
    }, [sent, goHome])
  );

  useEffect(() => {
    if (lost) { goHome(); return undefined; }
    const timer = setTimeout(() => { setSent(true); hapticSuccess(); }, still ? 0 : SENDING_MS);
    return () => clearTimeout(timer);
  }, []);

  // "Arrived" is only ever shown when our server says the money was delivered.
  useEffect(() => {
    if (!transferId || status !== 'On its way') return undefined;
    let timer;
    let open = true;
    const check = (wait) => {
      timer = setTimeout(async () => {
        const now = await transferStatus(transferId).catch(() => null);
        if (!open) return;
        if (now) setStatus(now.label);
        check(Math.min(wait * 1.3, CHECK_SLOWEST));
      }, wait);
    };
    check(CHECK_FIRST);
    return () => { open = false; clearTimeout(timer); };
  }, [transferId, status]);
  if (lost) return null;

  const failed = status === 'Refund on the way' || status === 'Refunded';
  const arrived = sent && status === 'Completed';
  // a phone number stays on one line
  const who = hasRealName(contact.name) ? contact.name.split(' ')[0] : contact.name.replace(/ /g, '\u00a0');
  const xml = wallet?.svg || (bank && BANK_LOGOS[bank.svg]);
  const title = failed ? 'We could not deliver it' : sent ? fmtGmd(quote.receiveGmd) : 'Sending';
  const under = failed ? (status === 'Refunded' ? 'Your money has been refunded.' : 'Your money is being refunded.') : `${sent ? (arrived ? 'sent to' : 'on its way to') : 'to'} ${who}`;
  const receipt = [
    ['You sent', fmtUsd(quote.sendUsd)],
    ['Fee', fmtUsd(quote.feeUsd)],
    ['You paid', fmtUsd(quote.totalUsd)],
    ...(reference ? [['Reference', reference]] : []),
  ];

  return (
    <ScrollView style={styles.page} contentContainerStyle={[styles.scroll, { paddingTop: top + 32, paddingBottom: bottom + 24 }]} showsVerticalScrollIndicator={false}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <View style={styles.mark}><SendMark state={failed ? 'failed' : sent ? 'done' : 'busy'} color={failed ? RED : sent ? GREEN : colors.blue} /></View>
        <View accessibilityLiveRegion="polite">
          <Text style={styles.title} accessibilityRole="header">{title}</Text>
          <Text style={styles.note}>{under}</Text>
        </View>
        <View style={styles.to}>
          {xml ? <ProviderLogo xml={xml} size={72} radius={18} fit={!!bank || !!wallet?.fit} /> : null}
          <Text style={styles.toText} numberOfLines={1}>{payoutName}</Text>
        </View>

        {failed ? null : (
          <View style={styles.steps}>
            <Step title="Paid" state="done" />
            <Step title="Sending" state={sent ? 'done' : 'now'} before="done" />
            <Step title="Arrived" state={arrived ? 'done' : sent ? 'now' : 'wait'} before={sent ? 'done' : 'wait'} last />
          </View>
        )}

        <View style={styles.receipt}>
          {receipt.map(([label, value], i) => (
            <FadeIn key={label} delay={150 + i * 50} style={[styles.row, i > 0 && styles.line]}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.value} numberOfLines={1}>{value}</Text>
            </FadeIn>
          ))}
        </View>
        <PrimaryButton label="Done" onPress={goHome} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.white },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24 },
  column: { width: '100%', maxWidth: 420, alignSelf: 'center' },
  mark: { alignItems: 'center', marginBottom: 24 },
  title: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 34, color: colors.ink, textAlign: 'center' },
  note: { fontFamily: fonts.regular, fontSize: 18, lineHeight: 26, color: colors.gray, textAlign: 'center', marginTop: 4 },
  to: { alignItems: 'center', gap: 8, marginTop: 20 },
  toText: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  steps: { flexDirection: 'row', marginTop: 32 },
  step: { flex: 1, alignItems: 'center' },
  stepTop: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#D5D8E0', alignItems: 'center', justifyContent: 'center' },
  dotDone: { borderWidth: 0 },
  dotNow: { borderColor: colors.blue, borderWidth: 6 },
  bar: { flex: 1, height: 3, backgroundColor: '#E4E7EF' },
  barIn: { marginRight: 8 },
  barOut: { marginLeft: 8 },
  barNone: { backgroundColor: 'transparent' },
  barDone: { backgroundColor: GREEN },
  stepTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, marginTop: 8, textAlign: 'center' },
  stepWait: { color: colors.gray },
  receipt: { marginTop: 28, marginBottom: 24 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16, paddingVertical: 13 },
  line: { borderTopWidth: 1, borderTopColor: colors.hairline },
  label: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray },
  value: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.ink, textAlign: 'right' },
});
