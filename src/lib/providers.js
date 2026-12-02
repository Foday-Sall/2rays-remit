// Payout providers for The Gambia: mobile wallets (Wave, QMoney, Nafa,
// Afrimoney — official brand SVGs) and the bank logo set shared with the
// "Cash out to bank" screen. Single source of truth for brand assets.
import wave from '../../assets/icons/wave';
import qmoney from '../../assets/icons/qmoney';
import nafa from '../../assets/icons/nafa';
import afrimoney from '../../assets/icons/afrimoney';
import ecobank from '../../assets/icons/ecobank';
import orabank from '../../assets/icons/orabank';
import accessbank from '../../assets/icons/accessbank';
import megabank from '../../assets/icons/megabank';

export const WALLETS = [
  { id: 'wave', name: 'Wave', svg: wave, tint: '#1DC8FF', note: 'Instant delivery to any Wave wallet' },
  { id: 'qmoney', name: 'QMoney', svg: qmoney, tint: '#F18F27', note: 'Send straight to QMoney wallets' },
  { id: 'nafa', name: 'Nafa', svg: nafa, tint: '#170D4A', note: 'Send to Nafa mobile money' },
  { id: 'afrimoney', name: 'Afrimoney', svg: afrimoney, tint: '#9F2276', note: 'Send to Afrimoney wallets' },
];

export const BANK_LOGOS = { ecobank, orabank, accessbank, megabank };

// Demo Gambian mobile number used when the user does not type one.
export const DEMO_GM_NUMBER = '765550130';
