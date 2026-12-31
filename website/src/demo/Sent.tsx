import { useEffect, useState } from 'react';
import SendMark from '@app/components/send/SendMark';
import { fmtGmd, fmtUsd } from '@app/utils/money';
import { Button } from '@/components/ui/button';
import type { Quote } from '@/shim/navigation';

export function Sent({ quote, onDone }: { quote: Quote; onDone: () => void }) {
  const [landed, setLanded] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLanded(true), 2600); return () => clearTimeout(t); }, []);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-[18px] bg-primary p-7 text-center text-[15px] text-white">
      <SendMark state={landed ? 'done' : 'busy'} color="#12A150" size={88} />
      <span className="font-bold text-[30px]">{landed ? fmtGmd(quote.receiveGmd) : 'On its way'}</span>
      <span>You pay {fmtUsd(quote.totalUsd)}, fee {fmtUsd(quote.feeUsd)} included</span>
      <span className="opacity-85">This is a demo. No money moves.</span>
      <Button variant="outline" className="border-0 px-[34px] text-base" onClick={onDone}>Try another amount</Button>
    </div>
  );
}
