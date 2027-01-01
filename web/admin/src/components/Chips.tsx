import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import { Icon, type IconName } from '@/components/Icon';

type Props = { label: string; choices: [value: string, text: string, count?: number, icon?: IconName][]; value: string; onPick: (value: string) => void; onCard?: boolean; className?: string };

export const Chips = ({ label, choices, value, onPick, onCard, className }: Props) => (
  <ToggleGroup type="single" aria-label={label} value={value || 'all'} onValueChange={(v) => v && onPick(v === 'all' ? '' : v)} spacing={2}
    className={cn('max-w-full overflow-x-auto [scrollbar-width:none] md:flex-wrap', className)}>
    {choices.map(([key, text, count, icon]) => (
      <ToggleGroupItem key={key} value={key || 'all'} className={cn('h-9 pointer-coarse:h-12 shrink-0 rounded-full! px-4 text-muted-foreground data-[state=on]:bg-primary data-[state=on]:text-white', onCard ? 'bg-secondary' : 'bg-card')}>
        {icon && <Icon name={icon} small />}{text}{count === undefined ? null : <span className="ml-1">{count}</span>}
      </ToggleGroupItem>
    ))}
  </ToggleGroup>
);
