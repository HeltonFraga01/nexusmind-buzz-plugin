# Rastreio Funcional — Abas Modelos, Agentes e Botões do Cabeçalho (T210)

Auditoria ponta a ponta de cada número, coluna, filtro, contador de aba, banner e botão do cabeçalho, da aba **Modelos** e da aba **Agentes** no `nexusmind-buzz-plugin`.

Convenção de status:
- `ok`: dado real ou ação funcional verificada em código e coberta por teste offline.
- `quebrado`: defeito encontrado na auditoria (quando corrigido em T210, marcado como `ok (corrigido em T210)` com causa raiz e teste).
- `maquete`: dado fixo/inventado ou botão sem efeito (zero itens restantes após T210).
- `depende de outro card`: limitação externa ao plugin (ex.: gateway/MCP ou runtime host).

---

## 1. Cabeçalho, Contadores de Aba e Banner de Sincronização

| Elemento | Origem (`arquivo:linha`) | Endpoint / Arquivo local | Janela | Cache | Efeito ao clicar | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Pílula de saúde do gateway | `src/index.tsx:3196-3202`, `src/ui/shell-v3.ts` | `deriveGatewayHealth` usando `routerHealth` (local `:4199/health`), `profileState`, `dashboardState`, `models.length` | Tempo real / sessão | Estado em memória | Apenas indicador de saúde (`ok`, `instável`, `fora do ar`, `verificando`) | `ok` |
| Conta conectada (`accountName`) | `src/index.tsx:3218,3225-3228` | `resolveAccountDisplayLabel(profileData, savedAccount)` — `/api/v1/user/profile` ou `localStorage["nexusmind_account"]` | Sessão | `localStorage` | Apenas exibição com `title` completo | `ok` |
| Botão **Desconectar conta** (`✕`) | `src/index.tsx:2209,3229-3240` | `handleDisconnect` — limpa credenciais MCP/Sub2API locais, `_spawnedAuthCache = null` e estado de sessão | Imediato | Limpa `localStorage` e cache | Desconecta a conta ativa e retorna para tela inicial desconectada | `ok` |
| Botão **Recarregar saldo** | `src/index.tsx:3242-3251` | `handleOpenRecharge` → `ctx.host.openExternal(NEXUSMIND_RECHARGE_URL)` (fallback `window.open`) | Imediato | Nenhum | Abre a página de recarga de saldo no navegador externo | `ok` |
| Botão **Sincronizar modelos** | `src/index.tsx:2605-2790,3252-3263` | Primário: MCP `user_get_model_catalog` via `catalogService.sync({ force: true })` → grava `~/.pi/agent/packages/nexusmind/catalog.json` e `~/.config/goose/custom_providers/<provider>.json`. Fallback: `GET /v1/models` por grupo + `scripts/sync_providers.py` | Sob demanda + auto-refresh a cada `10 min` (`CATALOG_POLL_INTERVAL_MS`) | `localStorage["nexusmind.catalog.v1"]` (`CATALOG_STALE_MS = 5 min`) + `nexusmind_cached_models` + `nexusmind_last_sync_time` | Força sincronização, atualiza `catalogSnapshot` e `models` em memória/cache, reescreve configs Pi/Goose e exibe banner de resultado | `ok (corrigido em T210)` |
| Contador da aba **Modelos N** | `src/index.tsx:3190-3193`, `src/views/ModelsTab.tsx:651-677`, `src/ui/shell-v3.ts:39` | `countActiveCatalogModels(models, disabledModels, catalogSnapshot)` — deduplica IDs do catálogo ativo e subtrai `disabledModels` | Atual | Derivado de `catalogSnapshot` / `models` + `disabledModels` | Abre a aba **Modelos**; número `N` bate 1:1 com a lista ativa padrão (`stateFilter = "active"`) | `ok (corrigido em T210)` |
| Contador da aba **Agentes M** | `src/index.tsx:1845-1861,3193`, `src/components/NexusMindAgentsTab.tsx:720-763`, `src/ui/shell-v3.ts:42` | `countBuzzAgentsFromSnapshot(ctx)` — deduplica `ctx.agents.snapshot().agents` + `running`, com assinatura viva em `ctx.agents.subscribe(...)` | Tempo real | Snapshot do host Buzz | Abre a aba **Agentes**; número `M` bate 1:1 com os agentes renderizados na aba | `ok (corrigido em T210)` |
| Banner de resultado da sincronização | `src/index.tsx:3271-3299`, `src/services/model-catalog.ts:44,941-998`, `src/styles/nexusmind-theme.ts:289-342` | `formatCatalogDiffBanner(diff)` + `PI_RESTART_NOTICE` | Último evento | Estado `statusMessage` | Lista **todos** os grupos alterados separados por `·` sem truncamento `(+N)`, exibe aviso em português simples (*"as mudanças nos modelos entram em vigor depois de reiniciar o Buzz"*) sem jargão `"Pi"`, e botão `✕` estilizado (`.nm-status-banner-close`) fecha o banner | `ok (corrigido em T210)` |
| Banner global de chave local ausente | `src/index.tsx:1584-1635,3266-3342` | `catalogSnapshot.groups.filter(g => g.needs_key_paste)` (suprimido quando `activeSection === "models"` para evitar duplicidade) | Sessão | `catalogSnapshot` | Permite colar chave `sk-...`, grava com permissão `0600` em `$PI_CODING_AGENT_DIR/auth.json` (`~/.pi/agent/auth.json`) **e** `~/.buzz/.pi/auth.json`, invalida `_spawnedAuthCache` e ressincroniza | `ok (corrigido em T210)` |

