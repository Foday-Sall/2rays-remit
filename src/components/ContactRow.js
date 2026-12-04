import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import WIcon from './Icon';
import ContactAvatar from './ContactAvatar';
import { colors, fonts } from '../theme';
import { displayPhone, isGambianPhone } from '../lib/phone';

export default function ContactRow({ contact, onPress, subtitle }) {
  const gambian = isGambianPhone(contact.phone);
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Choose ${contact.name}, ${displayPhone(contact.phone)}`}
    >
      <ContactAvatar gambian={gambian} size={48} />
      <View style={styles.mid}>
        <Text style={styles.name} numberOfLines={1}>{contact.name || 'Unknown contact'}</Text>
        <Text style={styles.sub} numberOfLines={1}>{subtitle || displayPhone(contact.phone)}</Text>
      </View>
      <WIcon name="chevron" size={19} color={colors.grayBlue} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 68, flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.hairline },
  pressed: { opacity: 0.72 },
  mid: { marginLeft: 14, flex: 1, marginRight: 8 },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: 3 },
});
