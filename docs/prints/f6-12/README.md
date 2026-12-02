# F6-12: comprovantes (modo mock e backend simulado)

O backend estava fora do ar: nada aqui foi validado contra a API real.
As capturas vêm de três execuções do Playwright:

- **Mock** (`01`–`11`): perfil `ADM`, tela `/admin/arenas`.
- **Mock, perfil `CLI`** (`12`–`18`): com o guard de rota levantado só localmente, porque o cadastro
  está dormente até a B6-20 (#64). O guard não entrou em nenhum commit.
- **Contrato de rede** (`19`, `20`): `VITE_USE_MOCKS=false` com um backend simulado por `page.route`,
  para conferir método, caminho e corpo das chamadas reais.

| Captura | O que mostra |
| --- | --- |
| 01 | Lista do ADM: foto, nome, cidade, endereço e código |
| 02 | Botão de cadastrar indisponível para o ADM, com a explicação e o link do backend |
| 03–06 | Edição, foto removida, envio da foto, falha 503 do armazenamento |
| 07, 19 | Exclusão de arena com quadras: 409 com saída para `/admin/quadras` |
| 08, 09 | Token do agente: avisos antes de gerar e revogação do anterior depois |
| 10, 11 | 390px: lista em cards e formulário com viewport de teclado aberto (390x420) |
| 12–18 | Perfil `CLI`: sem token, cadastro, validação nos limites, sucesso, 503 sem bloquear |
| 20 | Wire: upload 503 e cadastro sem `fotoUrl` |
