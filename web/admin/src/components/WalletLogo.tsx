import bank from '@icons/banks/bankAccount';
import { xml as afrimoney } from '@icons/wallets/afrimoney';
import { xml as aps } from '@icons/wallets/apswallet';
import { xml as qmoney } from '@icons/wallets/qmoney';
import { xml as wave } from '@icons/wallets/wave';
import { xml as yonna } from '@icons/wallets/yonna';
import { cn } from '@/lib/utils';

// The same logos customers see in the app. Square ones fill the circle, the others sit inside it.
const LOGOS: Record<string, [svg: string, fit: string]> = {
  wave: [wave, 'object-cover'], afrimoney: [afrimoney, 'object-cover'], qmoney: [qmoney, 'object-contain p-[10%]'],
  yonna: [yonna, 'object-contain p-[10%]'], aps: [aps, 'object-contain p-[10%]'], bank: [bank, 'object-cover'],
};

export const WalletLogo = ({ id, className }: { id: string; className?: string }) => {
  const [svg, fit] = LOGOS[id] ?? LOGOS.bank;
  return (
    <span className={cn('block size-11 shrink-0 overflow-hidden rounded-full border border-border bg-white', className)}>
      <img src={`data:image/svg+xml,${encodeURIComponent(svg)}`} alt="" className={`size-full ${fit}`} />
    </span>
  );
};
