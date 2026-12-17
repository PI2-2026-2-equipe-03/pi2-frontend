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
Só arte que a aplicação já tem, sobre os azuis da marca. Plano, sem gradiente. O estudo gera as
peças a partir dos arquivos originais (`gerar-artes.mjs`), sem redesenho.

| Variante | Origem | Observação |
|---|---|---|
| A · Ondas de areia (recomendada) | `capa-replay.svg` | Neutra; não disputa com marca nem logos. |
| B · Linhas de quadra | briefing da quadra de areia | As linhas quase somem nas faixas estreitas. |
| C · Padrão rebobinar | "e" do logo | Uniforme, mas compete mais com as logos. |
| D · Teco na areia | `sem-replays.svg` | A mais afetiva, ainda discreta. |
| E · Rede na areia | `sem-quadras.svg` | Lê como vôlei de areia; rede pequena em 4:5. |
| F · Botoeira | avatar `botao.svg` + Teco | Explica o produto a quem recebe o vídeo. |
| G · Slogan | `og-image`, veredito de logo e slogan | Melhor para redes; repete a palavra da marca d'água. |
| H · Quadra à noite | `sessao-expirada.svg` | Só faz sentido em jogo noturno. |
| I · Turma do repeteco | avatares | A mais carregada. |
| J · Ícones de quadra | `repeteco-icons.tsx` | Textura discreta. |
| K · Trinta segundos | Geologica em número, ampulheta | Texto grande, chama atenção. |
| L · Fim de tarde | `auth-bg.webp` | Confirmar a licença da foto para vídeo baixado. |
| M · Azul liso | `#0B2A75` | Referência mínima e saída de emergência. |
| N · Teco e ícones (escolhida) | D + J | Sem slogan; cores e elementos ajustáveis no gerador do estudo. |

## 5. Restrições
- Área segura de uma imagem única: topo até y = 285, à esquerda da marca d'água (x < 620), e base a
  partir de y = 1635. O meio fica sob o vídeo em alguma proporção.
- Uma única imagem para todas as proporções.
- Nada claro atrás da marca d'água (x 654 a 995, y 84 a 166).
- Os 10% de baixo ficam sob os controles do player durante a reprodução: só enfeite.
- Fundo opaco, sem pessoas na arte desenhada (a foto da variante L é a exceção a avaliar).

## 6. Arquivo padrão
`public/placeholder/default-placeholder.png`, 1080×1920, menos de 200 KB: a variante N com os
valores iniciais do gerador. Cada arena poderá enviar a própria imagem 9:16 (opcional); sem ela, vale
o padrão.

## 7. Como gerar
Abra o estudo no navegador (não precisa de servidor), ajuste cores e elementos em "Gerador do
placeholder" e use "Baixar PNG 1080×1920". "Copiar parâmetros" guarda os ajustes. O `gerar-artes.mjs`
só é necessário quando a arte de origem mudar.

## 8. Patrocinadores e logo da arena
- Patrocinadores: linha única acima dos controles (y 1530 a 1680), já aplicada no agente.
- Logo da arena: topo esquerdo (x 97, y 84, 190×190), ainda só no estudo.

## 9. Decidido
- [x] Variante N, sem slogan.
- [x] Placeholder por arena, com o padrão como alternativa.
