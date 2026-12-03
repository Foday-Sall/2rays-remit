import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TextInput, FlatList, Pressable, ActivityIndicator, Linking } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Contacts from 'expo-contacts';
import WIcon from '../components/Icon';
import ContactRow from '../components/ContactRow';
import { colors, fonts } from '../theme';
import { displayPhone, normalizeRecipientPhone, phoneDigits } from '../lib/phone';
import { CONTACTS } from '../lib/contacts';

export default function SendMoney() {
  const nav = useNavigation();
  const [query, setQuery] = useState('');
  const [contacts, setContacts] = useState(CONTACTS);
  const [permission, setPermission] = useState('loading');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadContacts = async () => {
      try {
        const result = await Contacts.requestPermissionsAsync();
        const granted = result.granted || result.status === 'granted';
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
              city: '',
              provider: '',
            });
          });
        });
        setContacts(normalized);
      } catch (_) {
        if (mounted) setPermission('unavailable');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadContacts();
    return () => { mounted = false; };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = phoneDigits(q);
    if (!q) return contacts;
    return contacts.filter((contact) => (
      contact.name.toLowerCase().includes(q) || phoneDigits(contact.phone).includes(digits || q)
    ));
  }, [contacts, query]);

  const chooseContact = (contact) => nav.navigate('Wallets', { contact });
  const manualPhone = normalizeRecipientPhone(query);

  const header = (
    <View>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => nav.goBack()} accessibilityRole="button" accessibilityLabel="Back">
          <WIcon name="back" size={22} color={colors.ink} />
        </Pressable>
        <Text style={styles.title}>Send money</Text>
      </View>
      <Text style={styles.subtitle}>Send to a Gambian wallet or bank account.</Text>

      <Text style={styles.label}>Enter a new number</Text>
      <View style={styles.inputRow}>
        <WIcon name="phone" size={20} color={colors.grayBlue} />
        <TextInput
          style={styles.input}
          placeholder="+220 or local 7-digit number"
          placeholderTextColor={colors.grayBlue}
          value={query}
          onChangeText={setQuery}
          keyboardType="phone-pad"
          returnKeyType="done"
          accessibilityLabel="Enter a new phone number"
        />
        {query.length > 0 ? (
          <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear phone number">
            <WIcon name="backspace" size={18} color={colors.grayBlue} />
          </Pressable>
        ) : null}
      </View>
      <Pressable
        style={({ pressed }) => [styles.manualButton, !manualPhone ? styles.disabled : null, pressed && manualPhone ? styles.manualPressed : null]}
        onPress={() => manualPhone && chooseContact({ id: 'manual', name: 'New recipient', phone: manualPhone })}
        disabled={!manualPhone}
        accessibilityRole="button"
        accessibilityLabel="Continue with entered phone number"
        accessibilityState={{ disabled: !manualPhone }}
      >
        <Text style={styles.manualButtonText}>Continue with this number</Text>
        <WIcon name="chevron" size={19} color="#FFFFFF" />
      </Pressable>

      <View style={styles.contactHeader}>
        <Text style={styles.sectionTitle}>Phone contacts</Text>
        {permission === 'granted' && !loading ? <Text style={styles.count}>{filtered.length}</Text> : null}
      </View>
      {permission === 'denied' ? (
        <View style={styles.permissionCard}>
          <WIcon name="person" size={21} color={colors.grayBlue} />
          <Text style={styles.permissionText}>Contacts access is off. You can still enter a number above.</Text>
          <Pressable onPress={() => Linking.openSettings()} accessibilityRole="button" accessibilityLabel="Open app settings">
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

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <FlatList
        data={permission === 'granted' ? filtered : []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ContactRow contact={item} onPress={() => chooseContact(item)} />}
        ListHeaderComponent={header}
        ListEmptyComponent={permission === 'granted' && !loading ? <Text style={styles.empty}>No contacts match this search.</Text> : null}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  list: { paddingHorizontal: 20, paddingBottom: 28 },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  back: { width: 48, height: 48, alignItems: 'flex-start', justifyContent: 'center' },
  title: { fontFamily: fonts.black, fontSize: 25, color: '#17191E' },
  subtitle: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.grayBlue, marginTop: 2, marginBottom: 22 },
  label: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, marginBottom: 8 },
  inputRow: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 0, backgroundColor: colors.white, borderBottomWidth: 3, borderBottomColor: '#2DBADD', paddingHorizontal: 0 },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.ink, paddingVertical: 12 },
  manualButton: { minHeight: 50, marginTop: 10, borderRadius: 16, paddingHorizontal: 16, backgroundColor: colors.blue, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  disabled: { backgroundColor: '#C5CEE3' },
  manualPressed: { opacity: 0.82 },
  manualButtonText: { fontFamily: fonts.bold, fontSize: 15, color: '#FFFFFF' },
  contactHeader: { flexDirection: 'row', alignItems: 'center', marginTop: 28, marginBottom: 4 },
  sectionTitle: { fontFamily: fonts.black, fontSize: 19, color: '#111111' },
  count: { fontFamily: fonts.bold, fontSize: 13, color: colors.grayBlue, marginLeft: 8 },
  permissionCard: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  permissionText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, lineHeight: 18 },
  settingsLink: { fontFamily: fonts.bold, fontSize: 13, color: colors.blue },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 18 },
  loadingText: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue },
  empty: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue, marginTop: 12, lineHeight: 20 },
});
