import assert from "node:assert/strict";
import { test } from "node:test";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const _mem = new Map();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  writable: true,
  value: {
    getItem: (k) => (_mem.has(String(k)) ? _mem.get(String(k)) : null),
    setItem: (k, v) => _mem.set(String(k), String(v)),
    removeItem: (k) => _mem.delete(String(k)),
    clear: () => _mem.clear(),
  },
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginUrl = pathToFileURL(path.resolve(__dirname, "plugin.js")).href;
const mod = await import(pluginUrl);

const ROUTER_GROUP = {
  id: "nexusmind_router",
  platformKey: "router",
  groupName: "Roteador Local",
  displayName: "NexusMind Local Router (4199)",
  defaultKey: "",
  defaultModel: "tier/vip-iris",
  defaultCtx: 131072,
  defaultOut: 8192,
};

const OPENAI_GROUP = {
  id: "nexusmind_openai",
  platformKey: "openai",
  groupName: "Saldo OpenAI",
  displayName: "NexusMind OpenAI",
  defaultKey: "",
  defaultModel: "gpt-6.1-terra",
  defaultCtx: 131072,
  defaultOut: 8192,
};

const ANTHROPIC_GROUP = {
  id: "nexusmind_anthropic",
  platformKey: "anthropic",
  groupName: "Saldo Claude",
  displayName: "NexusMind Anthropic",
  defaultKey: "",
  defaultModel: "claude-sonnet-4-6",
  defaultCtx: 200000,
  defaultOut: 8192,
};

test("T141: resolveQualityProbeEndpoint envia tier/* para o Roteador Local 4199 e modelos concretos para o gateway remoto", () => {
  assert.ok(mod.LOCAL_ROUTER_BASE_URL.endsWith(":4199"));
  assert.equal(mod.isLocalRouterTierModel("tier/vip-iris"), true);
  assert.equal(mod.isLocalRouterTierModel("tier/diretoria"), true);
  assert.equal(mod.isLocalRouterTierModel("tier/code"), true);
  assert.equal(mod.isLocalRouterTierModel("claude-sonnet-4-6"), false);
  assert.equal(mod.isLocalRouterTierModel("gpt-6.1-terra"), false);

  const epTier = mod.resolveQualityProbeEndpoint("tier/vip-iris", OPENAI_GROUP);
  assert.equal(epTier.isLocalRouter, true);
  assert.equal(epTier.isAnthropic, false);
  assert.equal(epTier.groupId, "nexusmind_router");
  assert.equal(epTier.url, `${mod.LOCAL_ROUTER_BASE_URL}/v1/chat/completions`);

  const epAnthropic = mod.resolveQualityProbeEndpoint("claude-sonnet-4-6", ANTHROPIC_GROUP);
  assert.equal(epAnthropic.isLocalRouter, false);
  assert.equal(epAnthropic.isAnthropic, true);
  assert.equal(epAnthropic.groupId, "nexusmind_anthropic");
  assert.ok(epAnthropic.url.endsWith("/v1/messages"));

  const epOpenai = mod.resolveQualityProbeEndpoint("gpt-6.1-terra", OPENAI_GROUP);
  assert.equal(epOpenai.isLocalRouter, false);
  assert.equal(epOpenai.isAnthropic, false);
  assert.equal(epOpenai.groupId, "nexusmind_openai");
  assert.ok(epOpenai.url.includes("api.nexusmind.digital") && epOpenai.url.endsWith("/v1/chat/completions"));
});

test("T141: runModelQualityProbe em tier/* usa host.spawn (--probe-quality-tier) e captura modelo resolvido", async () => {
  let remoteCalled = false;
  let spawnCmd = "";

  const mockCtx = {
    host: {
      request: async () => {
        remoteCalled = true;
        throw new Error("Nao deveria chamar gateway remoto para tier/*");
      },
      spawn: async (_bin, opts) => {
        spawnCmd = String((opts?.args || []).join(" "));
        const payload = JSON.stringify({
          ok: true,
          status: 200,
          latency_ms: 640,
          headers: {
            "x-nexusmind-actual-model": "gemini-4-hydrogen-sonar",
            "x-nexusmind-provider": "nexusmind_antigravity",
          },
          body: {
            model: "gemini-4-hydrogen-sonar",
            choices: [
              {
                finish_reason: "tool_calls",
                message: {
                  tool_calls: [
                    {
                      function: {
                        name: "check_status",
                        arguments: JSON.stringify({ service: "orgfy" }),
                      },
                    },
                  ],
                },
              },
            ],
          },
        });
        if (opts?.onStdout) opts.onStdout(payload);
        return { exited: Promise.resolve(0) };
      },
    },
  };

  const res = await mod.runModelQualityProbe(mockCtx, "tier/vip-iris", OPENAI_GROUP);
  assert.equal(remoteCalled, false);
  assert.ok(spawnCmd.includes("--probe-quality-tier"));
  assert.ok(spawnCmd.includes("tier/vip-iris"));
  assert.equal(res.online, true);
  assert.equal(res.toolCallOk, true);
  assert.equal(res.streamOk, true);
  assert.equal(res.httpStatus, 200);
  assert.equal(res.group, "nexusmind_router");
  assert.equal(res.endpoint, `${mod.LOCAL_ROUTER_BASE_URL}/v1/chat/completions`);
  assert.equal(res.resolvedModel, "gemini-4-hydrogen-sonar");
  assert.equal(res.resolvedProvider, "nexusmind_antigravity");
  assert.ok(res.qualityScore >= 80);
});

