import React from 'react';
import { Text, StyleSheet, ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRoute } from '@react-navigation/native';
import ScreenHeader from '../../components/ui/ScreenHeader';
import Page from '../../components/ui/Page';
import { LEGAL, LEGAL_DATE } from '../../data/legalText';
import { colors, fonts } from '../../theme';

export default function Legal() {
  const { title, sections } = LEGAL[useRoute().params.doc];
  return (
    <Page>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <ScreenHeader title={title} />
        <Text style={styles.date}>Last updated {LEGAL_DATE}</Text>
        {sections.map(([heading, body]) => (
          <View key={heading}>
            <Text style={styles.heading} accessibilityRole="header" aria-level={2}>{heading}</Text>
            <Text style={styles.body}>{body}</Text>
          </View>
        ))}
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 24, paddingBottom: 40, width: '100%', maxWidth: 600, alignSelf: 'center' },
  date: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: 8 },
  heading: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink, marginTop: 22, marginBottom: 6 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 23, color: colors.gray },
});
