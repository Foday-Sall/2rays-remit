import type { ChangeEvent } from 'react';
import { ShieldAlert } from 'lucide-react';
import { TextField } from '@/components/TextField';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { Form } from './payout';

export type Bind = (key: keyof Form) => { value: string; onChange: (e: ChangeEvent<HTMLInputElement>) => void };

// Zelle cannot tell our server that money arrived, so the admin looks in their bank app and types it in.
export function PaidFields({ f, bind }: { f: Form; bind: Bind }) {
  const zelle = f.paidBy === 'zelle';
  return (
    <>
      <TextField icon="rates" id="p-dollars" label="Dollars you received" type="number" min="1" step="0.01" inputMode="decimal" required {...bind('dollars')} />
      <TextField icon="person" id="p-sender" label="Who paid you" maxLength={100} required {...bind('sender')} />
      <TextField icon="hash" id="p-proof" label={zelle ? 'Zelle confirmation number (in your bank app)' : 'Receipt number (optional)'} className="md:col-span-2" maxLength={80} autoComplete="off" required={zelle} {...bind('proof')} />
      {zelle && (
        <Alert variant="warning" className="md:col-span-2">
          <ShieldAlert />
          <AlertTitle>Check your bank app first</AlertTitle>
          <AlertDescription>Send only after the money is really in your account. An email or screenshot can be fake.</AlertDescription>
        </Alert>
      )}
    </>
  );
}
