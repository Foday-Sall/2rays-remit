// Contact row (contacts reference): circular flag avatar, bold navy name,
// grey-blue subtitle (city + formatted +1 number).
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { USFlag } from './Flags';
import { colors, fonts } from '../theme';
import { fmtNational } from '../lib/format';

export default function ContactRow({ contact, onPress, subtitle }) {
  return (
    <TouchableOpacity style={styles.row} activeOpacity={0.75} onPress={onPress} accessibilityLabel={`Send money to ${contact.name}`}>
      <USFlag size={52} />
      <View style={styles.mid}>
        <Text style={styles.name}>{contact.name}</Text>
        <Text style={styles.sub}>{subtitle || `${fmtNational(contact.phone)} · ${contact.city}`}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  mid: { marginLeft: 16, flex: 1 },
  name: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: 2 },
});
