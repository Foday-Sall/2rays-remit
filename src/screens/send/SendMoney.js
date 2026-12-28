import React, { useEffect, useMemo, useState } from 'react';
import SendHeader from '../../components/send/SendHeader';
import ContactAvatar from '../../components/transactions/ContactAvatar';
import PrimaryButton from '../../components/ui/PrimaryButton';
import { View, Text, StyleSheet, TextInput, FlatList, ScrollView, Pressable, ActivityIndicator, Linking, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Page, FadeIn, PressScale } from '../../components/ui/Motion';
import * as Contacts from 'expo-contacts/legacy';
import WIcon from '../../components/ui/Icon';
import ContactRow from '../../components/transactions/ContactRow';
import { colors, fonts } from '../../theme';
import { canReceiveMoney, displayPhone, isGambianPhone, normalizeRecipientPhone, numberProblem, NUMBER_RULE, phoneDigits } from '../../utils/phone';
import { hasRealName, networkName, recentRecipients, tidyContacts } from '../../utils/recipients';
import { useStore } from '../../store';
import { GambiaFlag } from '../../components/brand/Flags';
import { failure } from '../../utils/haptics';
import { canPickContact, pickContact } from '../../services/pickContact';

export default function SendMoney() {
  const nav = useNavigation();
  const { state } = useStore();
  const [query, setQuery] = useState('');
  const [contacts, setContacts] = useState([]);
  const [permission, setPermission] = useState('loading');
  const [loading, setLoading] = useState(true);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadContacts = async () => {
      // a browser cannot read the address book; Chrome on Android gets a button instead
      if (Platform.OS === 'web') { setPermission('web'); setLoading(false); return; }
      try {
        const { granted } = await Contacts.requestPermissionsAsync();
        if (!mounted) return;
        setPermission(granted ? 'granted' : 'denied');
        if (!granted) return;
        const response = await Contacts.getContactsAsync({
          fields: [Contacts.Fields.FirstName, Contacts.Fields.LastName, Contacts.Fields.PhoneNumbers],
          sort: Contacts.SortTypes.FirstName,
        });
        if (!mounted) return;
        const normalized = [];
        (response.data || []).forEach((entry, index) => {
          (entry.phoneNumbers || []).forEach((phone, phoneIndex) => {
            const raw = phone.number || phone.digits || '';
            const normalizedPhone = normalizeRecipientPhone(raw);
            if (!normalizedPhone) return;
            normalized.push({
              id: `${entry.id || index}-${phone.id || phoneIndex}`,
              name: entry.name || [entry.firstName, entry.lastName].filter(Boolean).join(' ') || 'Phone contact',
              phone: normalizedPhone,
            });
          });
        });
        setContacts(tidyContacts(normalized));
      } catch (_) {
        if (mounted) setPermission('unavailable');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadContacts();
    return () => { mounted = false; };
  }, []);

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
      {recents.length > 0 && !query ? (
        <FadeIn delay={80}>
          <Text style={styles.sectionTitle}>Send again</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.recents} contentContainerStyle={styles.recentsRow}>
            {recents.map((person, i) => (
              <FadeIn key={person.id} delay={120 + i * 50}>
                <PressScale style={styles.recent} scaleTo={0.92} onPress={() => chooseContact(person)} accessibilityLabel={`Send again to ${person.name}`}>
                  <ContactAvatar name={person.name} gambian={isGambianPhone(person.phone)} size={60} />
                  <Text style={styles.recentName} numberOfLines={1}>{hasRealName(person.name) ? person.name.split(' ')[0] : person.name.replace('+220 ', '')}</Text>
                </PressScale>
              </FadeIn>
            ))}
          </ScrollView>
        </FadeIn>
      ) : null}

      {permission === 'web' ? (canPickContact ? (
        <View style={styles.manual}><PrimaryButton icon="person" label="Choose from contacts" onPress={pick} /></View>
      ) : null) : (
        <View style={styles.contactHeader}>
          <Text style={styles.sectionTitle}>Your contacts</Text>
          {permission === 'granted' && !loading ? <Text style={styles.count}>{sendable}</Text> : null}
        </View>
      )}
      {permission === 'denied' ? (
        <View style={styles.permissionCard}>
          <WIcon name="person" size={21} color={colors.grayBlue} />
          <Text style={styles.permissionText}>Contacts access is off. You can still enter a number above.</Text>
          <Pressable onPress={() => Linking.openSettings()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Open app settings">
            <Text style={styles.settingsLink}>Settings</Text>
          </Pressable>
        </View>
      ) : permission === 'unavailable' ? (
        <Text style={styles.empty}>Contacts could not be loaded. Enter a number above to continue.</Text>
      ) : loading ? (
        <View style={styles.loading}><ActivityIndicator color={colors.blue} /><Text style={styles.loadingText}>Loading your contacts…</Text></View>
      ) : null}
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
        <View style={[styles.inputRow, focused && styles.inputOn]}>
          <WIcon name="phone" size={20} color={focused ? colors.blue : colors.grayBlue} />
          <TextInput
            style={styles.input}
            placeholder="Name or Gambian number"
            placeholderTextColor={colors.gray}
            value={query}
            onChangeText={(value) => { setQuery(value); setBlocked(''); }}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoCorrect={false}
            returnKeyType="done"
            accessibilityLabel="Search a name or enter a phone number"
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} hitSlop={14} accessibilityRole="button" accessibilityLabel="Clear search">
              <WIcon name="backspace" size={20} color={colors.grayBlue} />
            </Pressable>
          ) : null}
        </View>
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
  inputRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, borderCurve: 'continuous', borderWidth: 2, borderColor: colors.bg, backgroundColor: colors.bg, paddingHorizontal: 16 },
  inputOn: { borderColor: colors.blue, backgroundColor: colors.white },
  input: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.ink, paddingVertical: 12, outlineStyle: 'none' },
  manual: { marginTop: 10 },
  rule: { fontFamily: fonts.regular, fontSize: 13, color: colors.gray, marginTop: 8, marginLeft: 4 },
  warning: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10, padding: 12, borderRadius: 14, backgroundColor: colors.paleRed },
  warningText: { flex: 1, fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: colors.ink },
  offTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.gray, marginTop: 20, marginBottom: 2 },
  recents: { marginHorizontal: -20 },
  recentsRow: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
  recent: { width: 80, alignItems: 'center' },
  recentName: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink, marginTop: 8, maxWidth: 76 },
  contactHeader: { flexDirection: 'row', alignItems: 'baseline', marginTop: 18, marginBottom: 4 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink, marginTop: 4 },
  count: { fontFamily: fonts.bold, fontSize: 13, color: colors.gray, marginLeft: 8 },
  permissionCard: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  permissionText: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.gray, lineHeight: 19 },
  settingsLink: { fontFamily: fonts.bold, fontSize: 14, color: colors.blue },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 18 },
  loadingText: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray },
  empty: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray, marginTop: 12, lineHeight: 22 },
});
