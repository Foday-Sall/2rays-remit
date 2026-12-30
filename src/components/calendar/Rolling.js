import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';

export const native = Platform.OS !== 'web';

// Goes from 0 to 1 each time `key` changes.
export function useEnter(key, still) {
  const value = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (still) return;
    value.setValue(0);
    Animated.spring(value, { toValue: 1, speed: 18, bounciness: 5, useNativeDriver: native }).start();
  }, [key, still, value]);
  return value;
}

function Digit({ char, still, style }) {
  const v = useEnter(char, still);
  return <Animated.Text style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>{char}</Animated.Text>;
}

// A number whose digits roll in when it changes.
export const Rolling = ({ value, still, style }) => (
  <View style={styles.digits}>
    {String(value).split('').map((char, i, all) => <Digit key={all.length - i} char={char} still={still} style={style} />)}
  </View>
);

const styles = StyleSheet.create({
  digits: { flexDirection: 'row', overflow: 'hidden' },
});
