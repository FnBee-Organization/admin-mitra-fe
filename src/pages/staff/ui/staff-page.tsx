import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { KeyRoundIcon, PlusIcon, UserRoundPenIcon } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'

import {
  ApiError,
  createAdminStaff,
  getAdminOutlets,
  getAdminStaff,
  getAdminStaffMember,
  updateAdminStaff,
  updateAdminStaffPassword,
  useAdminProfile,
} from '@/shared/api'
import type {
  AdminOutlet,
  AdminStaff,
  AdminStaffList,
  AdminStaffRole,
  CreateAdminStaffPayload,
  UpdateAdminStaffPayload,
} from '@/shared/api'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card'
import { Checkbox } from '@/shared/ui/checkbox'
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/shared/ui/field'
import { useAppForm } from '@/shared/ui/form'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'

type PanelMode = 'create' | 'edit' | 'password' | null

function formatTimestamp(value: string | null) {
  if (!value) return 'Belum pernah'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '-'
    : date.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
}

function mergeRoleOptions(
  current: AdminStaffRole[],
  incoming: AdminStaffRole[],
): AdminStaffRole[] {
  const roles = new Map(current.map((role) => [role.code, role]))
  incoming.forEach((role) => roles.set(role.code, role))
  return [...roles.values()].sort((first, second) =>
    first.name.localeCompare(second.name, 'id'),
  )
}

function notifyStaffError(error: unknown, fallback: string) {
  toast.error(error instanceof ApiError ? error.message : fallback)
}

type StaffFormProps =
  | {
      mode: 'create'
      roles: AdminStaffRole[]
      outlets: AdminOutlet[]
      onCancel: () => void
      onSave: (payload: CreateAdminStaffPayload) => Promise<void>
    }
  | {
      mode: 'edit'
      staff: AdminStaff
      roles: AdminStaffRole[]
      outlets: AdminOutlet[]
      onCancel: () => void
      onSave: (payload: UpdateAdminStaffPayload) => Promise<void>
    }

