import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SvgXml } from 'react-native-svg';
import contactAvatarXml from '../../icons/contact_avatar';
import contactAvatarGambiaXml from '../../icons/contact_avatar_gambia';
import { GambiaFlag } from '../brand/Flags';
import { hasRealName, initialsOf, pastelFor } from '../../utils/recipients';
import { colors, fonts } from '../../theme';

// Coloured initials for people with a name, a grey person for bare numbers.
// Gambian numbers carry the flag badge.
export default function ContactAvatar({ name, gambian = false, size = 48, style }) {
  if (!hasRealName(name)) {
    return <SvgXml xml={gambian ? contactAvatarGambiaXml : contactAvatarXml} width={size} height={size} style={style} />;
  }
  const badge = size * 0.4;
  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: pastelFor(name) }, style]}>
      <Text allowFontScaling={false} style={[styles.initials, { fontSize: size * 0.36 }]}>{initialsOf(name)}</Text>
      {gambian ? <View style={[styles.badge, { borderRadius: badge }]}><GambiaFlag size={badge} /></View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: fonts.bold, color: colors.ink },
  badge: { position: 'absolute', right: -3, bottom: -3, borderWidth: 2, borderColor: colors.white, backgroundColor: colors.white },
});
