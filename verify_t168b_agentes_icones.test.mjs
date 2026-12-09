import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

import {
  loadAgentUsage30dFromMcp,
  loadOverviewData,
  renderBrandIcon,
} from "./plugin.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

function createMiniReact() {
  const states = [];
  const effects = [];
  let hookIdx = 0;

  function useState(initial) {
    const idx = hookIdx++;
    if (!(idx in states)) {
      states[idx] = typeof initial === "function" ? initial() : initial;
    }
    const setState = (next) => {
      states[idx] = typeof next === "function" ? next(states[idx]) : next;
    };
    return [states[idx], setState];
  }

  const React = {
    createElement(type, props, ...children) {
      const flat = [];
      const push = (c) => {
        if (Array.isArray(c)) c.forEach(push);
        else if (c !== null && c !== undefined && c !== false && c !== true) flat.push(c);
      };
      children.forEach(push);
      return { type, props: props || {}, children: flat };
    },
    Fragment: Symbol.for("react.fragment"),
    useState,
    useMemo(fn) {
      return fn();
    },
    useCallback(fn) {
      return fn;
    },
    useEffect(fn) {
      effects.push(fn);
    },
    useRef(initial) {
      return { current: initial };
    },
  };

  function renderTree(node) {
    if (node === null || node === undefined || typeof node === "boolean") return null;
    if (typeof node === "string" || typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(renderTree).filter((x) => x !== null);
    if (typeof node.type === "function") {
      const out = node.type({ ...(node.props || {}), children: node.children });
      return renderTree(out);
    }
    return {
      type: node.type,
      props: node.props || {},
      children: (node.children || []).map(renderTree).filter((x) => x !== null),
    };
  }

  function render(Component, props = {}) {
    hookIdx = 0;
    effects.length = 0;
    return renderTree(React.createElement(Component, props));
  }

  function flushEffects() {
    const pending = effects.splice(0, effects.length);
    for (const fn of pending) {
      try {
        fn();
      } catch {}
    }
  }

  return { React, render, flushEffects };
}

function collectText(node, out = []) {
  if (node === null || node === undefined) return out;
  if (typeof node === "string") {
    out.push(node);
    return out;
  }
  if (Array.isArray(node)) {
    node.forEach((n) => collectText(n, out));
    return out;
  }
  (node.children || []).forEach((c) => collectText(c, out));
  return out;
}

function findNodes(node, pred, out = []) {
  if (!node || typeof node === "string") return out;
  if (Array.isArray(node)) {
    node.forEach((n) => findNodes(n, pred, out));
    return out;
  }
  if (pred(node)) out.push(node);
  (node.children || []).forEach((c) => findNodes(c, pred, out));
  return out;
}

async function importTsComponent(relPath) {
  const viteDir = path.dirname(require.resolve("vite/package.json"));
  const esbuildPath = require.resolve("esbuild", { paths: [viteDir, __dirname] });
  const esbuild = require(esbuildPath);
  const abs = path.join(__dirname, relPath);
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "nm-t168b-"));
  const outFile = path.join(outDir, "bundle.mjs");
  await esbuild.build({
    entryPoints: [abs],
    outfile: outFile,
    bundle: true,
    format: "esm",
    platform: "node",
    target: "es2022",
    external: ["@buzz/author"],
  });
  return import(pathToFileURL(outFile).href);
}

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
    _map: map,
  };
}

function withMockStorage(fn) {
  const storage = createMemoryStorage();
  const prev = globalThis.localStorage;
  globalThis.localStorage = storage;
  return Promise.resolve()
    .then(() => fn(storage))
    .finally(() => {
      if (prev === undefined) delete globalThis.localStorage;
      else globalThis.localStorage = prev;
    });
}

