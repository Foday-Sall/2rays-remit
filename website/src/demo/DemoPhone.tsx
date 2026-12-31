import { useMemo, useState } from 'react';
import Amount from '@app/screens/send/Amount';
import { DemoNav, type Quote } from '@/shim/navigation';
import { Sent } from './Sent';

export default function DemoPhone() {
  const [quote, setQuote] = useState<Quote | null>(null);
  const nav = useMemo(() => ({ navigate: (_to: string, params: { quote: Quote }) => setQuote(params.quote), goBack() {} }), []);
  return <DemoNav.Provider value={nav}>{quote ? <Sent quote={quote} onDone={() => setQuote(null)} /> : <Amount />}</DemoNav.Provider>;
}
