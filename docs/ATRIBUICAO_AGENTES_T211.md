# T211 — Atribuição de Agentes Buzz no Gateway NexusMind

Este documento registra o diagnóstico com `arquivo:linha` do gateway Sub2API, do harness do Buzz (Pi e Goose) e a implementação adotada no pacote Pi (`pi-package/durable.mjs`) para que requisições dos agentes cheguem identificadas no formato `buzz-agent:<slug>` sem depender do roteador local.

## 1. Diagnóstico no Gateway NexusMind (`~/.buzz/REPOS/nexusmind/backend`)

- `internal/service/session_id.go:13`: `maxPersistedSessionIDLength = 255` (limite da coluna `usage_logs.session_id` `VARCHAR(255)`).
- `internal/service/session_id.go:18-21,43-58`: `ExtractClientSessionID(c *gin.Context)` lê o primeiro header não-vazio e sanitizado da lista `clientSessionIDHeaders`, composta por `explicitOpenAIHeaderSessionNames` + `claudeCodeSessionHeader` (`X-Claude-Code-Session-Id`), além de `x-grok-conv-id` em requisições Grok.
- `internal/service/openai_gateway_scheduling.go:24-39`: `explicitOpenAIHeaderSessionNames` define a ordem de precedência:
  `["session-id", "session_id", "conversation_id", "X-Session-Affinity", "X-Session-Id", "X-OpenCode-Session", "X-Conversation-ID"]`.
- `internal/service/session_id.go:65-86`: `sanitizeSessionID` aplica trim, rejeita qualquer caractere de controle (`r < 0x20 || r == 0x7f`) e descarta valores acima de 255 runes.
- Cobertura nos handlers de todos os protocolos:
  - Anthropic (`/v1/messages`): `internal/handler/gateway_handler.go:612,1180`
  - OpenAI (`/v1/chat/completions`, `/v1/responses`): `internal/handler/openai_chat_completions.go:378`, `internal/handler/openai_gateway_handler.go:1031,1697,3771,5125`, `internal/handler/gateway_handler_chat_completions.go:522`, `internal/handler/gateway_handler_responses.go:573`
  - Gemini (`/v1beta/...`): `internal/handler/gemini_v1beta_handler.go:832`
  - Composite / Grok: `internal/handler/composite_pool_attempt_policy.go:487`, `internal/handler/grok_media.go:749`

## 2. Contrato de Marca e Agregação no Plugin

- `scripts/local_router.py:48-50,67-95,774-775`: define `SESSION_ID_PREFIX = "buzz-agent:"`, `MAX_SESSION_ID_LENGTH = 255`, `MAX_AGENT_SLUG_LENGTH = 64`, `sanitize_agent_slug` e injeta o header upstream `session_id: buzz-agent:<slug>`.
- `src/services/usage-by-agent.ts:8,76-85`: `extractAgentFromSessionId` lê o prefixo `buzz-agent:` (case-insensitive) e extrai o `<slug>` até o primeiro `:` (ou fim da string) para alimentar o card **Por agente**.

## 3. Onde o Processo do Agente Lê o Próprio Slug (Buzz Desktop)

- `buzz-app` (`src-tauri/src/agent_env.rs:1-13,597-610,847-873`): o Buzz Desktop não injeta automaticamente uma variável de ambiente com o nome/slug do agente no spawn do harness. O mecanismo suportado por agente é `agent-env` (`xyz.block.buzz.desktop.agent-env.agent`), configurado por agente em **Settings → Environment**.
- `buzz-pi` (`~/.buzz/PLANS/pi-auditoria/buzz-pi/pi.ts:2-4,172-175,218-227,412-413`):
  - Quando um agente possui variáveis próprias (`hasOwnEnv(agent) === true`), o Buzz inicia um processo `host.mjs` dedicado àquele agente com `secrets: ["agent-env"]` e `envAgent: pubkeyOf(this.envAgent)`.
  - Agentes sem variáveis próprias compartilham um único processo `host.mjs`.
