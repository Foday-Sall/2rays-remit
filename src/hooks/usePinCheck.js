import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { verifyPin } from '../services/pin/pinVault';
import { canUseFingerprint, askFingerprint } from '../services/pin/fingerprint';
import { failure as hapticFailure } from '../utils/haptics';
import { PIN_DIGITS } from '../utils/pinLength';


export default function usePinCheck({ prompt, onPass }) {
  const { state, dispatch } = useStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [note, setNote] = useState('');
  const [now, setNow] = useState(Date.now());
  const [hasFingerprint, setHasFingerprint] = useState(false);
  const alive = useRef(true); // a late answer must not pay after the person cancelled
  const passed = useRef(false);
  const lockedFor = Math.max(0, Math.ceil(((state.lockUntil || 0) - now) / 1000));
  const locked = lockedFor > 0;

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const pass = () => {
    if (!alive.current || passed.current) return;
    passed.current = true;
    dispatch({ type: 'PIN_OK' });
    onPass();
  };

  const useFingerprint = async () => {
    if (locked || !(await askFingerprint(prompt)) || !alive.current) return;
    dispatch({ type: 'SET_FINGERPRINT', on: true });
    pass();
  };

  useEffect(() => {
    if (!locked) return undefined;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [locked]);

  useEffect(() => {
    if (locked) return undefined;
    let current = true;
    canUseFingerprint().then((usable) => {
      if (!current || !usable) return;
      setHasFingerprint(true);
      if (!state.fingerprintOff) useFingerprint();
    });
    return () => { current = false; };
    // ask once on open or when a lockout ends
  }, [locked]);

  useEffect(() => {
    if (pin.length < PIN_DIGITS || locked) return undefined;
    let current = true;
    (async () => {
      let ok = false;
      try {
        ok = await verifyPin(pin);
      } catch (e) {
        if (e.unchecked) {
          if (current) { hapticFailure(); setNote(e.message); setPin(''); }
          return undefined;
        }
      }
      if (!ok && state.pin) ok = pin === state.pin; // only if migration to secure storage failed
      if (!current) return;
      if (ok) return pass();
      dispatch({ type: 'PIN_FAIL' });
      hapticFailure();
      setNow(Date.now());
      setError(true);
      setTimeout(() => { setPin(''); setError(false); }, 650);
    })();
    return () => { current = false; };
  }, [pin, locked]);

  const wait = lockedFor >= 60 ? `${Math.ceil(lockedFor / 60)} min` : `${lockedFor}s`;
  return {
    digits: PIN_DIGITS,
    filled: pin.length,
    error,
    message: locked ? `Too many tries. Try again in ${wait}` : error ? 'Wrong PIN — try again' : note || ' ',
    keypad: {
      onDigit: (digit) => { setNote(''); if (!locked) setPin((value) => (value + digit).slice(0, PIN_DIGITS)); },
      onBackspace: () => setPin((value) => value.slice(0, -1)),
      onFingerprint: hasFingerprint && !locked ? useFingerprint : undefined,
    },
  };
}
