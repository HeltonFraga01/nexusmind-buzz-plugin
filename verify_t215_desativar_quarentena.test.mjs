import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DIST_BUNDLE = path.join(ROOT, "plugin.js");

function makeMockReact() {
  const states = [];
  let cursor = 0;
  return {
    _resetCursor() {
      cursor = 0;
    },
    _states: states,
    createElement(type, props, ...children) {
      return { type, props: props || {}, children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false) };
    },
    Fragment: Symbol("Fragment"),
    memo(fn) {
      return fn;
    },
    useState(init) {
      const idx = cursor++;
      if (!(idx in states)) {
        states[idx] = typeof init === "function" ? init() : init;
      }
      return [
        states[idx],
        (next) => {
          states[idx] = typeof next === "function" ? next(states[idx]) : next;
        },
      ];
    },
    useMemo(fn) {
      return fn();
    },
    useEffect() {},
    useRef(init) {
      return { current: init };
    },
    useCallback(fn) {
      return fn;
    },
  };
}

function findNodes(node, predicate, out = []) {
  if (!node || typeof node !== "object") return out;
  if (predicate(node)) out.push(node);
  if (Array.isArray(node.children)) {
    for (const ch of node.children) findNodes(ch, predicate, out);
  }
  return out;
}

function extractText(node) {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join(" ");
  if (typeof node === "object" && Array.isArray(node.children)) {
    return node.children.map(extractText).join(" ");
  }
  return "";
}

test("T215: acao em massa disable_unavailable usa linguagem de quarentena temporaria e diferencia de desativacao permanente", async () => {
  const mod = await import(DIST_BUNDLE);
  const actions = mod.MODELS_TAB_BULK_ACTIONS;
  assert.equal(actions.length, 8);

  const errAction = actions.find((a) => a.id === "disable_unavailable");
  assert.ok(errAction, "disable_unavailable deve existir");
  assert.equal(errAction.destructive, true, "mantem confirmacao explicita");
  assert.match(errAction.label.toLowerCase(), /quarenten/, "label deve indicar quarentena");
  assert.match(errAction.confirmDescription.toLowerCase(), /quarentena/, "descricao deve explicar quarentena");
  assert.match(errAction.confirmDescription.toLowerCase(), /5\s*min/, "descricao deve mencionar reavaliacao de 5 min");

  const permFiltered = actions.find((a) => a.id === "disable_filtered");
  assert.ok(permFiltered);
  assert.match(permFiltered.label.toLowerCase(), /permanente/, "desativacao manual deve deixar claro que e permanente");
});

test("T215: quarantineFailedModelsFromTests envia apenas modelos com erro ao roteador e NUNCA grava em disabledModels", async () => {
  const mod = await import(DIST_BUNDLE);
  const disabledWrites = [];
  const prevLS = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: () => null,
    setItem: (k, v) => {
      disabledWrites.push({ k, v });
    },
    removeItem: () => {},
  };

  try {
    const calls = [];
    const fakeQuarantine = async (_ctx, models, reason) => {
      calls.push({ models, reason });
      return {
        ok: true,
        count: models.length,
        message: `${models.length} modelo(s) em quarentena temporária.`,
        quarantined_models: {
          "gpt-broken-1": {
            model: "gpt-broken-1",
            provider: "nexusmind_openai",
            reason: "HTTP 503 upstream_error",
            httpStatus: 503,
            strikes: 1,
            remaining_sec: 900,
          },
        },
      };
    };

    const res = await mod.quarantineFailedModelsFromTests({
      ctx: {},
      modelTests: {
        "gpt-broken-1": { status: "error", error: "HTTP 503 upstream_error" },
        "claude-ok-1": { status: "ok", latency: 120 },
      },
      models: [{ id: "gpt-broken-1" }, { id: "claude-ok-1" }],
      activeGroupsMap: {
        nexusmind_openai: { id: "nexusmind_openai", name: "OpenAI", platformKey: "openai" },
      },
      quarantineFn: fakeQuarantine,
    });

    assert.equal(res.ok, true);
    assert.equal(res.count, 1);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].models.length, 1);
    assert.equal(calls[0].models[0].model, "gpt-broken-1");
    assert.equal(calls[0].models[0].httpStatus, 503);
    assert.equal(
      disabledWrites.filter((w) => w.k === "nexusmind_disabled_models").length,
      0,
      "NUNCA deve escrever em nexusmind_disabled_models"
    );
  } finally {
    globalThis.localStorage = prevLS;
  }
});

