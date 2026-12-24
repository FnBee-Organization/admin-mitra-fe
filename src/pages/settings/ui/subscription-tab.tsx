import type { AdminInfo, AdminProfile } from '@/shared/api'
import { Badge } from '@/shared/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card'

function formatDate(dateIso: string | null, timezone: string): string {
  if (!dateIso) return '-'
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'long',
      timeZone: timezone || 'Asia/Jakarta',
    }).format(new Date(dateIso))
  } catch {
    return dateIso
  }
}

export function SubscriptionTab({
  profile,
  adminInfo,
}: {
  profile: AdminProfile
  adminInfo: AdminInfo | null
}) {
  const subscription = profile.subscription

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Paket Langganan</CardTitle>
            <CardDescription>
              Status paket aktif dan masa berlaku akun mitra.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            {subscription ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Paket</span>
                  <span className="font-semibold">
                    {subscription.plan_name} ({subscription.plan_code})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge
                    variant={
                      subscription.status === 'ACTIVE' ? 'default' : 'secondary'
                    }
                  >
                    {subscription.status}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Berlaku hingga</span>
                  <span className="font-medium">
                    {formatDate(subscription.expires_at, profile.timezone)}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-muted-foreground">
                Belum ada informasi paket langganan.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Batas Kuota</CardTitle>
            <CardDescription>
              Kapasitas maksimal outlet dan pengguna pada paket saat ini.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-border p-4">
              <p className="text-xs text-muted-foreground">Maksimal Outlet</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {profile.limits.max_outlets}
              </p>
            </div>
            <div className="rounded-lg border border-border p-4">
              <p className="text-xs text-muted-foreground">Maksimal Pengguna</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {profile.limits.max_users}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Fitur Aktif</CardTitle>
          <CardDescription>
            Modul yang tersedia pada paket langganan saat ini.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {profile.features.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {profile.features.map((feature) => (
                <Badge key={feature} variant="secondary">
                  {feature}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Tidak ada fitur yang tercatat.
            </p>
          )}
        </CardContent>
      </Card>

      {adminInfo ? (
        <Card>
          <CardHeader>
            <CardTitle>Informasi Modul</CardTitle>
            <CardDescription>{adminInfo.description}</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Modul:{' '}
            <span className="font-medium text-foreground">
              {adminInfo.name}
            </span>{' '}
            ({adminInfo.module})
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
