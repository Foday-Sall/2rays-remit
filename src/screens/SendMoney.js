// Send Money — exact recreation of the contacts reference screen:
// back arrow + bold "Send Money" title, cyan "To" label with underline
// field, cyan "+ Enter a new number" row, Favorites/Contacts sections with
// circular US-flag avatars, navy names, grey-blue subtitles.
import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, Keyboard } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WIcon from '../components/Icon';
import ContactRow from '../components/ContactRow';
import { colors, fonts } from '../theme';
import { CONTACTS } from '../lib/contacts';
import { maskPhone } from '../lib/format';

export default function SendMoney() {
  const nav = useNavigation();
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      CONTACTS.filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.phone.replace(/\D/g, '').includes(q.replace(/\D/g, ''))
      ),
    [q]
  );
  const favorites = filtered.filter((c) => c.favorite);
  const others = filtered.filter((c) => !c.favorite);

  const manualNumber = q.replace(/\D/g, '').length === 10 ? q.replace(/\D/g, '') : null;

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View style={styles.header}>
          <TouchableOpacity style={styles.back} onPress={() => nav.goBack()} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }} accessibilityLabel="Back">
            <WIcon name="back" size={24} color={colors.ink} />
          </TouchableOpacity>
          <Text style={styles.title}>Send Money</Text>
        </View>

        <View style={styles.toField}>
          <Text style={styles.toLabel}>To</Text>
          <View style={styles.underlineRow}>
            <TextInput
              style={styles.toInput}
              placeholder="Name or +1 number"
              placeholderTextColor={colors.grayBlue}
              value={query}
              onChangeText={(t) => {
                const digits = t.replace(/\D/g, '');
                setQuery(digits.length > 4 ? maskPhone(digits) : t);
              }}
              keyboardType="phone-pad"
              onSubmitEditing={Keyboard.dismiss}
              accessibilityLabel="Search contacts or enter a US phone number"
            />
            {query ? (
              <TouchableOpacity onPress={() => setQuery('')} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} accessibilityLabel="Clear">
                <Text style={styles.clear}>✕</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* enter a new number */}
        <TouchableOpacity
          style={styles.newRow}
          activeOpacity={0.75}
          onPress={() =>
            manualNumber
              ? nav.navigate('Amount', { contact: { name: 'New recipient', phone: '+1' + manualNumber, city: 'United States', provider: '2Rays wallet' } })
              : nav.navigate('Amount', { contact: null })
          }
        >
          <View style={styles.newCircle}>
            <WIcon name="plus" size={26} color="#FFFFFF" />
          </View>
          <Text style={styles.newText}>Enter a new number</Text>
        </TouchableOpacity>

        {favorites.length ? (
          <View>
            <Text style={styles.section}>Favorites</Text>
            {favorites.map((c) => (
              <ContactRow key={c.id} contact={c} onPress={() => nav.navigate('Amount', { contact: c })} />
            ))}
          </View>
        ) : null}

        <Text style={styles.section}>Contacts</Text>
        {others.map((c) => (
          <ContactRow key={c.id} contact={c} onPress={() => nav.navigate('Amount', { contact: c })} />
        ))}
        {!others.length && !favorites.length ? (
          <Text style={styles.empty}>No US contacts match “{query}”.</Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  scroll: { paddingHorizontal: 20, paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 18 },
  back: { marginRight: 12 },
  title: { fontFamily: fonts.black, fontSize: 24, color: colors.ink },
  toField: { marginBottom: 6 },
  toLabel: { fontFamily: fonts.bold, fontSize: 14, color: colors.cyanText, marginBottom: 8 },
  underlineRow: { flexDirection: 'row', alignItems: 'flex-end' },
  toInput: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.ink,
    borderBottomWidth: 2,
    borderBottomColor: colors.cyan,
    paddingBottom: 8,
  },
  clear: { color: colors.grayBlue, fontSize: 16, paddingBottom: 8, marginLeft: 8 },
  newRow: { flexDirection: 'row', alignItems: 'center', marginTop: 18, marginBottom: 10 },
  newCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, marginLeft: 16 },
  section: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink, marginTop: 22, marginBottom: 4 },
  empty: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue, marginTop: 10 },
});
