# Comprovantes da F7-02 — gestão de quadras

Capturas feitas contra a API real (backend local, seed de `db:seed`), em Chromium via Playwright.

- `{adm,cli}-{light,dark}-{390,768,1280}-{lista,galeria,inspetor}.png` — matriz de viewport × tema × visualização, nas duas sessões.
- `adm-inspetor-{cameras,replays,marcas,log}-1280.png` e `cli-inspetor-*` — abas do inspetor com o dado real do seed (Câmeras e Marcas têm dado; Replays e Log aparecem vazios, com a origem do dado).
- `adm-inspetor-camera-vazia-1280.png` — quadra sem câmera vinculada.
- `adm-inspetor-{replays,log}-com-dados-1280.png` — **respostas interceptadas**: o seed só tem replays `excluido` (a API devolve só os disponíveis) e nenhum `gravacao_log`. As respostas simuladas seguem o contrato real.
- `adm-carregando-1280.png`, `adm-erro-pagina-1280.png`, `adm-inspetor-erro-1280.png` — carregamento e erros (erros por interceptação de rede).
- `adm-vazio-busca-1280.png`, `adm-multiplas-cameras-1280.png`, `adm-confirmacao-exclusao-quadra-1280.png`.
- `fluxo-selecao-filtro-atalho.webm` — busca por `/`, filtro, seleção por teclado, abas, Escape e galeria.

Nas 12 combinações de sessão × tema × largura: `scrollWidth == clientWidth` (sem rolagem horizontal), galeria sem overflow. O botão com o nome da quadra mede menos de 44px porque a área de toque é o `::after`, que cobre a linha inteira.