test("T215: handleBatchDisableUnavailable em src/index.tsx nao grava em disabledModels nem localStorage", () => {
  const src = fs.readFileSync(path.join(ROOT, "src", "index.tsx"), "utf-8");
  const start = src.indexOf("const handleBatchDisableUnavailable");
  assert.notEqual(start, -1, "handleBatchDisableUnavailable deve existir em src/index.tsx");
  const end = src.indexOf("const handleToggleModel", start);
  assert.notEqual(end, -1);
  const block = src.slice(start, end);
  assert.doesNotMatch(block, /setDisabledModels\s*\(/, "handleBatchDisableUnavailable nao pode chamar setDisabledModels");
  assert.doesNotMatch(
    block,
    /nexusmind_disabled_models/,
    "handleBatchDisableUnavailable nao pode gravar em nexusmind_disabled_models"
  );
  assert.match(block, /quarantineFailedModelsFromTests/, "deve delegar para quarantineFailedModelsFromTests");
});

test("T215: ModelsTab exibe modelos em quarentena com tempo restante e botao 'Soltar agora'", async () => {
  const mod = await import(DIST_BUNDLE);
  const React = makeMockReact();
  const ModelsTab = mod.createModelsTabComponent({ react: React });

  const released = [];
  let disabledCalled = 0;

  const tree = ModelsTab({
    models: [{ id: "gpt-broken-1", name: "GPT Broken" }],
    disabledModels: [],
    activeGroups: [{ id: "nexusmind_openai", name: "OpenAI", platformKey: "openai" }],
    activeGroupsMap: { nexusmind_openai: { id: "nexusmind_openai", name: "OpenAI", platformKey: "openai" } },
    getModelGroups: () => ["nexusmind_openai"],
    modelTests: { "gpt-broken-1": { status: "error", error: "HTTP 503" } },
    modelQuals: {},
    qualityBench: {},
    quarantines: {},
    routerQuarantines: {
      "gpt-broken-1": {
        model: "gpt-broken-1",
        provider: "nexusmind_openai",
        reason: "HTTP 503 upstream_error",
        strikes: 1,
        remaining_sec: 845,
      },
    },
    onReleaseRouterQuarantine: (mid) => {
      released.push(mid);
    },
    onToggleModel: () => {
      disabledCalled++;
    },
    onTestSingleModel: () => {},
    onQualifySingleModel: () => {},
    onSetModelAccessMode: () => {},
    onEnableFilteredBulk: () => {},
    onDisableFilteredBulk: () => {
      disabledCalled++;
    },
    onDisableFreeBulk: () => {
      disabledCalled++;
    },
    onBatchTestVisible: () => {},
    onBatchQualifyVisible: () => {},
    onQuickProtectVips: () => {},
    onBatchDisableUnavailable: () => {},
    persistFilters: false,
  });

  const panel = findNodes(tree, (n) => n.props?.["data-models-quarantine-panel"] === "true");
  assert.equal(panel.length, 1, "Painel de quarentena deve aparecer na aba Modelos");

  const remPill = findNodes(tree, (n) => n.props?.["data-quarantine-remaining"] === "gpt-broken-1");
  assert.equal(remPill.length, 1);
  assert.match(extractText(remPill[0]), /14m 5s/, "Deve exibir tempo restante formatado");

  const releaseBtn = findNodes(tree, (n) => n.props?.["data-release-quarantine"] === "gpt-broken-1");
  assert.equal(releaseBtn.length, 1, "Botao 'Soltar agora' deve existir");
  assert.equal(extractText(releaseBtn[0]).trim(), "Soltar agora");

  releaseBtn[0].props.onClick();
  assert.deepEqual(released, ["gpt-broken-1"]);
  assert.equal(disabledCalled, 0, "Soltar agora nao toca em desativacao permanente");
});

test("T215: formatQuarantineRemaining formata segundos, minutos e horas corretamente", async () => {
  const mod = await import(DIST_BUNDLE);
  assert.equal(mod.formatQuarantineRemaining(45), "45s");
  assert.equal(mod.formatQuarantineRemaining(900), "15m");
  assert.equal(mod.formatQuarantineRemaining(845), "14m 5s");
  assert.equal(mod.formatQuarantineRemaining(21600), "6h");
  assert.equal(mod.formatQuarantineRemaining(5400), "1h 30m");
});
