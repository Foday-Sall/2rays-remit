// Splash: hydrate persisted state, then route to Unlock or Welcome.
import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import RemitLogo from '../components/RemitLogo';
import { useStore } from '../store';
import { colors, fonts } from '../theme';

export default function Splash() {
  const nav = useNavigation();
  const { state } = useStore();

  useEffect(() => {
    if (!state.hydrated) return;
    const t = setTimeout(() => {
      nav.replace(state.registered ? 'Unlock' : 'Welcome');
    }, 900);
    return () => clearTimeout(t);
  }, [state.hydrated, state.registered, nav]);

  return (
    <View style={styles.wrap}>
      <RemitLogo width={132} height={147} />
      <Text style={styles.tag}>Send to Gambian wallets and banks</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.grayBlue,
    marginTop: 8,
    letterSpacing: 0.3,
  },
});
