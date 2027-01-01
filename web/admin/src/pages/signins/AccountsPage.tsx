import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Chips } from '@/components/Chips';
import { accountCounts } from '@/lib/queries';
import { AccountList } from './AccountList';
import { LatestList } from './LatestList';
import { PeopleUseCard } from './PeopleUseCard';
import { SessionList } from './SessionList';
import type { PageProps } from '..';

export function AccountsPage({ route }: PageProps) {
  const [only, setOnly] = useState(route.filter);
  const n = useQuery(accountCounts()).data;
  return (
    <>
      <Chips label="Which accounts" choices={[['', 'Everyone', n?.people, 'customers'], ['sessions', 'Open sessions', n?.sessions, 'phone'], ['latest', 'Latest sign-ins', undefined, 'clock'], ['failed', 'Failed', n?.refused, 'stop'], ['banned', 'Banned', n?.banned, 'lock']]} value={only} onPick={setOnly} />
      {!only && !route.q && <PeopleUseCard />}
      {only === 'sessions' ? <SessionList /> : only === 'latest' || only === 'failed' ? <LatestList key={only} refused={only === 'failed'} /> : <AccountList key={only} only={only} q={route.q} />}
    </>
  );
}
