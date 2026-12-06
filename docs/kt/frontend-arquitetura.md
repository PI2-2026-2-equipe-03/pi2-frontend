# KT: arquitetura do frontend e autenticação

Documento de _knowledge transfer_ do **pi2-frontend** (SPA do repeteco). O leitor é alguém do time que vai mexer no código **sem o autor por perto**. Atende a issue F6-02 (#107).

|                          |                                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| **Estado do código**     | `main` em `0f4665b` (29/11/2026), já com F5-15 (#115), FM-08 (#116), F6-07 (#118), F6-06 (#119, #121), F6-01 (#120) |
| **Fonte da verdade**     | o código. Onde este texto e o código divergirem, o código ganha — e a divergência é um bug do documento             |
| **Convenções de commit** | `AGENTS.md` (canônico). Este documento não repete fluxo de branch, PR nem commit                                    |
| **Fora de escopo**       | mapa de telas, rotas e requisitos (issue #111, F6-05); testes (são do QA)                                           |

> **Leia antes de confiar em outro documento.** `docs/stack-frontend.md` e `docs/frontend-recomendacoes.md` são anteriores às quatro entregas acima e descrevem uma arquitetura que já não existe (sem camada de API, sem sessão por cookie, sem paginação). A seção [7](#7-divergências-entre-o-código-e-a-documentação-antiga) lista o que ficou defasado.

## Sumário

1. [Visão geral](#1-visão-geral)
2. [Estrutura de diretórios e componentes](#2-estrutura-de-diretórios-e-componentes)
3. [Camada de acesso à API](#3-camada-de-acesso-à-api)
4. [Autenticação e controle de sessão](#4-autenticação-e-controle-de-sessão)
5. [Tutorial: como adicionar uma nova tela](#5-tutorial-como-adicionar-uma-nova-tela)
6. [Limitações conhecidas](#6-limitações-conhecidas)
7. [Divergências entre o código e a documentação antiga](#7-divergências-entre-o-código-e-a-documentação-antiga)
8. [Referências](#8-referências)

---

## 1. Visão geral

SPA em **React 19 + Vite 7 + TypeScript strict**, estilizada com **Tailwind 4 + shadcn/ui**, dados via **TanStack Query + axios**, sessão via **better-auth** (cookie), formulários com **react-hook-form + zod**, estado de URL com **nuqs**. A API vive em outro repositório ([pi2-backend](https://github.com/PI2-2026-2-equipe-03/pi2-backend)) e é consumida sob o prefixo `/api`.

Dois públicos, as mesmas telas em mobile, tablet e desktop (RNF-02): o **cliente da arena** (mobile-first, baixa clipes) e o **gestor/administrador** (desktop, gerencia conteúdo).

O caminho de uma leitura de dados, que é o fio condutor deste documento:

```
página        src/pages/<área>/<tela>.tsx
  └─ hook     src/lib/api/queries.ts      queryKey + select(mapper)
       └─ função de domínio   src/lib/api/<domínio>.ts
            ├─ VITE_USE_MOCKS=true   →  src/lib/api/mocks/<domínio>.ts
            └─ VITE_USE_MOCKS=false  →  customInstance (mutator)
                                          └─ axios  →  /api/...  →  backend
```

A página nunca sabe se está em modo mock ou real, e nunca chama axios.

Setup, comandos (`npm run dev`, `build`, `lint`, `test`…) e a lista de armadilhas do ambiente (CORS só na porta 5173, rate limit, contas de seed) estão no `AGENTS.md` e no `README.md`; não são repetidos aqui.

---

## 2. Estrutura de diretórios e componentes

### 2.1 Árvore comentada

```
src/
  main.tsx                 bootstrap: importa style.css e env.ts, monta <App/> em StrictMode
  app.tsx                  providers globais e <Toaster/>
  routes.tsx               createBrowserRouter; lazy por área
  env.ts                   zod valida import.meta.env (VITE_API_URL, VITE_APP_ENV, VITE_USE_MOCKS)
  style.css                FONTE ÚNICA de cor e de tokens de marca (ver 2.6)
  components/              componentes compartilhados entre áreas
    ui/                    primitivas shadcn (editáveis, não são dependência)
    navigation/            site-header, side-nav, bottom-nav, profile-menu, nav-items.ts…
    theme/                 theme-provider, theme-toggle (next-themes)
    require-role.tsx       guarda de perfil (4.6)
    empty-state.tsx, query-error-state.tsx, route-fallback.tsx, error-boundary.tsx…
  lib/                     tudo que não é JSX de tela
    api/                   camada de API (3). Um arquivo por domínio
      mocks/               um mock por domínio, mesmo envelope do backend
      mutator/             axios-instance.ts: instância, interceptors, customInstance
      queries.ts           ponto único de leitura: queryKeys + hooks
      mappers.ts           DTO → tipo de domínio
      pagination.ts        tipos e helpers de paginação
    auth/                  cliente better-auth, sessão, 403 (4)
    schemas/               schemas zod (única fonte de verdade dos formulários)
    forms/                 máscaras (CPF/CNPJ/CEP/telefone) e regras de senha
    types.ts               tipos de domínio (pt-BR)
    mocks.ts               dados-semente do domínio, base dos mocks de API
    errors.ts              tradução de erro em mensagem de tela
    infinite-list.ts, pagination.ts, use-*.ts   hooks utilitários
  pages/
    _layouts/              auth.tsx, app.tsx, admin.tsx
    auth-area.ts, app-area.ts, admin-area.ts    barris, um por área (2.3)
    auth/ app/ admin/      telas; cada área tem components/ só dela
    auth/sign-in-flow.ts   performSignIn + homePathAfterSignIn
    not-found.tsx          única tela fora das três áreas
test/
  unit/                    vitest (alias @/)
  e2e/                     playwright (sobe `npm run dev:test` sozinho)
```

Regras de localização:

- **Componente usado por uma área só** → `src/pages/<área>/components/` (ex.: `arena-card.tsx`, `sponsor-inventory.tsx`).
- **Componente usado por mais de uma área** (ou de infraestrutura de tela) → `src/components/` (ex.: `empty-state.tsx`, `confirm-delete-dialog.tsx`).
- **Primitiva visual genérica** → `src/components/ui/` (shadcn). É código nosso, pode ser editado.
- **Lógica sem JSX** → `src/lib/`. Hooks de uso geral levam o prefixo `use-` no nome do arquivo.
- `.claude/**` e `.agents/**` são skills versionadas, ignoradas pelo ESLint e fora do app.

### 2.2 Bootstrap e providers

`src/app.tsx` empilha, nesta ordem: `ThemeProvider` → `QueryClientProvider` → `ErrorBoundary` → `RouterProvider`. `ForbiddenDialog` (modal global de 403) e `Toaster` (sonner) ficam **ao lado** do router, dentro do `QueryClientProvider`.

`TooltipProvider` e `MotionConfig reducedMotion="user"` **não** estão no `app.tsx`: moram nos layouts `app` e `admin`, de propósito, para o chunk de `/sign-in` (primeira pintura do produto, RNF-03) não carregar framer-motion.

O `NuqsAdapter` não está no `app.tsx`: está em `src/routes.tsx`, no wrapper `NuqsRouteWrapper`, acima de todas as rotas. É por ele que `useQueryState` funciona em qualquer tela.

### 2.3 Rotas, layouts e carregamento por área

`src/routes.tsx` define uma árvore única sob `NuqsRouteWrapper` (o componente traz o `Suspense` com `RouteFallback`; o `errorElement` fica na mesma rota):

| Layout        | Rotas                                                                                                       | Guarda                                                    |
| ------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `AuthLayout`  | `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`                                               | nenhuma (públicas)                                        |
| `AppLayout`   | `/app` e filhas (`replays`, `replays/:id`, `arenas`, `quadras`, `perfil`, `solicitar-gestor`)               | `useSessionGuard` dentro do próprio layout                |
| `AdminLayout` | `/admin` e filhas (`quadras`, `patrocinadores`)                                                             | `<RequireRole roles={['ADM','CLI']}>` envolvendo o layout |
| (fora)        | `/` → redireciona para `/sign-in`; `*` → `NotFound`; `/admin/*` tem catch-all próprio (`NotFound embedded`) | —                                                         |

O mapeamento completo de telas, rotas e requisitos é da issue #111 (F6-05).

**Um chunk por área, não por tela.** `src/pages/auth-area.ts`, `app-area.ts` e `admin-area.ts` são barris que reexportam o layout e todas as telas da área. `routes.tsx` faz um `import()` por barril e o helper `lazyFrom(loadArea, 'NomeDoExport')` extrai o export nomeado (o `React.lazy` exige `default`; o projeto proíbe `export default`). Consequência prática: **tela nova precisa ser exportada no barril da sua área** — sem isso o `lazyFrom` não a enxerga (o TypeScript acusa, porque `name` é `keyof M`).

`RequireRole` e `NotFound` não passam por `lazyFrom` porque recebem props; ganham um `lazy()` manual.

**`handle` de rota.** `AppLayout` lê `useMatches()` e esconde a `BottomNav` quando alguma rota declara `handle: { hideBottomNav: true }` (tipo `RouteHandle`, exportado de `src/pages/_layouts/app.tsx`). Usado por `/app/solicitar-gestor`, que tem a própria barra fixa (`StickyActionBar`).

### 2.4 Navegação

Dois lugares declaram itens de menu, e **um item só aparece se a rota existir** (histórico: issue #36, itens sem tela jogavam o admin para `/sign-in`):

- Área do cliente: `APP_NAV_ITEMS` em `src/components/navigation/nav-items.ts`. É a fonte única: a sidebar, a `BottomNav` (`APP_TAB_ITEMS`) e o hub do perfil (`APP_SECONDARY_ITEMS`) derivam dela. O campo opcional `roles` filtra por perfil (`visibleNavItems`).
- Área admin: constante `NAV_ITEMS` dentro de `src/pages/_layouts/admin.tsx`.

### 2.5 Componentes que importam para quem cria tela

| Necessidade                                | Componente                                                                                                                                                                                                                   |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lista vazia, 404 de recurso, acesso negado | `src/components/empty-state.tsx` (`ilustracao` do tipo `IlustracaoNome`, em `ilustracao.tsx`)                                                                                                                                |
| Falha de `useQuery`                        | `src/components/query-error-state.tsx` (escolhe a ilustração pelo tipo de falha e oferece "Tentar novamente"; sem botão em 403)                                                                                              |
| Carregando                                 | `Skeleton` (`src/components/ui/skeleton.tsx`) + esqueletos de domínio: os `*InventorySkeleton` exportados por `src/pages/admin/components/{sponsor,court,arena}-inventory.tsx` e `src/pages/app/components/{arena,quadra,replay}-card-skeleton.tsx`                                   |
| Exclusão com confirmação                   | `src/components/confirm-delete-dialog.tsx` + `useReturnFocus` (`src/lib/use-return-focus.ts`)                                                                                                                                |
| Cabeçalho de página admin                  | `src/components/editorial-page-header.tsx`                                                                                                                                                                           |
| Listas paginadas / scroll infinito         | `pagination-control.tsx`, `load-more.tsx`, `listing-toolbar.tsx`, `pull-to-refresh.tsx`                                                                                                                                      |
| Filtros                                    | `city-combobox.tsx`, `search-combobox.tsx`, `filter-chips.tsx`, `calendar-sheet.tsx`                                                                                                                                         |
| Formulário                                 | `src/components/ui/form.tsx` (`Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormMessage`), `password-input.tsx`                                                                                              |
| Barra de ação fixa no mobile               | `src/components/navigation/sticky-action-bar.tsx`                                                                                                                                                                            |
| Foco ao fechar diálogo                     | `src/lib/use-return-focus.ts`: o diálogo de exclusão é controlado e sem `Trigger` do Radix, então o foco cairia no `<body>`; o hook lembra quem abriu e, se o elemento sumiu (a linha foi excluída), cai no título da página |

### 2.6 Estilo: `src/style.css` é a fonte única

- **Cor e tokens de marca só existem em `src/style.css`.** `:root` (claro) e `.dark` definem as variáveis do shadcn (`--background`, `--primary`, `--muted-foreground`…), os tokens de status (`--success`, `--warning`, `--danger`, `--info`) e os de marca `--tg-brand-*`. O bloco `@theme inline` expõe tudo como utilitário Tailwind (`bg-tg-brand-blue`, `text-tg-brand-text`, `bg-success`).
- `--tg-brand-blue` é **superfície** (cabeçalho, botão, selo); `--tg-brand-text` é **cor de texto**. Uma cor que funciona atrás de texto branco não funciona como texto sobre fundo claro: por isso são dois tokens. Os valores de contraste foram medidos na F6-06 e estão anotados nos comentários do arquivo; não troque um valor sem refazer a medição.
- Outras variáveis globais úteis: `--tg-header-height`, `--tg-safe-area-bottom`, `--tg-toast-lift` (empurra o toast acima da `BottomNav`) e `--motion-duration-*` / `--motion-ease-*`.
- Sem CSS Modules e sem CSS-in-JS. O `prettier-plugin-tailwindcss` ordena as classes.
- Ícones **só** de `lucide-react` (regra ESLint `no-restricted-imports` bloqueia `react-icons`).

---

## 3. Camada de acesso à API

### 3.1 Um arquivo por domínio, escrito à mão

Cada domínio tem `src/lib/api/<domínio>.ts` com **o DTO do backend e as funções de chamada**: `arenas.ts`, `quadras.ts`, `cameras.ts`, `replays.ts`, `patrocinadores.ts`, `metrics.ts`, `manager-requests.ts`, `me.ts`, `auth.ts`. Cada função tem a mesma forma:

```ts
export function listPatrocinadores() {
  if (env.VITE_USE_MOCKS) return mocks.listPatrocinadores()
  return customInstance<ListPatrocinadoresResponse>({
    url: '/sponsors',
    method: 'GET',
  })
}
```

A leitura é centralizada em `src/lib/api/queries.ts` (hooks `useQuery`/`useMutation` e `queryKeys`); a conversão DTO → domínio em `src/lib/api/mappers.ts`; os tipos de domínio em `src/lib/types.ts`.

### 3.2 O orval está configurado e **nunca gerou código**

`orval.config.ts` e o script `npm run api:generate` existem, mas **não há** `src/lib/api/endpoints.ts` nem `src/lib/api/model/`. Tudo na camada de API é manual. A dependência e a config ficam mantidas de propósito; decidir o futuro delas é assunto de outra issue.

- **Não escreva código assumindo que esses arquivos existem** e **não rode `api:generate` esperando que ele "complete" a camada**: ele escreveria em `endpoints.ts`/`model/`, que nada importa.
- O que sobrevive do desenho do orval: o nome `customInstance` e os tipos `ErrorType`/`BodyType` no mutator, que ele exigiria.

### 3.3 O mutator único: `src/lib/api/mutator/axios-instance.ts`

É o ponto único de baseURL, prefixo, cookie e interceptors.

- **`axiosInstance`**: `Axios.create({ baseURL, withCredentials: true })`. `withCredentials` leva o cookie de sessão em toda chamada (4.1). `baseURL` vem de `VITE_API_URL` **sem** o `/api` final: o front controla o prefixo.
- **Interceptor de request**: prefixa `/api` em toda `url` relativa. Por isso as funções de domínio escrevem `url: '/replays'`, nunca `/api/replays`.
- **Interceptor de resposta** (a única lógica global de erro HTTP):
  - **401** fora de `/api/auth/*` → `expireSession()` (4.5). Em `/api/auth/*` o 401 significa "credencial inválida", não "sessão expirada".
  - **403** fora de `/api/me` → `showForbidden()`, que abre o `ForbiddenDialog` global. A falha em `/me` é apresentada pelo `RequireRole`.
- **`customInstance<T>(config, options?)`**: wrapper que devolve `data` direto e anexa `cancel()` à promise.
- Em dev, o `vite.config.ts` faz proxy de `/api` para `http://127.0.0.1:3000` (`API_PROXY_TARGET` troca o alvo). `VITE_API_URL` só é obrigatória em `staging`/`production`; o `src/env.ts` derruba o boot se faltar.

> As rotas `/auth/*` em `src/lib/api/auth.ts` usam `axiosInstance` diretamente em vez de `customInstance`. É a mesma instância (mesmos interceptors); só não ganham o `cancel()`. As demais usam `customInstance`.

### 3.4 Toggle mock/real por domínio

`VITE_USE_MOCKS` é lido em `src/env.ts`: **sem a variável, o valor é `true`** (só a string literal `"false"` desliga). Cada função de `src/lib/api/<domínio>.ts` começa com `if (env.VITE_USE_MOCKS) return mocks.fn(...)`. Os mocks ficam em `src/lib/api/mocks/<domínio>.ts`, devolvem **o mesmo envelope do backend** (`{ data }`, `{ data, pagination }` ou nada, conforme a rota), em geral com 400 ms de atraso artificial, e partem dos dados-semente de `src/lib/mocks.ts`.

| Modo | Como rodar                                                                                                                                                                                                 |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mock | **sem `.env`** (ou `VITE_USE_MOCKS=true`), `npm run dev`. Não precisa de backend. Em mock, o perfil sai do e-mail digitado no login: `adm…` → ADM, `cli…` → CLI, qualquer outro → USR                      |
| Real | `cp .env.example .env` (o exemplo já traz `VITE_USE_MOCKS="false"` e `VITE_API_URL="/api"`), backend em `:3000`, front **na porta 5173** (o backend só confia nessa origem) e contas de seed (`AGENTS.md`) |

Detalhes que enganam:

- Os mocks **mutam estado em memória** (`let rows = …`), então a exclusão "persiste" até recarregar a página. `deleteQuadra` do mock replica o cascade do banco (`removeCamerasOfQuadra`, `unlinkQuadra`).
- Para medir layout, contraste ou `scrollWidth`, use mock: não gasta a cota de 100 req/min por IP do backend.
- **Todo mock novo deve espelhar a semântica da rota real** (filtro `ILIKE`, paginação, 404 em recurso indisponível), não só o formato. Os de `replays` e `arenas` mostram como: reaproveitam `paginateInMemory`.
- Mock de sessão tem caminho próprio (4.7).

### 3.5 DTO × domínio e a regra de idioma

- **O DTO espelha o JSON do backend campo a campo**, no idioma em que ele vier. **O domínio (`src/lib/types.ts`) é pt-BR.** **O mapper é o único lugar onde se traduz.**
- Na prática o backend **não é uniforme**, então o DTO também não é:

| Rota                                 | DTO (campos)                                                                                                                | Domínio                                                                | Mapper                           |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------- |
| `/sponsors`                          | **inglês**: `name`, `imageUrl`, `duration`, `value`, `courtIds`                                                             | `PatrocinadorView`: `nome`, `fotoUrl`, `duracao`, `valor`, `quadraIds` | `toPatrocinador`                 |
| `/replays`                           | **inglês**: `courtId`, `downloadUrl`, `recordingDate`, `recordingTime`, `createdAt`, `courtName`, `arenaName`, `sponsors[]` | `ReplayView` (`court.nome`, `recordedAt`, `arquivoUrl`…)               | `toReplayView` + `toSponsorView` |
| `/replays/:id`                       | **inglês**, **formato diferente da lista**: `court {id,name}`, `recordedAt`, `videoUrl`, `expiresAt`                        | `ReplayDetailView`                                                     | `toReplayDetailView`             |
| `/courts`                            | **pt-BR**: `nome`, `arenaId`, `disponivel`                                                                                  | `Quadra`                                                               | `toQuadra` (identidade)          |
| `/arenas`                            | **pt-BR**: `nome`, `cidade`, `endereco`, `clienteId`, `fotoUrl`                                                             | `Arena`                                                                | `toArena` (identidade)           |
| `/cameras`                           | **pt-BR**: `quadraId`, `identificador`, `status`                                                                            | `Camera`                                                               | `toCamera` (normaliza `status`)  |
| `/me`, métricas, `/manager-requests` | **inglês** (`role`, `activeUsers`, `courtQuantity`…)                                                                        | usados direto, sem mapper                                              | —                                |

- **"Quadra" é `courts` na rota.** A URL e os parâmetros (`courtId`, `courtName`, `/courts`) são em inglês; o domínio e a tela dizem "quadra". `QuadraDto` carrega campos em pt-BR mesmo vindo de `/courts`.
- **O mapper identidade existe de propósito** (`toArena`, `toQuadra`): se o backend mudar um campo, o conserto é uma linha no mapper e não uma caça nas telas. Não o remova.
- Ao tocar um DTO, **leia a resposta real** (ou o schema da rota no backend). O PR #116 corrigiu um `PatrocinadorDto` que estava inteiramente errado: só `id` casava com o backend e a tela mostraria zeros.
- Olhe os vizinhos antes de nomear um campo de domínio. `ReplayView` mistura (`recordedAt` em inglês, `arquivoUrl` em pt) por herança; não "conserte" isso de passagem.

### 3.6 Envelopes de resposta

Não há um envelope único; cada função declara o seu tipo de resposta:

| Forma                       | Rotas                                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------------- |
| `{ data: T[] }`             | `/courts`, `/cameras`, `/sponsors`                                                                      |
| `{ data: T }`               | `/me`, `/replays/:id`, `/replays/:id/download`                                                          |
| `{ data: T[], pagination }` | `GET /replays`, `GET /arenas` (**as únicas paginadas**)                                                 |
| sem envelope                | `/admin/metrics`, `/manager/metrics`, `/auth/*`, `POST /manager-requests`, e `{ message }` dos `DELETE` |

O envelope fica **no cache do TanStack Query**; o `select` do hook aplica o mapper. Isso importa na exclusão otimista (3.10).

### 3.7 Paginação (`src/lib/api/pagination.ts`)

- `PaginationDto { total, totalPages, currentPage, limit }` e `PaginatedResponse<T> = { data, pagination }`.
- `GET /replays` e `GET /arenas` **paginam no servidor**, com `limit=10` por padrão no backend. **Quem não manda `page`/`limit` recebe só 10 itens, em silêncio**; foi o defeito que a F5-15 corrigiu. `GET /courts` **não** é paginado.
- `compactParams(params)` **nunca manda chave vazia**: a querystring do backend é `.strict()` (parâmetro desconhecido devolve 400) e `city=` seria um filtro vazio de verdade. Faz `trim`, descarta `undefined`/`null`/string vazia e serializa boolean como `'true'`/`'false'`. **Toda função de listagem com parâmetros passa por ela.**
- `paginateInMemory(items, {page, limit})` é a gêmea dos mocks: mesma conta de página que a API.
- Parâmetros hoje: `replays` → `page, limit, courtId, city, courtName, date` (`YYYY-MM-DD`); `arenas` → `page, limit, cidade, q`; `courts` → `arenaId, disponivel`.
  - O `time` do backend casa o **minuto exato**, enquanto a UI filtra faixas de 1 h; por isso `time` **não é enviado** e a faixa é aplicada no cliente (`replays.tsx`).
- No cliente há **dois mecanismos**, escolhidos pela tela:
  - **Páginas numeradas** — `usePagination` em `src/lib/pagination.ts`. Com `totalPages` vindo da API ele não fatia `items`; `totalPages: null` significa "modo servidor, ainda desconhecido" e evita limitar a página (e reescrever a URL) antes da primeira resposta. `useRequestedPage` lê a página da URL antes de existir `totalPages`, para montar a requisição. Usado em arenas e quadras.
  - **Scroll infinito** — `useServerInfiniteList` em `src/lib/infinite-list.ts` (`useInfiniteQuery`, `getNextPageParam` lido de `pagination`, `INFINITE_PAGE_SIZE = 6`). Usado por `useReplaysInfinite`. Os antigos `useClientInfiniteList` e `clientPageSlice` **foram removidos**.
- `useDebouncedValue` (`src/lib/use-debounced-value.ts`, 300 ms) atrasa **só a requisição**; o input e a URL seguem ao vivo.

### 3.8 `queryKeys`: fábrica × prefixo de invalidação

Esta é a parte que mais confunde. `queryKeys` (em `queries.ts`) mistura dois tipos de entrada:

```ts
// prefixes: match every variant under them (invalidation, removal)
arenas: ['arenas'], quadras: ['quadras'], replays: ['replays'],
// factories: one cache entry per parameter combination (reading)
arenaList: (params) => ['arenas', 'list', params],
quadraList: (params) => ['quadras', 'list', params],
replayList: (params) => ['replays', 'list', params],
replaysInfinite: (filters) => ['replays', 'infinite', filters],
replay: (id) => ['replays', 'detail', id],
// fixed keys, no params
arenasAll: ['arenas', 'all'], replayFeatured: ['replays', 'featured'],
```

Regra de uso:

| Operação                               | Qual chave                          | Por quê                                                                                                       |
| -------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Ler** (`useQuery`)                   | a **fábrica**, com os parâmetros    | cada combinação de filtro/página tem cache próprio; trocar filtro não mostra dado do outro                    |
| **Invalidar** (`invalidateQueries`)    | o **prefixo** (`queryKeys.replays`) | casa por prefixo: pega lista, infinita, detalhe e destaque de uma vez                                         |
| **Remover/atualizar linha** (otimista) | o **prefixo**, com `getQueriesData` | `setQueryData` casa chave **exata**: escrever em `['quadras']` não toca `['quadras','list',params]`           |
| **Defaults** (`setQueryDefaults`)      | o **prefixo**                       | `react-query.ts` aplica `retry: 1` a `arenas`, `quadras`, `replays` (listas do fluxo principal falham rápido) |

Consequências:

- **A chave tem de carregar todo parâmetro que muda o que a API devolve.** Esquecer um faz duas telas dividirem um cache que não deveriam.
- **Entradas sob o mesmo prefixo têm formas diferentes**: lista `{ data, pagination }`, infinita `{ pages, pageParams }`, detalhe `{ data: {...} }`. Quem varre um prefixo precisa tolerar isso (3.10 faz).
- Coleções sem filtro nem paginação (`cameras`, `patrocinadores`, métricas) usam **chave fixa** e o prefixo e a chave completa coincidem.
- **Prefixo × fábrica já causou um defeito real**: a F5-15 trocou a chave das quadras para `['quadras','list',params]` enquanto a FM-08 escrevia com `setQueryData(['quadras'])`. As duas branches passaram no CI isoladas; depois do merge a linha não saía da tela, "Desfazer" virava no-op e o `DELETE` partia mesmo assim. Conflito semântico não aparece como conflito de texto: por isso o `AGENTS.md` manda juntar as branches e rodar o build antes de mergear um lote.

Padrões do `QueryClient` (`src/lib/react-query.ts`): `staleTime` 5 min, `gcTime` 10 min, `refetchOnWindowFocus: false`, **`refetchOnMount: false`**. O último explica por que uma tela remontada não "atualiza sozinha": depois de uma mutação, **invalide explicitamente**. `retry` é `retryUpTo(3)` nas queries e `retryUpTo(1)` nas mutations; **erro 4xx nunca é repetido** (atrasaria o tratamento de 401/403 e reenviaria mutation recusada).

### 3.9 Listas auxiliares, e a limitação que não é padrão a imitar

`useAllArenas` / `listAllArenas` (`src/lib/api/arenas.ts`) **percorrem as páginas de 100 em 100, com teto de 5 páginas (500 arenas)** e um `console.warn` se estourar. Existem porque **não há `GET /cities`** e **`/courts` não devolve o nome da arena**: opções de cidade, o join quadra → arena e as sugestões de busca precisam de todas as arenas.

- Isto é uma **limitação conhecida, não um padrão**. O conserto de verdade é uma rota de cidades no backend (B-11). Não crie um segundo "baixa tudo" em outra lista: o teto de 5 é a barreira de segurança, e ele trunca em silêncio acima de 500.
- Pelo mesmo motivo `citiesFromArenas` deriva as cidades das arenas; "quando o endpoint existir, só esta função muda".

### 3.10 Exclusão otimista: `src/lib/use-deferred-delete.ts`

Padrão do Gmail. Não existe rota para **recriar** quadra, câmera ou patrocinador, então um `DELETE` imediato faria "Desfazer" desfazer só a tela. Por isso:

1. A linha **sai do cache na hora** e o toast "Desfazer" aparece. **Nenhuma requisição saiu.**
2. "Desfazer" (janela `UNDO_WINDOW_MS = 5000`) cancela o timer e devolve a linha. Nada foi enviado.
3. Fechada a janela, o `DELETE` parte. Sucesso → invalida o que o banco leva junto no cascade. Falha → a linha volta e a mensagem do servidor aparece (ex.: o 409 de quadra com replays); em **403** só a linha volta, porque o modal global já explicou.
4. **Sair da tela dentro da janela dispara a exclusão** em vez de cancelar: o usuário pediu, descartar em silêncio seria pior. Por isso o estado pendente vive num `Map` **em escopo de módulo**, que sobrevive ao desmonte, e o cleanup do hook faz o _flush_.
5. A remoção casa **por prefixo** (`getQueriesData`) e guarda `{ queryKey, item, index }` de **cada** entrada em que a linha estava, para restaurar em cada uma. Só mexe em entradas com forma `{ data: [...] }` (`isListCache`); detalhe e infinita ficam intactas. Restaura **só a linha**, não um snapshot da lista, para não ressuscitar outra exclusão ainda pendente.
6. Se **nenhum** cache tinha a linha, o `schedule` **aborta** (sem timer, sem toast de desfazer, `console.error` + toast de erro): chave que não casa vira erro visível, não exclusão silenciosa.

`useDeleteQuadra`, `useDeleteCamera` e `useDeletePatrocinador` em `queries.ts` são wrappers finos: informam `kind`, `listKey` (**prefixo**), `request` e `invalidate`. `useDeleteQuadra` invalida também câmeras, patrocinadores e replays, por causa do cascade. A tela chama `deleteX.schedule(id, { deletedMessage, failedMessage })` e fecha o diálogo.

Limites: fechar a aba ou recarregar dentro dos 5 s **perde a exclusão em silêncio** (só a navegação interna faz _flush_); e o "X" do toast não confirma nem cancela, o `DELETE` sai ao fim da janela sem o "Desfazer".

### 3.11 Erros: de falha técnica para mensagem de tela

`src/lib/errors.ts` concentra a tradução, e **a tela nunca mostra texto cru do backend ou da biblioteca**:

| Função                                                                                | Quando usar                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getApiErrorMessage(error, fallback)`                                                 | falha de `axios` (queries e mutations). 401 → "sessão expirou"; 403 → permissão; sem resposta → rede; **5xx → texto neutro, nunca `data.message`**; senão a mensagem do backend ou o `fallback`. Erro que **não** é de axios só chega à tela se for `UserFacingError`; do contrário vai para o console e a tela mostra o `fallback` |
| `toApiAuthError(error, fallback)`                                                     | falha de axios em `/auth/*` (login, cadastro, recuperação); devolve `AuthRequestError` com o `field` do formulário a destacar                                                                                                                                                                                                       |
| `getAuthErrorMessage` / `toAuthRequestError`                                          | falha do `authClient` (better-auth), mesmo mapa de códigos                                                                                                                                                                                                                                                                          |
| `isForbiddenError`, `isSessionExpiredError`, `isClientError`, `isUnauthorizedFailure` | predicados; o último é a base da regra de sessão (4.3)                                                                                                                                                                                                                                                                              |
| `UserFacingError`                                                                     | para o mock (e o código) lançar uma mensagem que **pode** ir à tela                                                                                                                                                                                                                                                                 |

Padrão em `onError` de mutation: `if (isForbiddenError(error)) return` (o modal global já falou) e só então `form.setError('root', { message: getApiErrorMessage(error, 'Não foi possível …') })`.

---

## 4. Autenticação e controle de sessão

Este é o trecho mais frágil do código. Foi reescrito na F6-07 (#118) e depende de **API interna** do better-auth. Leia a seção inteira antes de mexer em `src/lib/auth/`.

### 4.1 Modelo: cookie HttpOnly, dois canais com o backend

- **A sessão é um cookie HttpOnly** emitido pelo backend (better-auth). O JavaScript **não lê** o cookie e **não guarda token**: o `token` que `POST /auth/login` devolve não é usado em modo real, e não há header `Authorization`. O axios só precisa de `withCredentials: true` (3.3).
- O front fala com o backend por **dois canais**, e confundi-los é a origem de bugs:

| Canal                                 | Arquivo                  | Para quê                                                                                                                                                                                   |
| ------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **axios** (`axiosInstance`)           | `src/lib/api/auth.ts`    | rotas customizadas do backend: `/auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/reset-password`. (`GET /me`, em `src/lib/api/me.ts`, também é axios, via `customInstance`) |
| **better-auth client** (`authClient`) | `src/lib/auth/client.ts` | sessão: `get-session`, `sign-out`, `change-password`. `baseURL` é a origem **sem** `/api`, `basePath` é `/api/auth`                                                                        |

- O _hook_ que a UI usa é `useAuthSession` (`src/lib/auth/session.ts`). **Não chame `authClient.useSession()` nem `authClient.getSession()` em componente**: o hook existe para unificar mock/real e para deduplicar a checagem (4.4).
- `src/lib/auth/forbidden-signal.ts` liga o interceptor do axios (fora do React) ao modal global de 403 (`ForbiddenDialog`, lido com `useSyncExternalStore`).

### 4.2 Entrar e cadastrar

`src/pages/auth/sign-in-flow.ts` tem as duas funções do fluxo, usadas pelo login **e** pelo cadastro:

1. `performSignIn({ email, password })` → `loginUser` (axios, `POST /auth/login`; o backend responde com o cookie) e depois `authClient.getSession()`, que **atualiza o átomo de sessão** do better-auth. Sem este segundo passo o guarda poderia ver "sem sessão" por um instante e redirecionar de volta.
2. `homePathAfterSignIn()` → `queryClient.fetchQuery` de `queryKeys.me` com `staleTime: 0` (`GET /me`) e devolve `/admin` se o perfil for `ADM`, senão `/app`. **`CLI` cai em `/app`** e chega ao admin pelo item "Gestão" do menu (o backlog da F6-01 pergunta se isso é deliberado). Se `/me` falhar, vai para `/app`.

O **cadastro** (`sign-up.tsx`) chama `registerUser` e, em seguida, `performSignIn` + `homePathAfterSignIn`. Se o login automático falhar, volta para `/sign-in` com `state: { email }`, que a tela de login usa como e-mail inicial.

Erros de login/cadastro passam por `toApiAuthError` (3.11) e caem no campo certo do formulário (`email`, `password` ou `root`).

### 4.3 A regra central: `getSessionStatus` (`src/lib/auth/session-status.ts`)

É função **pura** (o ponto natural para teste de unidade; o PR #118 o sugere ao QA) e é o coração da regra:

| Leitura da checagem de sessão                           | `SessionStatus` | O que o app faz                                 |
| ------------------------------------------------------- | --------------- | ----------------------------------------------- |
| há usuário                                              | `authenticated` | segue                                           |
| **200 sem usuário** (resposta sem erro, sessão nula)    | `signed-out`    | desloga                                         |
| **401**                                                 | `signed-out`    | desloga                                         |
| **429**, **5xx**, **403**, falha de rede (sem `status`) | **`unknown`**   | **não desloga ninguém**; espera e tenta de novo |

**Por quê.** Numa arena todos os clientes dividem o **mesmo IP**, e o backend conta `/auth/get-session` no limite de **100 req/min por IP**. Se `429` valesse como "deslogado", o limite estourado derrubaria a arena inteira de uma vez, e cada login novo pioraria o problema. Falha da _checagem_ não é ausência de _sessão_.

Detalhe de implementação: `isUnauthorizedFailure` (`src/lib/errors.ts`) só aceita `status === 401`. O better-auth reporta falha de transporte **sem** `status`, então rede caída nunca vira "deslogado".

### 4.4 `useAuthSession`: uma checagem por carga

`useAuthSession()` devolve `{ data: { user } | null, isPending }`. O que ele faz em modo real:

- **Estado vem do átomo do better-auth** (`authClient.useSession()`), que busca `get-session` sozinho ao montar. Antes da F6-07, cada montagem de guarda/menu/404 disparava o próprio `getSession`: eram **6 requisições por carga em dev e 3 em produção** (StrictMode dobra efeitos). Hoje é **1** (medido no PR #118, inclusive com 4 navegações internas).
- **Dedupe por promessa em escopo de módulo** (`probeInFlight`): só a promessa _em andamento_ é compartilhada, nunca o resultado; o `StrictMode` (montar/desmontar/montar) divide uma requisição e uma checagem posterior nunca reaproveita resposta velha.
- `settleSession` evita o `refetch` cego: com _chunks_ lazy, os efeitos podem rodar depois de o átomo já ter buscado. Ele compara o estado do átomo no primeiro render (`renderedState`) com o atual; se mudou, já houve um ciclo e não há o que pedir. Se o átomo está em `isRefetching`, espera esse ciclo em vez de cancelá-lo.
- `probeSettled` marca que uma checagem terminou com algo montado; montagens tardias (o `ProfileMenu`, depois do layout) reaproveitam em vez de perguntar de novo. Se **ninguém** está montado por mais de `UNMOUNT_GRACE_MS` (1 s, por exemplo na tela de login), o flag zera: a próxima área autenticada confere de novo.
- **`unknown` fica pendente e tenta de novo** com _backoff_ de 2 s dobrando até 30 s (`scheduleRetry`), para a re-tentativa não alimentar o limite que causou a falha.
- Se o usuário já era conhecido, **ele é mantido** durante a falha: o `429` com a tela aberta não tira ninguém dela.
- `isPending` é verdadeiro enquanto a primeira checagem não terminou **ou** enquanto o estado é `unknown` e não há usuário. **Os layouts renderizam `null` enquanto pendentes**, então, sem usuário conhecido e com falha persistente, a tela fica em branco tentando de novo (é pendência registrada no PR #118; uma tela "não foi possível verificar a sessão" exigiria mexer nos layouts).

> **Dívida conhecida: este módulo usa API interna do better-auth.** `SessionAtom = typeof authClient.$store.atoms.session`, com `.get()`, `.listen()` e `.refetch` do estado. Está travado na versão **1.7.10** (`package-lock.json`). Um _upgrade_ da biblioteca pode mudar esse contrato: o sintoma esperado é o **`tsc -b` quebrar** em `session.ts`. Se acontecer, não "silencie" o tipo: reconfirme o comportamento de dedupe (1 requisição por carga, nenhum logout em 429) antes de aceitar a versão nova.

### 4.5 Expiração, saída e o guarda de sessão

Todos em `src/lib/auth/session.ts`.

- **`useSessionGuard()`** envolve `useAuthSession` e navega para fora quando a ausência de sessão está **confirmada** (`data` nulo e `isPending` falso, ou seja, 200 nulo ou 401). Quem o usa: `AppLayout` e `RequireRole`. Para onde vai:
  - `/sign-in?reason=session-expired` quando a sessão sumiu sozinha. A `sign-in.tsx` lê `reason=session-expired` e mostra `SESSION_EXPIRED_MESSAGE`.
  - `/sign-in` (sem aviso) quando o usuário **pediu** para sair (`signingOut`).
  - Em modo real o cookie é invisível, então quem abre `/app` sem nunca ter logado também vê o aviso (decisão registrada no PR #118). Em mock vale a regra antiga: só avisa se já houve sessão (`hadSession`).
- **`expireSession()`** é chamada pelo interceptor do axios em **qualquer 401 fora de `/api/auth/*`** (3.3). Vários 401 simultâneos chegam aqui; só o primeiro age (`expiring`). Ela chama `authClient.signOut()` (para o cookie não ressuscitar a sessão) e faz `window.location.assign('/sign-in?reason=session-expired')`; a **recarga completa** zera o cache em memória.
- **`signOut()`** é o logout voluntário: marca `signingOut` (o flag volta a `false` quando um guarda monta de novo, ou seja, no próximo login) (um 401 tardio durante o logout não é expiração), zera a checagem, limpa a sessão de mock **ou** chama `authClient.signOut()`, e termina com `queryClient.clear()` (os dados do usuário anterior não podem sobreviver). Quem navega depois é o chamador (`SideNavFooter`, `ProfileMenu`, `change-password-dialog.tsx`: `navigate('/sign-in', { replace: true })`).
- **Troca de senha** (`src/lib/auth/change-password.ts`): usa `authClient.changePassword` com `revokeOtherSessions: true` (quem troca senha por suspeita de invasão não pode deixar o invasor logado em outro aparelho). O servidor emite um cookie novo para a sessão atual; `sessionAlive` diz se ele chegou. Se não, o diálogo avisa, chama `signOut()` e manda para `/sign-in`, para o usuário nunca ser ejetado sem motivo. Nesta rota o proxy do backend reescreve o 401 como "e-mail ou senha inválidos", que não faz sentido dentro do app; o código o trata como sessão ausente (`SESSION_EXPIRED_MESSAGE`).

### 4.6 Autorização: perfil, `RequireRole` e 403

- `UserRole` é `'ADM' | 'CLI' | 'USR'` (`src/lib/types.ts`), os mesmos códigos da tabela de perfil do backend. O perfil vem de `GET /me` (`useCurrentUser`), **não** do `useAuthSession` (que só conhece id, nome e e-mail).
- **`RequireRole`** (`src/components/require-role.tsx`) **só adapta a interface**: quem autoriza de verdade é o backend, em cada rota. Na dúvida **nega**: sem perfil confirmado, o conteúdo protegido não é montado. Os estados: carregando → `null`; `/me` falhou → `QueryErrorState` com "Tentar novamente"; perfil fora de `roles` → `EmptyState` "Acesso não permitido".
  - `/admin` → `roles={['ADM', 'CLI']}`; `/app/solicitar-gestor` → `roles={['USR']}`.
  - Está **lazy** de propósito (puxa a camada de API e o `authClient`, que `/sign-in` não precisa).
- **403 é global**: o interceptor abre o `ForbiddenDialog` ("Acesso não permitido") em qualquer 403, **exceto** em `/api/me`. Por isso, **não dispare uma chamada que a rota do perfil atual não aceita** (as métricas têm hooks separados com `enabled`: "cada rota só aceita o seu perfil, disparar a outra abriria o modal de 403"). E em `onError` de mutation, `isForbiddenError` → não repita a mensagem em toast.
- Itens de menu com `roles` (`nav-items.ts`) escondem a opção; isso é cosmético, o servidor continua sendo a barreira.

### 4.7 Modo mock tem caminho próprio

Com `VITE_USE_MOCKS=true` **a sessão não passa pela API**:

- A sessão fica em `localStorage`, chave `auth:v1` (`getMockSession`, `saveMockSession`, `clearMockSession` em `session.ts`). Só existe em modo mock.
- `mocks/auth.ts` grava essa sessão no `loginUser` e o `getMe` do mock a lê. O perfil sai do e-mail (`adm…` → ADM, `cli…` → CLI, demais → USR) e o nome é derivado do e-mail.
- `useAuthSession` devolve a sessão do `localStorage` com `isPending: false`; `useSessionGuard` só avisa "expirou" se houve sessão nesta visita.
- `authClient.useSession()` **continua sendo chamado** (regra dos hooks), então o átomo ainda pode tentar `get-session` em segundo plano; o resultado é descartado. E `performSignIn` chama `authClient.getSession()` também em mock, ignorando o retorno.
- Cadastro em mock **não autentica**, igual ao backend; a tela dispara o login em seguida.

### 4.8 Armadilhas de sessão

- **Não trate falha de checagem como logout.** Qualquer ramo novo que redirecione para `/sign-in` precisa partir de `getSessionStatus === 'signed-out'`, nunca de "deu erro".
- **Não adicione uma segunda chamada de `getSession`** em componente: ela soma ao limite de 100 req/min compartilhado pela arena.
- **O 401 de `/api/auth/*` é credencial inválida, não sessão expirada.** O interceptor já distingue; se criar rota nova sob `/auth/`, ela herda isso.
- Teste manual que vale repetir ao mexer aqui: com a API real, interceptar `get-session` e devolver 429, 500, 401 e 200 com `null`. O comportamento esperado está na tabela do PR #118 (429/500 com usuário na tela: segue em `/app`; 401 ou 200 nulo: `/sign-in?reason=session-expired`; "Sair" pelo menu: `/sign-in` sem aviso).

---

## 5. Tutorial: como adicionar uma nova tela

O tutorial **segue telas que existem**. Cada passo diz o que fazer e aponta o arquivo real que o mostra funcionando. Os três casos-guia:

| Caso                           | Arquivo                              | Serve de modelo para                                                      |
| ------------------------------ | ------------------------------------ | ------------------------------------------------------------------------- |
| **Patrocinadores (admin)**     | `src/pages/admin/patrocinadores.tsx` | tela de **leitura**: rota, DTO, mock, mapper, hook, 3 estados, exclusão   |
| **Solicitar gestão (cliente)** | `src/pages/app/solicitar-gestor.tsx` | tela de **formulário**: schema zod, `useForm`, mutation, guarda de perfil |
| **Replays (cliente)**          | `src/pages/app/replays.tsx`          | lista **filtrada e paginada**: chave com parâmetros, scroll infinito      |

Ordem de trabalho (de cima para baixo, para ver a tela no navegador cedo; depois a camada de dados de baixo para cima). Como exemplo, uma tela hipotética "Contratos" em `/admin/contratos`:

### Passo 1. Decida a área e registre a rota

1. **Escolha o layout** (2.3):
   - pública, sem login → `AuthLayout`;
   - cliente logado → `AppLayout` (já traz o guarda de sessão);
   - gestão → `AdminLayout`, **dentro** de `<RequireRole roles={['ADM','CLI']}>` (já aplicado ao grupo `/admin`).
2. **Exporte a tela no barril da área**: em `src/pages/admin-area.ts`, `export { Contratos } from '@/pages/admin/contratos'` (a ordem é verificada pelo ESLint, `simple-import-sort`). _Modelo:_ a linha de `AdminPatrocinadores` no mesmo arquivo.
3. **Declare o `lazyFrom` e o filho da rota** em `src/routes.tsx`:

   ```tsx
   const Contratos = lazyFrom(adminArea, 'Contratos')
   // ...
   // inside the /admin children
   { path: 'contratos', element: <Contratos /> },
   ```

   _Modelo:_ `AdminPatrocinadores` em `routes.tsx`. O `/admin` já tem catch-all próprio (`path: '*'`); a rota nova entra entre os filhos, antes dele.

4. Se a tela é um fluxo focado com barra de ação fixa, ponha `handle: { hideBottomNav: true } satisfies RouteHandle` na rota (modelo: `solicitar-gestor`). Se só um perfil pode abri-la, envolva em `<RequireRole roles={[…]}>` na própria rota (modelo: o mesmo `solicitar-gestor`).

### Passo 2. Crie a página (e só o que é só dela)

- Arquivo `src/pages/admin/contratos.tsx`, **kebab-case**, **named export** (`export function Contratos()`). **Nunca `export default`**: o `lazyFrom` é quem resolve o nome.
- Componentes que só essa tela usa → `src/pages/admin/components/` (modelos: `sponsor-logo.tsx`, `sponsor-inventory.tsx`). Se outra área também usar, vai para `src/components/`.
- Comece com o cabeçalho de página (`EditorialPageHeader`, compartilhado) e um corpo vazio. Neste ponto a rota já abre; falta o menu (Passo 9) e os dados.

### Passo 3. DTO e função de API

Em `src/lib/api/contratos.ts` (modelo: `src/lib/api/patrocinadores.ts`):

```ts
export type ContratoDto = {
  // mirror the backend json, in the language it comes in
  id: string
  // ...
}

type ListContratosResponse = { data: ContratoDto[] } // check the real envelope (3.6)

export function listContratos() {
  if (env.VITE_USE_MOCKS) return mocks.listContratos()
  return customInstance<ListContratosResponse>({
    url: '/contracts', // no /api prefix: the interceptor adds it
    method: 'GET',
  })
}
```

- **Descubra o contrato real antes** (curl na API ou o schema da rota no backend): nome dos campos, envelope, se é paginada, se o `querystring` é `.strict()`.
- Se aceita filtro ou página, **todo parâmetro passa por `compactParams`** e o tipo dos parâmetros estende `PageParams` (modelo: `ListArenasParams` em `src/lib/api/arenas.ts`).
- Mutation (POST/DELETE): mesma forma, `method` e `data`. Modelo: `createManagerRequest` em `src/lib/api/manager-requests.ts`, `deletePatrocinador` em `patrocinadores.ts`.

### Passo 4. O mock correspondente (obrigatório)

Em `src/lib/api/mocks/contratos.ts` (modelo: `src/lib/api/mocks/patrocinadores.ts`):

- devolva **o mesmo envelope** da rota real, depois de `await delay()` (400 ms);
- guarde as linhas numa variável de módulo mutável (`let rows = …`) para a exclusão refletir na listagem seguinte;
- lance `UserFacingError` para erro que pode ir à tela; para simular HTTP, monte um `AxiosError` (modelo: `notFound()` em `mocks/replays.ts`);
- se a rota é paginada, use `paginateInMemory`; se filtra, **replique a semântica** (`ILIKE`, dia exato…);
- se existe cascade no banco, espelhe (`deleteQuadra` do mock chama `removeCamerasOfQuadra` e `unlinkQuadra`);
- dados-semente compartilhados entre mocks ficam em `src/lib/mocks.ts`.

**Sem o mock, o modo padrão do projeto (`VITE_USE_MOCKS` sem valor = `true`) quebra a tela.**

### Passo 5. Tipo de domínio e mapper

- Tipo pt-BR em `src/lib/types.ts` (`PatrocinadorView`, `Quadra`…). Se a tela precisa de campos já "colados" (joins), crie uma `…View`.
- Mapper em `src/lib/api/mappers.ts` (modelo: `toPatrocinador`, que traduz `name → nome`, `imageUrl → fotoUrl`…). **Mantenha o mapper mesmo se hoje ele for identidade** (como `toArena`): ele é o ponto de absorção quando o backend mudar o nome de um campo.
- Se a rota de detalhe devolve **formato diferente** da lista, faça **outro** mapper (`toReplayDetailView` não é `toReplayView` com menos campos, e reaproveitar o da lista convida a "preencher" o que a rota não tem).
- Regras de forma: data de instante vem como ISO (`timestamptz`), não monte data a partir de `data + hora` sem fuso (ver `toIsoDateTime` e a seção 6); `null` de prazo **não** é "expirado".

### Passo 6. O hook e a `queryKey`

Em `src/lib/api/queries.ts`, o hook e a chave (modelo: `usePatrocinadores`):

```ts
// 1. in the queryKeys object
contratos: ['contratos'] as const,

// 2. the hook
export function useContratos() {
  return useQuery({
    queryKey: queryKeys.contratos,
    queryFn: listContratos,
    select: (response): ContratoView[] => response.data.map(toContrato),
  })
}
```

**A decisão que importa: chave fixa ou fábrica com parâmetros** (3.8):

- A lista **não tem filtro nem página** → chave fixa; prefixo e chave completa são o mesmo array. É o caso de `cameras` e `patrocinadores`.
- A lista **tem filtro ou página** → crie **o prefixo** (`contratos: ['contratos']`) **e a fábrica** (`contratoList: (params) => ['contratos', 'list', params]`). Leia com a fábrica; invalide e remova pelo **prefixo**. Modelo: `replays`/`replayList`/`replaysInfinite` e `arenas`/`arenaList`.
- Se a lista é do **fluxo principal** (o usuário olha enquanto espera), acrescente o prefixo à lista de `setQueryDefaults` em `src/lib/react-query.ts` para falhar rápido (`retry: 1`).
- **Lista paginada por scroll** → `useServerInfiniteList` (modelo: `useReplaysInfinite`). **Por páginas numeradas** → `useQuery` com `placeholderData: keepPreviousData` + `usePagination` com `totalPages` da API (modelo: `useArenas` + `src/pages/app/arenas.tsx`).
- **Exclusão** → `useDeferredDelete` no hook, informando o **prefixo** em `listKey` e tudo o que o cascade invalida (modelo: `useDeletePatrocinador`). A tela só chama `schedule(...)`.
- **Mutation que cria algo** → depois do sucesso, **invalide o prefixo** da lista afetada (`refetchOnMount: false` do `QueryClient` não revalida sozinho).
- **Depende de sessão/perfil?** Passe `enabled` (modelo: `useAdminMetrics(enabled)`), para não disparar rota que dá 403 e abrir o modal global.

### Passo 7. Formulário (se a tela tiver um)

Modelo completo: `src/pages/app/solicitar-gestor.tsx` + `src/lib/schemas/manager-request-schema.ts`.

1. **Schema zod em `src/lib/schemas/<nome>-schema.ts`** (a única fonte de verdade) e o tipo por `z.infer`:

   ```ts
   export const contratoSchema = z.object({/* ... */})
   export type ContratoInput = z.infer<typeof contratoSchema>
   ```

   Mensagens de erro em pt-BR. Os limites devem ser **os do backend**, para o que passa aqui não voltar como 400.

2. **O schema valida o que o campo digita (string); uma função converte para o corpo da API** (`toManagerRequestBody`: tira máscara, converte número, omite `cnpj` vazio, porque o backend rejeita vazio). Não faça o schema devolver o corpo.
3. **`useForm` + `zodResolver`** com `mode: 'onTouched'` e `reValidateMode: 'onChange'`, e os primitivos de `src/components/ui/form.tsx` (`Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormMessage`). Máscaras em `src/lib/forms/` (`formatCpf`, `formatCnpj`, `formatCep`, `phone-mask.ts`).
4. **Mutation**: hook `useMutation` em `queries.ts` (modelo: `useCreateManagerRequest`). Na tela: `mutate(body, { onSuccess, onError })`. No `onError`, `isForbiddenError` → retorne; senão `form.setError('root', { message: getApiErrorMessage(error, 'Não foi possível …') })`.
5. Estado de sucesso: a própria tela troca o formulário por uma confirmação (`createRequest.isSuccess`), com saída explícita (botão) se a rota esconde a `BottomNav`.
6. **Formulários de autenticação** são outro caso: o erro vem de `toApiAuthError`, com `field` (modelo: `sign-in.tsx`).

### Passo 8. Os três estados de tela: carregando, vazio e erro

**Toda tela que lê dados trata os três, nesta ordem** (modelo literal em `patrocinadores.tsx`):

```tsx
{query.isPending ? (
  <SponsorInventorySkeleton />
) : query.isError ? (
  <QueryErrorState
    title="Não foi possível carregar os contratos"
    error={query.error}
    onRetry={() => void query.refetch()}
    isRetrying={query.isFetching}
  />
) : items.length === 0 ? (
  <EmptyState
    ilustracao="sem-patrocinadores"
    title="Nenhum contrato cadastrado"
    description="…"
  />
) : (
  /* the data */
)}
```

| Estado         | Componente                                                                                                                                                                                                                                                                                          |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Carregando** | `Skeleton` (`src/components/ui/skeleton.tsx`) com **o tamanho da coisa real**, para o layout não pular. Prontos: os `*InventorySkeleton` da admin, `arena-card-skeleton.tsx`, `quadra-card-skeleton.tsx`, `replay-card-skeleton.tsx`. Para carregamento de rota inteira há `RouteFallback` (já ligado no `Suspense`) |
| **Vazio**      | `EmptyState` com uma `ilustracao` (lista em `src/components/ilustracao.tsx`, tipo `IlustracaoNome`) ou um `icon`. Diferencie "nada cadastrado" de "filtro sem resultado" (`busca-vazia`), com ação para limpar o filtro                                                                             |
| **Erro**       | `QueryErrorState` (ilustração conforme o tipo de falha, mensagem via `getApiErrorMessage`, botão "Tentar novamente", sem botão em 403)                                                                                                                                                              |

Cuidados:

- **Falha em dado secundário não pode esconder o principal.** `patrocinadores.tsx` usa `useQuadras()` só para rotular e ignora o erro dela ("falha em /quadras não pode esconder os patrocinadores").
- **Mutation tem os seus estados**: botão com `disabled` + `aria-busy` + spinner (`Loader2`) enquanto `isPending`, erro inline em `role="alert"`.
- **Acessibilidade e responsividade são critério de aceite** (RNF-02, RNF-05): tabela no desktop e lista de cards abaixo de `lg` (modelo: `patrocinadores.tsx` renderiza as duas); alvo de toque mínimo; foco devolvido ao fechar diálogos (`useReturnFocus`); `aria-label` em botão só-ícone.

### Passo 9. Navegação

Só **depois** que a rota existir (2.4):

- admin: acrescente em `NAV_ITEMS`, em `src/pages/_layouts/admin.tsx`;
- cliente: acrescente em `APP_NAV_ITEMS`, em `src/components/navigation/nav-items.ts` (com `roles` se for restrito). A `BottomNav`, a sidebar e o hub do perfil derivam da lista.

### Passo 10. Confira nos dois modos

```bash
npm run dev          # mock (sem .env): entre com adm@x.com / cli@x.com / qualquer outro
# real: cp .env.example .env, backend em :3000, front na :5173
npx tsc -b           # tipos
npm run lint         # eslint --fix + prettier --write em src/
npm run build        # tsc -b && vite build
npm run test         # vitest (os testes existentes; escrever teste novo é do QA)
```

Verifique nos dois modos: carregando, vazio (esvazie o mock), erro (derrube a rede ou o backend), e a tela em 360 px e em desktop.

### Passo 11. O que **não** fazer

| Não                                                          | Por quê / o que fazer                                                                                                                                         |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Criar arquivo em `test/`                                     | Os testes são do QA. A seção "Decisões de teste" da issue é o handoff                                                                                         |
| `export default`                                             | Convenção do repo; o `lazyFrom` resolve por nome                                                                                                              |
| Importar de `react-icons`                                    | O ESLint bloqueia. Só `lucide-react`                                                                                                                          |
| Colocar cor fora de `src/style.css`                          | Nada de hex nem `oklch` em componente. Use os tokens (`bg-primary`, `text-tg-brand-text`, `bg-success`); token novo entra em `:root` **e** `.dark` e é medido |
| Chamar axios direto na página                                | A página usa o hook; o hook usa a função de domínio                                                                                                           |
| Pular o mock                                                 | O modo padrão é mock                                                                                                                                          |
| Escrever em cache de lista com `setQueryData` de chave exata | Não casa a chave com parâmetros. Varra por prefixo (`getQueriesData`) ou use `useDeferredDelete`                                                              |
| Mandar parâmetro vazio ou desconhecido                       | A querystring é `.strict()`. Use `compactParams`                                                                                                              |
| Redirecionar para `/sign-in` porque uma requisição falhou    | Só `signed-out` confirmado (`getSessionStatus`) desloga (4.3)                                                                                                 |
| Adicionar uma nova checagem de sessão                        | Soma ao limite de 100 req/min da arena (4.8)                                                                                                                  |
| Mostrar `error.message` cru                                  | Passe por `getApiErrorMessage` (3.11)                                                                                                                         |
| Item de menu antes da rota                                   | Jogou o admin para `/sign-in` (issue #36)                                                                                                                     |
| Rodar `api:generate` esperando completar a camada            | O orval nunca gerou código; nada importa `endpoints.ts` nem `model/` (3.2)                                                                                    |
| Comentário em pt-BR em código novo                           | Comentário de código novo: inglês, curto, caixa baixa, explicando o porquê. Commit, PR e documentação: pt-BR                                                  |

---

## 6. Limitações conhecidas

Tudo abaixo vem dos corpos dos PRs #115, #118 e #120 e é o que mais economiza tempo de quem chega. **São defeitos de backend ou contrato; não os "conserte" no front sem combinar.**

| Limitação                                                                                                     | Efeito no front / como lidar                                                                                                                                                                                                                             | Origem     |
| ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| **`GET /replays/:id` não devolve `arenaName` nem `createdAt`** (a lista devolve)                              | O detalhe fica sem o nome da arena (o eyebrow saiu) e o player rotula "Replay de {quadra}". Não busque listas só para isso: contraria o motivo do detalhe existir (link direto sem baixar a lista)                                                       | #115, #120 |
| **Postgres do container roda em UTC** e o backend grava `data_geracao`/`hora_geracao` com `clock_timestamp()` | O **detalhe** do replay vem **3 h adiantado** (wall-clock UTC reinterpretado como `America/Fortaleza`) e o **filtro de data** erra o dia entre **21:00 e 23:59** locais. A **lista** está certa: usa `createdAt` (`timestamptz`)                         | #115       |
| **Não "conserte" trocando `createdAt` por `recordingDate + recordingTime`**                                   | Parece resolver 10 linhas do seed e quebraria **todo replay real em +3 h**: `data_geracao + hora_geracao` é wall-clock sem fuso. `toIsoDateTime` deve continuar preferindo `createdAt`                                                                   | #120       |
| **`q` de `GET /arenas` casa só o nome**                                                                       | A tela promete "arena ou cidade", então o texto digitado é buscado **no cliente**, sobre `useAllArenas`, e só a navegação sem texto pagina pela API                                                                                                      | #115       |
| **Não existe `GET /cities`**; `/courts` não devolve o nome da arena                                           | `useAllArenas` baixa todas as arenas (teto de 5 páginas de 100). Rota B-11 resolve                                                                                                                                                                       | #115       |
| **`time` de `GET /replays` casa o minuto exato**                                                              | Não é enviado; a faixa de 1 h é aplicada no cliente, então os chips de hora derivam só das páginas já carregadas. O conserto é uma rota de horas disponíveis ou `timeFrom`/`timeTo`                                                                      | #115       |
| **`/auth/get-session` conta no limite de 100 req/min por IP**                                                 | Numa arena todos dividem o IP. O front não desloga em 429 e deduplica a checagem, mas **sem poder validar a sessão enquanto o limite estiver esgotado** (tela em branco, tentando de novo). O conserto é tirar a rota do limite ou dar uma regra própria | #118       |
| **Seed de dev**: `replay.criado_em` tem hora sem relação com `hora_geracao`                                   | A diferença lista × detalhe nessas linhas é **artefato do seed**. Num replay criado por `POST /replays` os dois saem do mesmo instante. **Desconfie do dado de dev antes de consertar o produto** (`AGENTS.md`)                                          | #115, #120 |
| **`arquivo_url` absoluto no seed** não passa pelo `presignGet`                                                | Sem `target="_blank"` o `download` cross-origin é ignorado e o navegador sai do app. Em produção (URL pré-assinada) não acontece                                                                                                                         | #120       |
| **E-mail responde 503 em dev**                                                                                | O caminho feliz de "esqueci minha senha" só foi verificado com resposta simulada                                                                                                                                                                         | #120       |
| **Exclusão otimista**: fechar a aba dentro dos 5 s perde o `DELETE`; o "X" do toast não cancela               | 3.10                                                                                                                                                                                                                                                     | #116       |
| **`better-auth` interno** (`$store.atoms.session`, v1.7.10)                                                   | 4.4                                                                                                                                                                                                                                                      | #118       |
| **`useAllArenas` trunca em 500 arenas**                                                                       | 3.9                                                                                                                                                                                                                                                      | #115       |
| **Perfil `CLI` entra em `/app`, não em `/admin`**                                                             | Confirmar se é deliberado (backlog F6-01)                                                                                                                                                                                                                | #120       |

Cada um dos follow-ups de backend acima (`arenaName`/`createdAt` no detalhe, `q` com `nome OR cidade`, rota de cidades e de horas, gravar `data_geracao`/`hora_geracao` no fuso da arena, `get-session` fora do rate limit) vive no repositório do backend.

---

## 7. Divergências entre o código e a documentação antiga

Conferido contra o código em `0f4665b`. **Nenhum destes arquivos foi alterado** por esta entrega; o documento acima é a referência atual.

### `docs/stack-frontend.md` (registro da Sprint 1)

| Trecho                                                     | O que diz                                                                                               | O que o código faz hoje                                                                                                                                                    |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| §4.4 axios                                                 | "para autenticação centralizada quando o backend estiver pronto"                                        | A autenticação é por **cookie HttpOnly via better-auth** (`src/lib/auth/`). O axios cuida de `baseURL`, prefixo `/api`, `withCredentials` e dos efeitos globais de 401/403 |
| (ausente)                                                  | Nenhuma menção a **better-auth**, **mocks**, **paginação**, **camada `lib/api`**                        | Os quatro existem e são o núcleo do app (seções 3 e 4)                                                                                                                     |
| §5 roteamento                                              | Só os layouts `auth` e `app`; "Rotas centralizadas em `src/routes.tsx`"                                 | Há também `admin`; rotas **lazy por área** via barris `*-area.ts`; `RequireRole`; catch-alls                                                                               |
| §6 organização de pastas                                   | Árvore com `components/{logo,theme,ui}`, `lib/{utils,react-query,schemas}`, `pages/{_layouts,auth,app}` | Faltam `lib/api`, `lib/auth`, `lib/forms`, `pages/admin`, `components/navigation`, `test/` e dezenas de arquivos (2.1)                                                     |
| §6 convenções                                              | "Comentários em caixa baixa, **pt-BR**"                                                                 | `AGENTS.md`: comentários de código **novo** em **inglês**, curtos, caixa baixa; commit, PR e documentação em pt-BR                                                         |
| §4.1 TanStack Query                                        | `staleTime` 5 min e `gcTime` 10 min                                                                     | Correto, mas incompleto: `refetchOnMount: false`, `retry` por classe de erro (4xx nunca repete) e `retry: 1` para listas do fluxo principal (`src/lib/react-query.ts`)     |
| §2.2 "code splitting automático por rota"                  | Um chunk por rota                                                                                       | **Um chunk por área** (barris), mais `manualChunks` de vendor em `vite.config.ts`                                                                                          |
| Links da §1 e §9 (`../../f-01-setup-do-frontend-…/docs/…`) | Apontam para outro repositório                                                                          | Resolvem **fora** deste repo; estão quebrados                                                                                                                              |
| §6 e §9 "`vanhora-react`"                                  | Projeto de referência privado                                                                           | Irrelevante para quem chega; nada neste repo depende dele                                                                                                                  |

### `docs/frontend-recomendacoes.md`

| Trecho                    | O que diz                                                         | O que o código faz hoje                                                                                                                     |
| ------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| item 9 e nota de 17/10    | "sem dependências de teste (Storybook, Vitest e Testing Library)" | O repo **tem** Vitest (`test/unit/`) e Playwright (`test/e2e/`); ver `package.json` e `vitest.config.ts`                                    |
| "bibliotecas adicionadas" | `@radix-ui/react-avatar`, `react-hover-card`, `react-separator`   | **Não constam** em `package.json`; os primitivos vêm do pacote guarda-chuva `radix-ui` (mais `react-label`, `react-slot` e `react-tooltip`) |
| item 7                    | Transição de rota com `AnimatePresence`                           | Implementada em **CSS** (`src/components/route-transition.tsx`), justamente para evitar o flash do `AnimatePresence`                        |

### `AGENTS.md` (canônico; os três itens abaixo **já foram corrigidos** — ver histórico)

| Trecho                               | O que diz                                                       | O que o código faz                                                                                                                                            |
| ------------------------------------ | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Bootstrap e providers"              | `Theme → QueryClient → Tooltip → Router`                        | `Theme → QueryClient → ErrorBoundary → Router`, com `ForbiddenDialog` e `Toaster` ao lado. `TooltipProvider` e `MotionConfig` ficam nos layouts `app`/`admin` |
| "Rotas e layouts"                    | `/app`, `/app/replays`, `/app/arenas`, `/app/quadras`; `/admin` | Também `replays/:id`, `perfil`, `solicitar-gestor` e, em `/admin`, `quadras` e `patrocinadores` (mapeamento: #111)                                            |
| "Camada de API: mutator ponto único" | Todas as chamadas passam por `customInstance`                   | `src/lib/api/auth.ts` usa `axiosInstance` direto (mesma instância e interceptors; só sem `cancel()`)                                                          |

`README.md`: a tabela de stack não lista **better-auth**, e a árvore de "Estrutura" mostra só `pages/auth` e `pages/app`.

---

## 8. Referências

- `AGENTS.md`: convenções, fluxo de trabalho, comandos, armadilhas de ambiente (canônico).
- `docs/stack-frontend.md`: justificativa das bibliotecas (histórico da Sprint 1; ver seção 7 antes de usar).
- PRs que moldaram o que está aqui: **#115** (F5-15, API e paginação), **#116** (FM-08, exclusão otimista), **#118** (F6-07, sessão), **#119/#120/#121** (F6-06/F6-01, tokens, foco e layout). Os corpos dos PRs guardam as medições e as decisões que não cabem em comentário de código.
- Mapeamento de telas, rotas e requisitos: issue #111 (F6-05).
