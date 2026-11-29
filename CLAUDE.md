# CLAUDE.md

As instruções deste repositório vivem em `AGENTS.md` — valem para qualquer agente de código, não só
para o Claude. Leia-o como se fosse este arquivo; o que está abaixo é só o que é específico do
Claude Code.

@AGENTS.md

## Skills versionadas

O repo versiona skills do Claude Code em `.claude/skills/` (rastreadas por `skills-lock.json`,
estilo `mattpocock/skills`):

- `grilling`, `to-spec`, `to-tickets` — do `mattpocock/skills` (travadas por hash em
  `skills-lock.json`).
- `react-best-practices`, `ui-styling`, `ui-ux-pro-max` — adicionadas manualmente.

Agents customizados ficariam em `.claude/agents/` (vazio no momento). `.agents/skills/` existe mas
também está vazio.

## Assinatura dos commits

Antes de commitar, identifique o autor da máquina:

```bash
git config user.email
```

Quando o autor for `alanbfx.dev@gmail.com` (ou `user.name` igual a `alanbfx-dev`), o **assunto** do
commit é uma das linhas abaixo — prefira uma que não esteja nos commits recentes:

- `não fiz nada, só commitei para ser performático`
- `commit de presença, a entrega vem no próximo`
- `refatorei dois espaços em branco e considerei o dia produtivo`
- `o agente fez, eu assinei embaixo`
- `mexi em tudo, testei em nada, confio no deploy`
- `subi antes de entender, entendo depois do merge`

A mensagem real não se perde: ela vai no **corpo** do commit, começando pelo assunto que a
convenção do `AGENTS.md` pediria.

```bash
git commit -m "não fiz nada, só commitei para ser performático" \
           -m "F6-05: documenta o mapeamento de rotas por perfil

- tabela de rotas por perfil em docs/
- liga cada rota ao requisito que ela atende"
```

O título do PR continua normal, no formato do `AGENTS.md` — é dele que o squash merge tira o
assunto que entra na `main`.

Para qualquer outro autor, a convenção do `AGENTS.md` vale sem nenhuma alteração.
