import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SvgXml } from 'react-native-svg';
import contactAvatarXml from '../../icons/people/contactAvatar';
import contactAvatarGambiaXml from '../../icons/people/contactAvatarGambia';
import { GambiaFlag } from '../brand/Flags';
import { svgName } from '../brand/svgName';
import { hasRealName, initialsOf, pastelFor } from '../../utils/recipients';
import { colors, fonts } from '../../theme';

export default function ContactAvatar({ name, gambian = false, size = 48, style }) {
  if (!hasRealName(name)) {
    return <SvgXml xml={svgName(gambian ? contactAvatarGambiaXml : contactAvatarXml)[0]} width={size} height={size} style={style} />;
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
