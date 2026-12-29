import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  LifeBuoyIcon,
  PlusIcon,
  RefreshCwIcon,
  SendIcon,
  XIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import type { FormEvent } from 'react'

import {
  ApiError,
  closeAdminSupportTicket,
  createAdminSupportTicket,
  getAdminSupportTicket,
  getAdminSupportTickets,
  replyAdminSupportTicket,
  useAdminProfile,
} from '@/shared/api'
import type {
  AdminSupportTicket,
  AdminSupportTicketDetail,
  AdminSupportTicketMessage,
  CreateAdminSupportTicketPayload,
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
import { Field, FieldGroup, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'
import { Textarea } from '@/shared/ui/textarea'

function getTicketNumber(ticket: AdminSupportTicket) {
  return ticket.support_number
}

function getStatusCode(ticket: AdminSupportTicket) {
  const { status } = ticket
  const value =
    typeof status === 'string' ? status : (status?.slug ?? status?.name ?? '')
  return value.trim().toLowerCase().replaceAll(' ', '_')
}

function getStatusLabel(ticket: AdminSupportTicket) {
  const { status } = ticket
  return typeof status === 'string'
    ? status
    : (status?.name ?? status?.slug ?? 'Status tidak tersedia')
}

function isTicketClosed(ticket: AdminSupportTicket) {
  const status = getStatusCode(ticket)
  return ['closed', 'resolved', 'completed'].includes(status)
}

function getMessageText(message: AdminSupportTicketMessage) {
  return message.body ?? message.message ?? ''
}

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

export function SupportTicketsPage() {
  const navigate = useNavigate()
  const { setProfile } = useAdminProfile()
  const [tickets, setTickets] = useState<AdminSupportTicket[]>([])
  const [selectedTicketNumber, setSelectedTicketNumber] = useState<
    string | null
  >(null)
  const [ticketDetail, setTicketDetail] =
    useState<AdminSupportTicketDetail | null>(null)
  const [isLoadingTickets, setIsLoadingTickets] = useState(true)
  const [ticketsError, setTicketsError] = useState<string | null>(null)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [detailReloadCount, setDetailReloadCount] = useState(0)
  const [isCreateFormOpen, setIsCreateFormOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [isReplying, setIsReplying] = useState(false)
  const [isClosing, setIsClosing] = useState(false)
  const [isConfirmingClose, setIsConfirmingClose] = useState(false)
  const [replyBody, setReplyBody] = useState('')
  const [createPayload, setCreatePayload] =
    useState<CreateAdminSupportTicketPayload>({
      subject: '',
      category: 'BUG',
      priority: 'NORMAL',
      body: '',
    })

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
      const ticketList = await getAdminSupportTickets()
      ticketList.forEach(getTicketNumber)
      setTickets(ticketList)
    } catch (error) {
      setTickets([])
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        setTicketsError(
          getErrorMessage(error, 'Tidak dapat memuat daftar tiket bantuan.'),
        )
      }
    } finally {
      setIsLoadingTickets(false)
    }
  }, [handleUnauthorized])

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

    getAdminSupportTicket(selectedTicketNumber)
      .then((detail) => {
        if (!cancelled) setTicketDetail(detail)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        if (error instanceof ApiError && error.status === 401) {
          handleUnauthorized(error.message)
        } else {
          setDetailError(
            getErrorMessage(error, 'Tidak dapat memuat detail tiket bantuan.'),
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

  async function handleCreateTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const payload = {
      subject: createPayload.subject.trim(),
      category: createPayload.category.trim(),
      priority: createPayload.priority.trim(),
      body: createPayload.body.trim(),
    }
    if (
      !payload.subject ||
      !payload.category ||
      !payload.priority ||
      !payload.body
    ) {
      toast.error('Lengkapi semua kolom tiket bantuan.')
      return
    }

    setIsCreating(true)
    try {
      await createAdminSupportTicket(payload)
      toast.success('Tiket bantuan berhasil dibuat.')
      setCreatePayload({
        subject: '',
        category: 'BUG',
        priority: 'NORMAL',
        body: '',
      })
      setIsCreateFormOpen(false)
      await loadTickets()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        toast.error(
          getErrorMessage(error, 'Tidak dapat membuat tiket bantuan.'),
        )
      }
    } finally {
      setIsCreating(false)
    }
  }

  async function handleReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = replyBody.trim()
    if (!selectedTicketNumber || !body) {
      toast.error('Isi balasan sebelum mengirim.')
      return
    }

    setIsReplying(true)
    try {
      await replyAdminSupportTicket(selectedTicketNumber, body)
      setReplyBody('')
      toast.success('Balasan berhasil dikirim.')
      setDetailReloadCount((count) => count + 1)
      await loadTickets()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        toast.error(getErrorMessage(error, 'Tidak dapat mengirim balasan.'))
      }
    } finally {
      setIsReplying(false)
    }
  }

  async function handleCloseTicket() {
    if (!selectedTicketNumber) return
    setIsClosing(true)
    try {
      await closeAdminSupportTicket(selectedTicketNumber)
      toast.success('Tiket bantuan berhasil ditutup.')
      setIsConfirmingClose(false)
      setDetailReloadCount((count) => count + 1)
      await loadTickets()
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

  function updateCreateField(
    field: keyof CreateAdminSupportTicketPayload,
    value: string,
  ) {
    setCreatePayload((current) => ({ ...current, [field]: value }))
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Tiket Bantuan
          </h2>
          <p className="text-sm text-muted-foreground">
            Buat tiket untuk FnBee, lihat percakapan, dan balas dari halaman
            ini.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void loadTickets()}
            disabled={isLoadingTickets || isCreating || isReplying || isClosing}
          >
            <RefreshCwIcon data-icon="inline-start" />
            Muat Ulang
          </Button>
          <Button
            type="button"
            onClick={() => setIsCreateFormOpen((open) => !open)}
            disabled={isCreating}
          >
            {isCreateFormOpen ? (
              <XIcon data-icon="inline-start" />
            ) : (
              <PlusIcon data-icon="inline-start" />
            )}
            {isCreateFormOpen ? 'Batal' : 'Buat Tiket'}
          </Button>
        </div>
      </div>

      {isCreateFormOpen ? (
        <Card>
          <CardHeader>
            <CardTitle>Tiket Baru</CardTitle>
            <CardDescription>
              Kategori dan prioritas memakai kode yang diterima API. Contoh di
              koleksi: BUG dan NORMAL.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="flex flex-col gap-4"
              onSubmit={(event) => void handleCreateTicket(event)}
            >
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="support-ticket-subject">
                    Subjek
                  </FieldLabel>
                  <Input
                    id="support-ticket-subject"
                    value={createPayload.subject}
                    onChange={(event) =>
                      updateCreateField('subject', event.target.value)
                    }
                    required
                    maxLength={160}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="support-ticket-category">
                    Kategori
                  </FieldLabel>
                  <Input
                    id="support-ticket-category"
                    value={createPayload.category}
                    onChange={(event) =>
                      updateCreateField('category', event.target.value)
                    }
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="support-ticket-priority">
                    Prioritas
                  </FieldLabel>
                  <Input
                    id="support-ticket-priority"
                    value={createPayload.priority}
                    onChange={(event) =>
                      updateCreateField('priority', event.target.value)
                    }
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="support-ticket-body">
                    Pesan awal
                  </FieldLabel>
                  <Textarea
                    id="support-ticket-body"
                    value={createPayload.body}
                    onChange={(event) =>
                      updateCreateField('body', event.target.value)
                    }
                    required
                    rows={4}
                  />
                </Field>
              </FieldGroup>
              <div className="flex justify-end">
                <Button type="submit" disabled={isCreating}>
                  {isCreating ? 'Membuat tiket...' : 'Kirim Tiket'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid min-h-[32rem] gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Daftar Tiket</CardTitle>
            <CardDescription>
              {isLoadingTickets || ticketsError
                ? 'Status tiket yang tercatat di FnBee.'
                : `${tickets.length} tiket`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingTickets ? (
              <div className="flex flex-col gap-3" aria-label="Memuat tiket">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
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
                <LifeBuoyIcon className="size-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Belum ada tiket bantuan.
                </p>
              </div>
            ) : (
              <ul className="flex flex-col gap-2">
                {tickets.map((ticket) => {
                  const ticketNumber = getTicketNumber(ticket)
                  const isSelected = selectedTicketNumber === ticketNumber
                  return (
                    <li key={ticketNumber}>
                      <button
                        type="button"
                        onClick={() => {
                          setTicketDetail(null)
                          setDetailError(null)
                          setSelectedTicketNumber(ticketNumber)
                        }}
                        aria-current={isSelected ? 'true' : undefined}
                        className={`flex w-full flex-col gap-2 rounded-lg border p-3 text-left transition-colors hover:bg-muted/50 ${
                          isSelected ? 'border-primary bg-muted/40' : ''
                        }`}
                      >
                        <span className="flex min-w-0 items-center justify-between gap-3">
                          <span className="truncate font-medium">
                            {ticket.subject}
                          </span>
                          <Badge
                            variant={
                              isTicketClosed(ticket) ? 'secondary' : 'default'
                            }
                          >
                            {getStatusLabel(ticket)}
                          </Badge>
                        </span>
                        <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span>{ticketNumber}</span>
                          {ticket.category ? (
                            <span>{ticket.category}</span>
                          ) : null}
                          {ticket.priority ? (
                            <span>{ticket.priority}</span>
                          ) : null}
                          <span>
                            {formatDateTime(
                              ticket.updated_at ?? ticket.created_at,
                            )}
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="flex min-h-[32rem] min-w-0 flex-col">
          <CardHeader className="border-b">
            {ticketDetail ? (
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <CardTitle className="truncate">
                    {ticketDetail.ticket.subject}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {selectedTicketNumber}
                    {ticketDetail.ticket.category
                      ? ` · ${ticketDetail.ticket.category}`
                      : ''}
                    {ticketDetail.ticket.priority
                      ? ` · ${ticketDetail.ticket.priority}`
                      : ''}
                  </CardDescription>
                </div>
                <Badge
                  variant={
                    isTicketClosed(ticketDetail.ticket)
                      ? 'secondary'
                      : 'default'
                  }
                >
                  {getStatusLabel(ticketDetail.ticket)}
                </Badge>
              </div>
            ) : (
              <>
                <CardTitle>Detail Tiket</CardTitle>
                <CardDescription>
                  Pilih tiket untuk melihat percakapannya.
                </CardDescription>
              </>
            )}
          </CardHeader>
          {selectedTicketNumber ? (
            <CardContent className="flex min-h-0 flex-1 flex-col gap-4 pt-4">
              {isLoadingDetail ? (
                <div
                  className="flex flex-col gap-3"
                  aria-label="Memuat percakapan"
                >
                  <Skeleton className="h-16 w-3/4" />
                  <Skeleton className="h-16 w-2/3 self-end" />
                  <Skeleton className="h-16 w-3/4" />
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
                  <div className="flex min-h-48 flex-1 flex-col gap-3 overflow-y-auto rounded-lg border p-3">
                    {ticketDetail.messages.length === 0 ? (
                      <p className="m-auto text-sm text-muted-foreground">
                        Belum ada pesan di tiket ini.
                      </p>
                    ) : (
                      ticketDetail.messages.map((message, index) => {
                        const messageText = getMessageText(message)
                        const senderType = message.sender_type?.toLowerCase()
                        const isPartnerMessage = [
                          'partner',
                          'partner_staff',
                          'partner_admin',
                          'staff',
                          'client',
                          'merchant',
                        ].includes(senderType ?? '')
                        return (
                          <div
                            key={
                              message.id ??
                              `${message.created_at ?? 'message'}-${index}`
                            }
                            className={`flex flex-col gap-1 ${
                              isPartnerMessage ? 'items-end' : 'items-start'
                            }`}
                          >
                            <span className="text-xs text-muted-foreground">
                              {message.sender_name ??
                                message.sender_type ??
                                'FnBee'}
                              {' · '}
                              {formatDateTime(message.created_at)}
                            </span>
                            <p
                              className={`max-w-[90%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm ${
                                isPartnerMessage
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-muted'
                              }`}
                            >
                              {messageText}
                            </p>
                          </div>
                        )
                      })
                    )}
                  </div>

                  {!isTicketClosed(ticketDetail.ticket) ? (
                    <>
                      <form
                        className="flex flex-col gap-2"
                        onSubmit={(event) => void handleReply(event)}
                      >
                        <Field>
                          <FieldLabel htmlFor="support-ticket-reply">
                            Balasan
                          </FieldLabel>
                          <Textarea
                            id="support-ticket-reply"
                            value={replyBody}
                            onChange={(event) =>
                              setReplyBody(event.target.value)
                            }
                            placeholder="Tulis balasan untuk FnBee..."
                            required
                            rows={3}
                          />
                        </Field>
                        <div className="flex justify-end">
                          <Button
                            type="submit"
                            disabled={
                              isReplying || isClosing || !replyBody.trim()
                            }
                          >
                            <SendIcon data-icon="inline-start" />
                            {isReplying ? 'Mengirim...' : 'Kirim Balasan'}
                          </Button>
                        </div>
                      </form>
                      {isConfirmingClose ? (
                        <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-3">
                          <span className="mr-auto text-sm text-muted-foreground">
                            Tutup tiket ini?
                          </span>
                          <Button
                            type="button"
                            variant="destructive"
                            onClick={() => void handleCloseTicket()}
                            disabled={isClosing || isReplying}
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
                        <div className="flex justify-end border-t pt-3">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsConfirmingClose(true)}
                            disabled={isClosing || isReplying}
                          >
                            Tutup Tiket
                          </Button>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="border-t pt-3 text-center text-sm text-muted-foreground">
                      Tiket ini sudah ditutup.
                    </p>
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
