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
  - `google-generative-ai` (`@earendil-works/pi-ai/api/google-generative-ai.lazy`) — `baseUrl` com `/v1beta` ou `/antigravity/v1beta`
  - `openai-completions` (`@earendil-works/pi-ai/api/openai-completions.lazy`) — `baseUrl` com `/v1`
  - `openai-responses` (`@earendil-works/pi-ai/api/openai-responses.lazy`) — `baseUrl` com `/v1`
- Provedores mistos (como Antigravity, que combina modelos Claude e Gemini no mesmo grupo) podem sobrescrever `api` e `baseUrl` por modelo; `durable.mjs` entrega um mapa `{ [api]: lazyAdapter() }` para `createProvider({ api })`.

## Contrato `catalog.json` v1.1 (retrocompatível com v1)

Aceita `version: 1`, `1.1`, `"1"` ou `"1.1"`. Todos os campos novos da v1.1 são opcionais.

### Campos de provedor (`providers[]`)

| Campo | Obrigatório | Tipo | Comportamento |
| --- | --- | --- | --- |
| `id` | Sim | `string` | Identificador único do provedor no Buzz (ex.: `nexusmind_gemini_saldo`). |
| `name` | Sim | `string` | Nome amigável exibido na UI. |
| `api` | Sim | `"anthropic-messages" \| "google-generative-ai" \| "openai-completions" \| "openai-responses"` | API padrão dos modelos do provedor. |
| `baseUrl` | Sim | `string` | URL base padrão dos modelos do provedor. |
| `authEnvVars` | Não (v1.1) | `string[]` | Lista ordenada de variáveis de ambiente para `envApiKeyAuth`. Quando omitido, deriva `NEXUSMIND_<GRUPO>_API_KEY` + `NEXUSMIND_API_KEY`. |
| `headers` | Não (v1.1) | `Record<string, string>` | Cabeçalhos HTTP extras enviados pelo provedor (nunca incluir credenciais). |
| `models` | Sim | `ModelEntry[]` | Lista não vazia; precisa conter ao menos 1 modelo `chat` após filtragem. |

### Campos de modelo (`providers[].models[]`)

| Campo | Obrigatório | Tipo | Comportamento |
| --- | --- | --- | --- |
| `id` | Sim | `string` | ID do modelo no gateway. |
| `name` | Sim (para `chat`) | `string` | Nome amigável do modelo. |
| `type` | Não (v1.1) | `"chat" \| "image" \| "video" \| "audio" \| "embedding" \| "classifier"` | Ausente equivale a `"chat"`. O pacote registra **somente** `"chat"`; os demais são filtrados silenciosamente. |
| `api` | Não (v1.1) | Mesmos valores de `provider.api` | Sobrescreve a API do provedor para este modelo (ex.: Claude dentro de um provedor Antigravity). |
| `baseUrl` | Não (v1.1) | `string` | Sobrescreve o `baseUrl` do provedor para este modelo. |
| `headers` | Não (v1.1) | `Record<string, string>` | Cabeçalhos HTTP extras específicos do modelo. |
| `contextWindow` | Sim (para `chat`) | `number > 0` | Janela de contexto em tokens. |
| `maxTokens` | Sim (para `chat`) | `number > 0` | Limite de tokens de saída. |
| `reasoning` | Não | `boolean` | Padrão `false`. |
| `input` | Não | `Array<"text" \| "image">` | Padrão `["text"]`. |
| `cost` | Não | `{ input, output, cacheRead, cacheWrite }` | Números `>= 0`; padrão zeros. |
| `thinkingLevelMap` | Não (v1.1) | `Record<level, string \| null>` | Passado ao Pi 1.8; **tem precedência** sobre `thinkingLevels` quando `reasoning: true`. |
| `thinkingLevels` | Não (v1) | `string[]` | Mantido para retrocompatibilidade v1; convertido para `thinkingLevelMap` se `thinkingLevelMap` não estiver presente. |
| `compat` | Não (v1.1) | `object` | Mesclado por cima do `compat` padrão da API efetiva do modelo. |
| `promptCache` | Não (v1.1) | `object` | Repassado ao modelo Pi 1.8 (`ModelPromptCache`, `dist/types.d.ts:696`). |
| `inputLimits` | Não (v1.1) | `object` | Repassado ao modelo Pi 1.8 (`ModelInputLimits`, `dist/types.d.ts:677`). |

