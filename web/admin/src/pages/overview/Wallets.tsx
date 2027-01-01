import { Donut } from '@/components/Donut';
import { Nothing } from '@/components/EmptyState';
import { SectionHeader } from '@/components/SectionHeader';
import { WalletLogo } from '@/components/WalletLogo';
import { Card, CardContent } from '@/components/ui/card';
import { round, total } from '@/lib/format';
import type { Wallet } from '@/lib/types';
import { WALLETS } from '@/lib/words';

// Each wallet keeps its colour, whatever its rank.
const COLOURS: Record<string, string> = { wave: '#2a62c9', afrimoney: '#8a4fc0', qmoney: '#d9541e', aps: '#5d8a00', yonna: '#0a8fa3', bank: '#b07d00' };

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
