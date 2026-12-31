import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

const initials = (name?: string | null) => (name || '?').split(/[\s@]+/).slice(0, 2).map((w) => [...w][0] || '').join('').toUpperCase();

export const Face = ({ name, big }: { name?: string | null; big?: boolean }) => (
  <Avatar aria-hidden="true" className={cn('size-[42px]', big && 'size-[68px] rounded-[20px] md:size-[100px] md:rounded-[28px]')}>
    <AvatarFallback className={cn('bg-secondary text-sm font-semibold text-foreground', big && 'rounded-[20px] bg-primary text-2xl text-white md:rounded-[28px] md:text-4xl')}>{initials(name)}</AvatarFallback>
  </Avatar>
);