test("T168b: nenhuma linha de agente contem '...' nem role='menu'; acoes sao IconAction com aria-label e tooltip", async () => {
  await withMockStorage(async () => {
    const src = fs.readFileSync(path.join(__dirname, "src/components/NexusMindAgentsTab.tsx"), "utf8");
    assert.ok(!src.includes("openMenuAgentKey"), "openMenuAgentKey deve ter sido removido");
    assert.ok(!src.includes('role: "menu"'), "role='menu' deve ter sido removido");
    assert.ok(!src.includes('"/api/v1/usage"'), "NexusMindAgentsTab nao deve chamar /api/v1/usage");
    assert.ok(!src.includes("createNexusMindApiClient"), "NexusMindAgentsTab nao deve importar createNexusMindApiClient");

    const { createNexusMindAgentsTabComponent } = await importTsComponent("src/components/NexusMindAgentsTab.tsx");
    const { React, render, flushEffects } = createMiniReact();

    const httpCalls = [];
    const ctx = {
      react: React,
      agents: {
        snapshot: () => ({
          agents: [
            {
              key: "iris",
              name: "OrgFy Iris",
              config: { model: "claude-sonnet-4-6", provider: "nexusmind_anthropic" },
            },
            {
              key: "teo",
              name: "OrgFy Teo",
              config: { model: "gpt-5.4", provider: "nexusmind_openai" },
            },
          ],
        }),
      },
      host: {
        request: async (opts) => {
          httpCalls.push(opts?.url || "");
          return { status: 401, body: JSON.stringify({ message: "Unauthorized" }) };
        },
      },
    };

    const groups = {
      nexusmind_anthropic: {
        id: "nexusmind_anthropic",
        displayName: "Anthropic",
        defaultModel: "claude-sonnet-4-6",
      },
      nexusmind_openai: {
        id: "nexusmind_openai",
        displayName: "OpenAI",
        defaultModel: "gpt-5.4",
      },
    };

    const AgentsTab = createNexusMindAgentsTabComponent(ctx, groups);
    const props = {
      models: [{ id: "claude-sonnet-4-6" }, { id: "gpt-5.4" }],
      disabledModels: [],
      modelTests: {},
      onNotify: () => {},
      vipPolicy: {
        vipAgents: ["OrgFy Iris"],
        vipModels: [],
        vipFallbackChain: [],
        autoProtectAnthropic: true,
      },
      onToggleVipAgent: () => {},
      onFailoverAgent: async () => {},
      agentUsageBySlug: {
        iris: {
          cost30dUsd: 24.8,
          requests30d: 18,
          lastUsedAt: new Date(Date.now() - 10 * 60_000).toISOString(),
        },
      },
      renderModelMark: (modelId, groupId) =>
        renderBrandIcon(React, { model: modelId, groupId, size: 16 }),
    };

    let tree = render(AgentsTab, props);
    flushEffects();
    await new Promise((r) => setTimeout(r, 25));
    tree = render(AgentsTab, props);

    // 1) Nenhuma chamada REST /api/v1/usage
    assert.equal(
      httpCalls.filter((u) => String(u).includes("/api/v1/usage") || String(u).includes("/usage")).length,
      0,
      "Componente nao pode chamar /api/v1/usage"
    );

    // 2) Nenhum menu '...' nem role='menu' nas linhas
    const rows = findNodes(tree, (n) => Boolean(n.props?.["data-agent-row"]));
    assert.ok(rows.length >= 1, "Deve renderizar ao menos uma linha de agente ativa");
    for (const row of rows) {
      const rowText = collectText(row).join(" ");
      assert.ok(!rowText.includes("…"), "Linha de agente nao pode conter '…'");
      assert.equal(
        findNodes(row, (n) => n.props?.role === "menu" || n.props?.role === "menuitem").length,
        0,
        "Linha de agente nao pode conter role='menu'"
      );
      const iconBtns = findNodes(row, (n) => Boolean(n.props?.["data-icon-action"]));
      assert.ok(iconBtns.length >= 2, "Cada linha deve ter ao menos Atividade e Failover como IconAction");
      for (const btn of iconBtns) {
        assert.ok(btn.props?.["aria-label"], "Cada icone de acao precisa ter aria-label");
        assert.ok(btn.props?.title, "Cada icone de acao precisa ter tooltip (title)");
      }
    }

    // 3) Modelo claude-sonnet-4-6 renderiza BrandIcon com data-brand="claude"
    const irisRow = rows.find((r) => r.props?.["data-agent-row"] === "iris");
    assert.ok(irisRow, "Linha do agente Iris deve estar visivel");
    const claudeMarks = findNodes(irisRow, (n) => n.props?.["data-brand"] === "claude");
    assert.equal(claudeMarks.length, 1, "Modelo claude-* deve renderizar BrandIcon com data-brand='claude'");
    assert.equal(claudeMarks[0].props?.["aria-label"], "Claude");

    // 4) Botao Salvar ausente sem mudanca pendente
    assert.equal(findNodes(tree, (n) => Boolean(n.props?.["data-agent-save"])).length, 0);
  });
});

