# Análise Completa da Aba Roteamento e seus 3 Submenus (T206)

> Escopo auditado: aba **Roteamento** (`src/views/RoutingTab.tsx`, `src/components/ModelRankingTab.tsx`, `src/components/LocalRouterTab.tsx`, `src/components/AutopilotFailoverTab.tsx`, `src/services/model-ranking.ts`, `src/ui/IconAction.tsx`, `src/index.tsx`).

---

## 1. Arquitetura da Aba Roteamento

A aba **Roteamento** é montada em `src/index.tsx:3299-3344` dentro da casca v3 (`renderAppShell`) e delegada ao componente `RoutingTab` (`src/views/RoutingTab.tsx:139-227`).

### Navegação interna (3 submenus em 1 linha)
| Submenu | ID | Arquivo principal | Função |
|---|---|---|---|
| **Ranking** | `ranking` | `src/components/ModelRankingTab.tsx` | KPIs de avaliação, gráficos de nota e saúde por provedor, filtros, modelo eleito (`Auto #1`) e tabela de modelos |
| **Roteador local** | `router` | `src/components/LocalRouterTab.tsx` | Saúde do daemon local (`127.0.0.1:4199`), métricas 24h, testes de tier (`tier/fast`, `tier/code`, `tier/frontier`, `tier/reasoning`), reset de circuitos e registro no Pi/Goose |
| **Autopiloto e VIP** | `autopilot` | `src/components/AutopilotFailoverTab.tsx` | Watchdog de failover automático, modelos em quarentena, escadas VIP (`vip/frontier`, `vip/reasoning`, `vip/code`, `vip/fast`), agentes VIP e histórico de failovers |

---

## 2. Mapa de Controles, Colunas e Efeitos Colaterais por Submenu

### 2.1. Submenu `Ranking` (`src/components/ModelRankingTab.tsx`)

