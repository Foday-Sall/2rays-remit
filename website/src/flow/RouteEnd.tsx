import type { ReactNode } from 'react';
import { Drawing } from '@/components/Drawing';
import { Card } from '@/components/ui/card';

type Props = { flag: string; label: string; amount: string; children: ReactNode; done?: boolean };

export const RouteEnd = ({ flag, label, amount, children, done }: Props) => (
  <Card className="relative w-full max-w-[300px] items-center gap-0.5 rounded-[28px] px-5 pt-[26px] pb-[22px]">
    <Drawing svg={flag} width={40} height={40} />
    <small className="mt-3 text-[15px] text-muted-foreground">{label}</small>
    <strong className="font-black text-[44px] leading-[1.15] font-normal">{amount}</strong>
    {children}
    {done && <span aria-hidden="true" className="tick absolute top-3.5 right-3.5 grid size-[30px] place-items-center rounded-full bg-success text-[17px] text-white">✓</span>}
  </Card>
);
