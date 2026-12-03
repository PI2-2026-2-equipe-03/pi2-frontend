import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2, Save, Upload } from 'lucide-react'
import type React from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'

import { AvatarCropDialog } from '@/components/avatar-crop-dialog'
import { AvatarUsuario } from '@/components/avatar-usuario'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { env } from '@/env'
import { queryKeys } from '@/lib/api/queries'
import { uploadImage } from '@/lib/api/uploads'
import { authClient } from '@/lib/auth/client'
import { hideForbidden } from '@/lib/auth/forbidden-signal'
import { getMockSession, saveMockSession } from '@/lib/auth/session'
import { getApiErrorMessage } from '@/lib/errors'
import { type PerfilInput, perfilSchema } from '@/lib/schemas/perfil-schema'
import { cn } from '@/lib/utils'

const MAX_FILE_SIZE = 5 * 1024 * 1024
const ACCEPTED_TYPES = 'image/png,image/jpeg,image/webp'

type ProfileEditCardProps = {
  userId: string
  name: string
  email: string
  role: 'ADM' | 'CLI' | 'USR'
  imageUrl: string | null
}

// name + photo form, the account-data card. saving is explicit, and the submit
// stays disabled while the photo upload is in flight: the form owns the upload
// state here, so it cannot be lost between the picker and the save
export function ProfileEditCard({
  userId,
  name,
  email,
  role,
  imageUrl,
}: ProfileEditCardProps) {
  const queryClient = useQueryClient()
  const [photoUrl, setPhotoUrl] = useState<string | null>(imageUrl)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  // the file picked for cropping, kept here so the dialog can open on selection
  const [cropFile, setCropFile] = useState<File | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const objectUrlRef = useRef<string | null>(null)

  // the persisted url comes from the session, which may refresh underneath:
  // follow it until this card has an upload of its own
  useEffect(() => {
    setPhotoUrl(imageUrl)
  }, [imageUrl])

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
        objectUrlRef.current = null
      }
    }
  }, [])

  const form = useForm<PerfilInput>({
    resolver: zodResolver(perfilSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: { name },
  })

  // reset the form when the loaded user changes (a save also refreshes /me)
  useEffect(() => {
    form.reset({ name })
  }, [name, form])

  const mutation = useMutation({
    mutationFn: async (values: PerfilInput) => {
      if (env.VITE_USE_MOCKS) {
        // mock mode: no real backend call, just delay and return success
        await new Promise((resolve) => setTimeout(resolve, 400))
        return { data: { name: values.name, image: photoUrl } }
      }
      // written against the documented contract: { name, image }. the answer is
      // not trusted for its shape, see the reload below
      const response = await authClient.updateUser({
        name: values.name,
        image: photoUrl,
      })
      return response
    },
    onSuccess: async () => {
      // never trust an unconfirmed response shape: re-read the session and /me
      // so the header falls back to the server instead of the body
      if (!env.VITE_USE_MOCKS) {
        await authClient.getSession()
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.me })
    },
  })

  const uploadFile = useCallback(async (file: File) => {
    setIsUploading(true)
    setUploadError(null)
    try {
      const { data } = await uploadImage(file, 'avatar')
      // the mock returns a blob url from this tab; revoking a real bucket url
      // would break the image, so only object urls are cleaned up
      if (photoUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(photoUrl)
        objectUrlRef.current = null
      }
      setPhotoUrl(data.url)
    } catch (error) {
      hideForbidden()
      setUploadError(
        getApiErrorMessage(error, 'Erro ao enviar a foto. Tente novamente.'),
      )
    } finally {
      setIsUploading(false)
    }
    // photoUrl is read only for the revoke above, not for the request itself
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // the same file may be picked again after a cancel: clear the input
    event.target.value = ''
    if (!file) return

    if (file.size > MAX_FILE_SIZE) {
      setUploadError('A imagem precisa ter até 5MB. Escolha um arquivo menor.')
      return
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setUploadError('Formato não suportado. Use PNG, JPG ou WebP.')
      return
    }
    setCropFile(file)
  }

  async function handleCropConfirm(file: File) {
    setCropFile(null)
    await uploadFile(file)
  }

  function handleCropCancel() {
    setCropFile(null)
  }

  async function onSubmit(values: PerfilInput) {
    setFormError(null)
    try {
      await mutation.mutateAsync(values)
      // mock mode keeps the session in localStorage: writing the photo there is
      // what makes the page reload with the image in place
      const mock = getMockSession()
      if (mock) {
        saveMockSession({
          ...mock,
          name: values.name,
          image: photoUrl,
          role,
        })
      }
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Não foi possível salvar o perfil.'))
    }
  }

  const isBusy = mutation.isPending || isUploading

  return (
    <>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="grid gap-5"
          aria-label="Formulário de edição de perfil"
        >
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-4">
            <AvatarUsuario
              usuario={{ id: userId, name, email, role }}
              imageUrl={photoUrl}
              className="size-16 md:size-20"
              alt="Sua foto de perfil"
            />

            <div className="grid w-full gap-2">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome</FormLabel>
                    <FormControl>
                      <Input
                        autoComplete="name"
                        maxLength={150}
                        placeholder="Como você quer ser chamado"
                        disabled={isBusy}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          {/* photo picker: the crop is a dialog opened from here, and the
              upload is this form's own, never a nested component's */}
          <div className="grid gap-2">
            <span className="text-sm font-medium">Foto de perfil</span>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_TYPES}
                onChange={handleFileChange}
                className="sr-only"
                id="perfil-foto"
                disabled={isBusy}
                aria-label="Escolher foto de perfil"
              />
              <Button
                type="button"
                variant="outline"
                disabled={isBusy}
                onClick={() => fileInputRef.current?.click()}
                className={cn(isUploading && 'pointer-events-none')}
                aria-busy={isUploading}
              >
                {isUploading ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <Upload />
                )}
                {isUploading ? 'Enviando foto…' : 'Escolher foto'}
              </Button>
              {photoUrl && !isUploading ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setPhotoUrl(null)}
                  disabled={isBusy}
                >
                  Remover foto
                </Button>
              ) : null}
            </div>
            <p className="text-muted-foreground text-xs">
              A foto é recortada em quadrado. PNG, JPG ou WebP • até 5MB.
            </p>
            {uploadError ? (
              <p role="alert" className="text-destructive text-sm">
                {uploadError}
              </p>
            ) : null}
          </div>

          {formError ? (
            <p role="alert" className="text-destructive text-sm">
              {formError}
            </p>
          ) : null}

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="brand"
              disabled={isBusy}
              aria-busy={isBusy}
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="animate-spin" />
                  Salvando…
                </>
              ) : (
                <>
                  <Save />
                  Salvar
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>

      <AvatarCropDialog
        open={cropFile !== null}
        imageFile={cropFile}
        onCrop={(file) => void handleCropConfirm(file)}
        onCancel={handleCropCancel}
      />
    </>
  )
}