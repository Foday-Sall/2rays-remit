// Payout providers for The Gambia: mobile wallets (Wave, Afrimoney, QMoney,
// APS Wallet, Yonna — official brand SVGs) and the bank logo set shared with
// the "Cash out to bank" screen. Single source of truth for brand assets.
// `fit` = wide wordmark: shown padded inside the tile instead of cropped.
import wave from '../../assets/icons/wave';
import qmoney from '../../assets/icons/qmoney';
import afrimoney from '../../assets/icons/afrimoney';
import apswallet from '../../assets/icons/apswallet';
import yonna from '../../assets/icons/yonna';
import ecobank from '../../assets/icons/ecobank';
import orabank from '../../assets/icons/orabank';
import accessbank from '../../assets/icons/accessbank';
import megabank from '../../assets/icons/megabank';
import bankIcon from '../icons/bankIcon';
import { Platform } from 'react-native';

export const WALLETS = [
  { id: 'wave', name: 'Wave', svg: wave, tint: '#1DC8FF', note: 'Instant delivery to any Wave wallet' },
  { id: 'afrimoney', name: 'Afrimoney', svg: afrimoney, tint: '#9F2276', note: 'Send to Afrimoney wallets' },
  { id: 'qmoney', name: 'QMoney', svg: qmoney, tint: '#F18F27', note: 'Send straight to QMoney wallets' },
  { id: 'aps', name: 'APS Wallet', svg: apswallet, tint: '#1115A8', note: 'Send to APS Wallet accounts', fit: true },
  { id: 'yonna', name: 'Yonna Wallet', svg: yonna, tint: '#6B15A8', note: 'Send to Yonna Wallet accounts', fit: true },
];

// The bank logos we have are pale grey, which cannot be read on the web, so they are drawn in ink there.
const clear = (xml) => (Platform.OS === 'web' ? xml.replace(/#c1c1c1/gi, '#1E2A5E').replace(/<path[^>]*stroke="@drawable[^>]*>/g, '') : xml);

export const BANK_LOGOS = {
  ecobank: clear(ecobank),
  // without the part cut away here, Orabank's symbol draws as a black square
  orabank: Platform.OS === 'web' ? clear(orabank).replace(/viewBox="[^"]+"/, 'viewBox="112 18 307 58"') : orabank,
  accessbank: clear(accessbank),
  megabank: clear(megabank),
  bank: bankIcon,
};

// A bank send where only the account number is asked for.
export const ANY_BANK = { name: 'Bank account', svg: 'bank' };

// Demo Gambian mobile number used when the user does not type one.
export const DEMO_GM_NUMBER = '765550130';
