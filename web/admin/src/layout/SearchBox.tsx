import { Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { go, type Route } from '@/hooks/useRoute';

export function SearchBox({ route }: { route: Route }) {
  const [typed, setTyped] = useState({ for: '', text: '' });
  const key = `${route.view}?${route.q}`;
  const value = typed.for === key ? typed.text : route.q;
  const find = (e: FormEvent) => {
    e.preventDefault();
    go(route.view === 'signins' ? 'signins' : ['customers', 'customer'].includes(route.view) ? 'customers' : 'transfers', '', value.trim());
  };
  return (
    <form role="search" onSubmit={find} className="order-9 flex-[1_0_100%] lg:order-none lg:flex-[0_1_310px]">
      <InputGroup className="rounded-full border-transparent bg-card px-1 shadow-none">
        <InputGroupAddon><Search className="size-5" /></InputGroupAddon>
        <InputGroupInput type="search" aria-label="Search name, phone or email" placeholder="Search name, phone or email" value={value} onChange={(e) => setTyped({ for: key, text: e.target.value })} />
      </InputGroup>
    </form>
  );
}
