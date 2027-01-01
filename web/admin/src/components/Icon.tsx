import { ICONS } from './navIconShapes';
import { PAGE_ICONS } from './pageIconShapes';

const ALL = { ...ICONS, ...PAGE_ICONS };
export type IconName = keyof typeof ALL;
type Props = { name: IconName; on?: boolean; small?: boolean };

// The shapes are our own fixed drawings, never anything from the server.
export const Icon = ({ name, on, small }: Props) => (
  <span className={`ico ${name} flex shrink-0 ${on ? 'on' : ''} ${small ? 'sm' : ''}`}>
    <svg viewBox="0 0 32 32" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ALL[name] }} />
  </span>
);

// An icon in its own green circle.
export const IconTile = ({ name }: { name: IconName }) => <span className="grid size-11 shrink-0 place-items-center rounded-full bg-lime"><Icon name={name} on /></span>;
