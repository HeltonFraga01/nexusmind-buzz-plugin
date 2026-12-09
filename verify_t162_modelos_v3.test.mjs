import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  createModelsTabComponent,
  MODELS_TAB_CSS,
  MODELS_TAB_BULK_ACTIONS,
  prepareModelsList,
  formatModelUsageSubtext,
  formatModelSpend30dPtBr,
  formatModelLatencyP50PtBr,
  formatHiddenDisabledNotice,
  resolveModelRowStatus,
  getModelGroups,
  accountGroupsToMap,
} from "./plugin.js";

function createFakeReact() {
  const states = [];
  let cursor = 0;

  const React = {
    Fragment: Symbol.for("react.fragment"),
    createElement(type, props, ...children) {
      return {
        type,
        props: {
          ...(props || {}),
          children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false),
        },
      };
    },
    useState(initial) {
      const idx = cursor++;
      if (!(idx in states)) {
        states[idx] = typeof initial === "function" ? initial() : initial;
      }
      const setState = (val) => {
        states[idx] = typeof val === "function" ? val(states[idx]) : val;
      };
      return [states[idx], setState];
    },
    useMemo(fn) {
      return fn();
    },
    useEffect() {},
    useRef(val) {
      return { current: val };
    },
    resetCursor() {
      cursor = 0;
    },
  };
  return React;
}

function collectNodes(node, predicate, out = []) {
  if (!node || typeof node !== "object") return out;
  if (predicate(node)) out.push(node);
  const children = node.props?.children || [];
  for (const ch of children) {
    if (ch && typeof ch === "object") collectNodes(ch, predicate, out);
  }
  return out;
}

function collectText(node) {
  if (node === null || node === undefined || node === false) return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join(" ");
  if (typeof node === "object" && node.props?.children) {
    return collectText(node.props.children);
  }
  return "";
}

const SAMPLE_GROUPS = [
  {
    id: "nexusmind_anthropic",
    groupName: "Saldo Claude",
    platformKey: "anthropic",
    platformLabel: "Anthropic",
    enabled: true,
    hasActiveKey: true,
    rateMultiplier: 1,
    defaultModel: "claude-sonnet-4-6",
  },
  {
    id: "nexusmind_openai",
    groupName: "Saldo OpenAI",
    platformKey: "openai",
    platformLabel: "OpenAI",
    enabled: true,
    hasActiveKey: true,
    rateMultiplier: 1,
    defaultModel: "gpt-5.4",
  },
  {
    id: "nexusmind_gemini",
    groupName: "Gemini-Saldo",
    platformKey: "gemini",
    platformLabel: "Gemini",
    enabled: true,
    hasActiveKey: true,
    rateMultiplier: 1,
    defaultModel: "gemini-2.5-flash",
  },
  {
    id: "nexusmind_grok",
    groupName: "Grok",
    platformKey: "grok",
    platformLabel: "Grok",
    enabled: true,
    hasActiveKey: true,
    rateMultiplier: 1,
    defaultModel: "grok-4.5",
  },
];

const SAMPLE_GROUPS_MAP = accountGroupsToMap(SAMPLE_GROUPS);

const SAMPLE_MODELS = [
  { id: "grok-4.5", primaryGroup: "nexusmind_grok", groups: ["nexusmind_grok"] },
  { id: "claude-sonnet-4-6", primaryGroup: "nexusmind_anthropic", groups: ["nexusmind_anthropic"] },
  { id: "gpt-5.4", primaryGroup: "nexusmind_openai", groups: ["nexusmind_openai"] },
  { id: "gemini-2.5-flash", primaryGroup: "nexusmind_gemini", groups: ["nexusmind_gemini"] },
  { id: "legacy-model-alpha:free", primaryGroup: "nexusmind_openai", groups: ["nexusmind_openai"] },
  { id: "deprecated-beta", primaryGroup: "nexusmind_grok", groups: ["nexusmind_grok"] },
];

const SAMPLE_DISABLED = ["legacy-model-alpha:free", "deprecated-beta"];

