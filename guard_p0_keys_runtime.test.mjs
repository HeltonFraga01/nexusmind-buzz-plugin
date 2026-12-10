import assert from "node:assert/strict";
import { test } from "node:test";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import * as nmMod from "./plugin.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const SK_RE = /sk-[0-9a-f]{20,}/;

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]
  );
}

// P0-KEYS-RUNTIME (L-41): teste de guarda — FALHA se aparecer chave literal sk- em src/ ou plugin.js.
test("guarda L-41: zero chave literal sk- em src/ e plugin.js", () => {
  const files = [...walk(path.join(root, "src")), path.join(root, "plugin.js")];
  for (const f of files) {
    const text = fs.readFileSync(f, "utf8");
    assert.ok(!SK_RE.test(text), `chave literal sk- detectada em ${f} (L-41)`);
  }
});

test("guarda: resolveGroupKey exportada no plugin buildado e presente no src", () => {
  assert.equal(typeof nmMod.resolveGroupKey, "function", "plugin.js deve exportar resolveGroupKey");
  const src = fs.readFileSync(path.join(root, "src/index.tsx"), "utf8");
  assert.ok(src.includes("resolveGroupKey"), "src/index.tsx deve conter resolveGroupKey");
});

test("resolveGroupKey le auth.json via ctx.host.readFile com fallback agent/auth.json", async () => {
  const fakeAuth = JSON.stringify({ nexusmind_openai: { type: "api_key", key: "test-key-abc123" } });
  // caminho primario responde
  const ctx = { host: { readFile: async (p) => (p.includes("agent/auth.json") ? "" : fakeAuth) } };
  assert.equal(await nmMod.resolveGroupKey(ctx, "nexusmind_openai"), "test-key-abc123");
  // grupo inexistente -> ""
  assert.equal(await nmMod.resolveGroupKey(ctx, "nexusmind_grok"), "");
  // sem readFile -> ""
  assert.equal(await nmMod.resolveGroupKey({ host: {} }, "nexusmind_openai"), "");
  // fallback: primario vazio, agent/auth.json responde
  const ctx2 = { host: { readFile: async (p) => (p.includes("agent/auth.json") ? fakeAuth : "") } };
  assert.equal(await nmMod.resolveGroupKey(ctx2, "nexusmind_openai"), "test-key-abc123");
});

// Anti-mina (P4): sync NUNCA grava chave vazia — preserva valor existente no auth.json/keychain.
test("anti-mina: sync nunca grava chave vazia (preserva valor existente) no src e no build", async () => {
  const { execFileSync } = await import("node:child_process");
  const os = await import("node:os");

  assert.equal(typeof nmMod.PERSIST_GROUP_SECRETS_PY, "string", "plugin.js deve exportar PERSIST_GROUP_SECRETS_PY");
  const syncSrc = fs.readFileSync(path.join(root, "src/services/group-keys-sync.ts"), "utf8");
  assert.ok(
    syncSrc.includes("if pid and sec:") && syncSrc.includes("canonical_nm"),
    "regra anti-mina (nunca gravar chave vazia) ausente em src/services/group-keys-sync.ts"
  );
  const built = fs.readFileSync(path.join(root, "plugin.js"), "utf8");
  assert.ok(
    built.includes("if pid and sec:") && built.includes("canonical_nm"),
    "regra anti-mina (nunca gravar chave vazia) ausente em plugin.js"
  );

  // Teste comportamental com auth.json temporario (sem tocar ~/.buzz real)
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "nm-anti-mina-"));
  const authPath = path.join(tmpDir, "auth.json");
  try {
    fs.writeFileSync(
      authPath,
      JSON.stringify({ nexusmind_openai: { type: "api_key", key: "existing-secret-preserve-123" } }),
      { mode: 0o600 }
    );
    execFileSync(
      "/usr/local/bin/python3",
      ["-c", nmMod.PERSIST_GROUP_SECRETS_PY, JSON.stringify({
        nexusmind_openai: "",
        nexusmind_gemini: "   ",
        nexusmind_grok: "new-valid-secret-456",
      })],
      {
        env: { ...process.env, HOME: tmpDir, NEXUSMIND_AUTH_JSON_PATH: authPath },
        encoding: "utf8",
      }
    );
    const after = JSON.parse(fs.readFileSync(authPath, "utf8"));
    assert.equal(
      after.nexusmind_openai?.key,
      "existing-secret-preserve-123",
      "chave existente deve ser preservada quando update vier vazio"
    );
    assert.equal(after.nexusmind_gemini, undefined, "chave vazia/espacos nunca deve ser gravada");
    assert.equal(after.nexusmind_grok?.key, "new-valid-secret-456", "chave valida deve ser gravada");
    assert.equal(fs.statSync(authPath).mode & 0o777, 0o600, "auth.json deve manter permissao 0600");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
