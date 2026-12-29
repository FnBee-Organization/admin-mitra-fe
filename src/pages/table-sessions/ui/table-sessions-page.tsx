import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { RefreshCwIcon } from 'lucide-react'
import { toast } from 'sonner'

import {
  ApiError,
  closeAdminTableSession,
  getAdminOutlets,
  getAdminTableSessions,
  getAdminTables,
  useAdminProfile,
} from '@/shared/api'
import type {
  AdminOutlet,
  AdminTable,
  AdminTableSession,
  AdminTableSessionOutletRef,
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
import { Field, FieldLabel } from '@/shared/ui/field'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'

function formatOpenedAt(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function readNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function readOutletLabel(
  outlet: AdminTableSessionOutletRef | null | undefined,
): string | null {
  if (typeof outlet === 'string') return readNonEmptyString(outlet)
  return readNonEmptyString(outlet?.name) ?? readNonEmptyString(outlet?.code)
}

function getTableNumber(
  session: AdminTableSession,
  tablesById: ReadonlyMap<string, AdminTable>,
) {
  const directNumber =
    readNonEmptyString(session.table?.table_number) ??
    readNonEmptyString(session.table_number)
  if (directNumber) return directNumber

  const tableId =
    readNonEmptyString(session.table_id) ??
    readNonEmptyString(session.table?.id)
  if (tableId) {
    const number = readNonEmptyString(tablesById.get(tableId)?.table_number)
    if (number) return number
  }

  return '—'
}

function getOutletName(
  session: AdminTableSession,
  tablesById: ReadonlyMap<string, AdminTable>,
  outletsById: ReadonlyMap<string, AdminOutlet>,
) {
  const directName =
    readOutletLabel(session.outlet) ??
    readNonEmptyString(session.outlet_name) ??
    readOutletLabel(session.table?.outlet) ??
    readNonEmptyString(session.table?.outlet_name)
  if (directName) return directName

  const outletId =
    readNonEmptyString(session.outlet_id) ??
    (session.outlet && typeof session.outlet === 'object'
      ? readNonEmptyString(session.outlet.id)
      : null) ??
    readNonEmptyString(session.table?.outlet_id) ??
    (session.table?.outlet && typeof session.table.outlet === 'object'
      ? readNonEmptyString(session.table.outlet.id)
      : null)
  if (outletId) {
    const outlet = outletsById.get(outletId)
    const outletName =
      readNonEmptyString(outlet?.name) ?? readNonEmptyString(outlet?.code)
    if (outletName) return outletName
  }

  const tableId =
    readNonEmptyString(session.table_id) ??
    readNonEmptyString(session.table?.id)
  if (tableId) {
    const table = tablesById.get(tableId)
    if (table) {
      const tableOutletName =
        readOutletLabel(table.outlet) ??
        readNonEmptyString(table.outlet_name) ??
        readNonEmptyString(
          outletsById.get(table.outlet_id ?? table.outlet?.id ?? '')?.name,
        )
      if (tableOutletName) return tableOutletName
    }
  }

  return '—'
}

function isSessionOpen(session: AdminTableSession) {
  if (session.closed_at) return false
  const status = session.status?.toLowerCase()
  return !status || !['closed', 'ended', 'completed'].includes(status)
}

function getStatusLabel(session: AdminTableSession) {
  if (!isSessionOpen(session)) return 'Ditutup'
  return session.status ?? 'Aktif'
}

export function TableSessionsPage() {
  const navigate = useNavigate()
  const { setProfile } = useAdminProfile()
  const [sessions, setSessions] = useState<AdminTableSession[]>([])
  const [tables, setTables] = useState<AdminTable[]>([])
  const [outlets, setOutlets] = useState<AdminOutlet[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [closingSessionId, setClosingSessionId] = useState<string | null>(null)
  const [confirmSessionId, setConfirmSessionId] = useState<string | null>(null)
  const [forceClose, setForceClose] = useState(false)

  const tablesById = useMemo(
    () => new Map(tables.map((table) => [table.id, table])),
    [tables],
  )
  const outletsById = useMemo(
    () => new Map(outlets.map((outlet) => [outlet.id, outlet])),
    [outlets],
  )

  const handleUnauthorized = useCallback(
    (message: string) => {
      setProfile(null)
      toast.error(message)
      void navigate({ to: '/', replace: true })
    },
    [navigate, setProfile],
  )

  const loadSessions = useCallback(async () => {
    setIsLoading(true)
    setLoadError(null)
    try {
      const [sessionList, tableList, outletList] = await Promise.all([
        getAdminTableSessions(),
        getAdminTables().catch(() => null),
        getAdminOutlets().catch(() => null),
      ])
      setSessions(sessionList)
      if (tableList) setTables(tableList)
      if (outletList) setOutlets(outletList.data)
    } catch (error) {
      setSessions([])
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        const message =
          error instanceof ApiError
            ? error.message
            : 'Tidak dapat memuat daftar sesi meja.'
        setLoadError(message)
      }
    } finally {
      setIsLoading(false)
    }
  }, [handleUnauthorized])

  useEffect(() => {
    void loadSessions()
  }, [loadSessions])

  async function handleCloseSession(session: AdminTableSession) {
    setClosingSessionId(session.id)
    try {
      await closeAdminTableSession(session.id, { force: forceClose })
      toast.success(
        `Sesi meja ${getTableNumber(session, tablesById)} berhasil ditutup.`,
      )
      setConfirmSessionId(null)
      setForceClose(false)
      await loadSessions()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        toast.error(
          error instanceof ApiError
            ? error.message
            : 'Tidak dapat menutup sesi meja.',
        )
      }
    } finally {
      setClosingSessionId(null)
    }
  }

  const openCount = sessions.filter(isSessionOpen).length

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Sesi Meja</h2>
          <p className="text-sm text-muted-foreground">
            Pantau sesi yang dibuka melalui QR dan tutup sesi saat meja selesai
            digunakan.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => void loadSessions()}
          disabled={isLoading || closingSessionId !== null}
        >
          <RefreshCwIcon data-icon="inline-start" />
          Muat Ulang
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card size="sm">
          <CardHeader>
            <CardDescription>Total Sesi</CardDescription>
            <CardTitle className="text-2xl">
              {isLoading || loadError ? '—' : sessions.length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Sesi Aktif</CardDescription>
            <CardTitle className="text-2xl">
              {isLoading || loadError ? '—' : openCount}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Sesi</CardTitle>
          <CardDescription>
            Sesi dengan pesanan yang belum dibayar mungkin tidak dapat ditutup.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="text-sm text-destructive">{loadError}</p>
              <Button type="button" onClick={() => void loadSessions()}>
                Coba Lagi
              </Button>
            </div>
          ) : sessions.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Belum ada sesi meja.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Meja</TableHead>
                  <TableHead>Outlet</TableHead>
                  <TableHead>Jumlah Tamu</TableHead>
                  <TableHead>Waktu Dibuka</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((session) => {
                  const isOpen = isSessionOpen(session)
                  const isConfirming = confirmSessionId === session.id
                  const isClosing = closingSessionId === session.id

                  return (
                    <TableRow key={session.id}>
                      <TableCell className="font-medium">
                        {getTableNumber(session, tablesById)}
                      </TableCell>
                      <TableCell>
                        {getOutletName(session, tablesById, outletsById)}
                      </TableCell>
                      <TableCell>{session.guest_count ?? '—'}</TableCell>
                      <TableCell>{formatOpenedAt(session.opened_at)}</TableCell>
                      <TableCell>
                        <Badge variant={isOpen ? 'default' : 'secondary'}>
                          {getStatusLabel(session)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {isOpen ? (
                          isConfirming ? (
                            <div className="flex flex-col items-end gap-2">
                              <Field
                                orientation="horizontal"
                                className="w-auto"
                              >
                                <FieldLabel
                                  htmlFor={`force-close-${session.id}`}
                                  className="text-xs font-normal"
                                >
                                  <Checkbox
                                    id={`force-close-${session.id}`}
                                    checked={forceClose}
                                    onCheckedChange={(checked) =>
                                      setForceClose(checked === true)
                                    }
                                    disabled={closingSessionId !== null}
                                  />
                                  <span>
                                    Paksa tutup (abaikan pesanan aktif)
                                  </span>
                                </FieldLabel>
                              </Field>
                              <div className="flex flex-wrap justify-end gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive"
                                  onClick={() =>
                                    void handleCloseSession(session)
                                  }
                                  disabled={closingSessionId !== null}
                                >
                                  {isClosing ? 'Menutup...' : 'Ya, tutup sesi'}
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setConfirmSessionId(null)
                                    setForceClose(false)
                                  }}
                                  disabled={closingSessionId !== null}
                                >
                                  Batal
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setForceClose(false)
                                setConfirmSessionId(session.id)
                              }}
                              disabled={closingSessionId !== null}
                            >
                              Tutup Sesi
                            </Button>
                          )
                        ) : (
                          '—'
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
