# `@nexusmind/pi-provider`

Pacote Pi durable 1.8 versionado para o Buzz Desktop registrar os provedores do gateway NexusMind.

## Como funciona

- O Buzz carrega `./durable.mjs` declarado em `pi.durable` do `package.json` (`EXTENSIONS.md`).
- As dependências `@earendil-works/*` são resolvidas pelo próprio host do Buzz (`hookPackages` em `host.mjs`), portanto este pacote não instala dependências próprias.
- `durable.mjs` lê exclusivamente o arquivo irmão `catalog.json` (escrito pelo plugin NexusMind).
  - Se `catalog.json` não existir, emite um aviso e retorna `{ providers: [] }` para não bloquear outros agentes do Buzz.
  - Se `catalog.json` for inválido, faltar campo obrigatório ou algum provedor vier com `models` vazio, lança `Error` com o `id` do provedor.
- Chaves de API **nunca** são lidas de `catalog.json` nem de `models.json`. A autenticação usa `envApiKeyAuth`, integrando-se ao diálogo nativo de chave do Buzz (`auth.json`) e às variáveis `NEXUSMIND_<GRUPO>_API_KEY` / `NEXUSMIND_API_KEY`.
- Cada família usa o adaptador lazy correto do `@earendil-works/pi-ai` 1.8:
  - `anthropic-messages` (`@earendil-works/pi-ai/api/anthropic-messages.lazy`) — `baseUrl` sem `/v1`
  - `openai-completions` (`@earendil-works/pi-ai/api/openai-completions.lazy`) — `baseUrl` com `/v1`
  - `openai-responses` (`@earendil-works/pi-ai/api/openai-responses.lazy`) — `baseUrl` com `/v1`

## Nota sobre `pi.extensions`

`pi.extensions` não é declarado porque o host do Buzz carrega apenas `pi.durable` (`EXTENSIONS.md`) e o fluxo de autenticação do NexusMind no Buzz usa chave de API em `auth.json`, não OAuth via CLI `pi /login`.
