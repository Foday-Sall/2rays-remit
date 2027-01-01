import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../theme';
import { isGambianPhone } from '../../utils/phone';
import { hasRealName } from '../../utils/recipients';
import ContactAvatar from '../transactions/ContactAvatar';
import { FadeIn, PressScale } from '../ui/Motion';

// People this person sent money to before.
export default function RecentPeople({ people, onChoose }) {
  return (
    <FadeIn delay={80}>
      <Text style={styles.sectionTitle}>Send again</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.recents} contentContainerStyle={styles.recentsRow}>
        {people.map((person, i) => (
          <FadeIn key={person.id} delay={120 + i * 50}>
            <PressScale style={styles.recent} scaleTo={0.92} onPress={() => onChoose(person)} accessibilityLabel={`Send again to ${person.name}`}>
              <View aria-hidden><ContactAvatar name={person.name} gambian={isGambianPhone(person.phone)} size={60} /></View>
              <Text style={styles.recentName} numberOfLines={1}>{hasRealName(person.name) ? person.name.split(' ')[0] : person.name.replace('+220 ', '')}</Text>
            </PressScale>
          </FadeIn>
        ))}
      </ScrollView>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  recents: { marginHorizontal: -20 },
  recentsRow: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
  recent: { width: 80, alignItems: 'center' },
  recentName: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink, marginTop: 8, maxWidth: 76 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink, marginTop: 4 },
});