## Regra de mapeamento Grupo → API para o T177 (`scripts/sync_providers.py`)

O gerador de catálogo (T177) deve emitir `catalog.json` seguindo o roteamento real do gateway NexusMind em `nexusmind/backend/internal/server/routes/gateway.go` (onde `<BASE>` é a raiz do gateway, ex.: `api.nexusmind.digital`):

| Grupo NexusMind | Família / Modelo | `api` | `baseUrl` | `authEnvVars` sugerido | Evidência no gateway |
| --- | --- | --- | --- | --- | --- |
| `Gemini-Saldo` | Gemini | `google-generative-ai` | `<BASE>/v1beta` | `["NEXUSMIND_GEMINI_SALDO_API_KEY", "NEXUSMIND_API_KEY"]` | `gateway.go:339`, `gateway.go:349-352` (`r.Group("/v1beta")` → `POST /models/*modelAction`) |
| `Antigravity-Saldo` | Gemini | `google-generative-ai` | `<BASE>/antigravity/v1beta` | `["NEXUSMIND_ANTIGRAVITY_SALDO_API_KEY", "NEXUSMIND_API_KEY"]` | `gateway.go:505`, `gateway.go:516-518` (`r.Group("/antigravity/v1beta")` → `POST /models/*modelAction`) |
| `Antigravity-Saldo` | Claude | `anthropic-messages` (override por modelo) | `<BASE>/antigravity` (override por modelo) | `["NEXUSMIND_ANTIGRAVITY_SALDO_API_KEY", "NEXUSMIND_API_KEY"]` | `gateway.go:488`, `gateway.go:499` (`r.Group("/antigravity/v1")` → `POST /messages`) |
| `Saldo Claude` | Claude | `anthropic-messages` | `<BASE>` (sem `/v1`) | `["NEXUSMIND_SALDO_CLAUDE_API_KEY", "NEXUSMIND_API_KEY"]` | `gateway.go:203`, `gateway.go:216` (`r.Group("/v1")` → `POST /messages`) |
| `Saldo OpenAI` | OpenAI / GPT | `openai-responses` | `<BASE>/v1` | `["NEXUSMIND_SALDO_OPENAI_API_KEY", "NEXUSMIND_API_KEY"]` | `gateway.go:203`, `gateway.go:235` (`r.Group("/v1")` → `POST /responses`) |
| `Grok` | xAI / Grok | `openai-completions` | `<BASE>/v1` | `["NEXUSMIND_GROK_API_KEY", "NEXUSMIND_API_KEY"]` | `gateway.go:203`, `gateway.go:246` (`r.Group("/v1")` → `POST /chat/completions`) |

Notas para o T177:
- `google-generative-ai` exige `/v1beta` ou `/antigravity/v1beta` no `baseUrl` porque `@earendil-works/pi-ai` 1.8 (`dist/api/google-generative-ai.js:273-282`) define `httpOptions.apiVersion = ""` e não anexa `/v1beta` automaticamente.
- Modelos não-chat (`image`, `video`, `audio`, `embedding`, `classifier`) podem permanecer no `catalog.json` com seu `type` explícito; `durable.mjs` os ignora automaticamente.
- Nunca gravar chaves de API em `catalog.json` nem em `headers`.

## Nota sobre `pi.extensions`

`pi.extensions` não é declarado porque o host do Buzz carrega apenas `pi.durable` (`EXTENSIONS.md`) e o fluxo de autenticação do NexusMind no Buzz usa chave de API em `auth.json`, não OAuth via CLI `pi /login`.
