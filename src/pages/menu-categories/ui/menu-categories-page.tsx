import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent, UniqueIdentifier } from '@dnd-kit/core'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVerticalIcon, PlusIcon } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'

import {
  ApiError,
  createAdminMenuCategory,
  deleteAdminMenuCategory,
  getAdminMenuCategories,
  updateAdminMenuCategory,
  updateAdminMenuCategoryOrder,
  useAdminProfile,
} from '@/shared/api'
import type {
  AdminMenuCategory,
  CreateAdminMenuCategoryPayload,
  UpdateAdminMenuCategoryPayload,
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
import { FieldGroup } from '@/shared/ui/field'
import { useAppForm } from '@/shared/ui/form'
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

function showCategoryError(error: unknown, fallback: string) {
  toast.error(error instanceof ApiError ? error.message : fallback)
}

function SortableCategoryRow({
  category,
  isSelected,
  isDisabled,
  onSelect,
}: {
  category: AdminMenuCategory
  isSelected: boolean
  isDisabled: boolean
  onSelect: () => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id, disabled: isDisabled })

  return (
    <TableRow
      ref={setNodeRef}
      data-selected={isSelected}
      data-dragging={isDragging}
      className="relative z-0 data-[dragging=true]:z-10 data-[dragging=true]:opacity-70 data-[selected=true]:bg-muted"
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
    >
      <TableCell className="w-10 px-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Ubah urutan kategori ${category.name}`}
          disabled={isDisabled}
          {...attributes}
          {...listeners}
        >
          <GripVerticalIcon />
        </Button>
      </TableCell>
      <TableCell className="font-medium">{category.sort_order}</TableCell>
      <TableCell>
        <div className="flex min-w-32 flex-col">
          <span className="font-medium">{category.name}</span>
          {category.description ? (
            <span className="max-w-64 truncate text-xs text-muted-foreground">
              {category.description}
            </span>
          ) : null}
        </div>
      </TableCell>
      <TableCell>{category.menus_count}</TableCell>
      <TableCell>
        <Badge variant={category.is_active ? 'default' : 'secondary'}>
          {category.is_active ? 'Aktif' : 'Nonaktif'}
        </Badge>
      </TableCell>
      <TableCell className="text-right">
        <Button type="button" size="sm" onClick={onSelect}>
          Detail
        </Button>
      </TableCell>
    </TableRow>
  )
}

