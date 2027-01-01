import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Chips } from '@/components/Chips';
import { Card } from '@/components/ui/card';
import { gmd, usd } from '@/lib/format';
import { example } from './example';
import type { Values } from './fields';

const Big = ({ label, value }: { label: string; value: string }) => <div><p className="text-sm text-lime-text">{label}</p><p className="text-[30px] leading-tight font-semibold tracking-tight md:text-[38px]">{value}</p></div>;

// One send worked out with the numbers in the boxes, so a change shows before it is saved.
export function ExampleCard({ values }: { values: Values }) {
  const [amount, setAmount] = useState('100');
  const e = example(Number(amount), values);
  const parts = e && [['They send', usd(Number(amount) * 100)], ['Stripe takes', usd(e.toStripe)], ['Waychit takes', usd(e.toWaychit)], ['You keep', usd(e.keep)]];
  return (
    <Card className="gap-5 bg-lime px-5 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">If someone sends ${amount}</h2>
        <Chips label="Example amount" choices={[['50', '$50'], ['100', '$100'], ['500', '$500']]} value={amount} onPick={setAmount} />
      </div>
      {e && parts ? (
        <>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2"><Big label="Their card pays" value={usd(e.pays)} /><ArrowRight aria-hidden="true" className="size-6 text-lime-text" /><Big label="Family gets" value={gmd(e.gets)} /></div>
          <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {parts.map(([k, v], i) => <div key={k} className={i === 3 ? 'rounded-2xl bg-primary px-4 py-3 text-white' : 'rounded-2xl bg-white/60 px-4 py-3'}><dt className={i === 3 ? 'text-sm text-white/75' : 'text-sm text-lime-text'}>{k}</dt><dd className="text-xl font-semibold tracking-tight">{v}</dd></div>)}
          </dl>
        </>
      ) : <p>Fill in every box to see the example.</p>}
    </Card>
  );
}
