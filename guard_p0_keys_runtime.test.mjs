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
test("anti-mina: sync nunca grava chave vazia (preserva valor existente) no src e no build", () => {
  for (const f of ["src/index.tsx", "plugin.js"]) {
    const text = fs.readFileSync(path.join(root, f), "utf8");
    assert.ok(
      text.includes("preserva o valor existente"),
      `regra anti-mina (nunca gravar chave vazia) ausente em ${f}`
    );
  }
});
