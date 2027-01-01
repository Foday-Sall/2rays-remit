import { useState, type FormEvent } from 'react';
import { ask } from '@/components/confirm/confirm';
import { Button } from '@/components/ui/button';
import { SectionHeader } from '@/components/SectionHeader';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import { useAction } from '@/hooks/useAction';
import { when } from '@/lib/format';
import { fees, limits } from './fields';
import { NumberFields } from './NumberFields';
import type { Pricing } from '@/lib/types';
import { IconTile } from '@/components/Icon';
import { LineIcon } from '@/components/LineIcon';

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
      <Card className="gap-5">
        <SectionHeader icon="rates" title="Rate and fees" note={`Last changed ${when(p.updatedAt)}`} />
        <CardContent className="grid gap-6">
          <FieldGroup className="grid grid-cols-1 gap-5 md:grid-cols-2"><NumberFields fields={fees(p)} values={values} onChange={set} /></FieldGroup>
          <Separator />
          <FieldSet className="gap-0">
            <FieldLegend className="flex items-center gap-3"><IconTile name="gauge" />Limits for every customer</FieldLegend>
            <FieldDescription className="mb-4">To give one person a different limit, open them in Customers and press Change limits.</FieldDescription>
            <FieldGroup className="grid grid-cols-1 gap-5 md:grid-cols-2"><NumberFields fields={limits(p)} values={values} onChange={set} /></FieldGroup>
          </FieldSet>
          <Field orientation="horizontal">
            <Switch id="r-block" checked={block} onCheckedChange={setBlock} />
            <FieldLabel htmlFor="r-block">Stop a customer from sending when they dispute a payment</FieldLabel>
          </Field>
        </CardContent>
        <CardFooter><Button type="submit" disabled={save.isPending}>{save.isPending ? <Spinner /> : <LineIcon name="check" />}Save</Button></CardFooter>
      </Card>
    </form>
  );
}
