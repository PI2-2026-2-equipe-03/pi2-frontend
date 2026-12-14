# Briefing de arte: placeholder das áreas sem vídeo

**Itens relacionados:** pi2-replay-agent#18 (proporção dinâmica) · **Status:** em validação ·
**Estudo:** [`docs/design/estudos/placeholder-proporcao/index.html`](../estudos/placeholder-proporcao/index.html)
(abra no navegador).

## 1. Finalidade
Preencher, com a identidade do repeteco, o espaço que o vídeo não ocupa quando a proporção de
recorte da câmera difere da saída 9:16. Substitui o preto.

## 2. Uso (proposta)
Fundo único aplicado pelo `ffmpeg` do agente, com o vídeo por cima. A alternativa de usar a arte só
no player do front está comparada na seção 3 do estudo.

## 3. Áreas visíveis em 1080×1920, vídeo centralizado

| Proporção | Vídeo | Sobra acima e abaixo |
|---|---|---|
| 9:16 | 1080×1920 | nenhuma |
| 4:5 | 1080×1350 | 285 px |
| 1:1 | 1080×1080 | 420 px |
| 4:3 | 1080×810 | 555 px |
| 16:9 | 1080×608 | 656 px |

## 4. Direção visual
A mesma linguagem de `public/ilustracoes/capas/capa-replay.svg`: azul `#103A9E`, areia
`#F2C111` / `#E0AD00` e o "e" em `#C9D6F5` a 18%. Plano, sem gradiente, sem texto.

| Variante | Ideia |
|---|---|
| A · Ondas de areia (recomendada) | Mesma identidade das capas; lê bem em qualquer faixa. |
| B · Linhas de quadra | Mais esportiva, mas as linhas quase somem nas faixas estreitas. |
| C · Padrão rebobinar | Uniforme em qualquer proporção, porém compete mais com as logos. |

## 5. Restrições
- O que importa fica **junto às bordas** de cima e de baixo: o centro é sempre coberto pelo vídeo.
- Uma única imagem para todas as proporções.
- No topo direito, nada claro atrás da marca d'água (x 654 a 995, y 84 a 166).
- Sem informação nos 10% de baixo (controles do player).
- Fundo opaco; sem pessoas, bola ou texto.

## 6. Arquivo final (após a aprovação)
`public/placeholder/replay-fundo.png`, 1080×1920, menos de 200 KB. O botão "Baixar a arte" do estudo
gera a imagem da variante escolhida.

## 7. A decidir
- [ ] Variante (A, B ou C).
- [ ] Gravado no vídeo ou só no player.
- [ ] Posição do vídeo: centro ou mais alto.