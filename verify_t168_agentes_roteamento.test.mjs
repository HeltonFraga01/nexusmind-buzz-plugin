import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

import {
  createRoutingTabComponent,
  createQualityTabComponent,
  NEXUSMIND_THEME_CSS,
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

  function reset() {
    states.length = 0;
    effects.length = 0;
    hookIdx = 0;
  }

  return { React, render, flushEffects, reset };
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
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "nm-t168-"));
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

function withMockStorage(fn) {
  const mem = new Map();
  const prev = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
    clear: () => mem.clear(),
  };
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      if (prev === undefined) delete globalThis.localStorage;
      else globalThis.localStorage = prev;
    });
}

test("T168: avatar em NexusMindAgentsTab sem border-radius, fundo ou borda; sem imagem usa iniciais puras; ordenação por gasto e grupo recolhido", async () => {
  await withMockStorage(async () => {
    const { createNexusMindAgentsTabComponent } = await importTsComponent("src/components/NexusMindAgentsTab.tsx");
    const { React, render, flushEffects } = createMiniReact();

    const nowIso = new Date(Date.now() - 5 * 60_000).toISOString();
    const usageItems = [
      {
        session_id: "buzz-agent:teo",
        created_at: nowIso,
        total_cost: 12.5,
      },
      {
        session_id: "buzz-agent:iris",
        created_at: nowIso,
        total_cost: 42.75,
      },
    ];

    const ctx = {
      react: React,
      agents: {
        snapshot: () => ({
          agents: [
            {
              key: "teo",
              name: "OrgFy Teo",
              config: { model: "gpt-5.4", provider: "nexusmind_openai" },
            },
            {
              key: "iris",
              name: "OrgFy Iris",
              picture:
                "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='30' height='30'></svg>",
              config: { model: "claude-sonnet-4-6", provider: "nexusmind_anthropic" },
            },
            {
              key: "idle-agent",
              name: "Agente Inativo",
              config: { model: "gpt-5.4", provider: "nexusmind_openai" },
            },
          ],
        }),
      },
      host: {
        request: async (opts) => {
          const url = String(opts?.url || "");
          if (url.includes("/usage")) {
            return { status: 200, body: JSON.stringify({ code: 0, data: { items: usageItems } }) };
          }
          return { status: 200, body: JSON.stringify({ code: 0, data: { items: [] } }) };
        },
      },
    };

    const groups = {
      nexusmind_anthropic: {
        id: "nexusmind_anthropic",
        displayName: "Anthropic",
        defaultModel: "claude-sonnet-4-6",
      },
      nexusmind_openai: { id: "nexusmind_openai", displayName: "OpenAI", defaultModel: "gpt-5.4" },
    };

    const AgentsTab = createNexusMindAgentsTabComponent(ctx, groups);
    let tree = render(AgentsTab, {
      models: [{ id: "claude-sonnet-4-6" }, { id: "gpt-5.4" }],
      disabledModels: [],
      modelTests: {},
      onNotify: () => {},
      token: "tok-test",
    });
    flushEffects();
    await new Promise((r) => setTimeout(r, 30));
    tree = render(AgentsTab, {
      models: [{ id: "claude-sonnet-4-6" }, { id: "gpt-5.4" }],
      disabledModels: [],
      modelTests: {},
      onNotify: () => {},
      token: "tok-test",
    });

    const imgAvatars = findNodes(tree, (n) => n.props?.["data-agent-avatar"] === "image");
    assert.equal(imgAvatars.length, 1, "Agente com avatarUrl deve renderizar <img> direta");
    const imgStyle = imgAvatars[0].props.style || {};
    assert.equal(imgStyle.objectFit, "contain");
    assert.ok(
      imgStyle.borderRadius === undefined || imgStyle.borderRadius === 0 || imgStyle.borderRadius === "0",
      "Avatar não pode ter border-radius"
    );
    assert.ok(!imgStyle.background && !imgStyle.backgroundColor, "Avatar não pode ter fundo");
    assert.ok(!imgStyle.border && !imgStyle.boxShadow, "Avatar não pode ter borda ou anel");

    const initAvatars = findNodes(tree, (n) => n.props?.["data-agent-avatar"] === "initials");
    assert.equal(initAvatars.length, 1, "Agente sem imagem deve renderizar iniciais em texto puro");
    const initStyle = initAvatars[0].props.style || {};
    assert.ok(!initStyle.background && !initStyle.backgroundColor, "Iniciais não devem ter caixa/fundo");
    assert.ok(!initStyle.border && !initStyle.borderRadius, "Iniciais não devem ter borda ou border-radius");
    assert.equal(collectText(initAvatars[0]).join(""), "OT");

    const fullText = collectText(tree).join(" ");
    assert.ok(!fullText.includes("undefined"), "Aba Agentes não pode exibir 'undefined'");
    assert.ok(fullText.includes("US$ 42,75"), "Gasto 30d deve aparecer em formato pt-BR (US$)");
    assert.ok(fullText.includes("Sem uso nos últimos 30 dias"), "Grupo de inativos deve existir");
    assert.ok(
      fullText.indexOf("OrgFy Iris") < fullText.indexOf("OrgFy Teo"),
      "Agentes com uso devem ser ordenados por gasto decrescente"
    );
    assert.ok(
      !fullText.includes("Agente Inativo"),
      "Grupo 'Sem uso nos últimos 30 dias' deve começar recolhido por padrão"
    );
  });
});

