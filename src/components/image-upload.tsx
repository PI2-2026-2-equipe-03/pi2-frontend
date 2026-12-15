import { AlertTriangle, RefreshCw, Upload, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import * as React from 'react'

import { RepetecoLoader } from '@/components/repeteco-loader'
import { Button } from '@/components/ui/button'
import { type UploadContext, uploadImage } from '@/lib/api/uploads'
import { hideForbidden } from '@/lib/auth/forbidden-signal'
import {
  getApiErrorMessage,
  UPLOAD_TOO_LARGE_MESSAGE,
  UPLOAD_UNSUPPORTED_MESSAGE,
} from '@/lib/errors'
import { cn } from '@/lib/utils'

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const ERROR_TIMEOUT = 3000

type ImageUploadProps = {
  context: UploadContext
  value: string | null
  /** `key` é a chave no storage; só vem num upload novo (null ao remover) */
  onChange: (url: string | null, key?: string) => void
  label?: string
  disabled?: boolean
  /** fires when a file starts and stops uploading, so the form can block submit */
  onUploadingChange?: (isUploading: boolean) => void
}

// public surface for consumers:
// { context: UploadContext, value: string | null, onChange: (url: string | null, key?: string) => void }
export function ImageUpload({
  context,
  value,
  onChange,
  label = 'Imagem',
  disabled = false,
  onUploadingChange,
}: ImageUploadProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(value)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDragActive, setIsDragActive] = useState(false)
  const [lastFile, setLastFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const objectUrlRef = useRef<string | null>(null)
  const uploadIdRef = useRef(0)

  // cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
        objectUrlRef.current = null
      }
    }
  }, [])

  const clearPreview = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
    setPreviewUrl(null)
    setLastFile(null)
    onChange(null)
    setError(null)
  }, [onChange])

  const validateFile = (file: File): string | null => {
    if (file.size > MAX_FILE_SIZE) {
      return UPLOAD_TOO_LARGE_MESSAGE
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      return UPLOAD_UNSUPPORTED_MESSAGE
    }
    return null
  }

  const handleFileSelect = useCallback(
    async (file: File) => {
      const validationError = validateFile(file)
      if (validationError) {
        setError(validationError)
        return
      }

      // create local preview immediately
      const localUrl = URL.createObjectURL(file)
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
      }
      objectUrlRef.current = localUrl
      setPreviewUrl(localUrl)
      setLastFile(file)
      setError(null)
      setIsUploading(true)

      // increment upload id to cancel any stale in-flight requests
      const currentUploadId = ++uploadIdRef.current

      try {
        const response = await uploadImage(file, context)
        // ignore response if a newer upload started
        if (currentUploadId !== uploadIdRef.current) return

        const { url: serverUrl, key } = response.data

        // replace local preview with server URL
        if (objectUrlRef.current) {
          URL.revokeObjectURL(objectUrlRef.current)
          objectUrlRef.current = null
        }
        setPreviewUrl(serverUrl)
        setLastFile(null)
        onChange(serverUrl, key)
      } catch (err) {
        // ignore error if a newer upload started
        if (currentUploadId !== uploadIdRef.current) return

        // hide global 403 modal if it was triggered
        hideForbidden()

        const message = getApiErrorMessage(
          err,
          'Erro ao enviar imagem. Tente novamente.',
        )
        setError(message)
        // keep local preview on error so user can retry
        // previewUrl stays as the local object URL
      } finally {
        if (currentUploadId === uploadIdRef.current) {
          setIsUploading(false)
        }
      }
    },
    [context, onChange],
  )

  // o aviso some sozinho; um envio que falhou não pode continuar no preview,
  // senão parece que a imagem foi salva
  useEffect(() => {
    if (!error || isUploading) return

    const timeout = setTimeout(() => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
        objectUrlRef.current = null
      }
      setPreviewUrl(value)
      setLastFile(null)
      setError(null)
    }, ERROR_TIMEOUT)

    return () => clearTimeout(timeout)
  }, [error, isUploading, value])

  const handleRetry = useCallback(() => {
    if (lastFile) {
      handleFileSelect(lastFile)
    }
  }, [lastFile, handleFileSelect])

  const handleDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      if (!disabled) setIsDragActive(true)
    },
    [disabled],
  )

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(false)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragActive(false)

      if (disabled) return

      const file = e.dataTransfer.files[0]
      if (file) handleFileSelect(file)
    },
    [disabled, handleFileSelect],
  )

  const handleClick = useCallback(() => {
    if (!disabled) fileInputRef.current?.click()
  }, [disabled])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      // teclas nos botões internos são deles, não da área de upload
      if (e.target !== e.currentTarget) return
      if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
        e.preventDefault()
        fileInputRef.current?.click()
      }
    },
    [disabled],
  )

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) handleFileSelect(file)
      // reset input so same file can be selected again
      e.target.value = ''
    },
    [handleFileSelect],
  )

  // mirror the internal state to the parent; a ref keeps an inline callback
  // from re-firing the effect on every render
  const onUploadingChangeRef = useRef(onUploadingChange)
  useEffect(() => {
    onUploadingChangeRef.current = onUploadingChange
  })
  useEffect(() => {
    onUploadingChangeRef.current?.(isUploading)
    return () => onUploadingChangeRef.current?.(false)
  }, [isUploading])

  // string vazia também é "sem imagem" (formulário de patrocinador)
  const hasImage = Boolean(previewUrl)

  return (
    <div className="w-full">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleInputChange}
        className="sr-only"
        id={`image-upload-${context}`}
        disabled={disabled || isUploading}
        aria-label={label}
      />

      <div
        className={cn(
          'group relative flex flex-col items-center justify-center rounded-lg border-2 transition-colors',
          'min-h-[160px] w-full',
          'text-center',
          hasImage
            ? 'border-transparent'
            : 'border-muted-foreground/30 border-dashed',
          isDragActive && !disabled && 'border-primary bg-accent',
          disabled && 'cursor-not-allowed opacity-50',
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={disabled ? undefined : `Selecionar ${label.toLowerCase()}`}
        aria-disabled={disabled}
        aria-describedby={error ? `${context}-error` : undefined}
      >
        {hasImage ? (
          <>
            <img
              src={previewUrl!}
              alt={`${label} selecionada`}
              className="max-h-[160px] max-w-full rounded-md object-contain"
            />
            {!disabled && !isUploading && (
              // telas de toque não têm hover: nelas o botão fica fixo no canto
              <div className="absolute inset-0 flex items-center justify-center rounded-md bg-black/30 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 has-focus-visible:opacity-100 [@media(hover:none)]:items-start [@media(hover:none)]:justify-end [@media(hover:none)]:bg-transparent [@media(hover:none)]:p-2 [@media(hover:none)]:opacity-100">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation()
                    clearPreview()
                  }}
                  className="bg-white/90 text-neutral-900 shadow-sm hover:bg-white hover:text-neutral-900 dark:hover:bg-white"
                  aria-label={`Remover ${label.toLowerCase()}`}
                >
                  <X className="size-4" />
                </Button>
              </div>
            )}
          </>
        ) : (
          <>
            <Upload
              className="text-muted-foreground size-12"
              aria-hidden="true"
            />
            <p className="text-muted-foreground mt-2 text-sm">
              Clique ou arraste para selecionar {label.toLowerCase()}
            </p>
            <p className="text-muted-foreground/70 text-xs">
              PNG, JPG ou WebP • até 5MB
            </p>
          </>
        )}

        {isUploading && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center rounded-lg bg-black/60 backdrop-blur-sm"
            role="status"
            aria-live="polite"
            aria-label="Enviando imagem para o servidor"
          >
            <RepetecoLoader label="Enviando" className="size-8 text-white" />
            <span className="mt-2 text-sm font-medium text-white">
              Enviando imagem…
            </span>
          </div>
        )}

        {error && !isUploading && (
          <div
            id={`${context}-error`}
            className="bg-destructive/90 absolute inset-0 flex flex-col items-center justify-center rounded-lg p-4 text-white backdrop-blur-sm"
            role="alert"
            aria-live="assertive"
          >
            <AlertTriangle className="mb-2 size-8" aria-hidden="true" />
            <p className="mb-3 text-center text-sm">{error}</p>
            {lastFile && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="border-white/30 text-white hover:bg-white/20"
                onClick={(e) => {
                  e.stopPropagation()
                  handleRetry()
                }}
              >
                <RefreshCw className="mr-1.5 size-4" aria-hidden="true" />
                Tentar novamente
              </Button>
            )}
          </div>
        )}
      </div>

      <label
        htmlFor={`image-upload-${context}`}
        className="sr-only"
        aria-hidden="true"
      >
        {label}
      </label>
    </div>
  )
}