- `buzz-pi` (`~/.buzz/PLANS/pi-auditoria/buzz-pi/host.mjs:1054-1199,3321-3328`): no boot do `host.mjs`, `loadPackages(dir)` chama `setup()` de `pi-package/durable.mjs` uma única vez dentro do `process.env` daquele host.
- `@earendil-works/pi-ai` (`pi-host-1.8/node_modules/@earendil-works/pi-ai/dist/models.js:341-351,448-455` e `dist/api/{anthropic-messages,openai-completions,openai-responses,google-generative-ai}.js`):
  - `resolveProviderAuth` não propaga `provider.headers` para as requisições HTTP; apenas `model.headers` (mesclado em `getAuth` → `applyAuth` → `options.headers`) e `options.headers` chegam nos 4 adaptadores HTTP.

## 4. Implementação no Pi (`pi-package/durable.mjs`)

- Lê o slug do agente a partir de `process.env` na ordem de prioridade:
  `BUZZ_AGENT_SLUG` > `BUZZ_AGENT_ID` > `BUZZ_AGENT` > `NEXUSMIND_AGENT_SLUG` > `NEXUSMIND_AGENT` > `ORGFY_AGENT`.
- Sanitiza com paridade 1:1 a `scripts/local_router.py:sanitize_agent_slug` (minúsculas, sem caracteres de controle, separadores normalizados para `-`, trim de `-._`, limite de 64 caracteres, evitando duplicar `buzz-agent:`).
- Quando um slug válido está presente, injeta `session_id: buzz-agent:<slug>` tanto em `providerConfig.headers` quanto em `model.headers` de cada modelo (preservando demais headers do catálogo e respeitando um `session_id: buzz-agent:*` explícito caso já esteja definido no catálogo).
- Quando nenhum slug está presente no ambiente, mantém `providerConfig.headers` e `model.headers` inalterados, sem adicionar `session_id` e sem quebrar nenhuma requisição.
- **Uso operacional no Buzz:** para atribuir cada agente Pi diretamente ao gateway NexusMind (sem roteador local), configure `BUZZ_AGENT_SLUG=<slug-do-agente>` nas variáveis de ambiente do agente (**Settings → Environment**). Isso ativa automaticamente o processo `host.mjs` dedicado (`hasOwnEnv(agent) === true`) e marca todas as requisições desse agente com `session_id: buzz-agent:<slug>`.

## 5. Goose (`~/.config/goose/custom_providers/*.json`) — Limitação Provada e Alternativa

- `src/services/model-catalog.ts:1087-1182`: o botão **Sincronizar modelos** grava um arquivo JSON global por grupo do NexusMind (`~/.config/goose/custom_providers/custom_<provider_id>.json`), compartilhado por todos os agentes Goose da máquina.
- `buzz-app` (`src/bundled/goose/goose.ts:67-82`, `src/bundled/goose/forwarded.ts:243-268`): o harness Goose do Buzz não passa cabeçalhos dinâmicos por agente ao cliente HTTP dos `custom_providers` nem isola um diretório `custom_providers` por agente.
- **Por que não gravar `session_id` estático em `custom_providers/*.json`:** como o arquivo é único por provedor para todos os agentes Goose, gravar um slug fixo atribuiria erroneamente todo o tráfego Goose a um único agente.
- **Alternativa documentada para Goose:**
  1. **Hoje (sem alterar o Goose):** rotear agentes Goose que exigem atribuição individual via `scripts/local_router.py` (com sufixo `Bearer local-router-key:<slug>` ou header `X-Buzz-Agent`), que injeta `session_id: buzz-agent:<slug>` no upstream do NexusMind.
  2. **Evolução futura no Goose/Buzz:** caso o `DeclarativeProviderConfig` do Goose passe a suportar interpolação de variáveis de ambiente em `headers` (ex.: `"session_id": "buzz-agent:${BUZZ_AGENT_SLUG}"`) ou diretórios `custom_providers` por agente, o `buildGooseProvidersPayload` poderá emitir o header diretamente.
