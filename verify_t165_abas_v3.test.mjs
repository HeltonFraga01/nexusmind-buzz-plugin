import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

import {
  ROUTING_SUBSECTIONS,
  renderRoutingSubnav,
  createRoutingTabComponent,
  createQualityTabComponent,
} from "./plugin.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

function createMockReact() {
  const states = [];
  const memos = [];
  const refs = [];
  const effects = [];
  let stateCursor = 0;
  let memoCursor = 0;
  let refCursor = 0;

  return {
    createElement(type, props, ...children) {
      const flat = [];
      for (const ch of children) {
        if (Array.isArray(ch)) flat.push(...ch);
        else flat.push(ch);
      }
      return {
        type,
        props: {
          ...(props || {}),
          children: flat.length === 0 ? undefined : flat.length === 1 ? flat[0] : flat,
        },
      };
    },
    Fragment: Symbol.for("react.fragment"),
    _reset() {
      states.length = 0;
      memos.length = 0;
      refs.length = 0;
      effects.length = 0;
      stateCursor = 0;
      memoCursor = 0;
      refCursor = 0;
    },
    _beginRender() {
      stateCursor = 0;
      memoCursor = 0;
      refCursor = 0;
      effects.length = 0;
    },
    _flushEffects() {
      const pending = effects.splice(0, effects.length);
      for (const fn of pending) {
        try {
          fn();
        } catch {}
      }
    },
    useState(initial) {
      const idx = stateCursor++;
      if (!(idx in states)) {
        states[idx] = typeof initial === "function" ? initial() : initial;
      }
      const setState = (next) => {
        states[idx] = typeof next === "function" ? next(states[idx]) : next;
      };
      return [states[idx], setState];
    },
    useMemo(fn) {
      const idx = memoCursor++;
      memos[idx] = fn();
      return memos[idx];
    },
    useCallback(fn) {
      return fn;
    },
    useRef(initial) {
      const idx = refCursor++;
      if (!(idx in refs)) refs[idx] = { current: initial };
      return refs[idx];
    },
    useEffect(fn) {
      effects.push(fn);
    },
  };
}

function collectNodes(node, predicate, out = []) {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const item of node) collectNodes(item, predicate, out);
    return out;
  }
  if (predicate(node)) out.push(node);
  const children = node.props?.children;
  if (children !== undefined) collectNodes(children, predicate, out);
  return out;
}

function collectText(node, out = []) {
  if (node === null || node === undefined || typeof node === "boolean") return out;
  if (typeof node === "string" || typeof node === "number") {
    out.push(String(node));
    return out;
  }
  if (Array.isArray(node)) {
    for (const item of node) collectText(item, out);
    return out;
  }
  if (typeof node === "object") {
    if (typeof node.type === "function") {
      return collectText(node.type(node.props || {}), out);
    }
    if (node.props && node.props.children !== undefined) {
      collectText(node.props.children, out);
    }
  }
  return out;
}

async function importTsComponent(relPath) {
  const viteDir = path.dirname(require.resolve("vite/package.json"));
  const esbuildPath = require.resolve("esbuild", { paths: [viteDir, __dirname] });
  const esbuild = require(esbuildPath);
  const abs = path.join(__dirname, relPath);
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "nm-t165-"));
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

test("T165: contagem de hex em src/components cai apenas para semanticos (zero hex neutro)", () => {
  const compDir = path.join(__dirname, "src/components");
  const files = fs.readdirSync(compDir).filter((f) => f.endsWith(".ts") || f.endsWith(".tsx"));
  const allowedSemantic = new Set(["#22c55e", "#f59e0b", "#ef4444", "#3dd68c", "#fbbf24", "#f87171", "#ff9592"]);
  const violations = [];

  for (const file of files) {
    const content = fs.readFileSync(path.join(compDir, file), "utf8");
    const matches = content.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
    for (const hex of matches) {
      if (!allowedSemantic.has(hex.toLowerCase())) {
        violations.push(`${file}: ${hex}`);
      }
    }
  }

  assert.deepEqual(violations, [], `Hex fixo nao semantico encontrado em src/components: ${violations.join(", ")}`);
});

