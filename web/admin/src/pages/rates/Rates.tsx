import { useQuery } from '@tanstack/react-query';
import { Loading } from '@/components/Loading';
import { pricing } from '@/lib/queries';
import { RatesForm } from './RatesForm';

export function Rates() {
  // Always read again, so saving can never put old settings back.
  const settings = useQuery({ ...pricing(), refetchOnMount: 'always' });
  const fresh = { ...settings, data: settings.isFetchedAfterMount ? settings.data : undefined };
  return <Loading queries={[fresh]}>{(p) => <RatesForm key={p.updatedAt} settings={p} />}</Loading>;
}
