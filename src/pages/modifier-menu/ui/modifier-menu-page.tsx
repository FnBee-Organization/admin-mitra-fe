import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { PlusIcon, Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'
import type { FormEvent } from 'react'

import {
  ApiError,
  createAdminModifierGroup,
  createAdminModifierOption,
  deleteAdminModifierGroup,
  deleteAdminModifierOption,
  getAdminModifierGroup,
  getAdminModifierGroups,
  updateAdminModifierGroup,
  updateAdminModifierOption,
  useAdminProfile,
} from '@/shared/api'
import type {
  AdminModifierGroup,
  CreateAdminModifierGroupPayload,
  CreateAdminModifierOptionPayload,
  UpdateAdminModifierGroupPayload,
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

type PanelMode = 'create' | 'edit' | null
type OptionDraft = {
  name: string
  price_delta: string
  is_available: boolean
}

function showModifierError(error: unknown, fallback: string) {
  toast.error(error instanceof ApiError ? error.message : fallback)
}

function parseInteger(value: string): number | null {
  if (!/^\d+$/.test(value)) return null
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) ? parsed : null
}

function parsePriceDelta(value: string): number | null {
  if (!value.trim()) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function OptionDrafts({
  options,
  onChange,
}: {
  options: OptionDraft[]
  onChange: (options: OptionDraft[]) => void
}) {
  return (
    <div className="flex flex-col gap-4">
      {options.map((option, index) => (
        <div
          key={index}
          className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_8rem_auto_auto]"
        >
          <Field>
            <FieldLabel htmlFor={`new-modifier-option-${index}`}>
              Nama pilihan
            </FieldLabel>
            <Input
              id={`new-modifier-option-${index}`}
              value={option.name}
              onChange={(event) =>
                onChange(
                  options.map((item, itemIndex) =>
                    itemIndex === index
                      ? { ...item, name: event.target.value }
                      : item,
                  ),
                )
              }
              placeholder="Contoh: Ekstra keju"
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`new-modifier-price-${index}`}>
              Tambahan harga
            </FieldLabel>
            <Input
              id={`new-modifier-price-${index}`}
              type="number"
              step="any"
              value={option.price_delta}
              onChange={(event) =>
                onChange(
                  options.map((item, itemIndex) =>
                    itemIndex === index
                      ? { ...item, price_delta: event.target.value }
                      : item,
                  ),
                )
              }
              required
            />
          </Field>
          <Field orientation="horizontal" className="sm:justify-center">
            <FieldLabel
              htmlFor={`new-modifier-available-${index}`}
              className="font-normal"
            >
              <Checkbox
                id={`new-modifier-available-${index}`}
                checked={option.is_available}
                onCheckedChange={(checked) =>
                  onChange(
                    options.map((item, itemIndex) =>
                      itemIndex === index
                        ? { ...item, is_available: checked === true }
                        : item,
                    ),
                  )
                }
              />
              <span>Tersedia</span>
            </FieldLabel>
          </Field>
          <div className="flex items-end">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Hapus pilihan baru ke-${index + 1}`}
              onClick={() =>
                onChange(options.filter((_, itemIndex) => itemIndex !== index))
              }
            >
              <Trash2Icon />
            </Button>
          </div>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        className="self-start"
        onClick={() =>
          onChange([
            ...options,
            { name: '', price_delta: '0', is_available: true },
          ])
        }
      >
        <PlusIcon data-icon="inline-start" />
        Tambah pilihan
      </Button>
    </div>
  )
}

function ModifierGroupForm({
  mode,
  group,
  onCancel,
  onCreate,
  onUpdate,
}: {
  mode: Exclude<PanelMode, null>
  group?: AdminModifierGroup
  onCancel: () => void
  onCreate: (payload: CreateAdminModifierGroupPayload) => Promise<void>
  onUpdate: (payload: UpdateAdminModifierGroupPayload) => Promise<void>
}) {
  const [name, setName] = useState(group?.name ?? '')
  const [minSelect, setMinSelect] = useState(String(group?.min_select ?? 0))
  const [maxSelect, setMaxSelect] = useState(String(group?.max_select ?? 1))
  const [isActive, setIsActive] = useState(group?.is_active ?? true)
  const [options, setOptions] = useState<OptionDraft[]>([])
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedName = name.trim()
    const parsedMax = parseInteger(maxSelect)
    if (!trimmedName) {
      toast.error('Nama grup wajib diisi.')
      return
    }
    if (parsedMax === null || parsedMax < 1) {
      toast.error('Pilihan maksimum harus berupa bilangan bulat minimal 1.')
      return
    }
    if (mode === 'edit' && group && parsedMax < group.min_select) {
      toast.error('Pilihan maksimum tidak boleh kurang dari pilihan minimum.')
      return
    }

    setIsSaving(true)
    try {
      if (mode === 'edit') {
        await onUpdate({ name: trimmedName, max_select: parsedMax })
        return
      }

      const parsedMin = parseInteger(minSelect)
      if (parsedMin === null || parsedMin > parsedMax) {
        toast.error(
          'Pilihan minimum harus bilangan bulat dan tidak boleh melebihi maksimum.',
        )
        return
      }

      const payloadOptions: CreateAdminModifierOptionPayload[] = []
      for (const option of options) {
        const optionName = option.name.trim()
        const priceDelta = parsePriceDelta(option.price_delta)
        if (!optionName || priceDelta === null) {
          toast.error('Lengkapi nama dan tambahan harga setiap pilihan.')
          return
        }
        payloadOptions.push({
          name: optionName,
          price_delta: priceDelta,
          is_available: option.is_available,
        })
      }

      await onCreate({
        name: trimmedName,
        min_select: parsedMin,
        max_select: parsedMax,
        is_active: isActive,
        options: payloadOptions,
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {mode === 'create' ? 'Tambah Grup Modifier' : 'Edit Grup Modifier'}
        </CardTitle>
        <CardDescription>
          {mode === 'create'
            ? 'Atur jumlah pilihan, lalu tambahkan pilihan jika diperlukan.'
            : 'Endpoint edit grup hanya menerima nama dan pilihan maksimum.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => void handleSubmit(event)}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="modifier-group-name">Nama grup</FieldLabel>
              <Input
                id="modifier-group-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Contoh: Topping"
                required
              />
            </Field>
            {mode === 'create' ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="modifier-min-select">
                      Pilihan minimum
                    </FieldLabel>
                    <Input
                      id="modifier-min-select"
                      type="number"
                      min="0"
                      step="1"
                      value={minSelect}
                      onChange={(event) => setMinSelect(event.target.value)}
                      required
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="modifier-max-select">
                      Pilihan maksimum
                    </FieldLabel>
                    <Input
                      id="modifier-max-select"
                      type="number"
                      min="1"
                      step="1"
                      value={maxSelect}
                      onChange={(event) => setMaxSelect(event.target.value)}
                      required
                    />
                  </Field>
                </div>
                <Field orientation="horizontal">
                  <FieldLabel
                    htmlFor="modifier-group-active"
                    className="font-normal"
                  >
                    <Checkbox
                      id="modifier-group-active"
                      checked={isActive}
                      onCheckedChange={(checked) =>
                        setIsActive(checked === true)
                      }
                    />
                    <span>Grup aktif</span>
                  </FieldLabel>
                </Field>
                <div className="flex flex-col gap-3">
                  <h3 className="text-sm font-medium">Pilihan grup</h3>
                  <OptionDrafts options={options} onChange={setOptions} />
                </div>
              </>
            ) : (
              <Field>
                <FieldLabel htmlFor="modifier-max-select">
                  Pilihan maksimum
                </FieldLabel>
                <Input
                  id="modifier-max-select"
                  type="number"
                  min="1"
                  step="1"
                  value={maxSelect}
                  onChange={(event) => setMaxSelect(event.target.value)}
                  required
                />
              </Field>
            )}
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

function AddModifierOptionForm({
  onAdd,
}: {
  onAdd: (payload: CreateAdminModifierOptionPayload) => Promise<boolean>
}) {
  const [name, setName] = useState('')
  const [priceDelta, setPriceDelta] = useState('0')
  const [isAvailable, setIsAvailable] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedName = name.trim()
    const parsedPriceDelta = parsePriceDelta(priceDelta)
    if (!trimmedName || parsedPriceDelta === null) {
      toast.error('Lengkapi nama dan tambahan harga pilihan.')
      return
    }

    setIsSaving(true)
    try {
      const added = await onAdd({
        name: trimmedName,
        price_delta: parsedPriceDelta,
        is_available: isAvailable,
      })
      if (added) {
        setName('')
        setPriceDelta('0')
        setIsAvailable(true)
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tambah pilihan</CardTitle>
        <CardDescription>
          Harga tambahan boleh bernilai negatif untuk potongan harga.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => void handleSubmit(event)}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="modifier-option-name">
                Nama pilihan
              </FieldLabel>
              <Input
                id="modifier-option-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Contoh: Ekstra keju"
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="modifier-option-price">
                Tambahan harga
              </FieldLabel>
              <Input
                id="modifier-option-price"
                type="number"
                step="any"
                value={priceDelta}
                onChange={(event) => setPriceDelta(event.target.value)}
                required
              />
            </Field>
            <Field orientation="horizontal">
              <FieldLabel
                htmlFor="modifier-option-available"
                className="font-normal"
              >
                <Checkbox
                  id="modifier-option-available"
                  checked={isAvailable}
                  onCheckedChange={(checked) =>
                    setIsAvailable(checked === true)
                  }
                />
                <span>Pilihan tersedia</span>
              </FieldLabel>
            </Field>
          </FieldGroup>
          <Button type="submit" className="mt-5" disabled={isSaving}>
            <PlusIcon data-icon="inline-start" />
            {isSaving ? 'Menyimpan...' : 'Tambah Pilihan'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

export function ModifierMenuPage() {
  const navigate = useNavigate()
  const { setProfile } = useAdminProfile()
  const [groups, setGroups] = useState<AdminModifierGroup[]>([])
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null)
  const [selectedGroup, setSelectedGroup] = useState<AdminModifierGroup | null>(
    null,
  )
  const [panelMode, setPanelMode] = useState<PanelMode>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)
  const [detailVersion, setDetailVersion] = useState(0)
  const [savingOptionId, setSavingOptionId] = useState<string | null>(null)
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(false)
  const [deletingGroup, setDeletingGroup] = useState(false)
  const [confirmDeleteOptionId, setConfirmDeleteOptionId] = useState<
    string | null
  >(null)
  const [deletingOptionId, setDeletingOptionId] = useState<string | null>(null)

  const handleUnauthorized = useCallback(
    (message: string) => {
      setProfile(null)
      toast.error(message)
      void navigate({ to: '/', replace: true })
    },
    [navigate, setProfile],
  )

  const loadGroups = useCallback(async () => {
    setIsLoading(true)
    setHasError(false)
    try {
      const serverGroups = await getAdminModifierGroups()
      setGroups(serverGroups)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
        return
      }
      setGroups([])
      setHasError(true)
      showModifierError(error, 'Tidak dapat memuat grup modifier.')
    } finally {
      setIsLoading(false)
    }
  }, [handleUnauthorized])

  useEffect(() => {
    void loadGroups()
  }, [loadGroups])

  useEffect(() => {
    if (!selectedGroupId) {
      setSelectedGroup(null)
      return
    }
    let isCurrent = true
    setIsLoadingDetail(true)
    getAdminModifierGroup(selectedGroupId)
      .then((group) => {
        if (isCurrent) setSelectedGroup(group)
      })
      .catch((error: unknown) => {
        if (!isCurrent) return
        if (error instanceof ApiError && error.status === 401) {
          handleUnauthorized(error.message)
        } else {
          showModifierError(error, 'Tidak dapat memuat detail grup modifier.')
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoadingDetail(false)
      })

    return () => {
      isCurrent = false
    }
  }, [detailVersion, groups, handleUnauthorized, selectedGroupId])

  async function handleCreateGroup(payload: CreateAdminModifierGroupPayload) {
    try {
      await createAdminModifierGroup(payload)
      setPanelMode(null)
      toast.success('Grup modifier berhasil ditambahkan.')
      await loadGroups()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        showModifierError(error, 'Tidak dapat menambahkan grup modifier.')
      }
    }
  }

  async function handleUpdateGroup(payload: UpdateAdminModifierGroupPayload) {
    if (!selectedGroupId) return
    try {
      await updateAdminModifierGroup(selectedGroupId, payload)
      setPanelMode(null)
      toast.success('Grup modifier berhasil diperbarui.')
      await loadGroups()
      setDetailVersion((version) => version + 1)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        showModifierError(error, 'Tidak dapat memperbarui grup modifier.')
      }
    }
  }

  async function handleAddOption(
    payload: CreateAdminModifierOptionPayload,
  ): Promise<boolean> {
    if (!selectedGroupId) return false
    try {
      await createAdminModifierOption(selectedGroupId, payload)
      toast.success('Pilihan modifier berhasil ditambahkan.')
      setDetailVersion((version) => version + 1)
      return true
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        showModifierError(error, 'Tidak dapat menambahkan pilihan modifier.')
      }
      return false
    }
  }

  async function handleToggleOption(optionId: string, isAvailable: boolean) {
    setSavingOptionId(optionId)
    try {
      await updateAdminModifierOption(optionId, {
        is_available: isAvailable,
      })
      toast.success('Ketersediaan pilihan berhasil diperbarui.')
      setDetailVersion((version) => version + 1)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        showModifierError(error, 'Tidak dapat memperbarui pilihan modifier.')
      }
    } finally {
      setSavingOptionId(null)
    }
  }

  async function handleDeleteGroup() {
    if (!selectedGroupId) return
    setDeletingGroup(true)
    try {
      await deleteAdminModifierGroup(selectedGroupId)
      toast.success('Grup modifier berhasil dihapus.')
      setConfirmDeleteGroup(false)
      setSelectedGroupId(null)
      setSelectedGroup(null)
      await loadGroups()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        showModifierError(error, 'Tidak dapat menghapus grup modifier.')
      }
    } finally {
      setDeletingGroup(false)
    }
  }

  async function handleDeleteOption(optionId: string) {
    setDeletingOptionId(optionId)
    try {
      await deleteAdminModifierOption(optionId)
      toast.success('Pilihan modifier berhasil dihapus.')
      setConfirmDeleteOptionId(null)
      setDetailVersion((version) => version + 1)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        showModifierError(error, 'Tidak dapat menghapus pilihan modifier.')
      }
    } finally {
      setDeletingOptionId(null)
    }
  }

  const selectedSummary =
    groups.find((group) => group.id === selectedGroupId) ?? null

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Modifier Menu
          </h2>
          <p className="text-sm text-muted-foreground">
            Kelola grup pilihan menu, batas pilihan, dan harga tambahannya.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            onClick={() => setPanelMode('create')}
            disabled={panelMode === 'create'}
          >
            <PlusIcon data-icon="inline-start" />
            Tambah Grup
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card size="sm">
          <CardHeader>
            <CardDescription>Total Grup Modifier</CardDescription>
            <CardTitle className="text-2xl">
              {isLoading ? '—' : groups.length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Grup Aktif</CardDescription>
            <CardTitle className="text-2xl">
              {isLoading
                ? '—'
                : groups.filter((group) => group.is_active).length}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Daftar Grup</CardTitle>
            <CardDescription>
              Pilih grup untuk melihat dan mengelola pilihannya.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : hasError ? (
              <div className="flex flex-col items-start gap-3">
                <p className="text-sm text-muted-foreground">
                  Daftar grup gagal dimuat.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void loadGroups()}
                >
                  Coba Lagi
                </Button>
              </div>
            ) : groups.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Belum ada grup modifier.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Grup</TableHead>
                    <TableHead>Pilihan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {groups.map((group) => (
                    <TableRow
                      key={group.id}
                      data-selected={group.id === selectedGroupId}
                    >
                      <TableCell className="font-medium">
                        {group.name}
                      </TableCell>
                      <TableCell>{group.options.length}</TableCell>
                      <TableCell>
                        <Badge
                          variant={group.is_active ? 'default' : 'secondary'}
                        >
                          {group.is_active ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            setPanelMode(null)
                            if (selectedGroupId !== group.id) {
                              setSelectedGroup(null)
                            }
                            setConfirmDeleteGroup(false)
                            setConfirmDeleteOptionId(null)
                            setSelectedGroupId(group.id)
                          }}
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
          <ModifierGroupForm
            key="create"
            mode="create"
            onCancel={() => setPanelMode(null)}
            onCreate={handleCreateGroup}
            onUpdate={handleUpdateGroup}
          />
        ) : panelMode === 'edit' && selectedGroup ? (
          <ModifierGroupForm
            key={selectedGroup.id}
            mode="edit"
            group={selectedGroup}
            onCancel={() => setPanelMode(null)}
            onCreate={handleCreateGroup}
            onUpdate={handleUpdateGroup}
          />
        ) : (
          <div className="flex flex-col gap-6">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle>
                      {selectedGroup?.name ??
                        selectedSummary?.name ??
                        'Detail Grup'}
                    </CardTitle>
                    <CardDescription>
                      {selectedGroup
                        ? `Pilih ${selectedGroup.min_select}–${selectedGroup.max_select}`
                        : 'Pilih grup dari daftar untuk melihat detailnya.'}
                    </CardDescription>
                  </div>
                  {selectedGroup ? (
                    <Badge
                      variant={
                        selectedGroup.is_active ? 'default' : 'secondary'
                      }
                    >
                      {selectedGroup.is_active ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  ) : null}
                </div>
              </CardHeader>
              {selectedGroupId ? (
                <CardContent className="flex flex-col gap-4">
                  {isLoadingDetail ? (
                    <div className="flex flex-col gap-3">
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-3/4" />
                    </div>
                  ) : selectedGroup ? (
                    <>
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="text-muted-foreground">
                          Pilihan minimum
                        </span>
                        <span>{selectedGroup.min_select}</span>
                      </div>
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="text-muted-foreground">
                          Pilihan maksimum
                        </span>
                        <span>{selectedGroup.max_select}</span>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setPanelMode('edit')}
                        disabled={deletingGroup}
                      >
                        Edit Grup
                      </Button>
                      {confirmDeleteGroup ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="mr-auto text-sm text-muted-foreground">
                            Hapus grup modifier ini?
                          </span>
                          <Button
                            type="button"
                            variant="destructive"
                            onClick={() => void handleDeleteGroup()}
                            disabled={deletingGroup}
                          >
                            {deletingGroup ? 'Menghapus...' : 'Ya, hapus grup'}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setConfirmDeleteGroup(false)}
                            disabled={deletingGroup}
                          >
                            Batal
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="destructive"
                          onClick={() => setConfirmDeleteGroup(true)}
                          disabled={deletingGroup}
                        >
                          <Trash2Icon data-icon="inline-start" />
                          Hapus Grup
                        </Button>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Detail grup tidak dapat ditampilkan.
                    </p>
                  )}
                </CardContent>
              ) : null}
            </Card>

            {selectedGroupId && !isLoadingDetail && selectedGroup ? (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle>Pilihan Modifier</CardTitle>
                    <CardDescription>
                      Harga tambahan mengikuti satuan mata uang akun.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {selectedGroup.options.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        Belum ada pilihan di grup ini.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {selectedGroup.options.map((option) => (
                          <div
                            key={option.id}
                            className="flex items-center justify-between gap-3 rounded-lg border p-3"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-medium">
                                {option.name}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                Tambahan harga:{' '}
                                {option.price_delta > 0 ? '+' : ''}
                                {option.price_delta}
                              </p>
                            </div>
                            <Field orientation="horizontal" className="w-auto">
                              <FieldLabel
                                htmlFor={`modifier-option-${option.id}`}
                                className="font-normal"
                              >
                                <Checkbox
                                  id={`modifier-option-${option.id}`}
                                  checked={option.is_available}
                                  disabled={
                                    savingOptionId === option.id ||
                                    deletingOptionId !== null
                                  }
                                  onCheckedChange={(checked) =>
                                    void handleToggleOption(
                                      option.id,
                                      checked === true,
                                    )
                                  }
                                />
                                <span>
                                  {option.is_available ? 'Tersedia' : 'Habis'}
                                </span>
                              </FieldLabel>
                            </Field>
                            {confirmDeleteOptionId === option.id ? (
                              <div className="flex items-center gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive"
                                  onClick={() =>
                                    void handleDeleteOption(option.id)
                                  }
                                  disabled={deletingOptionId !== null}
                                >
                                  {deletingOptionId === option.id
                                    ? 'Menghapus...'
                                    : 'Ya, hapus'}
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setConfirmDeleteOptionId(null)}
                                  disabled={deletingOptionId !== null}
                                >
                                  Batal
                                </Button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                aria-label={`Hapus pilihan ${option.name}`}
                                onClick={() =>
                                  setConfirmDeleteOptionId(option.id)
                                }
                                disabled={deletingOptionId !== null}
                              >
                                <Trash2Icon />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
                <AddModifierOptionForm
                  key={selectedGroupId}
                  onAdd={handleAddOption}
                />
              </>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}