test("T165: RoutingTab usa Tabs segmented do host e exibe titulo + frase explicativa por subsecao", () => {
  const React = createMockReact();

  // Cada subsecao tem titulo e frase explicativa
  assert.equal(ROUTING_SUBSECTIONS.length, 3);
  for (const sub of ROUTING_SUBSECTIONS) {
    assert.ok(sub.title && sub.title.length >= 6, `Subsecao ${sub.id} deve ter titulo`);
    assert.ok(sub.description && sub.description.length >= 25, `Subsecao ${sub.id} deve ter frase explicativa`);
  }

  // Delega para hostUI.Tabs com variant="segmented"
  function MockHostTabs(props) {
    return React.createElement("div", { "data-mock-host-tabs": props.variant, "data-value": props.value });
  }
  const subnav = renderRoutingSubnav(React, {
    active: "router",
    onChange: () => {},
    quarantinesCount: 1,
    hostUI: { Tabs: MockHostTabs },
  });
  const hostTabs = collectNodes(subnav, (n) => n.type === MockHostTabs);
  assert.equal(hostTabs.length, 1);
  assert.equal(hostTabs[0].props.variant, "segmented");
  assert.equal(hostTabs[0].props.items[2].label, "Autopiloto & VIP (1)");

  // Renderiza RoutingTab e verifica titulo + frase mudando ao alternar subsecoes
  React._reset();
  const RoutingTab = createRoutingTabComponent({ react: React });
  const render = () => {
    React._beginRender();
    return RoutingTab({
      hostUI: null,
      quarantinesCount: 0,
      rankingElement: React.createElement("div", null, "BODY_RANKING"),
      routerElement: React.createElement("div", null, "BODY_ROUTER"),
      autopilotElement: React.createElement("div", null, "BODY_AUTOPILOT"),
    });
  };

  let tree = render();
  let titleNode = collectNodes(tree, (n) => n.props?.["data-testid"] === "routing-subsection-title")[0];
  let descNode = collectNodes(tree, (n) => n.props?.["data-testid"] === "routing-subsection-description")[0];
  assert.equal(collectText(titleNode).join(""), ROUTING_SUBSECTIONS[0].title);
  assert.equal(collectText(descNode).join(""), ROUTING_SUBSECTIONS[0].description);

  const tabBtns = collectNodes(tree, (n) => n.type === "button" && n.props?.role === "tab");
  assert.equal(tabBtns.length, 3);

  tabBtns[1].props.onClick();
  tree = render();
  titleNode = collectNodes(tree, (n) => n.props?.["data-testid"] === "routing-subsection-title")[0];
  descNode = collectNodes(tree, (n) => n.props?.["data-testid"] === "routing-subsection-description")[0];
  assert.equal(collectText(titleNode).join(""), ROUTING_SUBSECTIONS[1].title);
  assert.equal(collectText(descNode).join(""), ROUTING_SUBSECTIONS[1].description);

  tabBtns[2].props.onClick();
  tree = render();
  titleNode = collectNodes(tree, (n) => n.props?.["data-testid"] === "routing-subsection-title")[0];
  descNode = collectNodes(tree, (n) => n.props?.["data-testid"] === "routing-subsection-description")[0];
  assert.equal(collectText(titleNode).join(""), ROUTING_SUBSECTIONS[2].title);
  assert.equal(collectText(descNode).join(""), ROUTING_SUBSECTIONS[2].description);
});

