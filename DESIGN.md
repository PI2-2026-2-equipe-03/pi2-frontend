---
name: repeteco
description: Replay de quadra esportiva — apertou o botão, o lance é seu.
colors:
  brand-blue: '#103a9e'
  brand-blue-dark: '#0b2a75'
  brand-yellow: '#f2c111'
  brand-bg: '#eaf1fb'
  brand-text: '#103a9e'
  primary: 'oklch(0.36 0.16 265)'
  primary-foreground: 'oklch(1 0 0)'
  background: 'oklch(0.97 0.008 240)'
  foreground: 'oklch(0.24 0.03 260)'
  card: 'oklch(1 0 0)'
  muted: 'oklch(0.96 0.005 260)'
  muted-foreground: 'oklch(0.52 0.02 260)'
  accent: 'oklch(0.94 0.018 265)'
  accent-foreground: 'oklch(0.3 0.1 265)'
  border: 'oklch(0.92 0.006 260)'
  ring: 'oklch(0.36 0.16 265)'
  sidebar: 'oklch(0.25 0.14 265)'
  sidebar-foreground: 'oklch(0.97 0.008 240)'
  success: 'oklch(0.53 0.15 155)'
  warning: 'oklch(0.65 0.14 62)'
  danger: 'oklch(0.58 0.2 25)'
  info: 'oklch(0.54 0.19 250)'
typography:
  display:
    fontFamily: 'Geologica, system-ui, sans-serif'
    fontSize: '2.75rem'
    fontWeight: 700
    lineHeight: 1.1
  headline:
    fontFamily: 'Poppins, system-ui, sans-serif'
    fontSize: '2.125rem'
    fontWeight: 700
    lineHeight: 1.15
  title:
    fontFamily: 'Poppins, system-ui, sans-serif'
    fontSize: '1.375rem'
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: 'Poppins, system-ui, sans-serif'
    fontSize: '1rem'
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: 'Poppins, system-ui, sans-serif'
    fontSize: '0.875rem'
    fontWeight: 500
    lineHeight: 1.4
  caption:
    fontFamily: 'Poppins, system-ui, sans-serif'
    fontSize: '0.6875rem'
    fontWeight: 500
    lineHeight: 1.3
rounded:
  sm: '0.225rem'
  md: '0.425rem'
  lg: '0.625rem'
  xl: '0.825rem'
  full: '9999px'
spacing:
  touch-min: '44px'
  touch-comfortable: '48px'
  header: '4rem'
  card-padding: '16px'
  screen-padding: '16px'
  screen-padding-md: '32px'
components:
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.primary-foreground}'
    typography: '{typography.label}'
    rounded: '{rounded.md}'
    padding: '8px 16px'
    height: '{spacing.touch-min}'
  button-primary-hover:
    backgroundColor: 'oklch(0.36 0.16 265 / 0.9)'
  button-brand:
    backgroundColor: '{colors.brand-yellow}'
    textColor: '{colors.brand-blue-dark}'
    typography: '{typography.label}'
    rounded: '{rounded.md}'
    padding: '8px 16px'
    height: '{spacing.touch-min}'
  button-brand-hover:
    backgroundColor: 'oklch(0.84 0.16 86 / 0.9)'
  button-brand-outline:
    backgroundColor: 'transparent'
    textColor: '{colors.brand-text}'
    typography: '{typography.label}'
    rounded: '{rounded.md}'
    padding: '8px 16px'
    height: '{spacing.touch-min}'
  button-brand-outline-hover:
    backgroundColor: '{colors.brand-blue}'
    textColor: '#ffffff'
  button-outline:
    backgroundColor: '{colors.background}'
    textColor: '{colors.foreground}'
    rounded: '{rounded.md}'
    padding: '8px 16px'
    height: '{spacing.touch-min}'
  button-ghost-hover:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.accent-foreground}'
  card:
    backgroundColor: '{colors.card}'
    textColor: '{colors.foreground}'
    rounded: '{rounded.xl}'
    padding: '{spacing.card-padding}'
  input:
    backgroundColor: 'transparent'
    textColor: '{colors.foreground}'
    typography: '{typography.body}'
    rounded: '{rounded.md}'
    padding: '4px 12px'
    height: '{spacing.touch-min}'
  chip-active:
    backgroundColor: '{colors.brand-blue}'
    textColor: '#ffffff'
    typography: '{typography.label}'
    rounded: '{rounded.full}'
    padding: '6px 16px'
  chip-inactive:
    backgroundColor: '{colors.muted}'
    textColor: '{colors.muted-foreground}'
    typography: '{typography.label}'
    rounded: '{rounded.full}'
    padding: '6px 16px'
  badge-brand:
    backgroundColor: '{colors.brand-yellow}'
    textColor: '{colors.brand-blue-dark}'
    typography: '{typography.label}'
    rounded: '{rounded.md}'
    padding: '2px 8px'
  site-header:
    backgroundColor: '{colors.brand-blue}'
    textColor: '#ffffff'
    height: '{spacing.header}'
    padding: '0 16px'
  bottom-nav-item-active:
    backgroundColor: '{colors.brand-yellow}'
    textColor: '{colors.brand-blue-dark}'
    typography: '{typography.caption}'
    rounded: '{rounded.full}'
    height: '56px'
