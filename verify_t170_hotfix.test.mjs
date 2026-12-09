// T170: o proxy de ctx.ui do Buzz lança ao ler chave não injetada; a aba Modelos
// não pode cair por isso. Com token do MCP, a Qualidade não chama o REST do
// channel-monitor-v2 (que responde 401 "Invalid token").
import test from "node:test";
import assert from "node:assert/strict";
import { detectHostBrandIcons, fetchChannelMonitorBundle } from "./plugin.js";

function guardedProxy(allowed) {
  return new Proxy(allowed, {
    get(target, key) {
      if (typeof key === "symbol" || key in target) return target[key];
      throw new Error(`cannot get property "${String(key)}" without inject`);
    },
  });
}

test("T170: detectHostBrandIcons não lança com ctx.ui protegido do host", () => {
  const ctx = guardedProxy({ ui: guardedProxy({ Button: () => null }) });
  const reg = detectHostBrandIcons(ctx);
  assert.deepEqual(reg.foundNames, []);
});

test("T170: token do MCP não chama o channel-monitor-v2 e não gera erro", async () => {
  let calls = 0;
  const ctx = { host: { request: async () => { calls++; return { status: 401, body: "{}" }; } } };
  const bundle = await fetchChannelMonitorBundle(ctx, "mcp_at_teste", { range: "24h" });
  assert.equal(calls, 0);
  for (const k of ["dimensions", "snapshot", "models", "matrix", "errors"]) {
    assert.equal(bundle[k].status, "empty");
    assert.equal(bundle[k].error, undefined);
  }
});
