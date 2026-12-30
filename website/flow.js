import React, { useEffect, useRef, useState } from 'react';
import { SvgXml } from 'react-native-svg';
import { svgName } from '../src/components/brand/svgName';
import { View } from 'react-native';
import { USFlag, GambiaFlag } from '../src/components/brand/Flags';
import { WALLETS } from '../src/utils/providers';
import cashPickup from '../src/icons/payout/cashPickup';
import { useLivePricing } from '../src/services/send/pricing';

const PLACES = [...WALLETS.map((w) => ({ name: w.name, svg: w.svg, fit: w.fit })), { name: 'Cash pickup', svg: cashPickup }];
const NAMES = { 'Cash pickup': 'Ready for cash pickup' };

export default function Flow() {
  const box = useRef(null);
  const [turn, setTurn] = useState(0);
  const [seen, setSeen] = useState(false);
  const { pricing } = useLivePricing();
  const gets = pricing ? Math.floor(50 * pricing.rate).toLocaleString('en-US') : '...';
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.3 });
    watcher.observe(box.current);
    return () => watcher.disconnect();
  }, []);
  useEffect(() => {
    if (!seen || still) return undefined;
    const id = setInterval(() => setTurn((n) => n + 1), 3600);
    return () => clearInterval(id);
  }, [seen, still]);

  const place = PLACES[turn % PLACES.length];
  return (
    <div ref={box} className={`flow${seen && !still ? ' go' : ''}${still ? ' still' : ''}`} role="img" aria-label={`Fifty dollars sent from the USA arrives as ${pricing ? gets : ''} dalasi in The Gambia`}>
      <div className="end">
        <View><USFlag size={40} /></View>
        <small>You send</small>
        <strong>$50</strong>
        <em>from the USA</em>
      </div>
      <div className="way" key={`w${turn}`}><i /><b>$</b></div>
      <div className="end get" key={`g${turn}`}>
        <View><GambiaFlag size={40} /></View>
        <small>Fatou gets</small>
        <strong>D {gets}</strong>
        <span className="to">
          <SvgXml xml={svgName(place.svg)[0]} width={place.fit ? 62 : 40} height={40} />
          {NAMES[place.name] || `in ${place.name}`}
        </span>
        <u aria-hidden="true">✓</u>
      </div>
    </div>
  );
}
