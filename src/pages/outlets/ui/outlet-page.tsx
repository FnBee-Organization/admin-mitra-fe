import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { PlusIcon } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'

import {
  ApiError,
  createAdminOutlet,
  getAdminOutlet,
  getAdminOutlets,
  updateAdminOutlet,
  useAdminProfile,
} from '@/shared/api'
import type {
  AdminOutlet,
  AdminOutletMeta,
  CreateAdminOutletPayload,
} from '@/shared/api'
import { Button } from '@/shared/ui/button'
import { Badge } from '@/shared/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card'
import { FieldGroup } from '@/shared/ui/field'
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

type FormMode = 'create' | 'edit' | null

function formatTimestamp(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '-'
    : date.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
}

function showOutletError(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    toast.error(error.message)
    return
  }
  toast.error(fallback)
}

type OutletFormValues = CreateAdminOutletPayload

type OutletFormProps = {
  mode: Exclude<FormMode, null>
  outlet?: AdminOutlet
  onCancel: () => void
  onSave: (values: OutletFormValues) => Promise<void>
}

function OutletForm({ mode, outlet, onCancel, onSave }: OutletFormProps) {
  const form = useAppForm({
    defaultValues: {
      code: outlet?.code ?? '',
      name: outlet?.name ?? '',
      address: outlet?.address ?? '',
      phone: outlet?.phone ?? '',
      is_active: outlet?.is_active ?? true,
    } satisfies OutletFormValues,
    onSubmit: async ({ value }) => {
      await onSave({
        code: value.code.trim(),
        name: value.name.trim(),
        address: value.address.trim(),
        phone: value.phone.trim(),
        is_active: value.is_active,
      })
    },
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {mode === 'create' ? 'Tambah Outlet' : 'Edit Outlet'}
        </CardTitle>
        <CardDescription>
          {mode === 'create'
            ? 'Masukkan identitas outlet baru.'
            : 'Perbarui nama dan status outlet. Kode, alamat, dan nomor telepon hanya dapat dilihat.'}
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
            {mode === 'create' ? (
              <form.AppField
                name="code"
                validators={{
                  onChange: z.string().trim().min(1, 'Kode outlet wajib diisi'),
                }}
              >
                {(field) => (
                  <field.Input
                    label="Kode Outlet"
                    placeholder="CABANG-01"
                    required
                  />
                )}
              </form.AppField>
            ) : null}

            <form.AppField
              name="name"
              validators={{
                onChange: z.string().trim().min(1, 'Nama outlet wajib diisi'),
              }}
            >
              {(field) => (
                <field.Input
                  label="Nama Outlet"
                  placeholder="Outlet Pusat"
                  required
                />
              )}
            </form.AppField>

            {mode === 'create' ? (
              <>
                <form.AppField name="address">
                  {(field) => (
                    <field.Input
                      label="Alamat"
                      placeholder="Jl. Merdeka No. 10"
                    />
                  )}
                </form.AppField>
                <form.AppField name="phone">
                  {(field) => (
                    <field.Input
                      label="Nomor Telepon"
                      type="tel"
                      placeholder="081234567890"
                    />
                  )}
                </form.AppField>
              </>
            ) : null}

            <form.AppField name="is_active">
              {(field) => (
                <field.CheckBox
                  label="Outlet aktif"
                  description="Outlet aktif dapat digunakan dalam operasional."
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

function OutletDetails({
  outlet,
  isLoading,
  onEdit,
}: {
  outlet: AdminOutlet | null
  isLoading: boolean
  onEdit: () => void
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

  if (!outlet) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Detail Outlet</CardTitle>
          <CardDescription>
            Pilih outlet dari daftar untuk melihat informasi lengkapnya.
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
            <CardTitle>{outlet.name}</CardTitle>
            <CardDescription>Kode: {outlet.code}</CardDescription>
          </div>
          <Badge variant={outlet.is_active ? 'default' : 'secondary'}>
            {outlet.is_active ? 'Aktif' : 'Nonaktif'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <dl className="grid gap-4 text-sm">
          <div>
            <dt className="text-muted-foreground">Alamat</dt>
            <dd className="mt-1 whitespace-pre-wrap">
              {outlet.address || '-'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Nomor telepon</dt>
            <dd className="mt-1">{outlet.phone || '-'}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Dibuat</dt>
            <dd className="mt-1">{formatTimestamp(outlet.created_at)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Terakhir diperbarui</dt>
            <dd className="mt-1">{formatTimestamp(outlet.updated_at)}</dd>
          </div>
        </dl>
        <Button type="button" variant="outline" onClick={onEdit}>
          Edit Outlet
        </Button>
      </CardContent>
    </Card>
  )
}

export function OutletPage() {
  const navigate = useNavigate()
  const { setProfile } = useAdminProfile()
  const [outlets, setOutlets] = useState<AdminOutlet[]>([])
  const [meta, setMeta] = useState<AdminOutletMeta | null>(null)
  const [selectedOutlet, setSelectedOutlet] = useState<AdminOutlet | null>(null)
  const [formMode, setFormMode] = useState<FormMode>(null)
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

  const loadOutlets = useCallback(async () => {
    setIsLoading(true)
    setHasError(false)
    try {
      const response = await getAdminOutlets()
      setOutlets(response.data)
      setMeta(response.meta)
      setSelectedOutlet((current) =>
        current
          ? (response.data.find((outlet) => outlet.id === current.id) ??
            current)
          : null,
      )
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        showOutletError(error, 'Tidak dapat memuat daftar outlet.')
      }
      setHasError(true)
    } finally {
      setIsLoading(false)
    }
  }, [handleUnauthorized])

  useEffect(() => {
    void loadOutlets()
  }, [loadOutlets])

  async function handleSelectOutlet(id: string) {
    setFormMode(null)
    setIsLoadingDetail(true)
    try {
      setSelectedOutlet(await getAdminOutlet(id))
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        showOutletError(error, 'Tidak dapat memuat detail outlet.')
      }
    } finally {
      setIsLoadingDetail(false)
    }
  }

  async function handleSaveOutlet(values: OutletFormValues) {
    try {
      if (formMode === 'edit' && selectedOutlet) {
        const updated = await updateAdminOutlet(selectedOutlet.id, {
          name: values.name,
          is_active: values.is_active,
        })
        setSelectedOutlet(updated)
        setFormMode(null)
        toast.success('Outlet berhasil diperbarui.')
      } else {
        const created = await createAdminOutlet(values)
        setSelectedOutlet(created)
        setFormMode(null)
        toast.success('Outlet berhasil ditambahkan.')
      }
      void loadOutlets()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        showOutletError(error, 'Tidak dapat menyimpan outlet.')
      }
    }
  }

  const isEditing = formMode === 'edit' && selectedOutlet !== null

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Outlet</h2>
          <p className="text-sm text-muted-foreground">
            Kelola cabang usaha, informasi kontak, dan status operasional.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setFormMode('create')}
          disabled={formMode === 'create'}
        >
          <PlusIcon data-icon="inline-start" />
          Tambah Outlet
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card size="sm">
          <CardHeader>
            <CardDescription>Outlet Aktif</CardDescription>
            <CardTitle className="text-2xl">
              {meta ? meta.active_count : '—'}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Batas Outlet Aktif</CardDescription>
            <CardTitle className="text-2xl">
              {meta ? meta.active_limit : '—'}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(20rem,0.7fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Daftar Outlet</CardTitle>
            <CardDescription>
              {outlets.length} outlet terdaftar. Buka detail untuk melihat atau
              mengubah outlet.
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
                  Daftar outlet gagal dimuat.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void loadOutlets()}
                >
                  Coba Lagi
                </Button>
              </div>
            ) : outlets.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Belum ada outlet. Tambahkan outlet pertama untuk memulai.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode</TableHead>
                    <TableHead>Nama Outlet</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {outlets.map((outlet) => (
                    <TableRow key={outlet.id}>
                      <TableCell className="font-medium">
                        {outlet.code}
                      </TableCell>
                      <TableCell>{outlet.name}</TableCell>
                      <TableCell>
                        <Badge
                          variant={outlet.is_active ? 'default' : 'secondary'}
                        >
                          {outlet.is_active ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleSelectOutlet(outlet.id)}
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

        {formMode === 'create' || isEditing ? (
          <OutletForm
            key={
              formMode === 'create' ? 'create' : (selectedOutlet?.id ?? 'edit')
            }
            mode={formMode === 'create' ? 'create' : 'edit'}
            outlet={isEditing ? selectedOutlet : undefined}
            onCancel={() => setFormMode(null)}
            onSave={handleSaveOutlet}
          />
        ) : (
          <OutletDetails
            outlet={selectedOutlet}
            isLoading={isLoadingDetail}
            onEdit={() => setFormMode('edit')}
          />
        )}
      </div>
    </div>
  )
}
