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

## Delegação e sub-agents

A seção **Orquestração de agentes** do `AGENTS.md` é normativa aqui e vale para **qualquer** forma de
delegar: worker do Orca, sub-agent via ferramenta `Agent`, ou um agent customizado em
`.claude/agents/`. Leia-a antes de despachar a primeira tarefa, não depois.

O que é específico do Claude Code:

- **Um sub-agent começa com contexto frio.** Ele re-deriva o que esta conversa já sabe (convenções,
  stack, contrato do backend, estado do banco). Por isso a regra do `AGENTS.md` de **levantar antes
  de despachar** importa mais aqui: o que você não puser na spec, ele descobre de novo, pago.
- **Delegue o que suja contexto, não o que exige decisão.** Varredura de capturas em vários
  breakpoints e temas, auditoria de medição, busca ampla em muitos arquivos: delegue, e peça **o
  achado, não o despejo**. Escrever spec e particionar arquivos fica com quem tem o contexto.
- **Se um agent customizado entrar em `.claude/agents/`**, o `model` e o `reasoning effort` dele vêm
  do frontmatter do próprio arquivo. Então a regra de dimensionamento do `AGENTS.md` (`effort`
  explícito, `medium` no mecânico) se aplica **ao escrever o agent**, e não na chamada.
- Para orquestração no Orca, os comandos e as referências vêm de
  `orca skills get orchestration` — não adivinhe flags.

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