test("T141: runModelQualityProbe em tier/* sem host.spawn faz fallback para roteador local 4199", async () => {
  let calledUrl = "";
  const mockCtx = {
    host: {
      request: async (req) => {
        calledUrl = req.url;
        return {
          status: 200,
          headers: {
            "x-nexusmind-actual-model": "claude-sonnet-4-6",
            "x-nexusmind-provider": "nexusmind_anthropic",
          },
          body: JSON.stringify({
            model: "claude-sonnet-4-6",
            choices: [
              {
                finish_reason: "tool_calls",
                message: {
                  tool_calls: [
                    {
                      function: {
                        name: "check_status",
                        arguments: JSON.stringify({ service: "orgfy" }),
                      },
                    },
                  ],
                },
              },
            ],
          }),
        };
      },
    },
  };

  const res = await mod.runModelQualityProbe(mockCtx, "tier/diretoria", ROUTER_GROUP);
  assert.equal(calledUrl, `${mod.LOCAL_ROUTER_BASE_URL}/v1/chat/completions`);
  assert.equal(res.online, true);
  assert.equal(res.toolCallOk, true);
  assert.equal(res.httpStatus, 200);
  assert.equal(res.group, "nexusmind_router");
  assert.equal(res.resolvedModel, "claude-sonnet-4-6");
});

test("T141: runModelQualityProbe em modelo concreto chama gateway remoto", async () => {
  let calledUrl = "";
  const mockCtx = {
    host: {
      request: async (req) => {
        calledUrl = req.url;
        return {
          status: 200,
          body: JSON.stringify({
            stop_reason: "tool_use",
            content: [{ type: "tool_use", name: "check_status", input: { service: "orgfy" } }],
          }),
        };
      },
    },
  };

  const res = await mod.runModelQualityProbe(mockCtx, "claude-sonnet-4-6", ANTHROPIC_GROUP);
  assert.ok(calledUrl.includes("api.nexusmind.digital") && calledUrl.endsWith("/v1/messages"));
  assert.equal(res.online, true);
  assert.equal(res.toolCallOk, true);
  assert.equal(res.group, "nexusmind_anthropic");
});

test("T141: extractVipLaddersFromControlPlane e applyVipLaddersToControlPlane mantem fonte unica VIP", () => {
  assert.equal(mod.VIP_TIER_GROUP_MAP["tier/vip-iris"], "group/vip-iris");
  assert.equal(mod.VIP_TIER_GROUP_MAP["tier/diretoria"], "group/vip-leadership");

  const rawControlPlane = {
    updatedAt: "2026-12-09T04:00:00Z",
    tierFallbackGroups: {
      "group/vip-iris": [
        { model: "gemini-4-hydrogen-sonar", provider: "nexusmind_antigravity", score: 96 },
        { model: "claude-sonnet-4-6", provider: "nexusmind_anthropic", score: 93 },
      ],
      "group/vip-leadership": [
        { model: "gemini-4-hydrogen-high", provider: "nexusmind_antigravity", score: 95 },
      ],
    },
    manualTierGroups: [],
  };

  const extracted = mod.extractVipLaddersFromControlPlane(rawControlPlane);
  assert.deepEqual(
    extracted["tier/vip-iris"].map((e) => e.model),
    ["gemini-4-hydrogen-sonar", "claude-sonnet-4-6"]
  );
  assert.deepEqual(
    extracted["tier/diretoria"].map((e) => e.model),
    ["gemini-4-hydrogen-high"]
  );

  const parsed = mod.parseVipLadderInput(
    "claude-opus-4-6, gemini-4-hydrogen-high, claude-opus-4-6",
    (m) => (m.includes("claude") ? "nexusmind_anthropic" : "nexusmind_antigravity")
  );
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].provider, "nexusmind_anthropic");
  assert.equal(parsed[1].provider, "nexusmind_antigravity");

  const updated = mod.applyVipLaddersToControlPlane(rawControlPlane, "group/vip-leadership", parsed);
  assert.deepEqual(
    updated.tierFallbackGroups["group/vip-leadership"].map((e) => e.model),
    ["claude-opus-4-6", "gemini-4-hydrogen-high"]
  );
  assert.ok(updated.manualTierGroups.includes("group/vip-leadership"));
  assert.deepEqual(
    updated.tierFallbackGroups["group/vip-iris"].map((e) => e.model),
    ["gemini-4-hydrogen-sonar", "claude-sonnet-4-6"]
  );
});

