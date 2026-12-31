import { LineIcon } from '@/components/LineIcon';
import { Outcome } from '@/components/Outcome';
import { StatusBadge } from '@/components/StatusBadge';
import { when } from '@/lib/format';
import type { Line } from './historyLines';

export const HistoryLine = ({ line }: { line: Line }) => (
  <div className="flex items-center gap-3 py-2.5">
    <span className="grid size-[42px] shrink-0 place-items-center rounded-full bg-lime text-brand-ink"><LineIcon name={line.icon} /></span>
    <span className="min-w-0 flex-1"><b className="block">{line.text}</b><span className="block text-sm break-words text-muted-foreground">{[when(line.at), line.note].filter(Boolean).join(', ')}</span></span>
    {line.outcome && <Outcome status={line.outcome} />}
    {line.status && <StatusBadge status={line.status} />}
  </div>
);
