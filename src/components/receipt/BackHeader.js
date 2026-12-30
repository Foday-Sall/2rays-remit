import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../../theme';
import WIcon from '../ui/Icon';

export default function BackHeader({ onBack }) {
  return (
    <View style={styles.header}>
      <Pressable style={styles.back} onPress={onBack} accessibilityRole="button" accessibilityLabel="Back">
        <WIcon name="back" size={24} color={colors.ink} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { minHeight: 52, justifyContent: 'center', paddingHorizontal: 16 },
  back: { width: 44, height: 44, justifyContent: 'center' },
});