---

# Design System: repeteco

## Overview

**Creative North Star: "A Fita Rebobinando"**

O repeteco é um sistema sobre um gesto: algo acabou de acontecer, e você volta trinta segundos. Essa
rebobinada não é metáfora decorativa — ela já está no material. O "e" da logo gira -360° no hover, o
loader da marca se desenha, estala a seta e rebobina, e a transição de rota entra com 6px de subida
e sai sozinha. Todo movimento do sistema é curto, tem retorno e termina onde começou. Nada desliza
para fora da tela e fica lá.

A fita é o azul — `#103A9E`, institucional, a superfície onde o produto mora: cabeçalho, sidebar,
botão primário. O amarelo `#F2C111` é o instante do lance: aparece onde você está e onde é para
tocar, e em nenhum outro lugar. Essa é a tensão que carrega o sistema inteiro, e é por isso que ele
não precisa de gradiente, neon ou textura para ter identidade. Densidade é baixa no cliente e sobe
no admin — a variante `dense` (`width ≥ 48rem` **e** `pointer: fine`) é o único lugar onde o sistema
permite apertar as medidas, e ela testa o ponteiro, não só a largura, porque celular na horizontal e
tablet são largos e continuam sendo dedo.

**Anti-referência confirmada:** dashboard SaaS genérico. Cinza sobre cinza, card com métrica vazia,
ilustração corporativa de bonequinho. O repeteco é esporte jogado em quadra de areia, não ferramenta
de escritório — mesmo na área do gestor.

**Key Characteristics:**

- Azul como superfície, amarelo como instante — uma cor de destaque por vez.
- Tátil e confiante: todo botão afunda (`scale 0.98`), a nav vibra, nada acontece em silêncio.
- Alvo de toque de 44px **por padrão**, não como exceção mobile.
- Plano em repouso: sombra é resposta a estado, não enfeite de superfície.
- Movimento com retorno: 150/250/400ms, `cubic-bezier(0.16, 1, 0.3, 1)`, sempre reversível.
- `prefers-reduced-motion` é tratado como requisito, não cortesia: até o spinner vira pulso.

## Colors

Paleta de duas forças — um azul de marca que serve de superfície e um amarelo que só aparece no
momento decisivo — sobre neutros levemente azulados (`oklch` com croma ~0.005–0.03 em hue 240–265),
nunca cinza puro.

### Primary

- **Azul Repeteco** (`#103A9E`): a superfície da marca. Cabeçalho de toda área, chip de filtro
  ativo, selo. Sempre com texto branco sobre ele.
- **Azul Repeteco Profundo** (`#0B2A75`): o texto que vai **sobre** o amarelo — botão `brand`,
  badge `brand`, pílula ativa da bottom nav. É o par obrigatório do amarelo, nunca branco.
- **Azul de Interface** (`oklch(0.36 0.16 265)`): o `primary` do shadcn, usado em botão padrão,
  anel de foco e link. Mais escuro que o azul de marca de propósito, para passar AA como texto.

### Secondary

