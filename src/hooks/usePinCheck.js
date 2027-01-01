import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { pinDigits, verifyPin } from '../services/pin/pinVault';
import { canUseFingerprint, askFingerprint } from '../services/pin/fingerprint';
import { failure as hapticFailure } from '../utils/haptics';
import { PIN_DIGITS } from '../utils/pinLength';

const ASK_AGAIN_MS = 3000;

// onPass gets the PIN when it still has 4 digits, so a longer one can be chosen.
export default function usePinCheck({ prompt, onPass }) {
  const { state, dispatch } = useStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [note, setNote] = useState('');
  const [now, setNow] = useState(Date.now());
  const [digits, setDigits] = useState(state.pin ? String(state.pin).length : null); // null until known
  const [hasFingerprint, setHasFingerprint] = useState(false);
  const alive = useRef(true); // a late answer must not pay after the person cancelled
  const passed = useRef(false);
  const lockedFor = Math.max(0, Math.ceil(((state.lockUntil || 0) - now) / 1000));
  const locked = lockedFor > 0;

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  useEffect(() => {
    if (digits) return undefined;
    let timer;
    const ask = () => pinDigits().then((n) => alive.current && setDigits(n), (e) => {
      if (!alive.current) return;
      setNote(e.message);
      timer = setTimeout(ask, ASK_AGAIN_MS);
    });
    ask();
    return () => clearTimeout(timer);
  }, [digits]);

  const pass = (old) => {
    if (!alive.current || passed.current) return;
    passed.current = true;
    dispatch({ type: 'PIN_OK' });
    onPass(old);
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
    // An old PIN must be typed once more before it can be replaced.
    if (locked || digits !== PIN_DIGITS) return undefined;
    let current = true;
    canUseFingerprint().then((usable) => {
      if (!current || !usable) return;
      setHasFingerprint(true);
      if (!state.fingerprintOff) useFingerprint();
    });
    return () => { current = false; };
    // ask once on open or when a lockout ends
  }, [locked, digits]);

  useEffect(() => {
    if (!digits || pin.length < digits || locked) return undefined;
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
      if (ok) return pass(digits < PIN_DIGITS ? pin : undefined);
      dispatch({ type: 'PIN_FAIL' });
      hapticFailure();
      setNow(Date.now());
      setError(true);
      setTimeout(() => { setPin(''); setError(false); }, 650);
    })();
    return () => { current = false; };
  }, [pin, locked, digits]);

  const wait = lockedFor >= 60 ? `${Math.ceil(lockedFor / 60)} min` : `${lockedFor}s`;
  return {
    digits: digits || PIN_DIGITS,
    filled: pin.length,
    error,
    message: locked ? `Too many tries. Try again in ${wait}` : error ? 'Wrong PIN — try again' : note || ' ',
    keypad: {
      onDigit: (digit) => { setNote(''); if (!locked) setPin((value) => (value + digit).slice(0, digits || PIN_DIGITS)); },
      onBackspace: () => setPin((value) => value.slice(0, -1)),
      onFingerprint: hasFingerprint && !locked ? useFingerprint : undefined,
    },
  };
}
