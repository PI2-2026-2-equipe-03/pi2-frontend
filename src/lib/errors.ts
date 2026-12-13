import Axios from 'axios'

// the backend always answers { error: { code, message } }; the flat shape is
// kept for the better-auth routes that are proxied as they come
type ErrorEnvelope = {
  message?: string
  code?: string
  error?: { message?: string; code?: string }
}

export type AuthFailure = {
  code?: string
  message?: string
  status?: number
  // o backend reembala os erros do Better Auth em { error: { code, message } }
  error?: { code?: string }
}

// only messages thrown as this reach the screen. everything else that is not
// an axios error is a library or a bug ("Request failed with status code 500",
// a TypeError), and the user gets the caller's portuguese fallback instead
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UserFacingError'
  }
}

export const FORBIDDEN_MESSAGE =
  'Você não possui permissão para acessar este recurso'
export const SESSION_EXPIRED_MESSAGE =
  'Sua sessão expirou. Entre novamente para continuar.'
export const SESSION_LOGGED_OUT_MESSAGE =
  'Você saiu da sua conta. Entre para acessar seus replays.'
export const SESSION_NOT_REMEMBERED_MESSAGE =
  'Sua sessão encerrou. Entre novamente para acessar seus replays.'

export type AuthField = 'email' | 'password' | 'phone' | 'root'

const NETWORK_MESSAGE =
  'Sem conexão com o servidor. Verifique sua rede e tente novamente.'
const SERVER_MESSAGE =
  'O servidor não respondeu. Tente novamente em alguns instantes.'
const TOO_MANY_ATTEMPTS_MESSAGE =
  'Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.'

export const INVALID_CREDENTIALS_MESSAGE =
  'E-mail ou senha incorretos. Confira os dados e tente de novo.'
const ACCOUNT_EXISTS_MESSAGE =
  'Este e-mail já tem cadastro. Entre na sua conta ou use outro e-mail.'

const VALIDATION_MESSAGE = 'Confira os dados informados e tente novamente.'

// upload: these two are the single owner of the texts — the mock and the
// image-upload component defer to them, so mock mode and the real api
// always read the same words on screen
export const UPLOAD_TOO_LARGE_MESSAGE =
  'A imagem precisa ter até 5MB. Escolha um arquivo menor.'
export const UPLOAD_UNSUPPORTED_MESSAGE =
  'Formato não suportado. Use PNG, JPG ou WebP.'

const AUTH_MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: INVALID_CREDENTIALS_MESSAGE,
  INVALID_PASSWORD: INVALID_CREDENTIALS_MESSAGE,
  EMAIL_NOT_VERIFIED: 'Confirme seu e-mail antes de entrar',
  USER_NOT_FOUND:
    'Não encontramos uma conta com esse e-mail. Confira o endereço ou crie uma conta.',
  USER_ALREADY_EXISTS: ACCOUNT_EXISTS_MESSAGE,
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: ACCOUNT_EXISTS_MESSAGE,
  INVALID_EMAIL: 'Confira o e-mail: ele precisa ter o formato nome@dominio.com',
  PASSWORD_TOO_SHORT: 'A senha é muito curta: use pelo menos 8 caracteres',
  PASSWORD_TOO_LONG: 'A senha é muito longa: use no máximo 72 caracteres',
  SESSION_EXPIRED: SESSION_EXPIRED_MESSAGE,
  FAILED_TO_CREATE_USER: 'Não foi possível criar a conta',
  FAILED_TO_CREATE_SESSION: 'Não foi possível iniciar a sessão',
  PHONE_ALREADY_EXISTS:
    'Este telefone já está em uso em outra conta. Informe outro número.',
  ACCOUNT_LOCKED: 'Conta bloqueada temporariamente. Aguarde 15 minutos.',
  TOKEN_EXPIRED: 'Link expirado. Solicite um novo.',
  TOKEN_INVALID: 'Link inválido. Solicite um novo.',
  TOKEN_MAX_ATTEMPTS: 'Tentativas esgotadas para este link.',
  SAME_PASSWORD: 'A nova senha não pode ser igual à anterior.',
  EMAIL_SERVICE_UNAVAILABLE:
    'Serviço de e-mail temporariamente indisponível. Tente novamente mais tarde.',
  // the backend answers these in english or with a "field: reason" line, which
  // read as noise next to the form's own pt-BR messages
  INVALID_ORIGIN: 'Não foi possível validar o acesso. Recarregue a página.',
  VALIDATION_ERROR: VALIDATION_MESSAGE,
}

const AUTH_FIELDS: Record<string, AuthField> = {
  INVALID_EMAIL_OR_PASSWORD: 'password',
  INVALID_PASSWORD: 'password',
  PASSWORD_TOO_SHORT: 'password',
  PASSWORD_TOO_LONG: 'password',
  USER_NOT_FOUND: 'email',
  USER_ALREADY_EXISTS: 'email',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'email',
  INVALID_EMAIL: 'email',
  EMAIL_NOT_VERIFIED: 'email',
  PHONE_ALREADY_EXISTS: 'phone',
  ACCOUNT_LOCKED: 'root',
  TOKEN_EXPIRED: 'root',
  TOKEN_INVALID: 'root',
  TOKEN_MAX_ATTEMPTS: 'root',
  SAME_PASSWORD: 'password',
  INVALID_ORIGIN: 'root',
  VALIDATION_ERROR: 'root',
}

