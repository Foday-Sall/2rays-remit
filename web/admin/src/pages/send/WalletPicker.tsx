import { WalletLogo } from '@/components/WalletLogo';
import { Field, FieldLabel } from '@/components/ui/field';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { WALLETS } from '@/lib/words';

const CHOICES = ['wave', 'afrimoney', 'qmoney', 'yonna', 'aps', 'bank'];

export const WalletPicker = ({ value, onPick }: { value: string; onPick: (wallet: string) => void }) => (
  <Field className="md:col-span-2">
    <FieldLabel id="p-wallet">Wallet or bank</FieldLabel>
    <ToggleGroup type="single" aria-labelledby="p-wallet" value={value} onValueChange={(v) => v && onPick(v)} spacing={2} className="grid w-full grid-cols-3 md:grid-cols-6">
      {CHOICES.map((id) => (
        <ToggleGroupItem key={id} value={id} className="group h-auto w-full flex-col gap-2.5 px-1 py-2 hover:bg-transparent data-[state=on]:bg-transparent">
          <WalletLogo id={id} className="size-[72px] group-data-[state=on]:ring-4 group-data-[state=on]:ring-brand group-data-[state=on]:ring-offset-2" />
          <span className="rounded-full px-3 py-0.5 text-[13px] font-semibold group-data-[state=on]:bg-lime">{WALLETS[id]}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  </Field>
);
