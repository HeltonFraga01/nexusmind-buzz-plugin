import assert from "node:assert/strict";
import { test } from "node:test";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginUrl = pathToFileURL(path.resolve(__dirname, "plugin.js")).href;
const mod = await import(pluginUrl);

const SAMPLE_USAGE_FIXTURE = [
  {
    id: 1,
    session_id: "buzz-agent:orgfy-teo:conv-1",
    input_tokens: 1000,
    output_tokens: 200,
    cache_creation_tokens: 100,
    cache_read_tokens: 400,
    actual_cost: 0.12,
    total_cost: 0.15,
    duration_ms: 1200,
    first_token_ms: 300,
  },
  {
    id: 2,
    session_id: "buzz-agent:orgfy-teo:conv-2",
    input_tokens: 2000,
    output_tokens: 500,
    cache_creation_tokens: 0,
    cache_read_tokens: 1500,
    actual_cost: 0.28,
    total_cost: 0.35,
    duration_ms: 3000,
    first_token_ms: 900,
  },
  {
    id: 3,
    session_id: "buzz-agent:orgfy-teo",
    input_tokens: 500,
    output_tokens: 0,
    cache_creation_tokens: 0,
    cache_read_tokens: 0,
    actual_cost: 0.0,
    total_cost: 0.0,
    duration_ms: 5000,
    first_token_ms: null,
    status_code: 502,
  },
  {
    id: 4,
    session_id: "buzz-agent:vip-iris:sess-99",
    input_tokens: 4000,
    output_tokens: 1000,
    cache_creation_tokens: 500,
    cache_read_tokens: 2500,
    actual_cost: 0.85,
    total_cost: 1.0,
    duration_ms: 2100,
    first_token_ms: 450,
  },
  {
    id: 5,
    session_id: null,
    input_tokens: 300,
    output_tokens: 100,
    cache_creation_tokens: 0,
    cache_read_tokens: 0,
    actual_cost: 0.04,
    total_cost: 0.05,
    duration_ms: 800,
    first_token_ms: 200,
  },
  {
    id: 6,
    session_id: "external-client-session-xyz",
    input_tokens: 700,
    output_tokens: 200,
    cache_creation_tokens: 50,
    cache_read_tokens: 50,
    actual_cost: 0.06,
    total_cost: 0.08,
    duration_ms: 1600,
    first_token_ms: 400,
    is_error: true,
  },
];

test("T147: extractAgentFromSessionId extrai slug e classifica sem prefixo como 'não atribuído'", () => {
  assert.equal(mod.extractAgentFromSessionId("buzz-agent:orgfy-teo"), "orgfy-teo");
  assert.equal(mod.extractAgentFromSessionId("buzz-agent:OrgFy-Teo:conv-123"), "orgfy-teo");
  assert.equal(mod.extractAgentFromSessionId("BUZZ-AGENT:vip-iris:abc:def"), "vip-iris");
  assert.equal(mod.extractAgentFromSessionId(null), "não atribuído");
  assert.equal(mod.extractAgentFromSessionId(undefined), "não atribuído");
  assert.equal(mod.extractAgentFromSessionId(""), "não atribuído");
  assert.equal(mod.extractAgentFromSessionId("buzz-agent:"), "não atribuído");
  assert.equal(mod.extractAgentFromSessionId("raw-client-session"), "não atribuído");
});

test("T147: aggregateUsageByAgent calcula requests, tokens, custos, p50/p95 e error_rate por agente", () => {
  const report = mod.aggregateUsageByAgent(SAMPLE_USAGE_FIXTURE);
  assert.deepEqual(
    report.agents.map((a) => a.agent),
    ["vip-iris", "orgfy-teo", "não atribuído"]
  );

  const byAgent = Object.fromEntries(report.agents.map((a) => [a.agent, a]));
  const teo = byAgent["orgfy-teo"];
  assert.equal(teo.requests, 3);
  assert.equal(teo.error_count, 1);
  assert.equal(teo.error_rate, 0.333333);
  assert.deepEqual(teo.tokens, {
    input: 3500,
    output: 700,
    cache_creation: 100,
    cache_read: 1900,
    cache: 2000,
    total: 6200,
  });
  assert.equal(teo.actual_cost, 0.4);
  assert.equal(teo.total_cost, 0.5);
  assert.deepEqual(teo.duration_ms, { p50: 3000, p95: 5000 });
  assert.deepEqual(teo.first_token_ms, { p50: 300, p95: 900 });

  const unattr = byAgent["não atribuído"];
  assert.equal(unattr.requests, 2);
  assert.equal(unattr.error_count, 1);
  assert.equal(unattr.error_rate, 0.5);
  assert.equal(unattr.actual_cost, 0.1);
  assert.equal(unattr.tokens.cache, 100);

  assert.equal(report.totals.requests, 6);
  assert.equal(report.totals.attributed_requests, 4);
  assert.equal(report.totals.unattributed_requests, 2);
  assert.equal(report.totals.error_count, 2);
  assert.equal(report.totals.actual_cost, 1.35);
  assert.equal(report.totals.total_cost, 1.63);
});

test("T147: paridade exata 1:1 entre aggregateUsageByAgent (TS) e scripts/usage_by_agent.py (Python CLI)", () => {
  const tsReport = mod.aggregateUsageByAgent(SAMPLE_USAGE_FIXTURE);
  const tmpFile = path.join(os.tmpdir(), `t147-usage-parity-${process.pid}.json`);
  fs.writeFileSync(tmpFile, JSON.stringify(SAMPLE_USAGE_FIXTURE), "utf-8");
  try {
    const pyOut = execFileSync(
      "python3",
      [path.resolve(__dirname, "scripts/usage_by_agent.py"), "--input", tmpFile, "--compact"],
      { encoding: "utf-8" }
    );
    const pyReport = JSON.parse(pyOut);
    assert.deepEqual(tsReport, pyReport);
  } finally {
    fs.rmSync(tmpFile, { force: true });
  }
});
