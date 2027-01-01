import { useState, type FormEvent } from 'react';
import { ask } from '@/components/confirm/confirm';
import { LineIcon } from '@/components/LineIcon';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import { useAction } from '@/hooks/useAction';
import { when } from '@/lib/format';
import type { Pricing } from '@/lib/types';
import { ExampleCard } from './ExampleCard';
import { changed, COSTS, LIMITS, PRICE, SAFETY, startValues } from './fields';
import { SettingsCard } from './SettingsCard';

export function RatesForm({ settings: p }: { settings: Pricing }) {
  const [values, setValues] = useState(() => startValues(p));
  const [block, setBlock] = useState(p.blockOnDispute), [hold, setHold] = useState(p.holdRisky);
  const save = useAction();
  const set = (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }));
  const changes = [...changed(p, values), ...(block === p.blockOnDispute ? [] : [`Stop a customer after a dispute: ${block ? 'on' : 'off'}`]), ...(hold === p.holdRisky ? [] : [`Hold risky cards: ${hold ? 'on' : 'off'}`])];
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (await ask('Save these changes?', `${changes.join('. ')}. Customers get them at once.`, { yes: 'Save' })) save.mutate({ path: '/admin/api/pricing', method: 'PUT', body: { ...values, blockOnDispute: block, holdRisky: hold }, message: 'Saved' });
  };
  return (
    <form onSubmit={submit} className="grid gap-3">
      <ExampleCard values={values} />
      <SettingsCard group={PRICE} values={values} onChange={set} />
      <SettingsCard group={COSTS} values={values} onChange={set} wide />
      <SettingsCard group={LIMITS} values={values} onChange={set} />
      <SettingsCard group={SAFETY} values={values} onChange={set}>
        <Field orientation="horizontal">
          <Switch id="r-block" checked={block} onCheckedChange={setBlock} />
          <FieldLabel htmlFor="r-block">Stop a customer from sending when they dispute a payment</FieldLabel>
        </Field>
        <Field orientation="horizontal">
          <Switch id="r-hold" checked={hold} onCheckedChange={setHold} />
          <FieldLabel htmlFor="r-hold">Wait for me when Stripe says a card may be stolen</FieldLabel>
        </Field>
      </SettingsCard>
      <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-3 rounded-3xl bg-card px-5 py-3.5 shadow-[0_-4px_24px_rgb(20_23_43/0.08)]">
        <p className="flex-1 text-sm text-muted-foreground">{changes.length ? `${changes.length} ${changes.length === 1 ? 'change' : 'changes'} not saved yet` : `Last changed ${when(p.updatedAt)}`}</p>
        {!!changes.length && <Button type="button" variant="secondary" onClick={() => { setValues(startValues(p)); setBlock(p.blockOnDispute); setHold(p.holdRisky); }}>Undo</Button>}
        <Button type="submit" disabled={save.isPending || !changes.length}>{save.isPending ? <Spinner /> : <LineIcon name="check" />}Save</Button>
      </div>
    </form>
  );
}
