import { Nothing } from '@/components/EmptyState';
import { Meter } from '@/components/Meter';
import { SectionHeader } from '@/components/SectionHeader';
import { Card, CardContent } from '@/components/ui/card';
import { round } from '@/lib/format';
import type { Wallet } from '@/lib/types';
import { WALLETS } from '@/lib/words';
import { WalletLogo } from '@/components/WalletLogo';

export function Wallets({ wallets }: { wallets: Wallet[] }) {
  const most = Math.max(...wallets.map((w) => w.cents), 1);
  return (
    <Card>
      <SectionHeader icon="wallet" title="Where the money goes" note="Last 30 days" />
      <CardContent className="grid gap-4">
        {wallets.length ? wallets.map((w) => (
          <div key={w.channel} className="grid grid-cols-[132px_1fr_auto] items-center gap-3">
            <span className="flex items-center gap-2"><WalletLogo id={w.channel} className="size-8" />{WALLETS[w.channel] || w.channel}</span>
            <Meter part={w.cents / most} />
            <b className="min-w-[58px] text-right">{round(w.cents)}</b>
          </div>
        )) : <Nothing />}
      </CardContent>
    </Card>
  );
}
