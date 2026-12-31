import { Button } from '@/components/ui/button';

export function Pager({ cursor, rows, id = 'id' }) {
  if (cursor.first && rows.length < 50) return null;
  return (
    <div className="flex justify-center gap-2">
      <Button variant="card" disabled={cursor.first} onClick={cursor.back}>Previous</Button>
      <Button variant="card" disabled={rows.length < 50} onClick={() => cursor.next(rows.at(-1)[id])}>Next</Button>
    </div>
  );
}
