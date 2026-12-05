# Auditoria — Iniciativa de redesign e evolução do repeteco

**Data:** 05/12/2026
**Escopo:** auditoria prévia obrigatória da iniciativa "Stadium Control × Digital Playground".
**Natureza:** fase que **não edita código**. Mede, confronta fontes e fecha decisões antes de
qualquer issue ser criada.

**Fontes confrontadas:**

1. Código do front (`pi2-frontend`, `main` em `1bce128`) e do back (`pi2-backend`, `main` em
   `1132c5f`) — fonte de verdade de funcionamento.
2. `repeteco-stadium-playground-design.md` — direção visual proposta.
3. `repeteco-stadium-playground.html` (392 linhas) — referência visual e comportamental.
4. `DESIGN.md`, `PRODUCT.md`, `AGENTS.md` do repo e o guia de marca em
   `~/Documentos/img-repeteco/marca/README.md`.

---

## 0. Resumo executivo

A auditoria mudou três premissas do briefing. São as três coisas a ler antes do resto:

1. **O design system não precisa ser fundado — ele existe e é maduro.** `DESIGN.md` (22 KB) já
   documenta paleta medida em contraste, tipografia, elevação, formas, navegação e regras nomeadas.
   A Issue 1 deixa de ser "construir a fundação" e passa a ser **estender a fundação com o
   vocabulário editorial que o protótipo traz** e que hoje não existe.
2. **O protótipo contradiz a marca na paleta e na tipografia.** Ele propõe violeta `#1C0A65` +
   citron `#F5E600` e Barlow Condensed/DM Sans/DM Mono. A marca vinculante é azul `#103A9E` +
   amarelo `#F2C111` com Poppins/Geologica. **Decisão pendente de aprovação — item 11.**
3. **A paridade front↔back é quase completa.** O front consome 21 dos 23 grupos de rota existentes.
   Só **três** lacunas reais sobraram, e duas delas exigem backend novo. A Issue 3 é bem menor que
   o briefing supunha.

E um achado que fecha a Issue 4 antes de ela começar: **a causa raiz de "Lembrar de mim" está
medida e é de uma linha** — item 9.

---

## 1. Estado atual da arquitetura

### Front (`pi2-frontend`)

SPA React 19 + TypeScript strict + Vite, Tailwind CSS 4, shadcn/ui "new-york", TanStack Query +
axios escritos à mão, React Hook Form + zod, react-router-dom, `nuqs` para query params,
framer-motion nos layouts `app` e `admin`.

- **Bootstrap:** `main.tsx` → `app.tsx` empilha **Theme → QueryClient → ErrorBoundary → Router**,
  com `ForbiddenDialog` e `Toaster` ao lado. `TooltipProvider` e `MotionConfig` ficam nos layouts
  `app`/`admin` de propósito (a área de auth não os carrega — F5-22).
- **Rotas:** `createBrowserRouter` com `NuqsAdapter` acima de tudo e **um chunk dinâmico por área**
  (`auth-area`, `app-area`, `admin-area`), não por tela — `lazyFrom` reaproveita o mesmo loader.
- **Três áreas:** `/sign-in|/sign-up|/forgot-password|/reset-password` (AuthLayout); `/app` +
  6 rotas (AppLayout); `/admin` + 4 rotas (AdminLayout, atrás de `RequireRole ['ADM','CLI']`).
  `/admin/solicitacoes` tem gate aninhado `['ADM']`. `/admin/*` tem catch-all próprio que renderiza
  `NotFound embedded` **dentro** do layout.
- **Camada de API:** escrita à mão, um arquivo por domínio em `src/lib/api/*.ts` (9 domínios).
  `queries.ts` é o ponto único de `queryKeys` + hooks. `mappers.ts` faz DTO → domínio.
  Tudo passa pelo mutator `axios-instance.ts`, exceto `auth.ts`, que usa o `axiosInstance`
  exportado direto (mesma instância, mesmos interceptors, sem o `cancel()` do wrapper).
- **Modo mock por domínio** via `VITE_USE_MOCKS` (default `true`), com o mesmo envelope
  `{ data: ... }` do backend. É o que permite medir layout sem gastar a cota de 100 req/min.
- **Orval:** configurado, **nunca gerou código**. `src/lib/api/endpoints.ts` e `src/lib/api/model/`
  não existem e nada pode assumir que existam.

**Baseline de qualidade medido nesta auditoria:** `npx tsc -b` → exit 0. `npx vitest run` →
**4 arquivos, 46 testes, 46 passando** (1,63 s). Qualquer regressão a partir daqui é da iniciativa.

### Back (`pi2-backend`)

Fastify + `fastify-type-provider-zod`, Postgres via `app.pg`, Better Auth com plugin `bearer()`,
OpenAPI em `/api/openapi.json`. Middlewares `requireAuth`, `requireRole`, `requireAgent`.
Retenção de replay em plugin próprio. Armazenamento de mídia em R2 (`services/storage.ts`).

**Superfície HTTP completa (23 grupos):**

