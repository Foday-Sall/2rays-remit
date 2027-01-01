import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { usd } from '@/lib/format';
import type { Balance as Money } from '@/lib/types';
import { IconTile, type IconName } from '@/components/Icon';

const day = (s: string) => new Date(s).toLocaleDateString(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

const Stat = ({ icon, value, label }: { icon: IconName; value: string; label: string }) => <Card><CardHeader><IconTile name={icon} /><CardTitle className="text-[26px] font-medium tracking-tight">{value}</CardTitle><CardDescription>{label}</CardDescription></CardHeader></Card>;

function bank(payouts: Money['payouts']): [string, string] {
  const next = payouts.find((p) => p.status === 'pending' || p.status === 'in_transit');
  if (next) return [usd(next.amountCents), `Arrives in your bank ${day(next.arrives)}`];
  const last = payouts.find((p) => p.status === 'paid' || p.status === 'failed');
  if (!last) return [usd(0), 'Nothing sent to your bank yet'];
  return [usd(last.amountCents), last.status === 'paid' ? `Last sent to your bank, ${day(last.arrives)}` : `Did not reach your bank: ${last.failure || 'ask Stripe'}`];
}

export function Balance({ balance }: { balance: Money }) {
  const [value, label] = bank(balance.payouts);
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Stat icon="wallet" value={usd(balance.availableCents)} label="In Stripe, ready for your bank" />
      <Stat icon="clock" value={usd(balance.pendingCents)} label="In Stripe, still clearing" />
      <Stat icon="bank" value={value} label={label} />
    </div>
  );
}
