import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SvgXml } from 'react-native-svg';
import remitLogo from '../lib/custom/remitLogo';
import { EyeIcon, EyeOffIcon } from './EyeIcon';
import WIcon from './Icon';
import { colors, fonts } from '../theme';
import { fmtGmd, fmtUsd } from '../lib/format';

export default function BalanceCard({ balance, hide, onToggleHide, onSettings, rate, rateUpdatedAt, rateSource }) {
  const validRate = Number.isFinite(rate) && rate > 0 ? rate : 72;
  const usdEstimate = balance / validRate;
  const refreshed = rateUpdatedAt
    ? rateUpdatedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : null;
  const quoteLabel = rateSource === 'current'
    ? `Current reference · 1 USD = D ${validRate.toFixed(2)}${refreshed ? ` · ${refreshed}` : ''}`
    : rateSource === 'cached'
      ? `Saved rate · 1 USD = D ${validRate.toFixed(2)}`
      : `Indicative rate · 1 USD = D ${validRate.toFixed(2)}`;

  return (
    <View style={styles.shadow}>
      <LinearGradient
        colors={[colors.heroFrom, colors.blueVivid, colors.streak, colors.heroTo]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        locations={[0, 0.38, 0.66, 1]}
        style={styles.card}
      >
        <View style={styles.rays} pointerEvents="none">
          <View style={[styles.ray, { width: '120%', height: 110, top: -32, left: -36, transform: [{ rotate: '-16deg' }] }]} />
          <View style={[styles.ray, { width: '92%', height: 74, bottom: 2, right: -44, transform: [{ rotate: '9deg' }] }]} />
        </View>

        <View style={styles.topRow}>
          <View style={styles.brandRow}>
            <View style={styles.logoTile}>
              <SvgXml xml={remitLogo} width={36} height={40} accessibilityLabel="2Rays Remit logo" accessible />
            </View>
            <Text style={styles.brandName}>2Rays Remit</Text>
          </View>
          <View style={styles.controls}>
            <Pressable
              style={({ pressed }) => [styles.iconButton, pressed ? styles.pressed : null]}
              onPress={onToggleHide}
              accessibilityRole="button"
              accessibilityLabel={hide ? 'Show balance' : 'Hide balance'}
              hitSlop={8}
            >
              {hide ? <EyeOffIcon size={22} /> : <EyeIcon size={22} />}
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.iconButton, pressed ? styles.pressed : null]}
              onPress={onSettings}
              accessibilityRole="button"
              accessibilityLabel="Settings"
              hitSlop={8}
            >
              <WIcon name="settings" size={22} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        <Text style={styles.label}>Available balance · USD estimate</Text>
        <Text style={styles.balance} accessibilityLabel={`Estimated balance ${fmtUsd(usdEstimate)}`}>
          {hide ? '$ •••••' : fmtUsd(usdEstimate)}
        </Text>
        <Text style={styles.gmdLabel}>{hide ? 'GMD balance hidden' : `≈ ${fmtGmd(balance)} in your GMD wallet`}</Text>
        <View style={styles.fxLine}>
          <WIcon name="transfer" size={15} color="#DCE8FF" />
          <Text style={styles.fxText}>{quoteLabel}</Text>
        </View>
        <Text style={styles.disclaimer}>Reference conversion only; your provider's final rate may differ.</Text>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: { borderRadius: 28, shadowColor: '#0B2CD8', shadowOpacity: 0.24, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 10 },
  card: { borderRadius: 28, padding: 20, overflow: 'hidden' },
  rays: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  ray: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 999 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  logoTile: { width: 44, height: 48, borderRadius: 12, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  brandName: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 15, marginLeft: 10 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.13)' },
  pressed: { opacity: 0.72 },
  label: { color: '#FFFFFF', fontFamily: fonts.regular, fontSize: 14, marginTop: 18, opacity: 0.92 },
  balance: { color: '#FFFFFF', fontFamily: fonts.black, fontSize: 36, marginTop: 2 },
  gmdLabel: { color: '#FFFFFF', fontFamily: fonts.regular, fontSize: 14, marginTop: 1, opacity: 0.92 },
  fxLine: { flexDirection: 'row', alignItems: 'center', marginTop: 16, paddingTop: 13, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.22)' },
  fxText: { flex: 1, color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 12, marginLeft: 7 },
  disclaimer: { color: '#E7EEFF', fontFamily: fonts.regular, fontSize: 10.5, marginTop: 6, opacity: 0.92 },
});
