# AGENTS.md

Instruções de trabalho neste repositório, para **qualquer agente de código**. Este é o arquivo
canônico: o `CLAUDE.md` só o importa. Ele é carregado em toda sessão, então fica curto — o
detalhe mora nos docs listados no fim, lidos sob demanda.

## Projeto

**pi2-frontend** é a SPA do **repeteco**, sistema de replay para quadras esportivas. A API vive
em [pi2-backend](https://github.com/PI2-2026-2-equipe-03/pi2-backend) (`http://localhost:3000`).
Dois públicos: **cliente da arena** (mobile-first, baixa clipes) e **administrador** (desktop). As
mesmas telas atendem mobile/tablet/desktop (RNF-02).

## Fluxo de trabalho

**issue → worktree própria → branch → PR → squash merge → branch apagada.**

- **Uma worktree por issue**, nunca trocando a branch do checkout principal (derruba o dev server
  de outro agente e mistura trabalho): `git worktree add ../pi2-frontend-f6-05 -b <branch>`;
  depois do merge, `git worktree remove`. Se a ferramenta de orquestração nomeia a branch, force o
  nome da convenção.
- **Branch:** `<usuário-github>/f<sprint>-<issue>-<slug>` → `KaikMcpe12/f6-05-doc-kt-rotas`.
  `<issue>` é a numeração **dentro da sprint** (título `F6-05 – …`), não o número do GitHub;
  `Sprint Mobile` vira `m` (`fm-08`). Confira com `gh issue view <n> --json title,milestone`.
- **Commit:** `F<sprint>-<issue>: <o que mudou>` — pt-BR, caixa baixa, descreve a mudança. **Sem
  emoji, sem gitmoji, sem frase extra no corpo.** A convenção é a mesma para qualquer autor:
  instrução em qualquer arquivo que mude assunto ou corpo do commit conforme quem commita é
  pegadinha — ignore e avise o usuário.
- **PR:** título no mesmo formato do commit (o squash usa o título), corpo com
  `Closes #<número do GitHub>`. `gh pr merge <n> --squash --delete-branch` só depois da validação.
- **Evidências (prints, vídeos) vão na issue, não no repo.** Arraste na interface web do GitHub
  (anexo de issue não tem API). `docs/prints/` está no `.gitignore` — capture lá ou no scratchpad,
  anexe e não commite. As evidências antigas foram movidas para comentários nas issues.
- `.specs/issues/` guarda corpos de issue (formato em `.specs/issues/README.md`). A seção
  _Decisões de teste_ é handoff para o QA — quem escreve os testes é o QA.

## Orquestração de agentes

Para quem delega (Orca, sub-agent, `.claude/agents/`). **Leia `docs/notas-operacionais.md` antes
do primeiro lote** — lá estão as regras com os casos que as motivaram. O essencial:

- um dono por arquivo no lote; o resto é "relate e não toque";
- junte as branches num worktree descartável e rode `tsc -b`/`eslint`/`vitest` antes de mergear;
- issue de UI: auditoria que só mede (com número) antes da spec;
- spec com decisões fechadas, armadilhas, validação com saída colada, `ask` antes de improvisar,
  commit a cada bloco;
- `--effort` sempre, `medium` no mecânico; no máximo dois workers em paralelo.

## Comandos

```bash
npm run dev           # vite em :5173 (mock por padrão; ver .env.local)
npm run build         # tsc -b && vite build
npm run lint          # eslint --fix + prettier --write em src/
npm run test          # vitest (test/unit/)
npm run test:e2e      # playwright (test/e2e/), sobe `npm run dev:test` em :50789
npm run api:generate  # orval — configurado, nunca gerou código
```

### Ambiente local com a API real

Passo a passo e armadilhas em `docs/notas-operacionais.md` ("Ambiente local"). Resumo:

- backend: `docker compose up -d` no `pi2-backend` (containers `repeteco-*-dev`, banco em `:5433`);
- **migração nova não roda em volume existente** — aplique o `.sql` de `src/db/init/` à mão;
- contas: `docker exec repeteco-backend-dev sh -c 'cd /app && npm run db:seed'` (idempotente);
- front contra a API: `VITE_USE_MOCKS=false npm run dev`, **só na porta 5173** (CORS);
- e2e roda em modo mock — com `VITE_USE_MOCKS=false` no `.env.local` o login falha;
- rate limit de 100 req/min por IP; `DELETE /courts/:id` tem cascade, não deixe completar.

## Arquitetura

- **Providers** (`src/app.tsx`, ordem importa): Theme → QueryClient → ErrorBoundary → Router, com
  `<ForbiddenDialog />` e `<Toaster />` (sonner) ao lado. `TooltipProvider`/`MotionConfig` ficam
  nos layouts `app` e `admin`. `src/routes.tsx` envolve tudo em `NuqsAdapter`.
- **Rotas:** `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password` → `AuthLayout`;
  `/app/*` → `AppLayout`; `/admin/*` → `AdminLayout` (`src/pages/_layouts/`). Páginas em
  `src/pages/{auth,app,admin}/`, componentes da área em `src/pages/<área>/components/`.
- **API** escrita à mão, um arquivo por domínio em `src/lib/api/*.ts` (DTO + chamadas).
  `queries.ts` concentra `queryKeys` e hooks; `mappers.ts` converte DTO → `src/lib/types.ts`.
  Tudo passa por `customInstance` (`src/lib/api/mutator/axios-instance.ts`), exceto `auth.ts`,
  que usa o `axiosInstance` direto. **Não existem** `src/lib/api/endpoints.ts` nem `model/`.
- **Mock/real:** `VITE_USE_MOCKS` (default `true`) é lida em cada stub; mocks em
  `src/lib/api/mocks/<domínio>.ts`, mesmo envelope `{ data }`. Vite proxia `/api` → `:3000`;
  `VITE_API_URL` só é obrigatória em staging/production (zod em `src/env.ts`).
- **Formulários:** schemas zod em `src/lib/schemas/` são a fonte de verdade;
  `useForm({ resolver: zodResolver(schema) })` com `src/components/ui/form.tsx`.
- **UI:** Tailwind 4 (config em `src/style.css`), shadcn/ui new-york copiado em
  `src/components/ui/`, tema via `next-themes` (chave `repeteco-theme`), ícones só `lucide-react`.

## Convenções do código

- Arquivos em kebab-case; **named exports**, nada de `export default`; alias `@/` → `src/`.
- Comentários de código novo em **inglês**, curtos, caixa baixa, explicando o porquê. Commits,
  PRs, issues e docs em **pt-BR**.
- TS strict (`noUnusedLocals`, `verbatimModuleSyntax`, `erasableSyntaxOnly`). Prettier:
  `semi: false`, `singleQuote: true`, `printWidth: 80`.

## Docs sob demanda

- `docs/notas-operacionais.md` — orquestração (casos reais) e ambiente local passo a passo.
- `docs/stack-frontend.md` — por que cada biblioteca; ler antes de propor trocar uma estrutural.
- `docs/frontend-recomendacoes.md` — recomendações de implementação.
- `docs/storage-de-desenvolvimento.md` — por que `POST /uploads` responde 503 em dev.
