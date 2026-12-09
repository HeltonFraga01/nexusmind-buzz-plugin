import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

import { NEXUSMIND_THEME_CSS } from "./plugin.js";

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

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function styleObjToCss(style) {
  if (!style || typeof style !== "object") return "";
  return Object.entries(style)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => {
      const prop = k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
      const val = typeof v === "number" && !["opacity", "fontWeight", "zIndex", "flexShrink", "flexGrow", "lineHeight"].includes(k)
        ? `${v}px`
        : String(v);
      return `${prop}:${val}`;
    })
    .join(";");
}

function vnodeToHtml(node) {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return escapeHtml(node);
  if (Array.isArray(node)) return node.map(vnodeToHtml).join("");
  const tag = String(node.type || "div");
  const props = node.props || {};
  const attrs = [];
  for (const [k, v] of Object.entries(props)) {
    if (k === "children" || k === "key" || typeof v === "function" || v === undefined || v === null || v === false) continue;
    if (k === "className") {
      attrs.push(`class="${escapeHtml(v)}"`);
    } else if (k === "style") {
      const css = styleObjToCss(v);
      if (css) attrs.push(`style="${escapeHtml(css)}"`);
    } else if (v === true) {
      attrs.push(k);
    } else {
      const attrName =
        k === "viewBox"
          ? "viewBox"
          : k === "fillRule"
          ? "fill-rule"
          : k === "clipRule"
          ? "clip-rule"
          : k === "strokeWidth"
          ? "stroke-width"
          : k === "strokeLinecap"
          ? "stroke-linecap"
          : k === "strokeLinejoin"
          ? "stroke-linejoin"
          : k === "strokeMiterlimit"
          ? "stroke-miterlimit"
          : k;
      attrs.push(`${attrName}="${escapeHtml(v)}"`);
    }
  }
  const open = attrs.length > 0 ? `<${tag} ${attrs.join(" ")}>` : `<${tag}>`;
  if (["img", "input", "br", "hr"].includes(tag)) return open;
  if (tag === "style") {
    const raw = (node.children || []).map((c) => (typeof c === "string" ? c : "")).join("");
    return `${open}${raw}</style>`;
  }
  const inner = (node.children || []).map(vnodeToHtml).join("");
  return `${open}${inner}</${tag}>`;
}

async function importTsComponent(relPath) {
  const viteDir = path.dirname(require.resolve("vite/package.json"));
  const esbuildPath = require.resolve("esbuild", { paths: [viteDir, __dirname] });
  const esbuild = require(esbuildPath);
  const abs = path.join(__dirname, relPath);
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "nm-t174-"));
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

function buildFixtureAgents() {
  const nowMs = Date.UTC(2026, 11, 9, 13, 30, 0);
  const agents = [
    {
      key: "iris",
      name: "OrgFy Iris",
      running: true,
      config: { model: "claude-sonnet-4-6-20260929", provider: "nexusmind_anthropic" },
    },
    {
      key: "bento-arquiteto",
      name: "Bento Arquiteto de Sistemas",
      running: true,
      config: { model: "claude-opus-4-6", provider: "nexusmind_anthropic" },
    },
    {
      key: "teo",
      name: "OrgFy Teo",
      running: true,
      config: { model: "gpt-5.4", provider: "nexusmind_openai" },
    },
    {
      key: "sol",
      name: "Sol Pesquisa & Dados",
      running: false,
      config: { model: "gemini-2.5-pro-preview-06-05", provider: "nexusmind_antigravity" },
    },
    {
      key: "vera",
      name: "Vera QA",
      running: true,
      config: { model: "tier/reasoning", provider: "nexusmind_router" },
    },
    {
      key: "scout",
      name: "Scout Radar",
      running: false,
      config: { model: "deepseek-r1:free", provider: "nexusmind_deepseek" },
    },
  ];
  const usage = {
    iris: { cost30dUsd: 48.9, requests30d: 142, lastUsedAt: new Date(nowMs - 8 * 60_000).toISOString() },
    "bento-arquiteto": { cost30dUsd: 31.2, requests30d: 64, lastUsedAt: new Date(nowMs - 2 * 3600_000).toISOString() },
    teo: { cost30dUsd: 19.45, requests30d: 89, lastUsedAt: new Date(nowMs - 30 * 60_000).toISOString() },
    sol: { cost30dUsd: 7.8, requests30d: 21, lastUsedAt: new Date(nowMs - 26 * 3600_000).toISOString() },
  };
  return { nowMs, agents, usage };
}

