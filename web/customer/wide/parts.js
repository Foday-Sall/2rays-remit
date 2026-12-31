// The page, title and columns that every wide screen shares.
import React from 'react';
import { View, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import ScreenHeader from '../../../src/components/ui/ScreenHeader';
import SendRoute from '../../../src/components/send/SendRoute';
import { FadeIn } from '../../../src/components/ui/Motion';
import { LAPTOP, menuWidth } from '../../../src/platform/window';
import { colors } from '../../../src/theme';

const MOST = 1060;

export function useWide() {
  const { width } = useWindowDimensions();
  const laptop = width >= LAPTOP;
  const pad = laptop ? 48 : 28;
  const gap = laptop ? 32 : 20;
  const inside = Math.min(MOST, width - menuWidth(width) - pad * 2);
  const column = (inside - gap) / 2;
  return { laptop, pad, column, gap, roomy: column >= 400 };
}

export function WidePage({ title, step, grey = false, narrow, children }) {
  const { laptop, pad, roomy } = useWide();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: grey ? colors.bg : colors.white }} contentContainerStyle={{ padding: pad, paddingTop: laptop ? 32 : 24 }}>
      <View style={[styles.page, narrow && { maxWidth: narrow }]}>
        {title ? (
          <View style={styles.head}>
            <ScreenHeader title={title} style={styles.title} />
            {step ? <View style={{ width: roomy ? 380 : 260 }}><SendRoute step={step} /></View> : null}
          </View>
        ) : null}
        <FadeIn>{children}</FadeIn>
      </View>
    </ScrollView>
  );
}

export function Columns({ children }) {
  const { gap } = useWide();
  return <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap }}>{React.Children.map(children, (child) => <View style={styles.column}>{child}</View>)}</View>;
}

export const Card = ({ children, style }) => <View style={[styles.card, style]}>{children}</View>;

const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: MOST, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 24, gap: 24 },
  title: { flex: 1, paddingTop: 0 },
  column: { flex: 1, minWidth: 0 },
  card: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.hairline, borderRadius: 24, padding: 24 },
});
