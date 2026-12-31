import { ICONS } from './navIconShapes';

// The shapes are our own fixed drawings, never anything from the server.
export const NavIcon = ({ name, on }: { name: keyof typeof ICONS; on?: boolean }) => (
  <span className={`ico ${name} flex ${on ? 'on' : ''}`}>
    <svg viewBox="0 0 32 32" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[name] }} />
  </span>
);
