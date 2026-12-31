import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';

// choices: [value, label, count]
export const Chips = ({ label, choices, value, onPick, onCard, className }) => (
  <ToggleGroup type="single" aria-label={label} value={value || 'all'} onValueChange={(v) => v && onPick(v === 'all' ? '' : v)} spacing={1.5}
    className={cn('max-w-full overflow-x-auto [scrollbar-width:none] md:flex-wrap', className)}>
    {choices.map(([key, text, count]) => (
      <ToggleGroupItem key={key} value={key || 'all'} className={cn('h-9 shrink-0 rounded-full! px-4 text-muted-foreground data-[state=on]:bg-primary data-[state=on]:text-white', onCard ? 'bg-secondary' : 'bg-card')}>
        {text}{count === undefined ? null : <span className="ml-1 opacity-75">{count}</span>}
      </ToggleGroupItem>
    ))}
  </ToggleGroup>
);
