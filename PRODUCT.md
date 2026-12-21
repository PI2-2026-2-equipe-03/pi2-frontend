# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Dois públicos atendidos pelas **mesmas telas**, em celular, tablet e desktop (RNF-02):

- **Jogador / cliente da arena** — público primário, **mobile-first**. Está na quadra ou saindo
  dela, no celular, em rede móvel, logo depois do lance. Quer achar o clipe daquele lance e baixar
  no aparelho. Entra pela área `/app` (`/app/replays`, `/app/replays/:id`, `/app/arenas`,
  `/app/quadras`, `/app/perfil`).
- **Gestor (`CLI`) e administrador (`ADM`)** — desktop. Gerencia o conteúdo que a botoeira gera e o
  cadastro da operação: quadras, câmeras, patrocinadores, arenas e solicitações de gestor. Entra
  pela área `/admin`. O gestor vê apenas as quadras das arenas dele (`/courts/mine`).
- **Usuário comum (`USR`)** — perfil sem gestão; pode pedir promoção a gestor em
  `/app/solicitar-gestor`, moderada em `/admin/solicitacoes`.

## Product Purpose

O repeteco transforma um lance de quadra em clipe baixável sem que ninguém tenha que filmar. A
quadra tem câmera e um **botão físico**; quem apertou leva os últimos **30 segundos** (RF-05) como
clipe, e o jogador baixa pelo celular. Esta SPA é a única interface humana desse sistema: a captura
é do agente de gravação instalado na arena, a persistência é da API
([pi2-backend](https://github.com/PI2-2026-2-equipe-03/pi2-backend)).

Sucesso para o jogador: achou e baixou o clipe certo, no celular, em poucos toques, sem suporte.
Sucesso para o gestor: a operação da arena (quadras, câmeras, patrocinadores) fica gerenciável sem
acesso ao banco.

## Positioning

O diferencial é o **botão na quadra**: ninguém precisa estar gravando para o replay existir, e o
clipe nasce no momento do lance, não de uma edição posterior. Patrocínio por quadra está no modelo
de dados (`patrocinadores` com `duracao` e `valor`, vinculados a quadras) — o replay é também
inventário de mídia para a arena, não só lembrança do jogador.

## Operating Context

- **Arena de areia** com câmera e botoeira por quadra; o agente de gravação se autentica por token
  e reporta `lastContactAt`. Arena sem token ativo é estado real e visível.
- **Replay é perecível:** tem `expiraEm`. A interface precisa comunicar prazo, e `expiresAt` nulo
  significa "a API não mandou prazo", não "expirado".
- **Uso em rede móvel, sob sol, de pé.** Daí mobile-first, alvo de toque mínimo de 44px
  (`--tg-touch-target-min`), filtros em bottom sheet e bottom nav no app.
- **Duas mãos no código** (Kaik e Alan, mais QA), issues em sprints (`F<sprint>-<issue>`), cada uma
  em worktree própria. Convenções e fluxo em [`AGENTS.md`](AGENTS.md).
- A API precisa estar no ar para o app funcionar por inteiro; há **modo mock por domínio**
  (`VITE_USE_MOCKS`) para desenvolvimento e medição de interface sem backend.

## Capabilities and Constraints

Confirmado e implementado:

- Autenticação (Better Auth): `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`, com
  preservação do destino solicitado após login.
- Três perfis (`ADM`, `CLI`, `USR`) com gate de rota (`RequireRole`); `/admin` restrito a `ADM` e
  `CLI`.
- Listagem, detalhe e download de replays; perfil com edição de nome e foto; solicitação e
  moderação de gestor; CRUD de quadras e câmeras; patrocinadores; arenas.
- Tema claro/escuro persistido em `localStorage` (chave `repeteco-theme`, RNF-01).
- Camada de dados escrita à mão em `src/lib/api/*` sobre TanStack Query + axios; zod como única
  fonte de verdade de validação.

Restrições duráveis:

- **Backend só confia na origem `:5173`** (`CORS_ORIGINS`); outra porta devolve 403
  `Invalid origin`. **Rate limit de 100 req/min por IP.** Medição de layout não deve gastar essa
  cota — usa modo mock.
- `DELETE /courts/:id` leva câmeras, vínculos de patrocínio e replays junto; `DELETE /cameras/:id`
  não tem cascade.
- **Orval está configurado e nunca gerou código.** Não existe `src/lib/api/endpoints.ts` nem
  `src/lib/api/model/`; nada pode assumir que existam.
- `fotoUrl` de arena e quadra é nullable de propósito: o registro pode não ter foto e o backend
  responde `null`. Quem renderiza decide o placeholder.
- **O backend expõe upload de imagem:** `POST /uploads` (commit `64b6511` do `pi2-backend`), que
  recebe PNG, JPG ou WebP de até 5 MB e devolve a URL. O front o consome por `ImageUpload` em
  arena e quadra, com o contexto (`arena`, `court`, `sponsor`, `avatar`) como parâmetro de query; a resposta traz
  `url` e `key`, e a imagem fica convertida em WebP. Foto continua opcional: dá para
  salvar sem ela e enviar depois.
- Reserva de quadra e as rotas de câmeras/usuários do menu admin **não existem** — não são
  lacunas de interface a preencher por conta própria.

Terminologia do produto (a interface e o código usam estes termos, em pt-BR): **arena**, **quadra**,
**replay**, **câmera**, **patrocinador**, **gestor**, **botoeira**, **agente de gravação**.

Em aberto, deliberadamente:

- **Landing page deslogada**: decisão `D-09` (22/11/2026) a tirou do escopo imediato. A
  especificação está preservada em [`.specs/landing-repeteco.md`](.specs/landing-repeteco.md),
  inclusive com duas decisões ainda não tomadas (3 ou 4 passos em "Como funciona"; o que fazer com
  os itens de nav que exigem sessão).
- **Busca da Home: por arena ou por quadra?** (`D-03`) — hoje os dois modelos mentais convivem.
- **Futuro do orval** (gerar ou remover) é assunto de outra issue.

## Brand Commitments

O material de marca em `~/Documentos/img-repeteco/marca/` (logo, fonte, ícones, ilustrações,
social, motion, mascote "teco") é **vinculante**: nome, slogan, logo e paleta não se recriam por
conta própria. O protótipo do Figma é **referência e evidência, não contrato** — pode ser
contrariado quando erra (exemplo levantado: o hero do frame `Telainicial` põe duas palavras em
amarelo, contra a regra de marca de uma cor de destaque por vez).

- Nome, sempre em caixa baixa: **repeteco**. O app já se chamou *TaGravado*; nomes antigos em
  seeds e containers não são o nome do produto.
- Slogan oficial: *"Esse lance merece repeteco. Apertou o botão na quadra, o replay é seu."*
- Paleta de marca já em código (`src/style.css`): azul `#103A9E` (superfície e texto), azul escuro
  `#0B2A75`, amarelo `#F2C111`, fundo claro `#EAF1FB`.
- Tipografia já em código: **Poppins** para interface, **Geologica** para display e números.
- Regra de marca: **uma cor de destaque por vez** — numa frase, só uma palavra em amarelo.
- Voz: pt-BR, direta e coloquial para o jogador ("repeteco", "esse lance"); mensagens de erro
  claras e em pt-BR (RNF-05).

## Evidence on Hand

- **Kit de marca completo** em `~/Documentos/img-repeteco/marca/` (fora do repo), com `README.md`
  próprio.
- **Assets versionados** em `public/`: favicon, ícones PWA, `og-image.png`, avatares, ilustrações,
  `loader.svg`, `site.webmanifest`.
- **Comprovantes de entrega** anexados na própria issue do GitHub. Até a F7-21 ficavam em
  `docs/prints/<issue>/`; saíram da `main` e cada issue recebeu um comentário com as capturas.
- **Auditoria mobile executada** (20/11/2026): Playwright + Chromium, 6 viewports × 14 rotas, 140
  capturas, 26 achados (4 P0, 14 P1, 8 P2), consolidada em
  [`.specs/pendencias-fase-final.md`](.specs/pendencias-fase-final.md).
- **Relatório de teste em dispositivo real** em
  [`docs/relatorio-teste-dispositivo-real.md`](docs/relatorio-teste-dispositivo-real.md).
- **KT de arquitetura** em [`docs/kt/frontend-arquitetura.md`](docs/kt/frontend-arquitetura.md);
  justificativa da stack em [`docs/stack-frontend.md`](docs/stack-frontend.md).
- **Protótipo no Figma** (frame `Telainicial`, `40:2`, mais 8 telas de celular com bottom nav).
- **Não existe e não se inventa:** nenhuma arena em operação, nenhum depoimento, nenhum número de
  uso, nenhum preço de patrocínio, nenhum case. Há parceiro/interessado identificado, mas **nenhuma
  arena rodando hoje** — o app demonstra contra seed. Qualquer métrica de produto na interface vem
  da API (`/admin/metrics`) ou não vem.

## Product Principles

1. **O jogador decide em um toque, no celular, na quadra.** Fluxo do cliente é mobile-first por
   obrigação, não por estética: quem está no sol, de pé, não lê telas densas.
2. **Uma interface, dois públicos, sem telas paralelas.** As mesmas telas servem celular, tablet e
   desktop (RNF-02); o que muda é densidade e modelo de interação, não a funcionalidade.
3. **O botão físico é o produto.** Qualquer explicação do repeteco que omita a botoeira e os 30
   segundos perdeu o diferencial.
4. **Replay é perecível e a interface diz isso.** Prazo, estado (`pending`/`available`/`deleted`) e
   ausência de prazo são informações distintas, nunca colapsadas.
5. **Nada de dado inventado.** Sem arena em operação, a interface não finge número, depoimento ou
   catálogo; estado vazio honesto vale mais que vitrine falsa.

## Accessibility & Inclusion

**Contraste WCAG AA é obrigatório** (4,5:1 em texto) e já é critério de aceite de issue — a F5-08
mediu e corrigiu tokens de tema por isso; achado abaixo de 4,5:1 é defeito, não preferência. Alvo
de toque mínimo de 44px está em token (`--tg-touch-target-min`, WCAG 2.5.5) e é consumido pela
responsividade. Os demais critérios AA (teclado, leitor de tela, foco) são desejáveis e não
bloqueiam entrega: nenhum padrão formal além do contraste foi exigido pelo cliente ou pela
disciplina. Radix UI já entrega primitivas acessíveis por padrão (RNF-05) e `MotionConfig
reducedMotion="user"` respeita redução de movimento nos layouts `app` e `admin`.
