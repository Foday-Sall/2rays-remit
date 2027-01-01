import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Linking } from 'react-native';
import RemitLogo from '../../../src/components/brand/RemitLogo';
import { colors, fonts } from '../../../src/theme';

export default function OpenInBrowser() {
  const [copied, setCopied] = useState(false);
  const address = `${window.location.origin}/login`;
  const android = /Android/.test(navigator.userAgent);
  const open = () => Linking.openURL(`intent://${address.replace(/^https?:\/\//, '')}#Intent;scheme=https;end`);
  const copy = () => navigator.clipboard?.writeText(address).then(() => setCopied(true), () => {});
  return (
    <View style={styles.page}>
      <RemitLogo width={88} />
      <Text style={styles.title} accessibilityRole="header">Open in your browser to sign in</Text>
      <Text style={styles.sub}>
        {android ? 'This app opened 2Rays inside itself, where Google sign-in does not work.' : 'Tap the menu here and choose Open in Safari, or copy the link and paste it into Safari.'}
      </Text>
      {android ? (
        <Pressable onPress={open} accessibilityRole="button" style={[styles.button, styles.main]}>
          <Text style={[styles.text, styles.white]}>Open in browser</Text>
        </Pressable>
      ) : null}
      <Pressable onPress={copy} accessibilityRole="button" style={[styles.button, styles.plain]}>
        <Text style={styles.text}>{copied ? 'Link copied' : 'Copy link'}</Text>
      </Pressable>
      <Text selectable style={styles.address}>{address}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: colors.white },
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.ink, textAlign: 'center', marginTop: 24, maxWidth: 340 },
  sub: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.gray, textAlign: 'center', marginTop: 10, marginBottom: 28, maxWidth: 340 },
  button: { width: '100%', maxWidth: 340, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  main: { backgroundColor: colors.blue },
  plain: { borderWidth: 1.5, borderColor: colors.border },
  text: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  white: { color: colors.white },
  address: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue, marginTop: 18 },
});