- **Amarelo Repeteco** (`#F2C111`): o instante do lance. Pílula ativa da navegação, botão `brand`,
  o "e" da logo, selo de patrocinador, anel de foco **sobre o cabeçalho azul**. É a única cor
  saturada que o sistema repete.

### Tertiary

- **Azul Névoa** (`#EAF1FB`): fundo de seção e de bloco destacado em claro. No escuro o mesmo token
  vira `#0F172A`, ou seja: é um papel, não um valor.
- **Azul Noturno** (`oklch(0.25 0.14 265)`): a sidebar. Superfície escura em qualquer tema — a
  sidebar não acompanha o tema, ela é sempre a faixa escura da marca.

### Neutral

- **Branco Macio** (`oklch(0.97 0.008 240)`): o fundo da aplicação em claro. Branco puro fica
  reservado ao card, que precisa se separar dele.
- **Preto Macio** (`oklch(0.24 0.03 260)`): o texto. Nunca `#000`.
- **Cinza de Apoio** (`oklch(0.52 0.02 260)`): texto secundário, label, placeholder. O valor é
  `0.52` e não `0.55` por medição: `0.55` mede 4,45:1 no fundo e reprova em AA; `0.52` mede 5,07:1.
- **Borda Fantasma** (`oklch(0.92 0.006 260)`): borda e divisor. Card usa `border/70`, ainda mais
  leve.

### Status

- **Verde Confirmado** (`oklch(0.53 0.15 155)`), **Âmbar Atenção** (`oklch(0.65 0.14 62)`),
  **Vermelho Perda** (`oklch(0.58 0.2 25)`), **Azul Informação** (`oklch(0.54 0.19 250)`): cada um
  com seu `-foreground` próprio. Status nunca é comunicado só por cor — vem com ícone ou texto.

### Named Rules

**A Regra do Instante.** O amarelo marca onde você está e qual é a ação principal, e nada mais. Uma
ocorrência por tela; a raridade é o efeito. Duas palavras amarelas na mesma frase (como o hero do
Figma propõe) violam a regra de marca.

**A Regra das Duas Famílias de Azul.** `--tg-brand-blue` é superfície, `--tg-brand-text` é texto.
Elas têm o mesmo valor em claro (`#103A9E`) e **valores diferentes no escuro** justamente porque uma
cor que funciona atrás de texto branco não funciona como texto: a superfície usada como texto mede
2,47:1 no escuro, e o token de texto mede 7,03:1 no fundo e 5,83:1 no card. Nunca unifique os dois.

**A Regra do Amarelo Que Não Fala.** Amarelo nunca é cor de texto sobre fundo claro: mede 1,69:1. Só
funciona como superfície (com azul profundo em cima) ou como anel de foco **sobre o azul do
cabeçalho**, onde opaco mede 5,85:1 em claro e 4,51:1 no escuro. Fora do cabeçalho, o anel de foco é
`ring-ring`. Não unifique os dois.

## Typography

**Display Font:** Geologica (fallback system-ui) — display e números.
**Body Font:** Poppins (fallback system-ui, -apple-system, Segoe UI, Roboto) — toda a interface.
**Label/Mono Font:** pilha de sistema (`ui-monospace`), sem fonte monoespaçada de marca. É a voz da
camada de rótulo técnico (kicker, índice de linha, código), sempre em `text-2xs` ou maior.

**Character:** Poppins é geométrica, aberta e amigável sem ser infantil — é a voz normal do produto.
Geologica entra onde o número precisa ter peso de placar: duração, data, métrica, display. O
pareamento é intencionalmente próximo (as duas são geométricas), então a diferença vem do **papel**,
não de contraste tipográfico barulhento. Só quatro pesos existem no build — 400, 500, 600, 700,
subconjunto latino — e a escala é modular ~1.25 ajustada à mão.

### Hierarchy

- **Display** (Geologica 700, `2.75rem`): número ou palavra única que é o assunto da tela.
- **Headline** (Poppins 700, `2.125rem`): título de tela.
- **Title** (Poppins 600, `1.375rem`): título de seção e de card.
- **Body** (Poppins 400, `1rem`): texto corrido e valor de campo. Input usa `text-base` (16px) de
  propósito: abaixo disso o iOS dá zoom no foco.
