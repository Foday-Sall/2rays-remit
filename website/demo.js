import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { View, Text, Pressable } from 'react-native';
import { SvgXml } from 'react-native-svg';
import Amount from '../src/screens/send/Amount';
import TransferIllustration from '../src/components/brand/TransferIllustration';
import MetalCard from '../src/components/brand/MetalCard';
import AssemblingLogo from '../src/components/brand/AssemblingLogo';
import MoneyFlight from '../src/components/send/MoneyFlight';
import SuccessBurst from '../src/components/ui/SuccessBurst';
import { DemoNav } from './shim/navigation';
import remitLogo from '../src/icons/remitLogo';
import { fmtGmd, fmtUsd } from '../src/utils/format';
import { fonts, colors } from '../src/theme';

// Replays an animation each time it scrolls into view.
function WhenSeen({ children, every }) {
  const box = useRef(null);
  const [run, setRun] = useState(0);
  useEffect(() => {
    let timer;
    const watcher = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (!entry.isIntersecting) return;
      setRun((n) => n + 1);
      if (every) timer = setInterval(() => setRun((n) => n + 1), every);
    }, { threshold: 0.4 });
    watcher.observe(box.current);
    return () => { watcher.disconnect(); clearInterval(timer); };
  }, [every]);
  return <div ref={box}><React.Fragment key={run}>{children}</React.Fragment></div>;
}

function Sent({ quote, onDone }) {
  const [landed, setLanded] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLanded(true), 2600); return () => clearTimeout(t); }, []);
  const line = { fontFamily: fonts.regular, color: '#fff', textAlign: 'center', fontSize: 15 };
  return (
    <View style={{ flex: 1, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 18 }}>
      {landed ? <SuccessBurst size={84} /> : <MoneyFlight width={300} ms={2400} />}
      <Text style={{ ...line, fontFamily: fonts.bold, fontSize: 30 }}>{landed ? fmtGmd(quote.receiveGmd) : 'On its way'}</Text>
      <Text style={line}>{`You pay ${fmtUsd(quote.totalUsd)}, fee ${fmtUsd(quote.feeUsd)} included`}</Text>
      <Text style={{ ...line, opacity: 0.85 }}>This is a demo. No money moves.</Text>
      <Pressable onPress={onDone} accessibilityRole="button" style={{ backgroundColor: '#fff', borderRadius: 28, paddingVertical: 14, paddingHorizontal: 34 }}>
        <Text style={{ fontFamily: fonts.bold, color: colors.blue, fontSize: 16 }}>Try another amount</Text>
      </Pressable>
    </View>
  );
}

function Phone() {
  const [quote, setQuote] = useState(null);
  const nav = useMemo(() => ({ navigate: (_, p) => setQuote(p.quote), goBack() {} }), []);
  return (
    <DemoNav.Provider value={nav}>
      {quote ? <Sent quote={quote} onDone={() => setQuote(null)} /> : <Amount />}
    </DemoNav.Provider>
  );
}

const mount = (id, node) => createRoot(document.getElementById(id)).render(node);
// the video is left alone until the visitor scrolls near it
const video = document.querySelector('video');
if (video) {
  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    video.preload = 'metadata';
    near.disconnect();
  });
  near.observe(video);
  // phone browsers put their skip buttons over the middle of the last frame, right on its text
  const again = document.getElementById('again');
  const showEnd = (ended) => { video.controls = !ended; again.hidden = !ended; };
  video.addEventListener('ended', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    showEnd(true);
  });
  video.addEventListener('play', () => showEnd(false));
  again.addEventListener('click', () => video.play());
}

// the artwork's own lettering is unreadable at header size, so show the mark only; page.html writes the name
const mark = remitLogo.replace(/<path id="word-[^>]*\/>/g, '').replace(/viewBox="[^"]*" width="800" height="889"/, 'viewBox="60 0 640 760"');
mount('logo', <SvgXml xml={mark} width={34} height={40} />);
mount('hero-art', <View style={{ width: '100%' }}><TransferIllustration s={(n) => n * (Math.min(window.innerWidth - 40, 520) / 480)} /></View>);
mount('phone', <Phone />);
mount('flight', <WhenSeen every={4200}><View style={{ alignItems: 'center' }}><MoneyFlight width={Math.min(window.innerWidth - 56, 520)} ms={2800} /></View></WhenSeen>);
mount('card', <View style={{ alignItems: 'center', paddingVertical: 16 }}><MetalCard width={Math.min(window.innerWidth - 64, 360)} /></View>);
mount('big-logo', <WhenSeen><View style={{ alignItems: 'center' }}><AssemblingLogo width={150} /></View></WhenSeen>);
