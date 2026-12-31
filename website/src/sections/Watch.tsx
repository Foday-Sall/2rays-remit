import { useEffect, useRef, useState } from 'react';
import poster from '@/images/poster.webp';
import { Section } from '@/components/Section';
import { Button } from '@/components/ui/button';
import { useOnScreen } from '@/hooks/useOnScreen';

export function Watch() {
  const [box, near] = useOnScreen<HTMLDivElement>({});
  const video = useRef<HTMLVideoElement>(null);
  const [ended, setEnded] = useState(false);
  // The video is left alone until the visitor scrolls to it.
  useEffect(() => { if (near && video.current) video.current.preload = 'metadata'; }, [near]);
  const finish = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    setEnded(true);
  };
  return (
    <Section id="watch" soft className="text-center">
      <h2>See it in action</h2>
      <div ref={box}>
        {/* Phone browsers put buttons over the last frame's text, so the controls hide at the end. */}
        <video ref={video} controls={!ended} playsInline preload="none" poster={poster} src="/intro.mp4" aria-label="2Rays Remit intro video" onEnded={finish} onPlay={() => setEnded(false)}
          className="mx-auto mt-[30px] block aspect-[9/16] w-full max-w-[360px] rounded-[28px] bg-footer" />
        {ended && <Button className="mt-4 text-[17px]" onClick={() => video.current?.play()}>Watch again</Button>}
      </div>
    </Section>
  );
}
