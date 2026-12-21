# KT: telas, rotas e requisitos do frontend

Mapa de cada tela do **pi2-frontend** com as rotas do backend que ela consome, os perfis que a acessam
e o requisito funcional que atende. Atende a issue F6-05 (#111). Complementa
[`frontend-arquitetura.md`](frontend-arquitetura.md), que explica *como* a camada de API funciona.

|                      |                                                                                                       |
| -------------------- | ----------------------------------------------------------------------------------------------------- |
| **Estado do código** | `main` em `7a4bfa0` (06/12/2026)                                                                      |
| **Fonte da verdade** | o código: `src/routes.tsx` (rotas e perfis), `src/lib/api/*.ts` (endpoints), `src/lib/api/queries.ts` |
| **Perfis**           | `USR` (usuário), `CLI` (gestor de arena), `ADM` (administrador)                                       |
| **Validação**        | acesso por perfil auditado contra o seed final em [`docs/prints/f6-04/auditoria.md`](https://github.com/PI2-2026-2-equipe-03/pi2-frontend/blob/c0777be/docs/prints/f6-04/auditoria.md) (F6-04)            |

Todas as rotas do backend têm o prefixo `/api` (omitido nas tabelas).

## Chamadas comuns a toda área autenticada

Não se repetem nas tabelas abaixo:

- `GET /auth/get-session`: sessão do Better Auth (`src/lib/auth/session.ts`).
- `GET /me`: papel e dados do usuário (`useCurrentUser`), usado por menus e `RequireRole`.
- `POST /auth/sign-out`: botão **Sair** do menu e do Perfil.

## Autenticação (`AuthLayout`, sem login)

| Tela | Rota do front | Rota backend consumida | Perfil autorizado | RF atendido |
| --- | --- | --- | --- | --- |
| Entrar | `/sign-in` | `POST /auth/login`, `GET /me` (decide o destino) | público | RF-02 |
| Criar conta | `/sign-up` | `POST /auth/register` | público | RF-01 |
| Esqueci a senha | `/forgot-password` | `POST /auth/forgot-password` | público | RF-11 |
| Redefinir senha | `/reset-password?token=…` | `POST /auth/reset-password` | público (com link do e-mail) | RF-11 |

Depois do login, `ADM` vai para `/admin` e os demais para `/app` (`src/pages/auth/sign-in-flow.ts`).

## App do cliente (`AppLayout`)

| Tela | Rota do front | Rota backend consumida | Perfil autorizado | RF atendido |
| --- | --- | --- | --- | --- |
| Início | `/app` | `GET /arenas`, `GET /courts`, `GET /replays` (destaque) | USR, CLI, ADM | RF-06 |
| Replays | `/app/replays` | `GET /replays` (rolagem infinita), `GET /arenas`, `GET /courts`, `GET /replays/:id/download`, `DELETE /replays/:id` | USR, CLI, ADM (excluir: CLI, ADM) | RF-06, RF-08, RF-09, RF-10 |
| Detalhe do replay | `/app/replays/:id` | `GET /replays/:id`, `GET /replays/:id/download`, `DELETE /replays/:id` | USR, CLI, ADM (excluir: CLI, ADM) | RF-06, RF-10 |
| Arenas | `/app/arenas` | `GET /arenas`, `GET /courts` | USR, CLI, ADM | RF-06 |
| Quadras | `/app/quadras` | `GET /arenas`, `GET /courts`, `GET /replays` | USR, CLI, ADM | RF-06 |
| Perfil | `/app/perfil` | `POST /auth/update-user`, `POST /uploads?context=avatar`, `POST /auth/change-password` | USR, CLI, ADM | — (gestão da conta) |
| Solicitar gestão | `/app/solicitar-gestor` | `POST /manager-requests` | USR | RF-12 |

## Gestão (`AdminLayout`, exige `CLI` ou `ADM`)

| Tela | Rota do front | Rota backend consumida | Perfil autorizado | RF atendido |
| --- | --- | --- | --- | --- |
| Dashboard | `/admin` | `GET /admin/metrics` (ADM) ou `GET /manager/metrics` (CLI) | CLI, ADM | RF-03 (ADM), RF-04 (CLI) |
| Quadras e câmeras | `/admin/quadras` | `GET /courts/mine`, `GET /arenas/mine`, `GET /cameras`, `POST`/`PATCH`/`DELETE /courts`, `POST`/`PATCH`/`DELETE /cameras`, `POST /uploads`; inspetor: `GET /replays?courtId`, `GET /sponsors`, `GET /courts/:id/recording-logs` | CLI, ADM | RF-14, RF-15, RF-16, RF-17 |
| Patrocinadores | `/admin/patrocinadores` | `GET /sponsors`, `GET /courts`, `POST`/`PATCH`/`DELETE /sponsors`, `POST /uploads?context=sponsor`; formulário: `GET /courts/mine`, `GET /arenas/mine` | CLI, ADM | RF-07, RF-09 |
| Arenas | `/admin/arenas` | `GET /arenas/mine`, `POST`/`PATCH`/`DELETE /arenas`, `POST /uploads`, `GET /managers` (ADM cadastrando); token do agente: `GET /arenas/agent-tokens`, `POST`/`DELETE /arenas/:id/agent-token` | CLI, ADM (token: só ADM) | RF-05 (token do agente de gravação), RF-16 |
| Solicitações de gestor | `/admin/solicitacoes` | `GET /manager-requests`, `PATCH /manager-requests/:id` | ADM | RF-13 |

`/admin` fora desses perfis mostra **Acesso não permitido**; o mesmo vale para `/admin/solicitacoes`
com `CLI` e para `/app/solicitar-gestor` com `CLI` ou `ADM`.

## Requisitos sem tela própria

| RF | Onde é atendido |
| --- | --- |
| RF-05 Gravar vídeo | agente de gravação (`pi2-replay-agent`); o front só gera o token do agente e mostra o histórico de gravação no inspetor de quadras |
| RF-08 Tempo de disponibilidade | rotina do backend; o front exibe a validade (7 dias) nos replays |
| RF-09 Associar informações ao replay | backend associa; o front exibe o selo do patrocinador nos cards de replay (`replay-card.tsx`) |

## Como manter

- Tela nova: acrescente a linha na tabela da área e confira o perfil em `src/routes.tsx`.
- Endpoint novo: ele nasce em `src/lib/api/<domínio>.ts`; procure o hook em `queries.ts` e a tela que o usa.
- Mudou um perfil? Refaça a auditoria da F6-04 e atualize as duas tabelas.