| Domínio | Rotas |
|---|---|
| arenas | `GET /arenas`, `GET /arenas/mine`, `GET /arenas/:id`, `POST /arenas`, `PATCH /arenas/:id`, `DELETE /arenas/:id` |
| agente | `GET /arenas/agent-tokens`, `POST /arenas/:id/agent-token`, `DELETE /arenas/:id/agent-token`, `GET /agent/arenas/:code/config`, `POST /agent/replays`, `POST /agent/replays/:id/upload-urls`, `POST /agent/replays/:id/complete`, `DELETE /agent/replays/:id` |
| quadras | `GET /courts`, `GET /courts/mine`, `GET /courts/:id`, `POST /courts`, `PATCH /courts/:id`, `DELETE /courts/:id` |
| câmeras | `GET /cameras`, `GET /cameras/:id`, `POST /cameras`, `PATCH /cameras/:id`, `DELETE /cameras/:id` |
| patrocinadores | `GET /sponsors`, `GET /sponsors/:id`, `POST /sponsors`, `PATCH /sponsors/:id`, `DELETE /sponsors/:id` |
| replays | `GET /replays`, `GET /replays/:id`, `GET /replays/:id/download`, `POST /replays`, `DELETE /replays/:id` |
| solicitações | `GET /manager-requests`, `POST /manager-requests`, `PATCH /manager-requests/:id` |
| métricas | `GET /admin/metrics`, `GET /manager/metrics` |
| uploads | `POST /uploads` |
| auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/sign-out`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/get-session`, `GET /me`, e o passthrough `GET|POST /api/auth/*` |

---

## 2. Situação do design system

**Existe, é documentado e é medido.** Não é um rascunho.

`DESIGN.md` traz uma North Star declarada ("A Fita Rebobinando": o "e" da logo gira −360°, o loader
se desenha e rebobina, a transição de rota sobe 6px e volta — todo movimento tem retorno) e, mais
importante, **regras nomeadas com a medição que as justifica**:

- *A Regra do Instante* — amarelo marca onde você está e qual é a ação principal, uma ocorrência por
  tela.
- *A Regra das Duas Famílias de Azul* — `--tg-brand-blue` é superfície, `--tg-brand-text` é texto;
  mesmo valor no claro, **valores diferentes no escuro**, porque a superfície usada como texto mede
  2,47:1 no escuro e o token de texto mede 7,03:1.
- *A Regra do Amarelo Que Não Fala* — amarelo nunca é texto sobre fundo claro (mede 1,69:1); só
  superfície, ou anel de foco sobre o azul do cabeçalho (5,85:1 claro / 4,51:1 escuro).
- *A Regra da Borda Que Separa no Escuro* — a sidebar mede 1,03:1 contra o fundo; clarear chega a
  1,37:1; a separação vem da borda (3,85:1).
- `--muted-foreground` é `oklch(0.52 …)` e não `0.55` **por medição**: 5,07:1 contra 4,45:1.
- `focus-visible:ring-[3px]` em `ring/70` e não `/50` do shadcn: em `/50` o anel mede ~2,8:1,
  abaixo dos 3:1 que a WCAG exige de indicador de foco. `shadcn add` traz `/50` de volta — isto é
  para ser preservado em regeneração.

**Tokens em `src/style.css`** (399 linhas): `@theme inline` do Tailwind 4, paleta shadcn/neutral
em `oklch` levemente azulada, tokens `--tg-*` de marca, status (`success/warning/danger/info`),
sombras nomeadas, camadas `--z-index-*`, `--tg-safe-area-*`, `--tg-touch-target-min`,
`--tg-toast-lift`, variante própria `dense` (`width ≥ 48rem` **e** `pointer: fine`).

**Consequência para o planejamento:** a Issue 1 não funda nada. Ela **estende** — e qualquer coisa
que ela toque nos tokens existentes precisa manter as medições acima, que são critério de aceite
desde a F5-08.

---

## 3. Inventário de componentes

**71 componentes**, em três camadas.

**Primitivas shadcn (20)** em `src/components/ui/`: `alert-dialog`, `badge`, `button`, `card`,
`checkbox`, `command`, `dialog`, `dropdown-menu`, `form`, `input`, `label`, `pagination`, `popover`,
`sheet`, `skeleton`, `sonner`, `table`, `tooltip`.

Não estão na pasta e **fazem falta ao protótipo**: **`tabs`** (o inspetor tem 4 abas),
**`select`** (filtros de lista longa), `switch`, `scroll-area`, `separator`, `toggle-group`
(alternância lista/galeria).

**Compartilhados de domínio (≈40)** em `src/components/`: `empty-state`, `query-error-state`,
`ilustracao`, `logo`, `repeteco-loader`, `repeteco-icons`, `media-placeholder`, `media-thumb`,
`replay-thumb`, `replay-player`, `replay-expiry`, `sponsor-badge`, `avatar-usuario`,
`avatar-crop-dialog`, `image-upload`, `city-combobox`, `search-combobox`, `filter-chips`,
`listing-toolbar`, `pagination-control`, `load-more`, `bottom-sheet`, `calendar-sheet`,
`pull-to-refresh`, `sticky-action-bar`, `confirm-delete-dialog`, `delete-replay-dialog`,
`forbidden-dialog`, `require-role`, `route-transition`, `route-fallback`, `route-error-element`,
`error-boundary`, `featured-card`, `password-input`, navegação (`site-header`, `side-nav`,
`bottom-nav`, `profile-menu`, `sticky-action-bar`, `nav-items.ts`), tema
(`theme-provider`, `theme-toggle`).

**Locais por área (≈25)** em `src/pages/<área>/components/`. No admin: `admin-page-header`,
`quadra-form-dialog`, `camera-form-dialog`, `arena-form-dialog`, `delete-arena-dialog`,
`agent-token-dialogs`, `status-badges`, `manager-request-status-badge`, `stat-card`,
`ranking-chart`, `sponsor-logo`, `table-skeleton`.

