import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import WIcon from '../ui/Icon';
import { PressScale } from '../ui/Motion';
import useResponsive from '../../hooks/useResponsive';
import ContactAvatar from './ContactAvatar';
import { colors, fonts } from '../../theme';
import { displayPhone, isGambianPhone } from '../../utils/phone';

export default function ContactRow({ contact, onPress, subtitle, off = false }) {
  const { isTablet, ui } = useResponsive();
  const k = isTablet ? ui : 1;
  const gambian = isGambianPhone(contact.phone);
  return (
    <PressScale
      style={[styles.row, off && styles.off]}
      scaleTo={0.98}
      onPress={onPress}
      accessibilityLabel={off ? `${contact.name}, cannot receive money` : `Choose ${contact.name}, ${displayPhone(contact.phone)}`}
    >
      <ContactAvatar name={contact.name} gambian={gambian} size={48 * k} />
      <View style={styles.mid}>
        <Text style={[styles.name, { fontSize: 16 * k }]} numberOfLines={1}>{contact.name || 'Unknown contact'}</Text>
        <Text style={[styles.sub, { fontSize: 13 * k }]} numberOfLines={1}>{subtitle || displayPhone(contact.phone)}</Text>
      </View>
      {off ? null : <WIcon name="chevron" size={19} color={colors.grayBlue} />}
    </PressScale>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 68, flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.hairline },
  off: { opacity: 0.45 },
  mid: { marginLeft: 14, flex: 1, marginRight: 8 },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: 3 },
});
