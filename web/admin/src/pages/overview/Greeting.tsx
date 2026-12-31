import { Card } from '@/components/ui/card';
import type { Day } from '@/lib/types';

export function Greeting({ name, today, waiting }: { name: string; today: Day; waiting: number }) {
  const hour = new Date().getHours(), part = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  return (
    <Card className="justify-center">
      <p className="text-sm text-muted-foreground">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      <p className="my-1 text-2xl leading-tight font-semibold tracking-tight md:text-[29px]">Good {part}{name ? `, ${name}` : ''}</p>
      <p className="text-sm text-muted-foreground">{today.transfers === 1 ? '1 transfer' : `${today.transfers} transfers`} today. {waiting ? 'Something is waiting for you.' : 'Nothing is waiting for you.'}</p>
    </Card>
  );
}
