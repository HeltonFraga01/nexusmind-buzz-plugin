# Especificação integrada: NexusMind Gateway Plugin (`digital.nexusmind.buzz`)

| Campo | Valor |
| --- | --- |
| Formato | Specsfy/2.0 |
| ID | SPEC-0011 |
| Slug | 0011-nexusmind-buzz-plugin |
| Status | Complete |
| Effort | 4 |
| Effort updated at | 2026-11-30 |
| Effort rationale | Especificação completa do plugin NexusMind Gateway no Buzz Desktop: roteamento multi-provedor e tiers (`nexusmind_router / tier/*`), sincronização de catálogo de modelos para Goose e Pi, ranking ao vivo (Eval-First), gestão de agentes Buzz com política VIP e failover inteligente, drawer nativo de Atividade (`ActivityTab`) e herança 100% de Design Tokens do Buzz. |
| Definition Gate | Passed |
| Plan Gate | Passed |
| Delivery Gate | Passed |
| Evidence Contract | 1 |
| Interface para pessoas | Sim — painel integrado no Buzz Desktop com herança estrita de tema claro/escuro e acento do Buzz. |
| Atualizada em | 2026-11-30 (Auditoria completa + tokens Buzz na aba Agentes + ActivityDrawer nativo + validação verde) |

## Ato I — Definir

### 1. Problema e resultado

#### Problema
Os agentes da Holding Cortexx operam em múltiplos provedores (Anthropic, OpenAI, AntiGravity, Grok, Roteador Local `tier/*`) e precisam de um painel unificado no Buzz Desktop para:
1. Sincronizar modelos, testar conectividade/tool-calling ao vivo e classificar modelos por score real (Eval-First).
2. Padronizar agentes em tiers de roteamento (`tier/vip-iris`, `tier/diretoria`, `tier/frontier`, `tier/reasoning`, `tier/code`, `tier/fast`) via `ctx.agents.save()` sem quebrar sincronização (`base` vazio) e protegendo agentes VIP.
3. Inspecionar a **Atividade / Transcript ao vivo** de qualquer agente diretamente da aba Agentes usando a API nativa `ctx.agents.types()`, sem cores hex hardcoded que quebram temas claros ou acentos personalizados do Buzz.
4. Garantir segurança de credenciais em runtime (`auth.json` / sem chaves `sk-*` expostas no bundle).

#### Resultado desejado
Plugin Buzz Desktop (`digital.nexusmind.buzz`) cobrindo:
- Painel de Gateway, Catálogo de Modelos, Ranking/Eval ao vivo (`ModelRankingTab.tsx`), Roteador Inteligente (`smart-router.ts`), Failover Agêntico (`agentic-failover.ts`) e Política VIP (`vip-policy.ts`).
- Aba **Agentes Buzz** (`NexusMindAgentsTab.tsx`) integrada a `ctx.agents.snapshot()`, `ctx.agents.subscribe()`, `ctx.agents.save()`, `ctx.navigation.open()` e `NexusAgentActivityDrawer` (`src/components/AgentActivityDrawer.ts`).
- Estilização 100% via `src/styles/nexusmind-theme.ts` (`--nm-*` mapeados para tokens nativos do Buzz Desktop).

#### Métricas de sucesso
- 100% das suítes `verify_gateway.test.mjs` e `guard_p0_keys_runtime.test.mjs` verdes e build Vite/TSC com exit 0.
- 0 chaves `sk-*` hardcoded no bundle (`plugin.js`).
- 0 cores hex hardcoded na tabela de `NexusMindAgentsTab.tsx` e abertura do Transcript nativo em 1 clique por linha de agente.

### 2. Escopo e atores

#### Incluído
- `manifest.json`: origens `https://api.nexusmind.digital` e `https://nexusmind.digital`, comando `sync-models` e acesso a arquivos.
- `src/index.tsx`: orquestração principal do plugin, sincronização de provedores/modelos e tabs.
- `src/components/NexusMindAgentsTab.tsx`, `src/components/ModelRankingTab.tsx`, `src/components/AgentActivityDrawer.ts`.
- `src/services/smart-router.ts`, `src/services/agentic-failover.ts`, `src/services/model-ranking.ts`, `src/services/vip-policy.ts`.
- `src/styles/nexusmind-theme.ts`.
- `verify_gateway.test.mjs`, `guard_p0_keys_runtime.test.mjs` e `scripts/deploy_to_buzz.py`.

#### Fora de escopo
- Provisionamento de servidores Docker/Swarm do sub2api remoto.
- Orquestração de issues/PRs da esteira (delegada ao plugin OrgFy via `ctx.navigation.open`).

#### Atores
- **Fundador / Operador:** Configura tiers, política VIP, testa modelos e monitora saúde do gateway.
- **Agentes Buzz (Goose / Pi):** Consomem os modelos sincronizados e recebem rotação segura em caso de falha de provedor.

### 3. Princípios e restrições
- **Herança 100% do tema do Buzz:** Todo componente usa exclusivamente classes `.nm-*` e variáveis `var(--nm-*)` herdadas do host Buzz Desktop.
- **Segurança de escrita em `ctx.agents.save`:** Sempre ler snapshot fresco de `config`, preservar campos existentes e omitir `base` vazio.
- **Isolamento VIP:** Agentes marcados como VIP (ex.: OrgFy Iris) são protegidos contra rebaixamento automático para modelos gratuitos ou econômicos.

### 4. Histórias de usuário e cenários BDD

#### US-001 — Gestão de modelos e tiers via `ctx.agents`
- **Dado** agentes listados em `ctx.agents.snapshot()`,
- **Quando** o operador seleciona um modelo ou clica em **Aplicar Tiers em Todos**,
- **Então** o plugin persiste `{ provider, model }` via `ctx.agents.save(key, { config })` preservando o restante da configuração e notifica via `ctx.notifications.notify()`.

#### US-002 — Drawer nativo de Atividade na aba Agentes
- **Dado** qualquer agente listado na aba Agentes do NexusMind Gateway,
- **Quando** o operador clica em **Atividade**,
- **Então** `NexusAgentActivityDrawer` resolve a aba `role: "activity"` via `ctx.agents.types()` e renderiza o Transcript nativo do agente no drawer lateral (com ErrorBoundary e tema herdado do Buzz).

#### US-003 — Zero vazamento de segredos (`guard_p0_keys_runtime`)
- **Dado** o bundle gerado `plugin.js`,
- **Quando** executada a guarda `guard_p0_keys_runtime.test.mjs`,
- **Então** nenhuma chave real ou token hardcoded existe no código compilado (exit 0).

## Ato II — Projetar e provar

### 5. Interfaces e contratos
- **Buzz Host APIs:** `ctx.agents.snapshot()`, `ctx.agents.types()`, `ctx.agents.subscribe()`, `ctx.agents.save()`, `ctx.navigation.open()`, `ctx.notifications.notify()`, `ctx.host.runCommand("sync-models")`.
- **Deep-link inter-plugin:** `ctx.navigation.open({ version: 1, kind: "page", pluginId: "digital.cortexx.orgfy", pageId: "orgfy" })`.

### 6. Validação e Gates
- **Comando de build e teste:** `npm run build && node --test verify_gateway.test.mjs guard_p0_keys_runtime.test.mjs`.
- **Deploy local:** `python3 scripts/deploy_to_buzz.py` (ou script de instalação do plugin no Buzz Desktop).
- **Definition Gate / Plan Gate / Delivery Gate:** Passed.
