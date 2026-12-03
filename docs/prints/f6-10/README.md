# F6-10: comprovantes (modo mock e backend simulado)

O backend estava fora do ar: nada aqui foi validado contra a API real.
As capturas vêm de três execuções do Playwright:

- **Mock** (`01`–`10`): perfil `ADM`, tela `/admin/solicitacoes`, `VITE_USE_MOCKS=true`.
- **Mock, perfil `CLI`** (`10`): rota `/admin/solicitacoes` bloqueada pelo guard de perfil (apenas ADM acessa).
- **Contrato de rede** (`11`, `12`): `VITE_USE_MOCKS=false` com um backend simulado por `page.route`, para conferir método, caminho e corpo das chamadas reais (GET `?status=PENDING` e PATCH com `{"status":"APPROVED"}`; 409 com o envelope do backend).

| Captura | O que mostra |
| --- | --- |
| 01 | Lista do ADM: solicitações pendentes em tabela (desktops) |
| 02 | Filtro `Aprovadas` |
| 03 | Diálogo de confirmar aprovar (aviso de e-mail ao gestor + irreversível) |
| 04 | Toast "Solicitação aprovada" depois de confirmar |
| 05 | Diálogo de confirmar recusar |
| 06 | Filtro `Recusadas` |
| 07 | Estado vazio quando não há pendentes |
| 08, 09 | 390px: lista em cards e diálogo de aprovar em viewport estreita, sem rolagem horizontal |
| 10 | Perfil `CLI`: rota bloqueada, sem acesso à tela |
| 11 | Wire: GET `?status=PENDING` então PATCH `/api/manager-requests/7` com `{"status":"APPROVED"}` → 200 |
| 12 | Wire: 409 do backend → mensagem "Esta solicitação já foi analisada" no toast, linha mantida |
