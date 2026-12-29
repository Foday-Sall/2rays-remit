// One header for every inner screen: back button + title. Same size, same
// spacing, same accessibility everywhere, so titles are never cramped against
// the status bar. Pass `style` to keep a screen's own horizontal padding.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import PressableOpacity from './PressableOpacity';
import WIcon from './Icon';
import { colors, fonts } from '../../theme';

export default function ScreenHeader({ title, onBack, backLabel = 'Back', right, style, titleStyle }) {
  const nav = useNavigation();
  return (
    <View style={[styles.row, style]}>
      <PressableOpacity
        style={styles.back}
        onPress={onBack || (() => nav.goBack())}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={backLabel}
      >
        <WIcon name="back" size={24} color={colors.ink} />
      </PressableOpacity>
      <Text style={[styles.title, titleStyle]} numberOfLines={2} accessibilityRole="header">
        {title}
      </Text>
      {right || null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingTop: 16 },
  back: { width: 48, height: 48, alignItems: 'flex-start', justifyContent: 'center' },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 28, lineHeight: 36, color: colors.ink },
});
