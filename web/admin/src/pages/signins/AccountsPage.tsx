import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Chips } from '@/components/Chips';
import { accountCounts } from '@/lib/queries';
import { AccountList } from './AccountList';
import { LatestList } from './LatestList';
import type { PageProps } from '..';

export function AccountsPage({ route }: PageProps) {
  const [only, setOnly] = useState(route.filter);
  const n = useQuery(accountCounts()).data;
  return (
    <>
      <Chips label="Which accounts" choices={[['', 'Everyone', n?.people, 'customers'], ['open', 'Signed in now', n?.open, 'phone'], ['latest', 'Latest sign-ins', undefined, 'clock'], ['banned', 'Banned', n?.banned, 'lock']]} value={only} onPick={setOnly} />
      {only === 'latest' ? <LatestList /> : <AccountList key={only} only={only} q={route.q} />}
    </>
  );
}
