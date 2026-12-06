# Storage de imagens em desenvolvimento

**Registrado em:** 06/12/2026, durante a revisão da F7-10 (#166).
**Status:** possibilidade mapeada, **sem issue aberta** — decisão do time.

## O sintoma

`POST /uploads` responde **503** em desenvolvimento:

```
HTTP 503
{"error":{"code":"STORAGE_UNAVAILABLE","message":"Armazenamento de imagens não configurado"}}
```

Consequência prática: **não é possível cadastrar patrocinador em dev pela interface.**
`POST /sponsors` exige `imageUrl`, e o único caminho na tela é o `ImageUpload`, que depende do
upload. O mesmo vale para a foto de arena e de quadra, onde o campo é opcional — ali o upload apenas
falha, sem travar o cadastro.

## Não é fallback ausente nem defeito

`pi2-backend/src/services/storage.ts` decide assim:

```ts
const { S3_ENDPOINT, S3_REGION, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = process.env
if (!S3_ENDPOINT || !S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) return null
```

E `imagesConfigured()` só é verdadeiro com as quatro preenchidas. Medido em 06/12/2026: no `.env` e
dentro do container `tagravado-backend-dev`, as quatro estão **vazias** — só `S3_REGION=auto` tem
valor. O 503 é a resposta **correta** do backend a uma configuração ausente: ele recusa em vez de
fingir que gravou.

## O achado que importa: não é específico do Cloudflare R2

O serviço fala **API S3 genérica**, com `forcePathStyle: true` e endpoint vindo de variável de
ambiente. O R2 é apenas o provedor que a **produção** usa. Qualquer endpoint compatível com S3
serve, inclusive um local.

Isso descarta duas ideias ruins que apareceram na discussão:

- **Remover a dependência de storage** — não faz sentido: o R2 é o armazenamento real e o projeto
  precisa dele.
- **Permitir URL externa digitada no lugar do upload** — o contrato aceita `https?://`, mas isso
  **não é armazenamento**: o logo passaria a viver no servidor de terceiros. É exatamente a
  fragilidade que as URLs do seed (`https://example.com/logos/*.png`, que não resolvem) já
  demonstram. Trocaria um problema de configuração por um problema de produto permanente.

## Os dois caminhos reais

### A. MinIO no compose de desenvolvimento (recomendado)

Subir um serviço compatível com S3 ao lado do Postgres e do Mailpit, e preencher as quatro
variáveis. As variáveis **já estão documentadas** em `pi2-backend/.env.example` (linhas 58–63), então
o desenho já previa este cenário.

```
S3_ENDPOINT=http://minio:9000
S3_BUCKET=repeteco-dev
S3_ACCESS_KEY_ID=<local>
S3_SECRET_ACCESS_KEY=<local>
S3_REGION=auto
```

Vantagens: nenhuma credencial de produção na máquina de ninguém, funciona offline, e o mesmo caminho
de código roda em dev e em produção — o que torna o upload testável pelo QA e demonstrável na
entrega.

### B. Bucket de desenvolvimento no próprio R2

Criar um bucket separado e preencher as quatro variáveis locais. Mais rápido, zero mudança no
compose, mas coloca credenciais reais na máquina de cada desenvolvedor — o que o caminho A evita.

## Se virar issue

Repositório: **pi2-backend**. Escopo sugerido:

- serviço compatível com S3 no `docker-compose.override.yml`, com volume próprio;
- criação do bucket no start (ou script de bootstrap idempotente, no espírito do `db:seed`);
- as quatro variáveis no `.env.example` com valores de exemplo que **funcionem** em dev;
- uma linha no `README` dizendo que sem elas o upload responde 503, e que isso é esperado;
- verificação: `POST /uploads?context=sponsor` com um PNG devolve **201** e uma `url`, e o cadastro
  de patrocinador conclui pela interface.

Destrava, de uma vez, o upload de **arena, quadra, patrocinador e avatar** — não só patrocinador.

## O que já foi verificado, para não se repetir trabalho

Na revisão da F7-10, com o storage indisponível, estes elos foram confirmados separadamente:

- o schema do front espelha `sponsorBodySchema` e coage o que o `input type="number"` entrega
  (`'12'` → `12`, `'500.50'` → `500.5`), rejeitando vazio, 31 segundos, três casas decimais e lista
  de quadras vazia;
- `toCreatePatrocinadorBody` repassa o valor **em reais**, sem multiplicar por 100;
- o backend grava reais como vêm — verificado direto na API: `value: 50000` resultou em
  `valor 50000.00` na tabela `patrocinador`, confirmando que a coluna é `numeric(10,2)` em reais e
  **não** em centavos;
- o formulário valida, exibe mensagem e oferece ao gestor apenas as quadras dele.

O único elo não exercitado ponta a ponta é o upload, e o caminho de armazenamento **já foi validado
pelo time do backend**.
