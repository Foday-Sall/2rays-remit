import { xml as afrimoney } from '@wallets/afrimoney';
import { xml as aps } from '@wallets/apswallet';
import { xml as qmoney } from '@wallets/qmoney';
import { xml as wave } from '@wallets/wave';
import { xml as yonna } from '@wallets/yonna';
import { Field, FieldLabel } from '@/components/ui/field';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { WALLETS } from '@/lib/words';

// The same logos customers see in the app.
const LOGOS = Object.entries({ wave, afrimoney, qmoney, yonna, aps }).map(([id, svg]) => [id, `data:image/svg+xml,${encodeURIComponent(svg)}`]);

export const WalletPicker = ({ value, onPick }: { value: string; onPick: (wallet: string) => void }) => (
  <Field className="md:col-span-2">
    <FieldLabel id="p-wallet">Wallet</FieldLabel>
    <ToggleGroup type="single" aria-labelledby="p-wallet" value={value} onValueChange={(v) => v && onPick(v)} spacing={2} className="grid w-full grid-cols-3 md:grid-cols-5">
      {LOGOS.map(([id, logo]) => (
        <ToggleGroupItem key={id} value={id} className="h-auto w-full flex-col gap-2 rounded-2xl! border border-border bg-card px-2 py-3 data-[state=on]:border-brand data-[state=on]:bg-lime">
          <span className="grid h-[76px] w-full max-w-28 place-items-center overflow-hidden rounded-2xl bg-white"><img src={logo} alt="" className="h-16 w-24 object-contain" /></span>
          <span className="text-[13px] font-semibold">{WALLETS[id]}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  </Field>
);
