import { useMemo, useState } from 'react'
import { PlusIcon, XIcon } from 'lucide-react'
import { toast } from 'sonner'

import { ApiError, updateAdminSettings } from '@/shared/api'
import type { AdminSettings, DayKey, OpeningHours } from '@/shared/api'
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
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Textarea } from '@/shared/ui/textarea'

const DAY_LIST: { key: DayKey; label: string }[] = [
  { key: 'mon', label: 'Senin' },
  { key: 'tue', label: 'Selasa' },
  { key: 'wed', label: 'Rabu' },
  { key: 'thu', label: 'Kamis' },
  { key: 'fri', label: 'Jumat' },
  { key: 'sat', label: 'Sabtu' },
  { key: 'sun', label: 'Minggu' },
]

const DEFAULT_PAYMENT_METHODS = [
  'CASH',
  'QRIS',
  'DEBIT',
  'CREDIT',
  'TRANSFER',
  'EWALLET',
]

const DEFAULT_PLATFORM_CHANNELS = ['GOFOOD', 'GRABFOOD', 'SHOPEEFOOD']

const DEFAULT_HOURS_SLOT = { open: '10:00', close: '22:00' }

function normalizeOpeningHours(hours: OpeningHours): OpeningHours {
  return {
    mon: hours.mon,
    tue: hours.tue,
    wed: hours.wed,
    thu: hours.thu,
    fri: hours.fri,
    sat: hours.sat,
    sun: hours.sun,
  }
}

type OperationalSettingsTabProps = {
  settings: AdminSettings
  onSettingsChange: (next: AdminSettings) => void
  onUnauthorized: (message: string) => void
}