test("T168: Ranking e Roteamento com dados parciais nunca exibem 'undefined' e subnav usa flex-wrap: nowrap", async () => {
  await withMockStorage(async () => {
    const { createModelRankingTabComponent, formatControlPlaneSummaryBreakdown } = await importTsComponent(
      "src/components/ModelRankingTab.tsx"
    );
    const { React, render } = createMiniReact();

    assert.equal(
      formatControlPlaneSummaryBreakdown({ autoEligibleCount: 4 }),
      "4 auto",
      "Contagens ausentes devem ser omitidas sem gerar undefined"
    );
    assert.ok(
      !formatControlPlaneSummaryBreakdown({
        autoEligibleCount: undefined,
        vipCount: undefined,
        blockedCount: undefined,
      }).includes("undefined")
    );

    const ctx = { react: React, agents: { snapshot: () => ({ agents: [] }) } };
    const groups = {
      nexusmind_openai: { id: "nexusmind_openai", displayName: "OpenAI", defaultModel: "gpt-5.4" },
    };
    const ModelRankingTab = createModelRankingTabComponent(ctx, groups);
    const rankingTree = render(ModelRankingTab, {
      models: [{ id: "gpt-5.4" }],
      disabledModels: [],
      modelTests: { "gpt-5.4": { status: "ok", latency: 420 } },
      onTestSingleModel: async () => {},
      onNotify: () => {},
      initialControlPlane: {
        summary: {
          approvedCount: 3,
          totalEvaluated: 5,
          autoEligibleCount: 3,
        },
        models: [{ model: "gpt-5.4", evalApproved: true, evalScore: 91, online: true, latencyMs: 420 }],
        providerHealth: [{ provider: "nexusmind_openai", healthPct: 95 }],
      },
    });

    const rankingText = collectText(rankingTree).join(" ");
    assert.ok(!rankingText.includes("undefined"), "Ranking não pode conter 'undefined' com dados parciais");
    assert.ok(!rankingText.includes("undefined VIP"), "Regressão 'undefined VIP' proibida");

    const RoutingTab = createRoutingTabComponent(ctx);
    const routingTree = render(RoutingTab, {
      rankingElement: rankingTree,
      routerElement: React.createElement("div", null, "Roteador"),
      autopilotElement: React.createElement("div", null, "Autopiloto"),
    });

    const subnav = findNodes(routingTree, (n) => n.props?.className === "nm-routing-subnav");
    assert.equal(subnav.length, 1);
    assert.equal(subnav[0].props.style?.flexWrap, "nowrap", "Subnavegação deve manter flex-wrap: nowrap");
    assert.match(NEXUSMIND_THEME_CSS, /\.nm-routing-subnav\s*\{[^}]*flex-wrap:\s*nowrap/s);
    assert.match(NEXUSMIND_THEME_CSS, /\.nm-segmented\s*\{[^}]*flex-wrap:\s*nowrap/s);

    const routingText = collectText(routingTree).join(" ");
    assert.ok(!routingText.includes("undefined"), "Aba Roteamento não pode conter 'undefined'");
  });
});

