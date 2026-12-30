import React from 'react';
import { Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Page from '../ui/Page';
import { FadeIn } from '../ui/Motion';
import ScreenHeader from '../ui/ScreenHeader';
import { useAppWindow } from '../../platform/window';
import { colors, fonts } from '../../theme';

export default function PinLayout({ children, showBack, compact = false }) {
  const nav = useNavigation();
  const { big, menu } = useAppWindow();
  return (
    <Page edges={['top', 'bottom']} bg={colors.white}>
      {menu ? <ScreenHeader title="Reset secret code" style={styles.menuHeader} /> : null}
      <FadeIn style={{ flex: 1 }}><ScrollView contentContainerStyle={[styles.content, compact && styles.contentCompact, big && styles.contentBig]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {showBack && !menu ? (
          <Pressable style={styles.back} onPress={() => nav.goBack()} accessibilityRole="button" accessibilityLabel="Back">
            <Text style={styles.backText}>‹</Text>
          </Pressable>
        ) : null}
        {children}
      </ScrollView></FadeIn>
    </Page>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 18, paddingTop: 26, paddingBottom: 12 },
  contentCompact: { paddingTop: 34 },
  menuHeader: { paddingHorizontal: 20 },
  contentBig: { justifyContent: 'center', paddingTop: 26 },
  back: { position: 'absolute', top: 6, left: 18, zIndex: 2, width: 48, height: 48, justifyContent: 'center' },
  backText: { fontFamily: fonts.regular, color: colors.inkDark, fontSize: 40, lineHeight: 50 },
});