export function OperationalSettingsTab({
  settings,
  onSettingsChange,
  onUnauthorized,
}: OperationalSettingsTabProps) {
  const [taxPercent, setTaxPercent] = useState(String(settings.tax_percent))
  const [taxIncluded, setTaxIncluded] = useState(settings.tax_included)
  const [serviceChargePercent, setServiceChargePercent] = useState(
    String(settings.service_charge_percent),
  )
  const [paymentMethods, setPaymentMethods] = useState<string[]>(
    settings.payment_methods,
  )
  const [platformChannels, setPlatformChannels] = useState<string[]>(
    settings.platform_channels ?? [],
  )
  const [customPayment, setCustomPayment] = useState('')
  const [customChannel, setCustomChannel] = useState('')
  const [receiptHeader, setReceiptHeader] = useState(
    settings.receipt_header ?? '',
  )
  const [receiptFooter, setReceiptFooter] = useState(
    settings.receipt_footer ?? '',
  )
  const [openingHours, setOpeningHours] = useState<OpeningHours>(() =>
    normalizeOpeningHours(settings.opening_hours),
  )
  const [isSaving, setIsSaving] = useState(false)

  const paymentOptions = useMemo(
    () => Array.from(new Set([...DEFAULT_PAYMENT_METHODS, ...paymentMethods])),
    [paymentMethods],
  )

  const channelOptions = useMemo(
    () =>
      Array.from(new Set([...DEFAULT_PLATFORM_CHANNELS, ...platformChannels])),
    [platformChannels],
  )

  function toggleListItem(list: string[], value: string): string[] {
    return list.includes(value)
      ? list.filter((item) => item !== value)
      : [...list, value]
  }

  function handleAddPayment() {
    const code = customPayment.trim().toUpperCase().replace(/\s+/g, '_')
    if (!code) return
    if (!paymentMethods.includes(code)) {
      setPaymentMethods((prev) => [...prev, code])
    }
    setCustomPayment('')
  }

  function handleAddChannel() {
    const code = customChannel.trim().toUpperCase().replace(/\s+/g, '_')
    if (!code) return
    if (!platformChannels.includes(code)) {
      setPlatformChannels((prev) => [...prev, code])
    }
    setCustomChannel('')
  }

  function handleToggleDay(day: DayKey, isOpen: boolean) {
    setOpeningHours((prev) => ({
      ...prev,
      [day]: isOpen ? (prev[day] ?? { ...DEFAULT_HOURS_SLOT }) : null,
    }))
  }

  function handleChangeHour(
    day: DayKey,
    field: 'open' | 'close',
    value: string,
  ) {
    setOpeningHours((prev) => {
      const current = prev[day] ?? { ...DEFAULT_HOURS_SLOT }
      return {
        ...prev,
        [day]: { ...current, [field]: value },
      }
    })
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const parsedTax = Number(taxPercent)
    const parsedService = Number(serviceChargePercent)

    if (!Number.isFinite(parsedTax) || parsedTax < 0 || parsedTax > 100) {
      toast.error('Persentase pajak harus antara 0 hingga 100.')
      return
    }
    if (
      !Number.isFinite(parsedService) ||
      parsedService < 0 ||
      parsedService > 100
    ) {
      toast.error('Biaya layanan harus antara 0 hingga 100.')
      return
    }

    setIsSaving(true)
    try {
      const updated = await updateAdminSettings({
        tax_percent: parsedTax,
        tax_included: taxIncluded,
        service_charge_percent: parsedService,
        payment_methods: paymentMethods,
        platform_channels: platformChannels,
        receipt_header: receiptHeader.trim(),
        receipt_footer: receiptFooter.trim(),
        opening_hours: openingHours,
      })
      onSettingsChange({ ...settings, ...updated })
      toast.success('Pengaturan operasional berhasil disimpan.')
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 401) {
          onUnauthorized(error.message)
          return
        }
        toast.error(error.message)
        return
      }
      toast.error('Tidak dapat terhubung ke server. Periksa koneksi Anda.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Pajak & Biaya Layanan</CardTitle>
            <CardDescription>
              Atur perhitungan pajak dan service charge pada transaksi.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="tax_percent">Pajak (%)</FieldLabel>
                  <Input
                    id="tax_percent"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={taxPercent}
                    onChange={(event) => setTaxPercent(event.target.value)}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="service_charge_percent">
                    Biaya Layanan (%)
                  </FieldLabel>
                  <Input
                    id="service_charge_percent"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={serviceChargePercent}
                    onChange={(event) =>
                      setServiceChargePercent(event.target.value)
                    }
                  />
                </Field>
              </div>

              <Field orientation="horizontal" className="items-start">
                <Checkbox
                  id="tax_included"
                  checked={taxIncluded}
                  onCheckedChange={(checked) =>
                    setTaxIncluded(checked === true)
                  }
                />
                <div className="grid gap-1">
                  <FieldLabel htmlFor="tax_included">
                    Harga sudah termasuk pajak
                  </FieldLabel>
                  <FieldDescription>
                    Aktifkan jika harga menu yang ditampilkan sudah memasukkan
                    nilai pajak.
                  </FieldDescription>
                </div>
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tampilan Struk</CardTitle>
            <CardDescription>
              Teks bagian atas dan bawah yang dicetak pada struk pembayaran.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="receipt_header">Header Struk</FieldLabel>
                <Input
                  id="receipt_header"
                  placeholder="Resto Demo - Bandung"
                  value={receiptHeader}
                  onChange={(event) => setReceiptHeader(event.target.value)}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="receipt_footer">Footer Struk</FieldLabel>
                <Textarea
                  id="receipt_footer"
                  placeholder="Terima kasih!"
                  value={receiptFooter}
                  onChange={(event) => setReceiptFooter(event.target.value)}
                />
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Metode Pembayaran</CardTitle>
            <CardDescription>
              Pilih metode pembayaran yang diterima di kasir.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {paymentOptions.map((method) => {
                const checked = paymentMethods.includes(method)
                const id = `payment-${method}`
                return (
                  <label
                    key={method}
                    htmlFor={id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/50"
                  >
                    <Checkbox
                      id={id}
                      checked={checked}
                      onCheckedChange={() =>
                        setPaymentMethods((prev) =>
                          toggleListItem(prev, method),
                        )
                      }
                    />
                    <span className="font-medium">{method}</span>
                  </label>
                )
              })}
            </div>

            <div className="flex gap-2">
              <Input
                placeholder="Tambah metode lain (mis. GOPAY)"
                value={customPayment}
                onChange={(event) => setCustomPayment(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    handleAddPayment()
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleAddPayment}
              >
                <PlusIcon data-icon="inline-start" />
                Tambah
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Channel Platform</CardTitle>
            <CardDescription>
              Pilih layanan pesan-antar online yang aktif.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {channelOptions.map((channel) => {
                const checked = platformChannels.includes(channel)
                const id = `channel-${channel}`
                return (
                  <label
                    key={channel}
                    htmlFor={id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/50"
                  >
                    <Checkbox
                      id={id}
                      checked={checked}
                      onCheckedChange={() =>
                        setPlatformChannels((prev) =>
                          toggleListItem(prev, channel),
                        )
                      }
                    />
                    <span className="font-medium">{channel}</span>
                  </label>
                )
              })}
            </div>

            {platformChannels.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {platformChannels.map((channel) => (
                  <Badge key={channel} variant="secondary" className="gap-1">
                    {channel}
                    <button
                      type="button"
                      aria-label={`Hapus ${channel}`}
                      className="rounded-full hover:text-destructive"
                      onClick={() =>
                        setPlatformChannels((prev) =>
                          prev.filter((item) => item !== channel),
                        )
                      }
                    >
                      <XIcon className="size-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            ) : null}

            <div className="flex gap-2">
              <Input
                placeholder="Tambah channel lain"
                value={customChannel}
                onChange={(event) => setCustomChannel(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    handleAddChannel()
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleAddChannel}
              >
                <PlusIcon data-icon="inline-start" />
                Tambah
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Jam Operasional</CardTitle>
          <CardDescription>
            Nonaktifkan hari jika tutup. Jam tutup lewat tengah malam (misal
            02:00) tetap diperbolehkan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col divide-y divide-border">
            {DAY_LIST.map(({ key, label }) => {
              const slot = openingHours[key]
              const isOpen = slot !== null
              const openId = `day-open-${key}`

              return (
                <div
                  key={key}
                  className="grid grid-cols-1 items-center gap-3 py-3 sm:grid-cols-[140px_100px_1fr]"
                >
                  <span className="text-sm font-medium">{label}</span>

                  <label
                    htmlFor={openId}
                    className="flex cursor-pointer items-center gap-2 text-sm"
                  >
                    <Checkbox
                      id={openId}
                      checked={isOpen}
                      onCheckedChange={(checked) =>
                        handleToggleDay(key, checked === true)
                      }
                    />
                    <span className={isOpen ? '' : 'text-muted-foreground'}>
                      {isOpen ? 'Buka' : 'Tutup'}
                    </span>
                  </label>

                  {isOpen ? (
                    <div className="flex items-center gap-2">
                      <Input
                        type="time"
                        aria-label={`Jam buka ${label}`}
                        value={slot.open}
                        onChange={(event) =>
                          handleChangeHour(key, 'open', event.target.value)
                        }
                        className="max-w-36"
                      />
                      <span className="text-sm text-muted-foreground">s/d</span>
                      <Input
                        type="time"
                        aria-label={`Jam tutup ${label}`}
                        value={slot.close}
                        onChange={(event) =>
                          handleChangeHour(key, 'close', event.target.value)
                        }
                        className="max-w-36"
                      />
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      Libur / tutup
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Menyimpan...' : 'Simpan Pengaturan'}
        </Button>
      </div>
    </form>
  )
}
