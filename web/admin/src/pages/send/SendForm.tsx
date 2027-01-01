import { SectionHeader } from '@/components/SectionHeader';
import { SelectField } from '@/components/SelectField';
import { TextField } from '@/components/TextField';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import type { Pricing } from '@/lib/types';
import { PaidFields, type Bind } from './PaidFields';
import { useSendForm } from './useSendForm';
import { WalletPicker } from './WalletPicker';
import { LineIcon } from '@/components/LineIcon';

const HOW: [string, string][] = [['', 'Not paid, I am sending my own money'], ['zelle', 'Zelle'], ['cash', 'Cash'], ['other', 'Another way']];

export function SendForm({ price, onSent }: { price: Pricing; onSent: () => void }) {
  const { f, set, submit, sending } = useSendForm(price, onSent);
  const bind: Bind = (key) => ({ value: String(f[key]), onChange: (e) => set(key, e.target.value) });
  return (
    <form onSubmit={submit}>
      <Card className="gap-5">
        <SectionHeader icon="send" title="Send money from the Waychit balance" />
        <CardContent>
          <FieldGroup className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <SelectField icon="cash" id="p-paid" label="How were you paid?" className="md:col-span-2" options={HOW} value={f.paidBy} onPick={(v) => set('paidBy', v)} />
            {f.paidBy && <PaidFields f={f} bind={bind} />}
            <WalletPicker value={f.channel} onPick={(v) => set('channel', v)} />
            {f.channel === 'bank'
              ? <TextField icon="bank" id="p-account" label="Account number" inputMode="numeric" required maxLength={24} autoComplete="off" {...bind('account')} />
              : <TextField icon="phone" id="p-phone" label="Phone number" inputMode="numeric" required placeholder="83 or 87 and 7 more digits" maxLength={13} {...bind('phone')} />}
            <TextField icon="cash" id="p-amount" label="Amount in dalasi" type="number" min="1" step="1" required inputMode="numeric" {...bind('amount')}
              note={f.fromDollars ? `At D ${price.rate} for $1, after our fee and Waychit's cost. You can change it.` : ''} />
            <TextField icon="person" id="p-name" label="Name of who receives it (optional)" maxLength={100} {...bind('name')} />
            <TextField icon="note" id="p-note" label="Note for your records (optional)" maxLength={200} {...bind('note')} />
          </FieldGroup>
        </CardContent>
        <CardFooter><Button type="submit" disabled={sending}>{sending ? <Spinner /> : <LineIcon name="plane" />}Review and send</Button></CardFooter>
      </Card>
    </form>
  );
}
