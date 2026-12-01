// 2Rays brand: the red arch + blue rays mark (recreated from the reference
// PIN screen) with the red "2RAYS" wordmark in GT Walsheim.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SvgXml } from 'react-native-svg';
import markXml from '../../assets/icons/2raysmark';
import { colors, fonts } from '../theme';

export default function Logo({ width = 150, showWord = true, style }) {
  return (
    <View style={[styles.wrap, style]} pointerEvents="none">
      <SvgXml xml={markXml} width={width} height={width * 0.55} />
      {showWord ? (
        <Text style={[styles.word, { fontSize: Math.max(20, width * 0.16) }]}>2RAYS</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  word: {
    fontFamily: fonts.black,
    color: colors.brandRed,
    letterSpacing: 2.5,
    marginTop: 2,
  },
});
