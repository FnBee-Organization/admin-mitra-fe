import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { PlusIcon, ShieldCheckIcon } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'

import {
  ApiError,
  createAdminRole,
  deleteAdminRole,
  getAdminPermissions,
  getAdminRole,
  getAdminRoles,
  updateAdminRole,
  useAdminProfile,
} from '@/shared/api'
import type {
  AdminPermission,
  AdminRole,
  CreateAdminRolePayload,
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

type PanelMode = 'create' | 'edit' | null

function notifyRoleError(error: unknown, fallback: string) {
  toast.error(error instanceof ApiError ? error.message : fallback)
}

function formatTimestamp(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '-'
    : date.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
}

function PermissionPicker({
  permissions,
  selected,
  onChange,
}: {
  permissions: AdminPermission[]
  selected: string[]
  onChange: (selected: string[]) => void
}) {
  const modules = useMemo(() => {
    const grouped = new Map<string, AdminPermission[]>()
    permissions
      .filter((permission) => permission.grantable)
      .forEach((permission) => {
        const group = grouped.get(permission.module) ?? []
        group.push(permission)
        grouped.set(permission.module, group)
      })
    return [...grouped.entries()].sort(([first], [second]) =>
      first.localeCompare(second),
    )
  }, [permissions])

  function togglePermission(code: string, checked: boolean) {
    onChange(
      checked
        ? [...new Set([...selected, code])]
        : selected.filter((item) => item !== code),
    )
  }

  function toggleModule(
    modulePermissions: AdminPermission[],
    checked: boolean,
  ) {
    const codes = modulePermissions.map((permission) => permission.code)
    onChange(
      checked
        ? [...new Set([...selected, ...codes])]
        : selected.filter((code) => !codes.includes(code)),
    )
  }

  if (modules.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Tidak ada hak akses yang dapat diberikan.
      </p>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {modules.map(([module, modulePermissions]) => {
        const selectedCount = modulePermissions.filter((permission) =>
          selected.includes(permission.code),
        ).length
        const allSelected = selectedCount === modulePermissions.length

        return (
          <FieldSet key={module} className="rounded-lg border p-4">
            <FieldLegend variant="label">
              {module.charAt(0).toUpperCase() + module.slice(1)}
            </FieldLegend>
            <FieldGroup className="gap-2">
              <Field orientation="horizontal">
                <FieldLabel className="font-normal has-data-checked:bg-transparent dark:has-data-checked:bg-transparent">
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={(checked) =>
                      toggleModule(modulePermissions, checked === true)
                    }
                  />
                  Pilih semua
                </FieldLabel>
              </Field>
              {modulePermissions.map((permission) => (
                <Field key={permission.code} orientation="horizontal">
                  <FieldLabel className="font-normal has-data-checked:bg-transparent dark:has-data-checked:bg-transparent">
                    <Checkbox
                      checked={selected.includes(permission.code)}
                      onCheckedChange={(checked) =>
                        togglePermission(permission.code, checked === true)
                      }
                    />
                    <span className="min-w-0">
                      {permission.name}
                      <span className="block text-xs text-muted-foreground">
                        {permission.code}
                      </span>
                    </span>
                  </FieldLabel>
                </Field>
              ))}
            </FieldGroup>
          </FieldSet>
        )
      })}
    </div>
  )
}

function RoleForm({
  mode,
  role,
  permissions,
  onCancel,
  onCreate,
  onUpdate,
}: {
  mode: Exclude<PanelMode, null>
  role?: AdminRole
  permissions: AdminPermission[]
  onCancel: () => void
  onCreate: (payload: CreateAdminRolePayload) => Promise<void>
  onUpdate: (permissionCodes: string[]) => Promise<void>
}) {
  const [selectedPermissions, setSelectedPermissions] = useState(
    role?.permissions ?? [],
  )

  const form = useAppForm({
    defaultValues: {
      name: '',
      description: '',
    },
    onSubmit: async ({ value }) => {
      if (mode === 'edit') {
        await onUpdate(selectedPermissions)
        return
      }
      await onCreate({
        name: value.name.trim(),
        description: value.description.trim(),
        permissions: selectedPermissions,
      })
    },
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {mode === 'create' ? 'Tambah Role' : 'Edit Permission'}
        </CardTitle>
        <CardDescription>
          {mode === 'create'
            ? 'Buat peran khusus dan tentukan hak aksesnya.'
            : `${role?.name ?? 'Role'}${role?.is_system ? ' adalah role bawaan sistem.' : ''}`}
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
          {mode === 'create' ? (
            <FieldGroup className="mb-6">
              <form.AppField
                name="name"
                validators={{
                  onChange: z.string().trim().min(1, 'Nama role wajib diisi'),
                }}
              >
                {(field) => (
                  <field.Input
                    label="Nama Role"
                    placeholder="Manager Outlet"
                    required
                  />
                )}
              </form.AppField>
              <form.AppField name="description">
                {(field) => (
                  <field.TextArea
                    label="Deskripsi"
                    placeholder="Kelola operasional outlet"
                  />
                )}
              </form.AppField>
            </FieldGroup>
          ) : null}

          <PermissionPicker
            permissions={permissions}
            selected={selectedPermissions}
            onChange={setSelectedPermissions}
          />

          <div className="mt-6 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onCancel}>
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

export function RolePage() {
  const navigate = useNavigate()
  const { setProfile } = useAdminProfile()
  const [roles, setRoles] = useState<AdminRole[]>([])
  const [permissions, setPermissions] = useState<AdminPermission[]>([])
  const [selectedRole, setSelectedRole] = useState<AdminRole | null>(null)
  const [panelMode, setPanelMode] = useState<PanelMode>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)
  const [isDeletingRole, setIsDeletingRole] = useState(false)
  const [isConfirmingDeleteRole, setIsConfirmingDeleteRole] = useState(false)
  const [hasError, setHasError] = useState(false)

  const handleUnauthorized = useCallback(
    (message: string) => {
      setProfile(null)
      toast.error(message)
      void navigate({ to: '/', replace: true })
    },
    [navigate, setProfile],
  )

  const loadData = useCallback(async () => {
    setIsLoading(true)
    setHasError(false)
    try {
      const [roleData, permissionData] = await Promise.all([
        getAdminRoles(),
        getAdminPermissions(),
      ])
      setRoles(roleData)
      setPermissions(permissionData)
      setSelectedRole((current) =>
        current
          ? (roleData.find((role) => role.id === current.id) ?? current)
          : null,
      )
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        notifyRoleError(error, 'Tidak dapat memuat role dan permission.')
      }
      setHasError(true)
    } finally {
      setIsLoading(false)
    }
  }, [handleUnauthorized])

  useEffect(() => {
    void loadData()
  }, [loadData])

  async function handleSelectRole(id: string) {
    setPanelMode(null)
    setIsConfirmingDeleteRole(false)
    setIsLoadingDetail(true)
    try {
      setSelectedRole(await getAdminRole(id))
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        notifyRoleError(error, 'Tidak dapat memuat detail role.')
      }
    } finally {
      setIsLoadingDetail(false)
    }
  }

  async function handleCreateRole(payload: CreateAdminRolePayload) {
    try {
      const created = await createAdminRole(payload)
      setSelectedRole(created)
      setPanelMode(null)
      toast.success('Role berhasil ditambahkan.')
      await loadData()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        notifyRoleError(error, 'Tidak dapat menambahkan role.')
      }
    }
  }

  async function handleUpdateRole(permissionCodes: string[]) {
    if (!selectedRole) return
    try {
      const updated = await updateAdminRole(selectedRole.id, {
        permissions: permissionCodes,
      })
      setSelectedRole(updated)
      setPanelMode(null)
      toast.success('Permission role berhasil diperbarui.')
      await loadData()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        notifyRoleError(error, 'Tidak dapat memperbarui permission role.')
      }
    }
  }

  async function handleDeleteRole() {
    if (!selectedRole || selectedRole.is_system) return
    setIsDeletingRole(true)
    try {
      await deleteAdminRole(selectedRole.id)
      toast.success('Role custom berhasil dihapus.')
      setSelectedRole(null)
      setIsConfirmingDeleteRole(false)
      await loadData()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        notifyRoleError(
          error,
          'Tidak dapat menghapus role. Pastikan role tidak sedang dipakai staf.',
        )
      }
    } finally {
      setIsDeletingRole(false)
    }
  }

  const grantableCount = permissions.filter(
    (permission) => permission.grantable,
  ).length

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Role & Permission
          </h2>
          <p className="text-sm text-muted-foreground">
            Kelola peran akun dan hak akses aplikasi.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setPanelMode('create')}
          disabled={panelMode === 'create'}
        >
          <PlusIcon data-icon="inline-start" />
          Tambah Role
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card size="sm">
          <CardHeader>
            <CardDescription>Total Role</CardDescription>
            <CardTitle className="text-2xl">{roles.length || '—'}</CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Permission Dapat Diberikan</CardDescription>
            <CardTitle className="text-2xl">{grantableCount || '—'}</CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Module</CardDescription>
            <CardTitle className="text-2xl">
              {new Set(permissions.map((permission) => permission.module))
                .size || '—'}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(20rem,0.7fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Daftar Role</CardTitle>
            <CardDescription>
              Role bawaan ditandai sebagai role sistem.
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
                  Role dan permission gagal dimuat.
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
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Role</TableHead>
                    <TableHead>Hak Akses</TableHead>
                    <TableHead>Pengguna</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {roles.map((role) => (
                    <TableRow key={role.id}>
                      <TableCell>
                        <div className="flex min-w-36 flex-col">
                          <span className="font-medium">{role.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {role.code}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {role.permissions.length} permission
                      </TableCell>
                      <TableCell>{role.users_count} pengguna</TableCell>
                      <TableCell>
                        <Badge
                          variant={role.is_system ? 'secondary' : 'outline'}
                        >
                          {role.is_system ? 'Sistem' : 'Custom'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => void handleSelectRole(role.id)}
                        >
                          Detail
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {panelMode === 'create' ? (
          <RoleForm
            key="create"
            mode="create"
            permissions={permissions}
            onCancel={() => setPanelMode(null)}
            onCreate={handleCreateRole}
            onUpdate={handleUpdateRole}
          />
        ) : panelMode === 'edit' && selectedRole ? (
          <RoleForm
            key={selectedRole.id}
            mode="edit"
            role={selectedRole}
            permissions={permissions}
            onCancel={() => setPanelMode(null)}
            onCreate={handleCreateRole}
            onUpdate={handleUpdateRole}
          />
        ) : selectedRole ? (
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <CardTitle>{selectedRole.name}</CardTitle>
                  <CardDescription>{selectedRole.description}</CardDescription>
                </div>
                <Badge
                  variant={selectedRole.is_system ? 'secondary' : 'outline'}
                >
                  {selectedRole.is_system ? 'Sistem' : 'Custom'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              {isLoadingDetail ? (
                <div className="flex flex-col gap-3">
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-5 w-3/4" />
                </div>
              ) : (
                <>
                  <dl className="grid gap-4 text-sm">
                    <div>
                      <dt className="text-muted-foreground">Kode</dt>
                      <dd className="mt-1">{selectedRole.code}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Pengguna</dt>
                      <dd className="mt-1">
                        {selectedRole.users_count} pengguna
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Dibuat</dt>
                      <dd className="mt-1">
                        {formatTimestamp(selectedRole.created_at)}
                      </dd>
                    </div>
                  </dl>
                  <div>
                    <p className="mb-2 text-sm font-medium">Hak Akses</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedRole.permissions.map((permission) => (
                        <Badge key={permission} variant="outline">
                          {permission}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPanelMode('edit')}
                    disabled={isDeletingRole}
                  >
                    <ShieldCheckIcon data-icon="inline-start" />
                    Edit Permission
                  </Button>
                  {!selectedRole.is_system ? (
                    isConfirmingDeleteRole ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="mr-auto text-sm text-muted-foreground">
                          Hapus role custom ini? Role yang masih dipakai staf
                          dapat ditolak server.
                        </span>
                        <Button
                          type="button"
                          variant="destructive"
                          onClick={() => void handleDeleteRole()}
                          disabled={isDeletingRole}
                        >
                          {isDeletingRole ? 'Menghapus...' : 'Ya, hapus role'}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsConfirmingDeleteRole(false)}
                          disabled={isDeletingRole}
                        >
                          Batal
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => setIsConfirmingDeleteRole(true)}
                        disabled={isDeletingRole}
                      >
                        Hapus Role Custom
                      </Button>
                    )
                  ) : null}
                </>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Detail Role</CardTitle>
              <CardDescription>
                Pilih role dari daftar untuk melihat permission dan mengubahnya.
              </CardDescription>
            </CardHeader>
          </Card>
        )}
      </div>
    </div>
  )
}