- **Label** (Poppins 500, `0.875rem`): botão, badge, item de navegação, label de formulário.
- **Caption** (Poppins 500, `0.6875rem` / `text-2xs`): rótulo da bottom nav e metadado denso. É o
  menor tamanho do sistema; nada abaixo dele.

### Named Rules

**A Regra do Número de Placar.** Geologica é para número e display. Parágrafo em Geologica é erro:
ela não foi escolhida para ser lida em bloco.

**A Regra dos 16px no Campo.** Todo input nasce em `text-base`. Reduzir a fonte de um campo para
caber em layout faz o iOS dar zoom e o usuário perder o contexto da tela.

## Layout

O shell é fixo e idêntico nas três áreas: cabeçalho azul grudado no topo (`4rem` + inset superior do
aparelho, via `--tg-header-height`), conteúdo rolando por baixo, e a navegação mudando de forma com
o espaço — **bottom nav até `lg`, sidebar de `14rem` a partir de `lg`**. Nunca as duas ao mesmo
tempo.

- **Padding de tela:** `1rem` no celular, `2rem` de `md` para cima (`p-4 md:p-8`).
- **Breakpoints:** os do Tailwind (`sm 640`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1536`), mais a
  variante própria `dense` (`width ≥ 48rem` **e** `pointer: fine`), que é a única autorizada a
  reduzir altura de controle.
- **Zero `@media (max-width)`.** O sistema é mobile-first de verdade: o estilo base é o do celular e
  as variantes somam para cima. Regra de largura máxima é regressão.
- **Barra fixa reserva seu próprio espaço.** Bottom nav reserva `3.5rem + 1px + safe-area`; barra de
  ação fixa reserva `4.5rem + 1px + safe-area`; `scroll-padding-bottom` do `html` acompanha, e o
  toast sobe junto via `--tg-toast-lift`. O bug clássico deste componente é o último item da lista
  ficar atrás da barra — a reserva existe para isso.
- **Área segura do aparelho** entra por token (`--tg-safe-area-top/bottom`, `env()` com fallback
  zero), consumida como `pt-safe-top` / `pb-safe-bottom`.
- **Tabela vira card.** Em telas estreitas, dado tabular do admin se reempilha em cartão; não existe
  rolagem horizontal de tabela como solução.
- **Camadas por token** (`--z-index-*`): dropdown 40, sticky 50, sidebar 55, overlay 60, modal 70,
  popover 80, tooltip 90, toast 100. A bottom nav fica em `sticky` (50), **abaixo** do overlay (60),
  de propósito: o bottom sheet cobre a barra em vez de disputar a faixa com ela.

### Named Rules

**A Regra do Alvo de 44px.** `h-touch-min` (44px, WCAG 2.5.5) é o **padrão** de botão, input e item
de navegação; `dense` reduz para 36/40px só com ponteiro fino. Quando o visual não pode crescer, a
área cresce sem ele: o utilitário `touch-hitbox` estica o alvo por pseudo-elemento.

## Elevation & Depth

**Plano em repouso; sombra é resposta a estado.** Superfície parada quase não tem sombra — card
nasce em `shadow-sm` e a borda `border/70` é o que de fato o separa do fundo. A sombra entra quando
algo acontece: hover de card, hover de botão `brand`, cabeçalho que ganha `shadow-md` ao rolar
(`useScrolled(8)`), e o que realmente flutua (dialog, sheet, popover). No escuro a opacidade das
sombras sobe (0.3–0.5 contra 0.04–0.12 no claro), porque sombra escura sobre fundo escuro desaparece.

### Shadow Vocabulary

- **`--shadow-xs`** (`0 1px 2px / 0.06`): input e botão `outline` em repouso. Quase um traço.
- **`--shadow-sm`** (`0 1px 3px / 0.08 + 0 1px 2px / 0.04`): card e cabeçalho parado.
- **`--shadow-card` / `--shadow-card-hover`**: o par de repouso e resposta do card. O hover é
  genuinamente maior (`0 12px 24px / 0.1`), não um incremento invisível.
- **`--shadow-md`** (`0 4px 12px / 0.08`): cabeçalho rolado, botão `brand` em hover.
- **`--shadow-lg`** (`0 12px 32px / 0.12`): dialog, sheet, popover.
- **`--shadow-brand`** (`0 8px 24px` em 25% do azul de marca): halo de marca. Reservado a elemento
  de destaque — não é sombra de uso geral.

### Named Rules

**A Regra do Repouso Plano.** Card estático com sombra pesada é defeito, não ênfase. Se a tela
precisa de hierarquia, ela vem de espaço, tipografia ou superfície — não de empilhar sombra.

**A Regra da Borda Que Separa no Escuro.** No escuro, superfície clareada não resolve: a sidebar
mede 1,03:1 contra o fundo e clarear só chega a 1,37:1. A separação vem da **borda**
(`oklch(0.55 0.07 265)`, 3,85:1). Quando duas superfícies escuras se encostam, desenhe a borda.

## Shapes

Linguagem de canto suave e consistente, derivada de um único token `--radius: 0.625rem` (10px):
`sm` 3.6px, `md` 8.6px, `lg` 10px, `xl` 14px. Nada de canto reto e nada de cápsula, com **duas
exceções deliberadas**: chip de filtro e pílula de navegação são `rounded-full`, porque são estado,
não contêiner.

- **Card:** `rounded-xl` (14px) — o canto mais aberto do sistema, com borda de 1px em `border/70`.
- **Botão, input, badge:** `rounded-md` (8.6px).
- **Chip e pílula ativa:** `rounded-full`.
- **Avatar e botão de ícone no cabeçalho:** círculo.
- **Borda sempre 1px.** Não existe borda de 2px no sistema; peso visual vem da cor da borda, não da
  espessura. O anel de foco é a única exceção (`ring-[3px]`).

## Components

### Buttons

Tátil e confiante: o botão responde fisicamente. Toda variante tem `active:scale-[0.98]`, e o
`brand` ainda sobe 2px no hover (`-translate-y-0.5`) e volta ao chão no active.

- **Shape:** canto suave (`rounded-md`, 8.6px).
- **Altura:** `44px` por padrão; `dense` desce para 36px (`h-9`). Tamanhos `xs/sm/lg` só mudam a
  altura **densa** — no toque todos continuam 44px.
- **Primary:** azul de interface com texto branco, `hover` em `/90`.
- **Brand:** amarelo de marca com **azul profundo** no texto, `font-semibold`, `shadow-sm` → `md` no
  hover. É o botão da ação principal da marca, um por tela.
- **Brand Outline:** borda e texto no azul de texto; no hover inverte para azul de marca com texto
  branco.
- **Outline / Secondary / Ghost:** superfícies discretas; `ghost` usa `accent` (azul levíssimo) e
  não transparência, porque no escuro a transparência deixava o hover imperceptível.
- **Destructive:** `danger`, com anel de foco próprio.
- **Focus:** `focus-visible:ring-[3px]` em `ring/70` — **não** `/50` como o shadcn padrão: em `/50`
  o anel mede ~2,8:1 contra a página, abaixo dos 3:1 que a WCAG pede de indicador de foco.
  `shadcn add` traz `/50` de volta; isto é para ser preservado em regeneração.

### Chips

- **Style:** cápsula (`rounded-full`), `px-4 py-1.5`, `text-sm font-medium`.
- **State:** ativo em azul de marca com texto branco e `shadow-sm`; inativo em `muted` com texto
  secundário. Ativo pulsa `scale 1→1.05→1` ao ser escolhido; o toque dá `scale 0.95`.
- **Uso:** lista curta (2–4 opções), com rolagem horizontal sem scrollbar quando não couber. Lista
  longa é `Select`, não chip.

### Cards / Containers

- **Corner Style:** `rounded-xl` (14px).
- **Background:** branco puro em claro, `oklch(0.26 0.035 260)` no escuro — sempre distinto do
  fundo da página.
- **Shadow Strategy:** `shadow-sm` em repouso, `--shadow-card-hover` quando o card é interativo.
  Ver Elevation.
- **Border:** 1px em `border/70`.
- **Internal Padding:** `16px` (`p-4`), com `CardContent` e `CardFooter` colando no header
  (`pt-0`). Transição de `200ms` em `all`.

### Inputs / Fields

- **Style:** fundo transparente (no escuro, `input/30`), borda 1px, `rounded-md`, `shadow-xs`,
  altura 44px, fonte 16px.
- **Focus:** borda em `ring` + anel de 3px em `ring/70`. Transição só em `color, box-shadow` —
  campo não se mexe no foco.
- **Valid:** estado positivo explícito (`data-[valid=true]`): borda `success` e anel
  `success/20`. É o único componente do sistema com confirmação visual de acerto.
- **Error:** `aria-invalid` liga borda e anel `destructive` — o estado vem do atributo de
  acessibilidade, não de uma classe paralela.

### Navigation

Uma navegação, duas formas, e a pílula amarela como fio condutor entre elas.

- **Site header:** azul de marca, `sticky`, altura `4rem` + inset do topo, texto branco, logo sempre
  no mesmo lugar nas três áreas. Botão de ícone no cabeçalho: branco, hover em `white/10`, anel de
  foco `white/60`.
- **Bottom nav** (até `lg`): `3.5rem`, `bg-background/95` com `backdrop-blur-md`, borda no topo,
  item de 44px mínimo com ícone de 20px e rótulo em `text-2xs`. O item ativo recebe uma **pílula
  amarela** animada entre abas (`layoutId`, spring 500/40) com o ícone em azul profundo; o texto do
  item ativo usa o azul de texto. Toque dá haptics. Abas que não cabem entram numa aba "Mais" que
  abre bottom sheet — e a aba desaparece quando não há seção de overflow, em vez de apontar para
  rota inexistente.
- **Side nav** (de `lg`): faixa escura de `14rem`, item `rounded-md` com a **mesma pílula amarela**
  (mesmo `layoutId`, id distinto por instância para não colidir com o sheet mobile), hover em
  `brand-yellow/25`, anel de foco amarelo — que aqui funciona porque a superfície é escura.

### Logo (signature)

O "e" do repeteco é uma seta de replay: arco aberto com ponta triangular, em amarelo, ao lado da
palavra em `currentColor` (branco no cabeçalho azul). Escala pelo `font-size`, não por largura
fixa. No hover do wrapper, o "e" rebobina -360° em 700ms (`cubic-bezier(0.65, 0, 0.35, 1)`) — em
CSS puro, não framer, porque a logo está na primeira pintura de toda área. O hover mora no wrapper
estático, não no grupo que gira: elemento em rotação escapa de baixo do ponteiro e trava no meio da
volta. Variante `symbol` entrega só o "e".

### Loader (signature)

O mesmo "e", mas **não** é a logo reduzida: em ~16px o viewBox é recortado no glifo (172 unidades) e
o traço cai de 33 para 26, o que mantém a boca do "e" aberta em ~2px — antes fechava e virava um
anel. O ciclo de 1.8s desenha o arco, estala a seta (`scale 0→1` com overshoot) e rebobina. Sob
`prefers-reduced-motion` tudo isso vira um pulso de opacidade. Cor por `currentColor`.

### Form Controls: Tabs, Select, ToggleGroup, Separator, ScrollArea

Primitivas Radix no estilo do repeteco, em `src/components/ui/`. Todas nascem com o anel de foco
`ring-[3px]` em **`ring/70`** (4,67:1 claro / 4,25:1 escuro contra a página; em `/50` medem 2,79 e
2,75). **Depois de cada `shadcn add`, confira e restaure `/70`**: o CLI reverte.

- **Tabs:** sublinhado, não pílula. A marca da aba ativa é uma régua azul de 2px na linha de base
  (`--tg-brand-text`), porque a pílula amarela pertence à navegação ("onde você está") e aba é seção
  da mesma tela. Altura `h-touch-min`, `dense:h-9`. O anel é desenhado `inset`, senão a rolagem da
  lista o corta.
- **Select:** mesma caixa do `Input` (44px, `text-base`, borda e `shadow-xs`), lista em `popover`
  com item de 44px no toque. Lista longa é `Select`; 2–4 opções são chip.
- **ToggleGroup:** barra unida com borda única e arestas compartilhadas (controle segmentado, não
  três chips). Ligado = `--tg-brand-blue` com texto branco (9,90:1 claro / 7,63:1 escuro), com
  variante `dark:` explícita para vencer o `dark:bg-input/30` do estado desligado.
- **Separator / ScrollArea:** hairline em `border`; o viewport da `ScrollArea` é focável por teclado
  e leva o mesmo anel.

### Editorial Vocabulary (Stadium Control)

Vocabulário de composição trazido do protótipo **Stadium Control × Digital Playground**. Pela
**decisão D-10 entra tudo que não é cor**: a paleta azul `#103A9E` + amarelo `#F2C111` e a tipografia
Poppins/Geologica ficam. Violeta `#1C0A65` e citron `#F5E600` não entram em nenhuma área. Os
componentes são **agnósticos de dados** (recebem por props) e **nenhuma variável CSS nova** foi
criada: eles compõem pares dos tokens existentes. Medições em
[`docs/prints/f7-01/contraste.md`](https://github.com/PI2-2026-2-equipe-03/pi2-frontend/blob/c0777be/docs/prints/f7-01/contraste.md) (fora da `main` desde a limpeza de evidências).

- **`EditorialPageHeader`** (`src/components/editorial-page-header.tsx`): kicker em rótulo técnico,
  número de seção em Geologica (`02`), título em Poppins 700, texto de apoio, grafismo e ação
  primária + secundária. Duas colunas de `lg` para cima; abaixo, o grafismo desce para baixo do
  texto e as ações ficam logo sob a cópia, ao alcance do polegar. `compact` tira o grafismo para
  página operacional. **O botão `brand` (amarelo) é a ação primária e é o único amarelo da tela.**
- **`CourtGraphic`**: marcações de quadra de vôlei de areia 16 × 8 m em `currentColor`. É
  **placeholder**; a arte final tem briefing em
  `docs/design/briefings/grafismo-quadra-areia.md` e entra por `src="/grafismos/quadra-areia.svg"`.
  Decorativo (`aria-hidden`), nunca dado.
- **`OperationalMetricStrip`**: faixa tipográfica. Números em Geologica 700 (`2.75rem` de `sm` para
  cima, `3xl` abaixo), rótulo e índice em mono, divisores de 1px. Abaixo de `sm` cada métrica é uma
  **linha** (rótulo à esquerda, número à direita), nunca um cartão. `StatCard` **continua
  existindo** só porque `/admin` ainda o consome; deixa de ser a fundação de métrica.
- **`InspectorPanel`**: de `lg` para cima é uma coluna ao lado da lista, **não modal** (a lista
  segue usável); abaixo de `lg` é `Sheet`: gaveta em tablet (`md:max-w-md`), tela cheia no celular.
  Foco: ao abrir lateral cai no título; `Escape` fecha; ao fechar, o foco **volta ao acionador**
  (capturado no commit que abre, ou `restoreFocusTo` quando o acionador pode sumir). Verificado nos
  três tamanhos.
- **`CameraStatusLabel`** + `lib/camera-status.ts`: **ícone + texto**, nunca cor sozinha. Forma
  própria por estado (círculo-ok, chave inglesa, câmera cortada). O texto fica em `--foreground`
  porque nem todas as cores de status chegam a 4,5:1 como texto; o ícone de "manutenção" mede 3,08:1
  e a informação não depende dele. Status desconhecido cai em "Inativa".
- **Camada de rótulo técnico** (`technical-label.tsx`): `TechnicalLabel` (mono, caixa alta,
  `tracking 0.12em`, `text-2xs`), `RowIndex` (índice `01`, `aria-hidden`) e `TechnicalCode` (código
  copiável, `select-all`). A mono é a pilha do sistema; não há fonte monoespaçada de marca.

### Loader em uso

O loader da marca (`RepetecoLoader`) deixou de existir só no toast. Agora aparece em
`RouteFallback` (sob a logo, em `--tg-brand-text`), `TableSkeleton` (sobre o placeholder, sem mudar
a caixa), `Button` com `loading` (inerte, `aria-busy`, opacidade cheia: o loader é o que diz
"trabalhando"), `PullToRefresh` (no lugar do `RefreshCw` girando) e `ImageUpload`. Sob
`prefers-reduced-motion` o próprio loader vira pulso.

### Named Rules (vocabulário editorial)

**A Regra da Faixa, Não do Cartão.** Métrica é faixa tipográfica com divisor, não grade de cartões
idênticos. Cartão de KPI com ícone em círculo é a anti-referência do projeto.

**A Regra do Rótulo Que Não Carrega.** Rótulo técnico (mono, índice, código) rotula e indexa; nunca
é a única forma de a informação existir. O que é decorativo é `aria-hidden`.

**A Regra da Arte Provisória.** Placeholder não se mistura com arquivo final: o componente aceita o
caminho definitivo, o caminho esperado está documentado, e ao chegar o arquivo o desenho provisório
é **removido**, não mantido ao lado.

**A Regra do Segundo Amarelo.** Composição com a logo (que já tem o "e" amarelo) não ganha segundo
amarelo, nem no slogan. Estudo e veredito em `docs/design/estudos/logo-slogan/VEREDITO.md`.

## Do's and Don'ts

### Do:

- **Do** usar `h-touch-min` / `size-touch-min` como padrão em controle novo, e deixar `dense`
  encolher só onde há ponteiro fino.
- **Do** reservar o espaço da barra fixa no shell (`3.5rem + 1px + safe-area` para a bottom nav,
  `4.5rem + 1px + safe-area` para a barra de ação) sempre que uma tela nova ganhar barra.
- **Do** parear amarelo com `brand-blue-dark` no texto, e azul de marca com branco. Sempre nessa
  ordem.
- **Do** manter `focus-visible:ring-[3px]` em `ring/70`, inclusive depois de rodar `shadcn add` —
  `/50` reprova em contraste de indicador de foco.
- **Do** comunicar status com ícone ou texto junto da cor; `success`/`warning`/`danger`/`info` nunca
  sozinhos.
- **Do** declarar o fallback de `prefers-reduced-motion` ao criar animação nova; o sistema já
  trata rota, dialog, sheet e spinner, e a exceção nova é sua responsabilidade.
- **Do** usar Geologica em número e display, Poppins em todo o resto.
- **Do** medir contraste de todo par novo **nos dois temas** (≥ 4,5:1 em texto) antes de entrar: o
  protótipo é só claro e a aplicação não é.
- **Do** abrir tela de gestão com `EditorialPageHeader` e medir com `OperationalMetricStrip`.

### Don't:

- **Don't** escrever `@media (max-width: …)` nem variante `max-*`. O sistema tem zero delas; o base
  é o celular.
- **Don't** usar amarelo como cor de texto sobre fundo claro (1,69:1), nem como anel de foco fora do
  cabeçalho azul.
- **Don't** unificar `--tg-brand-blue` e `--tg-brand-text`, nem o anel de foco amarelo da logo com
  o `ring-ring` da bottom nav. Eles são diferentes por medição de contraste, não por descuido.
- **Don't** baixar `--muted-foreground` para `oklch(0.55 …)`: mede 4,45:1 e reprova em AA. O valor é
  `0.52`.
- **Don't** separar superfícies escuras clareando o fundo; desenhe a borda (ver A Regra da Borda Que
  Separa no Escuro).
- **Don't** pôr sombra pesada em card parado, nem usar `--shadow-brand` como sombra de uso geral.
- **Don't** mostrar bottom nav e sidebar ao mesmo tempo, nem resolver tabela estreita com rolagem
  horizontal — ela vira card.
- **Don't** reduzir a fonte de um input abaixo de `text-base`.
- **Don't** trazer violeta `#1C0A65` ou citron `#F5E600` do protótipo (D-10): vale a paleta de marca.
- **Don't** montar métrica como grade de cartões idênticos nem pôr segundo amarelo numa composição
  com a logo.
- **Don't** usar cinza puro ou `#000`: os neutros do sistema são levemente azulados.
- **Don't** desenhar tela de gestor como dashboard SaaS genérico — cinza sobre cinza, card de
  métrica vazio, ilustração corporativa. É a anti-referência confirmada do projeto.
