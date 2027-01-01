import bank from '@icons/banks/bankAccount';
import { xml as afrimoney } from '@icons/wallets/afrimoney';
import { xml as aps } from '@icons/wallets/apswallet';
import { xml as qmoney } from '@icons/wallets/qmoney';
import { xml as wave } from '@icons/wallets/wave';
import { xml as yonna } from '@icons/wallets/yonna';
import { Field, FieldLabel } from '@/components/ui/field';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { WALLETS } from '@/lib/words';

// The same logos customers see in the app. Square ones fill the circle, the others sit inside it.
const LOGOS = ([['wave', wave, 'object-cover'], ['afrimoney', afrimoney, 'object-cover'], ['qmoney', qmoney, 'object-contain p-2'],
  ['yonna', yonna, 'object-contain p-2'], ['aps', aps, 'object-contain p-2'], ['bank', bank, 'object-cover']] as const)
  .map(([id, svg, fit]) => ({ id, fit, src: `data:image/svg+xml,${encodeURIComponent(svg)}` }));

export const WalletPicker = ({ value, onPick }: { value: string; onPick: (wallet: string) => void }) => (
  <Field className="md:col-span-2">
    <FieldLabel id="p-wallet">Wallet or bank</FieldLabel>
    <ToggleGroup type="single" aria-labelledby="p-wallet" value={value} onValueChange={(v) => v && onPick(v)} spacing={2} className="grid w-full grid-cols-3 md:grid-cols-6">
      {LOGOS.map(({ id, fit, src }) => (
        <ToggleGroupItem key={id} value={id} className="group h-auto w-full flex-col gap-2.5 px-1 py-2 hover:bg-transparent data-[state=on]:bg-transparent">
          <span className="size-[72px] overflow-hidden rounded-full border border-border bg-white group-data-[state=on]:ring-4 group-data-[state=on]:ring-brand group-data-[state=on]:ring-offset-2">
            <img src={src} alt="" className={`size-full ${fit}`} />
          </span>
          <span className="rounded-full px-3 py-0.5 text-[13px] font-semibold group-data-[state=on]:bg-lime">{WALLETS[id]}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  </Field>
);