#### Controles e Ações (`arquivo:linha`)
| Controle | Localização | Estado afetado | Efeitos colaterais |
|---|---|---|---|
| Chips de provedor (`Todos`, `OpenAI`, `Claude`, `Gemini`, `Grok`, etc.) | `ModelRankingTab.tsx:1182-1219` | `selectedProvider`, `currentPage = 1` | Filtra linhas da tabela pelo campo `row.group` |
| Botão **Proteger VIPs** | `ModelRankingTab.tsx:1224-1232` | `vipPolicy` (`src/index.tsx:1671-1677`) | Chama `applyQuickVipPreset`, salva política em `localStorage` e `~/.buzz/.scratch/nexusmind-routing-policy.json` |
| Botão **Rodar eval (top 8)** | `ModelRankingTab.tsx:1234-1245` | `runningEval`, `evalProgress`, `qualityBench` | Executa `runBatchQualityBench` nos top 8 visíveis, sincroniza no OrgFy (`syncQualityBenchToOrgfyEval`) e recarrega telemetria |
| Botão **Testar top 6** | `ModelRankingTab.tsx:1246-1255` | `probingTop`, `modelTests` | Chama `onTestSingleModel` em paralelo para os 6 primeiros modelos da página |
| Seletor **Tier** | `ModelRankingTab.tsx:1265-1279` | `selectedTier`, `currentPage = 1` | Recalcula `buildModelRankingSnapshot` para o tier escolhido e atualiza `activeWinner` |
| Seletor **Critério** | `ModelRankingTab.tsx:1284-1298` | `policy.strategy`, `currentPage = 1` | Persiste `RoutingPolicy` em `localStorage` (`nexusmind_routing_policy`) e recalcula pesos da nota |
| Seletor **Teto custo/req** | `ModelRankingTab.tsx:1303-1320` | `policy.maxCostPerReqUsd`, `currentPage = 1` | Persiste `RoutingPolicy`; marca modelos acima do teto como `eligibleForAuto = false` |
| Campo **Buscar** | `ModelRankingTab.tsx:1325-1337` | `searchFilter`, `currentPage = 1` | Filtra por substring em `row.model` e `sanitizeDisplayModelName(row.model)` |
| Toggle **Só elegíveis** | `ModelRankingTab.tsx:1345-1363` | `onlyAutoEligible`, `currentPage = 1` | Oculta qualquer linha com `row.eligibleForAuto === false` |
| Toggle **Forçar modelos :free** | `ModelRankingTab.tsx:1364-1382` | `policy.forceFree`, `currentPage = 1` | Persiste `RoutingPolicy`, filtra apenas `:free` e altera bonificação na nota |
| Caixa do ícone do modelo atual do agente (o `"M"` misterioso) | `ModelRankingTab.tsx:1426-1443` | Somente leitura (`selectedAgent.config.model`) | Renderiza `renderBrandIcon` dentro de um quadrado `30×30` com borda que parece um botão sem rótulo; exibe `"M"` quando cai no monograma de fallback |
| Seletor de agente (`Claude`, `OrgFy Iris`, etc.) | `ModelRankingTab.tsx:1444-1456` | `selectedAgentKey` | Define o agente alvo para **Aplicar #1** e para o botão **Aplicar** de cada linha |
| Botão **Aplicar #1** | `ModelRankingTab.tsx:1460-1470` | `applyingModel`, config do agente | Chama `ctx.agents.save(target.key, { config: { ...cfg, model, provider } })` |
| Cabeçalhos ordenáveis (`Modelo`, `Nota`, `Latência p50`, `Chamadas`, `Custo`) | `ModelRankingTab.tsx:1495-1500` | `sortKey`, `sortDir`, `currentPage = 1` | Reordena `filteredRows` via `sortRankedModels` |
| Grupo **Modo** (`Auto` engrenagem / `VIP` coroa / `Bloq` círculo cortado) | `ModelRankingTab.tsx:1542-1589` | `vipPolicy`, `disabledModels` (`src/index.tsx:1653-1669`) | Chama `onSetModelAccessMode(row.model, mode)`, grava `nexusmind-routing-policy.json` e exibe banner |
| Ação **Fixar** (pin) | `ModelRankingTab.tsx:1668-1676` | `policy.tierPins[selectedTier]` | Fixa/desafixa o modelo como `Auto #1` do tier selecionado e salva em `localStorage` |
| Ação **Testar** (play/raio) | `ModelRankingTab.tsx:1677-1684` | `modelTests[row.model]` (`src/index.tsx:2313-2392`) | Faz `POST /v1/chat/completions` ou `/v1/messages` (ou `testRouterTier`); atualiza `modelTests` com `testing` → `ok`/`error` e `latency` |
| Ação **Aplicar** (seta) | `ModelRankingTab.tsx:1685-1699` | `applyingModel`, config do agente | Salva modelo e provedor no agente selecionado via `ctx.agents.save()` |
| Paginação (`25/pág`, `50/pág`, `Anterior`, `Próxima`) | `ModelRankingTab.tsx:1714-1755` | `pageSize`, `currentPage` | Fatiamento de `sortedRows` via `paginateRankedModels` |

#### Origem de Cada Coluna da Tabela (`ModelRankingTab.tsx:1480-1703`)
| Coluna | Origem dos dados | Problemas observados |
|---|---|---|
| `#` | Índice paginado `(page - 1) * pageSize + idx + 1` | Posição #1 não coincidia com `Auto #1` quando um modelo VIP tinha nota maior |
| **Modelo** | `row.model` (nome limpo + ID completo no `title`), provedor (`row.group`), badge `TC` (`row.toolCallOk`), LED/estado (`row.quarantined`, `row.online`) | Duplicatas por variação de prefixo (`nvidia/nvidia/x`, `nvidia/x`, `x`) com estados divergentes (Online vs Quarentena) |
| **Nota** | `row.score`: `cpRow.evalScore` (ou `tierScores[tier]`), fallback `computeModelRowScore` + `qualityBench` − 45 se quarentena | Modelos duplicados recebiam notas diferentes (ex.: 78,3 e 11,1) |
| **Latência p50** | `row.avgFirstTokenMs ?? row.avgDurationMs ?? row.pingLatencyMs` | Mistura TTFT médio de arquivo scratch antigo com ping HTTP ao vivo |
| **Chamadas** | `usage?.calls ?? cpRow?.calls ?? 0` via `loadGatewayUsageByModel` (`~/.buzz/.scratch/nm_usage_summary.json`) | **Diverge da aba Visão geral** (159 vs 26 no Sonnet), pois a Visão geral usa os logs dos últimos 30 dias via MCP/API (`overview_snapshot_v1`) |
| **Custo** | `fmtCost(row.avgCostUsd, { isFree, estimatedProbeUsd })` | Largura fixa `76px` (64 px úteis) truncava `"US$ 0,0123"` em `"US$ 0,0…"` |
| **Modo** | `renderIconActionGroup` (3 botões de 28 px = 94 px) | Largura fixa `100px` (88 px úteis) causava **sobreposição/corte** dos 3 ícones |
| **Ações** | 3 `renderIconAction` (Fixar, Testar, Aplicar = 90 px) | Largura fixa `96px` (78 px úteis) comprimia os ícones; clicar em Testar não mostrava feedback inline |

