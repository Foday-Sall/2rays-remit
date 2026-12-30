// `fit`: a wide logo, shown whole inside its tile.
import wave from '../icons/wallets/wave';
import qmoney from '../icons/wallets/qmoney';
import afrimoney from '../icons/wallets/afrimoney';
import apswallet from '../icons/wallets/apswallet';
import yonna from '../icons/wallets/yonna';
import ecobank from '../icons/banks/ecobank';
import orabank from '../icons/banks/orabank';
import accessbank from '../icons/banks/accessbank';
import megabank from '../icons/banks/megabank';
import bankIcon from '../icons/banks/bankAccount';

export const WALLETS = [
  { id: 'wave', name: 'Wave', svg: wave, tint: '#1DC8FF', note: 'Instant delivery to any Wave wallet' },
  { id: 'afrimoney', name: 'Afrimoney', svg: afrimoney, tint: '#9F2276', note: 'Send to Afrimoney wallets' },
  { id: 'qmoney', name: 'QMoney', svg: qmoney, tint: '#F18F27', note: 'Send straight to QMoney wallets' },
  { id: 'aps', name: 'APS Wallet', svg: apswallet, tint: '#1115A8', note: 'Send to APS Wallet accounts', fit: true },
  { id: 'yonna', name: 'Yonna Wallet', svg: yonna, tint: '#6B15A8', note: 'Send to Yonna Wallet accounts', fit: true },
];

// Our bank logos are pale grey, which cannot be read on the web, so they are drawn in ink there.
const clear = (xml) => xml.replace(/#c1c1c1/gi, '#1E2A5E').replace(/<path[^>]*stroke="@drawable[^>]*>/g, '');

export const BANK_LOGOS = {
  ecobank: clear(ecobank),
  // without the part cut away here, Orabank's symbol draws as a black square
  orabank: clear(orabank).replace(/viewBox="[^"]+"/, 'viewBox="112 18 307 58"'),
  accessbank: clear(accessbank),
  megabank: clear(megabank),
  bank: bankIcon,
};

// A bank send where only the account number is asked for.
export const ANY_BANK = { name: 'Bank account', svg: 'bank' };

export const BANKS = [
  { name: 'Ecobank Gambia', svg: 'ecobank' },
  { name: 'Orabank', svg: 'orabank' },
  { name: 'Access Bank', svg: 'accessbank' },
  { name: 'Megabank', svg: 'megabank' },
];
