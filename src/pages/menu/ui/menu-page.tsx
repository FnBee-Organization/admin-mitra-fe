import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { PlusIcon, Trash2Icon, UploadIcon } from 'lucide-react'
import { toast } from 'sonner'
import type { FormEvent } from 'react'

import {
  ApiError,
  createAdminMenu,
  deleteAdminMenu,
  deleteAdminMenuImage,
  getAdminMenu,
  getAdminMenuCategories,
  getAdminMenus,
  getAdminModifierGroups,
  getAdminOutlets,
  updateAdminMenu,
  updateAdminMenuModifierGroups,
  uploadAdminMenuImage,
  useAdminProfile,
} from '@/shared/api'
import type {
  AdminMenu,
  AdminMenuCategory,
  AdminModifierGroup,
  AdminOutlet,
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
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/shared/ui/field'
import { ImageDropzone } from '@/shared/ui/image-dropzone'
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

import {
  MenuChannelPricesCard,
  MenuOutletOverridesCard,
} from './menu-pricing-cards'

type PanelMode = 'create' | 'edit' | null

const MAX_MENU_IMAGE_BYTES = 2 * 1024 * 1024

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
    imageFile?: File | null,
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
  const [imageFile, setImageFile] = useState<File | null>(null)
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

    if (
      mode === 'create' &&
      imageFile &&
      imageFile.size > MAX_MENU_IMAGE_BYTES
    ) {
      toast.error('Ukuran foto menu maksimal 2 MB.')
      return
    }

    setIsSaving(true)
    try {
      if (mode === 'create') {
        if (!categoryId) {
          toast.error('Pilih kategori menu.')
          return
        }
        await onSave(
          {
            category_id: categoryId,
            sku: sku.trim(),
            name: name.trim(),
            description: description.trim(),
            price: parsedPrice,
            is_available: isAvailable,
            is_active: isActive,
            prep_time_min: parsedPrepTime,
          },
          imageFile,
        )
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
            ? 'Isi data dasar menu, pilih kategori, dan unggah foto menu jika tersedia.'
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
                <Field>
                  <FieldLabel>Foto menu (opsional)</FieldLabel>
                  <ImageDropzone
                    accept="image/jpeg,image/png,image/webp"
                    placeholder="Seret foto menu ke sini, atau klik untuk memilih"
                    onChange={(file) => setImageFile(file)}
                  />
                  <FieldDescription>
                    Format JPG, PNG, atau WEBP, maksimal 2 MB.
                  </FieldDescription>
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
  const [outlets, setOutlets] = useState<AdminOutlet[]>([])
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null)
  const [selectedMenu, setSelectedMenu] = useState<AdminMenu | null>(null)
  const [panelMode, setPanelMode] = useState<PanelMode>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isDeletingMenu, setIsDeletingMenu] = useState(false)
  const [confirmDeleteMenu, setConfirmDeleteMenu] = useState(false)
  const [isUploadingMenuImage, setIsUploadingMenuImage] = useState(false)
  const [isDeletingMenuImage, setIsDeletingMenuImage] = useState(false)
  const [confirmDeleteMenuImage, setConfirmDeleteMenuImage] = useState(false)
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
      const [menuList, categoryList, groupList, outletList] = await Promise.all(
        [
          getAdminMenus(page),
          getAdminMenuCategories(),
          getAdminModifierGroups(),
          getAdminOutlets().catch(() => null),
        ],
      )
      setMenus(menuList.data)
      setPage(menuList.meta.current_page)
      setLastPage(menuList.meta.last_page)
      setCategories(categoryList)
      setModifierGroups(groupList)
      if (outletList) setOutlets(outletList.data)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
        return
      }
      setLastPage(1)
      toast.error(
        error instanceof ApiError
          ? error.message
          : 'Tidak dapat memuat daftar menu.',
      )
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
  }, [handleUnauthorized, selectedMenuId])

  async function handleSave(
    payload: CreateAdminMenuPayload | UpdateAdminMenuPayload,
    imageFile?: File | null,
  ) {
    try {
      if (panelMode === 'create') {
        const createdMenu = await createAdminMenu(
          payload as CreateAdminMenuPayload,
        )
        if (imageFile) {
          if (!createdMenu.id) {
            toast.error(
              'Menu berhasil ditambahkan, tetapi ID menu tidak tersedia untuk mengunggah foto.',
            )
          } else {
            try {
              await uploadAdminMenuImage(createdMenu.id, imageFile)
              toast.success('Menu dan foto berhasil ditambahkan.')
            } catch (uploadError) {
              if (
                uploadError instanceof ApiError &&
                uploadError.status === 401
              ) {
                handleUnauthorized(uploadError.message)
                return
              }
              toast.error(
                uploadError instanceof ApiError
                  ? `Menu berhasil ditambahkan, tetapi foto gagal diunggah: ${uploadError.message}`
                  : 'Menu berhasil ditambahkan, tetapi foto gagal diunggah.',
              )
            }
          }
        } else {
          toast.success('Menu berhasil ditambahkan.')
        }
        if (createdMenu.id) {
          setSelectedMenuId(createdMenu.id)
        }
      } else if (selectedMenuId) {
        const updatePayload: UpdateAdminMenuPayload = {
          price: payload.price,
          is_available: payload.is_available,
          is_active: payload.is_active,
        }
        await updateAdminMenu(selectedMenuId, updatePayload)
        toast.success('Menu berhasil diperbarui.')
      }
      setPanelMode(null)
      await loadMenus()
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
    const menuId = selectedMenuId
    if (!menuId) return
    setIsUploadingMenuImage(true)
    let imageUrl: string | null
    try {
      const result = await uploadAdminMenuImage(menuId, file)
      imageUrl = result.image_url
      if (imageUrl !== null) {
        setMenus((current) =>
          current.map((menu) =>
            menu.id === menuId ? { ...menu, image_url: imageUrl } : menu,
          ),
        )
        setSelectedMenu((current) =>
          current?.id === menuId
            ? { ...current, image_url: imageUrl }
            : current,
        )
      }
      toast.success('Foto menu berhasil diunggah.')
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        toast.error(
          error instanceof ApiError
            ? error.message
            : 'Tidak dapat mengunggah foto menu.',
        )
      }
      setIsUploadingMenuImage(false)
      return
    }

    try {
      const [updatedMenu] = await Promise.all([
        getAdminMenu(menuId),
        loadMenus(),
      ])
      if (imageUrl !== null) {
        setMenus((current) =>
          current.map((menu) =>
            menu.id === menuId ? { ...menu, image_url: imageUrl } : menu,
          ),
        )
        setSelectedMenu({ ...updatedMenu, image_url: imageUrl })
      } else {
        setSelectedMenu(updatedMenu)
      }
    } catch (error) {
      if (imageUrl !== null) {
        setMenus((current) =>
          current.map((menu) =>
            menu.id === menuId ? { ...menu, image_url: imageUrl } : menu,
          ),
        )
        setSelectedMenu((current) =>
          current?.id === menuId
            ? { ...current, image_url: imageUrl }
            : current,
        )
      }
      toast.error(
        error instanceof ApiError
          ? `Foto tersimpan, tetapi detail menu gagal dimuat ulang: ${error.message}`
          : 'Foto tersimpan, tetapi detail menu gagal dimuat ulang.',
      )
    } finally {
      setIsUploadingMenuImage(false)
    }
  }

  async function handleDeleteMenuImage() {
    const menuId = selectedMenuId
    if (!menuId) return
    setIsDeletingMenuImage(true)
    try {
      await deleteAdminMenuImage(menuId)
      setConfirmDeleteMenuImage(false)
      setMenus((current) =>
        current.map((menu) =>
          menu.id === menuId ? { ...menu, image_url: null } : menu,
        ),
      )
      setSelectedMenu((current) =>
        current?.id === menuId ? { ...current, image_url: null } : current,
      )
      toast.success('Foto menu berhasil dihapus.')
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        toast.error(
          error instanceof ApiError
            ? error.message
            : 'Tidak dapat menghapus foto menu.',
        )
      }
      setConfirmDeleteMenuImage(false)
      setIsDeletingMenuImage(false)
      return
    }

    try {
      const [updatedMenu] = await Promise.all([
        getAdminMenu(menuId),
        loadMenus(),
      ])
      setMenus((current) =>
        current.map((menu) =>
          menu.id === menuId ? { ...menu, image_url: null } : menu,
        ),
      )
      setSelectedMenu({ ...updatedMenu, image_url: null })
    } catch (error) {
      setMenus((current) =>
        current.map((menu) =>
          menu.id === menuId ? { ...menu, image_url: null } : menu,
        ),
      )
      setSelectedMenu((current) =>
        current?.id === menuId ? { ...current, image_url: null } : current,
      )
      toast.error(
        error instanceof ApiError
          ? `Foto terhapus, tetapi detail menu gagal dimuat ulang: ${error.message}`
          : 'Foto terhapus, tetapi detail menu gagal dimuat ulang.',
      )
    } finally {
      setIsDeletingMenuImage(false)
    }
  }

  async function handleDeleteMenu() {
    if (!selectedMenuId || !selectedMenu) return
    setIsDeletingMenu(true)
    try {
      await deleteAdminMenu(selectedMenuId)
      toast.success('Menu berhasil dihapus.')
      setConfirmDeleteMenu(false)
      setConfirmDeleteMenuImage(false)
      setSelectedMenuId(null)
      setSelectedMenu(null)
      setPanelMode(null)
      if (page > 1 && menus.length === 1) {
        setPage((current) => current - 1)
      } else {
        await loadMenus()
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        toast.error(
          error instanceof ApiError
            ? error.message
            : 'Tidak dapat menghapus menu.',
        )
      }
      setConfirmDeleteMenu(false)
    } finally {
      setIsDeletingMenu(false)
    }
  }

  const selectedMenuInList = menus.find((menu) => menu.id === selectedMenuId)
  const selectedMenuImageUrl =
    selectedMenuInList?.image_url !== undefined
      ? selectedMenuInList.image_url
      : selectedMenu?.image_url
  const isMenuMutationPending =
    isDeletingMenu || isUploadingMenuImage || isDeletingMenuImage

  async function handleAttachModifiers(groupIds: string[]) {
    if (!selectedMenuId) return
    try {
      await updateAdminMenuModifierGroups(selectedMenuId, groupIds)
      const refreshed = await getAdminMenu(selectedMenuId)
      setSelectedMenu(refreshed)
      toast.success('Grup modifier menu berhasil diperbarui.')
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        toast.error(
          error instanceof ApiError
            ? error.message
            : 'Tidak dapat memperbarui grup modifier.',
        )
      }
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
          <Button
            type="button"
            onClick={() => {
              setConfirmDeleteMenu(false)
              setConfirmDeleteMenuImage(false)
              setPanelMode('create')
            }}
            disabled={panelMode === 'create' || isMenuMutationPending}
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
                    <TableHead>Foto</TableHead>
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
                      <TableCell>
                        {menu.image_url ? (
                          <img
                            src={menu.image_url}
                            alt={`Foto ${menu.name}`}
                            loading="lazy"
                            className="size-12 rounded-md object-cover"
                          />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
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
                          disabled={isMenuMutationPending}
                          onClick={() => {
                            setConfirmDeleteMenu(false)
                            setConfirmDeleteMenuImage(false)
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
                  {selectedMenuImageUrl ? (
                    <img
                      src={selectedMenuImageUrl}
                      alt={`Foto ${selectedMenu.name}`}
                      className="max-h-64 w-full rounded-md object-cover"
                    />
                  ) : null}
                  <p className="text-sm text-muted-foreground">
                    {selectedMenu.description || '-'}
                  </p>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      Waktu penyajian
                    </span>
                    <span>{selectedMenu.prep_time_min} menit</span>
                  </div>
                  {confirmDeleteMenu ? (
                    <div className="flex flex-col gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                      <p className="text-sm text-muted-foreground">
                        Hapus menu {selectedMenu.name}? Penghapusan dapat
                        ditolak server jika menu pernah dipesan.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="destructive"
                          onClick={() => void handleDeleteMenu()}
                          disabled={isMenuMutationPending}
                        >
                          <Trash2Icon data-icon="inline-start" />
                          {isDeletingMenu ? 'Menghapus...' : 'Ya, hapus menu'}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setConfirmDeleteMenu(false)}
                          disabled={isMenuMutationPending}
                        >
                          Batal
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setPanelMode('edit')}
                        disabled={isMenuMutationPending}
                      >
                        Edit Menu
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => {
                          setConfirmDeleteMenuImage(false)
                          setConfirmDeleteMenu(true)
                        }}
                        disabled={isMenuMutationPending}
                      >
                        <Trash2Icon data-icon="inline-start" />
                        Hapus Menu
                      </Button>
                    </div>
                  )}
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
                    disabled={isMenuMutationPending || confirmDeleteMenu}
                  >
                    <UploadIcon data-icon="inline-start" />
                    {isUploadingMenuImage ? 'Mengunggah...' : 'Unggah Foto'}
                  </Button>
                  {selectedMenuImageUrl ? (
                    confirmDeleteMenuImage ? (
                      <div className="flex flex-col gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                        <p className="text-sm text-muted-foreground">
                          Hapus foto menu ini? Data menu tetap tersimpan.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="destructive"
                            onClick={() => void handleDeleteMenuImage()}
                            disabled={isMenuMutationPending}
                          >
                            <Trash2Icon data-icon="inline-start" />
                            {isDeletingMenuImage
                              ? 'Menghapus foto...'
                              : 'Ya, hapus foto'}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setConfirmDeleteMenuImage(false)}
                            disabled={isMenuMutationPending}
                          >
                            Batal
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => {
                          setConfirmDeleteMenu(false)
                          setConfirmDeleteMenuImage(true)
                        }}
                        disabled={isMenuMutationPending || confirmDeleteMenu}
                      >
                        <Trash2Icon data-icon="inline-start" />
                        Hapus Foto
                      </Button>
                    )
                  ) : null}
                </CardContent>
              ) : null}
            </Card>
            {selectedMenu ? (
              <>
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
                <MenuOutletOverridesCard
                  menu={selectedMenu}
                  outlets={outlets}
                  disabled={isMenuMutationPending}
                  onMenuUpdated={setSelectedMenu}
                  onUnauthorized={handleUnauthorized}
                />
                <MenuChannelPricesCard
                  menu={selectedMenu}
                  disabled={isMenuMutationPending}
                  onMenuUpdated={setSelectedMenu}
                  onUnauthorized={handleUnauthorized}
                />
              </>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}
