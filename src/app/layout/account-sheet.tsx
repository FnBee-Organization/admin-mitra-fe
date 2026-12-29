import { useCallback, useEffect, useState } from 'react'
import { KeyRoundIcon, RefreshCwIcon, ShieldCheckIcon } from 'lucide-react'
import { toast } from 'sonner'
import type { FormEvent } from 'react'

import { ApiAuthError, changePasswordRequest, getAuthMe } from '@/shared/auth'
import type { AuthUser } from '@/shared/auth'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Separator } from '@/shared/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/shared/ui/sheet'
import { Skeleton } from '@/shared/ui/skeleton'

export function AccountSheet({
  open,
  onOpenChange,
  initialUser,
  onUserUpdated,
  onUnauthorized,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialUser: AuthUser | null
  onUserUpdated: (user: AuthUser) => void
  onUnauthorized: (message: string) => void
}) {
  const [account, setAccount] = useState<AuthUser | null>(initialUser)
  const [isLoadingAccount, setIsLoadingAccount] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  useEffect(() => {
    setAccount(initialUser)
  }, [initialUser])

  const loadAccount = useCallback(async () => {
    setIsLoadingAccount(true)
    try {
      const freshUser = await getAuthMe()
      setAccount(freshUser)
      onUserUpdated(freshUser)
    } catch (error) {
      if (error instanceof ApiAuthError && error.status === 401) {
        onUnauthorized(error.message)
      } else {
        toast.error(
          error instanceof ApiAuthError
            ? error.message
            : 'Tidak dapat memuat detail akun.',
        )
      }
    } finally {
      setIsLoadingAccount(false)
    }
  }, [onUnauthorized, onUserUpdated])

  useEffect(() => {
    if (!open) return
    void loadAccount()
  }, [loadAccount, open])

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('Lengkapi semua kolom password.')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('Konfirmasi password baru tidak cocok.')
      return
    }

    setIsChangingPassword(true)
    try {
      await changePasswordRequest({
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      toast.success(
        'Password berhasil diperbarui. Sesi perangkat lain telah dicabut.',
      )
    } catch (error) {
      if (error instanceof ApiAuthError && error.status === 401) {
        onUnauthorized(error.message)
      } else {
        toast.error(
          error instanceof ApiAuthError
            ? error.message
            : 'Gagal mengganti password.',
        )
      }
    } finally {
      setIsChangingPassword(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Akun &amp; Keamanan</SheetTitle>
          <SheetDescription>
            Informasi akun staf aktif, role, permission, dan pengaturan password
            Anda.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-6 px-4 pb-6">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <ShieldCheckIcon className="size-4 text-muted-foreground" />
                <span>Profil Akun</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadAccount()}
                disabled={isLoadingAccount}
              >
                <RefreshCwIcon data-icon="inline-start" />
                Muat Ulang
              </Button>
            </div>

            {isLoadingAccount && !account ? (
              <div className="flex flex-col gap-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-56" />
                <Skeleton className="h-6 w-28" />
              </div>
            ) : account ? (
              <div className="flex flex-col gap-3 rounded-lg border p-3">
                <div className="flex flex-col gap-0.5">
                  <span className="font-medium">{account.full_name}</span>
                  <span className="text-xs text-muted-foreground">
                    @{account.username}
                    {account.email ? ` · ${account.email}` : ''}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    Role
                  </span>
                  {account.roles.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {account.roles.map((role) => (
                        <Badge key={role} variant="secondary">
                          {role}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    Permission ({account.permissions.length})
                  </span>
                  {account.permissions.length > 0 ? (
                    <div className="flex max-h-32 flex-wrap gap-1 overflow-y-auto">
                      {account.permissions.map((permission) => (
                        <Badge key={permission} variant="outline">
                          {permission}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </div>
              </div>
            ) : null}
          </div>

          <Separator />

          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => void handleChangePassword(event)}
          >
            <div className="flex items-center gap-2 text-sm font-medium">
              <KeyRoundIcon className="size-4 text-muted-foreground" />
              <span>Ganti Password</span>
            </div>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="account-current-password">
                  Password saat ini
                </FieldLabel>
                <Input
                  id="account-current-password"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="account-new-password">
                  Password baru
                </FieldLabel>
                <Input
                  id="account-new-password"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="account-confirm-password">
                  Konfirmasi password baru
                </FieldLabel>
                <Input
                  id="account-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                />
                <FieldDescription>
                  Sesi login Anda di perangkat lain akan otomatis dicabut
                  setelah password diubah.
                </FieldDescription>
              </Field>
            </FieldGroup>
            <div className="flex justify-end">
              <Button type="submit" disabled={isChangingPassword}>
                {isChangingPassword ? 'Menyimpan...' : 'Simpan Password'}
              </Button>
            </div>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  )
}
