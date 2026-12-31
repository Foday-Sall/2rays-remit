import { WALLETS } from '@app/utils/providers';
import { Drawing } from '@/components/Drawing';

export default function Wallets() {
  return (
    <ul aria-label="Wallets they can use" className="mx-auto mt-9 flex max-w-[820px] flex-wrap justify-center gap-x-7 gap-y-4 font-bold text-[15px]">
      {WALLETS.map((w) => <li key={w.name} className="flex items-center gap-2"><Drawing svg={w.svg} width={w.fit ? 50 : 32} height={32} />{w.name}</li>)}
    </ul>
  );
}
