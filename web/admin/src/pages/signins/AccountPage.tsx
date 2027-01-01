import { useQuery } from '@tanstack/react-query';
import { Ban } from 'lucide-react';
import { Loading } from '@/components/Loading';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { account } from '@/lib/queries';
import type { Me } from '@/lib/types';
import { AccountActions } from './AccountActions';
import { AccountCard } from './AccountCard';
import { Devices } from './Devices';
import { PastSignIns } from './PastSignIns';

export function AccountPage({ id, me }: { id: string; me: Me }) {
  const data = useQuery(account(id));
  return (
    <Loading queries={[data]}>
      {(a) => (
        <>
          <AccountCard a={a} />
          {a.banned && <Alert variant="warning"><Ban /><AlertTitle>They cannot sign in.</AlertTitle><AlertDescription>Why: {a.ban_reason || 'no reason given'}</AlertDescription></Alert>}
          <AccountActions a={a} mine={a.email === me.email} />
          <div className="grid items-start gap-3 xl:grid-cols-2"><Devices a={a} /><PastSignIns a={a} /></div>
        </>
      )}
    </Loading>
  );
}