---

## 2. Aba Modelos (`src/views/ModelsTab.tsx`)

| Elemento | Origem (`arquivo:linha`) | Endpoint / Arquivo local | Janela | Cache | Efeito ao clicar | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Barra de busca (`searchQuery`) | `src/views/ModelsTab.tsx:679,1682` | Filtro local sobre `id`, `name`, provedor e grupo | Atual | `localStorage["nexusmind.models.filters.v1"]` | Filtra linhas em tempo real e recalcula contadores cruzados (`facetCounts`) | `ok` |
| Filtro de provedor / marca | `src/views/ModelsTab.tsx:679,880-883` | `selectedProviders` sobre marca inferida do grupo/modelo | Atual | `MODELS_FILTERS_STORAGE_KEY` | Alterna seleção múltipla de provedores com contagem por faceta | `ok` |
| Filtro de grupo | `src/views/ModelsTab.tsx:679,884-889` | `selectedGroup` sobre `groupsWithModels(catalogSnapshot)` / `activeGroups` | Atual | `MODELS_FILTERS_STORAGE_KEY` | Filtra modelos pertencentes ao grupo escolhido (`all` = todos) | `ok` |
| Filtro de estado (`Ativos`, `Todos`, `Desativados`) | `src/views/ModelsTab.tsx:679,890-894` | `stateFilter` vs `disabledModels` (`localStorage["nexusmind_disabled_models"]`) | Atual | `MODELS_FILTERS_STORAGE_KEY` | Padrão `Ativos` (bate com `Modelos N` da aba); `Todos` exibe desativados ao final; `Desativados` isola inativos | `ok` |
| Filtros secundários (Acesso, Qualidade, Custo) | `src/views/ModelsTab.tsx:895-911` | `designationFilter`, `qualityFilter`, `costFilter` com preços de `priceOf` e benchmark de qualidade | Atual / 30 d | `MODELS_FILTERS_STORAGE_KEY` + cache de métricas `5 min` (`MODELS_METRICS_CACHE_TTL_MS`) | Refina lista sem perder contagem cruzada; `Limpar filtros` restaura estado padrão | `ok` |
| Ordenação (`sortBy`) | `src/views/ModelsTab.tsx:679,920-924` | `most_used_30d`, `cost_asc`, `cost_desc`, `latency_asc`, `name_asc`, `agents_desc` | 30 d / Atual | `MODELS_FILTERS_STORAGE_KEY` | Reordena ativos e desativados deterministically | `ok` |
| Coluna **Modelo** (nome + marca + grupo) | `src/views/ModelsTab.tsx:679-760` | `catalogSnapshot` (MCP `user_get_model_catalog`) ou fallback `models` (`/v1/models`) | Atual | `localStorage["nexusmind.catalog.v1"]` | Abre detalhes / ações da linha | `ok` |
| Coluna **Acesso** | `src/views/ModelsTab.tsx:760-810` | Derivado de `has_key`, `needs_key_paste` e disponibilidade no catálogo | Atual | `catalogSnapshot` | Exibe badge de disponibilidade ou ação para colar chave local | `ok` |
| Coluna **Preço** (entrada / saída por 1M tokens) | `src/views/ModelsTab.tsx:350-380`, `src/services/model-catalog.ts` | `priceOf(model, group)` — quando `source === "none"`, exibe `—` (nunca `US$ 0,00` inventado) | Atual | `catalogSnapshot` | Somente leitura, formatado em pt-BR com `tabular-nums` | `ok` |
| Coluna **Qualidade** | `src/views/ModelsTab.tsx:320-375` | `qualityBench` + `modelQualifications` + `modelTests` + `monitorByModel` (p50) | 7 d / 30 d | `MODELS_METRICS_CACHE_TTL_MS` (`5 min`) | Exibe taxa de sucesso / tool-calling e latência p50 (`—` quando indisponível) | `ok` |
| Coluna **Uso 30 d** | `src/views/ModelsTab.tsx:340-365` | `spendByModel` + `usageByModelCache` (MCP/Sub2API usage 30 d) + contagem de agentes | 30 d | `MODELS_METRICS_CACHE_TTL_MS` (`5 min`) | Exibe gasto em `US$` e requisições (`—` se sem uso) | `ok` |
| Coluna **Estado** e menu **Ações** | `src/views/ModelsTab.tsx:2200-2395` | `onToggleDisable`, `onTestModel`, `onOpenRouting` | Imediato | `localStorage["nexusmind_disabled_models"]` | Ativa/desativa modelo, dispara sonda de teste real ou abre roteamento | `ok` |
| Ações em lote (`MODELS_TAB_BULK_ACTIONS`) | `src/views/ModelsTab.tsx:318,2224-2250` | Desativar/ativar filtrados, atualizar catálogo (`onPullModels`) | Imediato | Estado local + confirmação inline | Executa ação em lote com confirmação explícita para operações destrutivas | `ok` |
| Estado vazio / Skeleton | `src/views/ModelsTab.tsx:2430-2495` | Baseado em `prepared.totalCatalogCount === 0` (não mais `props.models.length === 0`) | Atual | Derivado de `prepareModelsList` | Evita falso "Nenhum modelo carregado ainda" quando catálogo veio do snapshot MCP; botão de recarga chama `onPullModels` | `ok (corrigido em T210)` |
| Rodapé de modelos desativados ocultos | `src/views/ModelsTab.tsx:382-405,2251-2255` | `prepared.disabledCount` + `filters.state` | Atual | Estado local | Alterna `stateFilter` entre `"active"` e `"all"` explicando quantos modelos estão ocultos | `ok` |

