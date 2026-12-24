import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'

import { getAdminProfile } from './admin'
import type { AdminProfile } from './admin'

type AdminProfileContextValue = {
  profile: AdminProfile | null
  setProfile: (profile: AdminProfile | null) => void
  refreshProfile: () => Promise<AdminProfile>
}

const AdminProfileContext = createContext<AdminProfileContextValue | null>(null)

export function AdminProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfileState] = useState<AdminProfile | null>(null)

  const setProfile = useCallback((next: AdminProfile | null) => {
    setProfileState(next)
  }, [])

  const refreshProfile = useCallback(async () => {
    const next = await getAdminProfile()
    setProfileState(next)
    return next
  }, [])

  const value = useMemo(
    () => ({ profile, setProfile, refreshProfile }),
    [profile, setProfile, refreshProfile],
  )

  return (
    <AdminProfileContext.Provider value={value}>
      {children}
    </AdminProfileContext.Provider>
  )
}

export function useAdminProfile() {
  const context = useContext(AdminProfileContext)
  if (!context) {
    throw new Error('useAdminProfile must be used inside AdminProfileProvider')
  }
  return context
}
