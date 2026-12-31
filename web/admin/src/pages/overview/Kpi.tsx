import { NavIcon } from '@/components/NavIcon';
import { Spark } from '@/components/Spark';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';
import type { ICONS } from '@/components/navIconShapes';

type Props = { dark?: boolean; label: string; icon: keyof typeof ICONS; value: ReactNode; note: ReactNode; line: number[] };

export const Kpi = ({ dark, label, icon, value, note, line }: Props) => (
  <Card className={cn('p-4 md:p-5', dark && 'bg-primary text-white [&_.ico]:[--a:#14172b] [&_.ico]:[--b:#14172b] [&_.ico]:[--c:#fff]')}>
    <div className="flex items-start justify-between gap-3">
      <span className={cn('text-sm', dark ? 'text-[#b3b6c9]' : 'text-muted-foreground')}>{label}</span>
      <span className={cn('hidden size-[38px] shrink-0 place-items-center rounded-full xl:grid', dark ? 'bg-[#c6ee3a]' : 'bg-secondary')}><NavIcon name={icon} /></span>
    </div>
    <b className="text-[28px] leading-tight font-medium tracking-tight xl:-mt-1.5 xl:text-[34px]">{value}</b>
    <div className={cn('text-sm', dark ? 'text-[#b3b6c9]' : 'text-muted-foreground')}>{note}</div>
    <Spark values={line} dark={dark} />
  </Card>
);
