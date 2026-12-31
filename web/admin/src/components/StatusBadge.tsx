import type { ComponentProps } from 'react';
import { Badge } from '@/components/ui/badge';
import { STATUS, type Tone } from '@/lib/words';
import { cn } from '@/lib/utils';

const TONES = {
  plain: 'bg-border text-[#4e5268]', green: 'bg-[#e3f4ea] text-success', amber: 'bg-[#fdf1dd] text-warning',
  blue: 'bg-[#e4e8fc] text-info', red: 'bg-[#fbe3e3] text-destructive', white: 'bg-card text-foreground',
};

export const Tag = ({ tone, className, ...props }: ComponentProps<typeof Badge> & { tone?: Tone }) => <Badge variant="secondary" className={cn('px-3 text-[13px] font-semibold', TONES[tone || 'plain'], className)} {...props} />;

export function StatusBadge({ status }: { status: string }) {
  const [label, tone] = STATUS[status] || [status, 'amber' as const];
  return <Tag tone={tone}>{label}</Tag>;
}
