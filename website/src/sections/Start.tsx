import { Section } from '@/components/Section';
import { Button } from '@/components/ui/button';

export const Start = () => (
  <Section id="start" className="flex flex-col items-start gap-6 min-[860px]:flex-row min-[860px]:items-center min-[860px]:justify-between">
    <div>
      <h2>Create your account on the web</h2>
      <p className="mt-3">Payments are still in test mode, so no money moves yet.</p>
    </div>
    <Button asChild className="shrink-0"><a href="/welcome">Create account</a></Button>
  </Section>
);
