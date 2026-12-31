import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { WALLETS } from '@/lib/words';
import { Field } from './Field';
import { PaidFields, type Bind } from './PaidFields';
import { useSendForm } from './useSendForm';
import type { Pricing } from '@/lib/types';

export const SELECT = 'h-11 w-full rounded-2xl bg-card text-base';
const HOW = [['', 'Not paid, I am sending my own money'], ['zelle', 'Zelle'], ['cash', 'Cash'], ['other', 'Another way']];

export function SendForm({ price, onSent }: { price: Pricing; onSent: () => void }) {
  const { f, set, submit, sending } = useSendForm(price, onSent);
  const bind: Bind = (key) => ({ value: String(f[key]), onChange: (e) => set(key, e.target.value) });
  return (
    <form onSubmit={submit}>
      <Card className="grid gap-3.5 md:grid-cols-2">
        <h2 className="text-lg font-semibold md:col-span-2">Send money from the Waychit balance</h2>
        <Field id="p-paid" label="How were you paid?" wide>
          <NativeSelect id="p-paid" className={SELECT} {...bind('paidBy')}>{HOW.map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}</NativeSelect>
        </Field>
        {f.paidBy && <PaidFields f={f} bind={bind} />}
        <Field id="p-channel" label="Wallet">
          <NativeSelect id="p-channel" className={SELECT} {...bind('channel')}>{['wave', 'afrimoney', 'qmoney', 'yonna', 'aps'].map((c) => <NativeSelectOption key={c} value={c}>{WALLETS[c]}</NativeSelectOption>)}</NativeSelect>
        </Field>
        <Field id="p-phone" label="Phone number" inputMode="numeric" required placeholder="83 or 87 and 7 more digits" maxLength={13} {...bind('phone')} />
        <Field id="p-amount" label="Amount in dalasi" type="number" min="1" step="1" required inputMode="numeric" {...bind('amount')}
          note={f.fromDollars ? `At D ${price.rate} for $1, after our fee and Waychit's cost. You can change it.` : ''} />
        <Field id="p-name" label="Name of who receives it (optional)" maxLength={100} {...bind('name')} />
        <Field id="p-note" label="Note for your records (optional)" wide maxLength={200} {...bind('note')} />
        <div className="md:col-span-2"><Button type="submit" disabled={sending}>Review and send</Button></div>
      </Card>
    </form>
  );
}
