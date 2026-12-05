# Briefing de arte — Grafismo vetorial de quadra de areia

**Issue:** F7-01 (#148), seção 12 · **Status:** pendente (placeholder em código) · **Formato:** briefing
pronto para outro agente, sem depender de explicação adicional.

## 1. Nome
Grafismo de quadra de areia (abertura editorial).

## 2. Finalidade
Dar à abertura das telas de gestão um elemento gráfico próprio do esporte do cliente, no lugar do
vazio ou de uma ilustração corporativa. É **linha técnica de marcação de quadra**: lê-se como
"quadra", nunca como dado.

## 3. Onde será usada
Coluna direita do `EditorialPageHeader` (`src/components/editorial-page-header.tsx`), de `lg` para
cima; **abaixo do texto** em telas estreitas. Primeira tela: inventário de quadras (F7-02). Depois:
patrocinadores e solicitações.

## 4. Contexto
Os clientes do repeteco jogam **vôlei de areia**, e o mascote (Teco) já é uma bola de vôlei. O resto
do sistema é azul `#103A9E` com amarelo `#F2C111` como instante. Anti-referência confirmada do
projeto: dashboard SaaS genérico.

## 5. Referências
- Placeholder atual: `src/components/court-graphic.tsx` (quadra 16 × 8 m, rede, linhas de ataque a
  3 m, círculo central tracejado).
- `DESIGN.md` (Colors, Shapes), `~/Documentos/img-repeteco/marca/README.md` (seções 3 e 5: a areia).
- Protótipo: `~/Documentos/repeteco-stadium-playground/repeteco-stadium-playground.html`
  (`hero-art`, `hero-stamp`): **composição**, não cor.

## 6. Direção visual
Desenho técnico de traço fino, sem preenchimento. Precisão de planta, calor de esporte de praia:
cantos levemente arredondados, nada de régua de engenharia. Lê-se em meio segundo.

## 7. Elementos
- Contorno da quadra de vôlei de areia, **proporção 2:1** (16 × 8 m).
- Linha da rede (a mais forte), duas linhas de ataque a 3 m da rede.
- Marcas de escala nas laterais, a cada 2 m.
- Um círculo central tracejado com ponto: a marca de "onde o lance caiu".
- Opcional: um arco de ondas de areia (as "duas ondas" do kit) encostado na borda inferior.

## 8. Composição
Horizontal, ocupa a coluna direita inteira, alinhada pelo centro vertical do bloco de texto.
Respiro de meia altura da quadra em volta. A rede **vertical** no centro, como o placeholder.

## 9. Cores
Traço em **uma única cor, `currentColor`** (o componente a pinta com `text-tg-brand-text`), sem
paleta própria, para funcionar nos dois temas. Opacidades relativas dentro do arquivo: contorno
0.55, linhas de ataque 0.35, rede 0.7. **Proibido** violeta `#1C0A65` e citron `#F5E600` (D-10) e
qualquer segunda cor de destaque.

## 10. Iluminação e perspectiva
Nenhuma. Vista de cima, plana, ortogonal. Sem sombra, sem brilho, sem gradiente.

## 11. Formato e dimensões
SVG, `viewBox="0 0 320 168"` (ou mantendo 1,9:1), traço de 1,5 unidade com
`vector-effect="non-scaling-stroke"`, peso < 4 KB.

## 12. Transparência
Fundo **transparente**. Sem retângulo de fundo.

## 13. Adaptação desktop/mobile
Um único arquivo vetorial. Desktop: ~22rem de largura. Mobile: até 24rem, abaixo do texto. Não
precisa de versão separada; precisa continuar legível a 240px de largura.

## 14. Variações
Apenas uma. O tema claro/escuro vem de `currentColor`.

## 15. Restrições
- **Não** pode ser confundido com mapa técnico, heatmap ou dado real de posicionamento: nenhum
  jogador, trajetória, coordenada, escala numérica.
- Sem texto dentro do SVG (a fonte não está embutida e o leitor de tela ignora o grafismo).
- Sem bola, sem rede desenhada em perspectiva, sem personagem.
- Não usar futebol, tênis ou padel: o cliente é vôlei de areia.
- Decorativo: `aria-hidden`; não carrega informação.

## 16. Nome de arquivo recomendado
`public/grafismos/quadra-areia.svg`

## 17. Integração no front
Passar o caminho em `<CourtGraphic src="/grafismos/quadra-areia.svg" />`, ou como `graphic` do
`EditorialPageHeader`. Quando o arquivo existir, **remover o desenho inline** do `court-graphic.tsx`
em vez de manter os dois: arte temporária e arquivo final não convivem.
