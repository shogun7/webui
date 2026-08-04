'use client';

import { Icons } from '@/components/icons';
import { useAppAuth } from '@/hooks/use-app-auth';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from '@/components/ui/sidebar';

export function OrgSwitcher() {
  const { state } = useSidebar();
  const { user: appUser, loading } = useAppAuth();

  const title = loading
    ? 'Loading…'
    : appUser
      ? `${appUser.first_name} ${appUser.last_name}`.trim() || 'WebUI'
      : 'WebUI';
  const subtitle = appUser?.role || 'va1.io';

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton size='lg'>
          <div className='bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg'>
            <Icons.galleryVerticalEnd className='size-4' />
          </div>
          <div
            className={`grid flex-1 text-left text-sm leading-tight transition-all duration-200 ease-in-out ${
              state === 'collapsed'
                ? 'invisible max-w-0 overflow-hidden opacity-0'
                : 'visible max-w-full opacity-100'
            }`}
          >
            <span className='truncate font-medium'>{title}</span>
            <span className='text-muted-foreground truncate text-xs'>{subtitle}</span>
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