---

### 2.2. Submenu `Roteador local` (`src/components/LocalRouterTab.tsx`)
- **Indicador de status do daemon** (`LocalRouterTab.tsx:89-125`): lê `getRouterHealth(ctx)` e `getRouterMetrics(ctx)` em `127.0.0.1:4199`.
- **Ações**:
  - **Atualizar** (`LocalRouterTab.tsx:101-106`): refaz health + metrics.
  - **Resetar circuitos** (`LocalRouterTab.tsx:107-116`): chama `resetRouterCircuits(ctx)` para limpar circuit breakers abertos.
  - **Registrar no Pi/Goose** (`LocalRouterTab.tsx:117-124`): chama `registerRouterProviderViaPlugin(ctx)`.
  - **Testar tier** (`tier/fast`, `tier/code`, `tier/frontier`, `tier/reasoning`): chama `testRouterTier(ctx, tierId)` e exibe latência/modelo escolhido inline.
- **Avaliação**: estrutura enxuta e clara; sem sobreposições críticas.

### 2.3. Submenu `Autopiloto e VIP` (`src/components/AutopilotFailoverTab.tsx`)
- **Watchdog do Autopiloto**: toggle ativo/inativo, intervalo de polling, acordar agente após failover, notificação desktop (persiste em `localStorage` via `saveAutopilotConfig`).
- **Quarentenas ativas**: lista `quarantines` com botão **Liberar** (`releaseQuarantine`) e **Limpar tudo**; nomes precisam ser exibidos com `sanitizeDisplayModelName` para evitar prefixos duplicados.
- **Escadas VIP (`vip/frontier`, `vip/reasoning`, `vip/code`, `vip/fast`)**: editor de escada por tier salvo no control plane (`saveVipLadderToControlPlane`) + toggle de agentes VIP (`toggleVipAgent`) + histórico de failovers (`failoverLog`).
- **Avaliação**: funcional; requer normalização de nomes de modelos e alinhamento com a deduplicação canônica.

---

## 3. Lista Completa de Defeitos e Causas Raiz

