import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

import {
  createModelCatalogService,
  catalogGroupsToAccountGroups,
  MISSING_LOCAL_SECRET_WARNING,
  createNexusMindApiClient,
  persistLocalGroupSecrets,
  createAndPersistGroupKey,
  createModelsTabComponent,
} from "./plugin.js";

function createMemoryStorage() {
  const map = new Map();
  return {
    _map: map,
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
  };
}

function createPythonHostContext(storePath) {
  return {
    host: {
      async spawn(cmd, opts = {}) {
        assert.equal(cmd, "python");
        const [pyCode, ...restArgs] = opts.args || [];
        const res = spawnSync("python3", ["-c", pyCode, ...restArgs], {
          encoding: "utf-8",
          env: { ...process.env, NEXUSMIND_AUTH_JSON_PATH: storePath },
        });
        assert.equal(res.status, 0, `python3 falhou: ${res.stderr}`);
        assert.equal((res.stdout || "").trim(), "", "script python nao pode imprimir segredos em stdout");
        return { exited: Promise.resolve(res.status) };
      },
    },
  };
}

function createMiniReact() {
  const states = [];
  let idx = 0;
  let currentComponent = null;
  let currentProps = null;
  let lastTree = null;

  const React = {
    createElement(type, props, ...children) {
      return {
        type,
        props: props || {},
        children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false),
      };
    },
    Fragment: Symbol.for("react.fragment"),
    useState(initial) {
      const i = idx++;
      if (!(i in states)) {
        states[i] = typeof initial === "function" ? initial() : initial;
      }
      const setState = (next) => {
        states[i] = typeof next === "function" ? next(states[i]) : next;
        rerender();
      };
      return [states[i], setState];
    },
    useMemo(fn) {
      return fn();
    },
    useCallback(fn) {
      return fn;
    },
    useEffect() {},
    useRef(v) {
      return { current: v };
    },
  };

  function expand(node) {
    if (node === null || node === undefined || typeof node !== "object") return node;
    if (typeof node.type === "function") {
      return expand(node.type({ ...(node.props || {}), children: node.children }));
    }
    return {
      ...node,
      children: (node.children || []).map((c) => expand(c)),
    };
  }

  function rerender() {
    idx = 0;
    lastTree = expand(React.createElement(currentComponent, currentProps));
    return lastTree;
  }

  return {
    React,
    render(comp, props) {
      currentComponent = comp;
      currentProps = props;
      rerender();
      return {
        get tree() {
          return lastTree;
        },
      };
    },
  };
}

function walkTree(node, visitor) {
  if (!node || typeof node !== "object") return;
  visitor(node);
  if (Array.isArray(node.children)) {
    for (const c of node.children) walkTree(c, visitor);
  }
}

function collectText(node) {
  if (node === null || node === undefined || node === false) return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join(" ");
  if (typeof node === "object" && Array.isArray(node.children)) {
    return node.children.map(collectText).join(" ");
  }
  return "";
}

