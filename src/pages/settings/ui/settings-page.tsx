import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'

import {
  ApiError,
  getAdminInfo,
  getAdminProfile,
  getAdminSettings,
  useAdminProfile,
} from '@/shared/api'
import type { AdminInfo, AdminProfile, AdminSettings } from '@/shared/api'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'

import { BusinessProfileTab } from './business-profile-tab'
import { OperationalSettingsTab } from './operational-settings-tab'
import { SubscriptionTab } from './subscription-tab'

export function SettingsPage() {
  const navigate = useNavigate()
  const { setProfile: setSharedProfile, refreshProfile } = useAdminProfile()

  const [profile, setLocalProfile] = useState<AdminProfile | null>(null)
  const [settings, setSettings] = useState<AdminSettings | null>(null)
  const [adminInfo, setAdminInfo] = useState<AdminInfo | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  const handleUnauthorized = useCallback(
    (message: string) => {
      setSharedProfile(null)
      toast.error(message)
      void navigate({ to: '/', replace: true })
    },
    [navigate, setSharedProfile],
  )

  const loadData = useCallback(async () => {
    setIsLoading(true)
    setHasError(false)
    try {
      const [profileData, settingsData, infoData] = await Promise.all([
        getAdminProfile(),
        getAdminSettings(),
        getAdminInfo().catch(() => null),
      ])
      setLocalProfile(profileData)
      setSharedProfile(profileData)
      setSettings(settingsData)
      setAdminInfo(infoData)
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 401) {
          handleUnauthorized(error.message)
          return
        }
        toast.error(error.message)
      } else {
        toast.error('Tidak dapat memuat data pengaturan.')
      }
      setHasError(true)
    } finally {
      setIsLoading(false)
    }
  }, [handleUnauthorized, setSharedProfile])

  useEffect(() => {
    void loadData()
  }, [loadData])

  function handleProfileChange(next: AdminProfile) {
    setLocalProfile(next)
    setSharedProfile(next)
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Pengaturan</h2>
        <p className="text-sm text-muted-foreground">
          Kelola profil bisnis, logo usaha, pajak, metode pembayaran, struk, dan
          jam operasional.
        </p>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-9 w-80" />
          <div className="grid gap-6 lg:grid-cols-3">
            <Skeleton className="h-96 lg:col-span-2" />
            <Skeleton className="h-80" />
          </div>
        </div>
      ) : hasError || !profile || !settings ? (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-border p-6">
          <p className="text-sm text-muted-foreground">
            Gagal memuat data profil dan pengaturan dari server.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void loadData()}
          >
            Coba Lagi
          </Button>
        </div>
      ) : (
        <Tabs defaultValue="profile" className="w-full gap-6">
          <TabsList>
            <TabsTrigger value="profile">Profil Bisnis</TabsTrigger>
            <TabsTrigger value="operational">Operasional</TabsTrigger>
            <TabsTrigger value="subscription">Langganan & Fitur</TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <BusinessProfileTab
              profile={profile}
              onProfileChange={handleProfileChange}
              onRefreshProfile={refreshProfile}
              onUnauthorized={handleUnauthorized}
            />
          </TabsContent>

          <TabsContent value="operational">
            <OperationalSettingsTab
              settings={settings}
              onSettingsChange={setSettings}
              onUnauthorized={handleUnauthorized}
            />
          </TabsContent>

          <TabsContent value="subscription">
            <SubscriptionTab profile={profile} adminInfo={adminInfo} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
