import TransferIllustration from '@app/components/brand/TransferIllustration';

export default function HeroArt() {
  const scale = Math.min(window.innerWidth - 40, 520) / 480;
  return <TransferIllustration s={(n) => n * scale} />;
}