| # | Defeito | Causa raiz exata (`arquivo:linha`) |
|---|---|---|
| **D1** | **Clicar em Testar faz a linha sumir da lista** | Em `src/services/model-ranking.ts:601`, `rows.sort()` joga qualquer modelo com `online === false` para o fim da lista (fora da página 1 de 25). Se `onlyAutoEligible` estiver ativo (`ModelRankingTab.tsx:860`), o filtro esconde a linha inteira imediatamente. Além disso, `ModelRankingTab.tsx:1677-1684` não exibe nenhum badge inline de `Testando…`, `OK` ou `Erro` na linha. |
| **D2** | **3 ícones de `Modo` se sobrepõem** | `ModelRankingTab.tsx:669` define `col.rt-col-mode { width: 100px; }` com `table-layout: fixed` e `td { padding: 9px 6px }` → apenas **88 px** úteis. O `.nm-icon-action-group` (`src/ui/IconAction.tsx:78-92`) exige **94 px** (3×28 px + 4 px gap + 4 px padding + 2 px borda). O mesmo aperto ocorre em `col.rt-col-actions { width: 96px; }` (78 px úteis para 90 px de botões). |
| **D3** | **Modelos duplicados com estados e notas conflitantes** | `src/services/model-ranking.ts:446-501` monta `pool` como `Map` indexado pelo `mid` cru sem normalização canônica. Assim, `nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b`, `nvidia/nemotron-3.5-super-vl-120b-a12b` e `nemotron-3.5-super-vl-120b-a12b` criam 2–3 linhas distintas. Lookups exatos em `quarantines[item.id]`, `usageByModel[item.id]`, `liveProbes[item.id]` e `qualityBench[item.id]` acertam apenas uma cópia, gerando uma linha "Online" (78,3) e outra "Quarentena" (11,1). |
| **D4** | **`Auto #1` diverge da linha #1 da tabela (e do KPI)** | `src/services/model-ranking.ts:593-623` não posiciona `eligibleForAuto` acima de modelos `vip` (`autoAssignBlocked = true`). Assim, `claude-sonnet-4-6` (VIP, apagado com `opacity: 0.65`, nota 80,7) fica na linha #1, enquanto `bestByTier` escolhe `nemotron-3.5-super-vl`. Adicionalmente, `ModelRankingTab.tsx:1007` lia `controlPlane?.bestByTier?.geral` em vez de `activeWinner.model`. |
| **D5** | **Coluna `Custo` trunca (`"US$ 0,0…"`)** | `ModelRankingTab.tsx:668` define `col.rt-col-cost { width: 76px; }` (64 px úteis), menor que `"US$ 0,0123"` (~72 px) e `"~US$ 0,0045"` (~82 px). |
| **D6** | **Botão `"M"` ao lado de `"Claude"` sem rótulo nem explicação** | `ModelRankingTab.tsx:1426-1443` renderiza `renderBrandIcon` dentro de um quadrado `30×30` com borda e fundo `var(--nm-inset)` sem rótulo `"Agente:"`. Quando o modelo do agente cai no fallback de monograma (ex.: `"M"`), parece um botão misterioso sem função. |
| **D7** | **`"Chamadas"` não bate com a aba Visão geral (159 vs 26)** | `src/services/model-ranking.ts:207-233` (`loadGatewayUsageByModel`) lia apenas `~/.buzz/.scratch/nm_usage_summary.json` (janela histórica local antiga), enquanto `OverviewTab` (`src/services/overview-data.ts`) agrega os últimos 30 dias via API/MCP e grava em `overview_snapshot_v1`. |
| **D8 (extra)** | **Gráfico "Melhores modelos" também podia exibir duplicatas** | `ModelRankingTab.tsx:909-934` mapeava `cpModels.slice(0, 8)` diretamente sem deduplicação canônica. |

---

## 4. Proposta Enxuta de Correção (O que fica, o que se funde, o que sai)

### O que fica
- Os 3 submenus em 1 linha (`Ranking`, `Roteador local`, `Autopiloto e VIP`), preservando a hierarquia v5.
- Gráficos modernos ("Melhores modelos" com corte em 80 e "Saúde por provedor") e tabela de 2 camadas responsiva (cartões abaixo de 720 px).
- Ações por linha (`Auto / VIP / Bloq` e `Fixar / Testar / Aplicar`) com tooltips e `aria-label` claros.

### O que se funde e consolida
- **Identidade única por modelo** (`canonicalizeModelId` + `canonicalModelKey` em `src/services/model-ranking.ts`): todas as fontes (`controlPlaneModels`, `catalogSnapshot`, `catalogModels`, `usageByModel`, `liveProbes`, `qualityBench`, `quarantines`, `disabledModels`) são fundidas em **uma única linha por modelo** com estado consolidado.
- **Fonte única de `Auto #1`**: a ordenação padrão coloca o vencedor elegível (`pinned` ou `eligibleForAuto`) na linha #1; a faixa `Auto #1`, o KPI do topo e a linha #1 da tabela passam a apontar para o **mesmo modelo**.
- **Fonte única de `Chamadas (30d)`**: `loadGatewayUsageByModel` prioriza o snapshot de 30 dias da API/Visão geral (`overview_snapshot_v1` / MCP) consolidado por chave canônica, usando `nm_usage_summary.json` apenas como fallback quando não há dados de 30d.

### O que sai / muda
- **Sai** o comportamento de "sumir com a linha" ao testar: modelos em teste ou recém-testados permanecem visíveis na posição atual (não são removidos por `onlyAutoEligible` nem arremessados para outra página) e mostram o resultado inline (`Testando…`, `Teste OK 240 ms` ou `Teste falhou: ...`).
- **Sai** a aparência de botão misterioso `"M"` ao lado do seletor de agente: entra rótulo explícito `"Agente"` + indicador visual claro do modelo atual com tooltip descritivo.
- **Mudam** as larguras das colunas da tabela (`Custo: 102px`, `Modo: 112px`, `Ações: 114px`) para garantir zero sobreposição e zero truncamento em 1100 px, mantendo cartões limpos em 420 px.
