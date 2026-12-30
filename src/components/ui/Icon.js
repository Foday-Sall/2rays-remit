// The drawings use currentColor, replaced here by the asked colour.
import React from 'react';
import { SvgXml } from 'react-native-svg';
import { colors } from '../../theme';

import airplane from '../../icons/ui/airplane';
import bank from '../../icons/ui/bank';
import wallet from '../../icons/ui/wallet';
import clock from '../../icons/ui/clock';
import person from '../../icons/ui/person';
import back from '../../icons/ui/back';
import chevron from '../../icons/ui/chevron';
import settings from '../../icons/ui/settings';
import bell from '../../icons/ui/bell';
import plus from '../../icons/ui/plus';
import phone from '../../icons/ui/phone';
import backspace from '../../icons/ui/backspace';
import lock from '../../icons/ui/lock';
import fingerprint from '../../icons/ui/fingerprint';
import checkcircle from '../../icons/ui/checkcircle';
import question from '../../icons/ui/question';
import arrowup from '../../icons/ui/arrowup';
import arrowdown from '../../icons/ui/arrowdown';
import transfer from '../../icons/ui/transfer';
import sendagain from '../../icons/ui/sendagain';
import savings from '../../icons/ui/savings';
import help from '../../icons/ui/help';
import info from '../../icons/ui/info';
import home from '../../icons/ui/home';
import share from '../../icons/ui/share';
import sparkle from '../../icons/ui/sparkle';
import call from '../../icons/ui/call';
import assignment from '../../icons/ui/assignment';
import smartphone from '../../icons/ui/smartphone';
import security from '../../icons/ui/security';
import logout from '../../icons/ui/logout';
import sendplane from '../../icons/ui/sendplane';

const ICONS = {
  airplane, bank, wallet, clock, person, back, chevron, settings, bell, plus,
  phone, backspace, lock, fingerprint, checkcircle, question, arrowup,
  arrowdown, transfer, sendagain, savings, help, info, home,
  share, sparkle, call, assignment, smartphone, security, logout, sendplane,
};

export default function WIcon({ name, size = 24, color = colors.ink, style }) {
  const xml = (ICONS[name] || '').replaceAll('currentColor', color || colors.ink);
  if (!xml) return null;
  return <SvgXml xml={xml} width={size} height={size} style={style} />;
}