test("T174: linha de duas camadas, seletor com rotulos curtos e logo do provedor, sem tabela larga", async () => {
  const src = fs.readFileSync(path.join(__dirname, "src/components/NexusMindAgentsTab.tsx"), "utf8");
  assert.ok(!src.includes("·"), "NexusMindAgentsTab.tsx não pode conter separador ponto médio");
  assert.ok(!/text-transform\s*:\s*uppercase/i.test(src), "Sem rótulos em CAIXA ALTA via CSS");
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(src), "Sem cores hex hardcoded em NexusMindAgentsTab.tsx");
  assert.ok(src.includes("TODO(T171)"), "Deve conter TODO para migração futura ao src/ui/FilterBar.tsx");

  const { createNexusMindAgentsTabComponent } = await importTsComponent("src/components/NexusMindAgentsTab.tsx");
  const { React, render } = createMiniReact();
  const { nowMs, agents, usage } = buildFixtureAgents();

  const ctx = {
    react: React,
    agents: {
      snapshot: () => ({
        agents,
        running: agents.filter((a) => a.running).map((a) => ({ key: a.key })),
      }),
    },
  };
  const groups = {
    nexusmind_anthropic: { id: "nexusmind_anthropic", displayName: "Anthropic", defaultModel: "claude-sonnet-4-6-20260929" },
    nexusmind_openai: { id: "nexusmind_openai", displayName: "OpenAI", defaultModel: "gpt-5.4" },
    nexusmind_antigravity: { id: "nexusmind_antigravity", displayName: "Gemini", defaultModel: "gemini-2.5-pro-preview-06-05" },
  };

  const AgentsTab = createNexusMindAgentsTabComponent(ctx, groups);
  const props = {
    models: [
      { id: "claude-sonnet-4-6-20260929", primaryGroup: "nexusmind_anthropic" },
      { id: "claude-opus-4-6", primaryGroup: "nexusmind_anthropic" },
      { id: "gpt-5.4", primaryGroup: "nexusmind_openai" },
      { id: "gemini-2.5-pro-preview-06-05", primaryGroup: "nexusmind_antigravity" },
    ],
    disabledModels: [],
    modelTests: {},
    onNotify: () => {},
    vipPolicy: { vipAgents: ["OrgFy Iris"], vipModels: [], vipFallbackChain: [], autoProtectAnthropic: true },
    onToggleVipAgent: () => {},
    onFailoverAgent: async () => {},
    agentUsageBySlug: usage,
    nowMs,
  };

  let tree = render(AgentsTab, props);

  // Sem tabela horizontal
  assert.equal(findNodes(tree, (n) => n.type === "table").length, 0, "Aba Agentes v5 não deve usar <table> larga");

  // Linha de duas camadas em cada agente
  const irisRow = findNodes(tree, (n) => n.props?.["data-agent-row"] === "iris")[0];
  assert.ok(irisRow, "Linha da Iris deve estar renderizada");
  assert.equal(findNodes(irisRow, (n) => n.props?.className === "nm-agent-top").length, 1);
  assert.equal(findNodes(irisRow, (n) => n.props?.className === "nm-agent-bottom").length, 1);

  // Nome do modelo com title completo para reticências
  const modelSpan = findNodes(irisRow, (n) => n.props?.["data-agent-model-name"] === "iris")[0];
  assert.ok(modelSpan, "Span do nome do modelo deve existir");
  assert.equal(modelSpan.props.title, "claude-sonnet-4-6-20260929");

  // Seletor "Trocar modelo" com rótulos curtos (zero parênteses cortados) e logo do provedor escolhido
  const pickerWrap = findNodes(irisRow, (n) => n.props?.["data-agent-picker-wrap"] === "iris")[0];
  assert.ok(pickerWrap, "Wrapper do seletor de modelo deve existir");
  assert.equal(pickerWrap.props["data-agent-picker-brand"], "claude");

  const selectNode = findNodes(irisRow, (n) => n.props?.["data-agent-model-select"] === "iris")[0];
  const optionNodes = findNodes(selectNode, (n) => n.type === "option");
  assert.ok(optionNodes.length >= 6, "Seletor deve conter tiers e modelos");
  for (const opt of optionNodes) {
    const label = collectText(opt).join("").trim();
    assert.ok(!label.includes("(") && !label.includes(")"), `Rótulo do seletor não pode ter descrição entre parênteses: "${label}"`);
  }

  // Ao trocar rascunho para gpt-5.4, logo do seletor muda para openai e botão Salvar aparece
  selectNode.props.onChange({ target: { value: "gpt-5.4" } });
  tree = render(AgentsTab, props);
  const irisRowAfter = findNodes(tree, (n) => n.props?.["data-agent-row"] === "iris")[0];
  const pickerAfter = findNodes(irisRowAfter, (n) => n.props?.["data-agent-picker-wrap"] === "iris")[0];
  assert.equal(pickerAfter.props["data-agent-picker-brand"], "openai", "Logo do seletor deve atualizar para o provedor escolhido");
  assert.equal(findNodes(irisRowAfter, (n) => n.props?.["data-agent-save"] === "iris").length, 1);
});