test("T162: ordenacao ativos primeiro (por gasto 30d/agentes/nome) e desativados ocultos por padrao ou no final", () => {
  const hiddenRes = prepareModelsList({
    models: SAMPLE_MODELS,
    disabledModels: SAMPLE_DISABLED,
    activeGroups: SAMPLE_GROUPS,
    activeGroupsMap: SAMPLE_GROUPS_MAP,
    getModelGroups,
    selectedGroup: "all",
    searchQuery: "",
    showDisabled: false,
    spendByModel: {
      "claude-sonnet-4-6": 18.4,
      "gpt-5.4": 9.1,
      "gemini-2.5-flash": 4.2,
    },
    agentCountsByModel: {
      "claude-sonnet-4-6": 3,
      "gpt-5.4": 2,
      "gemini-2.5-flash": 4,
      "grok-4.5": 0,
    },
    monitorByModel: {
      "claude-sonnet-4-6": { p50Ms: 1400, health: "healthy", errorRate: 0.01 },
      "gpt-5.4": { p50Ms: 1100, health: "healthy", errorRate: 0.0 },
      "gemini-2.5-flash": { p50Ms: 640, health: "healthy", errorRate: 0.0 },
      "grok-4.5": { p50Ms: 920, health: "degraded", errorRate: 0.12 },
    },
  });

  assert.equal(hiddenRes.activeCount, 4);
  assert.equal(hiddenRes.disabledCount, 2);
  assert.equal(hiddenRes.visibleRows.length, 4);
  assert.deepEqual(
    hiddenRes.visibleRows.map((r) => r.id),
    ["claude-sonnet-4-6", "gpt-5.4", "gemini-2.5-flash", "grok-4.5"]
  );
  assert.equal(hiddenRes.visibleRows[0].usageSubtext, "Usado por 3 agentes");
  assert.equal(hiddenRes.visibleRows[3].usageSubtext, "Ainda não usado");
  assert.equal(hiddenRes.visibleRows[3].status.label, "Instável");

  const shownRes = prepareModelsList({
    models: SAMPLE_MODELS,
    disabledModels: SAMPLE_DISABLED,
    activeGroups: SAMPLE_GROUPS,
    activeGroupsMap: SAMPLE_GROUPS_MAP,
    getModelGroups,
    selectedGroup: "all",
    searchQuery: "",
    showDisabled: true,
    spendByModel: {
      "claude-sonnet-4-6": 18.4,
      "gpt-5.4": 9.1,
      "gemini-2.5-flash": 4.2,
    },
  });

  assert.equal(shownRes.visibleRows.length, 6);
  const firstDisabledIdx = shownRes.visibleRows.findIndex((r) => r.isDisabled);
  assert.equal(firstDisabledIdx, 4, "Desativados devem aparecer estritamente ao final da lista");
  assert.deepEqual(
    shownRes.visibleRows.slice(4).map((r) => r.id),
    ["deprecated-beta", "legacy-model-alpha:free"]
  );
  assert.equal(shownRes.visibleRows[4].status.label, "Desativado");
});

test("T162: contadores de rodape, formatacao pt-BR de gasto/latencia/uso e estados de linha", () => {
  assert.equal(formatModelUsageSubtext(0), "Ainda não usado");
  assert.equal(formatModelUsageSubtext(1), "Usado por 1 agente");
  assert.equal(formatModelUsageSubtext(4), "Usado por 4 agentes");

  assert.equal(formatModelSpend30dPtBr(null), "—");
  assert.equal(formatModelSpend30dPtBr(0), "—");
  assert.match(formatModelSpend30dPtBr(18.4), /US\$\s*18,40/);

  assert.equal(formatModelLatencyP50PtBr(null), "—");
  assert.equal(formatModelLatencyP50PtBr(640), "640 ms");
  assert.equal(formatModelLatencyP50PtBr(1400), "1,4 s");

  assert.deepEqual(formatHiddenDisabledNotice(1, false), {
    text: "1 modelo desativado está oculto.",
    actionLabel: "Mostrar desativados",
  });
  assert.deepEqual(formatHiddenDisabledNotice(42, false), {
    text: "42 modelos desativados estão ocultos.",
    actionLabel: "Mostrar desativados",
  });
  assert.deepEqual(formatHiddenDisabledNotice(42, true), {
    text: "42 modelos desativados exibidos ao final da lista.",
    actionLabel: "Ocultar desativados",
  });

  assert.equal(resolveModelRowStatus({ isDisabled: true }).label, "Desativado");
  assert.equal(resolveModelRowStatus({ isDisabled: false, testRes: { status: "error", errorMsg: "HTTP 502" } }).label, "Falha no teste");
  assert.equal(resolveModelRowStatus({ isDisabled: false, monitor: { p50Ms: 800, health: "degraded", errorRate: 0.1 } }).label, "Instável");
  assert.equal(resolveModelRowStatus({ isDisabled: false }).label, "Ativo");
});

