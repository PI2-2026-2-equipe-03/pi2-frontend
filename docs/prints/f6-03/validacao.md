# F6-03 — integração das telas dos requisitos importantes

**Data:** 06/12/2026 · **Ambiente:** local — **não existe ambiente de homologação**; a validação foi
feita contra o backend de desenvolvimento. Front `main` em `7a4bfa0` (`:5173`,
`VITE_USE_MOCKS=false`), backend `pi2-backend` `main` em `75069f8` (`:3000`), seed final.

## Situação por requisito

| RF | Tela | Rotas consumidas | Situação | Evidência |
| --- | --- | --- | --- | --- |
| RF-03 | `/admin` (ADM) | `GET /admin/metrics` | integrada | `adm-dashboard-*.png`, `dashboard-adm.webm` |
| RF-04 | `/admin` (gestor) | `GET /manager/metrics` | integrada | `cli-dashboard-*.png`, `dashboard-gestor.webm` |
| RF-07 | `/admin/patrocinadores` | `GET/POST/PATCH/DELETE /sponsors`, `POST /uploads` | integrada | `docs/prints/f5-03/` |
| RF-11 | `/forgot-password`, `/reset-password` | `POST /auth/forgot-password`, `POST /auth/reset-password` | integrada | `docs/prints/f5-03/` |

Nenhuma tela lê dado fixo fora da camada `src/lib/api/` (busca por `@/lib/mocks` fora dos mocks: zero).

## Métricas: tela × resposta da API

| Perfil | Campo da API | API | Tela |
| --- | --- | --- | --- |
| ADM | `activeUsers` / `totalCourts` / `totalReplays` | 4 / 29 / 239 | 4 / 29 / 239 |
| ADM | `mostAccessedCourts` | 5 quadras | ranking com 5 |
| Gestor | `totalReplays` / `totalSponsors` / `courts.length` | 135 / 4 / 10 | 135 / 4 / 10 |
| Gestor | `peakHours` | `22:00` (3 acessos) | `22:00 · 3 acessos` |

Cada perfil chama **só** a sua rota (ADM nunca chama `/manager/metrics`, e vice-versa). O seed não
traz downloads; para exercitar os rankings, alguns replays foram baixados via
`GET /replays/:id/download` antes da captura.

## Observações

- Nos prints de 390px em página inteira, a barra inferior fixa aparece no meio da captura: é efeito
  do `fullPage`, não da tela.
- **Backlog:** os rankings mostram só o nome da quadra, e o seed repete nomes entre arenas
  ("Quadra 1" três vezes). Sem a arena ao lado, as linhas ficam ambíguas.
