import { useCallback, useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { Outlet, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'

import { AdminProfileProvider, ApiError, useAdminProfile } from '@/shared/api'
import {
  ApiAuthError,
  clearSession,
  getAuthMe,
  getSession,
  logoutRequest,
} from '@/shared/auth'
import type { AuthUser } from '@/shared/auth'
import { SidebarInset, SidebarProvider } from '@/shared/ui/sidebar'
import { TooltipProvider } from '@/shared/ui/tooltip'

import { AccountSheet } from './account-sheet'
import { AppSidebar } from './app-sidebar'
import { SiteHeader } from './site-header'

function AuthenticatedShell() {
  const navigate = useNavigate()
  const { profile, setProfile, refreshProfile } = useAdminProfile()
  const [authUser, setAuthUser] = useState<AuthUser | null>(
    () => getSession()?.user ?? null,
  )
  const [isAccountOpen, setIsAccountOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleUnauthorized = useCallback(
    (message: string) => {
      clearSession()
      setProfile(null)
      setAuthUser(null)
      setIsAccountOpen(false)
      toast.error(message)
      void navigate({ to: '/', replace: true })
    },
    [navigate, setProfile],
  )

  useEffect(() => {
    let active = true
    refreshProfile().catch((error: unknown) => {
      if (!active) return
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      }
    })
    getAuthMe()
      .then((freshUser) => {
        if (active) setAuthUser(freshUser)
      })
      .catch((error: unknown) => {
        if (!active) return
        if (error instanceof ApiAuthError && error.status === 401) {
          handleUnauthorized(error.message)
        }
      })
    return () => {
      active = false
    }
  }, [handleUnauthorized, refreshProfile])

  async function handleLogout() {
    if (isLoggingOut) return
    setIsLoggingOut(true)
    try {
      await logoutRequest()
    } finally {
      setProfile(null)
      setAuthUser(null)
      setIsAccountOpen(false)
      setIsLoggingOut(false)
      void navigate({ to: '/', replace: true })
    }
  }

  const user = authUser
    ? {
        name: authUser.full_name || authUser.username,
        email: authUser.email || authUser.username,
        avatar: '',
      }
    : undefined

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
          onOpenAccount={() => setIsAccountOpen(true)}
          onLogout={() => void handleLogout()}
          isLoggingOut={isLoggingOut}
        />
        <SidebarInset>
          <SiteHeader />
          <div className="flex flex-1 flex-col">
            <Outlet />
          </div>
        </SidebarInset>
      </SidebarProvider>
      <AccountSheet
        open={isAccountOpen}
        onOpenChange={setIsAccountOpen}
        initialUser={authUser}
        onUserUpdated={setAuthUser}
        onUnauthorized={handleUnauthorized}
      />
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
