import { useState } from 'react';
import { Chips } from '@/components/Chips';
import { Nothing } from '@/components/Empty';
import { Heading } from '@/components/Heading';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Heading>History</Heading>
        <Chips onCard label="History" choices={[['', 'All'], ['sent', 'Transfers'], ['changed', 'Changes']]} value={part} onPick={setPart} />
      </div>
      {lines.length ? <div className="mt-2 divide-y">{lines.slice(0, 50).map((line, i) => <HistoryLine key={`${line.at}-${i}`} line={line} />)}</div> : <Nothing />}
      {sent.length === 50 && <Button variant="secondary" className="mt-3 self-center" onClick={() => go('transfers', '', c.email)}>See all transfers</Button>}
    </Card>
  );
}
