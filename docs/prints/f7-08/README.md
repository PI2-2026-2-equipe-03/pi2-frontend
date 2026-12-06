# F7-08 — comprovantes

Capturas contra a API real (`VITE_USE_MOCKS=false`, dev server na 5173), contas do `db:seed`.
`medicoes.json`: `scrollWidth` x `clientWidth` e alvos < 44px por tela, sessão, tema e largura
(nenhuma rolagem horizontal; em 768/1280 os alvos de 36px são o modo `dense` do design system).

**Dado real:** 12 patrocinadores e 13 vínculos (ADM); 2 patrocinadores para o CLI (escopo do
servidor). Solicitações: o banco de dev não tinha nenhuma; criei **uma real** pela API como
`usr@tagravado.test` (aparece como pendente) e a **recusei pela interface** (estado recusada real).

**Interceptado (declarado):**

- `*-carregando-*`: resposta atrasada em 4 s.
- `*-erro-*`: requisição abortada.
- `patrocinadores-vazio-*`: `GET /sponsors` devolvendo `{data: []}`.
- `patrocinadores-quadras-*`: um patrocinador com os 12 `courtIds` reais.
- `solicitacoes-aprovadas-interceptado-*` / `recusadas-interceptado-*`: lista com 1 pendente, 1
  aprovada e 1 recusada fictícias (não existe aprovada real sem promover uma conta do seed).
- `solicitacoes-bloqueio-cli-1280.png`: **a tela de erro "Slot failed to slot" é o defeito
  pré-existente em `src/components/ui/button.tsx`** (ver o PR); o conteúdo continua bloqueado.