test("T168: QualityTab exibe resumo, barra de score, Medir agora e estado vazio exato sem 'undefined'", async () => {
  const { React, render, reset } = createMiniReact();
  const ctx = { react: React };
  const QualityTab = createQualityTabComponent(ctx);

  const emptyTree = render(QualityTab, {
    initialBundle: {
      dimensions: { status: "empty", data: null, fetched_at: null },
      snapshot: { status: "empty", data: null, fetched_at: null },
      models: { status: "empty", data: { items: [] }, fetched_at: null },
      matrix: { status: "empty", data: null, fetched_at: null },
      errors: { status: "empty", data: { items: [] }, fetched_at: null },
    },
  });
  const emptyText = collectText(emptyTree).join(" ");
  assert.ok(
    emptyText.includes("Nenhuma medição ainda. Medir agora leva ~1 min."),
    "Estado vazio de Qualidade deve exibir copy exata da especificação"
  );
  assert.ok(emptyText.includes("Medir agora"), "Botão Medir agora deve estar presente");
  assert.ok(!emptyText.includes("undefined"), "Qualidade vazia não pode exibir 'undefined'");

  reset();
  const filledTree = render(QualityTab, {
    initialBundle: {
      dimensions: { status: "live", data: { platforms: [] }, fetched_at: new Date().toISOString() },
      snapshot: { status: "live", data: { metrics: {}, health: {} }, fetched_at: new Date().toISOString() },
      models: {
        status: "live",
        data: {
          items: [
            {
              model: "claude-sonnet-4-6",
              platform: "anthropic",
              metrics: { success_rate: 0.992, error_rate: 0.008, ttft: { p50_ms: 480, p95_ms: 900 } },
              health: { overall: "healthy", score: 94 },
            },
          ],
        },
        fetched_at: new Date().toISOString(),
      },
      matrix: { status: "empty", data: null, fetched_at: null },
      errors: { status: "empty", data: { items: [] }, fetched_at: null },
    },
    qualityBench: {
      "claude-sonnet-4-6": {
        model: "claude-sonnet-4-6",
        online: true,
        toolCallOk: true,
        streamOk: true,
        qualityScore: 95,
        latencyMs: 480,
        testedAt: new Date().toISOString(),
      },
    },
  });
  const bars = findNodes(filledTree, (n) => n.props?.["data-quality-score-bar"] === "true");
  assert.equal(bars.length, 1, "Cada modelo em Qualidade deve ter barra horizontal de score");
  const filledText = collectText(filledTree).join(" ");
  assert.ok(filledText.includes("1 modelo medido"), "Resumo superior deve contar modelos medidos");
  assert.ok(filledText.includes("1 aprovados e 0 reprovados"), "Resumo superior deve mostrar aprovados e reprovados");
  assert.ok(!filledText.includes("undefined"), "Qualidade preenchida não pode exibir 'undefined'");
});

test("T168: higiene estática — zero separadores ponto médio nos arquivos da entrega", () => {
  const files = [
    "src/components/NexusMindAgentsTab.tsx",
    "src/components/AgentActivityDrawer.ts",
    "src/views/RoutingTab.tsx",
    "src/components/ModelRankingTab.tsx",
    "src/components/LocalRouterTab.tsx",
    "src/components/AutopilotFailoverTab.tsx",
    "src/views/QualityTab.tsx",
  ];
  for (const rel of files) {
    const src = fs.readFileSync(path.join(__dirname, rel), "utf8");
    assert.ok(!src.includes("·"), `${rel} não deve conter separador ponto médio (·)`);
  }
});
