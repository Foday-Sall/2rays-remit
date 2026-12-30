import React from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { canPickContact } from '../../services/send/pickContact';
import { colors, fonts } from '../../theme';
import WIcon from '../ui/Icon';
import PrimaryButton from '../ui/PrimaryButton';

// What stands above the contact list: its title, the pick button in a browser, or why there is no list.
export default function ContactsHeader({ permission, loading, sendable, onPick }) {
  return (
    <>
      {permission === 'web' ? (canPickContact ? (
        <View style={styles.manual}><PrimaryButton icon="person" label="Choose from contacts" onPress={onPick} /></View>
      ) : null) : (
        <View style={styles.contactHeader}>
          <Text style={styles.sectionTitle}>Your contacts</Text>
          {permission === 'granted' && !loading ? <Text style={styles.count}>{sendable}</Text> : null}
        </View>
      )}
      {permission === 'denied' ? (
        <View style={styles.permissionCard}>
          <WIcon name="person" size={21} color={colors.grayBlue} />
          <Text style={styles.permissionText}>Contacts access is off. You can still enter a number above.</Text>
          <Pressable onPress={() => Linking.openSettings()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Open app settings">
            <Text style={styles.settingsLink}>Settings</Text>
          </Pressable>
        </View>
      ) : permission === 'unavailable' ? (
        <Text style={styles.empty}>Contacts could not be loaded. Enter a number above to continue.</Text>
      ) : loading ? (
        <View style={styles.loading}><ActivityIndicator color={colors.blue} /><Text style={styles.loadingText}>Loading your contacts…</Text></View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  manual: { marginTop: 10 },
  contactHeader: { flexDirection: 'row', alignItems: 'baseline', marginTop: 18, marginBottom: 4 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink, marginTop: 4 },
  count: { fontFamily: fonts.bold, fontSize: 13, color: colors.gray, marginLeft: 8 },
  permissionCard: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  permissionText: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.gray, lineHeight: 19 },
  settingsLink: { fontFamily: fonts.bold, fontSize: 14, color: colors.blue },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 18 },
  loadingText: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray },
  empty: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray, marginTop: 12, lineHeight: 22 },
});
