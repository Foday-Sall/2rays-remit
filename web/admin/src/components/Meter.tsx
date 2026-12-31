import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

export const Meter = ({ part, hot, className }: { part: number; hot?: boolean; className?: string }) => (
  <Progress value={Math.min(100, Math.max(0, part * 100))} className={cn('h-2 bg-[#eaf1d3] *:data-[slot=progress-indicator]:bg-brand', hot && '*:data-[slot=progress-indicator]:bg-[#c2410c]', className)} />
);
