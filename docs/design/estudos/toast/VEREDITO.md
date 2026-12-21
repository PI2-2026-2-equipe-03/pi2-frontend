# Estudo: toasts — veredito

**Issue:** F7-15 (#180) · **Data:** 07/12/2026 · **Demonstração:** [`index.html`](./index.html)
(abra no navegador a partir do repo; as capturas estão em `docs/prints/f7-15/estudo-*`, fora da `main` — veja a issue #180 ou o [commit `c0777be`](https://github.com/PI2-2026-2-equipe-03/pi2-frontend/blob/c0777be/docs/prints/f7-15)).

## Veredito

**Aplicar.** Tudo o que a inspiração pede cabe no `sonner` já instalado, sem dependência nova, e
sem mexer nas 42 chamadas de `toast.*`.

| Antes | Depois |
| --- | --- |
| `richColors`: fundo inteiro verde/vermelho | fundo `--popover`, cor do estado só na barra lateral (5px, arredondada com o card) e no ícone |
| some sem aviso | barra de vida útil (3px), na mesma cor da barra lateral, que encolhe e pausa com o ponteiro sobre a pilha |
| "X" fora do eixo | ícone, primeira linha do título e "X" no mesmo eixo; botão de 24×24px |
| deslize padrão do sonner | entrada com quique (650ms) e saída com impulso (200ms), pelo mesmo lado: direita no desktop, base no mobile |
| `RepetecoLoader` no carregamento | mantido, sem barra de vida útil enquanto carrega |

## Regras

1. **Só tokens de `src/style.css`.** A cor de cada estado é `--success`, `--warning`, `--destructive` ou
   `--info`. Carregamento e toast sem tipo usam `--tg-brand-blue` no claro e `--info` no escuro.
2. **A cor nunca carrega o texto.** A mensagem fica em `--popover-foreground`; o estado se lê pela
   barra, pelo ícone e pela própria frase.
3. **Animar `translate` e `scale`, nunca `transform`.** O sonner usa `transform` para empilhar.
   **Entrada e saída fazem o mesmo caminho em sentidos opostos**: o toast entra por onde vai sair.
4. **A saída cabe em 200ms**, o tempo que o sonner espera antes de desmontar.
5. **A barra de vida útil não mente.** Ela pausa quando o timer do sonner pausa (ponteiro na pilha ou
   aba oculta). Onde o prazo não é do sonner (o desfazer, de 5s), ela não pausa.
6. **`prefers-reduced-motion`:** entrada e saída viram fade de 150ms; a barra continua.
7. **As barras são cópias do card.** `::before` (borda esquerda de 5px) e `::after` (borda inferior de
   3px, encolhendo por `clip-path`) ocupam o card inteiro com `border-radius: inherit`, então seguem a
   mesma curva e não se desencontram no canto. O contorno vem de `box-shadow: 0 0 0 1px var(--border)`,
   sem `overflow: hidden`.
8. **Botão de fechar com 24×24px**, o mínimo da WCAG 2.2 (2.5.8, AA), centrado no eixo do ícone.

## Limites aceitos

- O sonner pausa **a pilha inteira** ao passar o mouse, não só o toast sob o ponteiro.
- No toque, a pausa acontece enquanto o dedo está no toast (`interacting`), sem espelho em CSS.
