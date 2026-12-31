import { Button } from '@/components/ui/button';
import type { Cursor } from '@/hooks/useCursor';

export function Pager<T>({ cursor, rows, id }: { cursor: Cursor; rows: T[]; id: (row: T) => string }) {
  if (cursor.first && rows.length < 50) return null;
  return (
    <div className="flex justify-center gap-2">
      <Button variant="card" disabled={cursor.first} onClick={cursor.back}>Previous</Button>
      <Button variant="card" disabled={rows.length < 50} onClick={() => cursor.next(id(rows[rows.length - 1]))}>Next</Button>
    </div>
  );
}
