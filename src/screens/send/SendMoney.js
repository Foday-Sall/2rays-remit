import React, { useEffect, useMemo, useState } from 'react';
import SendHeader from '../../components/send/SendHeader';
import ContactsHeader from '../../components/send/ContactsHeader';
import RecentPeople from '../../components/send/RecentPeople';
import SearchBox from '../../components/send/SearchBox';
import PrimaryButton from '../../components/ui/PrimaryButton';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { FadeIn } from '../../components/ui/Motion';
import Page from '../../components/ui/Page';
import ContactRow from '../../components/transactions/ContactRow';
import { colors, fonts } from '../../theme';
import { canReceiveMoney, displayPhone, isGambianPhone, normalizeRecipientPhone, numberProblem, NUMBER_RULE, phoneDigits } from '../../utils/phone';
import { networkName, recentRecipients, tidyContacts } from '../../utils/recipients';
import { useStore } from '../../store';
import { GambiaFlag } from '../../components/brand/Flags';
import { failure } from '../../utils/haptics';
import { pickContact } from '../../services/send/pickContact';
import usePhoneContacts from '../../services/send/usePhoneContacts';

export default function SendMoney() {
  const nav = useNavigation();
  const { state } = useStore();
  const [query, setQuery] = useState('');
  const { contacts, setContacts, permission, loading } = usePhoneContacts();

  const [blocked, setBlocked] = useState('');
  useEffect(() => {
    if (!blocked) return undefined;
    const timer = setTimeout(() => setBlocked(''), 4000);
    return () => clearTimeout(timer);
  }, [blocked]);

  const recents = useMemo(() => recentRecipients(state.txs), [state.txs]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = phoneDigits(q);
    if (!q) return contacts;
    return contacts.filter((contact) => contact.name.toLowerCase().includes(q) || (digits && phoneDigits(contact.phone).includes(digits)));
  }, [contacts, query]);

  const chooseContact = (contact) => nav.navigate('Wallets', { contact });
  const manualPhone = normalizeRecipientPhone(query);
  const known = manualPhone && contacts.find((contact) => contact.phone === manualPhone);

  const warning = numberProblem(query) || blocked;
  const sendable = filtered.filter((contact) => contact.canReceive).length;
  const explain = (contact) => {
    failure();
    const who = contact.named ? contact.name : 'This number';
    setBlocked(isGambianPhone(contact.phone) ? `${who} has an old or unsupported number. ${NUMBER_RULE}` : `${who} is not a Gambian number, so it cannot receive money.`);
  };

  // One usable number goes straight on; several are listed to choose from.
  const pick = async () => {
    try {
      const found = (await pickContact()).map(({ name, tel }, i) => ({ id: `picked-${i}`, name, phone: normalizeRecipientPhone(tel) })).filter((c) => c.phone);
      if (!found.length) return;
      const list = tidyContacts(found);
      const usable = list.filter((c) => c.canReceive);
      if (usable.length === 1) return chooseContact(usable[0]);
      setContacts(list);
      if (!usable.length) explain(list[0]);
    } catch (_) {
      setBlocked('Contacts could not be opened. Type the number instead.');
    }
  };

  const header = (
    <View>
      {recents.length > 0 && !query ? <RecentPeople people={recents} onChoose={chooseContact} /> : null}
      <ContactsHeader permission={permission} loading={loading} sendable={sendable} onPick={pick} />
    </View>
  );

  const row = ({ item, index }) => {
    const off = !item.canReceive;
    const line = <ContactRow contact={item} off={off} subtitle={off ? `${displayPhone(item.phone)} · ${isGambianPhone(item.phone) ? 'Old or unsupported number' : 'Not Gambian'}` : item.named ? undefined : networkName(item.phone) || 'Phone number'} onPress={() => (off ? explain(item) : chooseContact(item))} />;
    const firstOff = off && index === sendable;
    return (
      <FadeIn delay={index < 9 ? index * 45 : 0}>
        {firstOff ? <Text style={styles.offTitle}>Can't receive money</Text> : null}
        {line}
      </FadeIn>
    );
  };

  return (
    <Page edges={['top', 'right', 'bottom', 'left']} bg={colors.white}>
      <SendHeader title="Send money" step={1} />
      <View style={styles.search}>
        <SearchBox query={query} onChange={(value) => { setQuery(value); setBlocked(''); }} onClear={() => setQuery('')} />
        {warning ? (
          <View style={styles.warning} accessibilityLiveRegion="polite" accessibilityRole="alert">
            <GambiaFlag size={22} />
            <Text style={styles.warningText}>{warning}</Text>
          </View>
        ) : !query ? (
          <Text style={styles.rule}>Gambian numbers only: 9 digits, starting 83 or 87.</Text>
        ) : null}
        {manualPhone && canReceiveMoney(manualPhone) ? (
          <FadeIn style={styles.manual}>
            <PrimaryButton
              icon="sendplane"
              label={`Send to ${known?.named ? known.name : displayPhone(manualPhone)}`}
              onPress={() => chooseContact(known || { id: 'manual', name: displayPhone(manualPhone), phone: manualPhone })}
            />
          </FadeIn>
        ) : null}
      </View>
      <FlatList
        data={permission === 'granted' || permission === 'web' ? filtered : []}
        keyExtractor={(item) => item.id}
        renderItem={row}
        ListHeaderComponent={header}
        ListEmptyComponent={permission === 'granted' && !loading && !manualPhone ? <Text style={styles.empty}>{query ? 'No contact matches. Type the full number to send to someone new.' : 'No contacts with a phone number yet.'}</Text> : null}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20, paddingBottom: 28 },
  search: { paddingHorizontal: 20, paddingBottom: 8 },
  manual: { marginTop: 10 },
  rule: { fontFamily: fonts.regular, fontSize: 13, color: colors.gray, marginTop: 8, marginLeft: 4 },
  warning: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10, padding: 12, borderRadius: 14, backgroundColor: colors.paleRed },
  warningText: { flex: 1, fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: colors.ink },
  offTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.gray, marginTop: 20, marginBottom: 2 },
  empty: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray, marginTop: 12, lineHeight: 22 },
});
