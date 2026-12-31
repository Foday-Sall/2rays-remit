import { useEffect, useState } from 'react';
import gambiaFlag from '@app/icons/flags/gambiaFlagCircle';
import usFlag from '@app/icons/flags/usFlagCircle';
import { useLivePricing } from '@app/services/send/pricing';
import { Drawing } from '@/components/Drawing';
import { useOnScreen } from '@/hooks/useOnScreen';
import { cn } from '@/lib/utils';
import { PLACES } from './places';
import { RouteEnd } from './RouteEnd';

export default function Route() {
  const [box, seen] = useOnScreen<HTMLDivElement>({ threshold: 0.3 });
  const [turn, setTurn] = useState(0);
  const { pricing } = useLivePricing();
  const gets = pricing ? Math.floor(50 * pricing.rate).toLocaleString('en-US') : '...';
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    if (!seen || still) return undefined;
    const id = setInterval(() => setTurn((n) => n + 1), 3600);
    return () => clearInterval(id);
  }, [seen, still]);
  const place = PLACES[turn % PLACES.length];
  return (
    <div ref={box} role="img" aria-label={`Fifty dollars sent from the USA arrives as ${pricing ? gets : ''} dalasi in The Gambia`}
      className={cn('route mx-auto flex max-w-[820px] flex-col items-center min-[760px]:flex-row min-[760px]:justify-center', still ? 'still' : seen && 'go')}>
      <RouteEnd flag={usFlag} label="You send" amount="$50"><span className="flex min-h-11 items-center text-muted-foreground">from the USA</span></RouteEnd>
      <div key={`way${turn}`} className="relative my-1.5 h-[84px] w-0.5 min-[760px]:mx-1.5 min-[760px]:my-0 min-[760px]:h-0.5 min-[760px]:w-[170px]">
        <span className="absolute inset-0 border-l-3 border-dotted border-[#b9c6ec] min-[760px]:border-t-3 min-[760px]:border-l-0" />
        <span className="coin absolute grid size-[38px] place-items-center rounded-full bg-primary font-bold text-xl text-white">$</span>
      </div>
      <RouteEnd key={`end${turn}`} flag={gambiaFlag} label="Fatou gets" amount={`D ${gets}`} done>
        <span className="place flex min-h-11 items-center gap-2"><Drawing svg={place.svg} width={place.width} height={40} />{place.text}</span>
      </RouteEnd>
    </div>
  );
}
