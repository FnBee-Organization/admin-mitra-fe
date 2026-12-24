import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { PlusIcon, PrinterIcon, QrCodeIcon, RefreshCwIcon } from 'lucide-react'
import { toast } from 'sonner'
import type { FormEvent } from 'react'

import {
  ApiError,
  bulkCreateAdminTables,
  createAdminTable,
  getAdminOutlets,
  getAdminTable,
  getAdminTables,
  regenerateAdminTableQr,
  updateAdminTable,
  useAdminProfile,
} from '@/shared/api'
import type {
  AdminOutlet,
  AdminTable,
  BulkCreateAdminTablePayload,
  CreateAdminTablePayload,
  UpdateAdminTablePayload,
} from '@/shared/api'
import { API_BASE_URL } from '@/shared/config'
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
import { Field, FieldGroup, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'

type PanelMode = 'create' | 'bulk' | 'edit' | null

function TableForm({
  mode,
  table,
  outlets,
  onCancel,
  onSave,
}: {
  mode: Exclude<PanelMode, null>
  table?: AdminTable
  outlets: AdminOutlet[]
  onCancel: () => void
  onSave: (
    payload:
      | CreateAdminTablePayload
      | BulkCreateAdminTablePayload
      | UpdateAdminTablePayload,
  ) => Promise<void>
}) {
  const [outletId, setOutletId] = useState(
    table?.outlet_id ??
      table?.outlet?.id ??
      (outlets.length > 0 ? outlets[0].id : ''),
  )
  const [tableNumber, setTableNumber] = useState(table?.table_number ?? '')
  const [capacity, setCapacity] = useState(String(table?.capacity ?? 4))
  const [isActive, setIsActive] = useState(table?.is_active ?? true)
  const [prefix, setPrefix] = useState('B')
  const [from, setFrom] = useState('1')
  const [to, setTo] = useState('10')
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!outletId) {
      toast.error('Pilih outlet terlebih dahulu.')
      return
    }

    const parsedCapacity = Number(capacity)
    if (!Number.isSafeInteger(parsedCapacity) || parsedCapacity < 1) {
      toast.error('Kapasitas harus berupa bilangan bulat minimal 1.')
      return
    }

    setIsSaving(true)
    try {
      if (mode === 'bulk') {
        const start = Number(from)
        const end = Number(to)
        if (
          !prefix.trim() ||
          !Number.isSafeInteger(start) ||
          !Number.isSafeInteger(end) ||
          end < start ||
          end - start + 1 > 100
        ) {
          toast.error(
            'Rentang bernomor urut harus valid dan maksimal 100 meja.',
          )
          return
        }
        await onSave({
          outlet_id: outletId,
          prefix: prefix.trim(),
          from: start,
          to: end,
          capacity: parsedCapacity,
        })
        return
      }

      if (mode === 'edit') {
        await onSave({
          table_number: tableNumber.trim(),
          capacity: parsedCapacity,
          is_active: isActive,
        })
        return
      }

      if (!tableNumber.trim()) {
        toast.error('Nomor meja wajib diisi.')
        return
      }
      await onSave({
        outlet_id: outletId,
        table_number: tableNumber.trim(),
        capacity: parsedCapacity,
        is_active: isActive,
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {mode === 'create'
            ? 'Tambah Meja'
            : mode === 'bulk'
              ? 'Tambah Banyak Meja'
              : 'Edit Meja'}
        </CardTitle>
        <CardDescription>
          {mode === 'bulk'
            ? 'Buat hingga 100 meja dengan nomor berurutan.'
            : 'Atur outlet, nomor meja, kapasitas, dan status aktif.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => void handleSubmit(event)}>
          <FieldGroup>
            {mode !== 'edit' ? (
              <Field>
                <FieldLabel htmlFor="table-outlet">Outlet</FieldLabel>
                <select
                  id="table-outlet"
                  value={outletId}
                  onChange={(event) => setOutletId(event.target.value)}
                  className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
                  required
                >
                  {outlets.map((outlet) => (
                    <option key={outlet.id} value={outlet.id}>
                      {outlet.name}
                    </option>
                  ))}
                </select>
              </Field>
            ) : null}

            {mode === 'bulk' ? (
              <>
                <Field>
                  <FieldLabel htmlFor="table-prefix">Prefix nomor</FieldLabel>
                  <Input
                    id="table-prefix"
                    value={prefix}
                    onChange={(event) => setPrefix(event.target.value)}
                    placeholder="B"
                    required
                  />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="table-from">Dari angka</FieldLabel>
                    <Input
                      id="table-from"
                      type="number"
                      min="1"
                      step="1"
                      value={from}
                      onChange={(event) => setFrom(event.target.value)}
                      required
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="table-to">Sampai angka</FieldLabel>
                    <Input
                      id="table-to"
                      type="number"
                      min="1"
                      step="1"
                      value={to}
                      onChange={(event) => setTo(event.target.value)}
                      required
                    />
                  </Field>
                </div>
              </>
            ) : (
              <Field>
                <FieldLabel htmlFor="table-number">Nomor meja</FieldLabel>
                <Input
                  id="table-number"
                  value={tableNumber}
                  onChange={(event) => setTableNumber(event.target.value)}
                  placeholder="A1"
                  required
                />
              </Field>
            )}

            <Field>
              <FieldLabel htmlFor="table-capacity">Kapasitas</FieldLabel>
              <Input
                id="table-capacity"
                type="number"
                min="1"
                step="1"
                value={capacity}
                onChange={(event) => setCapacity(event.target.value)}
                required
              />
            </Field>
            {mode !== 'bulk' ? (
              <Field orientation="horizontal">
                <FieldLabel htmlFor="table-active" className="font-normal">
                  <Checkbox
                    id="table-active"
                    checked={isActive}
                    onCheckedChange={(checked) => setIsActive(checked === true)}
                  />
                  <span>Meja aktif</span>
                </FieldLabel>
              </Field>
            ) : null}
          </FieldGroup>
          <div className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isSaving}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

export function TablesPage() {
  const navigate = useNavigate()
  const { setProfile } = useAdminProfile()
  const [tables, setTables] = useState<AdminTable[]>([])
  const [outlets, setOutlets] = useState<AdminOutlet[]>([])
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null)
  const [selectedTable, setSelectedTable] = useState<AdminTable | null>(null)
  const [panelMode, setPanelMode] = useState<PanelMode>(null)
  const [isLoading, setIsLoading] = useState(true)

  const handleUnauthorized = useCallback(
    (message: string) => {
      setProfile(null)
      toast.error(message)
      void navigate({ to: '/', replace: true })
    },
    [navigate, setProfile],
  )

  const loadTables = useCallback(async () => {
    setIsLoading(true)
    try {
      const [tableList, outletList] = await Promise.all([
        getAdminTables(),
        getAdminOutlets(),
      ])
      setTables(tableList)
      setOutlets(outletList.data)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
        return
      }
      toast.error(
        error instanceof ApiError
          ? error.message
          : 'Tidak dapat memuat daftar meja.',
      )
    } finally {
      setIsLoading(false)
    }
  }, [handleUnauthorized])

  useEffect(() => {
    void loadTables()
  }, [loadTables])

  useEffect(() => {
    if (!selectedTableId) {
      setSelectedTable(null)
      return
    }
    let current = true
    getAdminTable(selectedTableId)
      .then((table) => {
        if (current) setSelectedTable(table)
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          handleUnauthorized(error.message)
        } else {
          toast.error('Tidak dapat memuat detail meja.')
        }
      })
    return () => {
      current = false
    }
  }, [handleUnauthorized, selectedTableId])

  async function handleSave(
    payload:
      | CreateAdminTablePayload
      | BulkCreateAdminTablePayload
      | UpdateAdminTablePayload,
  ) {
    try {
      if (panelMode === 'bulk') {
        await bulkCreateAdminTables(payload as BulkCreateAdminTablePayload)
        toast.success('Meja bernomor urut berhasil ditambahkan.')
      } else if (panelMode === 'create') {
        await createAdminTable(payload as CreateAdminTablePayload)
        toast.success('Meja berhasil ditambahkan.')
      } else if (panelMode === 'edit' && selectedTableId) {
        await updateAdminTable(selectedTableId, payload)
        toast.success('Meja berhasil diperbarui.')
      }
      setPanelMode(null)
      await loadTables()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        toast.error(
          error instanceof ApiError
            ? error.message
            : 'Tidak dapat menyimpan meja.',
        )
      }
    }
  }

  async function handleRegenerateQr() {
    if (!selectedTableId) return
    try {
      await regenerateAdminTableQr(selectedTableId)
      toast.success('Token QR berhasil diganti.')
      await loadTables()
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : 'Tidak dapat mengganti token QR.',
      )
    }
  }

  function openQr(table: AdminTable) {
    if (table.qr_url) {
      window.open(table.qr_url, '_blank', 'noopener,noreferrer')
      return
    }
    window.open(
      `${API_BASE_URL}/api/v1/admin/tables/${table.id}/qr?format=card`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  function openPrint() {
    if (!outlets[0]) return
    window.open(
      `${API_BASE_URL}/api/v1/admin/tables/print?outlet_id=${encodeURIComponent(outlets[0].id)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  const activeCount = tables.filter((table) => table.is_active).length

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Meja & QR</h2>
          <p className="text-sm text-muted-foreground">
            Kelola nomor meja, kapasitas, status, dan QR pesanan.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={openPrint}>
            <PrinterIcon data-icon="inline-start" />
            Cetak QR
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setPanelMode('bulk')}
          >
            Banyak Meja
          </Button>
          <Button type="button" onClick={() => setPanelMode('create')}>
            <PlusIcon data-icon="inline-start" />
            Tambah Meja
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card size="sm">
          <CardHeader>
            <CardDescription>Total Meja</CardDescription>
            <CardTitle className="text-2xl">
              {isLoading ? '—' : tables.length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Meja Aktif</CardDescription>
            <CardTitle className="text-2xl">
              {isLoading ? '—' : activeCount}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(20rem,0.7fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Daftar Meja</CardTitle>
            <CardDescription>
              Pilih meja untuk melihat detail dan mengelola QR-nya.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : tables.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Belum ada meja.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nomor</TableHead>
                    <TableHead>Outlet</TableHead>
                    <TableHead>Kapasitas</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tables.map((table) => (
                    <TableRow
                      key={table.id}
                      data-selected={table.id === selectedTableId}
                    >
                      <TableCell className="font-medium">
                        {table.table_number}
                      </TableCell>
                      <TableCell>
                        {table.outlet?.name ?? table.outlet_name ?? '-'}
                      </TableCell>
                      <TableCell>{table.capacity} orang</TableCell>
                      <TableCell>
                        <Badge
                          variant={table.is_active ? 'default' : 'secondary'}
                        >
                          {table.is_active ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openQr(table)}
                          >
                            <QrCodeIcon data-icon="inline-start" />
                            QR
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              setPanelMode(null)
                              setSelectedTableId(table.id)
                            }}
                          >
                            Detail
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {panelMode ? (
          <TableForm
            key={panelMode === 'edit' ? selectedTableId : panelMode}
            mode={panelMode}
            table={selectedTable ?? undefined}
            outlets={outlets}
            onCancel={() => setPanelMode(null)}
            onSave={handleSave}
          />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>
                {selectedTable?.table_number ?? 'Detail Meja'}
              </CardTitle>
              <CardDescription>
                {selectedTable
                  ? `${selectedTable.outlet?.name ?? selectedTable.outlet_name ?? 'Outlet'} · kapasitas ${selectedTable.capacity}`
                  : 'Pilih meja dari daftar untuk melihat detailnya.'}
              </CardDescription>
            </CardHeader>
            {selectedTable ? (
              <CardContent className="flex flex-col gap-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Status sesi</span>
                  <span>
                    {selectedTable.active_session
                      ? 'Sesi aktif'
                      : 'Tidak ada sesi'}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPanelMode('edit')}
                >
                  Edit Meja
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => openQr(selectedTable)}
                >
                  <QrCodeIcon data-icon="inline-start" />
                  Unduh / Buka QR
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleRegenerateQr()}
                >
                  <RefreshCwIcon data-icon="inline-start" />
                  Ganti Token QR
                </Button>
              </CardContent>
            ) : null}
          </Card>
        )}
      </div>
    </div>
  )
}