test("T162: componente ModelsTab oculta desativados por padrao, alterna rodape e filtra grupos dinamicos (incl. Gemini)", () => {
  const React = createFakeReact();
  const ctx = { react: React };
  const ModelsTab = createModelsTabComponent(ctx);

  const baseProps = {
    models: SAMPLE_MODELS,
    disabledModels: SAMPLE_DISABLED,
    activeGroups: SAMPLE_GROUPS,
    activeGroupsMap: SAMPLE_GROUPS_MAP,
    getModelGroups,
    modelTests: { "grok-4.5": { status: "error", errorMsg: "HTTP 503" } },
    modelQualifications: {},
    qualityBench: {},
    quarantines: {},
    vipPolicy: { vipAgents: [], vipModels: [], blockedModels: [], autoModels: [] },
    initialSpendByModel: { "claude-sonnet-4-6": 18.4, "gpt-5.4": 9.1 },
    initialMonitorByModel: { "claude-sonnet-4-6": { p50Ms: 1400, health: "healthy" } },
    initialAgentCountsByModel: { "claude-sonnet-4-6": 3 },
    onToggleModel: () => {},
    onTestSingleModel: () => {},
    onQualifySingleModel: () => {},
    onSetModelAccessMode: () => {},
    onEnableFilteredBulk: () => {},
    onDisableFilteredBulk: () => {},
    onDisableFreeBulk: () => {},
    onBatchTestVisible: () => {},
    onBatchQualifyVisible: () => {},
    onQuickProtectVips: () => {},
    onBatchDisableUnavailable: () => {},
  };

  React.resetCursor();
  let tree = ModelsTab(baseProps);

  // Por padrão apenas 4 ativos visíveis
  let rows = collectNodes(tree, (n) => Boolean(n.props?.["data-model-row"]));
  assert.equal(rows.length, 4);
  assert.ok(rows.every((r) => r.props["data-model-disabled"] === "false"));

  // Rodapé exibe contador de desativados ocultos
  const footer = collectNodes(tree, (n) => n.props?.["data-models-disabled-footer"] === "true")[0];
  assert.ok(footer);
  assert.match(collectText(footer), /2 modelos desativados estão ocultos/);

  // Grupos dinâmicos (incluindo Gemini) presentes no Tabs segmentado
  const groupSeg = collectNodes(tree, (n) => n.props?.["data-models-group-tabs"] === "true")[0];
  assert.ok(groupSeg);
  assert.match(collectText(groupSeg), /Gemini/);

  // Clica em "Mostrar desativados"
  const toggleBtn = collectNodes(tree, (n) => n.props?.["data-models-toggle-disabled"] === "true")[0];
  toggleBtn.props.onClick();

  React.resetCursor();
  tree = ModelsTab(baseProps);
  rows = collectNodes(tree, (n) => Boolean(n.props?.["data-model-row"]));
  assert.equal(rows.length, 6);
  assert.equal(rows[4].props["data-model-disabled"], "true");
  assert.equal(rows[5].props["data-model-disabled"], "true");
});

