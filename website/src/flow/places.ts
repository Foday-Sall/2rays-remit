import cashPickup from '@app/icons/payout/cashPickup';
import { WALLETS } from '@app/utils/providers';

// Where the money can arrive, one after the other.
export const PLACES = [...WALLETS.map((w) => ({ svg: w.svg, text: `in ${w.name}`, width: w.fit ? 62 : 40 })), { svg: cashPickup, text: 'Ready for cash pickup', width: 40 }];
