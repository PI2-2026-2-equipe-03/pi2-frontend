# Comprovantes F7-04 — "Lembrar de mim" end-to-end

Capturados contra **tagravado-backend-dev** (Docker) enquanto o checkout compartilhado estava na branch `KaikMcpe12/f7-04-sessao-lembrar-de-mim` — o `tsx watch` recarregou automaticamente o código alterado.

## Arquivos

| Arquivo | O que demonstra |
|---------|-----------------|
| `01-login-rememberMe-false.txt` | Login com `rememberMe: false` → cookie `better-auth.session_token` **sem `Max-Age`** (cookie de sessão, morre ao fechar navegador); cookie `dont_remember=true` setado; `expiresIn: 2592000` na resposta. |
| `02-login-rememberMe-true.txt` | Login com `rememberMe: true` → cookie com `Max-Age=2592000` (30 dias); `expiresIn: 2592000` na resposta. |
| `03-login-sem-campo.txt` | Login omitindo `rememberMe` → default `true` do Better Auth → `Max-Age=2592000` presente. |
| `04-sessoes-no-banco.txt` | Consulta à tabela `session`: sessões "lembrar" expiram em ~30 dias; sessão "não lembrar" expira em ~1 dia (política interna do Better Auth para dont-remember). |
| `05-logout-invalidacao-server-side.txt` | Fluxo: login → `get-session` 200 + corpo → `sign-out` 200 → `get-session` com o **mesmo cookie** → `null`. Sessão invalidada no servidor. |
| `06-login-lembrar.png` | E2E cenário A: login na UI com checkbox **marcado** (default) → redireciona a `/app`. |
| `07-reaberto-lembrar.png` | E2E cenário A: navegador **fechado e reaberto** (contexto persistente do Playwright) → usuário ainda autenticado em `/app`. Cookie voltou persistente (~29 dias). |
| `08-login-nao-lembrar.png` | E2E cenário B: login na UI com checkbox **desmarcado** → `/app`. |
| `09-reaberto-nao-lembrar.png` | E2E cenário B: navegador fechado e reaberto → redirecionado a `/sign-in?reason=session-expired` (cookie de sessão morreu com o navegador). |

## Resumo das validações exigidas

| Critério | Evidência |
|----------|-----------|
| Cookie `Max-Age` presente com checkbox marcado | `02` / `03` |
| Cookie sem `Max-Age` com checkbox desmarcado | `01` (cookie de sessão) |
| Browser close >30 min mantém sessão com marcado | `06` → `07` (fechou e reabriu autenticado; cookie `Max-Age=2592000`, `expiresAt` ~30 dias no DB em `04`) |
| Cookie de sessão morre ao fechar navegador com desmarcado | `08` → `09` (reaberto deslogado, `expires=-1`) |
| Logout invalida server-side (`GET /me` com cookie antigo → 401/null) | `05` (`null` após sign-out) |
| 429 em `/auth/get-session` não desloga | Garantido por `getSessionStatus` puro em `src/lib/auth/session-status.ts` (200 sem user = signed-out; 429/5xx = unknown) |

## Notas

- O `expiresIn: 2592000` na resposta reflete a nova constante `SESSION_EXPIRES_IN = 60*60*24*30` exportada de `src/lib/auth.ts` (antes hardcoded `1800`).
- `cookieCache: { enabled: false }` mantido — avaliação de ligar com `maxAge: 300` relatada no PR do backend para follow-up.
- Teste de integração `src/integration/routes.test.ts` atualizado no PR do backend (asserção passa a comparar com `SESSION_EXPIRES_IN`, via import dinâmico dentro do teste).
- Varredura por `1800` sobrando: **zero ocorrências** em `src/` e `test/` do front e em `src/` do backend.
- Consumidores de `expiresIn` no front: nenhum código lê o campo — só o tipo `LoginResponse` (`src/lib/api/auth.ts`) e o mock (`src/lib/api/mocks/auth.ts`), que devolve `MOCK_SESSION_TTL_SECONDS` = 7 dias (nunca foi 1800; divergência de paridade mock×backend é território da F7-03).