import { useState } from 'react'
import { ImageIcon, Trash2Icon, UploadIcon } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'

import {
  ApiError,
  deleteAdminLogo,
  updateAdminProfile,
  uploadAdminLogo,
} from '@/shared/api'
import type { AdminProfile } from '@/shared/api'
import { Button } from '@/shared/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card'
import { Field, FieldGroup } from '@/shared/ui/field'
import { useAppForm } from '@/shared/ui/form'
import { ImageDropzone } from '@/shared/ui/image-dropzone'

const businessNameValidator = z
  .string()
  .trim()
  .min(1, 'Nama bisnis wajib diisi')
const ownerNameValidator = z.string().trim().min(1, 'Nama pemilik wajib diisi')

type BusinessProfileFormValues = {
  business_name: string
  owner_name: string
  phone: string
  address: string
  city: string
  province: string
  postal_code: string
}

type BusinessProfileTabProps = {
  profile: AdminProfile
  onProfileChange: (next: AdminProfile) => void
  onRefreshProfile: () => Promise<AdminProfile>
  onUnauthorized: (message: string) => void
}

export function BusinessProfileTab({
  profile,
  onProfileChange,
  onRefreshProfile,
  onUnauthorized,
}: BusinessProfileTabProps) {
  const [selectedLogo, setSelectedLogo] = useState<File | null>(null)
  const [dropzoneKey, setDropzoneKey] = useState(0)
  const [isUploadingLogo, setIsUploadingLogo] = useState(false)
  const [isDeletingLogo, setIsDeletingLogo] = useState(false)
  const [confirmDeleteLogo, setConfirmDeleteLogo] = useState(false)

  const form = useAppForm({
    defaultValues: {
      business_name: profile.business_name,
      owner_name: profile.owner_name,
      phone: profile.phone ?? '',
      address: profile.address ?? '',
      city: profile.city ?? '',
      province: profile.province ?? '',
      postal_code: profile.postal_code ?? '',
    } satisfies BusinessProfileFormValues,
    onSubmit: async ({ value }) => {
      try {
        const updated = await updateAdminProfile({
          business_name: value.business_name.trim(),
          owner_name: value.owner_name.trim(),
          phone: value.phone.trim(),
          address: value.address.trim(),
          city: value.city.trim(),
          province: value.province.trim(),
          postal_code: value.postal_code.trim(),
        })
        onProfileChange({ ...profile, ...updated })
        toast.success('Profil bisnis berhasil disimpan.')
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
      }
    },
  })

  async function handleUploadLogo() {
    if (!selectedLogo) {
      toast.error('Pilih file gambar logo terlebih dahulu.')
      return
    }

    setIsUploadingLogo(true)
    try {
      await uploadAdminLogo(selectedLogo)
      const refreshed = await onRefreshProfile()
      onProfileChange(refreshed)
      setSelectedLogo(null)
      setDropzoneKey((prev) => prev + 1)
      toast.success('Logo bisnis berhasil diperbarui.')
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 401) {
          onUnauthorized(error.message)
          return
        }
        toast.error(error.message)
        return
      }
      toast.error('Gagal mengunggah logo. Periksa koneksi Anda.')
    } finally {
      setIsUploadingLogo(false)
    }
  }

  async function handleDeleteLogo() {
    setIsDeletingLogo(true)
    try {
      await deleteAdminLogo()
      const refreshed = await onRefreshProfile()
      onProfileChange(refreshed)
      setConfirmDeleteLogo(false)
      setSelectedLogo(null)
      setDropzoneKey((prev) => prev + 1)
      toast.success('Logo bisnis berhasil dihapus.')
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 401) {
          onUnauthorized(error.message)
          return
        }
        toast.error(error.message)
        return
      }
      toast.error('Gagal menghapus logo. Periksa koneksi Anda.')
    } finally {
      setIsDeletingLogo(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="flex flex-col gap-6 lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Informasi Bisnis</CardTitle>
            <CardDescription>
              Perbarui identitas usaha dan alamat yang tampil pada sistem dan
              struk.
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
                <div className="grid gap-4 sm:grid-cols-2">
                  <form.AppField
                    name="business_name"
                    validators={{ onChange: businessNameValidator }}
                  >
                    {(field) => (
                      <field.Input
                        label="Nama Bisnis"
                        placeholder="Resto Demo"
                        required
                      />
                    )}
                  </form.AppField>

                  <form.AppField
                    name="owner_name"
                    validators={{ onChange: ownerNameValidator }}
                  >
                    {(field) => (
                      <field.Input
                        label="Nama Pemilik"
                        placeholder="Pemilik Demo"
                        required
                      />
                    )}
                  </form.AppField>
                </div>

                <form.AppField name="phone">
                  {(field) => (
                    <field.Input
                      label="Nomor Telepon"
                      type="tel"
                      placeholder="081234567890"
                    />
                  )}
                </form.AppField>

                <form.AppField name="address">
                  {(field) => (
                    <field.TextArea
                      label="Alamat"
                      placeholder="Jl. Asia Afrika No. 10"
                    />
                  )}
                </form.AppField>

                <div className="grid gap-4 sm:grid-cols-3">
                  <form.AppField name="city">
                    {(field) => (
                      <field.Input label="Kota" placeholder="Bandung" />
                    )}
                  </form.AppField>

                  <form.AppField name="province">
                    {(field) => (
                      <field.Input label="Provinsi" placeholder="Jawa Barat" />
                    )}
                  </form.AppField>

                  <form.AppField name="postal_code">
                    {(field) => (
                      <field.Input
                        label="Kode Pos"
                        placeholder="40111"
                        numericOnly
                        maxLength={10}
                      />
                    )}
                  </form.AppField>
                </div>

                <form.Subscribe
                  selector={(state) => [state.canSubmit, state.isSubmitting]}
                >
                  {([canSubmit, isSubmitting]) => (
                    <Field className="flex flex-row justify-end">
                      <Button
                        type="submit"
                        disabled={!canSubmit || isSubmitting}
                      >
                        {isSubmitting ? 'Menyimpan...' : 'Simpan Profil'}
                      </Button>
                    </Field>
                  )}
                </form.Subscribe>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Detail Tenant</CardTitle>
            <CardDescription>
              Informasi akun bisnis yang dikelola oleh sistem (hanya baca).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Kode Mitra</dt>
                <dd className="font-medium">{profile.code}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Domain</dt>
                <dd className="font-medium">{profile.domain}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="font-medium">{profile.email ?? '-'}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">
                  Zona Waktu & Mata Uang
                </dt>
                <dd className="font-medium">
                  {profile.timezone} ({profile.currency})
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>

      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Logo Bisnis</CardTitle>
          <CardDescription>
            Format PNG, JPG, atau WEBP. Logo tampil di sidebar dan identitas
            usaha.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 p-4">
            {profile.logo_url ? (
              <img
                src={profile.logo_url}
                alt={profile.business_name}
                className="max-h-32 max-w-full rounded object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 py-4 text-muted-foreground">
                <ImageIcon className="size-8" aria-hidden="true" />
                <span className="text-xs">Belum ada logo</span>
              </div>
            )}
          </div>

          <ImageDropzone
            key={dropzoneKey}
            accept="image/jpeg,image/png,image/webp"
            placeholder="Seret gambar logo ke sini, atau klik untuk memilih"
            onChange={(file) => setSelectedLogo(file)}
          />

          <Button
            type="button"
            onClick={handleUploadLogo}
            disabled={!selectedLogo || isUploadingLogo || isDeletingLogo}
          >
            <UploadIcon data-icon="inline-start" />
            {isUploadingLogo ? 'Mengunggah...' : 'Upload Logo'}
          </Button>

          {profile.logo_url ? (
            confirmDeleteLogo ? (
              <div className="flex flex-col gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                <p className="text-xs text-muted-foreground">
                  Yakin ingin menghapus logo bisnis saat ini?
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={handleDeleteLogo}
                    disabled={isDeletingLogo}
                  >
                    {isDeletingLogo ? 'Menghapus...' : 'Ya, hapus'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmDeleteLogo(false)}
                    disabled={isDeletingLogo}
                  >
                    Batal
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmDeleteLogo(true)}
                disabled={isUploadingLogo || isDeletingLogo}
              >
                <Trash2Icon data-icon="inline-start" />
                Hapus Logo
              </Button>
            )
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