// erro de auth já traduzido, carregando o campo do formulário a destacar.
export class AuthRequestError extends Error {
  readonly field?: AuthField

  constructor(message: string, field?: AuthField) {
    super(message)
    this.name = 'AuthRequestError'
    this.field = field
  }
}

function authFailureCode(failure: AuthFailure): string | undefined {
  return failure.code ?? failure.error?.code
}

// traduz a falha do authClient. mensagens não mapeadas caem no fallback do
// chamador em vez de vazar o texto em inglês da biblioteca para a tela.
export function getAuthErrorMessage(
  failure: AuthFailure,
  fallback: string,
): string {
  const code = authFailureCode(failure)
  const mapped = code ? AUTH_MESSAGES[code] : undefined
  if (mapped) return mapped
  // status ausente/zero = a request nunca chegou ao servidor
  if (!failure.status) return NETWORK_MESSAGE
  // o bloqueio por tentativas (RN-03) e o rate limit da lib chegam os dois como
  // 429 sem `code`. sem este ramo cairiam no fallback "e-mail ou senha
  // inválidos" e o usuário insistiria, estendendo o próprio bloqueio.
  if (failure.status === 429) return TOO_MANY_ATTEMPTS_MESSAGE
  if (failure.status >= 500) return SERVER_MESSAGE
  return fallback
}

export function toAuthRequestError(
  failure: AuthFailure,
  fallback: string,
): AuthRequestError {
  const code = authFailureCode(failure)
  return new AuthRequestError(
    getAuthErrorMessage(failure, fallback),
    code ? AUTH_FIELDS[code] : undefined,
  )
}

export function toApiAuthError(
  error: unknown,
  fallback: string,
): AuthRequestError {
  if (!Axios.isAxiosError<ErrorEnvelope & { code?: string }>(error)) {
    return new AuthRequestError(
      error instanceof Error && error.message.trim() ? error.message : fallback,
    )
  }

  const status = error.response?.status
  const data = error.response?.data
  const code = data?.error?.code ?? data?.code

  const mapped = code ? AUTH_MESSAGES[code] : undefined
  const field = code ? AUTH_FIELDS[code] : undefined

  if (mapped) return new AuthRequestError(mapped, field)
  if (!error.response) return new AuthRequestError(NETWORK_MESSAGE)
  if (status === 429)
    return new AuthRequestError(TOO_MANY_ATTEMPTS_MESSAGE, 'root')
  if (status === 503)
    return new AuthRequestError(
      AUTH_MESSAGES.EMAIL_SERVICE_UNAVAILABLE ?? SERVER_MESSAGE,
      'root',
    )
  if (status && status >= 500) return new AuthRequestError(SERVER_MESSAGE)
  // the register route answers 409 without telling e-mail from phone, so the
  // message names both and it lands under the form instead of one field
  if (status === 409) {
    return new AuthRequestError(
      'Já existe uma conta com este e-mail ou telefone. Entre na sua conta ou use outros dados.',
      'root',
    )
  }

  const msg = data?.message?.trim() || data?.error?.message?.trim()
  return new AuthRequestError(msg || fallback, field)
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!Axios.isAxiosError<ErrorEnvelope>(error)) {
    if (error instanceof UserFacingError && error.message.trim()) {
      return error.message
    }
    // keep the real reason where a developer can find it, out of the ui
    if (error instanceof Error) console.error(error)
    return fallback
  }

  // textos neutros de propósito: o motivo detalhado do backend não vai para a tela
  if (error.response?.status === 401) return SESSION_EXPIRED_MESSAGE
  if (error.response?.status === 403) return FORBIDDEN_MESSAGE
  // upload: arquivo acima de 5MB
  if (error.response?.status === 413) return UPLOAD_TOO_LARGE_MESSAGE
  // upload: formato não suportado (não é multipart, MIME recusado, ou não é imagem de verdade)
  if (error.response?.status === 415) return UPLOAD_UNSUPPORTED_MESSAGE

  // upload: storage unavailable (sharp not configured, bucket missing, etc.)
  if (error.response?.status === 503)
    return 'Armazenamento de imagens não configurado.'

  if (!error.response) return NETWORK_MESSAGE
  // before data.message: a 5xx body is the server's own text ("boom"), not
  // something to show a user
  if (error.response.status >= 500) return SERVER_MESSAGE

  const data = error.response.data
  // "address.zipCode: O CEP deve conter 8 dígitos" reads as a log line: the
  // form already marks the fields, so this is only the summary
  if ((data?.error?.code ?? data?.code) === 'VALIDATION_ERROR') {
    return VALIDATION_MESSAGE
  }
  if (data?.message?.trim()) return data.message
  if (data?.error?.message?.trim()) return data.error.message

  return fallback
}

// better-auth reports transport failures without a status, so only a real 401
// means "signed out"; 429, 5xx, 403 and network errors mean "could not tell"
export function isUnauthorizedFailure(
  failure: AuthFailure | null | undefined,
): boolean {
  return failure?.status === 401
}

export function isForbiddenError(error: unknown): boolean {
  return Axios.isAxiosError(error) && error.response?.status === 403
}

export function isSessionExpiredError(error: unknown): boolean {
  return Axios.isAxiosError(error) && error.response?.status === 401
}

export function isClientError(error: unknown): boolean {
  if (!Axios.isAxiosError(error) || !error.response) return false
  return error.response.status >= 400 && error.response.status < 500
}