---

## 3. Aba Agentes (`src/components/NexusMindAgentsTab.tsx`)

| Elemento | Origem (`arquivo:linha`) | Endpoint / Arquivo local | Janela | Cache | Efeito ao clicar | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Lista de agentes (`readBuzzAgents`) | `src/components/NexusMindAgentsTab.tsx:720-763` | `ctx.agents.snapshot()` (`agents` + `running`, deduplicado por `key`) | Tempo real | Snapshot do host Buzz + `ctx.agents.subscribe` | Renderiza todos os agentes do Buzz ordenados por rodando primeiro e nome pt-BR | `ok` |
| KPIs / contadores da barra de agentes | `src/components/NexusMindAgentsTab.tsx:1620-1795` | Derivados de `agents` filtrados + `agentUsage30d` (`loadAgentUsage30dFromMcp`) | 30 d / Tempo real | Estado local em memória | Atualiza totais conforme filtros de estado, harness e busca | `ok` |
| Filtros (busca, estado, harness, limpar filtros) | `src/components/NexusMindAgentsTab.tsx:1671-1795` | Filtro local sobre `name`, `key`, `running`, `harness`, `model` | Atual | Estado local | Filtra lista em tempo real; `handleClearFilters` zera todos os filtros | `ok` |
| Coluna / cartão **Modelo atual** e seletor | `src/components/NexusMindAgentsTab.tsx:900-1590` | `agent.model` (`ctx.agents.snapshot()`) + catálogo de modelos ativos | Atual | `catalogSnapshot` / `models` | Permite selecionar novo modelo do catálogo e aplicar ao agente via host API | `ok` |
| Coluna **Uso 30 d** (gasto, reqs, latência p50) | `src/components/NexusMindAgentsTab.tsx:543-650` | `loadAgentUsage30dFromMcp` (MCP `user_get_usage_logs` filtrado por prefixo `buzz-agent:<slug>`) | 30 d | Estado local | Exibe custo/requisições reais ou `—` quando o agente não tem tráfego atribuído | `ok` |
| Ação **Failover** do agente | `src/components/NexusMindAgentsTab.tsx:73,1590-1610` | `onFailoverAgent(agent.key)` → `executeAgentFailover` (usa escada VIP de `model-control-plane.json`) | Imediato | `model-control-plane.json` | Promove próximo modelo saudável da escada VIP e dispara evento `nexusmind.failover.completed` | `ok` |

