import { ICONS } from './icons';
import { cn } from '@/lib/utils';

export type IconName = keyof typeof ICONS;
type Props = { name: IconName; on?: boolean; small?: boolean; className?: string };

// The shapes are our own fixed drawings, never anything from the server. "on" plays the small move.
export const Icon = ({ name, on, small, className }: Props) => (
  <span className={cn(`ico ${name} flex shrink-0`, on && 'on', small && 'sm', className)}>
    <svg viewBox="0 0 64 64" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[name] }} />
  </span>
);

// An icon on its own soft circle.
export const IconTile = ({ name }: { name: IconName }) => <span className="grid size-12 shrink-0 place-items-center rounded-full bg-secondary [&_.ico_svg]:size-9"><Icon name={name} on /></span>;