test("T174: filtros leves (busca, estado, uso em 30 d, chips de provedor com logo e contagem, ordenacao)", async () => {
  const { createNexusMindAgentsTabComponent } = await importTsComponent("src/components/NexusMindAgentsTab.tsx");
  const { React, render } = createMiniReact();
  const { nowMs, agents, usage } = buildFixtureAgents();

  const ctx = {
    react: React,
    agents: {
      snapshot: () => ({
        agents,
        running: agents.filter((a) => a.running).map((a) => ({ key: a.key })),
      }),
    },
  };
  const groups = {
    nexusmind_anthropic: { id: "nexusmind_anthropic", displayName: "Anthropic", defaultModel: "claude-sonnet-4-6-20260929" },
    nexusmind_openai: { id: "nexusmind_openai", displayName: "OpenAI", defaultModel: "gpt-5.4" },
  };
  const AgentsTab = createNexusMindAgentsTabComponent(ctx, groups);
  const props = {
    models: [{ id: "claude-sonnet-4-6-20260929" }, { id: "gpt-5.4" }],
    disabledModels: [],
    modelTests: {},
    onNotify: () => {},
    agentUsageBySlug: usage,
    nowMs,
  };

  let tree = render(AgentsTab, props);

  // Chips de provedor com logo e contagem
  const claudeChip = findNodes(tree, (n) => n.props?.["data-agent-provider-chip"] === "claude")[0];
  assert.ok(claudeChip, "Chip do provedor Claude deve existir");
  assert.equal(findNodes(claudeChip, (n) => n.props?.["data-brand"] === "claude").length, 1, "Chip do provedor deve conter BrandIcon");
  assert.ok(collectText(claudeChip).join(" ").includes("2"), "Chip Claude deve exibir contagem 2");

  // Filtrar por provedor Claude
  claudeChip.props.onClick();
  tree = render(AgentsTab, props);
  const claudeRows = findNodes(tree, (n) => Boolean(n.props?.["data-agent-row"])).map((r) => r.props["data-agent-row"]);
  assert.deepEqual(claudeRows, ["iris", "bento-arquiteto"]);

  // Limpar filtros
  const clearBtn = findNodes(tree, (n) => n.props?.["data-agent-clear-filters"] === "true")[0];
  assert.ok(clearBtn, "Botão Limpar filtros deve aparecer com filtro ativo");
  clearBtn.props.onClick();
  tree = render(AgentsTab, props);

  // Filtrar por estado = inativo
  const inactiveBtn = findNodes(tree, (n) => n.props?.["data-agent-filter-status"] === "inactive")[0];
  inactiveBtn.props.onClick();
  tree = render(AgentsTab, props);
  const inactiveRows = findNodes(tree, (n) => Boolean(n.props?.["data-agent-row"])).map((r) => r.props["data-agent-row"]);
  assert.deepEqual(inactiveRows, ["sol", "scout"]);

  // Combinar com "Com uso em 30 d"
  const usedBtn = findNodes(tree, (n) => n.props?.["data-agent-filter-used30d"] === "true")[0];
  usedBtn.props.onClick();
  tree = render(AgentsTab, props);
  const inactiveUsedRows = findNodes(tree, (n) => Boolean(n.props?.["data-agent-row"])).map((r) => r.props["data-agent-row"]);
  assert.deepEqual(inactiveUsedRows, ["sol"]);

  // Limpar e ordenar por nome
  findNodes(tree, (n) => n.props?.["data-agent-clear-filters"] === "true")[0].props.onClick();
  tree = render(AgentsTab, props);
  const sortSelect = findNodes(tree, (n) => n.props?.["data-agent-sort"] === "true")[0];
  sortSelect.props.onChange({ target: { value: "name" } });
  tree = render(AgentsTab, props);
  const byName = findNodes(tree, (n) => Boolean(n.props?.["data-agent-row"])).map((r) => r.props["data-agent-row"]);
  assert.equal(byName[0], "bento-arquiteto", "Ordenação por nome deve colocar Bento primeiro");

  // Ordenar por último uso
  sortSelect.props.onChange({ target: { value: "last_used" } });
  tree = render(AgentsTab, props);
  const byLastUsed = findNodes(tree, (n) => Boolean(n.props?.["data-agent-row"])).map((r) => r.props["data-agent-row"]);
  assert.equal(byLastUsed[0], "iris", "Ordenação por último uso deve colocar Iris (há 8 min) primeiro");
  assert.equal(byLastUsed[1], "teo", "Segundo mais recente deve ser Teo (há 30 min)");
});

