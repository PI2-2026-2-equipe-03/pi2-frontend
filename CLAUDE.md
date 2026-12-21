# CLAUDE.md

As instruções deste repositório vivem em `AGENTS.md` — valem para qualquer agente de código, não só
para o Claude. O que está abaixo é só o que é específico do Claude Code.

@AGENTS.md

## Skills versionadas

Skills do Claude Code em `.claude/skills/`, rastreadas por `skills-lock.json`:

- `grilling`, `to-spec`, `to-tickets` — do `mattpocock/skills` (travadas por hash).
- `react-best-practices`, `ui-styling`, `ui-ux-pro-max` — adicionadas manualmente.

## Delegação e sub-agents

A seção **Orquestração de agentes** do `AGENTS.md` vale para qualquer forma de delegar (worker do
Orca, ferramenta `Agent`, agent em `.claude/agents/`). Específico do Claude Code:

- **Sub-agent começa com contexto frio** e re-deriva, pago, tudo que não estiver na spec.
- **Delegue o que suja contexto, não o que exige decisão.** Varredura de capturas, auditoria de
  medição, busca ampla: delegue e peça **o achado, não o despejo**.
- Agent em `.claude/agents/` tem `model` e `effort` no frontmatter — dimensione ao escrevê-lo.
- Comandos do Orca vêm de `orca skills get orchestration` — não adivinhe flags.
