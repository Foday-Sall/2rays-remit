// Tablets and laptops get the wide layout of a screen, phones keep their own.
import React from 'react';
import { useWindowDimensions } from 'react-native';
import { WIDE } from '../../../src/platform/window';
import SignIn from '../wide/SignIn';
import Home from '../wide/Home';
import Wallets from '../wide/Wallets';
import Amount from '../wide/Amount';
import ConfirmSend from '../wide/ConfirmSend';
import History from '../wide/History';
import Settings from '../wide/Settings';

const LAYOUTS = { Welcome: SignIn, Register: SignIn, Main: Home, Wallets, Amount, ConfirmSend, History, Settings };

export default function bySize(name, Phone) {
  const Wide = LAYOUTS[name];
  return function Sized() {
    return useWindowDimensions().width >= WIDE ? <Wide /> : <Phone />;
  };
}
