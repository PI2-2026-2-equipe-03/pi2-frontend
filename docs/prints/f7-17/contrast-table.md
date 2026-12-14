# Tabela de Contraste - F7-17

| Tema | Par | Razão | AA (4.5:1) | AA Large (3:1) |
|------|-----|-------|------------|----------------|
| claro | warning-strong × card | 4.37 | ✗ | ✓ |
| claro | warning-strong × background | 4.01 | ✗ | ✓ |
| claro | fg × bg-warning/15 (on card) | 15.00 | ✓ | ✓ |
| claro | distância de matiz warning↔destructive | 60.0° | N/A | N/A |
| escuro | warning-strong × card | 8.82 | ✓ | ✓ |
| escuro | warning-strong × background | 10.70 | ✓ | ✓ |
| escuro | fg × bg-warning/15 (on card) | 7.63 | ✓ | ✓ |
| escuro | distância de matiz warning↔destructive | 60.0° | N/A | N/A |
| claro | Notice success: fg × bg-success/15 (on card) | 13.41 | ✓ | ✓ |
| claro | Notice success: border-success × card | 4.82 | ✓ | ✓ |
| claro | Notice warning: fg × bg-warning/15 (on card) | 15.00 | ✓ | ✓ |
| claro | Notice warning: border-warning-strong × card | 4.37 | ✗ | ✓ |
| claro | Notice danger: fg × bg-danger/15 (on card) | 13.19 | ✓ | ✓ |
| claro | Notice danger: border-destructive × card | 4.97 | ✓ | ✓ |
| claro | Notice muted: fg × bg-muted/15 (on card) | 16.18 | ✓ | ✓ |
| claro | Notice muted: border-border × card | 1.27 | ✗ | ✗ |
| escuro | Notice success: fg × bg-success/15 (on card) | 7.83 | ✓ | ✓ |
| escuro | Notice success: border-success × card | 7.43 | ✓ | ✓ |
| escuro | Notice warning: fg × bg-warning/15 (on card) | 7.63 | ✓ | ✓ |
| escuro | Notice warning: border-warning-strong × card | 8.82 | ✓ | ✓ |
| escuro | Notice danger: fg × bg-danger/15 (on card) | 8.85 | ✓ | ✓ |
| escuro | Notice danger: border-destructive × card | 4.53 | ✓ | ✓ |
| escuro | Notice muted: fg × bg-muted/15 (on card) | 10.68 | ✓ | ✓ |
| escuro | Notice muted: border-border × card | 1.55 | ✗ | ✗ |

---

## Observações ANTES (telas inexistentes)

### s3-inspector-dialog (antes)
- **Tela inexistente no antes** — as linhas de replay do inspetor não eram clicáveis (`li` sem `role="button"`). O Dialog com vídeo só surgiu depois da implementação (issue F7-17). No ANTES, clicar numa linha não abre diálogo algum.

### s4-save-button (antes)
- **Estado pendente "Salvando…" não existe no antes** — o botão de submit no ANTES só exibe um *spinner* (`aria-busy="true"`) sem texto de carregamento. O texto "Salvando alterações…" / "Cadastrando arena…" foi adicionado nesta issue (prop `loadingText` do Button). Portanto, o antes-depois real é: **spinner silencioso** → **spinner + "Salvando…"**.