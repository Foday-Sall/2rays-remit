import { Field } from './Field';
import type { ChangeEvent } from 'react';
import type { Form } from './payout';

export type Bind = (key: keyof Form) => { value: string; onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void };

// Zelle cannot tell our server that money arrived, so the admin looks in their bank app and types it in.
export function PaidFields({ f, bind }: { f: Form; bind: Bind }) {
  const zelle = f.paidBy === 'zelle';
  return (
    <>
      <Field id="p-dollars" label="Dollars you received" type="number" min="1" step="0.01" inputMode="decimal" required {...bind('dollars')} />
      <Field id="p-sender" label="Who paid you" maxLength={100} required {...bind('sender')} />
      <Field id="p-proof" label={zelle ? 'Zelle confirmation number (in your bank app)' : 'Receipt number (optional)'} wide maxLength={80} autoComplete="off" required={zelle} {...bind('proof')} />
      {zelle && <p role="status" className="text-sm text-muted-foreground md:col-span-2">Check your bank app first: send only after the money is really in your account. An email or screenshot can be fake.</p>}
    </>
  );
}
