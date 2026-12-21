# Estudo: logo + slogan — veredito

**Issue:** F7-01 (#148) · **Data:** 05/12/2026 · **Demonstração:** [`index.html`](./index.html)
(abra no navegador a partir do repo; as capturas estão em `docs/prints/f7-01/estudo-logo-slogan-*.png`, fora da `main` — veja a issue #148 ou o [commit `c0777be`](https://github.com/PI2-2026-2-equipe-03/pi2-frontend/blob/c0777be/docs/prints/f7-01)).

Slogan oficial (`PRODUCT.md`): _"Esse lance merece repeteco."_, com o apoio _"Apertou o botão na
quadra, o replay é seu."_

## Veredito

**Aplicar, só em superfície de abertura. Não aplicar no cabeçalho.**

| Onde | Decisão | Por quê |
|---|---|---|
| Cabeçalho (`SiteHeader`, 4rem) | **Não** | Medido a 390px: entre o botão de menu (44px) e o avatar (44px) sobram **246px**; logo + divisor + slogan em uma linha pedem **288px**. O slogan quebra em 2 linhas de 11px (o piso da escala) ou é cortado. O cabeçalho é a mesma faixa nas três áreas e carrega navegação: acrescentar texto de apoio ali compete com a função. |
| Abertura: troca de área (`RouteFallback`), login/cadastro, estado vazio de marca | **Sim**, composição **empilhada** | Sem botão nem avatar disputando a faixa, o slogan sobe para 16px e a composição respira. Em branco sobre o azul: 7,59:1 no claro, 5,99:1 no escuro (cabeçalho `#1E4BB8`). |
| Desktop 1280px, cabeçalho | Cabe, **mas não compensa** | Cabe lado a lado, porém só num dos três tamanhos: a logo mudaria entre breakpoints, e a regra do sistema é a logo estar **sempre no mesmo lugar nas três áreas**. |

## Regras da composição aprovada

1. **Slogan todo em branco** (ou `white/90`), nunca com "repeteco" em amarelo. A logo já carrega o
   "e" amarelo; um segundo amarelo na mesma composição viola **A Regra do Instante** (variante D do
   estudo, reprovada).
2. Slogan em **Poppins 500**, sem Geologica (A Regra do Número de Placar: Geologica é número e
   display, não frase).
3. A frase de apoio ("Apertou o botão…") é opcional e fica em `white/75`, 14px. **Exceção:** sobre a fotografia do `AuthLayout` (gradiente diagonal translúcido sobre `auth-bg.webp`) o contraste medido no pior pixel com `white/75` é 3,94:1; sobe-se para `white/90` (4,85:1 no mesmo fundo medido `rgb(83,105,144)`).
4. Sobre fundo claro usa a logo `logo-horizontal.svg` do kit e o slogan em `text-muted-foreground`
   (5,07:1).
5. Área de proteção do guia de marca: meia altura do símbolo em volta.

## O que isto implica

- **Nenhuma arte nova.** A composição é `Logo` + um `<p>`; por isso **não há briefing de arte para
  logo + slogan** (a spec só pede briefing se o estudo concluir que vale produzir arquivo).
- **Fora desta issue:** aplicar em `RouteFallback` é da F7-01 mas ficou para o PR de seguimento
  junto com o login, que pertence à F7-04 (`src/pages/auth/**`). Registrado como pendência no PR.
- A peça `slogan.png` do kit (`~/Documentos/img-repeteco/marca/social/`) segue valendo para
  compartilhamento; este estudo trata da composição **na interface**.
