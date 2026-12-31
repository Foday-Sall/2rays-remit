import { Nothing } from '@/components/Empty';
import { Heading } from '@/components/Heading';
import { Meter } from '@/components/Meter';
import { Card } from '@/components/ui/card';
import { round } from '@/lib/format';
import { WALLETS } from '@/lib/words';
import type { Wallet } from '@/lib/types';

export function Wallets({ wallets }: { wallets: Wallet[] }) {
  const most = Math.max(...wallets.map((w) => w.cents), 1);
  return (
    <Card>
      <Heading note="Last 30 days">Where the money goes</Heading>
      {wallets.length ? (
        <div className="mt-5 grid gap-4">
          {wallets.map((w) => (
            <div key={w.channel} className="grid grid-cols-[92px_1fr_auto] items-center gap-3">
              <span>{WALLETS[w.channel] || w.channel}</span>
              <Meter part={w.cents / most} />
              <b className="min-w-[58px] text-right">{round(w.cents)}</b>
            </div>
          ))}
        </div>
      ) : <Nothing />}
    </Card>
  );
}