test("T165: NexusMindAgentsTab agrupa Atividade/VIP/Failover/Usar #1 no menu '...' e exibe Salvar apenas com mudanca pendente", async () => {
  const memStorage = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
    setItem: (k, v) => memStorage.set(k, String(v)),
    removeItem: (k) => memStorage.delete(k),
    clear: () => memStorage.clear(),
  };

  try {
    const { createNexusMindAgentsTabComponent } = await importTsComponent("src/components/NexusMindAgentsTab.tsx");
    const React = createMockReact();
    const savedCalls = [];
    const vipToggled = [];
    const failoverCalls = [];
    const notifications = [];

    const agentList = [
      {
        key: "agent-dev",
        name: "Dev Worker",
        running: true,
        config: { provider: "nexusmind_openai", model: "gpt-5.4", harness: "goose" },
      },
    ];

    const ctx = {
      react: React,
      agents: {
        snapshot: () => ({ agents: agentList, running: agentList }),
        subscribe: () => () => {},
        save: async (key, payload) => {
          savedCalls.push({ key, payload });
        },
      },
      host: {
        request: async () => ({ status: 200, body: JSON.stringify({ code: 0, data: { items: [] } }) }),
      },
    };

    const groups = {
      nexusmind_openai: {
        id: "nexusmind_openai",
        platformKey: "openai",
        groupName: "OpenAI",
        displayName: "OpenAI",
        defaultKey: "openai",
        defaultModel: "gpt-6.1-terra",
        defaultCtx: 128000,
        defaultOut: 8192,
      },
    };

    const models = [
      { id: "gpt-6.1-terra", primaryGroup: "nexusmind_openai", groups: ["nexusmind_openai"] },
      { id: "gpt-5.4", primaryGroup: "nexusmind_openai", groups: ["nexusmind_openai"] },
    ];

    const vipPolicy = {
      vipAgents: ["Iris"],
      vipModels: [],
      vipFallbackChain: [],
      autoProtectAnthropic: true,
    };

    const AgentsTab = createNexusMindAgentsTabComponent(ctx, groups);
    const render = () => {
      React._beginRender();
      return AgentsTab({
        models,
        disabledModels: [],
        modelTests: { "gpt-6.1-terra": { online: true, latencyMs: 320, testedAt: new Date().toISOString() } },
        onNotify: (m) => notifications.push(m),
        vipPolicy,
        onToggleVipAgent: (name) => vipToggled.push(name),
        onFailoverAgent: async (key) => {
          failoverCalls.push(key);
        },
      });
    };

    // Primeiro render + flush de effects (para popular bestModelInfo = gpt-6.1-terra)
    React._reset();
    let tree = render();
    React._flushEffects();
    await new Promise((r) => setTimeout(r, 25));
    tree = render();

    // 1) Botao Salvar NAO existe sem mudanca pendente
    assert.equal(
      collectNodes(tree, (n) => n.props?.["data-agent-save"] === "agent-dev").length,
      0,
      "Botao Salvar nao deve aparecer antes de mudar o modelo"
    );

    // 2) Botoes soltos Atividade/VIP/Failover/Usar #1 NAO existem fora do menu fechado
    assert.equal(
      collectNodes(tree, (n) => n.props?.["data-agent-menu-panel"] === "agent-dev").length,
      0,
      "Menu '...' deve comecar fechado"
    );

    // 3) Abre o menu '...' e verifica as 4 acoes
    const menuTrigger = collectNodes(tree, (n) => n.props?.["data-agent-menu-trigger"] === "agent-dev")[0];
    assert.ok(menuTrigger, "Deve existir botao trigger '...' na linha");
    assert.equal(collectText(menuTrigger).join(""), "…");

    menuTrigger.props.onClick();
    tree = render();
    const menuPanel = collectNodes(tree, (n) => n.props?.["data-agent-menu-panel"] === "agent-dev")[0];
    assert.ok(menuPanel, "Menu '...' deve abrir ao clicar no trigger");

    const actBtn = collectNodes(menuPanel, (n) => n.props?.["data-agent-action"] === "activity")[0];
    const vipBtn = collectNodes(menuPanel, (n) => n.props?.["data-agent-action"] === "vip")[0];
    const failBtn = collectNodes(menuPanel, (n) => n.props?.["data-agent-action"] === "failover")[0];
    const top1Btn = collectNodes(menuPanel, (n) => n.props?.["data-agent-action"] === "use-top1")[0];
    assert.ok(actBtn && vipBtn && failBtn && top1Btn, "Menu '...' deve conter Atividade, VIP, Failover e Usar #1");

    // Executa VIP
    vipBtn.props.onClick();
    assert.deepEqual(vipToggled, ["Dev Worker"]);

    // Reabre e executa Failover
    tree = render();
    collectNodes(tree, (n) => n.props?.["data-agent-menu-trigger"] === "agent-dev")[0].props.onClick();
    tree = render();
    await collectNodes(tree, (n) => n.props?.["data-agent-action"] === "failover")[0].props.onClick();
    assert.deepEqual(failoverCalls, ["agent-dev"]);

    // Reabre e executa Usar #1
    tree = render();
    collectNodes(tree, (n) => n.props?.["data-agent-menu-trigger"] === "agent-dev")[0].props.onClick();
    tree = render();
    await collectNodes(tree, (n) => n.props?.["data-agent-action"] === "use-top1")[0].props.onClick();
    assert.equal(savedCalls.length, 1);
    assert.equal(savedCalls[0].key, "agent-dev");
    assert.equal(savedCalls[0].payload.config.model, "gpt-6.1-terra");

    // Reabre e executa Atividade (define activityTarget no Drawer)
    tree = render();
    collectNodes(tree, (n) => n.props?.["data-agent-menu-trigger"] === "agent-dev")[0].props.onClick();
    tree = render();
    collectNodes(tree, (n) => n.props?.["data-agent-action"] === "activity")[0].props.onClick();
    tree = render();
    const drawerNode = collectNodes(tree, (n) => typeof n.type === "function" && n.props?.target?.agentKey === "agent-dev")[0];
    assert.ok(drawerNode, "Acao Atividade deve abrir o drawer para agent-dev");

    // 4) Alterar select de modelo faz aparecer botao Salvar e clicar salva
    const modelSelect = collectNodes(tree, (n) => n.props?.["data-agent-model-select"] === "agent-dev")[0];
    assert.ok(modelSelect, "Deve existir select de modelo na linha");
    modelSelect.props.onChange({ target: { value: "tier/code" } });
    tree = render();

    const saveBtn = collectNodes(tree, (n) => n.props?.["data-agent-save"] === "agent-dev")[0];
    assert.ok(saveBtn, "Botao Salvar deve aparecer quando ha mudanca pendente");
    await saveBtn.props.onClick();
    assert.equal(savedCalls.length, 2);
    assert.equal(savedCalls[1].payload.config.model, "tier/code");
    assert.equal(savedCalls[1].payload.config.provider, "nexusmind_router");
  } finally {
    if (prevStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevStorage;
  }
});

