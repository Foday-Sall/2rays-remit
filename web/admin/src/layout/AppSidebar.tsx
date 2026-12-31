import { Button } from '@/components/ui/button';
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item';
import { Sidebar } from '@/components/ui/sidebar';
import { SidebarContent, SidebarFooter, SidebarHeader } from '@/components/ui/sidebar-parts';
import type { View } from '@/hooks/useRoute';
import { NavList, type Counts } from './NavList';

type Props = { view: View; counts: Counts; email: string; onSignOut: () => void };

export const AppSidebar = ({ view, counts, email, onSignOut }: Props) => (
  <Sidebar className="border-r-0!">
    <SidebarHeader className="p-3">
      <Item size="sm" className="gap-3 rounded-[20px] bg-card px-3.5">
        <ItemMedia><img src="/admin/logo.png" alt="" width="40" height="40" className="mix-blend-multiply" /></ItemMedia>
        <ItemContent><ItemTitle>2Rays Remit</ItemTitle><ItemDescription>Admin</ItemDescription></ItemContent>
      </Item>
    </SidebarHeader>
    <SidebarContent className="px-1"><NavList view={view} counts={counts} /></SidebarContent>
    <SidebarFooter className="items-start px-6 pb-5 text-[13px] text-muted-foreground">
      <span className="break-all">{email}</span>
      <Button variant="secondary" size="sm" className="bg-sidebar-accent" onClick={onSignOut}>Sign out</Button>
    </SidebarFooter>
  </Sidebar>
);
