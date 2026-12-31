import { lazy } from 'react';
import { LoadNear } from '@/components/LoadNear';
import { Section } from '@/components/Section';

const Route = lazy(() => import('@/flow/Route'));

export const Journey = () => (
  <Section className="text-center">
    <h2>From the USA to The Gambia</h2>
    <p className="mx-auto mt-3.5 mb-9">You send dollars. Your family receives dalasi in their wallet.</p>
    <LoadNear className="min-h-[548px] min-[760px]:min-h-[240px]"><Route /></LoadNear>
  </Section>
);
