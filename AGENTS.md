# AGENTS.md

Instruções de trabalho neste repositório, para **qualquer agente de código** — não só o Claude.
Este é o arquivo canônico: o `CLAUDE.md` apenas o importa e guarda o que é específico do Claude
Code. Mudança de convenção entra aqui.

## Projeto

**pi2-frontend** é a SPA do **repeteco**, sistema de replay para quadras esportivas. Este repo
contém apenas a interface — a API vive em
[pi2-backend](https://github.com/PI2-2026-2-equipe-03/pi2-backend) e precisa estar rodando em
paralelo (por padrão em `http://localhost:3000`) para o app funcionar completamente.

Dois públicos: **cliente da arena** (mobile-first, baixa clipes) e **administrador** (desktop,
gerencia conteúdos). As mesmas telas atendem mobile/tablet/desktop (RNF-02).

## Fluxo de trabalho

Toda issue segue o mesmo ciclo:
**issue → árvore de trabalho isolada → branch → PR → squash merge → branch apagada.**

### 1. Uma árvore de trabalho por issue

Cada issue é desenvolvida numa **árvore de trabalho própria** (`git worktree`), nunca trocando a
branch do diretório principal.

O motivo é operacional: várias issues podem estar em andamento ao mesmo tempo, inclusive em
agentes diferentes na mesma máquina. Trocar de branch num checkout compartilhado derruba o dev
server de quem está no ar, mistura trabalho em andamento e faz um agente sobrescrever o do outro.
Em árvores separadas cada issue tem seu próprio checkout, sua própria porta e seu próprio estado
de build.

```bash
git worktree add ../pi2-frontend-f6-05 -b KaikMcpe12/f6-05-doc-kt-rotas
```

Ferramentas de orquestração criam a árvore por você. Se a sua nomeia a branch com um prefixo
próprio, **force o nome da convenção na criação** — é daí que vem a inconsistência do histórico
antigo (`KaikMcpe12/f5-25-…`, `f5-27-…` e `fix/…` convivendo no mesmo repo).

A árvore é descartável e nunca aparece no GitHub. Depois do merge:

```bash
git worktree remove ../pi2-frontend-f6-05
```

### 2. Nome da branch

```
<seu-usuário>/f<sprint>-<issue>-<slug>
```

| Parte           | De onde vem                                                   | Exemplo                                 |
| --------------- | ------------------------------------------------------------- | --------------------------------------- |
| `<seu-usuário>` | como o GitHub te identifica                                   | `KaikMcpe12`, `alanbfx`                 |
| `<sprint>`      | o milestone da issue                                          | `Sprint 6` → `6`, `Sprint Mobile` → `m` |
| `<issue>`       | a numeração **dentro da sprint**, que está no título da issue | `F6-05 – …` → `05`                      |
| `<slug>`        | 2 a 4 palavras em caixa baixa, sem acento                     | `doc-kt-rotas`                          |

Resultado: `KaikMcpe12/f6-05-doc-kt-rotas`, `alanbfx/fm-08-feedback-otimista`.

Dois erros fáceis, os dois já cometidos antes:

- **`<issue>` não é o número da issue no GitHub.** `F6-05 – Elaboração da Documentação de KT…` é a
  issue **#111**, e a branch é `f6-05`, não `f6-111`. O número do GitHub só aparece no `Closes`
  do PR.
- **`<sprint>` não é sempre dígito.** A Sprint Mobile corre em paralelo ao cronograma acadêmico e
  produz `fm-*`.

Confira os dois antes de criar a branch:

```bash
gh issue view <número> --json number,title,milestone
```

### 3. Commits

```
F<sprint>-<issue>: <o que mudou>
```

- Em **pt-BR**, caixa baixa depois do prefixo, descrevendo a mudança — não o arquivo tocado.
- **Sem emoji e sem gitmoji.** `:sparkles:`/`:lipstick:` aparecem no histórico antigo; a convenção
  foi abolida no PR #92.
- Exemplo: `F6-05: documenta o mapeamento de rotas por perfil`.

### 4. Pull request e merge

```bash
git push -u origin HEAD
gh pr create --base main --title "F6-05: documenta o mapeamento de rotas por perfil" \
             --body "Closes #111"
```

- O PR **exige** a branch no `origin` — não existe PR no GitHub a partir de branch só local. O que
  não persiste é a branch _depois do merge_, e a árvore de trabalho local.
- Corpo com `Closes #<número do GitHub>`, para a issue fechar junto com o merge.
- Merge só **depois da validação**: verificação manual com print ou vídeo anexado à issue, como o
  time já faz.
- Merge por squash, apagando a branch no mesmo comando:

```bash
gh pr merge <número do PR> --squash --delete-branch
```

Com squash o assunto que entra na `main` vem do **título do PR** quando a branch tem mais de um
commit — mais uma razão para o título do PR seguir o mesmo formato do commit.

### 5. Specs das issues

`.specs/issues/` guarda o corpo das issues em markdown (formato híbrido decidido com o time:
`Estimativa`, `Critérios de Aceitação`, `Entrega Esperada`, `Comprovante de Entrega` por fora;
`User Stories`, `Decisões de implementação`, `Decisões de teste`, `Fora de escopo` por dentro).
A seção _Decisões de teste_ é **handoff para o QA**, não tarefa de quem implementa.

## Orquestração de agentes

Vale para qualquer agente que **delegue trabalho a outro**: workers do Orca, sub-agents do Claude
Code (`.claude/agents/`), ou o que mais apareça. Tudo abaixo saiu de erro cometido, não de teoria.

### Quem escreve a spec particiona os arquivos

**Um autor só escreve as specs de um lote.** Não ponha dois agentes a especificar issues que se
sobrepõem — eles propõem mudanças no mesmo arquivo e os filhos colidem.

Toda spec de lote carrega **a lista de arquivos que são do worker e a lista do que ele não pode
tocar**, com a regra: _fora da sua partição, relate e não toque; se o conserto exigir cruzar a
linha, pergunte antes_. Cada arquivo tem **um dono único** — quando dois itens caem no mesmo
arquivo, o arquivo inteiro vai para um dos dois e o outro é avisado de quem faz a parte dele.

O motivo é concreto: a F5-15 trocou a chave de cache para `['quadras','list',params]` enquanto a
FM-08 escrevia com `setQueryData(['quadras'])`, que casa chave exata. **As duas branches passaram no
CI isoladas e o defeito só existia depois do merge** — a linha não saía da tela, "Desfazer" virava
no-op e o `DELETE` partia de qualquer forma. Conflito semântico não aparece como conflito de texto.

### Revise o merge, não só cada branch

Antes de mergear um lote, **junte as branches num worktree descartável e rode o build ali**. Revisar
cada PR isolado não encontra o que só existe na combinação.

```bash
git worktree add --detach /tmp/merge-test origin/<branch-a>
cd /tmp/merge-test && git merge --no-commit --no-ff origin/<branch-b>
```

E rode `npx tsc -b`, `npx eslint src` e `npx vitest run` **você mesmo** em cada árvore, em vez de
aceitar a saída que o worker relatou.

### Audite antes de especificar, quando a informação está nos pixels

Issue aberta de UI (usabilidade, responsividade, acessibilidade) não se especifica lendo código.
Rode uma **fase de auditoria que não edita nada** e só mede, antes de escrever a spec de
implementação. Exigências que fazem a auditoria valer:

- **Número, não impressão.** Contraste sem a razão calculada é ruído; alvo de toque sem o retângulo
  medido também. Meça por script (o Playwright já é dependência) e use a imagem como ilustração.
- **Cada achado diz a que issue pertence** (`F6-01`, `F6-06`, `ambas`, `backlog`) e se o conserto é
  **token global ou classe local**. É esse campo que permite particionar depois.
- **Diga o que passou.** A matriz de rota × breakpoint atende critério de aceite por si.
- O relatório em markdown serve como o **"documento"** que o campo _Extra_ das issues pede.

**Comprovantes entram em commit**, em `docs/prints/<issue>/` — a convenção já existe no repo
(`docs/prints/f4-02/`, `f5-06/`, `f5-08/`…). Relatório longo de auditoria em markdown pode ficar
junto. E anexo de imagem em issue do GitHub **não tem API**: para aparecer na issue, os arquivos se
arrastam na interface web, mas versionados eles ficam de qualquer forma.

### Dimensione modelo e esforço

- **Sonnet** no mecânico com spec fechado; **Opus** só onde há decisão de desenho ou investigação de
  causa. Tarefa de uma ou duas linhas que você mesmo já especificou: faça direto, sem agente.
- **Passe `--effort` sempre.** O padrão é `high` e isso é desperdício no mecânico, onde `medium`
  entrega igual. `high` fica para o que exige juízo. Esquecer a flag já custou uma janela inteira de
  cota.
- **No máximo dois workers em paralelo por janela.** O que estoura a cota é o número de agentes
  simultâneos, não a versão do modelo.
- **Não desça de versão para economizar.** Sonnet 5 e Sonnet 5.5 custam o mesmo (US$ 2 / US$ 10 por
  milhão), e Sonnet 4.6 custa **mais** (US$ 3 / US$ 15); a Anthropic tem baixado o preço nas versões
  novas. A economia real está em **Haiku** (US$ 0,10 / US$ 0,50, ~20× mais barato) para o
  verdadeiramente mecânico.
- **O que mais barateia não é o modelo, é o levantamento prévio.** Spec que chega com o contrato do
  backend tabelado (parâmetros, tipos, códigos de erro, nomes de campo), números de linha e as
  decisões de desenho já fechadas faz Sonnet dar conta de tarefa que, com spec vago, exigiria Opus e
  ainda voltaria errada.

### Spec de worker: o que não pode faltar

- **As decisões de desenho já tomadas**, marcadas como tomadas, para o worker não redecidir.
- **As armadilhas conhecidas.** Exemplos reais: o seed de replay em hora cheia faz um filtro de
  minuto exato _parecer_ funcionar; a flag `ENDPOINT_READY` liga o GET junto com o DELETE.
- **A validação, com a ordem de colar a saída real.** "Passou" sem saída não conta.
- **Ordem dos commits**, porque é por ela que a revisão acontece.
- **`ask` antes de improvisar.** Vale: workers já corrigiram diagnóstico errado do orquestrador mais
  de uma vez.
- **Commitar enquanto avança**, cada bloco coerente, sem acumular até o fim. Três workers caíram no
  limite de uso com trabalho real feito e **zero commits**.

### Desconfie do dado de dev antes de consertar o produto

Achado medido contra o banco de dev pode estar descrevendo o seed, não o código. Confirme lendo o
backend e o histórico antes de aceitar o conserto proposto.

Caso real: o seed gravava `replay.criado_em` com hora fixa, sem relação com `hora_geracao`, e um
agente concluiu — com gravidade alta — que o front devia parar de usar `createdAt`. A troca
consertaria 10 linhas de seed e **quebraria todo replay real em +3h**, porque `criado_em` é
`timestamptz` e `data_geracao + hora_geracao` é wall-clock sem fuso.

## Comandos

```bash
npm run dev           # vite dev server em http://localhost:5173 (host 0.0.0.0, strictPort)
npm run build         # tsc -b && vite build
npm run lint          # eslint --fix + prettier --write em src/
npm run format        # apenas prettier --write em src/
npm run preview       # preview do build de produção
npm run test          # vitest run (testes de unidade em test/unit/)
npm run test:coverage # vitest run --coverage (relatório em coverage/)
npm run test:e2e      # playwright test (testes e2e em test/e2e/)
npm run test:e2e:ui   # playwright test --ui (modo interativo)
npm run dev:test      # vite na porta 50789, modo test — é o webServer do playwright
npm run api:generate  # orval (configurado, mas nunca gerou código — ver "Camada de API")
```

Alternativa via Docker: `docker compose up` (sobe o dev server mapeando `.:/app`, com
`CHOKIDAR_USEPOLLING=true`).

**Observação sobre `api:generate`**: lê de `http://localhost:3000/api/openapi.json` — o backend
precisa estar no ar para rodar.

### Trabalhar contra a API real (armadilhas do ambiente)

- **O backend só confia na origem `:5173`** (`CORS_ORIGINS`). Em qualquer outra porta, chamada
  autenticada volta **403 `Invalid origin`** — não é bug de front. Dois agentes não cabem na 5173 ao
  mesmo tempo: o segundo sobe numa porta livre e reescreve o header `Origin` com um proxy
  descartável, **sem alterar `vite.config.ts`**.
- **Rate limit de 100 requisições/min por IP**, e `/auth/get-session` conta. Varredura automatizada
  estoura sozinha, e workers paralelos dividem a mesma cota. Para medir layout, contraste, caixa de
  elemento ou `scrollWidth` **não é preciso API real** — use modo mock (`npm run dev`) e não dispute
  cota.
- **As contas de autenticação não vêm do `docker compose up`.** O override monta
  `src/db/seed/seed.sql`, que o Postgres só executa em volume novo, e ele popula arena/quadra/replay
  mas **não** as contas do Better Auth. Essas vêm de um script TS que o compose nunca chama:

```bash
docker exec tagravado-backend-dev sh -c 'cd /app && npm run db:seed'
```

Isso cria `adm@tagravado.test`, `cli@tagravado.test` (gestor, dono das arenas, vê `/admin`) e
`usr@tagravado.test`. É idempotente, então serve para repor dado que um teste consumiu.

- **Exclusão segura em teste:** `DELETE /cameras/:id` não tem cascade e o seed recria as câmeras por
  UUID fixo. Já `DELETE /courts/:id` leva câmeras, vínculos de patrocínio e replays junto — não
  deixe completar numa validação.

### Testes

Há duas suítes, ambas com arquivos em `test/`:

- **Unidade: Vitest** (`vitest.config.ts`) — roda `test/unit/**/*.test.ts` em ambiente `node`, com
  alias `@/`. Cobertura via `v8` sobre `src/lib/**/*.ts`, excluindo `mocks/` e `mutator/`.
- **E2E: Playwright** (`playwright.config.ts`) — roda `test/e2e/` contra
  `http://localhost:50789`, subindo o dev server sozinho (`npm run dev:test`). Reporter `html`,
  trace na primeira retentativa.

Quem escreve os testes neste projeto é o QA.

## Arquitetura

### Bootstrap e providers

- `src/main.tsx` monta `<App />` dentro de `StrictMode`.
- `src/app.tsx` empilha providers em ordem fixa (importa): **Theme → QueryClient → ErrorBoundary →
  Router**, com `<ForbiddenDialog />` e o `<Toaster />` do `sonner` ao lado do router.
- **`TooltipProvider` e `MotionConfig` não ficam aqui** — vivem nos layouts `app` e `admin`, para a
  área de autenticação não carregá-los (ver o comentário em `src/app.tsx`).
- `src/routes.tsx` define `createBrowserRouter` com um wrapper `NuqsAdapter` acima de todas as
  rotas (query params gerenciados por `nuqs` em qualquer tela).

### Rotas e layouts

Três áreas, cada uma com seu layout em `src/pages/_layouts/`:

- `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password` → `AuthLayout`
- `/app`, `/app/replays`, `/app/replays/:id`, `/app/arenas`, `/app/quadras`, `/app/perfil`,
  `/app/solicitar-gestor` → `AppLayout` (área autenticada do cliente)
- `/admin`, `/admin/quadras`, `/admin/patrocinadores` → `AdminLayout`
- `/` e `*` redirecionam para `/sign-in`; dentro de `/admin` há um catch-all próprio.

O mapeamento completo de rota → requisito é a issue #111 (F6-05).

Páginas vivem em `src/pages/{auth,app,admin}/*.tsx`. Componentes específicos de cada área ficam em
`src/pages/<área>/components/`.

### Camada de API (TanStack Query + axios)

- A camada é **escrita à mão**, um arquivo por domínio em `src/lib/api/*.ts` (`arenas.ts`,
  `quadras.ts`, `replays.ts`, `cameras.ts`, `metrics.ts`, `auth.ts`, `me.ts`,
  `manager-requests.ts`, `patrocinadores.ts`). Cada um exporta o DTO do backend e as funções de
  chamada daquele domínio.
- `src/lib/api/queries.ts` é o ponto único de leitura: concentra `queryKeys` e os hooks
  `useQuery`/`useMutation`. `src/lib/api/mappers.ts` converte DTO → tipo de domínio
  (`src/lib/types.ts`).
- O **orval está configurado** (`orval.config.ts`, script `api:generate`) mas **nunca gerou
  código**: não existem `src/lib/api/endpoints.ts` nem `src/lib/api/model/`. A dependência e a
  config ficam mantidas de propósito; decidir o futuro delas é assunto de outra issue. **Não
  escreva código assumindo que esses arquivos existem.**
- Todas as chamadas passam pelo mutator `src/lib/api/mutator/axios-instance.ts`
  (`customInstance`), ponto único para interceptors, baseURL e auth — **com uma exceção**:
  `src/lib/api/auth.ts` usa o `axiosInstance` exportado direto, pela mesma instância e com os mesmos
  interceptors, só sem o `cancel()` do wrapper.
- `queryClient` configurado em `src/lib/react-query.ts` (padrão `staleTime` 5min / `gcTime` 10min
  — ver `docs/stack-frontend.md`).
- Dev: `vite.config.ts` proxia `/api` → `http://localhost:3000`. A env `VITE_API_URL` só é
  obrigatória em `staging`/`production` (validado por zod em `src/env.ts` — boot quebra cedo se
  faltar).
- **Toggle mock/real por domínio**: a flag `VITE_USE_MOCKS` (default `true`) é consumida em cada
  stub de `src/lib/api/*.ts`. Em modo mock, o stub devolve dados de
  `src/lib/api/mocks/<domínio>.ts` com o mesmo envelope `{ data: ... }` do backend. Páginas usam
  `useQuery` sem saber da flag.

### Formulários e validação

- **Zod schemas são a única fonte de verdade** — vivem em `src/lib/schemas/`. Os tipos TS são
  inferidos via `z.infer<typeof schema>`.
- Padrão: `useForm({ resolver: zodResolver(schema) })` com os primitivos do shadcn em
  `src/components/ui/form.tsx`.
- O mesmo zod valida `import.meta.env` em `src/env.ts`.

### Estilo e UI

- **Tailwind CSS 4** via `@tailwindcss/vite` — configuração vive em `src/style.css`
  (`@theme inline`, tokens de marca repeteco, variáveis shadcn para claro/escuro).
- **shadcn/ui estilo "new-york"** (`components.json`): componentes copiados para
  `src/components/ui/` — editáveis, não são dependência. Base color `neutral`, CSS variables
  ligadas.
- **Tema** gerenciado pelo `next-themes` via `ThemeProvider` em `src/components/theme/` (persiste
  em `localStorage` com chave `repeteco-theme` — RNF-01).
- **Ícones apenas do `lucide-react`**: regra ESLint (`no-restricted-imports`) bloqueia
  `react-icons`.
- Sem CSS Modules ou CSS-in-JS. Classes do Tailwind são auto-ordenadas pelo
  `prettier-plugin-tailwindcss`.

## Convenções do código

- Arquivos em **kebab-case** (`sign-in.tsx`, `theme-toggle.tsx`).
- **Named exports** sempre; nada de `export default`.
- **Idioma**: comentários de código em **inglês**, curtos, caixa baixa, explicando o **porquê** e
  não o quê — e **só em código novo**, sem reescrever os comentários antigos em pt-BR. Commits,
  PRs, issues e documentação em **pt-BR**.
- Path alias **`@/`** → `src/` (replicado em `tsconfig.app.json` e `vite.config.ts`).
- TypeScript strict com `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`,
  `erasableSyntaxOnly`.
- Prettier: `semi: false`, `singleQuote: true`, `printWidth: 80`, `arrowParens: 'always'`.
- `.claude/**` e `.agents/**` são skills versionadas, ignoradas pelo ESLint e fora do app.

## Documentação adicional

- `README.md` — quickstart (Docker e Node local), estrutura resumida, time.
- `docs/stack-frontend.md` — justificativa longa da stack (personas, decisões, trade-offs). Ler
  antes de propor trocar bibliotecas estruturais.
- `docs/frontend-recomendacoes.md` — recomendações de implementação.
- `docs/storage-de-desenvolvimento.md` — por que `POST /uploads` responde 503 em dev, e os
  dois caminhos para destravar o upload de imagem.
- `.specs/` — pendências e corpos de issue; `.specs/issues/README.md` explica o formato.
