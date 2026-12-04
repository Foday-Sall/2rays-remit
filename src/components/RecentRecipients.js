// "Send again" row: the last few people you sent money to, one tap to start a
// new transfer (the skill's "reduce interaction cost" rule — most remittance
// users send to the same few people). Built from the transaction history.
import React, { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import ContactAvatar from './ContactAvatar';
import { PressScale } from './Motion';
import { colors, fonts } from '../theme';
import { tap } from '../lib/haptics';
import { gambianLocalNumber, isGambianPhone, normalizeRecipientPhone } from '../lib/phone';
import { maskGmPhone } from '../lib/format';

const SEND_TYPES = ['send', 'wallet', 'bank'];
const MAX_PEOPLE = 5;

function labelFor(name, phone) {
  const looksLikePhone = /^[+\d\s()-]+$/.test(name);
  if (!looksLikePhone) return String(name).trim().split(/\s+/)[0];
  return isGambianPhone(phone) ? maskGmPhone(gambianLocalNumber(phone)) : String(name).trim();
}

export function recipientsFrom(txs) {
  const seen = new Set();
  const people = [];
  for (const tx of txs || []) {
    if (!SEND_TYPES.includes(tx.type)) continue;
    const titleName = String(tx.title || '').replace(/^(sent to|transfer to)\s*/i, '').trim();
    const name = tx.contactName || titleName;
    const phone = normalizeRecipientPhone(tx.contactPhone || (/^[+\d\s()-]+$/.test(titleName) ? titleName : ''));
    if (!phone || !name || seen.has(phone)) continue;
    seen.add(phone);
    people.push({ id: `recent-${phone}`, name, phone, label: labelFor(name, phone) });
    if (people.length === MAX_PEOPLE) break;
  }
  return people;
}

export default function RecentRecipients({ txs, onSelect }) {
  const people = useMemo(() => recipientsFrom(txs), [txs]);
  if (people.length === 0) return null;
  return (
    <View>
      <Text style={styles.title}>Send again</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {people.map((p) => (
          <PressScale
            key={p.id}
            onPress={() => {
              tap();
              onSelect({ id: p.id, name: p.name, phone: p.phone });
            }}
            accessibilityLabel={`Send again to ${p.name}`}
            style={styles.item}
            scaleTo={0.94}
          >
            <ContactAvatar gambian={isGambianPhone(p.phone)} size={56} />
            <Text style={styles.name} numberOfLines={1}>{p.label}</Text>
          </PressScale>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 20, color: '#14275E', marginBottom: 8 },
  row: { gap: 16, paddingVertical: 8, paddingRight: 8 },
  item: { alignItems: 'center', width: 80, gap: 8 },
  name: { fontFamily: fonts.regular, fontSize: 13, color: colors.gray, maxWidth: 80, textAlign: 'center' },
});
