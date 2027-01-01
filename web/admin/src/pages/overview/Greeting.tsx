import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { Day } from '@/lib/types';

export function Greeting({ name, today, waiting }: { name: string; today: Day; waiting: number }) {
  const hour = new Date().getHours(), part = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  return (
    <Card className="justify-center">
      <CardHeader className="gap-1">
        <CardDescription>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</CardDescription>
        <CardTitle className="text-2xl leading-tight tracking-tight md:text-[28px]">Good {part}{name ? `, ${name}` : ''}</CardTitle>
        <CardDescription>{today.transfers === 1 ? '1 transfer' : `${today.transfers} transfers`} today. {waiting ? 'Something is waiting for you.' : 'Nothing is waiting for you.'}</CardDescription>
      </CardHeader>
    </Card>
  );
}
