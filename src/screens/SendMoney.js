// Send Money — exact recreation of the contacts reference screen:
// back arrow + bold "Send Money" title, cyan "To" label with underline
// field, cyan "+ Enter a new number" row, wallet/bank quick-send chips with
// official Gambian provider logos, Favorites/Contacts sections with
// circular US-flag avatars, navy names, grey-blue subtitles.
import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Pressable, TouchableOpacity, Keyboard } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WIcon from '../components/Icon';
import ContactRow from '../components/ContactRow';
import ProviderLogo from '../components/ProviderLogo';
import { colors, fonts } from '../theme';
import { CONTACTS } from '../lib/contacts';
import { WALLETS } from '../lib/providers';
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
        <Pressable
          style={({ pressed }) => [styles.newRow, pressed ? styles.rowPressed : null]}
          android_ripple={{ color: '#E4EDFB', borderless: false }}
          onPress={() =>
            manualNumber
              ? nav.navigate('Amount', { contact: { name: 'New recipient', phone: '+1' + manualNumber, city: 'United States', provider: '2Rays wallet' } })
              : nav.navigate('Amount', { contact: null })
          }
          accessibilityRole="button"
          accessibilityLabel="Enter a new number"
        >
          <View style={styles.newCircle}>
            <WIcon name="plus" size={26} color="#FFFFFF" />
          </View>
          <Text style={styles.newText}>Enter a new number</Text>
        </Pressable>

        {/* money-sending options: Gambian wallets + bank deposit */}
        <Text style={styles.section}>Send to a wallet or bank</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.optionRow}>
          {WALLETS.map((w) => (
            <Pressable
              key={w.id}
              style={({ pressed }) => [styles.optionChip, pressed ? styles.rowPressed : null]}
              android_ripple={{ color: '#E4EDFB', borderless: true, radius: 34 }}
              onPress={() => nav.navigate('Wallets', { wallet: w.id })}
              accessibilityRole="button"
              accessibilityLabel={`Send to a ${w.name} wallet`}
            >
              <ProviderLogo xml={w.svg} size={56} radius={18} />
              <Text style={styles.optionName} numberOfLines={1}>{w.name}</Text>
            </Pressable>
          ))}
          <Pressable
            style={({ pressed }) => [styles.optionChip, pressed ? styles.rowPressed : null]}
            android_ripple={{ color: '#E4EDFB', borderless: true, radius: 34 }}
            onPress={() => nav.navigate('Wallets')}
            accessibilityRole="button"
            accessibilityLabel="Send to a bank account"
          >
            <View style={styles.bankCircle}>
              <WIcon name="bank" size={26} color={colors.brandRed} />
            </View>
            <Text style={styles.optionName} numberOfLines={1}>Bank</Text>
          </Pressable>
        </ScrollView>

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
  newRow: { flexDirection: 'row', alignItems: 'center', marginTop: 18, marginBottom: 8, paddingVertical: 6, borderRadius: 14 },
  rowPressed: { opacity: 0.7 },
  newCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, marginLeft: 16 },
  section: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink, marginTop: 24, marginBottom: 12 },
  optionRow: { paddingRight: 8 },
  optionChip: { alignItems: 'center', marginRight: 16, width: 64 },
  optionName: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.ink, marginTop: 8 },
  bankCircle: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.paleRed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue, marginTop: 10 },
});