function StaffForm(props: StaffFormProps) {
  const [selectedRoles, setSelectedRoles] = useState(
    props.mode === 'edit' ? props.staff.roles.map((role) => role.code) : [],
  )
  const staff = props.mode === 'edit' ? props.staff : null
  const form = useAppForm({
    defaultValues: {
      username: staff?.username ?? '',
      email: staff?.email ?? '',
      full_name: staff?.full_name ?? '',
      phone: staff?.phone ?? '',
      password: '',
      outlet_id: staff?.outlet?.id ?? '',
      is_active: staff?.is_active ?? true,
    },
    onSubmit: async ({ value }) => {
      if (selectedRoles.length === 0) {
        toast.error('Pilih setidaknya satu peran untuk staf.')
        return
      }

      if (props.mode === 'create') {
        await props.onSave({
          username: value.username.trim(),
          email: value.email.trim(),
          full_name: value.full_name.trim(),
          phone: value.phone.trim(),
          password: value.password,
          outlet_id: value.outlet_id || null,
          roles: selectedRoles,
          is_active: value.is_active,
        })
        return
      }

      await props.onSave({
        full_name: value.full_name.trim(),
        roles: selectedRoles,
        is_active: value.is_active,
      })
    },
  })

  function toggleRole(roleCode: string, checked: boolean) {
    setSelectedRoles((current) =>
      checked
        ? [...new Set([...current, roleCode])]
        : current.filter((code) => code !== roleCode),
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {props.mode === 'create' ? 'Tambah Staf' : 'Edit Staf'}
        </CardTitle>
        <CardDescription>
          {props.mode === 'create'
            ? 'Buat akun staf dan tentukan outlet serta perannya.'
            : 'Username, email, nomor telepon, dan outlet tidak diubah di formulir ini.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
        >
          <FieldGroup>
            {props.mode === 'create' ? (
              <>
                <form.AppField
                  name="username"
                  validators={{
                    onChange: z.string().trim().min(1, 'Username wajib diisi'),
                  }}
                >
                  {(field) => (
                    <field.Input
                      label="Username"
                      placeholder="nama.staf"
                      autoComplete="username"
                      required
                    />
                  )}
                </form.AppField>
                <form.AppField
                  name="email"
                  validators={{
                    onChange: z
                      .string()
                      .trim()
                      .email('Masukkan alamat email yang valid'),
                  }}
                >
                  {(field) => (
                    <field.Input
                      label="Email"
                      type="email"
                      placeholder="staf@contoh.com"
                      autoComplete="email"
                      required
                    />
                  )}
                </form.AppField>
              </>
            ) : null}

            <form.AppField
              name="full_name"
              validators={{
                onChange: z.string().trim().min(1, 'Nama lengkap wajib diisi'),
              }}
            >
              {(field) => (
                <field.Input
                  label="Nama Lengkap"
                  placeholder="Nama staf"
                  autoComplete="name"
                  required
                />
              )}
            </form.AppField>

            {props.mode === 'create' ? (
              <>
                <form.AppField name="phone">
                  {(field) => (
                    <field.Input
                      label="Nomor Telepon"
                      type="tel"
                      placeholder="081234567890"
                    />
                  )}
                </form.AppField>
                <form.AppField
                  name="password"
                  validators={{
                    onChange: z.string().min(1, 'Kata sandi wajib diisi'),
                  }}
                >
                  {(field) => (
                    <field.Input
                      label="Kata Sandi"
                      type="password"
                      autoComplete="new-password"
                      required
                    />
                  )}
                </form.AppField>
                <form.AppField name="outlet_id">
                  {(field) => (
                    <field.Select
                      label="Outlet"
                      placeholder="Pilih outlet"
                      data={[
                        { label: 'Tidak terikat ke outlet', value: '' },
                        ...props.outlets.map((outlet) => ({
                          label: `${outlet.name} (${outlet.code})`,
                          value: outlet.id,
                        })),
                      ]}
                      searchable={false}
                      clearable={false}
                    />
                  )}
                </form.AppField>
              </>
            ) : null}

            <FieldSet>
              <FieldLegend variant="label">Peran</FieldLegend>
              <FieldGroup className="gap-3">
                {props.roles.length > 0 ? (
                  props.roles.map((role) => (
                    <Field key={role.code} orientation="horizontal">
                      <FieldLabel className="font-normal">
                        <Checkbox
                          checked={selectedRoles.includes(role.code)}
                          onCheckedChange={(checked) =>
                            toggleRole(role.code, checked === true)
                          }
                        />
                        <span>
                          {role.name}{' '}
                          <span className="text-muted-foreground">
                            ({role.code})
                          </span>
                        </span>
                      </FieldLabel>
                    </Field>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Pilihan peran belum tersedia dari data staf.
                  </p>
                )}
              </FieldGroup>
            </FieldSet>

            <form.AppField name="is_active">
              {(field) => (
                <field.CheckBox
                  label="Akun aktif"
                  description="Akun staf aktif dapat digunakan untuk masuk."
                />
              )}
            </form.AppField>
          </FieldGroup>

          <div className="mt-6 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={props.onCancel}>
              Batal
            </Button>
            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => (
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Menyimpan...' : 'Simpan'}
                </Button>
              )}
            </form.Subscribe>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

function StaffPasswordForm({
  onCancel,
  onSave,
}: {
  onCancel: () => void
  onSave: (password: string) => Promise<void>
}) {
  const form = useAppForm({
    defaultValues: { password: '', confirm_password: '' },
    onSubmit: async ({ value }) => {
      if (value.password !== value.confirm_password) {
        toast.error('Konfirmasi kata sandi tidak sama.')
        return
      }
      await onSave(value.password)
    },
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ubah Kata Sandi</CardTitle>
        <CardDescription>
          Masukkan kata sandi baru untuk akun staf ini.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
        >
          <FieldGroup>
            <form.AppField
              name="password"
              validators={{
                onChange: z.string().min(1, 'Kata sandi wajib diisi'),
              }}
            >
              {(field) => (
                <field.Input
                  label="Kata Sandi Baru"
                  type="password"
                  autoComplete="new-password"
                  required
                />
              )}
            </form.AppField>
            <form.AppField
              name="confirm_password"
              validators={{
                onChange: z
                  .string()
                  .min(1, 'Konfirmasi kata sandi wajib diisi'),
              }}
            >
              {(field) => (
                <field.Input
                  label="Konfirmasi Kata Sandi"
                  type="password"
                  autoComplete="new-password"
                  required
                />
              )}
            </form.AppField>
          </FieldGroup>
          <div className="mt-6 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onCancel}>
              Batal
            </Button>
            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => (
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Kata Sandi'}
                </Button>
              )}
            </form.Subscribe>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

function StaffDetails({
  staff,
  isLoading,
  onEdit,
  onChangePassword,
}: {
  staff: AdminStaff | null
  isLoading: boolean
  onEdit: () => void
  onChangePassword: () => void
}) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-56" />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-5 w-2/3" />
        </CardContent>
      </Card>
    )
  }

  if (!staff) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Detail Staf</CardTitle>
          <CardDescription>
            Pilih staf dari daftar untuk melihat detail dan mengelola akun.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle>{staff.full_name}</CardTitle>
            <CardDescription>@{staff.username}</CardDescription>
          </div>
          <Badge variant={staff.is_active ? 'default' : 'secondary'}>
            {staff.is_active ? 'Aktif' : 'Nonaktif'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <dl className="grid gap-4 text-sm">
          <div>
            <dt className="text-muted-foreground">Email</dt>
            <dd className="mt-1 break-all">{staff.email}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Nomor telepon</dt>
            <dd className="mt-1">{staff.phone || '-'}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Outlet</dt>
            <dd className="mt-1">
              {staff.outlet
                ? `${staff.outlet.name} (${staff.outlet.code})`
                : 'Tidak terikat outlet'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Peran</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {staff.roles.length > 0
                ? staff.roles.map((role) => (
                    <Badge key={role.code} variant="outline">
                      {role.name}
                    </Badge>
                  ))
                : 'Belum ada peran'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Login terakhir</dt>
            <dd className="mt-1">{formatTimestamp(staff.last_login_at)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Dibuat</dt>
            <dd className="mt-1">{formatTimestamp(staff.created_at)}</dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={onEdit}>
            <UserRoundPenIcon data-icon="inline-start" />
            Edit Staf
          </Button>
          <Button type="button" variant="outline" onClick={onChangePassword}>
            <KeyRoundIcon data-icon="inline-start" />
            Ubah Kata Sandi
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export function StaffPage() {
  const navigate = useNavigate()
  const { setProfile } = useAdminProfile()
  const [staffList, setStaffList] = useState<AdminStaffList | null>(null)
  const [outlets, setOutlets] = useState<AdminOutlet[]>([])
  const [roles, setRoles] = useState<AdminStaffRole[]>([])
  const [selectedStaff, setSelectedStaff] = useState<AdminStaff | null>(null)
  const [panelMode, setPanelMode] = useState<PanelMode>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)
  const [hasError, setHasError] = useState(false)

  const handleUnauthorized = useCallback(
    (message: string) => {
      setProfile(null)
      toast.error(message)
      void navigate({ to: '/', replace: true })
    },
    [navigate, setProfile],
  )

  const loadStaff = useCallback(
    async (page = 1) => {
      setIsLoading(true)
      setHasError(false)
      try {
        const response = await getAdminStaff(page)
        setStaffList(response)
        setRoles((current) =>
          mergeRoleOptions(
            current,
            response.data.flatMap((member) => member.roles),
          ),
        )
        setSelectedStaff((current) =>
          current
            ? (response.data.find((member) => member.id === current.id) ??
              current)
            : null,
        )
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          handleUnauthorized(error.message)
        } else {
          notifyStaffError(error, 'Tidak dapat memuat daftar staf.')
        }
        setHasError(true)
      } finally {
        setIsLoading(false)
      }
    },
    [handleUnauthorized],
  )

  const loadOutlets = useCallback(async () => {
    try {
      const response = await getAdminOutlets()
      setOutlets(response.data)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        notifyStaffError(error, 'Tidak dapat memuat pilihan outlet.')
      }
    }
  }, [handleUnauthorized])

  useEffect(() => {
    void loadStaff()
    void loadOutlets()
  }, [loadOutlets, loadStaff])

  async function handleSelectStaff(id: string) {
    setPanelMode(null)
    setIsLoadingDetail(true)
    try {
      const staff = await getAdminStaffMember(id)
      setSelectedStaff(staff)
      setRoles((current) => mergeRoleOptions(current, staff.roles))
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        notifyStaffError(error, 'Tidak dapat memuat detail staf.')
      }
    } finally {
      setIsLoadingDetail(false)
    }
  }

  async function handleCreateStaff(payload: CreateAdminStaffPayload) {
    try {
      const created = await createAdminStaff(payload)
      setSelectedStaff(created)
      setPanelMode(null)
      toast.success('Staf berhasil ditambahkan.')
      await loadStaff(1)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        notifyStaffError(error, 'Tidak dapat menambahkan staf.')
      }
    }
  }

  async function handleUpdateStaff(payload: UpdateAdminStaffPayload) {
    if (!selectedStaff) return
    try {
      const updated = await updateAdminStaff(selectedStaff.id, payload)
      setSelectedStaff(updated)
      setPanelMode(null)
      toast.success('Informasi staf berhasil diperbarui.')
      await loadStaff(staffList?.meta.current_page ?? 1)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        notifyStaffError(error, 'Tidak dapat memperbarui informasi staf.')
      }
    }
  }

  async function handleChangePassword(password: string) {
    if (!selectedStaff) return
    try {
      await updateAdminStaffPassword(selectedStaff.id, password)
      setPanelMode(null)
      toast.success('Kata sandi staf berhasil diperbarui.')
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        notifyStaffError(error, 'Tidak dapat memperbarui kata sandi.')
      }
    }
  }

  const pageInfo = staffList?.meta
  const roleOptions = useMemo(() => roles, [roles])

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Staf</h2>
          <p className="text-sm text-muted-foreground">
            Kelola akun staf, peran, outlet, dan kata sandi.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setPanelMode('create')}
          disabled={panelMode === 'create'}
        >
          <PlusIcon data-icon="inline-start" />
          Tambah Staf
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card size="sm">
          <CardHeader>
            <CardDescription>Staf Terdaftar</CardDescription>
            <CardTitle className="text-2xl">
              {pageInfo ? pageInfo.total : '—'}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Staf Aktif</CardDescription>
            <CardTitle className="text-2xl">
              {pageInfo ? pageInfo.active_count : '—'}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Batas Staf Aktif</CardDescription>
            <CardTitle className="text-2xl">
              {pageInfo ? pageInfo.active_limit : '—'}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(20rem,0.7fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Daftar Staf</CardTitle>
            <CardDescription>
              {pageInfo
                ? `Menampilkan ${pageInfo.from ?? 0}–${pageInfo.to ?? 0} dari ${pageInfo.total} staf.`
                : 'Daftar akun staf.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : hasError ? (
              <div className="flex flex-col items-start gap-3">
                <p className="text-sm text-muted-foreground">
                  Daftar staf gagal dimuat.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void loadStaff(pageInfo?.current_page ?? 1)}
                >
                  Coba Lagi
                </Button>
              </div>
            ) : !staffList || staffList.data.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Belum ada staf. Tambahkan akun pertama untuk memulai.
              </p>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama</TableHead>
                      <TableHead>Outlet</TableHead>
                      <TableHead>Peran</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {staffList.data.map((staff) => (
                      <TableRow key={staff.id}>
                        <TableCell>
                          <div className="flex min-w-36 flex-col">
                            <span className="font-medium">
                              {staff.full_name}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {staff.email}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {staff.outlet?.name ?? 'Semua outlet'}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {staff.roles.map((role) => (
                              <Badge key={role.code} variant="outline">
                                {role.name}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={staff.is_active ? 'default' : 'secondary'}
                          >
                            {staff.is_active ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleSelectStaff(staff.id)}
                          >
                            Detail
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {pageInfo && pageInfo.last_page > 1 ? (
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <p className="text-sm text-muted-foreground">
                      Halaman {pageInfo.current_page} dari {pageInfo.last_page}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={pageInfo.current_page <= 1 || isLoading}
                        onClick={() =>
                          void loadStaff(pageInfo.current_page - 1)
                        }
                      >
                        Sebelumnya
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={
                          pageInfo.current_page >= pageInfo.last_page ||
                          isLoading
                        }
                        onClick={() =>
                          void loadStaff(pageInfo.current_page + 1)
                        }
                      >
                        Berikutnya
                      </Button>
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </CardContent>
        </Card>

        {panelMode === 'create' ? (
          <StaffForm
            key="create"
            mode="create"
            roles={roleOptions}
            outlets={outlets}
            onCancel={() => setPanelMode(null)}
            onSave={handleCreateStaff}
          />
        ) : panelMode === 'edit' && selectedStaff ? (
          <StaffForm
            key={selectedStaff.id}
            mode="edit"
            staff={selectedStaff}
            roles={roleOptions}
            outlets={outlets}
            onCancel={() => setPanelMode(null)}
            onSave={handleUpdateStaff}
          />
        ) : panelMode === 'password' && selectedStaff ? (
          <StaffPasswordForm
            key={`password-${selectedStaff.id}`}
            onCancel={() => setPanelMode(null)}
            onSave={handleChangePassword}
          />
        ) : (
          <StaffDetails
            staff={selectedStaff}
            isLoading={isLoadingDetail}
            onEdit={() => setPanelMode('edit')}
            onChangePassword={() => setPanelMode('password')}
          />
        )}
      </div>
    </div>
  )
}