function findExecutableChromium() {
  const candidates = [
    process.env.CHROME_BIN,
    process.env.CHROMIUM_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/opt/homebrew/bin/chromium",
    "/usr/bin/chromium",
    "/usr/bin/google-chrome",
  ].filter(Boolean);
  for (const bin of candidates) {
    try {
      if (!fs.existsSync(bin)) continue;
      execFileSync(bin, ["--version"], { stdio: "ignore", timeout: 5_000 });
      return bin;
    } catch {}
  }
  return null;
}

test("T174: scrollWidth <= clientWidth em 420, 760 e 1100 px e layout cartao < 720 px", async () => {
  const { createNexusMindAgentsTabComponent, AGENTS_V5_CSS } = await importTsComponent(
    "src/components/NexusMindAgentsTab.tsx"
  );

  // Contrato CSS determinístico para 420 / 760 / 1100 px
  assert.match(AGENTS_V5_CSS, /container-type:\s*inline-size/, "Raiz de Agentes deve declarar container-type: inline-size");
  assert.match(AGENTS_V5_CSS, /@container\s+nm-agents\s*\(max-width:\s*720px\)/, "Deve haver container query <= 720 px");
  assert.match(AGENTS_V5_CSS, /@media\s*\(max-width:\s*720px\)/, "Deve haver media query <= 720 px");
  assert.match(
    AGENTS_V5_CSS,
    /grid-template-areas:\s*"main actions"\s*"picker picker"/,
    "Abaixo de 720 px a linha deve virar cartão com seletor na segunda linha em largura total"
  );
  assert.match(
    AGENTS_V5_CSS,
    /\.nm-agent-model-name\s*\{[^}]*overflow:\s*hidden;[^}]*text-overflow:\s*ellipsis;[^}]*white-space:\s*nowrap;/s,
    "Nome do modelo deve ficar em uma única linha com reticências"
  );
  assert.doesNotMatch(
    AGENTS_V5_CSS,
    /min-width:\s*(?:[3-9]\d\d|\d{4,})px/,
    "CSS de Agentes não pode impor min-width >= 300 px que quebre o painel de 420 px"
  );

  const chromiumBin = findExecutableChromium();
  if (!chromiumBin) {
    return;
  }
  const { React, render } = createMiniReact();
  const { nowMs, agents, usage } = buildFixtureAgents();

  const ctx = {
    react: React,
    agents: {
      snapshot: () => ({
        agents,
        running: agents.filter((a) => a.running).map((a) => ({ key: a.key })),
      }),
    },
  };
  const groups = {
    nexusmind_anthropic: { id: "nexusmind_anthropic", displayName: "Anthropic", defaultModel: "claude-sonnet-4-6-20260929" },
    nexusmind_openai: { id: "nexusmind_openai", displayName: "OpenAI", defaultModel: "gpt-5.4" },
  };
  const AgentsTab = createNexusMindAgentsTabComponent(ctx, groups);
  const tree = render(AgentsTab, {
    models: [
      { id: "claude-sonnet-4-6-20260929", primaryGroup: "nexusmind_anthropic" },
      { id: "gpt-5.4", primaryGroup: "nexusmind_openai" },
    ],
    disabledModels: [],
    modelTests: {},
    onNotify: () => {},
    vipPolicy: { vipAgents: ["OrgFy Iris"], vipModels: [], vipFallbackChain: [], autoProtectAnthropic: true },
    onToggleVipAgent: () => {},
    onFailoverAgent: async () => {},
    agentUsageBySlug: usage,
    nowMs,
  });

  const bodyHtml = vnodeToHtml(tree);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "nm-t174-layout-"));
  const htmlPath = path.join(tmpDir, "check.html");

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<style>
  html, body { margin: 0; padding: 0; background: #141519; color: #eceef2; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif; }
  [data-nexusmind-root="true"] {
    --bg-app: #141519;
    --bg-panel: #1b1d23;
    --surface-inset: #13151a;
    --text-primary: #eceef2;
    --text-secondary: #a8b0bf;
    --text-tertiary: #7c8596;
    --border-primary: rgba(255,255,255,0.10);
    --affordance-accent-prominent: #5b8cff;
    --text-on-accent: #ffffff;
  }
  ${NEXUSMIND_THEME_CSS}
</style>
</head>
<body>
  <div data-nexusmind-root="true" class="nm-workspace">
    <div class="nm-container">${bodyHtml}</div>
  </div>
  <pre id="__metrics__"></pre>
  <script>
    const root = document.querySelector('[data-agents-tab="true"]');
    const row = document.querySelector('[data-agent-row="iris"]');
    const main = row.querySelector('.nm-agent-main');
    const picker = row.querySelector('.nm-agent-picker-wrap');
    const modelName = row.querySelector('[data-agent-model-name="iris"]');
    const rowRect = row.getBoundingClientRect();
    const mainRect = main.getBoundingClientRect();
    const pickerRect = picker.getBoundingClientRect();
    const modelRect = modelName.getBoundingClientRect();
    document.getElementById('__metrics__').textContent = JSON.stringify({
      innerWidth: window.innerWidth,
      docScrollWidth: document.documentElement.scrollWidth,
      docClientWidth: document.documentElement.clientWidth,
      rootScrollWidth: root.scrollWidth,
      rootClientWidth: root.clientWidth,
      rowWidth: Math.round(rowRect.width),
      pickerWidth: Math.round(pickerRect.width),
      pickerBelowMain: pickerRect.top >= mainRect.bottom - 2,
      modelHeight: Math.round(modelRect.height),
    });
  </script>
</body>
</html>`;
  fs.writeFileSync(htmlPath, html, "utf8");

  for (const width of [420, 760, 1100]) {
    const dump = execFileSync(
      chromiumBin,
      [
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        `--window-size=${width},1000`,
        "--dump-dom",
        `file://${htmlPath}`,
      ],
      { encoding: "utf8", timeout: 20_000 }
    );
    const m = /<pre id="__metrics__">([\s\S]*?)<\/pre>/.exec(dump);
    assert.ok(m, `Chromium deve emitir métricas em ${width} px`);
    const metrics = JSON.parse(m[1].replace(/&quot;/g, '"'));
    assert.ok(
      metrics.docScrollWidth <= metrics.docClientWidth,
      `Sem rolagem lateral no documento em ${width} px (${metrics.docScrollWidth} <= ${metrics.docClientWidth})`
    );
    assert.ok(
      metrics.rootScrollWidth <= metrics.rootClientWidth,
      `Sem rolagem lateral na aba Agentes em ${width} px (${metrics.rootScrollWidth} <= ${metrics.rootClientWidth})`
    );
    assert.ok(
      metrics.modelHeight <= 24,
      `Nome do modelo deve ficar em uma única linha em ${width} px (altura=${metrics.modelHeight})`
    );
    if (width < 720) {
      assert.ok(
        metrics.pickerBelowMain,
        `Em ${width} px (< 720 px) seletor deve ir para segunda linha do cartão`
      );
      assert.ok(
        metrics.pickerWidth >= metrics.rowWidth * 0.85,
        `Em ${width} px seletor deve ocupar largura total do cartão (${metrics.pickerWidth} vs ${metrics.rowWidth})`
      );
    } else {
      assert.ok(
        !metrics.pickerBelowMain,
        `Em ${width} px (>= 720 px) seletor deve ficar à direita na mesma linha`
      );
    }
  }
});

