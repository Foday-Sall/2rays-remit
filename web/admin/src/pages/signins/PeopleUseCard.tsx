import { useQuery } from '@tanstack/react-query';
import { BrandLogo } from '@/components/BrandLogo';
import { Card } from '@/components/ui/card';
import { deviceOf, methodOf, type Named } from '@/lib/device';
import { peopleUse } from '@/lib/queries';
import type { PeopleUse } from '@/lib/types';

type Count = Named & { count: number };

function countBrowsers(agents: PeopleUse['agents']) {
  const all = new Map<string, Count>();
  for (const { agent, sessions } of agents) {
    const { browser } = deviceOf(agent);
    all.set(browser.name, { ...browser, count: (all.get(browser.name)?.count ?? 0) + sessions });
  }
  return [...all.values()].toSorted((a, b) => b.count - a.count);
}

const Row = ({ title, items }: { title: string; items: Count[] }) => (
  <div className="grid content-start gap-3">
    <h2 className="text-sm text-muted-foreground">{title}</h2>
    <ul className="flex flex-wrap gap-x-7 gap-y-3">
      {items.map((i) => <li key={i.name} className="flex items-center gap-2.5"><BrandLogo name={i.logo} className="size-7" /><span><b className="block text-lg leading-none font-semibold">{i.count}</b><span className="text-sm text-muted-foreground">{i.name}</span></span></li>)}
      {!items.length && <li className="text-sm text-muted-foreground">Nobody yet</li>}
    </ul>
  </div>
);

export function PeopleUseCard() {
  const use = useQuery(peopleUse()).data;
  if (!use) return null;
  const ways = use.providers.flatMap((p) => { const way = methodOf(p.id); return way ? [{ name: way[0], logo: way[1], count: p.people }] : []; });
  return <Card className="grid gap-6 px-5 md:grid-cols-[auto_1fr] md:gap-14 md:px-6"><Row title="People sign in with" items={ways} /><Row title="Signed in now on" items={countBrowsers(use.agents)} /></Card>;
}