test("T168b: gasto via MCP agrega buzz-agent:<slug>, compartilha cache com Visao geral e sem dados exibe mensagem neutra sem 401", async () => {
  await withMockStorage(async (storage) => {
    const mcpCalls = [];
    const nowMs = Date.UTC(2026, 11, 9, 12, 0, 0);
    const items = [
      {
        session_id: "buzz-agent:iris",
        model: "claude-sonnet-4-6",
        total_cost: 18.5,
        actual_cost: 18.5,
        input_tokens: 1000,
        output_tokens: 500,
        created_at: "2026-12-09T11:30:00Z",
      },
      {
        session_id: "buzz-agent:iris",
        model: "claude-sonnet-4-6",
        total_cost: 6.25,
        actual_cost: 6.25,
        input_tokens: 800,
        output_tokens: 300,
        created_at: "2026-12-09T11:50:00Z",
      },
      {
        session_id: "buzz-agent:teo",
        model: "gpt-5.4",
        total_cost: 4.1,
        actual_cost: 4.1,
        input_tokens: 500,
        output_tokens: 200,
        created_at: "2026-12-08T10:00:00Z",
      },
    ];

    const ctx = {
      host: {
        request: async (opts) => {
          const url = String(opts?.url || "");
          const body = opts?.body ? JSON.parse(opts.body) : {};
          const toolName = body?.params?.name || "";
          mcpCalls.push({ url, toolName });
          if (url.includes("/api/v1/usage")) {
            throw new Error("Nao deve chamar REST /api/v1/usage");
          }
          if (toolName === "user_get_profile") {
            return {
              status: 200,
              body: JSON.stringify({
                jsonrpc: "2.0",
                id: 1,
                result: { content: [{ type: "text", text: JSON.stringify({ id: 1, username: "helton", balance: 150 }) }] },
              }),
            };
          }
          if (toolName === "user_get_dashboard") {
            return {
              status: 200,
              body: JSON.stringify({
                jsonrpc: "2.0",
                id: 1,
                result: {
                  content: [
                    {
                      type: "text",
                      text: JSON.stringify({
                        today_cost: 24.75,
                        today_tokens: 2600,
                        today_requests: 2,
                        total_cost: 28.85,
                      }),
                    },
                  ],
                },
              }),
            };
          }
          if (toolName === "user_list_usage") {
            return {
              status: 200,
              body: JSON.stringify({
                jsonrpc: "2.0",
                id: 1,
                result: {
                  content: [
                    {
                      type: "text",
                      text: JSON.stringify({ items, total: items.length, pages: 1, page: 1 }),
                    },
                  ],
                },
              }),
            };
          }
          return {
            status: 200,
            body: JSON.stringify({
              jsonrpc: "2.0",
              id: 1,
              result: { content: [{ type: "text", text: JSON.stringify({ items: [] }) }] },
            }),
          };
        },
      },
    };

    // 1) Visao geral popula cache MCP de user_list_usage (30d, page 1, size 100)
    await loadOverviewData(ctx, {
      token: "mcp_at_shared_cache",
      nowMs,
      storage,
      preferMcp: true,
    });
    const listUsageAfterOverview = mcpCalls.filter((c) => c.toolName === "user_list_usage").length;
    assert.ok(listUsageAfterOverview >= 1, "Visao geral deve consultar user_list_usage via MCP");

    // 2) loadAgentUsage30dFromMcp reutiliza o cache compartilhado sem nova chamada de rede
    const map = await loadAgentUsage30dFromMcp(ctx, {
      token: "mcp_at_shared_cache",
      nowMs,
      storage,
      preferMcp: true,
    });
    const listUsageAfterAgents = mcpCalls.filter((c) => c.toolName === "user_list_usage").length;
    assert.equal(
      listUsageAfterAgents,
      listUsageAfterOverview,
      "Agentes deve reutilizar o cache MCP de user_list_usage ja aquecido pela Visao geral"
    );
    assert.ok(map.iris, "Deve agregar sessao buzz-agent:iris");
    assert.equal(Number(map.iris.cost30dUsd.toFixed(2)), 24.75);
    assert.equal(map.iris.requests30d, 2);
    assert.ok(map.teo, "Deve agregar sessao buzz-agent:teo");
    assert.equal(Number(map.teo.cost30dUsd.toFixed(2)), 4.1);

    // 3) Em erro 401 no MCP, loadAgentUsage30dFromMcp devolve {} sem propagar 401 e UI exibe mensagem neutra
    const ctx401 = {
      host: {
        request: async () => ({ status: 401, body: JSON.stringify({ error: "Unauthorized" }) }),
      },
    };
    const emptyMap = await loadAgentUsage30dFromMcp(ctx401, {
      token: "mcp_at_expired",
      nowMs,
      storage: createMemoryStorage(),
      preferMcp: true,
    });
    assert.deepEqual(emptyMap, {}, "401 no MCP deve devolver mapa vazio silenciosamente");

    const { createNexusMindAgentsTabComponent } = await importTsComponent("src/components/NexusMindAgentsTab.tsx");
    const { React, render } = createMiniReact();
    const AgentsTab = createNexusMindAgentsTabComponent(
      {
        react: React,
        agents: {
          snapshot: () => ({
            agents: [{ key: "solo", name: "Solo Worker", config: { model: "claude-sonnet-4-6" } }],
          }),
        },
      },
      { nexusmind_anthropic: { id: "nexusmind_anthropic", displayName: "Anthropic", defaultModel: "claude-sonnet-4-6" } }
    );
    const emptyTree = render(AgentsTab, {
      models: [{ id: "claude-sonnet-4-6" }],
      disabledModels: [],
      modelTests: {},
      onNotify: () => {},
      agentUsageBySlug: emptyMap,
    });
    const emptyText = collectText(emptyTree).join(" ");
    assert.ok(emptyText.includes("Sem uso nos últimos 30 dias"), "Sem dados deve exibir 'Sem uso nos últimos 30 dias'");
    assert.ok(!emptyText.includes("401"), "Sem dados nunca pode exibir erro 401");
    assert.ok(!emptyText.includes("undefined"), "Sem dados nunca pode exibir 'undefined'");
  });
});