**O que o protótipo pede e não existe como componente:** `EditorialPageHeader` (hero editorial com
kicker, número de seção e grafismo), `OperationalMetricStrip` (faixa tipográfica de métricas —
hoje é `stat-card`, que o próprio design spec do protótipo pede para **não** usar como fundação),
`ArenaSection` (agrupamento por arena), `CourtListItem`, `CourtGalleryCard`, `CourtInspector` +
suas 4 abas, `CameraStatusLabel` com rótulo técnico, alternância lista/galeria, atalhos `/` e
`Ctrl/Cmd+K`.

**Nota de desenho já registrada no código:** `quadra-form-dialog.tsx:79` carrega o comentário
*"ImageUpload does not expose its internal upload state (known defect, to be …)"* e contorna com
`useUploadInProgress(uploadRef)` lendo o DOM. É débito conhecido e cabe na Issue 1.

---

## 4. Inventário e aproveitamento das artes

O briefing supõe que as artes estão por fazer. **Elas estão prontas e já versionadas.** O que falta
é **uso**, não produção.

**Kit de marca** em `~/Documentos/img-repeteco/marca/` — vinculante, gerado por código
(`fonte/brand.py`, `fonte/teco.py`): logo em 14 variantes, símbolo, 33 ícones de traço,
15 figurinhas do Teco (8 animadas), **20 ilustrações de estado**, 12 avatares, loader em 5 cores,
10 peças de motion, artes sociais, ficha do mascote.

**Já no repo, em `public/`:** `loader.svg`, 20 ilustrações em `ilustracoes/`, 3 capas + avatar do
Teco em `ilustracoes/capas/`, 12 avatares em `avatares/`, favicons, ícones PWA, `og-image.png`,
`site.webmanifest`. Consumidos por `<Ilustracao>`, `<EmptyState>`, `<QueryErrorState>`,
`<AvatarUsuario>`, `<MediaPlaceholder>`.

### Os três subaproveitamentos medidos

