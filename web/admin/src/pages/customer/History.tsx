import { useState } from 'react';
import { Chips } from '@/components/Chips';
import { Nothing } from '@/components/EmptyState';
import { ItemList } from '@/components/ItemList';
import { SectionHeader } from '@/components/SectionHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { go } from '@/hooks/useRoute';
import { historyLines } from './historyLines';
import { HistoryLine } from './HistoryLine';
import type { Customer } from '@/lib/types';

export function History({ c }: { c: Customer }) {
  const [part, setPart] = useState('');
  const { sent, changed } = historyLines(c);
  const lines = (part === 'sent' ? sent : part === 'changed' ? changed : [...sent, ...changed]).toSorted((a, b) => Date.parse(b.at) - Date.parse(a.at));
  return (
    <Card>
      <SectionHeader icon="activity" title="History">
        <Chips onCard label="History" choices={[['', 'All', undefined, 'overview'], ['sent', 'Transfers', undefined, 'transfers'], ['changed', 'Changes', undefined, 'activity']]} value={part} onPick={setPart} />
      </SectionHeader>
      <CardContent className="px-3 md:px-4">{lines.length ? <ItemList>{lines.slice(0, 50).map((line, i) => <HistoryLine key={`${line.at}-${i}`} line={line} />)}</ItemList> : <Nothing />}</CardContent>
      {sent.length === 50 && <CardFooter className="justify-center"><Button variant="secondary" onClick={() => go('transfers', '', c.email)}>See all transfers</Button></CardFooter>}
    </Card>
  );
}
