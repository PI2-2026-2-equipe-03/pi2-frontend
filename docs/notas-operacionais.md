# Notas operacionais

Detalhamento das regras resumidas em `AGENTS.md` — "Orquestração de agentes" e
"Ambiente local com a API real". Leia isto antes de despachar o primeiro lote de
workers de uma sprint, ou antes da primeira integração contra o backend real
numa sessão nova. Para o dia a dia mecânico, o resumo do `AGENTS.md` já basta.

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

**Comprovantes vão na issue, não em commit.** Anexo de imagem em issue do GitHub não tem API: as
capturas se arrastam na interface web. Gere-as em `docs/prints/<issue>/` (está no `.gitignore`) ou
no scratchpad, anexe e descarte. Até a F7-21 elas eram versionadas; foram tiradas da `main` e cada
issue recebeu um comentário com as imagens apontando para o commit `c0777be`, onde ainda existem.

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

## Ambiente local com a API real

Conferido em 21/12/2026. O backend fica em `../pi2-backend`.

1. **`.env` do backend:** copie `.env.example` e preencha `BETTER_AUTH_SECRET`. `CORS_ORIGINS` e
   `BETTER_AUTH_URL` ficam em `http://localhost:5173`. `S3_*` vazio é esperado em dev (upload
   responde 503 — ver `docs/storage-de-desenvolvimento.md`).
2. **Subir:** `docker compose up -d --build` no backend. Sobe `repeteco-db-dev` (Postgres em
   `:5433`), `repeteco-backend-dev` (`:3000`, hot reload), `repeteco-mailpit-dev` (e-mails em
   `http://localhost:8025`) e `repeteco-seed-dev`, que roda o seed TS e sai.
3. **Migrações:** `src/db/init/*.sql` só roda quando o volume do banco é **novo**. Em volume
   existente, toda migração que chegou depois precisa ser aplicada à mão (são idempotentes):

```bash
cd ../pi2-backend
docker exec -i repeteco-db-dev sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
  < src/db/init/021_padrao_composicao_camera.sql
```

   Sintoma de migração faltando: 500 em rota nova com `relation ... does not exist` no log do
   backend. Para recomeçar do zero, `docker compose down -v` (apaga **todos** os dados).
4. **Contas:** `docker exec repeteco-backend-dev sh -c 'cd /app && npm run db:seed'` (idempotente,
   serve para repor dado que um teste consumiu). Senha = prefixo + `@Tagravado2026`:

| E-mail                   | Senha               | Perfil                              |
| ------------------------ | ------------------- | ----------------------------------- |
| `adm@tagravado.test`     | `Adm@Tagravado2026` | administrador                       |
| `cli@tagravado.test`     | `Cli@Tagravado2026` | gestor, dono das arenas, vê `/admin` |
| `gestor2@tagravado.test` | `Ges@Tagravado2026` | segundo gestor                      |
| `usr@tagravado.test`     | `Usr@Tagravado2026` | atleta                              |
| `atleta@tagravado.test`  | `Atl@Tagravado2026` | atleta                              |

5. **Front:** `.env.local` com `VITE_USE_MOCKS="true"` é o padrão (e o que o e2e espera). Para a
   API real, sem editar o arquivo: `VITE_USE_MOCKS=false npm run dev` (variável do processo vence
   o `.env.local`).
6. **Conferir:** `curl localhost:3000/api/health` responde `{"status":"ok"}`; `npm run build`,
   `npm run test` e `npm run test:e2e` passam.

## Trabalhar contra a API real (armadilhas do ambiente)


- **O backend só confia na origem `:5173`** (`CORS_ORIGINS`). Em qualquer outra porta, chamada
  autenticada volta **403 `Invalid origin`** — não é bug de front. Dois agentes não cabem na 5173 ao
  mesmo tempo: o segundo sobe numa porta livre e reescreve o header `Origin` com um proxy
  descartável, **sem alterar `vite.config.ts`**.
- **Rate limit de 100 requisições/min por IP**, e `/auth/get-session` conta. Varredura automatizada
  estoura sozinha, e workers paralelos dividem a mesma cota. Para medir layout, contraste, caixa de
  elemento ou `scrollWidth` **não é preciso API real** — use modo mock (`npm run dev`) e não dispute
  cota.
- **Exclusão segura em teste:** `DELETE /cameras/:id` não tem cascade e o seed recria as câmeras por
  UUID fixo. Já `DELETE /courts/:id` leva câmeras, vínculos de patrocínio e replays junto — não
  deixe completar numa validação.
