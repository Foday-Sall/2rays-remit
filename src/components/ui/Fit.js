// Scales its child down when the space is too short, and up where there is room to spare.
import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useResponsive } from './Motion';

export default function Fit({ width, children }) {
  const [room, setRoom] = useState(0);
  const [need, setNeed] = useState(0);
  const { width: screen, isTablet } = useResponsive();
  // fill big phones and tablets, never wider than the screen
  const largest = Math.min(isTablet ? 1.9 : 1.2, (screen - 32) / width);
  const scale = room && need ? Math.min(largest, room / need) : 1;
  return (
    <View style={styles.zone} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
      {/* absolute so the child is measured at its natural height, not squeezed by the zone */}
      <View style={[styles.content, { width, opacity: need ? 1 : 0, transform: [{ scale }] }]} onLayout={(e) => setNeed(e.nativeEvent.layout.height)}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  zone: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  content: { position: 'absolute' },
});