test("t174b: logo oficial do seletor por provedor (mesmo BrandIcon da aba Modelos, sem logos inventados)", async () => {
  const { createNexusMindAgentsTabComponent } = await importTsComponent(
    "src/components/NexusMindAgentsTab.tsx"
  );
  const { React, render } = createMiniReact();

  const providerCases = [
    { key: "ag-claude", model: "claude-sonnet-4-6-20260929", provider: "nexusmind_anthropic", expectedBrand: "claude", official: true },
    { key: "ag-openai", model: "gpt-5.4", provider: "nexusmind_openai", expectedBrand: "openai", official: true },
    { key: "ag-gemini", model: "gemini-2.5-pro-preview-06-05", provider: "nexusmind_antigravity", expectedBrand: "gemini", official: true },
    { key: "ag-google", model: "gemma-3-27b", provider: "nexusmind_google", expectedBrand: "google", official: true },
    { key: "ag-grok", model: "grok-3", provider: "nexusmind_grok", expectedBrand: "grok", official: true },
    { key: "ag-deepseek", model: "deepseek-r1:free", provider: "nexusmind_deepseek", expectedBrand: "deepseek", official: true },
    { key: "ag-glm", model: "glm-4.5", provider: "nexusmind_glm", expectedBrand: "glm", official: true },
    { key: "ag-kimi", model: "kimi-k2", provider: "nexusmind_kimi", expectedBrand: "kimi", official: true },
    { key: "ag-nvidia", model: "nvidia/nemotron-70b", provider: "nexusmind_nvidia", expectedBrand: "nvidia", official: true },
    { key: "ag-minimax", model: "minimax-m2", provider: "nexusmind_minimax", expectedBrand: "minimax", official: true },
    { key: "ag-qwen", model: "qwen3-coder", provider: "nexusmind_qwen", expectedBrand: "qwen", official: true },
    { key: "ag-mistral", model: "mistral-large", provider: "nexusmind_mistral", expectedBrand: "mistral", official: true },
    { key: "ag-llama", model: "meta-llama/llama-3.3-70b", provider: "nexusmind_meta", expectedBrand: "llama", official: true },
    { key: "ag-antigravity", model: "antigravity-pro", provider: "nexusmind_antigravity", expectedBrand: "antigravity", official: true },
    { key: "ag-cohere", model: "cohere/command-r", provider: "nexusmind_custom", expectedBrand: "unknown", official: false, monogram: "C" },
    { key: "ag-router", model: "tier/reasoning", provider: "nexusmind_router", expectedBrand: "unknown", official: false, monogram: "R" },
  ];

  const agents = providerCases.map((c) => ({
    key: c.key,
    name: `Agente ${c.key}`,
    running: true,
    config: { model: c.model, provider: c.provider },
  }));

  const ctx = {
    react: React,
    agents: {
      snapshot: () => ({
        agents,
        running: agents.map((a) => ({ key: a.key })),
      }),
    },
  };

  const AgentsTab = createNexusMindAgentsTabComponent(ctx, {});
  const props = {
    models: providerCases
      .filter((c) => !c.model.startsWith("tier/"))
      .map((c) => ({ id: c.model })),
    disabledModels: [],
    modelTests: {},
    onNotify: () => {},
    agentUsageBySlug: {},
  };

  let tree = render(AgentsTab, props);

  for (const c of providerCases) {
    const pickerWrap = findNodes(tree, (n) => n.props?.["data-agent-picker-wrap"] === c.key)[0];
    assert.ok(pickerWrap, `Wrapper do seletor para ${c.key} deve existir`);
    assert.equal(
      pickerWrap.props["data-agent-picker-brand"],
      c.expectedBrand,
      `Provedor ${c.model} deve resolver marca "${c.expectedBrand}" (nunca fallback OpenAI indevido)`
    );

    const pickerMark = findNodes(pickerWrap, (n) => n.props?.["data-agent-picker-mark"] === c.key)[0];
    assert.ok(pickerMark, `Marcador de logo do seletor para ${c.key} deve existir`);
    const brandNode = findNodes(pickerMark, (n) => n.props?.["data-brand"] === c.expectedBrand)[0];
    assert.ok(brandNode, `BrandIcon com data-brand="${c.expectedBrand}" deve existir para ${c.model}`);

    if (c.official) {
      assert.equal(
        brandNode.props["data-official-artwork"],
        "true",
        `${c.model} deve usar artwork oficial do BrandIcon`
      );
      assert.equal(
        findNodes(brandNode, (n) => n.type === "svg").length,
        1,
        `${c.model} deve renderizar SVG oficial`
      );
      assert.equal(
        findNodes(brandNode, (n) => n.props?.["data-monogram"] === "true").length,
        0,
        `${c.model} não deve cair em monograma`
      );
    } else {
      assert.equal(
        brandNode.props["data-official-artwork"],
        "false",
        `${c.model} sem arte oficial não pode inventar logo`
      );
      const mono = findNodes(brandNode, (n) => n.props?.["data-monogram"] === "true")[0];
      assert.ok(mono, `${c.model} deve renderizar monograma neutro`);
      assert.equal(
        collectText(mono).join("").trim(),
        c.monogram,
        `Monograma de ${c.model} deve ser inicial "${c.monogram}"`
      );
    }
  }

  // Troca dinâmica no seletor de Claude -> DeepSeek -> Provedor sem arte oficial -> Roteador
  const claudeSelect = findNodes(tree, (n) => n.props?.["data-agent-model-select"] === "ag-claude")[0];
  claudeSelect.props.onChange({ target: { value: "deepseek-r1:free" } });
  tree = render(AgentsTab, props);
  let wrap = findNodes(tree, (n) => n.props?.["data-agent-picker-wrap"] === "ag-claude")[0];
  assert.equal(wrap.props["data-agent-picker-brand"], "deepseek");

  findNodes(tree, (n) => n.props?.["data-agent-model-select"] === "ag-claude")[0].props.onChange({
    target: { value: "cohere/command-r" },
  });
  tree = render(AgentsTab, props);
  wrap = findNodes(tree, (n) => n.props?.["data-agent-picker-wrap"] === "ag-claude")[0];
  assert.equal(wrap.props["data-agent-picker-brand"], "unknown");
  assert.equal(
    collectText(findNodes(wrap, (n) => n.props?.["data-monogram"] === "true")[0]).join("").trim(),
    "C"
  );

  findNodes(tree, (n) => n.props?.["data-agent-model-select"] === "ag-claude")[0].props.onChange({
    target: { value: "tier/code" },
  });
  tree = render(AgentsTab, props);
  wrap = findNodes(tree, (n) => n.props?.["data-agent-picker-wrap"] === "ag-claude")[0];
  assert.equal(wrap.props["data-agent-picker-brand"], "unknown");
  assert.equal(
    collectText(findNodes(wrap, (n) => n.props?.["data-monogram"] === "true")[0]).join("").trim(),
    "R"
  );
});

