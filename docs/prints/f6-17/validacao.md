# F6-17 — validação da conversão do horário de gravação

Etapa 1 entregue (a Etapa 2 depende de `pi2-backend#84`).

## O que entrou

| Commit | O que fez |
| --- | --- |
| `9cec04a` | função única em `src/lib/dates.ts` |
| `2c744f8` | `mappers.ts` passa a usá-la, nas duas projeções |
| `9191ea6` | teste de unidade sob fuso diferente de UTC-3 |

`recordingInstant()` em `src/lib/dates.ts` decide a ordem:
`recordedAt` → `recordingDate` + `recordingTime` compostos **explicitamente em
`America/Fortaleza`** → `createdAt` como último recurso, com o motivo comentado.
Sem dependência nova: `Intl.DateTimeFormat` com `timeZone` dá o offset.

## Saída real da validação

```
$ npx tsc -b && npx eslint src && npx vitest run

 RUN  v5.1.0 /home/kaik/orca/workspaces/pi2-frontend/f6-17-horario

 Test Files  2 passed (2)
      Tests  30 passed (30)
   Start at 10:17:35
   Duration  205ms (import 53%, tests 23%, worker 12%, transform 11%)


$ TZ=Europe/Lisbon npx vitest run

 RUN  v5.1.0 /home/kaik/orca/workspaces/pi2-frontend/f6-17-horario

 Test Files  2 passed (2)
      Tests  30 passed (30)
   Start at 13:17:36
   Duration  130ms (import 52%, tests 18%, transform 18%, worker 12%)
```

`TZ=Asia/Tokyo`, `TZ=America/New_York` e `TZ=UTC` também passam com 30/30.

### O teste pega a regressão que ele existe para pegar

Reintroduzindo o caminho B (`new Date("${data}T${hora}")`, string sem fuso) dentro
de `recordingInstant`, o teste quebra:

- `TZ=America/Fortaleza` (a máquina): **7 testes falham**
- `TZ=Europe/Lisbon`: **13 testes falham**

Ou seja: a regressão morre antes de chegar em qualquer tela, inclusive na zona
"bonitinha", onde o valor antigo por acaso coincidia.

## Lista e detalhe, lado a lado

Valores lidos do banco de desenvolvimento (`data_geracao`, `hora_geracao`,
`criado_em`) para os replays da tabela da issue:

| replay | `data_geracao` | `hora_geracao` | `criado_em` | antes, na lista | depois, na lista | detalhe |
| --- | --- | --- | --- | --- | --- | --- |
| `…-0001` | `2026-11-29` | `10:00:00` | `2026-11-29 13:00:00+00` | `2026-11-29T13:00:00.000Z` | `2026-11-29T13:00:00.000Z` | `2026-11-29T13:00:00.000Z` |
| `…-0003` | `2026-11-29` | `12:00:00` | `2026-11-29 15:00:00+00` | `2026-11-29T15:00:00.000Z` | `2026-11-29T15:00:00.000Z` | `2026-11-29T15:00:00.000Z` |

O valor **não mudou** nestas linhas — coincidia com `createdAt`. O que muda é a
origem: antes era `criado_em` (o nascimento da linha), agora é o relógio de
parede da quadra composto em Fortaleza.

### O cenário em que a divergência aparecia

O seed grava `CURRENT_DATE, '10:00:00', ..., now()`. Rodado às 15:30 (UTC-3),
para um replay "das 10:00":

| | antes | depois |
| --- | --- | --- |
| lista | `2026-11-29T18:30:00.000Z` | `2026-11-29T13:00:00.000Z` |
| detalhe | `2026-11-29T13:00:00.000Z` | `2026-11-29T13:00:00.000Z` |

Mesmo replay, uma hora só, nas duas telas.

## O que não foi feito, e por quê

- **Backend de desenvolvimento está caído**, e não por esta issue: o container
  `tagravado-backend-dev` está `unhealthy` há dois dias com
  `ERR_MODULE_NOT_FOUND: Cannot find package '@fastify/multipart' imported from
  /app/src/controllers/uploads.controller.ts`. Como não há endpoint, as duas
  respostas HTTP reais não puderam ser coladas — as colunas vieram do banco por
  `psql` direto e a conversão, da função nova.
- **Mock com TZ diferente do UTC-3**: `src/lib/api/mocks/replays.ts:23-40` monta
  `recordingDate`/`recordingTime` com getters **locais do navegador** (não de
  Fortaleza), então sob `TZ=Asia/Tokyo` o mock passa a discordar do detalhe por
  construção do próprio mock. É coerência de fixture, fora da partição desta
  issue — relatado aqui e não tocado.
- **Nenhuma tela foi alterada**, nem `queries.ts`, `navigation/*`,
  `_layouts/admin.tsx`, `image-upload.tsx`; o `expiresAt` e o comentário de
  `replays.ts:97-99` ficaram como estavam.