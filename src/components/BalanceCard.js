// Hero balance card (dashboard reference): royal-blue diagonal gradient with
// a cyan light streak, 2Rays logo, eye toggle, big dalasi balance,
// translucent "Add Funds" pill.
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Logo from './Logo';
import { EyeIcon, EyeOffIcon } from './EyeIcon';
import WIcon from './Icon';
import { colors, fonts } from '../theme';
import { fmtGmd } from '../lib/format';

export default function BalanceCard({ balance, hide, onToggleHide, onAddFunds }) {
  return (
    <View style={styles.shadow}>
      <LinearGradient
        colors={[colors.heroFrom, colors.blueVivid, colors.streak, colors.heroTo]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        locations={[0, 0.35, 0.62, 1]}
        style={styles.card}
      >
        {/* sweeping light-ray arcs */}
        <View style={styles.rays} pointerEvents="none">
          <View style={[styles.ray, { width: '120%', height: 110, top: -30, left: -40, transform: [{ rotate: '-16deg' }] }]} />
          <View style={[styles.ray, { width: '90%', height: 70, bottom: 8, right: -50, transform: [{ rotate: '10deg' }] }]} />
        </View>

        <View style={styles.topRow}>
          <Logo width={92} showWord />
          <TouchableOpacity
            onPress={onToggleHide}
            accessibilityLabel={hide ? 'Show balance' : 'Hide balance'}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            {hide ? <EyeOffIcon size={24} /> : <EyeIcon size={24} />}
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Available balance</Text>
        <Text style={styles.balance}>{hide ? 'D •••••' : fmtGmd(balance)}</Text>
        <Text style={styles.currency}>Gambian dalasi (GMD)</Text>

        <TouchableOpacity
          style={styles.addFunds}
          activeOpacity={0.85}
          onPress={onAddFunds}
          accessibilityRole="button"
          accessibilityLabel="Add funds"
        >
          <View style={styles.plusCircle}>
            <WIcon name="plus" size={16} color="#FFFFFF" />
          </View>
          <Text style={styles.addFundsText}>Add Funds</Text>
          <WIcon name="chevron" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    borderRadius: 28,
    shadowColor: '#0B2CD8',
    shadowOpacity: 0.3,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  card: {
    borderRadius: 28,
    padding: 20,
    overflow: 'hidden',
  },
  rays: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  ray: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 999,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  label: { color: '#FFFFFF', fontFamily: fonts.regular, fontSize: 15, marginTop: 18, opacity: 0.95 },
  balance: { color: '#FFFFFF', fontFamily: fonts.black, fontSize: 40, marginTop: 2 },
  currency: { color: '#FFFFFF', fontFamily: fonts.regular, fontSize: 15, opacity: 0.9, marginTop: 2 },
  addFunds: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    height: 50,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  plusCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.6,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  addFundsText: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 16, marginRight: 4 },
});
