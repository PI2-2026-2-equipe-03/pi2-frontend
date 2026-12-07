# F6-04 — controle de acesso visual por perfil (seed final)

**Data:** 06/12/2026 · **Ambiente:** local (não há homologação) — front `main` em `7a4bfa0`
(`:5173`, API real), backend `pi2-backend` `main` em `75069f8`, seed final.
**Contas:** `usr@` (USER → `USR`), `cli@` (MANAGER → `CLI`), `adm@` (ADMIN → `ADM`) `tagravado.test`.

Auditoria automatizada com Playwright: login real, visita a cada rota, leitura dos menus visíveis e
contagem dos botões de ação restritos. Dados brutos em `auditoria.json`; um print por perfil × rota
(`<perfil>-<rota>.png`, 1280px) e os menus de 390px (`<perfil>-390-*.png`). Nenhuma resposta `429`.

**Resultado: nenhuma inconsistência.** Tudo o que cada perfil vê bate com as regras do código
(`nav-items.ts`, `RequireRole` em `routes.tsx`, `arena-agent.ts`, `DELETE_ROLES`).

## Rotas

| Rota | USR | CLI | ADM |
| --- | --- | --- | --- |
| `/app`, `/app/replays`, `/app/replays/:id`, `/app/arenas`, `/app/quadras`, `/app/perfil` | acessa | acessa | acessa |
| `/app/solicitar-gestor` | acessa | negado | negado |
| `/admin`, `/admin/quadras`, `/admin/patrocinadores`, `/admin/arenas` | negado | acessa | acessa |
| `/admin/solicitacoes` | negado | negado | acessa |
| Página após o login | `/app` | `/app` | `/admin` |

"Negado" é a tela **Acesso não permitido** com "Voltar para o início" (`usr-admin.png`). O ADM entra
direto na gestão por desenho (`sign-in-flow.ts`).

## Menus

| Menu | USR | CLI | ADM |
| --- | --- | --- | --- |
| App (1280px) | Início, Replays, Arenas, Quadras, **Solicitar gestão** | Início, Replays, Arenas, Quadras, **Gestão** | igual ao CLI |
| Gestão (1280px) | — | Dashboard, Quadras, Patrocinadores, Arenas | + **Solicitações** |
| App (390px): abas | Início, Replays, Arenas, Perfil | igual | igual |
| Perfil (390px): outras seções | Quadras, Solicitar gestão | Quadras, Gestão | Quadras, Gestão |
| Gestão (390px): abas / "Mais" | — | Dashboard, Quadras, Mais, App / Patrocinadores, Arenas | … / + Solicitações |

## Ações restritas

| Ação | Onde | USR | CLI | ADM |
| --- | --- | --- | --- | --- |
| Excluir replay | `/app/replays` (menu do card) e detalhe | não | sim | sim |
| Cadastrar patrocinador | `/admin/patrocinadores` | — | sim | sim |
| Nova quadra | `/admin/quadras` | — | sim | sim |
| Cadastrar arena | `/admin/arenas` | — | sim | sim |
| Coluna e ações do token do agente | `/admin/arenas` | — | não | sim |

## Escopo dos dados

O gestor vê só o que é dele: 10 quadras em 3 arenas em `/admin/quadras` (`cli-admin-quadras.png`),
contra 29 quadras em 17 arenas do ADM (`adm-admin-quadras.png`).

## Observações (sem defeito)

- Na auditoria, o seletor de "Cadastrar quadra" não achou o botão: o rótulo real é **"Nova quadra"**.
  Conferido nos prints; corrigido na tabela acima.
- A tela de acesso negado não mostra menu nem cabeçalho (decisão registrada em `routes.tsx`); a saída
  é o botão "Voltar para o início".
