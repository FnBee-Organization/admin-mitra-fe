import type * as React from 'react'
import { Link } from '@tanstack/react-router'
import {
  Clock3Icon,
  LayoutDashboardIcon,
  ListTreeIcon,
  LifeBuoyIcon,
  MessagesSquareIcon,
  UtensilsIcon,
  TablePropertiesIcon,
  SlidersHorizontalIcon,
  ShieldCheckIcon,
  Settings2Icon,
  StoreIcon,
  UsersIcon,
} from 'lucide-react'

import { FnBeeLogo } from '@/shared/ui/fnbee-logo'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/shared/ui/sidebar'

import { NavMain } from './nav-main'
import type { NavMainGroup } from './nav-main'
import { NavSecondary } from './nav-secondary'
import { NavUser } from './nav-user'

const navMainGroups: NavMainGroup[] = [
  {
    items: [
      {
        title: 'Dashboard',
        url: '/dashboard',
        icon: <LayoutDashboardIcon />,
      },
    ],
  },
  {
    label: 'Operasional',
    items: [
      {
        title: 'Outlet',
        url: '/outlets',
        icon: <StoreIcon />,
      },
      {
        title: 'Meja & QR',
        url: '/tables',
        icon: <TablePropertiesIcon />,
      },
      {
        title: 'Sesi Meja',
        url: '/table-sessions',
        icon: <Clock3Icon />,
      },
    ],
  },
  {
    label: 'Katalog Menu',
    items: [
      {
        title: 'Menu',
        url: '/menu',
        icon: <UtensilsIcon />,
      },
      {
        title: 'Kategori Menu',
        url: '/menu-categories',
        icon: <ListTreeIcon />,
      },
      {
        title: 'Modifier Menu',
        url: '/modifier-menu',
        icon: <SlidersHorizontalIcon />,
      },
    ],
  },
  {
    label: 'Tim & Akses',
    items: [
      {
        title: 'Staf',
        url: '/staff',
        icon: <UsersIcon />,
      },
      {
        title: 'Role & Permission',
        url: '/roles',
        icon: <ShieldCheckIcon />,
      },
    ],
  },
]

const navSecondary = [
  {
    title: 'Tiket Pelanggan',
    url: '/customer-support-tickets',
    icon: <MessagesSquareIcon />,
  },
  {
    title: 'Tiket Bantuan',
    url: '/support-tickets',
    icon: <LifeBuoyIcon />,
  },
  {
    title: 'Pengaturan',
    url: '/settings',
    icon: <Settings2Icon />,
  },
]

const defaultUser = {
  name: 'Admin FnBee',
  email: 'admin@fnbee.local',
  avatar: '',
}

export function AppSidebar({
  user,
  brandName,
  logoUrl,
  onOpenAccount,
  onLogout,
  isLoggingOut,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  user?: { name: string; email: string; avatar: string }
  brandName?: string
  logoUrl?: string | null
  onOpenAccount?: () => void
  onLogout?: () => void
  isLoggingOut?: boolean
}) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5!"
              render={<Link to="/dashboard" />}
            >
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={brandName || 'Admin FnBee'}
                  className="size-6 shrink-0 rounded object-cover"
                />
              ) : (
                <FnBeeLogo className="size-6!" />
              )}
              <span className="truncate text-base font-semibold">
                {brandName || 'Admin FnBee'}
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain groups={navMainGroups} />
        <NavSecondary
          label="Bantuan & Pengaturan"
          items={navSecondary}
          className="mt-auto"
        />
      </SidebarContent>
      <SidebarFooter>
        <NavUser
          user={user ?? defaultUser}
          onOpenAccount={onOpenAccount}
          onLogout={onLogout}
          isLoggingOut={isLoggingOut}
        />
      </SidebarFooter>
    </Sidebar>
  )
}
