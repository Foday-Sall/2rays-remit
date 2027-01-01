import { ChevronsUpDown, LogOut } from 'lucide-react';
import { Face } from '@/components/Face';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar-menu';
import type { Me } from '@/lib/types';

// Who is signed in, at the bottom of the menu. Sign out is inside.
export const AccountMenu = ({ me, onSignOut }: { me: Me; onSignOut: () => void }) => (
  <SidebarMenu>
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton size="lg" aria-label="Your account" className="h-[60px] gap-3 rounded-[20px] bg-card px-2.5 data-[state=open]:bg-sidebar-accent">
            <Face name={me.name || me.email} />
            <span className="grid min-w-0 flex-1 text-left">
              <span className="truncate font-semibold">{me.name || 'Admin'}</span>
              <span className="truncate text-xs text-muted-foreground">{me.email}</span>
            </span>
            <ChevronsUpDown className="ml-auto text-muted-foreground" />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" sideOffset={8} className="w-(--radix-dropdown-menu-trigger-width) rounded-2xl p-1.5">
          <DropdownMenuLabel className="font-normal break-all text-muted-foreground">{me.email}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="h-11 gap-3 rounded-xl text-base" onSelect={onSignOut}>
            <LogOut />Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  </SidebarMenu>
);
