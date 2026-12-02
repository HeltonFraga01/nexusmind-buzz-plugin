import assert from "node:assert/strict";
import { test } from "node:test";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Mock in-memory localStorage para ambiente Node.js sem warnings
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

test("SPEC-0026 FR-001: DECISION_CONTEXT_MAX_CHARS alinhado com Buzz 1.0.11 (48.000 chars)", () => {
  assert.equal(mod.DECISION_CONTEXT_MAX_CHARS, 48_000);
  assert.equal(typeof mod.sliceDecisionContext, "function");
});

test("SPEC-0026 FR-001: sliceDecisionContext preserva textos <= 48.000 chars integralmente", () => {
  const mediumText = "HEAD_START " + "x".repeat(25_000) + " TAIL_END";
  const out = mod.sliceDecisionContext(mediumText);
  assert.equal(out, mediumText);
  assert.ok(out.includes("HEAD_START"));
  assert.ok(out.includes("TAIL_END"));
  assert.equal(mod.sliceDecisionContext(""), "");
  assert.equal(mod.sliceDecisionContext(null), "");
});

test("SPEC-0026 FR-001: sliceDecisionContext aplica janela head (40%) + tail (60%) acima de 48.000 chars", () => {
  const headMarker = "BEGIN_SPEC_CONTEXT_MARKER";
  const midMarker = "MIDDLE_DROPPED_NOISE_MARKER";
  const tailMarker = "LATEST_GATE_VERDICT_MARKER";
  const huge =
    headMarker +
    "A".repeat(25_000) +
    midMarker +
    "B".repeat(35_000) +
    tailMarker;

  const out = mod.sliceDecisionContext(huge, 48_000);
  assert.ok(out.length <= 48_000, `comprimento ${out.length} excedeu 48.000`);
  assert.ok(out.startsWith(headMarker), "deve preservar o início (head 40%)");
  assert.ok(out.endsWith(tailMarker), "deve preservar o final mais recente (tail 60%)");
  assert.ok(!out.includes(midMarker), "meio redundante deve ser omitido");
  assert.ok(out.includes("omitidos"), "deve incluir marcador claro de omissão central");
});

test("SPEC-0026 AC-001: createNexusMindDecisionProvider envia > 6.000 chars preservando cauda recente até 48k", async () => {
  let capturedPrompt = "";
  const mockCtx = {
    host: {
      request: async (req) => {
        const body = JSON.parse(req.body || "{}");
        capturedPrompt = body.messages?.[body.messages.length - 1]?.content || "";
        return {
          status: 200,
          body: JSON.stringify({
            content: [{ type: "text", text: JSON.stringify({ should_route: { type: "yes_no", probability: 0.92 } }) }],
          }),
        };
      },
    },
  };
  const groups = {
    nexusmind_anthropic: {
      id: "nexusmind_anthropic",
      platformKey: "anthropic",
      groupName: "Anthropic",
      displayName: "NexusMind Anthropic",
      defaultKey: "test-key",
      defaultModel: "claude-sonnet-4-6",
      defaultCtx: 200000,
      defaultOut: 8192,
    },
  };
  const provider = mod.createNexusMindDecisionProvider(mockCtx, groups);
  const longState = "INIT_CONTEXT " + "k".repeat(18_000) + " FINAL_CRITICAL_SIGNAL";
  const res = await provider.decide(
    {
      state: longState,
      questions: { should_route: { type: "yes_no", instructions: "Deve rotear?" } },
    },
    { signal: new AbortController().signal }
  );
  assert.equal(res.outcome, "answered");
  assert.equal(res.answers.should_route.probability, 0.92);
  assert.ok(capturedPrompt.includes("INIT_CONTEXT"), "prompt deve conter início do state");
  assert.ok(capturedPrompt.includes("FINAL_CRITICAL_SIGNAL"), "prompt não pode truncar em 6.000 chars");
});
