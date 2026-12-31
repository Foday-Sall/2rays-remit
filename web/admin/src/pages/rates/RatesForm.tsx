import { useState, type FormEvent } from 'react';
import { ask } from '@/components/confirm/confirm';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { useAction } from '@/hooks/useAction';
import { when } from '@/lib/format';
import { fees, limits } from './fields';
import { NumberFields } from './NumberFields';
import type { Pricing } from '@/lib/types';

export function RatesForm({ settings: p }: { settings: Pricing }) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries([...fees(p), ...limits(p)].map(([key, , value]) => [key, String(value)])));
  const [block, setBlock] = useState(p.blockOnDispute);
  const save = useAction();
  const set = (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const summary = `Customers get them at once. $1 = D ${values.rate}, our fee ${values.feePercent}%, up to $${values.maxUsd} a send, $${values.dailyUsd} in 24 hours and $${values.monthlyUsd} in 30 days.`;
    if (await ask('Change the live settings?', summary, { yes: 'Save' })) save.mutate({ path: '/admin/api/pricing', method: 'PUT', body: { ...values, blockOnDispute: block }, message: 'Saved' });
  };
  return (
    <form onSubmit={submit}>
      <Card className="grid gap-3.5 md:grid-cols-2">
        <h2 className="text-lg font-semibold md:col-span-2">Rate and fees</h2>
        <NumberFields fields={fees(p)} values={values} onChange={set} />
        <h2 className="mt-2 text-lg font-semibold md:col-span-2">Limits for every customer</h2>
        <NumberFields fields={limits(p)} values={values} onChange={set} />
        <p className="text-sm text-muted-foreground md:col-span-2">To give one person a different limit, open them in Customers and press Change limits.</p>
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 md:col-span-2"><Checkbox checked={block} onCheckedChange={(v) => setBlock(v === true)} />Stop a customer from sending when they dispute a payment</label>
        <div className="md:col-span-2"><Button type="submit" disabled={save.isPending}>Save</Button></div>
        <p className="text-sm text-muted-foreground md:col-span-2">Last changed {when(p.updatedAt)}</p>
      </Card>
    </form>
  );
}
