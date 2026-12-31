import { Card } from '@/components/ui/card';

export const Empty = ({ children }) => <Card className="items-center py-10 text-muted-foreground">{children}</Card>;
export const Nothing = ({ children = 'Nothing here yet' }) => <p className="py-7 text-center text-muted-foreground">{children}</p>;
