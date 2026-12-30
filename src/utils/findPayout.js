import { ANY_BANK, BANK_LOGOS, BANKS, WALLETS } from './providers';

// The wallet or bank a transfer went to, found by its name.
export function findPayout(provider) {
  const name = String(provider || '').toLowerCase();
  const wallet = WALLETS.find((w) => w.name.toLowerCase() === name);
  if (wallet) return { name: wallet.name, logo: wallet.svg, wallet };
  const bank = BANKS.find((b) => b.name.toLowerCase() === name) || (['bank account', 'bank deposit'].includes(name) ? ANY_BANK : null);
  if (bank) return { name: bank.name, logo: BANK_LOGOS[bank.svg], bank };
  return null;
}