function CategoryForm({
  mode,
  category,
  onCancel,
  onCreate,
  onUpdate,
}: {
  mode: Exclude<PanelMode, null>
  category?: AdminMenuCategory
  onCancel: () => void
  onCreate: (payload: CreateAdminMenuCategoryPayload) => Promise<void>
  onUpdate: (payload: UpdateAdminMenuCategoryPayload) => Promise<void>
}) {
  const form = useAppForm({
    defaultValues: {
      name: category?.name ?? '',
      description: category?.description ?? '',
      is_active: category?.is_active ?? true,
    },
    onSubmit: async ({ value }) => {
      if (mode === 'create') {
        await onCreate({
          name: value.name.trim(),
          description: value.description.trim(),
          is_active: value.is_active,
        })
        return
      }

      await onUpdate({ name: value.name.trim() })
    },
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {mode === 'create' ? 'Tambah Kategori' : 'Edit Kategori'}
        </CardTitle>
        <CardDescription>
          {mode === 'create'
            ? 'Buat kategori untuk mengelompokkan menu.'
            : 'Perbarui nama kategori. Gunakan drag-and-drop untuk mengubah urutan.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
        >
          <FieldGroup>
            <form.AppField
              name="name"
              validators={{
                onChange: z.string().trim().min(1, 'Nama kategori wajib diisi'),
              }}
            >
              {(field) => (
                <field.Input
                  label="Nama Kategori"
                  placeholder="Makanan Utama"
                  required
                />
              )}
            </form.AppField>

            {mode === 'create' ? (
              <>
                <form.AppField name="description">
                  {(field) => (
                    <field.TextArea
                      label="Deskripsi"
                      placeholder="Keterangan singkat kategori"
                    />
                  )}
                </form.AppField>
                <form.AppField name="is_active">
                  {(field) => (
                    <field.CheckBox
                      label="Kategori aktif"
                      description="Kategori aktif dapat dipilih untuk menu."
                    />
                  )}
                </form.AppField>
              </>
            ) : null}
          </FieldGroup>
          <div className="mt-6 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onCancel}>
              Batal
            </Button>
            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => (
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Menyimpan...' : 'Simpan'}
                </Button>
              )}
            </form.Subscribe>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

function CategoryDetails({
  category,
  onEdit,
  onDelete,
  isDeleting,
  isConfirmingDelete,
  onConfirmDelete,
  onCancelDelete,
}: {
  category: AdminMenuCategory | null
  onEdit: () => void
  onDelete: () => void
  isDeleting: boolean
  isConfirmingDelete: boolean
  onConfirmDelete: () => void
  onCancelDelete: () => void
}) {
  if (!category) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Detail Kategori</CardTitle>
          <CardDescription>
            Pilih kategori dari daftar untuk melihat atau mengubah namanya.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle>{category.name}</CardTitle>
            <CardDescription>
              Urutan kategori: {category.sort_order}
            </CardDescription>
          </div>
          <Badge variant={category.is_active ? 'default' : 'secondary'}>
            {category.is_active ? 'Aktif' : 'Nonaktif'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <dl className="grid gap-4 text-sm">
          <div>
            <dt className="text-muted-foreground">Deskripsi</dt>
            <dd className="mt-1 whitespace-pre-wrap">
              {category.description || '-'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Jumlah Menu</dt>
            <dd className="mt-1">{category.menus_count}</dd>
          </div>
        </dl>
        <div className="flex flex-col gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onEdit}
            disabled={isDeleting}
          >
            Edit Kategori
          </Button>
          {isConfirmingDelete ? (
            <div className="flex flex-col gap-2 rounded-lg border border-destructive/30 p-3">
              <p className="text-sm text-muted-foreground">
                Menu di kategori ini akan tetap ada tanpa kategori.
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  onClick={onDelete}
                  disabled={isDeleting}
                >
                  {isDeleting ? 'Menghapus...' : 'Ya, hapus kategori'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onCancelDelete}
                  disabled={isDeleting}
                >
                  Batal
                </Button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              variant="destructive"
              onClick={onConfirmDelete}
              disabled={isDeleting}
            >
              Hapus Kategori
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export function MenuCategoriesPage() {
  const navigate = useNavigate()
  const { setProfile } = useAdminProfile()
  const sortableId = useId()
  const [categories, setCategories] = useState<AdminMenuCategory[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  )
  const [panelMode, setPanelMode] = useState<PanelMode>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSavingOrder, setIsSavingOrder] = useState(false)
  const [isDeletingCategory, setIsDeletingCategory] = useState(false)
  const [isConfirmingDeleteCategory, setIsConfirmingDeleteCategory] =
    useState(false)
  const [hasError, setHasError] = useState(false)

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 5 },
    }),
    useSensor(KeyboardSensor),
  )

  const categoryIds = useMemo<UniqueIdentifier[]>(
    () => categories.map((category) => category.id),
    [categories],
  )

  const selectedCategory =
    categories.find((category) => category.id === selectedCategoryId) ?? null

  const handleUnauthorized = useCallback(
    (message: string) => {
      setProfile(null)
      toast.error(message)
      void navigate({ to: '/', replace: true })
    },
    [navigate, setProfile],
  )

  const loadCategories = useCallback(async () => {
    setIsLoading(true)
    setHasError(false)
    try {
      const next = await getAdminMenuCategories()
      setCategories(next)
      setSelectedCategoryId((current) =>
        current && next.some((category) => category.id === current)
          ? current
          : null,
      )
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        showCategoryError(error, 'Tidak dapat memuat kategori menu.')
      }
      setHasError(true)
    } finally {
      setIsLoading(false)
    }
  }, [handleUnauthorized])

  useEffect(() => {
    void loadCategories()
  }, [loadCategories])

  function handleSelectCategory(id: string) {
    setPanelMode(null)
    setIsConfirmingDeleteCategory(false)
    setSelectedCategoryId(id)
  }

  async function handleCreateCategory(payload: CreateAdminMenuCategoryPayload) {
    try {
      await createAdminMenuCategory(payload)
      setPanelMode(null)
      toast.success('Kategori menu berhasil ditambahkan.')
      await loadCategories()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        showCategoryError(error, 'Tidak dapat menambahkan kategori menu.')
      }
    }
  }

  async function handleUpdateCategory(payload: UpdateAdminMenuCategoryPayload) {
    if (!selectedCategory) return
    try {
      await updateAdminMenuCategory(selectedCategory.id, payload)
      setPanelMode(null)
      toast.success('Kategori menu berhasil diperbarui.')
      await loadCategories()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        showCategoryError(error, 'Tidak dapat memperbarui kategori menu.')
      }
    }
  }

  async function handleDeleteCategory() {
    if (!selectedCategory) return
    setIsDeletingCategory(true)
    try {
      await deleteAdminMenuCategory(selectedCategory.id)
      toast.success('Kategori menu berhasil dihapus.')
      setSelectedCategoryId(null)
      setIsConfirmingDeleteCategory(false)
      await loadCategories()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        showCategoryError(error, 'Tidak dapat menghapus kategori menu.')
      }
    } finally {
      setIsDeletingCategory(false)
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id || isSavingOrder || isDeletingCategory)
      return

    const oldIndex = categories.findIndex(
      (category) => category.id === active.id,
    )
    const newIndex = categories.findIndex((category) => category.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return

    const previousOrder = categories
    const nextOrder = arrayMove(categories, oldIndex, newIndex).map(
      (category, index) => ({ ...category, sort_order: index + 1 }),
    )
    setCategories(nextOrder)
    setIsSavingOrder(true)
    try {
      await updateAdminMenuCategoryOrder(
        nextOrder.map((category) => category.id),
      )
      toast.success('Urutan kategori berhasil disimpan.')
      await loadCategories()
    } catch (error) {
      setCategories(previousOrder)
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error.message)
      } else {
        showCategoryError(error, 'Tidak dapat menyimpan urutan kategori.')
      }
    } finally {
      setIsSavingOrder(false)
    }
  }

  const activeCount = categories.filter((category) => category.is_active).length
  const menuCount = categories.reduce(
    (total, category) => total + category.menus_count,
    0,
  )

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Kategori Menu
          </h2>
          <p className="text-sm text-muted-foreground">
            Buat kategori, atur urutannya, dan lihat jumlah menu di dalamnya.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setPanelMode('create')}
          disabled={panelMode === 'create'}
        >
          <PlusIcon data-icon="inline-start" />
          Tambah Kategori
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card size="sm">
          <CardHeader>
            <CardDescription>Total Kategori</CardDescription>
            <CardTitle className="text-2xl">
              {isLoading ? '—' : categories.length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Kategori Aktif</CardDescription>
            <CardTitle className="text-2xl">
              {isLoading ? '—' : activeCount}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Menu dalam Kategori</CardDescription>
            <CardTitle className="text-2xl">
              {isLoading ? '—' : menuCount}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(20rem,0.7fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Daftar Kategori</CardTitle>
            <CardDescription>
              Tarik ikon pegangan untuk mengubah urutan kategori.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : hasError ? (
              <div className="flex flex-col items-start gap-3">
                <p className="text-sm text-muted-foreground">
                  Daftar kategori gagal dimuat.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void loadCategories()}
                >
                  Coba Lagi
                </Button>
              </div>
            ) : categories.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Belum ada kategori menu.
              </p>
            ) : (
              <DndContext
                id={sortableId}
                sensors={sensors}
                collisionDetection={closestCenter}
                modifiers={[restrictToVerticalAxis]}
                onDragEnd={(event) => void handleDragEnd(event)}
              >
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead aria-label="Urutkan" />
                      <TableHead>Urutan</TableHead>
                      <TableHead>Nama Kategori</TableHead>
                      <TableHead>Jumlah Menu</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <SortableContext
                      items={categoryIds}
                      strategy={verticalListSortingStrategy}
                    >
                      {categories.map((category) => (
                        <SortableCategoryRow
                          key={category.id}
                          category={category}
                          isSelected={category.id === selectedCategoryId}
                          isDisabled={
                            isSavingOrder || isLoading || isDeletingCategory
                          }
                          onSelect={() =>
                            void handleSelectCategory(category.id)
                          }
                        />
                      ))}
                    </SortableContext>
                  </TableBody>
                </Table>
              </DndContext>
            )}
          </CardContent>
        </Card>

        {panelMode === 'create' ? (
          <CategoryForm
            key="create"
            mode="create"
            onCancel={() => setPanelMode(null)}
            onCreate={handleCreateCategory}
            onUpdate={handleUpdateCategory}
          />
        ) : panelMode === 'edit' && selectedCategory ? (
          <CategoryForm
            key={selectedCategory.id}
            mode="edit"
            category={selectedCategory}
            onCancel={() => setPanelMode(null)}
            onCreate={handleCreateCategory}
            onUpdate={handleUpdateCategory}
          />
        ) : (
          <CategoryDetails
            category={selectedCategory}
            onEdit={() => setPanelMode('edit')}
            onDelete={() => void handleDeleteCategory()}
            isDeleting={isDeletingCategory}
            isConfirmingDelete={isConfirmingDeleteCategory}
            onConfirmDelete={() => setIsConfirmingDeleteCategory(true)}
            onCancelDelete={() => setIsConfirmingDeleteCategory(false)}
          />
        )}
      </div>
    </div>
  )
}