test("t174b: ctx.ui protegido (proxy estilo T170) nao derruba a aba Agentes e respeita safeGet", async () => {
  const { createNexusMindAgentsTabComponent } = await importTsComponent(
    "src/components/NexusMindAgentsTab.tsx"
  );
  const { React, render } = createMiniReact();

  const HostClaudeIcon = ({ size }) =>
    React.createElement("svg", { width: size, height: size, "data-from-host-claude": "true" });

  // Proxy estrito igual ao host Buzz Desktop: lança em qualquer chave não injetada
  const protectedUi = new Proxy(
    { ClaudeLogoArtwork: HostClaudeIcon },
    {
      get(target, prop) {
        if (prop in target) return target[prop];
        throw new Error(`cannot get property ${String(prop)} without inject`);
      },
    }
  );

  const agents = [
    { key: "iris", name: "OrgFy Iris", running: true, config: { model: "claude-sonnet-4-6-20260929", provider: "nexusmind_anthropic" } },
    { key: "teo", name: "OrgFy Teo", running: true, config: { model: "gpt-5.4", provider: "nexusmind_openai" } },
  ];

  const ctx = {
    react: React,
    ui: protectedUi,
    agents: {
      snapshot: () => ({ agents, running: agents.map((a) => ({ key: a.key })) }),
    },
  };

  const AgentsTab = createNexusMindAgentsTabComponent(ctx, {});
  const tree = render(AgentsTab, {
    models: [
      { id: "claude-sonnet-4-6-20260929", primaryGroup: "nexusmind_anthropic" },
      { id: "gpt-5.4", primaryGroup: "nexusmind_openai" },
    ],
    disabledModels: [],
    modelTests: {},
    onNotify: () => {},
    hostUI: protectedUi,
    agentUsageBySlug: {},
  });

  const irisPickerMark = findNodes(tree, (n) => n.props?.["data-agent-picker-mark"] === "iris")[0];
  assert.ok(irisPickerMark, "Seletor da Iris deve renderizar com ctx.ui protegido");
  const claudeBrand = findNodes(irisPickerMark, (n) => n.props?.["data-brand"] === "claude")[0];
  assert.equal(claudeBrand.props["data-host-icon"], "true", "Logo do host injetado no proxy deve ser aproveitado via safeGet");

  const teoPickerMark = findNodes(tree, (n) => n.props?.["data-agent-picker-mark"] === "teo")[0];
  const openaiBrand = findNodes(teoPickerMark, (n) => n.props?.["data-brand"] === "openai")[0];
  assert.equal(openaiBrand.props["data-host-icon"], "false");
  assert.equal(openaiBrand.props["data-official-artwork"], "true", "Provedor ausente no proxy deve cair na artwork oficial sem lançar erro");
});

