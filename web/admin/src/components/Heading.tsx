import type { ReactNode } from 'react';

export const Heading = ({ children, note }: { children: ReactNode; note?: string }) => (
  <div>
    <h2 className="text-lg font-semibold tracking-tight">{children}</h2>
    {note && <p className="text-sm text-muted-foreground">{note}</p>}
  </div>
);
