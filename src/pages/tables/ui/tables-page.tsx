import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { PlusIcon, PrinterIcon, RefreshCwIcon } from 'lucide-react'
import { toast } from 'sonner'
import type { FormEvent } from 'react'

import {
  ApiError,
  bulkCreateAdminTables,
  deleteAdminTable,
  createAdminTable,
  getAdminOutlets,
  getAdminTable,
  getAdminTableQrSvg,
  getAdminTables,
  getAdminTablesPrintHtml,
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

function escapeSvgText(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&apos;',
      })[character] ?? character,
  )
}

function createTableQrCardSvg(
  qrSvg: string,
  businessName: string,
  outletName: string,
  tableNumber: string,
) {
  const qrDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg)}`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="560" viewBox="0 0 400 560">
  <rect x="2" y="2" width="396" height="556" rx="18" fill="#ffffff" stroke="#d1d5db" stroke-width="2"/>
  <text x="200" y="52" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="700" fill="#202124">${escapeSvgText(businessName)}</text>
  <text x="200" y="81" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" fill="#747780">${escapeSvgText(outletName)}</text>
  <image href="${qrDataUrl}" x="55" y="105" width="290" height="290" preserveAspectRatio="xMidYMid meet"/>
  <text x="200" y="442" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" letter-spacing="4" fill="#747780">MEJA</text>
  <text x="200" y="492" text-anchor="middle" font-family="Arial, sans-serif" font-size="48" font-weight="700" fill="#202124">${escapeSvgText(tableNumber)}</text>
  <text x="200" y="533" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" fill="#747780">Scan untuk lihat menu &amp; pesan</text>
</svg>`
}

function TableQrCell({
  table,
  businessName,
  onUnauthorized,
}: {
  table: AdminTable
  businessName: string
  onUnauthorized: (message: string) => void
}) {
  const [qrUrl, setQrUrl] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null
    setIsLoading(true)
    setQrUrl(null)
    setErrorMessage(null)

    getAdminTableQrSvg(table.id)
      .then((svg) => {
        if (!svg.includes('<svg')) {
          throw new Error('Endpoint tidak mengembalikan SVG QR yang valid.')
        }
        const card = createTableQrCardSvg(
          svg,
          businessName,
          table.outlet?.name ?? table.outlet_name ?? '',
          table.table_number,
        )
        const nextObjectUrl = URL.createObjectURL(
          new Blob([card], { type: 'image/svg+xml' }),
        )
        if (cancelled) {
          URL.revokeObjectURL(nextObjectUrl)
          return
        }
        objectUrl = nextObjectUrl
        setQrUrl(nextObjectUrl)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        if (error instanceof ApiError && error.status === 401) {
          onUnauthorized(error.message)
          setErrorMessage(error.message)
        } else {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : error instanceof Error
                ? error.message
                : 'Tidak dapat memuat QR meja.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [
    businessName,
    onUnauthorized,
    retryCount,
    table.id,
    table.outlet?.name,
    table.outlet_name,
    table.table_number,
  ])

  return (
    <div className="flex min-w-20 flex-col items-center gap-2">
      {qrUrl ? (
        <img
          src={qrUrl}
          alt={`Kartu QR ${businessName}, ${table.outlet?.name ?? table.outlet_name ?? ''}, meja ${table.table_number}`}
          className="h-[67px] w-12 rounded-md border bg-white object-contain"
        />
      ) : isLoading ? (
        <span className="text-xs text-muted-foreground">Memuat QR...</span>
      ) : errorMessage ? (
        <span className="max-w-40 text-xs text-destructive">
          {errorMessage}
        </span>
      ) : null}
      {errorMessage ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setRetryCount((count) => count + 1)}
        >
          Coba Lagi
        </Button>
      ) : null}
    </div>
  )
}

