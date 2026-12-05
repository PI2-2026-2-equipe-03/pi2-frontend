# F6-14 — comprovantes (API real)

Medido contra o backend real (`B6-29`: `GET /courts/mine`), via proxy que reescreve o `Origin`.

| Prova | cli@ (gestor) | adm@ |
| --- | --- | --- |
| `GET /courts/mine` | 200, **2 quadras / 1 arena** | 200, **12 quadras / 11 arenas** |
| `GET /courts` (vitrine) | 200, 12 quadras | 200, 12 quadras |
| Linhas em `/admin/quadras` | **2** | **12** |
| Opções no seletor de arena do formulário | **1** (`Arena Teste`) | **11** |
| `/app/arenas` / `/app/quadras` (vitrine) | 11 arenas / 12 quadras — inalterada | — |

Arquivos: `courts-mine-{cli,adm}.json` (resposta crua), `courts-showcase-*.json`,
`admin-quadras-*.png`, `admin-quadras-seletor-*.png`, `app-*-cli.png`.
Estados vazios (listas forçadas por `page.route`, auth real): `vazio-sem-quadra.png`,
`vazio-sem-arena.png`.

A solução provisória da spec (derivar escopo no cliente) caiu: o servidor escopa em `/courts/mine`.