test("T204.1: sync automatico de /keys grava segredos com 0600, limpa needs_key_paste e nao vaza em localStorage nem texto", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "t204-store-"));
  const storePath = path.join(tmpDir, "local-keys.json");
  const storage = createMemoryStorage();
  const pyCtx = createPythonHostContext(storePath);

  const claudeVal = "fixture-val-claude-t204";
  const geminiVal = "fixture-val-gemini-t204";
  const inactiveVal = "fixture-val-inactive-t204";

  const mockMcpClient = {
    async getModelCatalog() {
      return {
        status: "live",
        source: "mcp",
        data: {
          generated_at: "2026-12-09T20:00:00Z",
          keys: [
            { id: 10, name: "Chave Claude", status: "active", key_hint: "fix…t204", group_id: 16 },
            { id: 11, name: "Chave Gemini", status: "active", key_hint: "fix…t204", group_id: 30 },
          ],
          groups: [
            {
              id: 16,
              provider_id: "nexusmind_anthropic",
              name: "Saldo Claude",
              platform: "anthropic",
              rate_multiplier: 1,
              has_key: true,
              models: [{ id: "claude-sonnet-4-6", available: true, price: { source: "none" } }],
            },
            {
              id: 30,
              provider_id: "nexusmind_gemini",
              name: "Gemini-Saldo",
              platform: "gemini",
              rate_multiplier: 1,
              has_key: true,
              models: [{ id: "gemini-2.5-pro", available: true, price: { source: "none" } }],
            },
          ],
        },
      };
    },
  };

  let persistedCalls = 0;
  const service = createModelCatalogService(pyCtx, {
    mcpClient: mockMcpClient,
    storage,
    getLocalKeys: async () => ({}),
    fetchAccountKeys: async () => [
      { id: 10, name: "Chave Claude", status: "active", group_id: 16, key: claudeVal },
      { id: 11, name: "Chave Gemini", status: "active", group_id: 30, key: geminiVal },
      { id: 12, name: "Inativa", status: "inactive", group_id: 30, key: inactiveVal },
    ],
    saveLocalKeys: async (map) => {
      persistedCalls += 1;
      await persistLocalGroupSecrets(pyCtx, map);
    },
    targetWriter: async () => ({ piWritten: false, gooseWritten: false }),
  });

  const res = await service.sync({ force: true, reason: "manual" });
  assert.equal(res.status, "updated");
  assert.ok(res.snapshot, "snapshot deve estar preenchido");
  assert.equal(persistedCalls, 1, "deve persistir os segredos descobertos via /keys");

  for (const g of res.snapshot.groups) {
    assert.equal(g.has_local_secret, true, `${g.name} deve ter has_local_secret=true`);
    assert.equal(g.needs_key_paste, false, `${g.name} nao pode ficar em needs_key_paste`);
    assert.equal(g.warning, null, `${g.name} nao pode exibir aviso de segredo ausente`);
  }

  const st = fs.statSync(storePath);
  assert.equal(st.mode & 0o777, 0o600, "arquivo local deve ter permissao 0600");
  const saved = JSON.parse(fs.readFileSync(storePath, "utf-8"));
  assert.equal(saved.nexusmind_anthropic?.key, claudeVal);
  assert.equal(saved.nexusmind_gemini?.key, geminiVal);
  assert.equal(saved.nexusmind_gemini?.type, "api_key");

  const storageDump = JSON.stringify(Array.from(storage._map.entries()));
  assert.ok(!storageDump.includes(claudeVal), "segredo Claude nao pode ir para localStorage");
  assert.ok(!storageDump.includes(geminiVal), "segredo Gemini nao pode ir para localStorage");
  const snapDump = JSON.stringify(res.snapshot);
  assert.ok(!snapDump.includes(claudeVal), "segredo Claude nao pode aparecer no snapshot");
  assert.ok(!snapDump.includes(geminiVal), "segredo Gemini nao pode aparecer no snapshot");

  const accountGroups = catalogGroupsToAccountGroups(res.snapshot.groups, {
    nexusmind_anthropic: claudeVal,
    nexusmind_gemini: geminiVal,
  });
  assert.equal(accountGroups.every((g) => g.hasLocalSecret && !g.missingSecretWarning), true);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("T204.2: grupo sem chave mostra botao 'Criar chave para <grupo>' e chama POST /keys com group_id (mock)", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "t204-create-"));
  const storePath = path.join(tmpDir, "local-keys.json");
  const pyCtx = createPythonHostContext(storePath);
  const createdVal = "fixture-val-created-t204";
  const storage = createMemoryStorage();
  const requests = [];

  const mockCtx = {
    host: {
      async request(opts) {
        requests.push(opts);
        const body = opts.body ? JSON.parse(opts.body) : {};
        return {
          status: 200,
          body: JSON.stringify({
            code: 0,
            data: {
              id: 99,
              user_id: 1,
              name: body.name,
              key: createdVal,
              group_id: body.group_id,
              status: "active",
            },
          }),
        };
      },
    },
  };

  const apiClient = createNexusMindApiClient(mockCtx, {
    baseUrl: "https://example.test/api/v1",
    getToken: () => "fixture-session-token",
    storage,
  });

  const created = await createAndPersistGroupKey({
    apiClient,
    group: { id: 30, provider_id: "nexusmind_gemini", name: "Gemini-Saldo" },
    saveLocalKeys: async (map) => persistLocalGroupSecrets(pyCtx, map),
  });

  assert.equal(created.ok, true);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, "POST");
  assert.ok(requests[0].url.endsWith("/keys"), `URL esperada terminando em /keys, veio ${requests[0].url}`);
  const sentBody = JSON.parse(requests[0].body);
  assert.equal(sentBody.group_id, 30);
  assert.ok(typeof sentBody.name === "string" && sentBody.name.length > 0);

  const st = fs.statSync(storePath);
  assert.equal(st.mode & 0o777, 0o600);
  const saved = JSON.parse(fs.readFileSync(storePath, "utf-8"));
  assert.equal(saved.nexusmind_gemini?.key, createdVal);

  const storageDump = JSON.stringify(Array.from(storage._map.entries()));
  assert.ok(!storageDump.includes(createdVal), "POST /keys nao pode gravar segredo em localStorage");

  const { React, render } = createMiniReact();
  const ModelsTab = createModelsTabComponent({ react: React });
  const createCalls = [];
  const mounted = render(ModelsTab, {
    models: [],
    disabledModels: [],
    activeGroups: [],
    activeGroupsMap: {},
    getModelGroups: () => [],
    modelTests: {},
    modelQualifications: {},
    qualityBench: {},
    quarantines: {},
    vipPolicy: { vipModels: [], blockedModels: [] },
    isConnected: true,
    onCreateGroupKey: (grp) => createCalls.push(grp),
    catalogSnapshot: {
      generated_at: "2026-12-09T20:00:00Z",
      synced_at: "2026-12-09T20:00:00Z",
      hash: "h1",
      source: "mcp",
      keys: [],
      groups: [
        {
          id: 30,
          provider_id: "nexusmind_gemini",
          name: "Gemini-Saldo",
          platform: "gemini",
          rate_multiplier: 1,
          has_key: false,
          has_local_secret: false,
          warning: null,
          needs_key_paste: false,
          endpoints: {},
          accounts: null,
          models: [],
          keys: [],
        },
      ],
    },
    persistFilters: false,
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
  });

  let createBtn = null;
  let pasteInput = null;
  walkTree(mounted.tree, (n) => {
    if (n.props?.["data-create-key-btn"] === "nexusmind_gemini") createBtn = n;
    if (n.props?.["data-paste-secret-input"]) pasteInput = n;
  });

  assert.ok(createBtn, "deve exibir botao 'Criar chave para Gemini-Saldo'");
  assert.ok(collectText(createBtn).includes("Criar chave para Gemini-Saldo"));
  assert.equal(pasteInput, null, "quando conectado, nao deve exibir campo de colar chave");
  const fullText = collectText(mounted.tree);
  assert.ok(!fullText.includes(createdVal), "nenhum segredo pode vazar no texto renderizado");

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("T204.3: conta desconectada oferece colar chave apenas dentro de 'Usar outra chave'", () => {
  const { React, render } = createMiniReact();
  const ModelsTab = createModelsTabComponent({ react: React });
  const mounted = render(ModelsTab, {
    models: [],
    disabledModels: [],
    activeGroups: [],
    activeGroupsMap: {},
    getModelGroups: () => [],
    modelTests: {},
    modelQualifications: {},
    qualityBench: {},
    quarantines: {},
    vipPolicy: { vipModels: [], blockedModels: [] },
    isConnected: false,
    catalogSnapshot: {
      generated_at: "2026-12-09T20:00:00Z",
      synced_at: "2026-12-09T20:00:00Z",
      hash: "h2",
      source: "cache",
      keys: [],
      groups: [
        {
          id: 30,
          provider_id: "nexusmind_gemini",
          name: "Gemini-Saldo",
          platform: "gemini",
          rate_multiplier: 1,
          has_key: true,
          has_local_secret: false,
          warning: MISSING_LOCAL_SECRET_WARNING,
          needs_key_paste: true,
          endpoints: {},
          accounts: null,
          models: [],
          keys: [],
        },
      ],
    },
    persistFilters: false,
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
  });

  const txt = collectText(mounted.tree);
  assert.ok(txt.includes("Usar outra chave"), "colar a mao deve ficar dentro de 'Usar outra chave'");
});

test("T204.4: listApiKeys (GET /keys) sanitiza segredo antes de gravar cache em localStorage", async () => {
  const storage = createMemoryStorage();
  const secretVal = "fixture-val-list-t204";
  const mockCtx = {
    host: {
      async request() {
        return {
          status: 200,
          body: JSON.stringify({
            code: 0,
            data: {
              items: [{ id: 1, user_id: 1, name: "K1", key: secretVal, group_id: 16, status: "active" }],
              total: 1,
              page: 1,
              page_size: 100,
              pages: 1,
            },
          }),
        };
      },
    },
  };
  const apiClient = createNexusMindApiClient(mockCtx, {
    baseUrl: "https://example.test/api/v1",
    getToken: () => "fixture-session-token",
    storage,
  });
  const res = await apiClient.listApiKeys({ page: 1, page_size: 100 });
  assert.equal(res.status, "live");
  assert.equal(res.data?.items?.[0]?.key, secretVal, "resposta em memoria deve trazer o segredo para sync 0600");
  const storageDump = JSON.stringify(Array.from(storage._map.entries()));
  assert.ok(!storageDump.includes(secretVal), "cache localStorage de /keys nao pode armazenar o segredo");
});
