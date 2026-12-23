// Renders the monochrome vector icons extracted from the Wave APK.
// Each .js module under assets/icons exports an SVG string whose fills are
// "currentColor"; we substitute the requested tint at render time.
import React from 'react';
import { SvgXml } from 'react-native-svg';
import { colors } from '../../theme';

import airplane from '../../../assets/icons/airplane';
import bank from '../../../assets/icons/bank';
import wallet from '../../../assets/icons/wallet';
import clock from '../../../assets/icons/clock';
import person from '../../../assets/icons/person';
import back from '../../../assets/icons/back';
import chevron from '../../../assets/icons/chevron';
import settings from '../../../assets/icons/settings';
import bell from '../../../assets/icons/bell';
import plus from '../../../assets/icons/plus';
import phone from '../../../assets/icons/phone';
import backspace from '../../../assets/icons/backspace';
import lock from '../../../assets/icons/lock';
import fingerprint from '../../../assets/icons/fingerprint';
import checkcircle from '../../../assets/icons/checkcircle';
import question from '../../../assets/icons/question';
import arrowup from '../../../assets/icons/arrowup';
import arrowdown from '../../../assets/icons/arrowdown';
import transfer from '../../../assets/icons/transfer';
import sendagain from '../../../assets/icons/sendagain';
import savings from '../../../assets/icons/savings';
import help from '../../../assets/icons/help';
import info from '../../../assets/icons/info';
import home from '../../../assets/icons/home';
import share from '../../../assets/icons/share';
import sparkle from '../../../assets/icons/sparkle';
import call from '../../../assets/icons/call';
import assignment from '../../../assets/icons/assignment';
import smartphone from '../../../assets/icons/smartphone';
import security from '../../../assets/icons/security';
import logout from '../../../assets/icons/logout';
import sendplane from '../../../assets/icons/sendplane';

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
