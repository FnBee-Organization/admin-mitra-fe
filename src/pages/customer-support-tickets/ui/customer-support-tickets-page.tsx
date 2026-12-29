import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  InboxIcon,
  LockIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  SendIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import type { FormEvent } from 'react'

import {
  ApiError,
  closeAdminCustomerSupportTicket,
  getAdminCustomerSupportTicket,
  getAdminCustomerSupportTickets,
  replyAdminCustomerSupportTicket,
  updateAdminCustomerSupportTicket,
  useAdminProfile,
} from '@/shared/api'
import type {
  AdminCustomerSupportTicket,
  AdminCustomerSupportTicketCategory,
  AdminCustomerSupportTicketDetail,
  AdminCustomerSupportTicketPaginationMeta,
  AdminCustomerSupportTicketPriority,
  AdminCustomerSupportTicketStatus,
} from '@/shared/api'
import { cn } from '@/shared/lib/cn'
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
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/shared/ui/field'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select'
import { Separator } from '@/shared/ui/separator'
import { Skeleton } from '@/shared/ui/skeleton'
import { Textarea } from '@/shared/ui/textarea'

const STATUS_OPTIONS: {
  value: AdminCustomerSupportTicketStatus
  label: string
}[] = [
  { value: 'OPEN', label: 'Terbuka' },
  { value: 'IN_PROGRESS', label: 'Sedang Diproses' },
  { value: 'WAITING_CUSTOMER', label: 'Menunggu Pelanggan' },
  { value: 'RESOLVED', label: 'Selesai' },
  { value: 'CLOSED', label: 'Ditutup' },
]

const PRIORITY_OPTIONS: {
  value: AdminCustomerSupportTicketPriority
  label: string
}[] = [
  { value: 'LOW', label: 'Rendah' },
  { value: 'NORMAL', label: 'Normal' },
  { value: 'HIGH', label: 'Tinggi' },
  { value: 'URGENT', label: 'Mendesak' },
]

const CATEGORY_LABELS: Record<string, string> = {
  BUG: 'Bug',
  BILLING: 'Tagihan',
  ACCOUNT: 'Akun',
  FEATURE_REQUEST: 'Permintaan Fitur',
  OTHER: 'Lainnya',
}

function getCategoryLabel(category: AdminCustomerSupportTicketCategory) {
  return CATEGORY_LABELS[category] ?? category
}

const PER_PAGE_OPTIONS = [10, 20, 50] as const

type StatusFilter = 'ALL' | AdminCustomerSupportTicketStatus
type PriorityFilter = 'ALL' | AdminCustomerSupportTicketPriority
type TicketBadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline'

const STATUS_FILTER_ITEMS = [
  { value: 'ALL', label: 'Semua status' },
  ...STATUS_OPTIONS.map((option) => ({
    value: option.value,
    label: option.label,
  })),
]

const PRIORITY_FILTER_ITEMS = [
  { value: 'ALL', label: 'Semua prioritas' },
  ...PRIORITY_OPTIONS.map((option) => ({
    value: option.value,
    label: option.label,
  })),
]

const STATUS_SELECT_ITEMS = STATUS_OPTIONS.map((option) => ({
  value: option.value,
  label: option.label,
}))

const PRIORITY_SELECT_ITEMS = PRIORITY_OPTIONS.map((option) => ({
  value: option.value,
  label: option.label,
}))

const PER_PAGE_SELECT_ITEMS = PER_PAGE_OPTIONS.map((value) => ({
  value: String(value),
  label: `${value} tiket`,
}))

function formatDateTime(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError
    ? error.message
    : error instanceof Error
      ? error.message
      : fallback
}

function getStatusLabel(status: AdminCustomerSupportTicketStatus) {
  return (
    STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status
  )
}

function getPriorityLabel(priority: AdminCustomerSupportTicketPriority) {
  return (
    PRIORITY_OPTIONS.find((option) => option.value === priority)?.label ??
    priority
  )
}

