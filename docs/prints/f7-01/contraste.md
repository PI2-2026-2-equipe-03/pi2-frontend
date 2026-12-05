# F7-01 — Contraste medido dos pares novos

**Data:** 05/12/2026 · **Como foi medido:** Playwright sobre uma página de demonstração local
(modo mock), lendo a cor **computada** do elemento e compondo o fundo efetivo (camadas com alfa,
subindo pelos ancestrais); razão de luminância relativa WCAG 2.x. Reprodutível com os seletores da
primeira coluna. Meta: **≥ 4,5:1 em texto, ≥ 3:1 em ícone, marca e anel de foco**.

**Nenhuma variável CSS nova foi criada.** Os componentes novos compõem pares dos tokens existentes
(`--foreground`, `--muted-foreground`, `--tg-brand-text`, `--tg-brand-blue`, `--success`,
`--warning`, `--ring`), então `src/style.css` **não mudou** e as medições medem os **pares novos**,
não valores novos. O `--muted-foreground` continua em `0.52`; `--tg-brand-text` e
`--tg-brand-blue` continuam separados.

| Par (componente) | Claro | Escuro | Mín. | Passa |
|---|---|---|---|---|
| TechnicalLabel (muted) | 5.07 | 7.05 | 4.5:1 | sim |
| TechnicalLabel (brand) | 9.08 | 7.03 | 4.5:1 | sim |
| Número de seção (Geologica, tg-brand-text) | 9.08 | 7.03 | 4.5:1 | sim |
| Kicker no header | 5.07 | 7.05 | 4.5:1 | sim |
| Texto de apoio do header | 5.07 | 7.05 | 4.5:1 | sim |
| Título do header | 15.15 | 12.67 | 4.5:1 | sim |
| Valor da métrica (Geologica) | 15.15 | 12.67 | 4.5:1 | sim |
| Rótulo da métrica | 5.07 | 7.05 | 4.5:1 | sim |
| Dica da métrica | 5.07 | 7.05 | 4.5:1 | sim |
| Aba inativa | 5.07 | 7.05 | 4.5:1 | sim |
| Aba ativa | 9.08 | 7.03 | 4.5:1 | sim |
| Marca da aba ativa (sublinhado, não-texto) | 9.08 | 7.03 | 3:1 | sim |
| Select (valor) | 15.15 | 10.35 | 4.5:1 | sim |
| ToggleGroup ligado (branco / azul de superfície) | 9.90 | 7.63 | 4.5:1 | sim |
| ToggleGroup desligado | 15.15 | 10.35 | 4.5:1 | sim |
| CameraStatusLabel (texto) | 15.15 | 12.67 | 4.5:1 | sim |
| Ícone: ativa (success) | 4.40 | 8.97 | 3:1 | sim |
| Ícone: manutenção (warning) | 3.08 | 9.10 | 3:1 | sim |
| Ícone: inativa (muted-foreground) | 5.07 | 7.05 | 3:1 | sim |
| TechnicalCode | 14.72 | 11.64 | 4.5:1 | sim |
| Índice de linha (RowIndex) | 5.07 | 7.05 | 4.5:1 | sim |
| Descrição do inspetor | 5.53 | 5.83 | 4.5:1 | sim |
| Loader da marca (tg-brand-text) | 9.90 | 5.83 | 3:1 | sim |

## Pares fora da tabela principal

| Par | Claro | Escuro | Mín. | Passa |
|---|---|---|---|---|
| Anel de foco `ring/70` contra o fundo da página (Select, ToggleGroup, Tabs, ScrollArea) | 4,67 | 4,25 | 3:1 | sim |
| Mesmo anel em `ring/50` (o que o `shadcn add` instala) | 2,79 | 2,75 | 3:1 | **não** — por isso `/70` |
| Slogan em `white/85` sobre `--tg-brand-blue` (estudo logo + slogan) | 7,59 | 5,99 | 4,5:1 | sim |
| Amarelo `#F2C111` sobre `--tg-brand-blue` (superfície, reprovado por regra e não por medida) | 5,85 | — | — | — |

## Notas

- **Ícone de status "manutenção" (`--warning`) mede 3,08:1 no claro** — acima dos 3:1 de elemento
  gráfico, mas sem folga. É suficiente porque o status **nunca** vai só no ícone: o texto
  ("Manutenção") fica em `--foreground` (15,15:1) e tem forma própria (chave inglesa). O ícone de
  "ativa" mede 4,40:1.
- O texto do `CameraStatusLabel` não usa as cores de status justamente porque nem todas chegam a
  4,5:1 como texto sobre o fundo claro.
- O `ToggleGroup` ligado usa `--tg-brand-blue` (superfície) com texto branco: 9,90:1 no claro,
  7,63:1 no escuro (`#1E4BB8`). Sem a variante `dark:` explícita o `dark:bg-input/30` do estado
  desligado vencia por especificidade e o "ligado" ficava sem azul no escuro; está tratada.
- O grafismo de quadra (`CourtGraphic`) é **decorativo** (`aria-hidden`) e fica deliberadamente
  abaixo de 3:1; a informação nunca passa por ele.
