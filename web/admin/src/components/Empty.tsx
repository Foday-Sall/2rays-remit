import { Card } from '@/components/ui/card';
import type { ReactNode } from 'react';

export const Empty = ({ children }: { children: ReactNode }) => <Card className="items-center py-10 text-muted-foreground">{children}</Card>;
export const Nothing = ({ children = 'Nothing here yet' }: { children?: ReactNode }) => <p className="py-7 text-center text-muted-foreground">{children}</p>;
