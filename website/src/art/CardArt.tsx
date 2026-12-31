import MetalCard from '@app/components/brand/MetalCard';

export default function CardArt() {
  return <div className="flex justify-center py-4"><MetalCard width={Math.min(window.innerWidth - 64, 360)} /></div>;
}
