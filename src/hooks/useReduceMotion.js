import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

let reduceMotionCache = false;
const reduceMotionSubscribers = new Set();
AccessibilityInfo.isReduceMotionEnabled?.().then((v) => {
  reduceMotionCache = !!v;
  reduceMotionSubscribers.forEach((fn) => fn(reduceMotionCache));
});
AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v) => {
  reduceMotionCache = !!v;
  reduceMotionSubscribers.forEach((fn) => fn(reduceMotionCache));
});

export default function useReduceMotion() {
  const [reduce, setReduce] = useState(reduceMotionCache);
  useEffect(() => {
    reduceMotionSubscribers.add(setReduce);
    setReduce(reduceMotionCache);
    return () => {
      reduceMotionSubscribers.delete(setReduce);
    };
  }, []);
  return reduce;
}