---

## 4. Prova de Escrita do Botão "Sincronizar modelos" (Pi e Goose)

O botão **Sincronizar modelos** (`handleSyncModelsToBuzz` em `src/index.tsx:2605`) executa dois fluxos em ordem de prioridade:

1. **Fluxo primário (MCP dinâmico — `catalogService.sync({ force: true, reason: "manual" })`):**
   - Consulta o catálogo consolidado via MCP (`user_get_model_catalog`).
   - Invoca `createDefaultTargetWriter(ctx)` (`src/services/model-catalog.ts:1137`):
     - **Pi:** grava `~/.pi/agent/packages/nexusmind/catalog.json` (antes de T210 apontava incorretamente para `~/.buzz/.pi/packages/nexusmind/catalog.json`).
     - **Goose:** grava `~/.config/goose/custom_providers/<provider_key>.json` para cada grupo com modelos.
   - Atualiza `catalogSnapshot`, achata os modelos únicos para `models` + `localStorage["nexusmind_cached_models"]` e registra `lastSyncTime` (`localStorage["nexusmind_last_sync_time"]`).
   - Exibe o banner de diff completo (`formatCatalogDiffBanner`) listando **todos** os grupos alterados sem `(+N)` e com o aviso: *"as mudanças nos modelos entram em vigor depois de reiniciar o Buzz"*.

2. **Fluxo fallback (REST + Python — `scripts/sync_providers.py`):**
   - Acionado apenas se o fluxo MCP retornar erro.
   - Consulta `GET /v1/models` por grupo e executa `sync_providers.sync_from_payload(payload, update_keychain=True)`:
     - **Pi:** `~/.pi/agent/packages/nexusmind/catalog.json`, `~/.pi/agent/auth.json` e `~/.buzz/.pi/auth.json` (permissão `0600`).
     - **Goose:** `~/.config/goose/custom_providers/<provider_id>.json` e `~/.config/goose/secrets.yaml`.
   - Exibe banner de conclusão sem jargão técnico `"Pi"` e com o mesmo aviso de reinício do Buzz.

