# Briefing de arte: marca d'água do replay

**Itens relacionados:** pi2-frontend#184 · pi2-replay-agent#10 (replay em 9:16) · **Status:** pendente,
com parâmetros aprovados no laboratório · **Estudo:**
[`docs/design/estudos/marca-dagua-replay/index.html`](../estudos/marca-dagua-replay/index.html)
(abra no navegador: o laboratório já abre com os parâmetros aprovados) · **Formato:** briefing pronto
para outro agente, sem depender de explicação adicional.

## 1. Nome
Marca d'água do replay (entrada animada + estado fixo).

## 2. Finalidade
Assinar todo replay gerado pelo agente com a marca repeteco, inclusive quando o vídeo é baixado ou
compartilhado fora do app, sem competir com o jogo nem com as logos dos patrocinadores.

## 3. Onde será usada
Sobreposta pelo `ffmpeg` do **pi2-replay-agent** em todo replay vertical (1080×1920), no **canto
superior direito**. Os arquivos ficam em `public/` do front para servirem de fonte única (o agente os
copia ou baixa).

## 4. Contexto
O replay passa a ser 9:16 (pi2-replay-agent#10). A metade de baixo é reservada: logos dos
patrocinadores (68–82% da altura), controles do player e legenda (90–100%) e, nas redes, as ações na
lateral direita. O vídeo varia de areia ao sol (muito claro) a quadra à noite com refletores (muito
escuro).

## 5. Referências
- Logo: `src/components/logo.tsx` (coordenadas do "e" e da palavra, viewBox `0 48 1672 304`) e
  `docs/design/estudos/logo-slogan/` (variantes do kit).
- Movimento: o giro do "e" usa `cubic-bezier(0.65,0,0.35,1)`, o mesmo do hover da `Logo`; o deslize
  usa o easing do sistema, `cubic-bezier(0.16,1,0.3,1)` (`DESIGN.md`).
- Laboratório: o estudo acima, que é a **referência de tempo e posição** para a animação.

## 6. Direção visual
É a própria logo, sem moldura, sem caixa e sem fundo. Entra com o gesto da marca (rebobinar) e
depois se recolhe em cinza claro semitransparente: presente, mas sem chamar o olho durante o lance.

## 7. Elementos e animação (4,6 s)
| Fase | Início → fim | O que acontece |
|---|---|---|
| Aparecer | 0 → 0,6 s | O "e" amarelo surge na **ponta direita** do lockup (opacidade 0→1, escala 0,7→1). |
| Giro | 0,6 → 1,6 s | O "e" gira −360° no lugar (`cubic-bezier(0.65,0,0.35,1)`). |
| Saída da palavra | 1,6 → 2,6 s | O "e" desliza para a **esquerda** até a posição final e "repeteco" sai de dentro dele, revelado atrás (desenrola, `cubic-bezier(0.16,1,0.3,1)`). Termina no lockup oficial **"⟲ repeteco"**. |
| Pausa em cor | 2,6 → 3,6 s | Lockup completo: "e" `#F2C111` e palavra branca. |
| Cor → cinza | 3,6 → 4,6 s | "e" e palavra passam para `#F2F5FA` e a opacidade cai de 1 para **0,6** (transição linear). |
| Estático | 4,6 s → fim | Estado final fixo. |

> A versão literal (palavra saindo do "e" para a esquerda, com o "e" parado) termina em
> "repeteco ⟲", o lockup invertido, que não existe no kit. Ela foi descartada, mas continua no
> laboratório para comparação.

## 8. Composição
- Canto **superior direito**, ancorado na borda direita, para a animação crescer para dentro da tela.
- **Teto:** 30% da largura **e** 3% da altura do vídeo; a logo cabe nos dois, mantendo a proporção
  (quem limita é a altura).
- **Margens:** 9% na lateral e 5% no topo.
- **Em 1080×1920:** x = 666, y = 96, **317×58 px**.

## 9. Cores
| Momento | Cor |
|---|---|
| Entrada | "e" `#F2C111` + palavra branca `#FFFFFF` |
| Final | `#F2F5FA` (≈ `--background`) nos dois, a **60%** de opacidade |
| Halo | sombra suave preta a **50%**, em todo o tempo de exibição |

**Variante única (cinza claro fixo)**, decidida nos testes do laboratório. Não há medição de
luminância nem variante escura: em fundo claro (areia ao sol), a leitura depende do halo, por isso
ele é mais forte que o padrão do estudo. Motivo do cinza no estado final: as cores da marca com
opacidade reduzida falham nos extremos (azul some à noite, amarelo some na areia); o cinza não disputa
com os patrocinadores e o amarelo fica só no instante da entrada (Regra do Instante).
Proibidos: violeta `#1C0A65`, citron `#F5E600` e qualquer cor fora da marca.

## 10. Iluminação e perspectiva
Nenhuma. Plano, sem gradiente, sem brilho, sem 3D. O único efeito é o halo.

## 11. Formato e dimensões
- **Fontes vetoriais:** `marca-dagua-e.svg` e `marca-dagua-palavra.svg`, em camadas separadas (o "e"
  e a palavra se movem separadamente), com as coordenadas de `logo.tsx`.
- **Logo:** **634×116** (2× o tamanho de uso), com halo e opacidade já aplicados.
- **Arquivo:** **682×164**, com folga de **24 px** em volta da logo para o halo não ser cortado. Em
  1080×1920, o arquivo é reduzido à metade (341×82) e posicionado em **x = 654, y = 84** (a posição
  da logo menos 12 px de folga).
- **Estado final:** PNG com transparência.
- **Animação:** **WebM VP9 com alfa** (`yuva420p`), 30 fps, 139 quadros (de 0 a 4,6 s, 4,63 s de
  duração). O `ffmpeg` só lê o alfa com `-c:v libvpx-vp9` antes do `-i`. O último quadro é o estado
  final (PSNR de 45 dB contra o PNG), então a troca é imperceptível.
- Peso alvo: < 400 KB no clipe e < 50 KB no PNG. Gerados: 147 KB e 44 KB. O PNG não chega a 30 KB
  sem perda, por causa do degradê do halo.

## 12. Transparência
Fundo **transparente** em todos os arquivos. Sem retângulo nem placa atrás da logo.

## 13. Adaptação
Uso só em vídeo 9:16. Se o agente gerar 720×1280 (decisão em aberto na #10), ele reduz o mesmo
arquivo; não há versão separada.

## 14. Variações
Apenas uma (cinza claro). Um PNG final e um clipe de entrada.

## 15. Restrições
- Não redesenhar a logo: usar as formas de `logo.tsx`.
- Sem texto além da palavra "repeteco" (nada de slogan, URL ou "@").
- O giro é **anti-horário** (−360°, rebobinar), nunca horário.
- Não usar o lockup invertido ("repeteco ⟲").
- Não ultrapassar o teto (30% × 3%) nem invadir as áreas reservadas da metade de baixo.

## 16. Nomes de arquivo recomendados
```
public/marca-dagua/
  marca-dagua-e.svg
  marca-dagua-palavra.svg
  marca-dagua.png
  marca-dagua-intro.webm
```

**Geração:** os arquivos são gerados a partir do estudo, que é a fonte única dos parâmetros
aprovados (`APPROVED` em `index.html`, renderizado com `?render`). Requer o `ffmpeg` com
`libvpx-vp9` no PATH (ou na variável `FFMPEG`):

```
node scripts/gerar-marca-dagua.mjs
```

Os SVGs são as camadas de origem, no viewBox do lockup (`0 48 1672 304`): o "e" em `#F2C111` e a
palavra em branco, prontos para sobrepor sem ajuste.

## 17. Integração
- **Agente (pi2-replay-agent#10):** sobrepõe o clipe nos primeiros 4,63 s e o PNG no restante, na
  mesma passada do recorte 9:16, sem medir o vídeo. Se faltar algum arquivo, o replay sai sem a marca
  e o erro vai para o log. Receita validada em 1080×1920 (entradas: `[0]` vídeo já em 9:16,
  `[1]` clipe aberto com `-c:v libvpx-vp9 -i marca-dagua-intro.webm`, `[2]` PNG aberto com
  `-loop 1 -framerate 30 -i marca-dagua.png`):

  ```
  [1]scale=iw/2:ih/2[a];[2]scale=iw/2:ih/2[p];
  [0][a]overlay=654:84:eof_action=pass[v1];
  [v1][p]overlay=654:84:enable='gte(t,4.63)':shortest=1
  ```
- **Front:** nenhum componente consome os arquivos por enquanto; eles ficam em `public/` como fonte
  única da arte.