function getStatusBadgeVariant(
  status: AdminCustomerSupportTicketStatus,
): TicketBadgeVariant {
  switch (status) {
    case 'OPEN':
      return 'default'
    case 'IN_PROGRESS':
      return 'secondary'
    case 'CLOSED':
      return 'outline'
    default:
      return 'secondary'
  }
}

function getPriorityBadgeVariant(
  priority: AdminCustomerSupportTicketPriority,
): TicketBadgeVariant {
  switch (priority) {
    case 'URGENT':
      return 'destructive'
    case 'HIGH':
      return 'default'
    case 'NORMAL':
      return 'secondary'
    default:
      return 'outline'
  }
}

function getAuthorTypeLabel(authorType: string) {
  switch (authorType.toUpperCase()) {
    case 'CUSTOMER':
      return 'Pelanggan'
    case 'ADMIN':
      return 'Admin'
    case 'STAFF':
    case 'PARTNER':
      return 'Staf'
    default:
      return authorType
  }
}

function isAdminAuthorType(authorType: string) {
  return ['ADMIN', 'STAFF', 'PARTNER'].includes(authorType.toUpperCase())
}

export function CustomerSupportTicketsPage() {
  const navigate = useNavigate()
  const { setProfile } = useAdminProfile()
  const [tickets, setTickets] = useState<AdminCustomerSupportTicket[]>([])
  const [meta, setMeta] =
    useState<AdminCustomerSupportTicketPaginationMeta | null>(null)
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('ALL')
  const [selectedTicketNumber, setSelectedTicketNumber] = useState<
    string | null
  >(null)
  const [ticketDetail, setTicketDetail] =
    useState<AdminCustomerSupportTicketDetail | null>(null)
  const [detailReloadCount, setDetailReloadCount] = useState(0)
  const [draftStatus, setDraftStatus] =
    useState<AdminCustomerSupportTicketStatus>('OPEN')
  const [draftPriority, setDraftPriority] =
    useState<AdminCustomerSupportTicketPriority>('NORMAL')
  const [replyBody, setReplyBody] = useState('')
  const [isInternalNote, setIsInternalNote] = useState(false)
  const [isLoadingTickets, setIsLoadingTickets] = useState(true)
  const [ticketsError, setTicketsError] = useState<string | null>(null)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [isReplying, setIsReplying] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [isClosing, setIsClosing] = useState(false)
  const [isConfirmingClose, setIsConfirmingClose] = useState(false)

  const handleUnauthorized = useCallback(
    (message: string) => {
      setProfile(null)
      toast.error(message)
      void navigate({ to: '/', replace: true })
    },
    [navigate, setProfile],
  )

  const loadTickets = useCallback(async () => {
    setIsLoadingTickets(true)
    setTicketsError(null)
    try {
      const response = await getAdminCustomerSupportTickets({
        page,
        perPage,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        priority: priorityFilter === 'ALL' ? undefined : priorityFilter,
      })

      if (
        response.meta.last_page >= 1 &&
        response.meta.current_page > response.meta.last_page
      ) {
        setPage(response.meta.last_page)
        return
      }

      setMeta(response.meta)
      setTickets(response.data)
      setSelectedTicketNumber((current) => {
        if (
          current &&
          response.data.some((ticket) => ticket.number === current)
        ) {
          return current
        }
        return response.data[0]?.number ?? null
      })
    } catch (error) {
      setTickets([])
      setMeta(null)
      setSelectedTicketNumber(null)
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        setTicketsError(
          getErrorMessage(error, 'Tidak dapat memuat daftar tiket pelanggan.'),
        )
      }
    } finally {
      setIsLoadingTickets(false)
    }
  }, [handleUnauthorized, page, perPage, priorityFilter, statusFilter])

  useEffect(() => {
    void loadTickets()
  }, [loadTickets])

  useEffect(() => {
    if (!selectedTicketNumber) {
      setTicketDetail(null)
      setDetailError(null)
      setIsLoadingDetail(false)
      return
    }

    let cancelled = false
    setIsLoadingDetail(true)
    setDetailError(null)
    setTicketDetail(null)
    setIsConfirmingClose(false)

    getAdminCustomerSupportTicket(selectedTicketNumber)
      .then((detail) => {
        if (cancelled) return
        setTicketDetail(detail)
        setDraftStatus(detail.status)
        setDraftPriority(detail.priority)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        if (error instanceof ApiError && error.status === 401) {
          handleUnauthorized(error.message)
        } else {
          setDetailError(
            getErrorMessage(
              error,
              'Tidak dapat memuat detail tiket pelanggan.',
            ),
          )
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingDetail(false)
      })

    return () => {
      cancelled = true
    }
  }, [detailReloadCount, handleUnauthorized, selectedTicketNumber])

  useEffect(() => {
    setReplyBody('')
    setIsInternalNote(false)
    setIsConfirmingClose(false)
  }, [selectedTicketNumber])

  function resetSelection() {
    setSelectedTicketNumber(null)
    setTicketDetail(null)
  }

  function handleStatusFilterChange(value: string | null) {
    if (!value) return
    setStatusFilter(value as StatusFilter)
    setPage(1)
    resetSelection()
  }

  function handlePriorityFilterChange(value: string | null) {
    if (!value) return
    setPriorityFilter(value as PriorityFilter)
    setPage(1)
    resetSelection()
  }

  function handlePerPageChange(value: string | null) {
    if (!value) return
    const nextPerPage = Number(value)
    if (
      !PER_PAGE_OPTIONS.includes(
        nextPerPage as (typeof PER_PAGE_OPTIONS)[number],
      )
    ) {
      return
    }
    setPerPage(nextPerPage)
    setPage(1)
  }

  function resetFilters() {
    setStatusFilter('ALL')
    setPriorityFilter('ALL')
    setPage(1)
    resetSelection()
  }

  function handleRefresh() {
    void loadTickets()
    if (selectedTicketNumber) {
      setDetailReloadCount((count) => count + 1)
    }
  }

  function handleDraftStatusChange(value: string | null) {
    if (value && STATUS_OPTIONS.some((option) => option.value === value)) {
      setDraftStatus(value as AdminCustomerSupportTicketStatus)
    }
  }

  function handleDraftPriorityChange(value: string | null) {
    if (value && PRIORITY_OPTIONS.some((option) => option.value === value)) {
      setDraftPriority(value as AdminCustomerSupportTicketPriority)
    }
  }

  async function handleUpdateTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ticketDetail) return
    if (
      draftStatus === ticketDetail.status &&
      draftPriority === ticketDetail.priority
    ) {
      return
    }

    setIsUpdating(true)
    try {
      await updateAdminCustomerSupportTicket(ticketDetail.number, {
        status: draftStatus,
        priority: draftPriority,
      })
      toast.success('Tiket pelanggan berhasil diperbarui.')
      await loadTickets()
      setDetailReloadCount((count) => count + 1)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        toast.error(
          getErrorMessage(error, 'Tidak dapat memperbarui tiket pelanggan.'),
        )
      }
    } finally {
      setIsUpdating(false)
    }
  }

  async function handleReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = replyBody.trim()
    if (!selectedTicketNumber || !body) {
      toast.error('Isi balasan atau catatan internal sebelum mengirim.')
      return
    }

    setIsReplying(true)
    try {
      await replyAdminCustomerSupportTicket(selectedTicketNumber, {
        body,
        is_internal: isInternalNote,
      })
      toast.success(
        isInternalNote
          ? 'Catatan internal berhasil disimpan.'
          : 'Balasan berhasil dikirim ke pelanggan.',
      )
      setReplyBody('')
      setIsInternalNote(false)
      await loadTickets()
      setDetailReloadCount((count) => count + 1)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        toast.error(
          getErrorMessage(error, 'Tidak dapat mengirim balasan tiket.'),
        )
      }
    } finally {
      setIsReplying(false)
    }
  }

  async function handleCloseTicket() {
    if (!selectedTicketNumber) return
    setIsClosing(true)
    try {
      await closeAdminCustomerSupportTicket(selectedTicketNumber)
      toast.success('Tiket pelanggan berhasil ditutup.')
      setIsConfirmingClose(false)
      await loadTickets()
      setDetailReloadCount((count) => count + 1)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        toast.error(getErrorMessage(error, 'Tidak dapat menutup tiket.'))
      }
    } finally {
      setIsClosing(false)
    }
  }

  const hasActiveFilters = statusFilter !== 'ALL' || priorityFilter !== 'ALL'
  const isBusy = isReplying || isUpdating || isClosing
  const isClosed = ticketDetail?.status === 'CLOSED'
  const isUpdateDirty = Boolean(
    ticketDetail &&
    (draftStatus !== ticketDetail.status ||
      draftPriority !== ticketDetail.priority),
  )

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Tiket Pelanggan
          </h2>
          <p className="text-sm text-muted-foreground">
            Baca tiket bantuan dari pelanggan, balas percakapan, dan kelola
            status serta prioritasnya.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={handleRefresh}
          disabled={isLoadingTickets || isBusy}
        >
          <RefreshCwIcon data-icon="inline-start" />
          Muat Ulang
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filter Tiket</CardTitle>
          <CardDescription>
            Filter status dan prioritas diproses langsung oleh server.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup className="gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <Field className="sm:w-48">
              <FieldLabel htmlFor="customer-ticket-status-filter">
                Status
              </FieldLabel>
              <Select
                value={statusFilter}
                onValueChange={handleStatusFilterChange}
                items={STATUS_FILTER_ITEMS}
              >
                <SelectTrigger
                  id="customer-ticket-status-filter"
                  className="w-full"
                >
                  <SelectValue placeholder="Semua status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {STATUS_FILTER_ITEMS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field className="sm:w-48">
              <FieldLabel htmlFor="customer-ticket-priority-filter">
                Prioritas
              </FieldLabel>
              <Select
                value={priorityFilter}
                onValueChange={handlePriorityFilterChange}
                items={PRIORITY_FILTER_ITEMS}
              >
                <SelectTrigger
                  id="customer-ticket-priority-filter"
                  className="w-full"
                >
                  <SelectValue placeholder="Semua prioritas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {PRIORITY_FILTER_ITEMS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field className="sm:w-32">
              <FieldLabel htmlFor="customer-ticket-per-page">
                Per halaman
              </FieldLabel>
              <Select
                value={String(perPage)}
                onValueChange={handlePerPageChange}
                items={PER_PAGE_SELECT_ITEMS}
              >
                <SelectTrigger id="customer-ticket-per-page" className="w-full">
                  <SelectValue placeholder={String(perPage)} />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {PER_PAGE_SELECT_ITEMS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Button
              type="button"
              variant="outline"
              onClick={resetFilters}
              disabled={(!hasActiveFilters && page === 1) || isBusy}
            >
              <RotateCcwIcon data-icon="inline-start" />
              Reset Filter
            </Button>
          </FieldGroup>
        </CardContent>
      </Card>

      <div className="grid min-h-[36rem] gap-4 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Daftar Tiket</CardTitle>
            <CardDescription>
              {isLoadingTickets || ticketsError
                ? 'Daftar tiket pelanggan dari server.'
                : meta
                  ? `${meta.total} tiket${hasActiveFilters ? ' sesuai filter' : ''}`
                  : 'Daftar tiket pelanggan.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {isLoadingTickets ? (
              <div
                className="flex flex-col gap-3"
                aria-label="Memuat daftar tiket pelanggan"
              >
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : ticketsError ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <p className="text-sm text-destructive">{ticketsError}</p>
                <Button type="button" onClick={() => void loadTickets()}>
                  Coba Lagi
                </Button>
              </div>
            ) : tickets.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-10 text-center">
                <InboxIcon className="size-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  {hasActiveFilters
                    ? 'Tidak ada tiket pelanggan yang cocok dengan filter.'
                    : 'Belum ada tiket bantuan dari pelanggan.'}
                </p>
                {hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={resetFilters}
                  >
                    Reset Filter
                  </Button>
                ) : null}
              </div>
            ) : (
              <ul className="flex flex-col gap-2">
                {tickets.map((ticket) => {
                  const isSelected = selectedTicketNumber === ticket.number
                  return (
                    <li key={ticket.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTicketNumber(ticket.number)
                        }}
                        aria-current={isSelected ? 'true' : undefined}
                        className={cn(
                          'flex w-full flex-col gap-2 rounded-lg border p-3 text-left transition-colors hover:bg-muted/50',
                          isSelected && 'border-primary bg-muted/40',
                        )}
                      >
                        <span className="flex min-w-0 items-start justify-between gap-3">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium">
                              {ticket.subject}
                            </span>
                            <span className="mt-1 block text-xs text-muted-foreground">
                              {ticket.number} · {ticket.requester.name}
                            </span>
                          </span>
                          <Badge variant={getStatusBadgeVariant(ticket.status)}>
                            {getStatusLabel(ticket.status)}
                          </Badge>
                        </span>
                        <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <Badge
                            variant={getPriorityBadgeVariant(ticket.priority)}
                          >
                            {getPriorityLabel(ticket.priority)}
                          </Badge>
                          <span>{getCategoryLabel(ticket.category)}</span>
                          <span>·</span>
                          <span>
                            Aktivitas{' '}
                            {formatDateTime(
                              ticket.last_activity_at ?? ticket.created_at,
                            )}
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}

            {meta && !isLoadingTickets && !ticketsError ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                <p className="text-xs text-muted-foreground">
                  {meta.total === 0
                    ? 'Tidak ada tiket.'
                    : `Menampilkan ${meta.from ?? 0}–${meta.to ?? 0} dari ${meta.total} tiket.`}
                </p>
                {meta.last_page > 1 ? (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={meta.current_page <= 1}
                      onClick={() => setPage(meta.current_page - 1)}
                    >
                      Sebelumnya
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      Halaman {meta.current_page} dari {meta.last_page}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={meta.current_page >= meta.last_page}
                      onClick={() => setPage(meta.current_page + 1)}
                    >
                      Berikutnya
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="flex min-h-[36rem] min-w-0 flex-col">
          <CardHeader className="border-b">
            {ticketDetail ? (
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <CardTitle className="break-words">
                    {ticketDetail.subject}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {ticketDetail.number} ·{' '}
                    {getCategoryLabel(ticketDetail.category)}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant={getStatusBadgeVariant(ticketDetail.status)}>
                    {getStatusLabel(ticketDetail.status)}
                  </Badge>
                  <Badge
                    variant={getPriorityBadgeVariant(ticketDetail.priority)}
                  >
                    {getPriorityLabel(ticketDetail.priority)}
                  </Badge>
                </div>
              </div>
            ) : (
              <>
                <CardTitle>Detail Tiket</CardTitle>
                <CardDescription>
                  {selectedTicketNumber
                    ? `Memuat percakapan ${selectedTicketNumber}...`
                    : 'Pilih tiket dari daftar untuk melihat detail dan percakapan.'}
                </CardDescription>
              </>
            )}
          </CardHeader>

          {selectedTicketNumber ? (
            <CardContent className="flex min-h-0 flex-1 flex-col gap-4 pt-4">
              {isLoadingDetail ? (
                <div
                  className="flex flex-col gap-3"
                  aria-label="Memuat detail tiket pelanggan"
                >
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-16 w-3/4" />
                  <Skeleton className="h-16 w-2/3 self-end" />
                </div>
              ) : detailError ? (
                <div className="flex flex-col items-center gap-3 py-8 text-center">
                  <p className="text-sm text-destructive">{detailError}</p>
                  <Button
                    type="button"
                    onClick={() => setDetailReloadCount((count) => count + 1)}
                  >
                    Coba Lagi
                  </Button>
                </div>
              ) : ticketDetail ? (
                <>
                  <dl className="grid gap-4 text-sm sm:grid-cols-2">
                    <div className="min-w-0">
                      <dt className="text-muted-foreground">Pemohon</dt>
                      <dd className="mt-1 font-medium">
                        {ticketDetail.requester.name}
                      </dd>
                      <dd className="break-all text-xs text-muted-foreground">
                        {ticketDetail.requester.email ?? '—'}
                      </dd>
                      <dd className="text-xs text-muted-foreground">
                        {ticketDetail.requester.phone ?? '—'}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-muted-foreground">Petugas</dt>
                      <dd className="mt-1">
                        {ticketDetail.assignee?.name ?? 'Belum ditugaskan'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Dibuat</dt>
                      <dd className="mt-1">
                        {formatDateTime(ticketDetail.created_at)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        Aktivitas terakhir
                      </dt>
                      <dd className="mt-1">
                        {formatDateTime(
                          ticketDetail.last_activity_at ??
                            ticketDetail.created_at,
                        )}
                      </dd>
                    </div>
                    {ticketDetail.resolved_at ? (
                      <div>
                        <dt className="text-muted-foreground">Diselesaikan</dt>
                        <dd className="mt-1">
                          {formatDateTime(ticketDetail.resolved_at)}
                        </dd>
                      </div>
                    ) : null}
                    {ticketDetail.closed_at ? (
                      <div>
                        <dt className="text-muted-foreground">Ditutup</dt>
                        <dd className="mt-1">
                          {formatDateTime(ticketDetail.closed_at)}
                        </dd>
                      </div>
                    ) : null}
                  </dl>

                  <Separator />

                  <form
                    className="flex flex-col gap-3"
                    onSubmit={(event) => void handleUpdateTicket(event)}
                  >
                    <FieldGroup className="gap-3 sm:flex-row sm:items-end">
                      <Field className="sm:flex-1">
                        <FieldLabel htmlFor="customer-ticket-detail-status">
                          Status
                        </FieldLabel>
                        <Select
                          value={draftStatus}
                          onValueChange={handleDraftStatusChange}
                          items={STATUS_SELECT_ITEMS}
                        >
                          <SelectTrigger
                            id="customer-ticket-detail-status"
                            className="w-full"
                          >
                            <SelectValue placeholder="Pilih status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {STATUS_SELECT_ITEMS.map((option) => (
                                <SelectItem
                                  key={option.value}
                                  value={option.value}
                                >
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field className="sm:flex-1">
                        <FieldLabel htmlFor="customer-ticket-detail-priority">
                          Prioritas
                        </FieldLabel>
                        <Select
                          value={draftPriority}
                          onValueChange={handleDraftPriorityChange}
                          items={PRIORITY_SELECT_ITEMS}
                        >
                          <SelectTrigger
                            id="customer-ticket-detail-priority"
                            className="w-full"
                          >
                            <SelectValue placeholder="Pilih prioritas" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {PRIORITY_SELECT_ITEMS.map((option) => (
                                <SelectItem
                                  key={option.value}
                                  value={option.value}
                                >
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Button type="submit" disabled={!isUpdateDirty || isBusy}>
                        {isUpdating ? 'Menyimpan...' : 'Simpan Perubahan'}
                      </Button>
                    </FieldGroup>
                  </form>

                  <Separator />

                  <div className="flex min-h-56 flex-1 flex-col gap-3 overflow-y-auto rounded-lg border p-3">
                    {ticketDetail.messages.length === 0 ? (
                      <p className="m-auto text-sm text-muted-foreground">
                        Belum ada pesan pada tiket ini.
                      </p>
                    ) : (
                      ticketDetail.messages.map((message) => {
                        const isAdminMessage = isAdminAuthorType(
                          message.author_type,
                        )
                        return (
                          <div
                            key={message.id}
                            className={cn(
                              'flex flex-col gap-1',
                              isAdminMessage ? 'items-end' : 'items-start',
                            )}
                          >
                            <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                              <span>
                                {message.author_name} ·{' '}
                                {getAuthorTypeLabel(message.author_type)} ·{' '}
                                {formatDateTime(message.created_at)}
                              </span>
                              {message.is_internal ? (
                                <Badge variant="outline">Internal</Badge>
                              ) : null}
                            </span>
                            <p
                              className={cn(
                                'max-w-[90%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm',
                                message.is_internal
                                  ? 'border border-dashed bg-muted/60 text-foreground'
                                  : isAdminMessage
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted',
                              )}
                            >
                              {message.body}
                            </p>
                          </div>
                        )
                      })
                    )}
                  </div>

                  {isClosed ? (
                    <p className="text-center text-sm text-muted-foreground">
                      Tiket ini sudah ditutup. Ubah status untuk membuka kembali
                      percakapan.
                    </p>
                  ) : (
                    <>
                      <form
                        className="flex flex-col gap-3"
                        onSubmit={(event) => void handleReply(event)}
                      >
                        <FieldGroup className="gap-3">
                          <Field>
                            <FieldLabel htmlFor="customer-ticket-reply">
                              Balasan
                            </FieldLabel>
                            <Textarea
                              id="customer-ticket-reply"
                              value={replyBody}
                              onChange={(event) =>
                                setReplyBody(event.target.value)
                              }
                              placeholder={
                                isInternalNote
                                  ? 'Tulis catatan internal...'
                                  : 'Tulis balasan untuk pelanggan...'
                              }
                              required
                              rows={3}
                            />
                            <FieldDescription>
                              {isInternalNote
                                ? 'Catatan internal tidak ditampilkan ke pelanggan.'
                                : 'Balasan akan dikirim ke pelanggan.'}
                            </FieldDescription>
                          </Field>
                          <Field orientation="horizontal">
                            <Checkbox
                              id="customer-ticket-internal-note"
                              checked={isInternalNote}
                              onCheckedChange={(checked) =>
                                setIsInternalNote(checked === true)
                              }
                              disabled={isReplying}
                            />
                            <FieldContent>
                              <FieldLabel
                                htmlFor="customer-ticket-internal-note"
                                className="font-normal"
                              >
                                Simpan sebagai catatan internal
                              </FieldLabel>
                              <FieldDescription>
                                Hanya terlihat oleh admin.
                              </FieldDescription>
                            </FieldContent>
                          </Field>
                        </FieldGroup>
                        <div className="flex justify-end">
                          <Button
                            type="submit"
                            disabled={isBusy || !replyBody.trim()}
                          >
                            <SendIcon data-icon="inline-start" />
                            {isReplying
                              ? 'Mengirim...'
                              : isInternalNote
                                ? 'Simpan Catatan'
                                : 'Kirim Balasan'}
                          </Button>
                        </div>
                      </form>

                      <Separator />

                      {isConfirmingClose ? (
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <span className="mr-auto text-sm text-muted-foreground">
                            Tutup tiket ini? Pelanggan tidak dapat membalas
                            setelah tiket ditutup.
                          </span>
                          <Button
                            type="button"
                            variant="destructive"
                            onClick={() => void handleCloseTicket()}
                            disabled={isBusy}
                          >
                            {isClosing ? 'Menutup...' : 'Ya, tutup tiket'}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsConfirmingClose(false)}
                            disabled={isClosing}
                          >
                            Batal
                          </Button>
                        </div>
                      ) : (
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsConfirmingClose(true)}
                            disabled={isBusy}
                          >
                            <LockIcon data-icon="inline-start" />
                            Tutup Tiket
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </>
              ) : null}
            </CardContent>
          ) : null}
        </Card>
      </div>
    </div>
  )
}