3. **Colagem de chave local (`handleSaveGroupLocalSecret` em `src/index.tsx:1584`):**
   - Grava atomicamente com permissão `0600` em **ambos** os destinos: `$PI_CODING_AGENT_DIR/auth.json` (padrão `~/.pi/agent/auth.json`) e `~/.buzz/.pi/auth.json`.
   - Limpa `_spawnedAuthCache = null` imediatamente para que a ressincronização enxergue a nova chave sem esperar o TTL de 60 s.

---

## 5. Defeitos Encontrados e Corrigidos em T210

1. **Truncamento opaco `(+N)` no banner de sincronização** (`src/services/model-catalog.ts:996`): `segments.slice(0, 3)` ocultava grupos alterados como `(+8)`. Corrigido para listar todos os grupos separados por `·`.
2. **Jargão técnico `"Pi"` nas mensagens ao usuário** (`src/services/model-catalog.ts:44`, `src/index.tsx:2609,2648,2786`): substituído por português claro (*"as mudanças nos modelos entram em vigor depois de reiniciar o Buzz"*).
3. **Estilos ausentes no banner de status e botão de fechar** (`src/styles/nexusmind-theme.ts:313-342`): faltavam regras para `.nm-status-banner[data-tone="warn"]`, `[data-tone="info"]` e `.nm-status-banner-close` (incluindo `:hover` e `:focus-visible`). Adicionados usando 100% tokens CSS do host.
4. **Caminho obsoleto de gravação do catálogo Pi no writer primário** (`src/services/model-catalog.ts:1146`): `createDefaultTargetWriter` apontava para `~/.buzz/.pi/packages/nexusmind` em vez de `~/.pi/agent/packages/nexusmind/catalog.json`. Corrigido e coberto por `T210.3`.
5. **Descompasso do contador da aba `Modelos N`** (`src/index.tsx:3190`, `src/views/ModelsTab.tsx:651`): contava `models.filter(...)` enquanto a aba renderizava `catalogSnapshot`. Unificado via `countActiveCatalogModels(models, disabledModels, catalogSnapshot)` com paridade 1:1 com `prepareModelsList` (`T210.4`).
6. **Contador da aba `Agentes M` estagnado** (`src/index.tsx:1845`, `src/components/NexusMindAgentsTab.tsx:761`): `useMemo` dependia de `[activeSection, models.length]` e não reagia a mudanças em `ctx.agents`. Substituído por `countBuzzAgentsFromSnapshot(ctx)` + assinatura em `ctx.agents.subscribe` (`T210.5`).
7. **Falso estado vazio/skeleton na aba Modelos** (`src/views/ModelsTab.tsx:2434,2454,2483`): checava `props.models.length === 0` em vez de `prepared.totalCatalogCount === 0`. Corrigido (`T210.6`).
8. **Chave local salva só em `~/.buzz/.pi/auth.json` e cache de 60 s não invalidado** (`src/index.tsx:1584-1620`): agora grava atomicamente nos dois `auth.json` e limpa `_spawnedAuthCache = null` (`T210.6`).
9. **Banner duplicado de chave ausente na aba Modelos** (`src/index.tsx:3266`): suprimido no topo quando `activeSection === "models"` pois a própria aba já exibe o aviso inline (`T210.6`).
10. **Estado `models` e `lastSyncTime` não atualizados após sync MCP** (`src/index.tsx:2614-2645`): agora achata os modelos de `catalogSync.snapshot.groups`, salva em `models` + `localStorage` e atualiza `lastSyncTime` (`T210.6`).

## 6. Observações sobre o Gateway (sem editar `~/.buzz/REPOS/nexusmind`)

- Nenhum defeito bloqueante do gateway impediu as correções no plugin.
- Quando o gateway/MCP retorna um modelo sem preço (`source === "none"`), o plugin exibe `—` honestamente em vez de `US$ 0,00`, conforme contrato T189.
- Quando a API de logs não recebe o prefixo `buzz-agent:<slug>` no `session_id` (tráfego externo ao Buzz ou agente sem uso recente), a coluna **Uso 30 d** na aba Agentes exibe `—` sem estimar valores.