test("T165: higiene tipografica — sem caixa alta em KPIs/cabecalhos, sem mono em colunas comuns e valores pt-BR", () => {
  const targetFiles = [
    "src/views/RoutingTab.tsx",
    "src/views/QualityTab.tsx",
    "src/components/NexusMindAgentsTab.tsx",
    "src/components/ModelRankingTab.tsx",
    "src/components/LocalRouterTab.tsx",
    "src/components/AutopilotFailoverTab.tsx",
  ];

  const forbiddenAllCaps = [
    "\"DISPONIBILIDADE\"",
    "\"TTFT P50 / P95\"",
    "\"DURAÇÃO P50 / P95\"",
    "\"SAÚDE GERAL\"",
    "\"TAXA DE SUCESSO\"",
    "\"RECUPERAÇÕES EM VOO\"",
    "\"LATÊNCIA MEDIANA (P50)\"",
    "\"CIRCUITOS ABERTOS\"",
    "\"AUTOPILOTO FAILOVER\"",
    "\"ESCUDO VIP (IRIS & CONSELHO)\"",
    "\"CIRCUIT BREAKER (QUARENTENA)\"",
    "\"BENCHMARK TOOL-CALLING\"",
    "\"FIXADO\"",
    "\"AUTO #1\"",
    "\"FREE\"",
  ];

  for (const rel of targetFiles) {
    const src = fs.readFileSync(path.join(__dirname, rel), "utf8");
    assert.doesNotMatch(src, /textTransform\s*:\s*["']uppercase["']/, `${rel} nao deve usar textTransform: uppercase`);
    assert.doesNotMatch(src, /fontFamily\s*:\s*["'][^"']*monospace/i, `${rel} nao deve usar fontFamily monospace inline`);
    for (const token of forbiddenAllCaps) {
      assert.ok(!src.includes(token), `${rel} ainda contem rotulo em CAIXA ALTA: ${token}`);
    }
  }

  // ModelRankingTab formata custos em pt-BR (US$)
  const rankingSrc = fs.readFileSync(path.join(__dirname, "src/components/ModelRankingTab.tsx"), "utf8");
  assert.ok(rankingSrc.includes("US$ "), "ModelRankingTab deve formatar moeda em pt-BR (US$)");
  assert.ok(rankingSrc.includes("Grátis"), "ModelRankingTab deve usar 'Grátis' em vez de FREE");

  // QualityTab renderiza KPIs em caixa de frase
  const React = createMockReact();
  const QualityTab = createQualityTabComponent({ react: React });
  React._reset();
  React._beginRender();
  const qTree = QualityTab({ initialBundle: null });
  const qText = collectText(qTree).join(" ");
  assert.ok(qText.includes("Disponibilidade"), "QualityTab deve exibir 'Disponibilidade' em caixa de frase");
  assert.ok(qText.includes("Saúde geral"), "QualityTab deve exibir 'Saúde geral' em caixa de frase");
});
