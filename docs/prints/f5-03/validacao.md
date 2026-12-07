# F5-03 — validação contra a API real

**Data:** 06/12/2026 · **Ambiente:** local (não há homologação) — front `main` em `7a4bfa0` (`:5173`,
`VITE_USE_MOCKS=false`), backend `pi2-backend` `main` em `75069f8` (`:3000`), Mailpit (`:8025`).
Roteiro automatizado com Playwright; os vídeos são a gravação dessa execução.

## RF-07 — cadastro de patrocinador com upload (1280px, conta `cli@tagravado.test`)

| Passo | Resultado | Evidência |
| --- | --- | --- |
| Abrir `/admin/patrocinadores` | lista carregada de `GET /sponsors` | `01-patrocinadores-lista.png` |
| Preencher nome, enviar logo, duração, valor e quadra | `POST /uploads?context=sponsor` → 201; seletor lista as quadras do gestor (`GET /courts/mine`) | `02-patrocinador-formulario-com-upload.png` |
| Cadastrar | `POST /sponsors` → **201**, toast de sucesso, contador 3 → 4 | `03-patrocinador-cadastrado.png` |

Vídeo: `patrocinador-cadastro.webm`.

## RF-11 — recuperação de senha (390px, conta descartável criada para o teste)

| Passo | Resultado | Evidência |
| --- | --- | --- |
| Solicitar em `/forgot-password` | `POST /auth/forgot-password`, confirmação na tela | `04`, `05` |
| E-mail recebido | link `/reset-password?token=…` (o backend envia link, não código) | `06-recuperacao-email.png` |
| Definir nova senha | `POST /auth/reset-password` → **200**, volta para `/sign-in` | `07`, `08` |
| Entrar com a nova senha | login aceito, redireciona para `/app` | `09-recuperacao-login-nova-senha.png` |

Vídeo: `recuperacao-senha.webm`.

## Achado fora do escopo (backend)

A pré-visualização do logo aparece quebrada (`02`). Causa: `storage.putImage`
(`pi2-backend/src/services/storage.ts`) devolve `${S3_ENDPOINT}/${key}` — o endpoint privado da API
S3 do R2, sem domínio público —, e essa URL é gravada no patrocinador. O front degrada para as
iniciais (`SponsorLogo`), sem quebrar a tela. Correção pertence ao backend.
