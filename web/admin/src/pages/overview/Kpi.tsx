import type { ReactNode } from 'react';
import { NavIcon } from '@/components/NavIcon';
import type { ICONS } from '@/components/navIconShapes';
import { Spark } from '@/components/Spark';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type Props = { dark?: boolean; label: string; icon: keyof typeof ICONS; value: ReactNode; note: ReactNode; line: number[] };

export function Kpi({ dark, label, icon, value, note, line }: Props) {
  const soft = dark && 'text-[#b3b6c9]';
  return (
    <Card className={cn('justify-between gap-2 py-4 md:py-5', dark && 'bg-primary text-primary-foreground [&_.ico]:[--a:#14172b] [&_.ico]:[--b:#14172b] [&_.ico]:[--c:#fff]')}>
      <CardHeader className="gap-1 px-4 max-xl:grid-cols-1! md:px-5">
        <CardDescription className={cn(soft)}>{label}</CardDescription>
        <CardTitle className="text-[28px] leading-tight font-medium tracking-tight xl:text-[34px]">{value}</CardTitle>
        <CardAction className={cn('hidden size-[38px] place-items-center rounded-full xl:grid', dark ? 'bg-[#c6ee3a]' : 'bg-secondary')}><NavIcon name={icon} /></CardAction>
      </CardHeader>
      <CardContent className="grid gap-2 px-4 md:px-5">
        <CardDescription className={cn(soft)}>{note}</CardDescription>
        <Spark values={line} dark={dark} />
      </CardContent>
    </Card>
  );
}
