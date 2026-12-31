import { askNumbers } from '@/components/confirm/confirm';
import { LineIcon } from '@/components/LineIcon';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/useAction';
import { whole } from '@/lib/format';
import type { Customer, Num, Pricing } from '@/lib/types';

export function LimitsButton({ c, price, name, path }: { c: Customer; price: Pricing; name: string; path: string }) {
  const action = useAction();
  const change = async () => {
    const own = (v: Num | null) => (v ? +v : ''), same = (v: number) => `Same as everyone, ${whole(v)}`;
    const typed = await askNumbers(`Limits for ${name}`, 'Only for this person. Leave a box empty to use the same as everyone.', {
      yes: 'Save limits',
      fields: [
        ['maxUsd', 'Most in one send', own(c.max_usd), same(price.maxUsd), [100, 200, 500]],
        ['dailyUsd', 'Most in 24 hours', own(c.daily_usd), same(price.dailyUsd)],
        ['monthlyUsd', 'Most in 30 days', own(c.monthly_usd), same(price.monthlyUsd)],
      ],
    });
    if (typed) action.mutate({ path: `${path}/limits`, method: 'PUT', body: typed, message: 'Limits saved' });
  };
  return <Button disabled={action.isPending} onClick={change}><LineIcon name="limit" />Change limits</Button>;
}