test("t174b: controle segmentado da aba Agentes usa token --nm-seg-font-size e vence especificidade de button inherit", async () => {
  const { AGENTS_V5_CSS } = await importTsComponent("src/components/NexusMindAgentsTab.tsx");

  assert.match(
    AGENTS_V5_CSS,
    /--nm-seg-font-size:\s*var\(--text-size-sm,\s*12px\);/,
    "Deve declarar token --nm-seg-font-size alinhado ao padrão de 12 px do plugin"
  );
  assert.match(
    AGENTS_V5_CSS,
    /--nm-seg-font-weight:\s*500;/,
    "Deve declarar peso 500 para botões inativos do controle segmentado"
  );
  assert.match(
    AGENTS_V5_CSS,
    /--nm-seg-font-weight-active:\s*600;/,
    "Deve declarar peso 600 para botão ativo do controle segmentado"
  );
  assert.match(
    AGENTS_V5_CSS,
    /\[data-agents-tab="true"\]\s+\.nm-segmented\s+\.nm-seg-btn\s*\{[^}]*font-size:\s*var\(--nm-seg-font-size\);[^}]*font-weight:\s*var\(--nm-seg-font-weight\);/s,
    "Seletor [data-agents-tab] .nm-segmented .nm-seg-btn deve ter especificidade (0,3,0) para vencer [data-nexusmind-root] button { font-size: inherit }"
  );
  assert.match(
    AGENTS_V5_CSS,
    /\[data-agents-tab="true"\]\s+\.nm-segmented\s+\.nm-seg-btn\[data-active="true"\]\s*\{[^}]*font-weight:\s*var\(--nm-seg-font-weight-active\);/s,
    "Botão ativo do controle segmentado deve aplicar --nm-seg-font-weight-active (600)"
  );
});