**1. O loader da marca é usado em exatamente UM lugar.** A pergunta do briefing ("o loading com o
símbolo parece ter sido utilizado principalmente na página de login") está **errada na premissa, e
o quadro real é pior**: `grep` por `RepetecoLoader` devolve **uma única ocorrência de consumo** —
`src/components/ui/sonner.tsx:36`, como ícone de 16px do toast de loading. Ele **não** está no
login. O `RouteFallback`, que é a tela de carregamento de troca de área, usa `Logo` + `Skeleton`.
Oportunidade real e barata: `RouteFallback`, `TableSkeleton`, botões em estado pendente,
`PullToRefresh`, carregamento do player.

**2. A logo é usada em dois lugares.** `site-header.tsx` e `route-fallback.tsx`. A **logo com
slogan não existe em código** — nenhuma composição, em nenhuma área. É aqui que cabe o estudo que o
briefing pede (demonstração HTML/CSS antes de aplicar).

**3. Fotografia de quadra é mock-only.** `src/lib/assets.ts` tem 8 URLs do Unsplash usadas **só**
pelos mocks, e a maioria é futebol/tênis/padel — justamente o que a seção 7.2 do briefing manda
evitar. Em modo API, `fotoUrl` vem `null` e cai em `MediaPlaceholder`.

---

## 5. Situação das fontes e da identidade visual

**Fontes:** `@fontsource/poppins` e `@fontsource/geologica`, **subset latino, 4 pesos cada**
(400/500/600/700), importados em `src/style.css`. Poppins é a interface; Geologica é display e
número ("A Regra do Número de Placar": parágrafo em Geologica é erro). Não há fonte monoespaçada de
marca — o papel "técnico" usa a pilha de sistema `ui-monospace`.

A marca usa **Bricolage Grotesque** ExtraBold no logo e nas peças, mas o logo é SVG com texto
convertido em curvas, então o front **não carrega** a Bricolage. Correto e a manter.

**Identidade:** azul `#103A9E` (superfície), azul profundo `#0B2A75` (texto sobre amarelo), amarelo
`#F2C111` (o instante), gelo `#EAF1FB`. Regra de ouro: **uma cor de destaque por vez**. O guia de
marca diz explicitamente que o protótipo do Figma pode ser contrariado quando erra, e dá o exemplo:
o hero do frame `Telainicial` põe duas palavras em amarelo, contra a regra.

---

## 6. Diferenças entre protótipo e aplicação

### 6.1 Conflito de direção (exige decisão — item 11)

| Dimensão | Protótipo | Aplicação / marca vinculante |
|---|---|---|
| Cor institucional | violeta `#1C0A65` / `#2A1288` / `#4B35BD` | azul `#103A9E` / `#0B2A75` |
| Cor de assinatura | citron `#F5E600`, acid `#D8ED39` | amarelo `#F2C111` |
| Fundo | papel `#EEEEE8` (bege) | gelo `#EAF1FB` (azulado) |
| Display | Barlow Condensed 700–900 | Geologica 400–700 |
| Interface | DM Sans 400–800 | Poppins 400–700 |
| Técnica | DM Mono 400–500 | pilha de sistema, sem fonte de marca |
| Forma | bordas retas, cantos discretos | `--radius: 0.625rem`, `rounded-xl` no card |
| Tema | só claro | claro **e** escuro, com tokens medidos |

A tipografia **já está resolvida pelo briefing**: a seção 6.1 manda preservar a família atual.
Poppins/Geologica ficam; o protótipo vale como referência de **hierarquia, peso, espaçamento e
composição**, não de família.

A cor **não está resolvida** e é a decisão do item 11.

### 6.2 O que o protótipo traz de genuinamente novo (e é o valor dele)

Independente de cor, estes são conceitos estruturais que a aplicação não tem e que sobrevivem à
troca de paleta:

1. **Abertura editorial** — kicker, título de alto impacto ("O jogo acontece aqui."), texto de
   apoio que não repeta o título, grafismo vetorial de quadra, selo, CTA primário + secundário.
   Hoje: `AdminPageHeader`, título + botão.
2. **Faixa tipográfica de métricas** em vez de grade de cartões — e o design spec do protótipo
   **proíbe nominalmente** `StatCard` como fundação. Hoje: `stat-card.tsx`.
3. **Agrupamento por arena** com contagem por grupo. Hoje: tabela plana.
4. **Inspetor lateral** com 4 abas (Câmeras, Replays, Marcas, Log), sem sair da página; drawer em
   tablet/mobile. Hoje: não existe — cada ação abre modal.
5. **Alternância lista/galeria** com as mesmas entidades e estados nas duas.
6. **Vocabulário técnico como grafismo** — índice de linha, números de seção, rótulos monoespaçados,
   identificador de câmera tratado como código.
7. **Aceleradores** — `/` e `Ctrl/Cmd+K` para focar a busca.
8. **Múltiplas câmeras por quadra** na listagem (critério de aceite 7 do protótipo). Hoje
   `QuadraRow` carrega `camera?: Camera` — **uma** câmera por linha.

### 6.3 Limites que o protótipo declara e que a implementação deve honrar

O design spec é explícito: não há estado de manutenção para `quadra` (só para `camera`); não há
agenda nem disponibilidade por horário; **não existem campos de modalidade, piso, dimensões,
iluminação, preço ou capacidade**; `camera.status = ativa` é cadastro, **não** prova de streaming
ao vivo; `quadra` não tem código humano — não exibir coluna "ID" com UUID; `foto_url` é opcional nas
duas tabelas.

---

## 7. Diferenças entre frontend e backend

O front consome **21 dos 23 grupos de rota**. A paridade é muito melhor do que o briefing supõe.

### 7.1 Lacuna real 1 — cadastro de arena pelo ADM (exige backend)

**Confirmado lendo o backend, não a mensagem do front.** `arenas.controller.ts`, handler de
`POST /arenas`:

```
const gestorId = me.codigo === "ADM" ? body.clienteId : me.id;
if (!gestorId) throw new HttpError(400, "clienteId: obrigatório para administradores");
const gestor = await app.pg.query(`SELECT 1 FROM gestor_arena WHERE id_usuario = $1`, [gestorId]);
if (!gestor.rowCount) throw new HttpError(404, "Gestor não encontrado");
```

O ADM **precisa** de um `clienteId` de um usuário presente em `gestor_arena`. E **não existe
nenhuma rota que liste gestores**: `grep` na superfície HTTP não devolve `/managers`, `/gestores`
nem `/users`. A mensagem exibida em `src/pages/admin/arenas.tsx:291` está **correta** e a
dependência é a `B6-30` (pi2-backend#81).

→ **Backend novo necessário.** Proposta: `GET /managers` (ADM-only), devolvendo
`{ id, name, email }` dos usuários em `gestor_arena`, com `q` e paginação. O gestor (`CLI`) não
precisa: para ele o backend já usa `me.id`.

### 7.2 Lacuna real 2 — `gravacao_log` sem rota (exige backend)

A aba **Log** do inspetor não tem endpoint. A tabela existe, e existe
`src/repositories/recording-log.repository.ts` com `INSERT`, um `SELECT` por quadra/câmera e um
`SELECT … WHERE id_replay = $1`. **Nenhum controller a expõe** — o repositório só é usado pelo
fluxo do agente.

→ Proposta: `GET /courts/:id/recording-logs` (ADM + CLI dono), paginado, devolvendo `origem`
(`botoeira`|`api`), `resultado` (`sucesso`|`falha`), `erroMensagem`, `criadoEm`, `idCamera`,
`idReplay`. O repositório já tem a consulta — é controller + schema + teste.

### 7.3 Lacuna real 3 — `replay_metadado` sem rota (exige backend)

Os "metadados técnicos" que o protótipo quer na aba Replays (`tamanho_bytes`, `resolucao`,
`formato`, `codec`, `checksum_sha256`) **não aparecem em nenhum controller nem schema**. Existe
`src/repositories/replay-metadata.repository.ts`, usado só pelo fluxo do agente.

→ **Classificação: backlog.** É enriquecimento de detalhe, não desbloqueio de funcionalidade. A aba
Replays funciona sem ele via `GET /replays?courtId=`. Propor como issue separada e **não** incluir
no escopo desta iniciativa.

### 7.4 Correções ao `PRODUCT.md` (documentação desatualizada)

O `PRODUCT.md` afirma, em *Capabilities and Constraints*:

> `fotoUrl` de arena e quadra é nullable de propósito: o backend **não expõe upload** e responde
> `null`. […] Upload de foto de arena/quadra […] **não existem**.

**Isso não é mais verdade.** O backend tem `POST /uploads` (commit `64b6511`, B6-17, imagens em R2,
`context` ∈ `arena|court|sponsor|avatar`) e `quadra.foto_url` ganhou migration própria
(`84c1bbb`, migration 015). O front tem `src/lib/api/uploads.ts` e `ImageUpload` **já ligado** em
`arena-form-dialog.tsx:185` e `quadra-form-dialog.tsx:218`. As issues #133 (F6-15) e #134 (F6-16)
estão fechadas.

→ Não é lacuna de paridade. É **documentação a corrigir**, e entra na Issue 1 como ajuste de
`PRODUCT.md`.

### 7.5 O que o backend oferece e o redesign deve passar a usar

- **`GET /replays?courtId=`** — `replayFiltersSchema` aceita `courtId`, `city`, `courtName`,
  `date`, `time` + paginação. **Habilita a aba Replays do inspetor sem backend novo.**
- **`GET /sponsors` → `courtIds: id[]`** — `sponsorResponseSchema` devolve as quadras de cada
  patrocinador. **Habilita a aba Marcas por derivação no cliente, sem backend novo.**
- **`GET /courts/:id`, `GET /cameras/:id`, `GET /arenas/:id`** — rotas de detalhe que o front hoje
  não usa (só PATCH/DELETE nesses caminhos).
- **`GET /cameras?quadraId=&status=`** — filtro por status já no servidor.

### 7.6 Restrições de contrato que a Issue 2 tem de absorver

Medido nos schemas, e **determina o desenho da tela**:

- `quadraSchema` = `{ id, arenaId, nome, disponivel, fotoUrl }`. **Não traz nome da arena nem
  contagem de câmeras.** O agrupamento por arena exige juntar `GET /courts` + `GET /arenas` +
  `GET /cameras` **no cliente** — é o que a tela atual já faz com `indexById` e `useAllMyArenas`.
- `quadrasQuerySchema` = `{ arenaId?, disponivel? }`. **Sem paginação e sem busca textual.** A busca
  por nome de quadra/arena/identificador de câmera que o protótipo pede é **client-side**, sobre o
  conjunto já carregado. Precisa estar na spec, ou o worker vai inventar um parâmetro `q` que não
  existe.
- `cameraSchema` = `{ id, quadraId, identificador, status }`, status ∈
  `ativa|inativa|manutencao`.

---

## 8. Problemas funcionais identificados

1. **"Lembrar de mim" é um controle decorativo.** Ver item 9 — é o achado mais grave da auditoria.
2. **Uma câmera por linha.** `QuadraRow` em `src/pages/admin/quadras.tsx:37` é
   `{ quadra, arenaNome, camera?: Camera }`. O schema é 1:N (`quadra` 1:N `camera`) e o critério de
   aceite 7 do protótipo exige múltiplas. Quadra com duas câmeras hoje perde informação na tela.
3. **`ImageUpload` não expõe estado de upload.** Débito marcado em comentário no próprio código
   (`quadra-form-dialog.tsx:79`); o contorno lê o DOM via `useUploadInProgress(uploadRef)`.
4. **`src/lib/assets.ts` enviesa a modalidade nos mocks.** 8 fotos do Unsplash, maioria
   futebol/tênis/padel, contra a realidade de clientes de vôlei.
5. **`cookieCache: { enabled: false }`** no Better Auth: todo `GET /auth/get-session` vai ao banco, e
   essa rota conta no limite de 100 req/min por IP. Não é defeito de comportamento, é custo — e
   agrava o item 9.
6. **Decisão `D-03` em aberto:** busca da Home por arena ou por quadra; os dois modelos mentais
   convivem hoje. Fora do escopo desta iniciativa, mas registrado.

---

## 9. Problemas de autenticação — causa raiz medida

Mecanismo: **Better Auth** com cookie `HttpOnly` + plugin `bearer()`. O front usa
`better-auth/react` (`authClient`), e `src/lib/auth/session.ts` é sofisticado e **correto**:
compartilha uma checagem por módulo (para não queimar o rate limit), distingue
`authenticated`/`signed-out`/`unknown` em `session-status.ts` com a regra certa ("falha transitória
não é sessão ausente"), faz backoff em 429/5xx e separa logout voluntário de expiração.
**O problema não está aí.**

### Defeito A — a sessão expira em 30 minutos, sempre

`pi2-backend/src/lib/auth.ts`:

```
session: { expiresIn: 1800, updateAge: 0, cookieCache: { enabled: false } },
```

`expiresIn: 1800` = **30 minutos**. É a validade da linha de sessão no banco **e** o `Max-Age` do
cookie persistente. `updateAge: 0` renova a expiração a cada requisição, o que mantém a sessão viva
**enquanto a aba está em uso**.

Isso explica os três sintomas relatados, exatamente:

| Sintoma relatado | Explicação |
|---|---|
| "Ao sair do site e retornar posteriormente, não permanece autenticado" | Volta depois de 30 min → linha e cookie expirados. |
| "Sua sessão expirou. Entre novamente" | `GET /auth/get-session` devolve 200 sem usuário → `useSessionGuard` classifica como expirada e manda para `/sign-in?reason=session-expired`. Comportamento **correto** diante de uma sessão que de fato morreu. |
| "A persistência parece inconsistente" | Volta **antes** de 30 min → ainda logado. Depois → não. A inconsistência é o relógio. |

O default do Better Auth é 7 dias. O valor 1800 derruba qualquer expectativa de "lembrar de mim".

### Defeito B — o `rememberMe` do usuário é descartado duas vezes

1. **O front nunca envia.** `src/lib/schemas/sign-in-schema.ts:8` declara `rememberMe: z.boolean()`
   e `src/pages/auth/sign-in.tsx:50` o inicia em `true` com checkbox em `sign-in.tsx:164`. Mas
   `performSignIn` em `src/pages/auth/sign-in-flow.ts` tem assinatura
   `{ email, password }` e chama `loginUser({ email, password })`. **O campo é coletado e jogado
   fora.**
2. **O backend sobrescreve.** `auth.controller.ts`: o schema `login` aceita
   `rememberMe: z.boolean().optional()` e, na linha seguinte,
   `if (isLogin) body = { ...parse(login, body), rememberMe: true }`. **Força `true`,
   incondicionalmente.** O mesmo acontece no cadastro.

Resultado: **desmarcar "Lembrar de mim" não tem nenhum efeito observável.** O checkbox é
decoração. Em Better Auth, `rememberMe: false` é o que transforma o cookie em cookie de sessão (sem
`Max-Age`, morre ao fechar o navegador) — que é precisamente a distinção "fechar o navegador × sair
de propósito" que o briefing pede.

### Logout

**Está correto e não deve ser mexido.** `signOut()` em `session.ts` chama `authClient.signOut()` e
`queryClient.clear()`; `expireSession()` protege contra 401 simultâneos com as flags
`signingOut`/`expiring`; `POST /auth/sign-out` invalida no servidor. A correção **não pode** afrouxar
isso.

### Direção de correção (a validar na spec, não aqui)

- Backend: `expiresIn` longo (ordem de 30 dias) com `updateAge` deslizante (ordem de 1 dia), e
  **honrar** o `rememberMe` do cliente em vez de forçar `true`.
- Front: `performSignIn` passar a receber e enviar `rememberMe`.
- **Não** guardar token em `localStorage` — o briefing proíbe e o desenho atual (cookie `HttpOnly`)
  já está certo. A sessão em `localStorage` que existe em `session.ts` é **só** do modo mock e está
  documentada como tal.
- Avaliar `cookieCache` ligado com TTL curto para aliviar o rate limit.

---

## 10. Dependências entre as entregas

Encadeamento **após a decisão D-11** (Issue 3 antes da Issue 2):

```
onda 1 (paralela, 2 workers — o teto do AGENTS.md)
   Issue 1  fundação visual .......... style.css, components/ui, componentes compartilhados
   Issue 4  sessão ................... lib/auth, pages/auth, pi2-backend/src/lib/auth.ts
            └─ zero interseção de arquivos entre as duas

onda 2 (1 worker)
   Issue 3  paridade ................. backend novo + lib/api/* + queries.ts + pages/admin/arenas.tsx
            └─ entrega GET /managers, GET /courts/:id/recording-logs
               e TODOS os hooks de dados que a Issue 2 vai consumir

onda 3 (1 worker)
   Issue 2  gestão de quadras ........ pages/admin/quadras.tsx + pages/admin/components/*
            └─ consome a onda 1 (componentes) e a onda 2 (hooks e rotas)
```

- **Issue 1 → Issue 2 é bloqueante forte.** A Issue 2 consome `Tabs`, `Select`, `ToggleGroup`,
  `EditorialPageHeader`, `OperationalMetricStrip`, o inspetor/drawer e as ilustrações de estado.
  Fazer em paralelo garante conflito semântico — exatamente o caso F5-15 × FM-08 que o `AGENTS.md`
  registra: duas branches passam no CI isoladas e o defeito só existe depois do merge.
- **Issue 3 → Issue 2 é bloqueante, por decisão.** A D-11 trocou "aba atrás de flag" por "rota
  pronta antes da tela": o inspetor nasce com Câmeras, Replays, Marcas **e** Log contra backend
  real. Custa uma onda a mais e evita revisitar a tela.
- **Issue 4 é independente das outras três.** Toca `src/lib/auth/*`, `sign-in-flow.ts`,
  `sign-in.tsx` e `pi2-backend/src/lib/auth.ts`. É o par natural da Issue 1 na onda 1.

### Partição de arquivos — um dono único por arquivo

Regra do `AGENTS.md`: fora da sua partição, **relate e não toque**; se o conserto exigir cruzar a
linha, **pergunte antes**.

| Arquivo / diretório | Dono |
|---|---|
| `src/style.css` | Issue 1 |
| `src/components/ui/**` | Issue 1 |
| `src/components/{logo,repeteco-loader,empty-state,ilustracao,image-upload,media-placeholder}.tsx` | Issue 1 |
| `PRODUCT.md`, `DESIGN.md` | Issue 1 |
| `src/lib/auth/**`, `src/pages/auth/**`, `src/lib/schemas/sign-in-schema.ts` | Issue 4 |
| `pi2-backend/src/lib/auth.ts`, `pi2-backend/src/controllers/auth.controller.ts` | Issue 4 |
| `src/lib/api/**` (inclui `queries.ts`) | Issue 3 |
| `src/pages/admin/arenas.tsx` | Issue 3 |
| `pi2-backend/src/controllers/{arenas,quadras}.controller.ts`, `schemas/api.ts` | Issue 3 |
| `src/pages/admin/quadras.tsx`, `src/pages/admin/components/**` | Issue 2 |

`src/lib/api/queries.ts` era o risco de colisão de três issues. Com a D-11 ele tem **um dono só, a
Issue 3**, que roda antes da Issue 2 e entrega os hooks prontos. A Issue 2 apenas **lê** a camada de
dados; se precisar de um hook que não existe, **pergunta** em vez de editar.

## 11. Decisão de paleta — **APROVADA em 05/12/2026**

> **Decisão D-10 (05/12/2026): vale a paleta de marca azul `#103A9E` + amarelo `#F2C111`.** Do
> protótipo entra **tudo que não é cor**: composição editorial, faixa de métricas, agrupamento por
> arena, inspetor lateral, vocabulário técnico e aceleradores de teclado. A tipografia
> Poppins/Geologica é preservada. Violeta/citron **não** entram em nenhuma área.
>
> **Decisão D-11 (05/12/2026): a Issue 3 corre antes da Issue 2**, para que o inspetor nasça com as
> quatro abas funcionando contra rotas reais. Nada de aba atrás de flag.

O registro do conflito fica abaixo, porque é o que justifica a decisão.

Esta era a única decisão que **não** cabia a mim, porque o briefing e o repo apontavam para lados
diferentes e a escolha redefine todas as quatro issues.

- O briefing (seção 15) manda "preservar a personalidade visual concebida" no protótipo, e a
  seção 6 diz "seguir a identidade estabelecida no protótipo Stadium Control + Digital Playground".
- O `PRODUCT.md` (seção *Brand Commitments*) diz que o material de marca é **vinculante** e que
  "nome, slogan, logo e paleta **não se recriam** por conta própria".
- O `DESIGN.md` tem as medições de contraste que sustentam a paleta azul/amarela nos **dois temas**,
  e elas são critério de aceite de issue desde a F5-08.

A tipografia já está resolvida pelo briefing (seção 6.1: preservar a família atual). **A cor não.**

**Recomendação feita, e aprovada: Opção A — manter azul/amarelo e importar do protótipo tudo que
não é cor.**

Razões, na ordem em que pesam:

1. A logo, o símbolo, as 20 ilustrações, os 12 avatares, o loader e as 10 peças de motion **já
   estão produzidos em azul/amarelo** e já estão no `public/`. Trocar para violeta/citron
   invalida o kit inteiro e obriga a regerar tudo (`fonte/gerar_tudo.sh`) — custo alto, fora do
   escopo desta iniciativa, e com o mascote e as ilustrações a refazer.
2. O protótipo é declaradamente **só tema claro**. A aplicação tem tema escuro com contraste
   medido. Violeta/citron no escuro não tem nenhuma medição — reabre a F5-08 do zero.
3. O citron `#F5E600` é ainda mais claro que o `#F2C111`; como texto sobre fundo claro mede pior
   ainda. "A Regra do Amarelo Que Não Fala" vira mais restritiva, não menos.
4. **O valor do protótipo não está na cor.** Está na composição editorial, na faixa de métricas, no
   agrupamento por arena, no inspetor, no vocabulário técnico e nos aceleradores — e **tudo isso
   sobrevive intacto à paleta azul/amarela.** O próprio design spec define o princípio central como
   "não parecer um template administrativo com cores esportivas", o que é uma afirmação sobre
   composição, não sobre matiz.

A alternativa (Opção B) seria adotar violeta/citron como paleta da **área administrativa apenas**,
aceitando que `/admin` deixe de parecer o mesmo produto que `/app` — o que contraria o objetivo
declarado de "identidade visual consistente em todo o produto" (seção 11 do briefing).

---

## 12. Proposta de issues

Quatro issues, como o briefing pede, com o escopo corrigido pela auditoria. **Ordem de execução
após a D-11: onda 1 = Issues 1 e 4 em paralelo; onda 2 = Issue 3; onda 3 = Issue 2.** A numeração
abaixo é a do briefing, não a ordem de execução.

### Issue 1 — Fundação visual: vocabulário editorial Stadium Control

**Não** funda o design system (ele existe). **Estende** com o que o protótipo traz e falta:

- Primitivas ausentes: `Tabs`, `Select`, `ToggleGroup`, `Separator`, `ScrollArea` — via `shadcn add`,
  **preservando** `focus-visible:ring-[3px]` em `ring/70` (o CLI traz `/50` de volta).
- `EditorialPageHeader` (kicker, número de seção, título, apoio, grafismo, CTA duplo).
- `OperationalMetricStrip` — faixa tipográfica com divisores e números grandes em Geologica.
  Substitui `StatCard` como fundação; o design spec o proíbe nominalmente.
- Camada de rótulo técnico: índice de linha, código monoespaçado, `CameraStatusLabel` com rótulo
  textual + ícone (cor nunca sozinha).
- `InspectorPanel` genérico: lado a lado em desktop, drawer em tablet/mobile, foco controlado,
  Escape, devolve foco ao acionador.
- **Loader da marca onde hoje não está:** `RouteFallback`, `TableSkeleton`, botão pendente,
  `PullToRefresh`.
- **Estudo da logo com slogan** — demonstração HTML/CSS antes de aplicar, como o briefing pede.
- Corrigir o débito do `ImageUpload` (expor estado de upload e remover a leitura de DOM).
- **Corrigir o `PRODUCT.md`** quanto a uploads (item 7.4).
- Grafismos de marca: marcações de quadra, linhas de limite, círculo central como divisor/fundo —
  **sem** se confundir com dado real de posicionamento.

Preserva: Poppins/Geologica, tokens medidos, as regras nomeadas do `DESIGN.md`, zero
`@media (max-width)`, alvo de 44px, `prefers-reduced-motion`.

### Issue 2 — Redesign completo da gestão de quadras

Experiência integral de `/admin/quadras` para ADM e CLI, com os componentes próprios da página.
Abertura editorial, faixa de métricas (4 valores derivados), inventário agrupado por arena, busca
**client-side** (o contrato não tem `q`), filtros de disponibilidade e de status de câmera,
alternância lista/galeria, inspetor com 4 abas, atalhos `/` e `Ctrl/Cmd+K`.

Absorve as restrições do item 7.6 e corrige o defeito das **múltiplas câmeras por quadra**. Pela
D-11 a aba Log já nasce ligada a `GET /courts/:id/recording-logs`, entregue pela Issue 3 na onda
anterior — **não** há aba atrás de flag. Responsivo nos três tamanhos: tabela vira cartão no
estreito, inspetor vira painel de tela cheia.

### Issue 3 — Paridade frontend ↔ backend

- **`GET /managers`** (backend novo, ADM-only) → desbloqueia o cadastro de arena pelo ADM e remove a
  mensagem de `arenas.tsx:291`.
- **`GET /courts/:id/recording-logs`** (backend novo; o repositório já existe) → desbloqueia a aba
  Log. Pela D-11 esta rota é **pré-requisito** da Issue 2, não um complemento posterior.
- **Todos os hooks de dados que a Issue 2 vai consumir**, porque a Issue 3 é a dona de
  `src/lib/api/queries.ts`: replays por quadra, patrocinadores por quadra, logs por quadra, câmeras
  por quadra.
- Passar a usar as rotas de detalhe (`GET /courts/:id`, `/cameras/:id`, `/arenas/:id`) onde evitam
  derivação no cliente.
- **Fora de escopo, com justificativa:** `replay_metadado` (item 7.3) — enriquecimento, não
  desbloqueio. Issue separada no backlog.

### Issue 4 — Persistência de sessão e "Lembrar de mim"

Causa raiz **já medida** (item 9), o que torna esta a issue mais barata das quatro e dispensa fase
de investigação paga. Backend: política de sessão e honrar `rememberMe`. Front: `performSignIn`
passar o campo adiante. Critério de teste que **distingue fechar o navegador de sair de propósito**,
e que prova que desmarcar o checkbox muda o comportamento. Logout continua invalidando no servidor.

### Sobre os briefings de arte

A produção de artes fica para a conversa especializada, como o briefing manda. Mas o inventário
(item 4) mostra que o que falta é **pouco e específico** — não um pacote novo:

1. **Grafismo vetorial de quadra de areia** para o hero editorial (a quadra de vôlei de areia é a
   realidade dos clientes, e o Teco já é uma bola de vôlei).
2. **Capa de quadra sem modalidade declarada** — o schema **não tem** campo de modalidade, e o
   briefing proíbe inventá-la. `capas/capa-quadra.svg` já existe e é neutra; o briefing é para uma
   variante mais editorial, ainda neutra.
3. **Composição logo + slogan** para o cabeçalho, se o estudo da Issue 1 confirmar o potencial.

**Não** proponho ilustração de futsal: não há cliente de futsal, e o briefing manda não representar
todas as quadras como futebol. Se modalidade vier a importar de verdade, é evolução de banco —
issue própria, não arte.

---

## 13. Sugestões de futuras páginas para redesign

Priorizado, **para etapas seguintes** — não para esta iniciativa.

**P1 — onde a fundação paga mais rápido**

1. `/admin` (Dashboard ADM e Gestor) — hoje `stat-card` + `ranking-chart`; é o uso mais direto da
   faixa de métricas e do vocabulário editorial. 215 linhas.
2. `/admin/arenas` — já é tocada pela Issue 3; aplicar a identidade no mesmo movimento evita
   revisitar. 590 linhas, a maior página do admin.

**P2 — alto valor de marca, escopo contido**

3. `/sign-in` e `/sign-up` — primeira impressão do produto, e o único lugar onde a composição
   logo + slogan tem espaço natural. É também onde o loader da marca deveria estar e não está.
4. `/admin/patrocinadores` — inventário de mídia da arena; o protótipo já define o tratamento de
   "Marcas".
5. `/admin/solicitacoes` — fila de moderação; ganha com densidade informacional estilo Linear.

**P3 — exige cuidado extra, porque é mobile-first e já foi auditado**

6. `/app` (Home), `/app/replays`, `/app/replays/:id` — **a área do cliente é mobile-first por
   obrigação, não por estética**, e já passou por auditoria de 6 viewports × 14 rotas com 26
   achados. O vocabulário editorial do admin **não** se transplanta direto: densidade baixa no
   cliente é regra declarada no `DESIGN.md`. Redesenhar aqui exige nova fase de medição.
7. `/app/perfil`, `/app/solicitar-gestor`, 404 — polimento.

**Transversais** que a Issue 1 já cobre em parte e que valem issue própria depois: loader da marca
em todos os estados de carregamento, estados vazios com as 20 ilustrações já disponíveis, toasts e
notificações, formulários.

---

## 14. Riscos registrados

1. **Conflito semântico entre branches.** O caso F5-15 × FM-08 do `AGENTS.md`: duas branches
   passaram no CI isoladas e o defeito só existia depois do merge. Mitigação: partição de arquivos
   com dono único (item 10) e merge de lote em worktree descartável, com `tsc`/`eslint`/`vitest`
   rodados por mim, não aceitos do relatório do worker.
2. **`shadcn add` reverte o anel de foco.** Trazer `Tabs`/`Select` traz `ring/50` de volta, que
   reprova em contraste de indicador de foco. Tem de estar na spec da Issue 1 como armadilha
   explícita.
3. **Regressão de contraste no tema escuro.** Todo token novo precisa de medição nos dois temas;
   abaixo de 4,5:1 é defeito, não preferência.
4. **Cota de tokens.** Quatro issues, no máximo dois workers por janela, `opencode2` +
   `freellmapi/auto` no mecânico e Sonnet 5.5 `--effort medium` só onde há juízo. O que mais
   barateia é a spec: contrato tabelado, números de linha e decisões já fechadas.
5. **Rate limit de 100 req/min por IP** e CORS preso em `:5173`. Medição de layout em modo mock
   (`VITE_USE_MOCKS=true`), sem disputar cota.
6. **Dado de dev pode descrever o seed, não o código.** O caso `replay.criado_em` do `AGENTS.md`:
   um achado de gravidade alta descrevia o seed e a "correção" quebraria todo replay real em +3h.
   Todo achado contra o banco de dev vai ser confrontado com o código do backend antes de virar
   conserto.
