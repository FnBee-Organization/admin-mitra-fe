import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { PlusIcon, UploadIcon } from 'lucide-react'
import { toast } from 'sonner'
import type { FormEvent } from 'react'

import {
  ApiError,
  createAdminMenu,
  getAdminMenu,
  getAdminMenuCategories,
  getAdminMenus,
  getAdminModifierGroups,
  updateAdminMenu,
  updateAdminMenuModifierGroups,
  uploadAdminMenuImage,
  useAdminProfile,
} from '@/shared/api'
import type {
  AdminMenu,
  AdminMenuCategory,
  AdminModifierGroup,
  CreateAdminMenuPayload,
  UpdateAdminMenuPayload,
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

const DEMO_MENUS: AdminMenu[] = [
  {
    id: 'demo-menu-nasi-goreng',
    category_id: 'demo-category-makanan',
    sku: 'NG-01',
    name: 'Nasi Goreng Spesial',
    description: 'Nasi goreng dengan telur, ayam suwir, dan acar.',
    price: 25000,
    is_available: true,
    is_active: true,
    prep_time_min: 15,
  },
  {
    id: 'demo-menu-es-teh',
    category_id: 'demo-category-minuman',
    sku: 'ET-01',
    name: 'Es Teh Manis',
    description: 'Teh manis dingin.',
    price: 8000,
    is_available: true,
    is_active: true,
    prep_time_min: 3,
  },
  {
    id: 'demo-menu-pisang',
    category_id: 'demo-category-camilan',
    sku: 'PG-01',
    name: 'Pisang Goreng',
    description: 'Pisang goreng gurih dan manis.',
    price: 12000,
    is_available: false,
    is_active: true,
    prep_time_min: 10,
  },
]

function formatPrice(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}

function MenuForm({
  mode,
  menu,
  categories,
  onCancel,
  onSave,
}: {
  mode: Exclude<PanelMode, null>
  menu?: AdminMenu
  categories: AdminMenuCategory[]
  onCancel: () => void
  onSave: (
    payload: CreateAdminMenuPayload | UpdateAdminMenuPayload,
  ) => Promise<void>
}) {
  const [categoryId, setCategoryId] = useState(
    menu?.category_id ?? (categories.length > 0 ? categories[0].id : ''),
  )
  const [sku, setSku] = useState(menu?.sku ?? '')
  const [name, setName] = useState(menu?.name ?? '')
  const [description, setDescription] = useState(menu?.description ?? '')
  const [price, setPrice] = useState(String(menu?.price ?? 0))
  const [prepTime, setPrepTime] = useState(String(menu?.prep_time_min ?? 10))
  const [isAvailable, setIsAvailable] = useState(menu?.is_available ?? true)
  const [isActive, setIsActive] = useState(menu?.is_active ?? true)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsedPrice = Number(price)
    const parsedPrepTime = Number(prepTime)
    if (
      !name.trim() ||
      !sku.trim() ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0 ||
      !Number.isSafeInteger(parsedPrepTime) ||
      parsedPrepTime < 0
    ) {
      toast.error('Lengkapi nama, SKU, harga, dan waktu penyajian.')
      return
    }

    setIsSaving(true)
    try {
      if (mode === 'create') {
        if (!categoryId) {
          toast.error('Pilih kategori menu.')
          return
        }
        await onSave({
          category_id: categoryId,
          sku: sku.trim(),
          name: name.trim(),
          description: description.trim(),
          price: parsedPrice,
          is_available: isAvailable,
          is_active: isActive,
          prep_time_min: parsedPrepTime,
        })
      } else {
        await onSave({
          price: parsedPrice,
          is_available: isAvailable,
          is_active: isActive,
        })
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{mode === 'create' ? 'Tambah Menu' : 'Edit Menu'}</CardTitle>
        <CardDescription>
          {mode === 'create'
            ? 'Isi data dasar menu dan pilih kategorinya.'
            : 'Endpoint edit mendukung harga, ketersediaan, dan status aktif.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => void handleSubmit(event)}>
          <FieldGroup>
            {mode === 'create' ? (
              <>
                <Field>
                  <FieldLabel htmlFor="menu-category">Kategori</FieldLabel>
                  <select
                    id="menu-category"
                    value={categoryId}
                    onChange={(event) => setCategoryId(event.target.value)}
                    className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
                    required
                  >
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field>
                  <FieldLabel htmlFor="menu-sku">SKU</FieldLabel>
                  <Input
                    id="menu-sku"
                    value={sku}
                    onChange={(event) => setSku(event.target.value)}
                    placeholder="NG-01"
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="menu-name">Nama menu</FieldLabel>
                  <Input
                    id="menu-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Nasi Goreng Spesial"
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="menu-description">Deskripsi</FieldLabel>
                  <Input
                    id="menu-description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="menu-prep-time">
                    Waktu penyajian (menit)
                  </FieldLabel>
                  <Input
                    id="menu-prep-time"
                    type="number"
                    min="0"
                    step="1"
                    value={prepTime}
                    onChange={(event) => setPrepTime(event.target.value)}
                    required
                  />
                </Field>
              </>
            ) : (
              <Field>
                <FieldLabel htmlFor="menu-name-readonly">Nama menu</FieldLabel>
                <Input
                  id="menu-name-readonly"
                  value={menu?.name ?? ''}
                  disabled
                />
              </Field>
            )}
            <Field>
              <FieldLabel htmlFor="menu-price">Harga</FieldLabel>
              <Input
                id="menu-price"
                type="number"
                min="0"
                step="1"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                required
              />
            </Field>
            <div className="flex gap-6">
              <Field orientation="horizontal">
                <FieldLabel htmlFor="menu-available" className="font-normal">
                  <Checkbox
                    id="menu-available"
                    checked={isAvailable}
                    onCheckedChange={(checked) =>
                      setIsAvailable(checked === true)
                    }
                  />
                  <span>Tersedia</span>
                </FieldLabel>
              </Field>
              {mode === 'create' ? (
                <Field orientation="horizontal">
                  <FieldLabel htmlFor="menu-active" className="font-normal">
                    <Checkbox
                      id="menu-active"
                      checked={isActive}
                      onCheckedChange={(checked) =>
                        setIsActive(checked === true)
                      }
                    />
                    <span>Aktif</span>
                  </FieldLabel>
                </Field>
              ) : null}
            </div>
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

export function MenuPage() {
  const navigate = useNavigate()
  const { setProfile } = useAdminProfile()
  const menuImageInputRef = useRef<HTMLInputElement>(null)
  const [menus, setMenus] = useState<AdminMenu[]>([])
  const [categories, setCategories] = useState<AdminMenuCategory[]>([])
  const [modifierGroups, setModifierGroups] = useState<AdminModifierGroup[]>([])
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null)
  const [selectedMenu, setSelectedMenu] = useState<AdminMenu | null>(null)
  const [panelMode, setPanelMode] = useState<PanelMode>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isDemoData, setIsDemoData] = useState(false)
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)

  const handleUnauthorized = useCallback(
    (message: string) => {
      setProfile(null)
      toast.error(message)
      void navigate({ to: '/', replace: true })
    },
    [navigate, setProfile],
  )

  const loadMenus = useCallback(async () => {
    setIsLoading(true)
    try {
      const [menuList, categoryList, groupList] = await Promise.all([
        getAdminMenus(page),
        getAdminMenuCategories(),
        getAdminModifierGroups(),
      ])
      setMenus(menuList.data)
      setPage(menuList.meta.current_page)
      setLastPage(menuList.meta.last_page)
      setCategories(categoryList)
      setModifierGroups(groupList)
      setIsDemoData(false)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
        return
      }
      setMenus(DEMO_MENUS)
      setCategories([
        {
          id: 'demo-category-makanan',
          name: 'Makanan',
          description: null,
          sort_order: 1,
          is_active: true,
          menus_count: 1,
          created_at: '',
          updated_at: '',
        },
      ])
      setIsDemoData(true)
      setLastPage(1)
      toast.error('API menu belum tersedia; menampilkan data dummy.')
    } finally {
      setIsLoading(false)
    }
  }, [handleUnauthorized, page])

  useEffect(() => {
    void loadMenus()
  }, [loadMenus])

  useEffect(() => {
    if (!selectedMenuId) {
      setSelectedMenu(null)
      return
    }
    if (isDemoData && selectedMenuId.startsWith('demo-menu-')) {
      setSelectedMenu(menus.find((menu) => menu.id === selectedMenuId) ?? null)
      return
    }
    let current = true
    getAdminMenu(selectedMenuId)
      .then((menu) => {
        if (current) setSelectedMenu(menu)
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          handleUnauthorized(error.message)
        } else {
          toast.error('Tidak dapat memuat detail menu.')
        }
      })
    return () => {
      current = false
    }
  }, [handleUnauthorized, isDemoData, menus, selectedMenuId])

  async function handleSave(
    payload: CreateAdminMenuPayload | UpdateAdminMenuPayload,
  ) {
    try {
      if (panelMode === 'create') {
        const createPayload = payload as CreateAdminMenuPayload
        if (isDemoData) {
          setMenus((current) => [
            ...current,
            {
              id: `demo-menu-${Date.now()}`,
              ...createPayload,
            },
          ])
        } else {
          await createAdminMenu(createPayload)
        }
        toast.success('Menu berhasil ditambahkan.')
      } else if (selectedMenuId) {
        const updatePayload: UpdateAdminMenuPayload = {
          price: payload.price,
          is_available: payload.is_available,
          is_active: payload.is_active,
        }
        if (isDemoData) {
          setMenus((current) =>
            current.map((menu) =>
              menu.id === selectedMenuId ? { ...menu, ...updatePayload } : menu,
            ),
          )
        } else {
          await updateAdminMenu(selectedMenuId, updatePayload)
        }
        toast.success('Menu berhasil diperbarui.')
      }
      setPanelMode(null)
      if (!isDemoData) await loadMenus()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        toast.error(
          error instanceof ApiError
            ? error.message
            : 'Tidak dapat menyimpan menu.',
        )
      }
    }
  }

  async function handleUpload(file: File) {
    if (!selectedMenuId) return
    if (isDemoData) {
      toast.success('Unggah foto dipakai saat mode API aktif.')
      return
    }
    try {
      await uploadAdminMenuImage(selectedMenuId, file)
      toast.success('Foto menu berhasil diunggah.')
      await loadMenus()
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : 'Tidak dapat mengunggah foto menu.',
      )
    }
  }

  async function handleAttachModifiers(groupIds: string[]) {
    if (!selectedMenuId) return
    if (isDemoData) {
      toast.success('Pengaturan dummy modifier disimpan.')
      return
    }
    try {
      await updateAdminMenuModifierGroups(selectedMenuId, groupIds)
      toast.success('Grup modifier menu berhasil diperbarui.')
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : 'Tidak dapat memperbarui grup modifier.',
      )
    }
  }

  const activeCount = menus.filter((menu) => menu.is_active).length
  const availableCount = menus.filter((menu) => menu.is_available).length

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Menu</h2>
          <p className="text-sm text-muted-foreground">
            Kelola data menu, harga, ketersediaan, foto, dan modifier.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isDemoData ? <Badge variant="secondary">Data dummy</Badge> : null}
          <Button
            type="button"
            onClick={() => setPanelMode('create')}
            disabled={panelMode === 'create'}
          >
            <PlusIcon data-icon="inline-start" />
            Tambah Menu
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card size="sm">
          <CardHeader>
            <CardDescription>Total Menu</CardDescription>
            <CardTitle className="text-2xl">
              {isLoading ? '—' : menus.length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Menu Aktif</CardDescription>
            <CardTitle className="text-2xl">
              {isLoading ? '—' : activeCount}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Menu Tersedia</CardDescription>
            <CardTitle className="text-2xl">
              {isLoading ? '—' : availableCount}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(20rem,0.7fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Daftar Menu</CardTitle>
            <CardDescription>
              Pilih menu untuk melihat atau mengubah datanya.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : menus.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Belum ada menu.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Harga</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {menus.map((menu) => (
                    <TableRow
                      key={menu.id}
                      data-selected={menu.id === selectedMenuId}
                    >
                      <TableCell className="font-medium">{menu.name}</TableCell>
                      <TableCell>{menu.sku}</TableCell>
                      <TableCell>{formatPrice(menu.price)}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            menu.is_available && menu.is_active
                              ? 'default'
                              : 'secondary'
                          }
                        >
                          {menu.is_active
                            ? menu.is_available
                              ? 'Tersedia'
                              : 'Tidak tersedia'
                            : 'Nonaktif'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            setPanelMode(null)
                            setSelectedMenuId(menu.id)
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
            {!isLoading && lastPage > 1 ? (
              <div className="mt-4 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                >
                  Sebelumnya
                </Button>
                <span className="flex items-center text-sm text-muted-foreground">
                  {page} / {lastPage}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= lastPage}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Berikutnya
                </Button>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {panelMode === 'create' ? (
          <MenuForm
            key="create"
            mode="create"
            categories={categories}
            onCancel={() => setPanelMode(null)}
            onSave={handleSave}
          />
        ) : panelMode === 'edit' && selectedMenu ? (
          <MenuForm
            key={selectedMenu.id}
            mode="edit"
            menu={selectedMenu}
            categories={categories}
            onCancel={() => setPanelMode(null)}
            onSave={handleSave}
          />
        ) : (
          <div className="flex flex-col gap-6">
            <Card>
              <CardHeader>
                <CardTitle>{selectedMenu?.name ?? 'Detail Menu'}</CardTitle>
                <CardDescription>
                  {selectedMenu
                    ? `${selectedMenu.sku} · ${formatPrice(selectedMenu.price)}`
                    : 'Pilih menu dari daftar untuk melihat detailnya.'}
                </CardDescription>
              </CardHeader>
              {selectedMenu ? (
                <CardContent className="flex flex-col gap-4">
                  <p className="text-sm text-muted-foreground">
                    {selectedMenu.description || '-'}
                  </p>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      Waktu penyajian
                    </span>
                    <span>{selectedMenu.prep_time_min} menit</span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPanelMode('edit')}
                  >
                    Edit Menu
                  </Button>
                  <input
                    ref={menuImageInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (file) void handleUpload(file)
                      event.target.value = ''
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => menuImageInputRef.current?.click()}
                  >
                    <UploadIcon data-icon="inline-start" />
                    Unggah Foto
                  </Button>
                </CardContent>
              ) : null}
            </Card>
            {selectedMenu ? (
              <Card>
                <CardHeader>
                  <CardTitle>Grup Modifier</CardTitle>
                  <CardDescription>
                    Pilih grup yang tersedia untuk menu ini.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {modifierGroups.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Belum ada grup modifier.
                    </p>
                  ) : (
                    <FieldGroup>
                      {modifierGroups.map((group) => (
                        <Field
                          key={group.id}
                          orientation="horizontal"
                          className="w-auto"
                        >
                          <FieldLabel
                            htmlFor={`menu-modifier-${group.id}`}
                            className="font-normal"
                          >
                            <Checkbox
                              id={`menu-modifier-${group.id}`}
                              checked={selectedMenu.modifier_groups?.some(
                                (item) => item.id === group.id,
                              )}
                              onCheckedChange={(checked) =>
                                void handleAttachModifiers(
                                  modifierGroups
                                    .filter((item) =>
                                      item.id === group.id
                                        ? checked === true
                                        : (selectedMenu.modifier_groups?.some(
                                            (selected) =>
                                              selected.id === item.id,
                                          ) ?? false),
                                    )
                                    .map((item) => item.id),
                                )
                              }
                            />
                            <span>{group.name}</span>
                          </FieldLabel>
                        </Field>
                      ))}
                    </FieldGroup>
                  )}
                </CardContent>
              </Card>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}