test("T141: loadVipLaddersFromControlPlane e saveVipLadderToControlPlane leem e gravam em model-control-plane.json", async () => {
  const cpKey = "~/.buzz/.scratch/model-control-plane.json";
  const files = new Map();
  files.set(
    cpKey,
    JSON.stringify({
      tierFallbackGroups: {
        "group/vip-iris": [{ model: "gemini-4-hydrogen-sonar", provider: "nexusmind_antigravity" }],
        "group/vip-leadership": [{ model: "gemini-4-hydrogen-high", provider: "nexusmind_antigravity" }],
      },
      manualTierGroups: [],
    })
  );

  const mockCtx = {
    host: {
      readFile: async (p) => {
        if (!files.has(p)) throw new Error("ENOENT");
        return files.get(p);
      },
      writeFile: async (p, content) => {
        files.set(p, content);
      },
    },
  };

  const loaded = await mod.loadVipLaddersFromControlPlane(mockCtx);
  assert.equal(loaded["tier/vip-iris"][0].model, "gemini-4-hydrogen-sonar");
  assert.equal(loaded["tier/diretoria"][0].model, "gemini-4-hydrogen-high");

  const saveRes = await mod.saveVipLadderToControlPlane(mockCtx, "tier/vip-iris", [
    { model: "claude-sonnet-4-6", provider: "nexusmind_anthropic" },
    { model: "gemini-4-hydrogen-sonar", provider: "nexusmind_antigravity" },
  ]);
  assert.equal(saveRes.ok, true);
  assert.equal(saveRes.groupKey, "group/vip-iris");

  const persisted = JSON.parse(files.get("/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"));
  assert.deepEqual(
    persisted.tierFallbackGroups["group/vip-iris"].map((e) => e.model),
    ["claude-sonnet-4-6", "gemini-4-hydrogen-sonar"]
  );
  assert.ok(persisted.manualTierGroups.includes("group/vip-iris"));
});

test("T141: formatFailoverErrorDisplay e executeAgentFailover exibem HTTP status e mensagem real sem unknown", async () => {
  localStorage.clear();

  const legacyHttp = mod.formatFailoverErrorDisplay({
    id: "fo-1",
    timestamp: "2026-12-09T04:00:00Z",
    agentKey: "agent-1",
    agentName: "OrgFy Teo",
    isVip: false,
    fromModel: "tier/code",
    toModel: "gemini-2.5-flash",
    toProvider: "nexusmind_antigravity",
    reason: "HTTP 502 Bad Gateway: upstream connection reset",
    errorKind: "unknown",
    trigger: "orgfy_event",
    applied: true,
    wokeAgent: true,
  });
  assert.notEqual(legacyHttp.badge, "unknown");
  assert.ok(legacyHttp.badge.includes("HTTP 502"));
  assert.ok(legacyHttp.detail.includes("502") && legacyHttp.detail.includes("upstream"));

  const legacyManual = mod.formatFailoverErrorDisplay({
    id: "fo-2",
    timestamp: "2026-12-09T04:01:00Z",
    agentKey: "agent-2",
    agentName: "OrgFy Iris",
    isVip: true,
    fromModel: "tier/vip-iris",
    toModel: "claude-sonnet-4-6",
    toProvider: "nexusmind_anthropic",
    reason: "Failover manual acionado no Cockpit NexusMind",
    errorKind: "unknown",
    trigger: "manual",
    applied: true,
    wokeAgent: false,
  });
  assert.equal(legacyManual.badge, "manual");
  assert.ok(legacyManual.detail.includes("Failover manual"));

  let savedConfig = null;
  const mockCtx = {
    agents: {
      snapshot: () => ({
        agents: [
          {
            key: "orgfy-teo",
            name: "OrgFy Teo",
            config: { provider: "nexusmind_openai", model: "broken-model-x" },
          },
        ],
      }),
      save: async (_key, cfg) => {
        savedConfig = cfg;
      },
    },
    host: {},
  };

  const vipPolicy = mod.loadVipPolicy();
  const evt = await mod.executeAgentFailover(
    mockCtx,
    { nexusmind_openai: OPENAI_GROUP, nexusmind_anthropic: ANTHROPIC_GROUP },
    {
      agentKeyOrName: "orgfy-teo",
      errorText: "HTTP 404 model_not_found: tier/code not available on remote gateway",
      trigger: "orgfy_event",
      vipPolicy,
      rankingSnapshot: {
        models: [
          {
            model: "codex-auto-review",
            provider: "nexusmind_openai",
            score: 91,
            accessMode: "auto",
            isDisabled: false,
            quarantined: false,
          },
        ],
      },
      wakeAfter: false,
      notify: false,
    }
  );

  assert.equal(evt.applied, true);
  assert.equal(evt.httpStatus, 404);
  assert.ok(evt.errorCause && evt.errorCause.includes("HTTP 404"));
  assert.equal(evt.toModel, "codex-auto-review");
  assert.equal(savedConfig?.config?.model || savedConfig?.model, "codex-auto-review");

  const disp = mod.formatFailoverErrorDisplay(evt);
  assert.ok(disp.badge.includes("HTTP 404"));
  assert.notEqual(disp.badge, "unknown");
});
