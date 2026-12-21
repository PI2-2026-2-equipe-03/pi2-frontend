import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Mail, Phone, User } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { PasswordInput } from '@/components/password-input'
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
import { registerUser } from '@/lib/api/auth'
import { toApiAuthError } from '@/lib/errors'
import { formatPhone, stripPhone } from '@/lib/forms/phone-mask'
import { type SignUpInput, signUpSchema } from '@/lib/schemas/sign-up-schema'
import { cn } from '@/lib/utils'
import { AuthCard, authSubmitClasses } from '@/pages/auth/components/auth-card'
import { PasswordRequirements } from '@/pages/auth/components/password-requirements'
import { SessionCheckFallback } from '@/pages/auth/components/session-check-fallback'
import {
  getRequestedPath,
  homePathAfterSignIn,
  performSignIn,
} from '@/pages/auth/sign-in-flow'
import { useRedirectIfSignedIn } from '@/pages/auth/use-redirect-if-signed-in'

async function performSignUp(input: SignUpInput): Promise<void> {
  await registerUser({
    name: input.fullName,
    email: input.email,
    phone: stripPhone(input.phone),
    password: input.password,
    confirmPassword: input.confirmPassword,
  })
}

// min-w-0 lets a cell shrink past the intrinsic width of its input: without it
// the two columns refuse to fit the 448px card and the row overflows
const fieldClasses = 'min-w-0'
const fullWidthClasses = 'min-w-0 @min-[34rem]:col-span-2'

export function SignUp() {
  // already signed in: leave for the app before showing any form
  const checkingSession = useRedirectIfSignedIn()
  const location = useLocation()
  const navigate = useNavigate()

  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    // onTouched: só mostra erro depois do primeiro blur; a partir daí
    // revalida a cada tecla. padrão UX moderno (menos agressivo que onChange
    // from zero mas ainda assim reativo).
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  })

  const password = useWatch({ control: form.control, name: 'password' })
  const confirmPassword = useWatch({
    control: form.control,
    name: 'confirmPassword',
  })

  const signUpMutation = useMutation({
    mutationFn: performSignUp,
  })

  async function onSubmit(data: SignUpInput) {
    try {
      const request = signUpMutation.mutateAsync(data)
      void toast.promise(request, {
        loading: 'Criando conta…',
        success: 'Conta criada com sucesso',
      })
      await request
    } catch (error) {
      const authError = toApiAuthError(error, 'Não foi possível criar a conta')
      const field =
        authError.field === 'email' ||
        authError.field === 'password' ||
        authError.field === 'phone'
          ? authError.field
          : 'root'
      form.setError(field, { message: authError.message })
      return
    }

    // the account is already usable (no e-mail check), so sign it in instead
    // of sending the user to retype what they just typed
    // signup não tem checkbox "Lembrar de mim" → assume que o usuário quer sessão persistente
    try {
      await performSignIn({
        email: data.email,
        password: data.password,
        rememberMe: true,
      })
      const requestedPath = getRequestedPath(location.state)

      navigate(requestedPath ?? (await homePathAfterSignIn()), {
        replace: true,
      })
    } catch {
      // account exists but the automatic sign-in failed: hand the e-mail over
      navigate('/sign-in', {
        replace: true,
        state: {
          email: data.email,
          from: location.state
            ? (location.state as { from?: unknown }).from
            : undefined,
        },
      })
    }
  }

  // formState covers the automatic sign-in that follows the request
  const isSubmitting = signUpMutation.isPending || form.formState.isSubmitting

  if (checkingSession) return <SessionCheckFallback />

  return (
    <AuthCard className="max-w-xl">
      <div className="mb-6 space-y-1">
        <h1 className="text-tg-brand-text text-2xl font-bold">Criar conta</h1>
        <p className="text-muted-foreground text-sm">
          Cadastre-se para baixar os replays da arena.
        </p>
      </div>

      <Form {...form}>
        {/* two columns when the layout column is 34rem wide (container query,
        not viewport: at 768px the column is narrower than at 640px). stacked,
        the five fields plus the rule list pushed "Criar conta" past the 656px
        the form column has at 1366x768. the dom stays in reading order so tab still goes name -> email ->
        phone -> password -> confirm. rows stretch, so an error under one of a
        pair grows its cell downwards without nudging the field beside it. */}
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="grid grid-cols-1 gap-5 @min-[34rem]:grid-cols-2"
          aria-label="Formulário de criação de conta"
        >
          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem className={fullWidthClasses}>
                <FormLabel>Nome completo</FormLabel>
                <div className="relative">
                  <User
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                    aria-hidden
                  />
                  <FormControl>
                    <Input
                      type="text"
                      autoComplete="name"
                      placeholder="Seu nome completo"
                      className="pl-9"
                      {...field}
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem className={fieldClasses}>
                <FormLabel>E-mail</FormLabel>
                <div className="relative">
                  <Mail
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                    aria-hidden
                  />
                  <FormControl>
                    <Input
                      type="email"
                      autoComplete="email"
                      placeholder="voce@arena.com"
                      className="pl-9"
                      {...field}
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem className={fieldClasses}>
                <FormLabel>Telefone</FormLabel>
                <div className="relative">
                  <Phone
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                    aria-hidden
                  />
                  <FormControl>
                    <Input
                      type="tel"
                      autoComplete="tel"
                      inputMode="numeric"
                      placeholder="(00) 00000-0000"
                      className="pl-9"
                      name={field.name}
                      ref={field.ref}
                      value={field.value}
                      onBlur={field.onBlur}
                      onChange={(event) =>
                        field.onChange(formatPhone(event.target.value))
                      }
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem className={fieldClasses}>
                <FormLabel>Senha</FormLabel>
                <FormControl>
                  <PasswordInput
                    autoComplete="new-password"
                    placeholder="••••••••"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem className={fieldClasses}>
                <FormLabel>Confirmar senha</FormLabel>
                <FormControl>
                  <PasswordInput
                    autoComplete="new-password"
                    placeholder="••••••••"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* feedback visual dos requisitos de senha, atualizado em tempo real */}
          {/* the list answers for both password fields, so it spans the row
          below them instead of living inside one column */}
          <div className={fullWidthClasses}>
            <PasswordRequirements
              password={password}
              confirmPassword={confirmPassword}
            />
          </div>

          {form.formState.errors.root?.message ? (
            <p
              role="alert"
              className={cn('text-destructive text-sm', fullWidthClasses)}
            >
              {form.formState.errors.root.message}
            </p>
          ) : null}

          <Button
            type="submit"
            variant="brand"
            loading={isSubmitting}
            className={cn(authSubmitClasses, '@min-[34rem]:col-span-2')}
          >
            {isSubmitting ? 'Criando conta…' : 'Criar conta'}
          </Button>

          <p
            className={cn(
              'text-muted-foreground text-center text-sm',
              fullWidthClasses,
            )}
          >
            Já possui uma conta?{' '}
            <Link
              to="/sign-in"
              state={location.state}
              className="text-primary focus-visible:ring-ring/70 touch-hitbox relative rounded-sm font-medium hover:underline focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              Entrar
            </Link>
          </p>
        </form>
      </Form>
    </AuthCard>
  )
}
