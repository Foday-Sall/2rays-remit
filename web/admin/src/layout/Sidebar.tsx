import { Button } from '@/components/ui/button';
import { NavList, type Counts } from './NavList';
import type { View } from '@/hooks/useRoute';

type Props = { view: View; counts: Counts; email: string; onSignOut: () => void; onPick?: () => void };

export const Sidebar = ({ view, counts, email, onSignOut, onPick }: Props) => (
  <>
    <div className="mb-3 flex items-center gap-3 rounded-[20px] bg-card px-3.5 py-3">
      <img src="/admin/logo.png" alt="" width="40" height="40" className="mix-blend-multiply" />
      <span><b className="block">2Rays Remit</b><small className="text-sm text-muted-foreground">Admin</small></span>
    </div>
    <NavList view={view} counts={counts} onPick={onPick} />
    <div className="mt-auto grid justify-items-start gap-1 px-3 pt-5 pb-1.5 text-[13px] break-all text-muted-foreground">
      <span>{email}</span>
      <Button variant="link" className="min-h-0 p-0 text-[13px] text-foreground underline has-[>svg]:px-0" onClick={onSignOut}>Sign out</Button>
    </div>
  </>
);
