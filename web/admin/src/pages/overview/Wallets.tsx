import { Donut } from '@/components/Donut';
import { Nothing } from '@/components/EmptyState';
import { SectionHeader } from '@/components/SectionHeader';
import { WalletLogo } from '@/components/WalletLogo';
import { Card, CardContent } from '@/components/ui/card';
import { round, total } from '@/lib/format';
import type { Wallet } from '@/lib/types';
import { WALLETS } from '@/lib/words';

// Each wallet's own logo colour. Some are close, so the list under the circle names each one too.
const COLOURS: Record<string, string> = { wave: '#1dc8ff', afrimoney: '#9f2276', qmoney: '#f18f27', aps: '#d1413e', yonna: '#6b15a8', bank: '#14172b' };

export function Wallets({ wallets }: { wallets: Wallet[] }) {
  const slices = wallets.map((w) => ({ key: w.channel, label: WALLETS[w.channel] || w.channel, value: w.cents, shown: round(w.cents), fill: COLOURS[w.channel] || '#6d788c' }));
  return (
    <Card>
      <SectionHeader icon="wallet" title="Where the money goes" note="Last 30 days" />
      <CardContent>
        {slices.length
          ? <Donut slices={slices} total={round(total(wallets, 'cents'))} under="sent" about="Money sent to each wallet in the last 30 days" mark={(id) => <WalletLogo id={id} className="size-7" />} />
          : <Nothing />}
      </CardContent>
    </Card>
  );
}
