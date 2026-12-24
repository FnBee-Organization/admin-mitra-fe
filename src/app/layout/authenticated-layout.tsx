import { useEffect } from 'react'
import type { CSSProperties } from 'react'
import { Outlet, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'

import { AdminProfileProvider, ApiError, useAdminProfile } from '@/shared/api'
import { clearSession, getSession } from '@/shared/auth'
import { SidebarInset, SidebarProvider } from '@/shared/ui/sidebar'
import { TooltipProvider } from '@/shared/ui/tooltip'

import { AppSidebar } from './app-sidebar'
import { SiteHeader } from './site-header'

function AuthenticatedShell() {
  const navigate = useNavigate()
  const { profile, setProfile, refreshProfile } = useAdminProfile()
  const session = getSession()
  const user = session
    ? {
        name: session.user.full_name || session.user.username,
        email: session.user.email || session.user.username,
        avatar: '',
      }
    : undefined

  useEffect(() => {
    let active = true
    refreshProfile().catch((error: unknown) => {
      if (!active) return
      if (error instanceof ApiError && error.status === 401) {
        toast.error(error.message)
        void navigate({ to: '/', replace: true })
      }
    })
    return () => {
      active = false
    }
  }, [navigate, refreshProfile])

  function handleLogout() {
    clearSession()
    setProfile(null)
    void navigate({ to: '/', replace: true })
  }

  return (
    <TooltipProvider>
      <SidebarProvider
        style={
          {
            '--sidebar-width': 'calc(var(--spacing) * 72)',
            '--header-height': 'calc(var(--spacing) * 12)',
          } as CSSProperties
        }
      >
        <AppSidebar
          variant="inset"
          user={user}
          brandName={profile?.business_name}
          logoUrl={profile?.logo_url}
          onLogout={handleLogout}
        />
        <SidebarInset>
          <SiteHeader />
          <div className="flex flex-1 flex-col">
            <Outlet />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}

export function AuthenticatedLayout() {
  return (
    <AdminProfileProvider>
      <AuthenticatedShell />
    </AdminProfileProvider>
  )
}