test("T162: menu Acoes invoca mesmas funcoes subjacentes e exige confirmacao nas acoes destrutivas", () => {
  const React = createFakeReact();
  const ctx = { react: React };
  const ModelsTab = createModelsTabComponent(ctx);

  const calls = [];
  const props = {
    models: SAMPLE_MODELS,
    disabledModels: SAMPLE_DISABLED,
    activeGroups: SAMPLE_GROUPS,
    activeGroupsMap: SAMPLE_GROUPS_MAP,
    getModelGroups,
    modelTests: {},
    modelQualifications: {},
    qualityBench: {},
    quarantines: {},
    vipPolicy: { vipAgents: [], vipModels: [], blockedModels: [], autoModels: [] },
    initialSpendByModel: {},
    initialMonitorByModel: {},
    initialAgentCountsByModel: {},
    onToggleModel: (id) => calls.push(["toggle", id]),
    onTestSingleModel: (id) => calls.push(["test_single", id]),
    onQualifySingleModel: (id) => calls.push(["qualify_single", id]),
    onSetModelAccessMode: (id, mode) => calls.push(["mode", id, mode]),
    onEnableFilteredBulk: (ids) => calls.push(["enable_filtered", ids]),
    onDisableFilteredBulk: (ids) => calls.push(["disable_filtered", ids]),
    onDisableFreeBulk: () => calls.push(["disable_free"]),
    onBatchTestVisible: (ids) => calls.push(["test_visible", ids]),
    onBatchQualifyVisible: (ids) => calls.push(["qualify_visible", ids]),
    onQuickProtectVips: () => calls.push(["protect_vips"]),
    onBatchDisableUnavailable: () => calls.push(["disable_unavailable"]),
    onPullModels: () => calls.push(["refresh_catalog"]),
  };

  const render = () => {
    React.resetCursor();
    return ModelsTab(props);
  };

  // Ações não-destrutivas disparam diretamente ao escolher no menu "Ações"
  for (const [actionId, expectedTag] of [
    ["enable_filtered", "enable_filtered"],
    ["test_visible", "test_visible"],
    ["qualify_visible", "qualify_visible"],
    ["protect_vips", "protect_vips"],
    ["refresh_catalog", "refresh_catalog"],
  ]) {
    let tree = render();
    const trigger = collectNodes(tree, (n) => n.props?.["data-models-bulk-trigger"] === "true")[0];
    trigger.props.onClick();
    tree = render();
    const item = collectNodes(tree, (n) => n.props?.["data-action-id"] === actionId)[0];
    assert.ok(item, `Item ${actionId} deve existir no menu Ações`);
    item.props.onClick();
    assert.equal(calls.at(-1)?.[0], expectedTag);
  }

  // Ações destrutivas exigem confirmação explícita antes de disparar
  for (const actionId of ["disable_filtered", "disable_free", "disable_unavailable"]) {
    const beforeLen = calls.length;
    let tree = render();
    collectNodes(tree, (n) => n.props?.["data-models-bulk-trigger"] === "true")[0].props.onClick();
    tree = render();
    collectNodes(tree, (n) => n.props?.["data-action-id"] === actionId)[0].props.onClick();

    // Ainda NÃO disparou!
    assert.equal(calls.length, beforeLen, `${actionId} não pode disparar sem confirmação`);

    tree = render();
    const dialog = collectNodes(tree, (n) => n.props?.["data-models-confirm-dialog"] === actionId)[0];
    assert.ok(dialog, `Diálogo de confirmação deve abrir para ${actionId}`);

    // Cancela primeiro e garante que não executa
    collectNodes(dialog, (n) => n.props?.["data-confirm-cancel"] === "true")[0].props.onClick();
    assert.equal(calls.length, beforeLen);

    // Abre de novo e confirma
    tree = render();
    collectNodes(tree, (n) => n.props?.["data-models-bulk-trigger"] === "true")[0].props.onClick();
    tree = render();
    collectNodes(tree, (n) => n.props?.["data-action-id"] === actionId)[0].props.onClick();
    tree = render();
    const confirmBtn = collectNodes(tree, (n) => n.props?.["data-confirm-accept"] === actionId)[0];
    confirmBtn.props.onClick();
    assert.equal(calls.length, beforeLen + 1);
    assert.equal(calls.at(-1)?.[0], actionId);
  }

  // Ações em ícone direto na linha (sem menu "…") com confirmação em ações destrutivas
  const rowTarget = "claude-sonnet-4-6";
  assert.equal(
    collectNodes(render(), (n) => Boolean(n.props?.["data-row-menu-trigger"])).length,
    0,
    "Não deve existir menu '…' nas linhas de modelo"
  );

  for (const [selector, expected] of [
    [(n) => n.props?.["data-row-action"] === "test", ["test_single", rowTarget]],
    [(n) => n.props?.["data-row-action"] === "qualify", ["qualify_single", rowTarget]],
    [(n) => n.props?.["data-row-mode"] === "vip", ["mode", rowTarget, "vip"]],
  ]) {
    const tree = render();
    const rowEl = collectNodes(tree, (n) => n.props?.["data-model-row"] === rowTarget)[0];
    assert.ok(rowEl);
    const btn = collectNodes(rowEl, selector)[0];
    assert.ok(btn);
    btn.props.onClick();
    assert.deepEqual(calls.at(-1), expected);
  }

  // Desativar linha exige confirmação explícita antes de disparar
  const beforeToggle = calls.length;
  let rowTree = render();
  let rowEl = collectNodes(rowTree, (n) => n.props?.["data-model-row"] === rowTarget)[0];
  collectNodes(rowEl, (n) => n.props?.["data-row-action"] === "toggle")[0].props.onClick();
  assert.equal(calls.length, beforeToggle, "Desativar modelo ativo exige confirmação");
  rowTree = render();
  rowEl = collectNodes(rowTree, (n) => n.props?.["data-model-row"] === rowTarget)[0];
  const confirmToggle = collectNodes(rowEl, (n) => n.props?.["data-row-confirm-accept"] === "toggle")[0];
  assert.ok(confirmToggle);
  confirmToggle.props.onClick();
  assert.deepEqual(calls.at(-1), ["toggle", rowTarget]);
});

test("T162: higiene visual e tecnica em src/views/ModelsTab.tsx (sem riscado, sem CAIXA ALTA, sem monospace, 100% tokens)", () => {
  const src = fs.readFileSync(path.resolve("src/views/ModelsTab.tsx"), "utf8");
  assert.doesNotMatch(src, /line-through/i, "Desativados não podem usar texto riscado (line-through)");
  assert.doesNotMatch(src, /text-transform\s*:\s*uppercase/i, "Proibido text-transform: uppercase");
  assert.doesNotMatch(src, /font-family\s*:\s*monospace/i, "Proibido monospace fora de IDs/chaves");
  assert.doesNotMatch(src, /#[0-9a-fA-F]{3,8}\b/, "ModelsTab.tsx deve usar apenas tokens CSS var(--nm-*)");
  assert.match(MODELS_TAB_CSS, /tabular-nums/, "Tabela de modelos deve usar tabular-nums");
  assert.equal(MODELS_TAB_BULK_ACTIONS.length, 8);
});
