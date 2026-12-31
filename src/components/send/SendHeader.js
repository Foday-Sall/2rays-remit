// In the same place on every step, so the plane seems to fly on.
import React from 'react';
import { View, StyleSheet } from 'react-native';
import ScreenHeader from '../ui/ScreenHeader';
import SendRoute from './SendRoute';
import useResponsive from '../../hooks/useResponsive';

export default function SendHeader({ title, step }) {
  const { isShort } = useResponsive();
  return (
    <View style={styles.wrap}>
      <ScreenHeader title={title} style={isShort && styles.tight} />
      <SendRoute step={step} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20 },
  tight: { paddingTop: 0 },
});