async function downloadTableQrPng(table: AdminTable, businessName: string) {
  const qrSvg = await getAdminTableQrSvg(table.id)
  if (!qrSvg.includes('<svg')) {
    throw new Error('Endpoint tidak mengembalikan SVG QR yang valid.')
  }

  const cardSvg = createTableQrCardSvg(
    qrSvg,
    businessName,
    table.outlet?.name ?? table.outlet_name ?? '',
    table.table_number,
  )
  const svgUrl = URL.createObjectURL(
    new Blob([cardSvg], { type: 'image/svg+xml' }),
  )
  const image = new Image()
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () =>
        reject(new Error('Tidak dapat menyiapkan gambar kartu QR.'))
      image.src = svgUrl
    })
  } finally {
    URL.revokeObjectURL(svgUrl)
  }

  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 1680
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Browser tidak mendukung konversi PNG.')
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  const png = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Browser gagal membuat berkas PNG.'))
    }, 'image/png')
  })

  const objectUrl = URL.createObjectURL(png)
  const link = document.createElement('a')
  const safeTableNumber = table.table_number.replace(/[^a-z0-9_-]/gi, '-')
  link.href = objectUrl
  link.download = `qr-meja-${safeTableNumber}.png`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}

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
  const { profile, setProfile } = useAdminProfile()
  const [tables, setTables] = useState<AdminTable[]>([])
  const [outlets, setOutlets] = useState<AdminOutlet[]>([])
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null)
  const [selectedTable, setSelectedTable] = useState<AdminTable | null>(null)
  const [panelMode, setPanelMode] = useState<PanelMode>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isPrintingQr, setIsPrintingQr] = useState(false)
  const [isDownloadingQr, setIsDownloadingQr] = useState(false)
  const [isDeletingTable, setIsDeletingTable] = useState(false)
  const [isConfirmingDeleteTable, setIsConfirmingDeleteTable] = useState(false)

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

  async function handleDeleteTable() {
    if (!selectedTableId) return
    setIsDeletingTable(true)
    try {
      await deleteAdminTable(selectedTableId)
      toast.success('Meja berhasil dihapus.')
      setSelectedTableId(null)
      setSelectedTable(null)
      setIsConfirmingDeleteTable(false)
      await loadTables()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        toast.error(
          error instanceof ApiError
            ? error.message
            : 'Tidak dapat menghapus meja. Meja yang memiliki riwayat sesi tidak dapat dihapus.',
        )
      }
    } finally {
      setIsDeletingTable(false)
    }
  }

  async function openPrint() {
    const outletId =
      selectedTable?.outlet_id ?? selectedTable?.outlet?.id ?? outlets[0]?.id
    if (!outletId) {
      toast.error('Belum ada outlet yang tersedia untuk dicetak.')
      return
    }
    const printWindow = window.open('', '_blank')
    setIsPrintingQr(true)
    try {
      const html = await getAdminTablesPrintHtml(outletId)
      const blobUrl = URL.createObjectURL(
        new Blob([html], { type: 'text/html;charset=utf-8' }),
      )
      if (printWindow) {
        printWindow.location.href = blobUrl
      } else {
        window.open(blobUrl, '_blank', 'noopener,noreferrer')
      }
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000)
    } catch (error) {
      printWindow?.close()
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        toast.error(
          error instanceof ApiError
            ? error.message
            : 'Tidak dapat membuka lembar cetak kartu QR.',
        )
      }
    } finally {
      setIsPrintingQr(false)
    }
  }

  async function handleDownloadSelectedQr() {
    if (!selectedTable) return
    setIsDownloadingQr(true)
    try {
      await downloadTableQrPng(selectedTable, profile?.business_name ?? '')
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      }
      toast.error(
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Tidak dapat mengunduh QR dalam format PNG.',
      )
    } finally {
      setIsDownloadingQr(false)
    }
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
          <Button
            type="button"
            variant="outline"
            onClick={() => void openPrint()}
            disabled={isPrintingQr || outlets.length === 0}
            title="Membuka lembar cetak kartu QR, 9 kartu per halaman A4"
          >
            <PrinterIcon data-icon="inline-start" />
            {isPrintingQr ? 'Memuat...' : 'Cetak Kartu QR'}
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
                    <TableHead>QR</TableHead>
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
                        <TableQrCell
                          key={table.id}
                          table={table}
                          businessName={profile?.business_name ?? ''}
                          onUnauthorized={handleUnauthorized}
                        />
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
                            onClick={() => {
                              setIsConfirmingDeleteTable(false)
                              setPanelMode(null)
                              setSelectedTable(null)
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
                  onClick={() => void handleDownloadSelectedQr()}
                  disabled={isDownloadingQr}
                >
                  {isDownloadingQr ? 'Menyiapkan PNG...' : 'Unduh PNG'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleRegenerateQr()}
                  disabled={isDeletingTable}
                >
                  <RefreshCwIcon data-icon="inline-start" />
                  Ganti Token QR
                </Button>
                {isConfirmingDeleteTable ? (
                  <div className="flex flex-col gap-2 rounded-lg border border-destructive/30 p-3">
                    <p className="text-sm text-muted-foreground">
                      Meja yang sudah memiliki riwayat sesi mungkin tidak dapat
                      dihapus.
                    </p>
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => void handleDeleteTable()}
                        disabled={isDeletingTable}
                      >
                        {isDeletingTable ? 'Menghapus...' : 'Ya, hapus meja'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsConfirmingDeleteTable(false)}
                        disabled={isDeletingTable}
                      >
                        Batal
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => setIsConfirmingDeleteTable(true)}
                    disabled={isDeletingTable}
                  >
                    Hapus Meja
                  </Button>
                )}
              </CardContent>
            ) : null}
          </Card>
        )}
      </div>
    </div>
  )
}
