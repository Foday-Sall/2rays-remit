import type { ReactNode } from 'react';
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

type Props = { icon: ReactNode; title: string; tags?: ReactNode; lines: ReactNode[]; amount?: string; under?: string; actions?: ReactNode; children?: ReactNode };

// One transfer, payment, payout, dispute or ID.
export const RecordCard = ({ icon, title, tags, lines, amount, under, actions, children }: Props) => (
  <Card>
    <CardHeader>
      <div className="flex items-start gap-3">
        {icon}
        <div className="grid min-w-0 gap-1.5">
          <CardTitle className="flex flex-wrap items-center gap-2">{title}{tags}</CardTitle>
          <CardDescription className="break-words">{lines.map((line, i) => line && <p key={i}>{line}</p>)}</CardDescription>
        </div>
      </div>
      {amount && <CardAction className="text-right font-semibold whitespace-nowrap">{amount}{under && <p className="text-sm font-normal text-muted-foreground">{under}</p>}</CardAction>}
    </CardHeader>
    {children}
    {actions && <CardFooter className="flex-wrap gap-2">{actions}</CardFooter>}
  </Card>
);
