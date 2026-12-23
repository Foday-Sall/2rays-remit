// Catches render errors anywhere below it and shows a calm, readable screen
// with one big button instead of a blank screen or a hard crash.
import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors, fonts } from '../../theme';

export default class ErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={styles.wrap} accessibilityRole="alert">
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.body}>Your money is safe. Please try again.</Text>
        <Pressable
          style={styles.button}
          onPress={() => this.setState({ failed: false })}
          accessibilityRole="button"
          accessibilityLabel="Try again"
        >
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', padding: 28 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink, textAlign: 'center' },
  body: { fontFamily: fonts.regular, fontSize: 20, color: colors.gray, textAlign: 'center', marginTop: 10 },
  button: { minHeight: 56, minWidth: 200, borderRadius: 28, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center', marginTop: 28, paddingHorizontal: 24 },
  buttonText: { fontFamily: fonts.bold, fontSize: 20, color: '#FFFFFF' },
});
