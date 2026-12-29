import { useEffect, useState } from 'react'
import { RotateCcwIcon } from 'lucide-react'
import { toast } from 'sonner'

import {
  ApiError,
  getAdminMenu,
  resetAdminMenuChannelPrice,
  resetAdminMenuOutlet,
  updateAdminMenuChannelPrice,
  updateAdminMenuOutlet,
} from '@/shared/api'
import type {
  AdminMenu,
  AdminMenuChannelPrice,
  AdminMenuOutletOverride,
  AdminOutlet,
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
import { Input } from '@/shared/ui/input'

const PLATFORM_CHANNELS: {
  code: AdminMenuChannelPrice['channel']
  label: string
}[] = [
  { code: 'GOFOOD', label: 'GoFood' },
  { code: 'GRABFOOD', label: 'GrabFood' },
  { code: 'SHOPEEFOOD', label: 'ShopeeFood' },
]

function OutletOverrideRow({
  menuId,
  outletId,
  outletName,
  basePrice,
  baseAvailable,
  override,
  disabled,
  onMenuUpdated,
  onUnauthorized,
}: {
  menuId: string
  outletId: string
  outletName: string
  basePrice: number
  baseAvailable: boolean
  override?: AdminMenuOutletOverride
  disabled: boolean
  onMenuUpdated: (menu: AdminMenu) => void
  onUnauthorized: (message: string) => void
}) {
  const [priceOverride, setPriceOverride] = useState(
    override?.price_override !== null && override?.price_override !== undefined
      ? String(override.price_override)
      : '',
  )
  const [isAvailable, setIsAvailable] = useState(
    override?.is_available ?? baseAvailable,
  )
  const [isSaving, setIsSaving] = useState(false)
  const [isResetting, setIsResetting] = useState(false)

  useEffect(() => {
    setPriceOverride(
      override?.price_override !== null &&
        override?.price_override !== undefined
        ? String(override.price_override)
        : '',
    )
    setIsAvailable(override?.is_available ?? baseAvailable)
  }, [baseAvailable, override])

  async function handleSave() {
    const trimmed = priceOverride.trim()
    let parsedPrice: number | null = null
    if (trimmed.length > 0) {
      const parsed = Number(trimmed)
      if (!Number.isFinite(parsed) || parsed < 0) {
        toast.error('Harga khusus outlet harus berupa angka 0 atau lebih.')
        return
      }
      parsedPrice = parsed
    }

    setIsSaving(true)
    try {
      await updateAdminMenuOutlet(menuId, outletId, {
        price_override: parsedPrice,
        is_available: isAvailable,
      })
      const refreshed = await getAdminMenu(menuId)
      onMenuUpdated(refreshed)
      toast.success(`Pengaturan outlet ${outletName} berhasil disimpan.`)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorized(error.message)
      } else {
        toast.error(
          error instanceof ApiError
            ? error.message
            : 'Tidak dapat menyimpan pengaturan outlet.',
        )
      }
    } finally {
      setIsSaving(false)
    }
  }

  async function handleReset() {
    setIsResetting(true)
    try {
      await resetAdminMenuOutlet(menuId, outletId)
      const refreshed = await getAdminMenu(menuId)
      onMenuUpdated(refreshed)
      toast.success(
        `Outlet ${outletName} dikembalikan ke harga dan ketersediaan bawaan.`,
      )
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorized(error.message)
      } else {
        toast.error(
          error instanceof ApiError
            ? error.message
            : 'Tidak dapat mereset pengaturan outlet.',
        )
      }
    } finally {
      setIsResetting(false)
    }
  }

  const isBusy = disabled || isSaving || isResetting

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-sm font-medium">{outletName}</span>
        <Badge variant={override ? 'default' : 'secondary'}>
          {override ? 'Khusus' : 'Bawaan'}
        </Badge>
      </div>
      <Field>
        <FieldLabel htmlFor={`menu-outlet-price-${outletId}`}>
          Harga khusus (kosong = bawaan)
        </FieldLabel>
        <Input
          id={`menu-outlet-price-${outletId}`}
          type="number"
          min="0"
          step="1"
          placeholder={String(basePrice)}
          value={priceOverride}
          onChange={(event) => setPriceOverride(event.target.value)}
          disabled={isBusy}
        />
      </Field>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Field orientation="horizontal" className="w-auto">
          <FieldLabel
            htmlFor={`menu-outlet-available-${outletId}`}
            className="font-normal"
          >
            <Checkbox
              id={`menu-outlet-available-${outletId}`}
              checked={isAvailable}
              onCheckedChange={(checked) => setIsAvailable(checked === true)}
              disabled={isBusy}
            />
            <span>Tersedia</span>
          </FieldLabel>
        </Field>
        <div className="flex items-center gap-2">
          {override ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void handleReset()}
              disabled={isBusy}
            >
              <RotateCcwIcon data-icon="inline-start" />
              {isResetting ? 'Mereset...' : 'Reset'}
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            onClick={() => void handleSave()}
            disabled={isBusy}
          >
            {isSaving ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function MenuOutletOverridesCard({
  menu,
  outlets,
  disabled,
  onMenuUpdated,
  onUnauthorized,
}: {
  menu: AdminMenu
  outlets: AdminOutlet[]
  disabled: boolean
  onMenuUpdated: (menu: AdminMenu) => void
  onUnauthorized: (message: string) => void
}) {
  const overridesByOutlet = new Map(
    (menu.outlet_overrides ?? []).map((item) => [item.outlet_id, item]),
  )

  const outletEntries = outlets.map((outlet) => ({
    id: outlet.id,
    name: outlet.name,
    override: overridesByOutlet.get(outlet.id),
  }))

  for (const override of menu.outlet_overrides ?? []) {
    if (!outlets.some((outlet) => outlet.id === override.outlet_id)) {
      outletEntries.push({
        id: override.outlet_id,
        name: override.outlet_name || override.outlet_id,
        override,
      })
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Harga &amp; Ketersediaan per Outlet</CardTitle>
        <CardDescription>
          Atur harga atau ketersediaan khusus di masing-masing outlet. Kosongkan
          harga untuk mengikuti harga menu bawaan.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {outletEntries.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada outlet.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {outletEntries.map((entry) => (
              <OutletOverrideRow
                key={`${menu.id}-${entry.id}`}
                menuId={menu.id}
                outletId={entry.id}
                outletName={entry.name}
                basePrice={menu.price}
                baseAvailable={menu.is_available}
                override={entry.override}
                disabled={disabled}
                onMenuUpdated={onMenuUpdated}
                onUnauthorized={onUnauthorized}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function ChannelPriceRow({
  menuId,
  basePrice,
  channel,
  label,
  currentPrice,
  disabled,
  onMenuUpdated,
  onUnauthorized,
}: {
  menuId: string
  basePrice: number
  channel: AdminMenuChannelPrice['channel']
  label: string
  currentPrice?: AdminMenuChannelPrice
  disabled: boolean
  onMenuUpdated: (menu: AdminMenu) => void
  onUnauthorized: (message: string) => void
}) {
  const [price, setPrice] = useState(
    currentPrice !== undefined ? String(currentPrice.price) : '',
  )
  const [isAvailable, setIsAvailable] = useState(
    currentPrice?.is_available ?? true,
  )
  const [isSaving, setIsSaving] = useState(false)
  const [isResetting, setIsResetting] = useState(false)

  useEffect(() => {
    setPrice(currentPrice !== undefined ? String(currentPrice.price) : '')
    setIsAvailable(currentPrice?.is_available ?? true)
  }, [currentPrice])

  async function handleSave() {
    const trimmed = price.trim()
    if (!trimmed) {
      toast.error(`Masukkan harga jual untuk ${label}.`)
      return
    }
    const parsedPrice = Number(trimmed)
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      toast.error(`Harga ${label} harus berupa angka 0 atau lebih.`)
      return
    }

    setIsSaving(true)
    try {
      await updateAdminMenuChannelPrice(menuId, channel, {
        price: parsedPrice,
        is_available: isAvailable,
      })
      const refreshed = await getAdminMenu(menuId)
      onMenuUpdated(refreshed)
      toast.success(`Harga ${label} berhasil disimpan.`)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorized(error.message)
      } else {
        toast.error(
          error instanceof ApiError
            ? error.message
            : `Tidak dapat menyimpan harga ${label}.`,
        )
      }
    } finally {
      setIsSaving(false)
    }
  }

  async function handleReset() {
    setIsResetting(true)
    try {
      await resetAdminMenuChannelPrice(menuId, channel)
      const refreshed = await getAdminMenu(menuId)
      onMenuUpdated(refreshed)
      toast.success(`Harga ${label} dikembalikan ke harga normal.`)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorized(error.message)
      } else {
        toast.error(
          error instanceof ApiError
            ? error.message
            : `Tidak dapat mereset harga ${label}.`,
        )
      }
    } finally {
      setIsResetting(false)
    }
  }

  const isBusy = disabled || isSaving || isResetting

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{label}</span>
        <Badge variant={currentPrice ? 'default' : 'secondary'}>
          {currentPrice ? 'Harga khusus' : 'Harga normal'}
        </Badge>
      </div>
      <Field>
        <FieldLabel htmlFor={`menu-channel-price-${channel}`}>
          Harga jual {label}
        </FieldLabel>
        <Input
          id={`menu-channel-price-${channel}`}
          type="number"
          min="0"
          step="1"
          placeholder={String(basePrice)}
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          disabled={isBusy}
        />
      </Field>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Field orientation="horizontal" className="w-auto">
          <FieldLabel
            htmlFor={`menu-channel-available-${channel}`}
            className="font-normal"
          >
            <Checkbox
              id={`menu-channel-available-${channel}`}
              checked={isAvailable}
              onCheckedChange={(checked) => setIsAvailable(checked === true)}
              disabled={isBusy}
            />
            <span>Tersedia</span>
          </FieldLabel>
        </Field>
        <div className="flex items-center gap-2">
          {currentPrice ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void handleReset()}
              disabled={isBusy}
            >
              <RotateCcwIcon data-icon="inline-start" />
              {isResetting ? 'Mereset...' : 'Reset'}
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            onClick={() => void handleSave()}
            disabled={isBusy}
          >
            {isSaving ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function MenuChannelPricesCard({
  menu,
  disabled,
  onMenuUpdated,
  onUnauthorized,
}: {
  menu: AdminMenu
  disabled: boolean
  onMenuUpdated: (menu: AdminMenu) => void
  onUnauthorized: (message: string) => void
}) {
  const pricesByChannel = new Map(
    (menu.channel_prices ?? []).map((item) => [item.channel, item]),
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Harga Kanal Platform</CardTitle>
        <CardDescription>
          Atur harga jual khusus untuk pesanan melalui GoFood, GrabFood, atau
          ShopeeFood. Tanpa harga khusus akan mengikuti harga normal outlet.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-3">
          {PLATFORM_CHANNELS.map(({ code, label }) => (
            <ChannelPriceRow
              key={`${menu.id}-${code}`}
              menuId={menu.id}
              basePrice={menu.price}
              channel={code}
              label={label}
              currentPrice={pricesByChannel.get(code)}
              disabled={disabled}
              onMenuUpdated={onMenuUpdated}
              onUnauthorized={onUnauthorized}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
