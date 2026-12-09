const $s = "127.0.0.1";
const Bs = `http://${$s}:4199`, Rs = "~/.buzz/.scratch/router-telemetry.jsonl";
function gt(t) {
  if (!t) return null;
  try {
    return JSON.parse(t);
  } catch {
    return null;
  }
}
async function ct(t, a) {
  var l;
  if (!((l = t == null ? void 0 : t.host) != null && l.spawn))
    throw new Error("ctx.host.spawn indisponível neste runtime.");
  const e = [
    "import os, sys, subprocess",
    "script = os.path.expanduser('~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/local_router.py')",
    `cmd = [sys.executable, script] + ${JSON.stringify(a)}`,
    "res = subprocess.run(cmd, capture_output=True, text=True)",
    "print(res.stdout or res.stderr)",
    "sys.exit(res.returncode)"
  ].join(`
`);
  let n = "";
  const o = await t.host.spawn("python", {
    args: [e],
    onStdout: (s) => {
      n += s;
    }
  });
  return { code: Number(await o.exited), stdout: n.trim() };
}
async function on(t) {
  try {
    const { stdout: a } = await ct(t, ["--health-json"]), e = gt(a), n = e == null ? void 0 : e.body;
    return e != null && e.ok && (e == null ? void 0 : e.status) === 200 && (n != null && n.ok) ? {
      online: !0,
      service: n.service,
      version: n.version || "2.0",
      pid: n.pid,
      uptime_sec: n.uptime_sec,
      stats: n.stats,
      open_circuits: n.open_circuits || {},
      open_provider_circuits: n.open_provider_circuits || {},
      vip_sticky_policy: n.vip_sticky_policy,
      discovery_report: n.discovery_report || null,
      manualTierGroups: Array.isArray(n.manualTierGroups) ? n.manualTierGroups : [],
      tierFallbackGroups: n.tierFallbackGroups || {}
    } : {
      online: !1,
      open_circuits: {},
      open_provider_circuits: {},
      tierFallbackGroups: {},
      error: (e == null ? void 0 : e.error) || "Roteador local offline na porta 4199"
    };
  } catch (a) {
    return {
      online: !1,
      open_circuits: {},
      open_provider_circuits: {},
      tierFallbackGroups: {},
      error: (a == null ? void 0 : a.message) || "Roteador local offline na porta 4199"
    };
  }
}
async function La(t) {
  var a;
  try {
    const { stdout: e } = await ct(t, ["--metrics-json"]), n = gt(e), o = n == null ? void 0 : n.body;
    if (n != null && n.ok && (n == null ? void 0 : n.status) === 200 && (o != null && o.ok))
      return {
        online: !0,
        window_size: Number(o.window_size || 0),
        ok_count: Number(o.ok_count || 0),
        failed_count: Number(o.failed_count || 0),
        success_rate_pct: Number(o.success_rate_pct ?? 100),
        hops_recovered: Number(o.hops_recovered || 0),
        p50_latency_ms: Number(o.p50_latency_ms || 0),
        by_tier: o.by_tier || {},
        by_model: o.by_model || {},
        absorbed_errors: o.absorbed_errors || {},
        open_circuits: o.open_circuits || {},
        open_provider_circuits: o.open_provider_circuits || {},
        recent_events: Array.isArray(o.recent_events) ? o.recent_events : []
      };
  } catch {
  }
  if (typeof ((a = t == null ? void 0 : t.host) == null ? void 0 : a.readFile) == "function")
    for (const e of [
      Rs,
      "/Users/heltonfraga/.buzz/.scratch/router-telemetry.jsonl"
    ])
      try {
        const n = await t.host.readFile(e);
        if (!n) continue;
        const r = (typeof n == "string" ? n : new TextDecoder().decode(n)).split(`
`).filter((g) => g.trim().length > 0).slice(-300), l = [];
        for (const g of r) {
          const f = gt(g);
          f && l.push(f);
        }
        const s = l.filter((g) => Number(g.status) === 200).length, d = l.filter((g) => Number(g.status) === 200 && Number(g.hop) > 0).length, i = l.map((g) => Number(g.latency_ms || 0)).filter((g) => g > 0).sort((g, f) => g - f), c = i.length > 0 ? i[Math.floor(i.length / 2)] : 0, m = {}, u = {}, p = {};
        for (const g of l) {
          const f = String(g.requested_model || "unknown");
          if (m[f] = (m[f] || 0) + 1, g.actual_model) {
            const b = `${g.actual_model} (${g.provider || "nexusmind"})`;
            u[b] = (u[b] || 0) + 1;
          }
          for (const b of g.failed_attempts || []) {
            const v = `${b.model} HTTP ${b.status}`;
            p[v] = (p[v] || 0) + 1;
          }
        }
        return {
          online: !1,
          window_size: l.length,
          ok_count: s,
          failed_count: l.length - s,
          success_rate_pct: l.length > 0 ? Math.round(s / l.length * 1e4) / 100 : 100,
          hops_recovered: d,
          p50_latency_ms: c,
          by_tier: m,
          by_model: u,
          absorbed_errors: p,
          open_circuits: {},
          open_provider_circuits: {},
          recent_events: l.slice(-20).reverse()
        };
      } catch {
      }
  return {
    online: !1,
    window_size: 0,
    ok_count: 0,
    failed_count: 0,
    success_rate_pct: 100,
    hops_recovered: 0,
    p50_latency_ms: 0,
    by_tier: {},
    by_model: {},
    absorbed_errors: {},
    open_circuits: {},
    open_provider_circuits: {},
    recent_events: []
  };
}
async function Cr(t) {
  try {
    const { stdout: a } = await ct(t, ["--reset-circuits"]), e = gt(a), n = e == null ? void 0 : e.body;
    return e != null && e.ok && (e == null ? void 0 : e.status) === 200 && (n != null && n.ok) ? {
      ok: !0,
      message: `Circuitos limpos: ${n.models_cleared ?? 0} modelo(s) e ${n.providers_cleared ?? 0} provedor(es).`
    } : { ok: !1, message: (e == null ? void 0 : e.error) || "Falha ao limpar circuitos." };
  } catch (a) {
    return { ok: !1, message: (a == null ? void 0 : a.message) || "Roteador local não respondeu." };
  }
}
async function Ds(t) {
  try {
    const { code: a } = await ct(t, ["--start-daemon"]);
    if (a !== 0)
      return { ok: !1, message: `Falha ao iniciar roteador (exit ${a}).` };
    await new Promise((n) => setTimeout(n, 900));
    const e = await on(t);
    return e.online ? {
      ok: !0,
      message: `Roteador Local v${e.version || "2.0"} ativo na porta 4199 (PID ${e.pid || "-"}).`
    } : {
      ok: !1,
      message: "Processo disparado, mas /health ainda não respondeu. Verifique ~/.buzz/.scratch/local-router.log."
    };
  } catch (a) {
    return { ok: !1, message: `Erro ao iniciar roteador: ${(a == null ? void 0 : a.message) || String(a)}` };
  }
}
async function qs(t) {
  try {
    const { code: a } = await ct(t, ["--stop-daemon"]);
    return a === 0 ? { ok: !0, message: "Roteador local parado." } : { ok: !1, message: `Falha ao parar roteador (exit ${a}).` };
  } catch (a) {
    return { ok: !1, message: `Erro ao parar roteador: ${(a == null ? void 0 : a.message) || String(a)}` };
  }
}
async function Nr(t) {
  try {
    const { code: a, stdout: e } = await ct(t, ["--register-provider"]);
    return a === 0 ? { ok: !0, message: "Provedor nexusmind_router registrado no Goose e no Pi." } : { ok: !1, message: `Falha ao registrar provedor (exit ${a}): ${e.slice(0, 140)}` };
  } catch (a) {
    return { ok: !1, message: `Erro ao registrar provedor: ${(a == null ? void 0 : a.message) || String(a)}` };
  }
}
async function Us(t, a = {}) {
  try {
    const e = ["--discover-and-eval", "--max-models", String(a.maxModels ?? 80)];
    a.force && e.push("--force");
    const { code: n, stdout: o } = await ct(t, e), r = gt(o);
    return n === 0 && (r != null && r.ok) ? {
      ok: !0,
      report: r,
      message: `Descoberta 4 APIs concluída: ${r.totalCatalog4Apis ?? 0} modelos no catálogo, ${r.activeCandidates ?? 0} ativos, ${r.approvedCount ?? 0} aprovados (${r.autoApprovedCount ?? 0} Auto · ${r.vipApprovedCount ?? 0} VIP).`
    } : { ok: !1, message: `Falha na descoberta/eval (exit ${n}): ${o.slice(0, 140)}` };
  } catch (e) {
    return { ok: !1, message: `Erro ao descobrir/testar modelos: ${(e == null ? void 0 : e.message) || String(e)}` };
  }
}
async function js(t) {
  try {
    const { code: a, stdout: e } = await ct(t, ["--install-launchagent"]), n = gt(e);
    return a === 0 && (n != null && n.ok) ? {
      ok: !0,
      message: n.loaded ? `LaunchAgent instalado e ativo (${n.label}). Sobrevive a reinícios do Mac.` : `Plist gravado em ${n.plist_path}. Execute launchctl bootstrap se necessário.`
    } : { ok: !1, message: `Falha ao instalar LaunchAgent (exit ${a}).` };
  } catch (a) {
    return { ok: !1, message: `Erro ao instalar LaunchAgent: ${(a == null ? void 0 : a.message) || String(a)}` };
  }
}
async function Mr(t, a) {
  const e = Date.now();
  try {
    const { stdout: n } = await ct(t, ["--probe-tier", a]), o = gt(n), r = (o == null ? void 0 : o.headers) || {};
    return {
      tier: a,
      ok: !!(o != null && o.ok && (o == null ? void 0 : o.status) === 200),
      status: Number((o == null ? void 0 : o.status) || 0),
      actualModel: r["x-nexusmind-actual-model"] || null,
      provider: r["x-nexusmind-provider"] || null,
      hop: Number(r["x-nexusmind-fallback-hop"] || 0),
      latencyMs: Number((o == null ? void 0 : o.latency_ms) || Date.now() - e),
      error: o != null && o.ok ? void 0 : String((o == null ? void 0 : o.error) || `HTTP ${(o == null ? void 0 : o.status) || "ERR"}`).slice(0, 140)
    };
  } catch (n) {
    return {
      tier: a,
      ok: !1,
      status: 0,
      actualModel: null,
      provider: null,
      hop: 0,
      latencyMs: Date.now() - e,
      error: (n == null ? void 0 : n.message) || "Falha de comunicação com roteador local"
    };
  }
}
async function Gs(t, a) {
  const e = Date.now(), { stdout: n } = await ct(t, ["--probe-quality-tier", a]), o = gt(n);
  return !o || typeof o != "object" ? {
    ok: !1,
    status: 0,
    body: null,
    headers: {},
    latencyMs: Date.now() - e,
    error: n ? n.slice(0, 180) : "Resposta inválida do roteador local"
  } : {
    ok: !!(o.ok && Number(o.status) >= 200 && Number(o.status) < 300),
    status: Number(o.status || 0),
    body: o.body,
    headers: o.headers || {},
    latencyMs: Number(o.latency_ms || Date.now() - e),
    error: o.error ? String(o.error) : void 0
  };
}
async function Ar(t, a, e) {
  try {
    const { code: n, stdout: o } = await ct(t, [
      "--set-tier-ladder",
      a,
      JSON.stringify(e)
    ]), r = gt(o);
    return n === 0 && (r != null && r.ok) ? {
      ok: !0,
      message: `Escada manual salva para ${a} (${e.length} modelo${e.length === 1 ? "" : "s"}). Roteador atualizado ao vivo.`
    } : { ok: !1, message: (r == null ? void 0 : r.error) || `Falha ao salvar escada (exit ${n}): ${o.slice(0, 140)}` };
  } catch (n) {
    return { ok: !1, message: `Erro ao salvar escada manual: ${(n == null ? void 0 : n.message) || String(n)}` };
  }
}
async function Ks(t, a) {
  try {
    const { code: e, stdout: n } = await ct(t, ["--clear-tier-ladder", a]), o = gt(n);
    return e === 0 && (o != null && o.ok) ? {
      ok: !0,
      message: `Tier ${a} restaurado para ordenação automática.`
    } : { ok: !1, message: (o == null ? void 0 : o.error) || `Falha ao restaurar tier (exit ${e}).` };
  } catch (e) {
    return { ok: !1, message: `Erro ao restaurar tier: ${(e == null ? void 0 : e.message) || String(e)}` };
  }
}
async function Ws(t, a, e) {
  try {
    const { code: n, stdout: o } = await ct(t, ["--qualify-model", a, e]), r = gt(o);
    return n === 0 && (r != null && r.ok) ? {
      ok: !0,
      model: String(r.model || a),
      provider: String(r.provider || e),
      online: !!r.online,
      toolCallOk: !!r.toolCallOk,
      schemaFidelity: Number(r.schemaFidelity || 0),
      evalApproved: !!r.evalApproved,
      evalScore: Number(r.evalScore || 0),
      tierScores: r.tierScores || {},
      latencyMs: typeof r.latencyMs == "number" ? r.latencyMs : null,
      policyState: r.policyState,
      qualifiedTiers: Array.isArray(r.qualifiedTiers) ? r.qualifiedTiers : [],
      error: r.error || null,
      testedAt: r.testedAt
    } : {
      ok: !1,
      model: a,
      provider: e,
      online: !1,
      toolCallOk: !1,
      schemaFidelity: 0,
      evalApproved: !1,
      evalScore: 0,
      latencyMs: null,
      qualifiedTiers: [],
      error: (r == null ? void 0 : r.error) || `Falha na qualificação (exit ${n}): ${o.slice(0, 120)}`
    };
  } catch (n) {
    return {
      ok: !1,
      model: a,
      provider: e,
      online: !1,
      toolCallOk: !1,
      schemaFidelity: 0,
      evalApproved: !1,
      evalScore: 0,
      latencyMs: null,
      qualifiedTiers: [],
      error: (n == null ? void 0 : n.message) || "Erro ao executar teste de qualificação"
    };
  }
}
const Vs = {
  "tier/vip-iris": "group/vip-iris",
  "tier/diretoria": "group/vip-leadership"
}, Tr = [
  "~/.buzz/.scratch/model-control-plane.json",
  "/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"
], Er = "nexusmind_vip_policy_v1", Hs = "/Users/heltonfraga/.buzz/.scratch/nexusmind-routing-policy.json", ro = [
  "gpt-6.1-terra",
  "claude-sonnet-4-6",
  "claude-sonnet-5-5",
  "claude-opus-4-6",
  "claude-opus-4-6-thinking",
  "claude-opus-5-5"
], pn = [
  "OrgFy Iris",
  "OrgFy Bento",
  "Conselho *"
], so = [
  "claude-sonnet-4-6",
  "claude-sonnet-5-5",
  "claude-opus-4-6",
  "gpt-6.1-terra"
], Un = {
  version: 1,
  vipModels: [...ro],
  blockedModels: [],
  vipAgentPatterns: [...pn],
  vipFallbackChain: [...so],
  autoProtectAnthropic: !0,
  explicitAutoOverrides: []
};
function lt(t) {
  return String(t || "").trim().toLowerCase();
}
function Je(t) {
  const a = /* @__PURE__ */ new Set(), e = [];
  for (const n of t) {
    const o = String(n || "").trim();
    if (!o) continue;
    const r = o.toLowerCase();
    a.has(r) || (a.add(r), e.push(o));
  }
  return e;
}
function Qs(t, a) {
  const e = lt(t);
  return e ? a === "nexusmind_anthropic" ? !0 : e === "gpt-6.1-terra" || e.startsWith("claude-opus") || e.startsWith("claude-sonnet-5") || e === "claude-sonnet-4-6" || e.startsWith("gpt-6") || e.startsWith("gpt-5") : !1;
}
function Gt() {
  var t, a, e, n;
  try {
    const o = (a = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.getItem) == null ? void 0 : a.call(t, Er);
    if (!o) {
      const l = [];
      try {
        const s = (n = (e = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : e.getItem) == null ? void 0 : n.call(e, "nexusmind_routing_policy");
        if (s) {
          const d = JSON.parse(s);
          Array.isArray(d == null ? void 0 : d.autoAssignBlocked) && l.push(...d.autoAssignBlocked.map(String));
        }
      } catch {
      }
      return {
        ...Un,
        blockedModels: Je(l)
      };
    }
    const r = JSON.parse(o);
    return {
      version: 1,
      vipModels: Array.isArray(r == null ? void 0 : r.vipModels) ? Je(r.vipModels) : [...ro],
      blockedModels: Array.isArray(r == null ? void 0 : r.blockedModels) ? Je(r.blockedModels) : [],
      vipAgentPatterns: Array.isArray(r == null ? void 0 : r.vipAgentPatterns) && r.vipAgentPatterns.length > 0 ? Je([...r.vipAgentPatterns, "OrgFy Bento"]) : [...pn],
      vipFallbackChain: Array.isArray(r == null ? void 0 : r.vipFallbackChain) && r.vipFallbackChain.length > 0 ? Je(r.vipFallbackChain) : [...so],
      autoProtectAnthropic: (r == null ? void 0 : r.autoProtectAnthropic) !== !1,
      explicitAutoOverrides: Array.isArray(r == null ? void 0 : r.explicitAutoOverrides) ? Je(r.explicitAutoOverrides) : []
    };
  } catch {
    return { ...Un };
  }
}
async function Ga(t, a, e) {
  var i, c, m, u;
  const n = {
    version: 1,
    vipModels: Je(a.vipModels || []),
    blockedModels: Je(a.blockedModels || []),
    vipAgentPatterns: Je(a.vipAgentPatterns || pn),
    vipFallbackChain: Je(a.vipFallbackChain || so),
    autoProtectAnthropic: a.autoProtectAnthropic !== !1,
    explicitAutoOverrides: Je(a.explicitAutoOverrides || [])
  };
  let o = Array.isArray(e) ? Je(e) : [];
  if (!Array.isArray(e))
    try {
      const p = (c = (i = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : i.getItem) == null ? void 0 : c.call(i, "nexusmind_disabled_models");
      if (p) {
        const g = JSON.parse(p);
        Array.isArray(g) && (o = Je(g.map(String)));
      }
    } catch {
    }
  try {
    (u = (m = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : m.setItem) == null || u.call(m, Er, JSON.stringify(n));
  } catch {
  }
  const r = {
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    vipModels: n.vipModels,
    blockedModels: Je([...n.blockedModels, ...o]),
    disabledModels: o,
    vipPolicy: n
  }, l = JSON.stringify(r, null, 2) + `
`, s = t == null ? void 0 : t.host;
  let d = !1;
  if (typeof (s == null ? void 0 : s.writeFile) == "function")
    try {
      await s.writeFile(Hs, l), d = !0;
    } catch {
    }
  if (!d && typeof (s == null ? void 0 : s.spawn) == "function")
    try {
      const p = [
        "import os",
        "path = os.path.expanduser('~/.buzz/.scratch/nexusmind-routing-policy.json')",
        "os.makedirs(os.path.dirname(path), exist_ok=True)",
        `data = ${JSON.stringify(l)}`,
        "tmp = path + '.tmp'",
        "with open(tmp, 'w', encoding='utf-8') as f: f.write(data)",
        "os.replace(tmp, path)"
      ].join(`
`);
      await (await s.spawn("python", { args: [p] })).exited;
    } catch {
    }
}
function Qt(t, a = Un) {
  const e = lt(t);
  if (!e) return !1;
  for (const n of a.vipAgentPatterns || pn) {
    const o = lt(n);
    if (o) {
      if (o.endsWith("*")) {
        const r = o.slice(0, -1).trim();
        if (r && (e.startsWith(r) || e.includes(r))) return !0;
      } else if (e === o || e.includes(o))
        return !0;
    }
  }
  return !1;
}
function ua(t, a, e, n) {
  const o = lt(t);
  return !o || (n || []).some((r) => lt(r) === o) || (e.blockedModels || []).some((r) => lt(r) === o) ? "blocked" : (e.explicitAutoOverrides || []).some((r) => lt(r) === o) ? "auto" : (e.vipModels || []).some((r) => lt(r) === o) || e.autoProtectAnthropic && a === "nexusmind_anthropic" ? "vip" : "auto";
}
function jn(t, a, e) {
  const n = lt(a), o = (d) => (d || []).filter((i) => lt(i) !== n), r = o(t.vipModels), l = o(t.blockedModels), s = o(t.explicitAutoOverrides);
  return e === "vip" ? r.push(a) : e === "blocked" ? l.push(a) : s.push(a), {
    ...t,
    vipModels: Je(r),
    blockedModels: Je(l),
    explicitAutoOverrides: Je(s)
  };
}
function zr(t, a) {
  let e = {
    ...t,
    autoProtectAnthropic: !0,
    vipModels: Je([...t.vipModels, ...ro])
  };
  for (const n of a || [])
    Qs(n.id, n.primaryGroup) && (e = jn(e, n.id, "vip"));
  return e;
}
function Gn(t, a) {
  const e = String(a || "").trim();
  if (!e) return t;
  const n = lt(e);
  return (t.vipAgentPatterns || []).some((r) => lt(r) === n) ? {
    ...t,
    vipAgentPatterns: t.vipAgentPatterns.filter((r) => lt(r) !== n)
  } : {
    ...t,
    vipAgentPatterns: Je([...t.vipAgentPatterns, e])
  };
}
function rn(t) {
  if (!Array.isArray(t)) return [];
  const a = /* @__PURE__ */ new Set(), e = [];
  for (const n of t) {
    if (!n || typeof n != "object") continue;
    const o = String(n.model || "").trim(), r = String(n.provider || "").trim() || "nexusmind_openai";
    if (!o) continue;
    const l = `${o.toLowerCase()}::${r.toLowerCase()}`;
    a.has(l) || (a.add(l), e.push({
      model: o,
      provider: r,
      ...typeof n.score == "number" ? { score: n.score } : {},
      ...typeof n.manual == "boolean" ? { manual: n.manual } : {}
    }));
  }
  return e;
}
function Js(t) {
  const a = (t && typeof t == "object" ? t.tierFallbackGroups : null) || {};
  return {
    "tier/vip-iris": rn(a["group/vip-iris"]),
    "tier/diretoria": rn(a["group/vip-leadership"]),
    manualTierGroups: Array.isArray(t == null ? void 0 : t.manualTierGroups) ? t.manualTierGroups.map(String) : [],
    updatedAt: typeof (t == null ? void 0 : t.updatedAt) == "string" ? t.updatedAt : void 0
  };
}
function Xs(t, a, e) {
  const n = t && typeof t == "object" ? { ...t } : {}, o = n.tierFallbackGroups && typeof n.tierFallbackGroups == "object" ? { ...n.tierFallbackGroups } : {}, r = rn(e).map((s) => ({
    ...s,
    manual: !0
  }));
  o[a] = r;
  const l = new Set(
    Array.isArray(n.manualTierGroups) ? n.manualTierGroups.map(String) : []
  );
  return l.add(a), {
    ...n,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    manualTierGroups: Array.from(l),
    tierFallbackGroups: o
  };
}
function Ys(t, a) {
  const e = String(t || "").split(/[,\n]+/).map((r) => r.trim()).filter(Boolean), n = /* @__PURE__ */ new Set(), o = [];
  for (const r of e) {
    let l = r, s = "";
    const d = r.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (d)
      l = d[1].trim(), s = d[2].trim();
    else if (r.includes("@") && !r.startsWith("@")) {
      const [c, m] = r.split("@", 2);
      l = c.trim(), s = m.trim();
    }
    if (!l) continue;
    s || (s = String(a(l) || "nexusmind_openai").trim()), s.startsWith("nexusmind_") || (s = `nexusmind_${s}`);
    const i = l.toLowerCase();
    n.has(i) || (n.add(i), o.push({ model: l, provider: s, manual: !0 }));
  }
  return o;
}
async function Pr(t) {
  const a = t == null ? void 0 : t.host;
  if (typeof (a == null ? void 0 : a.readFile) == "function")
    for (const e of Tr)
      try {
        const n = await a.readFile(e);
        if (!n) continue;
        const o = typeof n == "string" ? n : new TextDecoder().decode(n), r = JSON.parse(o);
        if (r && typeof r == "object") return r;
      } catch {
      }
  if (typeof (a == null ? void 0 : a.spawn) == "function")
    try {
      const e = [
        "import os",
        "p = os.path.expanduser('~/.buzz/.scratch/model-control-plane.json')",
        "print(open(p, 'r', encoding='utf-8').read()) if os.path.exists(p) else print('')"
      ].join(`
`);
      let n = "";
      await (await a.spawn("python", {
        args: [e],
        onStdout: (l) => {
          n += l;
        }
      })).exited;
      const r = n.trim();
      if (r) {
        const l = JSON.parse(r);
        if (l && typeof l == "object") return l;
      }
    } catch {
    }
  return null;
}
async function Zs(t) {
  const a = await Pr(t);
  return a ? Js(a) : null;
}
async function ei(t, a, e) {
  const n = Vs[a], o = rn(e).map((l) => ({
    model: l.model,
    provider: l.provider
  }));
  if (o.length === 0)
    return { ok: !1, message: `Informe ao menos 1 modelo para ${a}.`, groupKey: n };
  const r = t == null ? void 0 : t.host;
  if (typeof (r == null ? void 0 : r.spawn) == "function") {
    const l = await Ar(t, n, o);
    return { ok: l.ok, message: l.message, groupKey: n };
  }
  if (typeof (r == null ? void 0 : r.writeFile) == "function")
    try {
      const l = await Pr(t) || {}, s = Xs(l, n, o);
      return await r.writeFile(Tr[1], JSON.stringify(s, null, 2) + `
`), {
        ok: !0,
        message: `Escada ${a} (${n}) gravada em model-control-plane.json (${o.length} modelos).`,
        groupKey: n
      };
    } catch (l) {
      return { ok: !1, message: `Erro ao gravar model-control-plane.json: ${(l == null ? void 0 : l.message) || l}`, groupKey: n };
    }
  return { ok: !1, message: "Host indisponível para gravar model-control-plane.json.", groupKey: n };
}
const Kn = 48e3;
function ti(t, a = Kn) {
  const e = String(t ?? ""), n = Math.max(256, Math.floor(Number(a) || Kn));
  if (e.length <= n) return e;
  const o = (u) => `

[... ${u} caracteres centrais omitidos para respeitar o limite de ${n} chars ...]

`, r = o(e.length), l = Math.max(64, n - r.length), s = Math.floor(l * 0.4), d = l - s, i = Math.max(0, e.length - s - d), c = o(i), m = e.slice(0, s) + c + e.slice(e.length - d);
  return m.length <= n ? m : m.slice(0, n);
}
function bt(t) {
  const a = String(t || "").trim().toLowerCase();
  return a.includes(":free") || a.includes("-free") || a.includes("/free") || a.endsWith("free") || a.startsWith("pol/") || a.startsWith("pollinations/");
}
function at(t) {
  const a = String(t || "").trim().toLowerCase();
  return a ? a === "haiku" || a === "flash" || a === "nex-n2-pro" || a === "grok-4.5" || a === "grok-4.5-latest" || a.startsWith("pol/") || a.startsWith("pollinations/") || a.includes("pol/community/") || a.includes("pollinations/community/") || a.includes("gemini-3.8-flash-medium") || a.includes("gemini-4-hydrogen-medium") || a.includes("mistral-large-4-1t-a52b") || a.includes("gemini-3-pro-low") || a.includes("gemini-3-pro-high") || a.includes("claude-sonnet-5-5") || a.includes("claude-opus-5-5") || a.includes("minimax-m3.1-flash") || a.startsWith("auto/") || a.includes("tab_flash") || a.includes("tab_jump") || a.includes("autocomplete") || a.includes("fim-") || a.includes("embedding") || a.includes("rerank") || a.includes("whisper") || a.includes("tts") || a.includes("imagen") || a.includes("-image") || a.includes("dall-e") || a.includes("moderation") || a.includes("safety-guard") || a.endsWith(":batch") : !0;
}
function io(t, a) {
  const e = String(t || "").toLowerCase();
  let n = 55, o = 50;
  return /(opus|gpt-5|gpt-6|claude-sonnet-5|claude-opus-5|gemini-3\.?5?-pro|gemini-2\.5-pro|grok-4\.5)/.test(e) ? n = 92 : /(claude-sonnet-4-6|sonnet|deepseek-r1|deepseek-v3|qwen3-coder|mistral-large|grok-4|codestral)/.test(e) ? n = 84 : /(gemini-3\.8-flash|gemini-2\.5-flash|haiku|flash|devstral|nemotron|kimi)/.test(e) ? n = 74 : /(mini|lite|nano|8b|7b|3b)/.test(e) && (n = 58), a === "decision" || a === "tier1_fast" ? /(flash|haiku|mini|fast|lite|gemma|devstral)/.test(e) ? o = 95 : /(sonnet|mistral-large)/.test(e) ? o = 70 : /(opus|thinking|r1)/.test(e) && (o = 35) : a === "tier2_balanced" ? /(claude-sonnet-4-6|sonnet|mistral-large|gemini-3\.8-flash-medium|grok-4|qwen3-coder)/.test(e) ? o = 95 : /(pro|opus|flash)/.test(e) && (o = 75) : a === "tier3_frontier" ? /(opus|gpt-5|gpt-6|claude-sonnet-5|gemini-3\.?5?-pro|grok-4\.5)/.test(e) ? o = 98 : /(sonnet-4-6|thinking|reasoning|mistral-large)/.test(e) ? o = 82 : /(nano|tiny|mini|lite)/.test(e) && (o = 25) : a === "reasoning" && (/(thinking|reasoning|r1|opus-4-6|opus-5|o3|gpt-5)/.test(e) ? o = 98 : /(sonnet|pro|grok-4)/.test(e) && (o = 75)), { capability: n, tierMatch: o };
}
function ai() {
  var t, a;
  try {
    const e = (a = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.getItem) == null ? void 0 : a.call(t, "nexusmind_disabled_models");
    if (!e) return /* @__PURE__ */ new Set();
    const n = JSON.parse(e);
    return Array.isArray(n) ? new Set(n.map((o) => String(o))) : /* @__PURE__ */ new Set();
  } catch {
    return /* @__PURE__ */ new Set();
  }
}
async function Lr(t, a, e) {
  const n = t == null ? void 0 : t.host;
  if (typeof (n == null ? void 0 : n.request) != "function")
    return { online: !1, latencyMs: null, error: "ctx.host.request indisponível" };
  const o = e.platformKey === "anthropic" || e.id === "nexusmind_anthropic", r = o ? "https://api.nexusmind.digital/v1/messages" : "https://api.nexusmind.digital/v1/chat/completions", l = o ? {
    "x-api-key": e.defaultKey,
    Authorization: `Bearer ${e.defaultKey}`,
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindRouter"
  } : {
    Authorization: `Bearer ${e.defaultKey}`,
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindRouter"
  }, s = Date.now();
  try {
    const d = o ? {
      model: a,
      messages: [{ role: "user", content: "ok" }],
      max_tokens: 16,
      tools: [{ name: "ping", description: "healthcheck", input_schema: { type: "object", properties: {} } }]
    } : {
      model: a,
      messages: [{ role: "user", content: "ok" }],
      max_tokens: 5,
      tools: [{ type: "function", function: { name: "ping", description: "healthcheck", parameters: { type: "object", properties: {} } } }]
    }, i = await n.request({
      url: r,
      method: "POST",
      headers: l,
      body: JSON.stringify(d),
      timeoutMs: 9e3
    }), c = Date.now() - s;
    return (i == null ? void 0 : i.status) >= 200 && (i == null ? void 0 : i.status) < 300 ? { online: !0, latencyMs: c } : { online: !1, latencyMs: c, error: `HTTP ${(i == null ? void 0 : i.status) ?? "err"}` };
  } catch (d) {
    return { online: !1, latencyMs: Date.now() - s, error: String((d == null ? void 0 : d.message) || d).slice(0, 100) };
  }
}
async function sn(t, a, e = {}) {
  var w, C;
  const n = e.tier || "tier2_balanced";
  let o = {};
  try {
    const h = (C = (w = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : w.getItem) == null ? void 0 : C.call(w, "nexusmind_routing_policy");
    h && (o = JSON.parse(h) || {});
  } catch {
  }
  const r = !!e.is_vip, l = r ? !1 : e.prefer_free !== void 0 ? !!e.prefer_free : !!o.forceFree, s = r ? !0 : e.avoid_free !== !1 && !l, d = Math.max(1, Math.min(8, Number(e.max_probes || 5))), i = ai(), c = new Set((o.autoAssignBlocked || []).map((h) => String(h || "").trim().toLowerCase()).filter(Boolean)), m = /* @__PURE__ */ new Set([
    ...(e.exclude_models || []).map((h) => String(h || "").trim().toLowerCase()).filter(Boolean),
    ...c
  ]), u = t == null ? void 0 : t.host, p = /* @__PURE__ */ new Map();
  if (typeof (u == null ? void 0 : u.request) == "function" && await Promise.all(
    Object.values(a).filter((h) => !!h.defaultKey).map(async (h) => {
      try {
        const M = await u.request({
          url: "https://api.nexusmind.digital/v1/models",
          method: "GET",
          headers: {
            Authorization: `Bearer ${h.defaultKey}`,
            "User-Agent": "BuzzDesktop/NexusMindRouter"
          },
          timeoutMs: 8e3
        });
        if ((M == null ? void 0 : M.status) >= 200 && (M == null ? void 0 : M.status) < 300 && (M != null && M.body)) {
          const N = JSON.parse(M.body);
          for (const k of Array.isArray(N == null ? void 0 : N.data) ? N.data : []) {
            const x = String((k == null ? void 0 : k.id) || "").trim();
            !x || at(x) || i.has(x) || m.has(x.toLowerCase()) || p.has(x) || p.set(x, { id: x, group: h });
          }
        }
      } catch {
      }
    })
  ), p.size === 0)
    for (const h of Object.values(a))
      !i.has(h.defaultModel) && !m.has(h.defaultModel.toLowerCase()) && p.set(h.defaultModel, { id: h.defaultModel, group: h });
  let g = Array.from(p.values());
  if (l) {
    const h = g.filter((M) => bt(M.id));
    h.length > 0 && (g = h);
  } else if (s) {
    const h = g.filter((M) => !bt(M.id));
    h.length > 0 && (g = h);
  }
  const f = g.map((h) => {
    const { capability: M, tierMatch: N } = io(h.id, n), k = N * 0.65 + M * 0.35;
    return { ...h, capability: M, tierMatch: N, preScore: k };
  }).sort((h, M) => M.preScore - h.preScore).slice(0, d), b = await Promise.all(
    f.map(async (h) => {
      const M = await Lr(t, h.id, h.group), N = n === "decision" || n === "tier1_fast" ? 8 : 3.5, k = M.latencyMs !== null ? Math.min(35, M.latencyMs / 1e3 * N) : 35, x = M.online ? Number((h.preScore - k).toFixed(2)) : -1;
      return {
        model: h.id,
        group: h.group.id,
        platform: h.group.platformKey,
        tierMatch: h.tierMatch,
        capabilityScore: h.capability,
        latencyMs: M.latencyMs,
        combinedScore: x,
        online: M.online,
        isFree: bt(h.id),
        error: M.error
      };
    })
  );
  b.sort((h, M) => h.online !== M.online ? h.online ? -1 : 1 : M.combinedScore !== h.combinedScore ? M.combinedScore - h.combinedScore : (h.latencyMs ?? 999999) - (M.latencyMs ?? 999999));
  const v = b.find((h) => h.online) || null;
  return {
    ok: !!v,
    tier: n,
    selectedModel: (v == null ? void 0 : v.model) || null,
    selectedGroup: (v == null ? void 0 : v.group) || null,
    selectedPlatform: (v == null ? void 0 : v.platform) || null,
    selectedLatencyMs: (v == null ? void 0 : v.latencyMs) ?? null,
    selectedScore: (v == null ? void 0 : v.combinedScore) ?? null,
    candidatesTested: b.length,
    ranking: b,
    message: v ? `Melhor modelo para '${n}': ${v.model} (${v.group}, ${v.latencyMs}ms, score ${v.combinedScore}).` : `Nenhum dos ${b.length} modelos testados respondeu HTTP 200 para '${n}'.`
  };
}
async function ni(t, a, e) {
  var u, p, g;
  const n = e.is_vip ?? Qt(e.agente, Gt()), o = await sn(t, a, { ...e, is_vip: n });
  if (!o.ok || !o.selectedModel)
    return { ...o, applied: !1, agentKey: null, previousModel: null };
  const r = t == null ? void 0 : t.agents, l = ((u = r == null ? void 0 : r.snapshot) == null ? void 0 : u.call(r)) || {}, s = [...l.running || [], ...l.agents || []], d = String(e.agente || "").trim().toLowerCase(), i = s.find(
    (f) => String((f == null ? void 0 : f.key) || "").toLowerCase() === d || String((f == null ? void 0 : f.name) || "").toLowerCase() === d || String((f == null ? void 0 : f.name) || "").toLowerCase().includes(d)
  );
  if (!i || typeof (r == null ? void 0 : r.save) != "function")
    return {
      ...o,
      applied: !1,
      agentKey: (i == null ? void 0 : i.key) || null,
      previousModel: ((p = i == null ? void 0 : i.config) == null ? void 0 : p.model) || null,
      message: `${o.message} (Agente '${e.agente}' não encontrado ou ctx.agents.save indisponível).`
    };
  const c = ((g = i == null ? void 0 : i.config) == null ? void 0 : g.model) || null, m = {
    ...i.config && typeof i.config == "object" ? i.config : {},
    model: o.selectedModel,
    provider: o.selectedGroup || "nexusmind_antigravity"
  };
  return await r.save(i.key, { config: m }), {
    ...o,
    applied: !0,
    agentKey: i.key,
    previousModel: c,
    message: `Agente '${i.name || i.key}' atualizado de '${c || "padrão"}' para '${o.selectedModel}' (${o.selectedGroup}, ${o.selectedLatencyMs}ms).`
  };
}
const Ir = "nexusmind_decisions_config_v1", oi = "/Users/heltonfraga/.buzz/.scratch/nexusmind-decisions-config.json";
function Nn(t) {
  var e, n;
  const a = {
    primaryModel: "claude-sonnet-4-6",
    fallbackModels: ["claude-sonnet-5-5", "gemini-2.5-flash", "gemini-3.8-flash-medium"],
    autoRankFallback: !0
  };
  try {
    const o = (n = (e = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : e.getItem) == null ? void 0 : n.call(e, Ir);
    if (!o) return a;
    const r = JSON.parse(o), l = String((r == null ? void 0 : r.primaryModel) || "").trim(), s = l && !at(l) ? l : a.primaryModel, d = Array.isArray(r == null ? void 0 : r.fallbackModels) ? r.fallbackModels.map((m) => String(m || "").trim()).filter((m) => !!m && !at(m) && m !== "gpt-6.1-terra" && m !== "grok-4.1-fast") : [], i = d.length > 0 ? d : a.fallbackModels, c = (r == null ? void 0 : r.autoRankFallback) !== !1;
    return { primaryModel: s, fallbackModels: i, autoRankFallback: c };
  } catch {
    return a;
  }
}
function ri(t, a) {
  var e, n;
  try {
    (n = (e = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : e.setItem) == null || n.call(e, Ir, JSON.stringify(a));
  } catch {
  }
  try {
    const o = t == null ? void 0 : t.host;
    typeof (o == null ? void 0 : o.writeFile) == "function" && o.writeFile(oi, JSON.stringify(a, null, 2));
  } catch {
  }
}
function Mo(t, a, e) {
  const n = String(t || "").toLowerCase(), o = Object.values(a), r = (l) => o.find((s) => s.platformKey === l && s.defaultKey) || o.find((s) => s.platformKey === l);
  if (n.includes("grok")) {
    const l = a.nexusmind_grok || r("grok");
    if (l) return l;
  }
  if (n.includes("claude")) {
    const l = a.nexusmind_anthropic || r("anthropic");
    if (l) return l;
  }
  if (n.includes("antigravity") || n.includes("thinking") || n.includes("-high") || n.includes("-medium") || n.includes("-low")) {
    const l = a.nexusmind_antigravity || r("antigravity");
    if (l) return l;
  }
  if (n.includes("gemini")) {
    const l = a.nexusmind_gemini || r("gemini") || a.nexusmind_antigravity || r("antigravity");
    if (l) return l;
  }
  return a.nexusmind_openai ? a.nexusmind_openai : o.find((l) => !!l.defaultKey) || e;
}
function si(t) {
  var e, n, o, r;
  const a = /* @__PURE__ */ new Set();
  for (const l of Object.values(t))
    l != null && l.defaultModel && !at(l.defaultModel) && a.add(l.defaultModel);
  for (const l of [
    "gemini-2.5-flash",
    "gemini-3.8-flash-medium",
    "claude-sonnet-4-6",
    "claude-sonnet-5-5"
  ])
    a.add(l);
  try {
    const l = (n = (e = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : e.getItem) == null ? void 0 : n.call(e, "nexusmind_model_ranking");
    if (l) {
      const s = JSON.parse(l);
      for (const d of Array.isArray(s == null ? void 0 : s.models) ? s.models : [])
        d != null && d.model && !at(d.model) && (d == null ? void 0 : d.online) !== !1 && !(d != null && d.isDisabled) && !bt(d.model) && a.add(String(d.model));
    }
  } catch {
  }
  try {
    const l = (r = (o = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : o.getItem) == null ? void 0 : r.call(o, "nexusmind_cached_models");
    if (l) {
      const s = JSON.parse(l);
      for (const d of Array.isArray(s) ? s : [])
        d != null && d.id && !at(d.id) && !bt(d.id) && a.add(String(d.id));
    }
  } catch {
  }
  return Array.from(a);
}
function ii() {
  var t, a;
  try {
    const e = (a = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.getItem) == null ? void 0 : a.call(t, "nexusmind_model_ranking");
    if (!e) return [];
    const n = JSON.parse(e);
    return Array.isArray(n == null ? void 0 : n.models) ? n.models.filter((o) => (o == null ? void 0 : o.model) && (o == null ? void 0 : o.online) !== !1 && !(o != null && o.isDisabled) && !bt(o.model)).slice(0, 6).map((o) => String(o.model)) : [];
  } catch {
    return [];
  }
}
function li(t, a) {
  const e = a.nexusmind_antigravity || Object.values(a)[0], n = (e == null ? void 0 : e.defaultModel) || "gemini-3.8-flash-medium", o = /* @__PURE__ */ new Set(), r = () => {
    for (const d of Array.from(o))
      try {
        d();
      } catch {
      }
  }, l = t == null ? void 0 : t.react, s = l != null && l.createElement ? function() {
    const i = l.createElement, [c, m] = l.useState(() => Nn()), [u, p] = l.useState(
      () => Nn().fallbackModels.join(", ")
    ), [g, f] = l.useState(""), [b, v] = l.useState({
      busy: !1,
      text: ""
    }), w = l.useMemo(() => si(a), []), C = (x, y) => {
      m(x), p(x.fallbackModels.join(", ")), ri(t, x), r(), f(y);
    }, h = () => {
      const x = String(c.primaryModel || "").trim() || n, y = u.split(/[,\n]+/).map((A) => A.trim()).filter((A) => !!A && A.toLowerCase() !== x.toLowerCase());
      C(
        {
          primaryModel: x,
          fallbackModels: Array.from(new Set(y)),
          autoRankFallback: c.autoRankFallback
        },
        `Salvo: ${x} (+ ${y.length} fallback${y.length === 1 ? "" : "s"})`
      );
    }, M = async () => {
      v({ busy: !0, text: "Testando modelos mais rápidos no NexusMind..." });
      try {
        const x = await sn(t, a, { tier: "decision", max_probes: 5 });
        if (x.ok && x.selectedModel) {
          const y = x.ranking.filter((S) => S.online && S.model !== x.selectedModel).map((S) => S.model), A = Array.from(/* @__PURE__ */ new Set([...y, ...c.fallbackModels])).filter(
            (S) => S !== x.selectedModel
          );
          C(
            { primaryModel: x.selectedModel, fallbackModels: A.slice(0, 5), autoRankFallback: !0 },
            `Auto-selecionado: ${x.selectedModel} (${x.selectedLatencyMs}ms)`
          ), v({ busy: !1, ok: !0, text: `Online: ${x.selectedModel} (${x.selectedLatencyMs}ms)` });
        } else
          v({ busy: !1, ok: !1, text: x.message });
      } catch (x) {
        v({ busy: !1, ok: !1, text: `Erro ao testar: ${(x == null ? void 0 : x.message) || x}` });
      }
    }, N = async () => {
      const x = String(c.primaryModel || "").trim() || n, y = Mo(x, a, e);
      v({ busy: !0, text: `Pingando ${x} via ${y.id}...` });
      const A = await Lr(t, x, y);
      v({
        busy: !1,
        ok: A.online,
        text: A.online ? `OK · ${x} respondeu em ${A.latencyMs}ms (${y.id})` : `FALHA · ${x} (${A.error || "indisponível"}) — failover automático entrará em ação se ocorrer em produção.`
      });
    }, k = {
      width: "100%",
      boxSizing: "border-box",
      padding: "8px 10px",
      borderRadius: "6px",
      border: "1px solid rgba(255,255,255,0.16)",
      backgroundColor: "rgba(0,0,0,0.28)",
      color: "#f3f4f6",
      fontSize: "12px",
      fontFamily: "monospace"
    };
    return i(
      "div",
      {
        style: {
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          padding: "14px",
          borderRadius: "10px",
          border: "1px solid rgba(255,255,255,0.12)",
          backgroundColor: "rgba(255,255,255,0.03)",
          maxWidth: "560px",
          width: "100%",
          boxSizing: "border-box"
        }
      },
      i(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "6px" } },
        i("label", { style: { fontSize: "12px", fontWeight: "600", color: "#e5e7eb" } }, "Modelo Principal (Customizável)"),
        i("input", {
          type: "text",
          value: c.primaryModel,
          placeholder: "Ex.: gemini-3.8-flash-medium, gpt-6.1-terra, claude-sonnet-5-5",
          onChange: (x) => {
            f(""), m({ ...c, primaryModel: x.target.value });
          },
          style: k
        }),
        i(
          "select",
          {
            value: w.includes(c.primaryModel) ? c.primaryModel : "",
            onChange: (x) => {
              x.target.value && (f(""), m({ ...c, primaryModel: x.target.value }));
            },
            style: { ...k, cursor: "pointer" }
          },
          i("option", { value: "" }, "— Escolher da lista do NexusMind Gateway —"),
          ...w.map((x) => i("option", { key: x, value: x }, x))
        )
      ),
      i(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "6px" } },
        i(
          "label",
          { style: { fontSize: "12px", fontWeight: "600", color: "#e5e7eb" } },
          "Cadeia de Fallback Automático (separados por vírgula)"
        ),
        i("input", {
          type: "text",
          value: u,
          placeholder: "gpt-6.1-terra, claude-sonnet-5-5, grok-4.1-fast",
          onChange: (x) => {
            f(""), p(x.target.value);
          },
          style: k
        })
      ),
      i(
        "label",
        { style: { display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "#cbd5e1", cursor: "pointer" } },
        i("input", {
          type: "checkbox",
          checked: c.autoRankFallback,
          onChange: (x) => {
            f(""), m({ ...c, autoRankFallback: !!x.target.checked });
          }
        }),
        "Usar Ranking NexusMind automaticamente como failover se principal + fallbacks falharem"
      ),
      i(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
        i(
          "button",
          {
            type: "button",
            onClick: h,
            style: {
              padding: "7px 14px",
              borderRadius: "6px",
              border: "none",
              backgroundColor: "#10b981",
              color: "#000",
              fontSize: "12px",
              fontWeight: "700",
              cursor: "pointer"
            }
          },
          "Salvar Modelo"
        ),
        i(
          "button",
          {
            type: "button",
            onClick: N,
            disabled: b.busy,
            style: {
              padding: "7px 12px",
              borderRadius: "6px",
              border: "1px solid rgba(56,189,248,0.45)",
              backgroundColor: "rgba(56,189,248,0.12)",
              color: "#38bdf8",
              fontSize: "12px",
              fontWeight: "600",
              cursor: b.busy ? "wait" : "pointer"
            }
          },
          b.busy ? "Testando..." : "Testar Modelo"
        ),
        i(
          "button",
          {
            type: "button",
            onClick: M,
            disabled: b.busy,
            style: {
              padding: "7px 12px",
              borderRadius: "6px",
              border: "1px solid rgba(255,255,255,0.16)",
              backgroundColor: "rgba(255,255,255,0.06)",
              color: "#e5e7eb",
              fontSize: "12px",
              fontWeight: "600",
              cursor: b.busy ? "wait" : "pointer"
            }
          },
          "⚡ Auto (Melhor Online)"
        )
      ),
      g && i("div", { style: { fontSize: "11px", color: "#34d399", fontFamily: "monospace" } }, g),
      b.text && i(
        "div",
        {
          style: {
            fontSize: "11px",
            color: b.ok === !1 ? "#fca5a5" : b.ok === !0 ? "#34d399" : "#93c5fd",
            fontFamily: "monospace"
          }
        },
        b.text
      )
    );
  } : void 0;
  return {
    id: "nexusmind-fast",
    label: "NexusMind Fast Decisions",
    description: "Modelo customizável via NexusMind Gateway com fallback automático para Attention e roteamento OrgFy.",
    order: 5,
    status: () => e != null && e.defaultKey ? "ready" : "needs-setup",
    subscribe: (d) => (o.add(d), () => {
      o.delete(d);
    }),
    ...s ? { Settings: s } : {},
    decide: async (d, i) => {
      var v;
      const c = t == null ? void 0 : t.host;
      if (typeof (c == null ? void 0 : c.request) != "function")
        return { outcome: "failed", reason: "unavailable" };
      const u = [
        "Você é um motor de decisão determinístico ultrarrápido. Responda APENAS um objeto JSON válido (sem markdown, sem comentários) mapeando cada chave de pergunta para sua resposta exata.",
        "Perguntas:",
        ...Object.entries(d.questions || {}).map(([w, C]) => {
          var h;
          return C.type === "yes_no" ? `- "${w}" (yes_no): ${C.instructions} -> retorne {"type":"yes_no","probability": <numero 0..1>}` : C.type === "choice" ? `- "${w}" (choice): ${C.instructions} | opcoes: ${JSON.stringify(C.options)} -> retorne {"type":"choice","choice":"<uma das chaves>","confidence":<0..1>,"probabilities":{}}` : `- "${w}" (score): ${C.instructions} | niveis 0..${(((h = C.levels) == null ? void 0 : h.length) || 2) - 1}: ${JSON.stringify(C.levels)} -> retorne {"type":"score","score":<numero 0..N-1>,"confidence":<0..1>,"probabilities":{}}`;
        }),
        "",
        "Texto para julgar (state):",
        ti(d.state, Kn)
      ].join(`
`), p = async (w, C) => {
        var O, P, te, j, K, V, D, Se, pe;
        if ((O = i == null ? void 0 : i.signal) != null && O.aborted)
          return { outcome: "failed", reason: "timeout" };
        const h = w.platformKey === "anthropic" || w.id === "nexusmind_anthropic", M = h ? "https://api.nexusmind.digital/v1/messages" : "https://api.nexusmind.digital/v1/chat/completions", N = h ? {
          "x-api-key": w.defaultKey,
          Authorization: `Bearer ${w.defaultKey}`,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
          "User-Agent": "BuzzDesktop/NexusMindDecisions"
        } : {
          Authorization: `Bearer ${w.defaultKey}`,
          "Content-Type": "application/json",
          "User-Agent": "BuzzDesktop/NexusMindDecisions"
        }, k = h ? {
          model: C,
          max_tokens: 600,
          system: "Retorne estritamente JSON válido seguindo o schema solicitado.",
          messages: [{ role: "user", content: u }]
        } : {
          model: C,
          temperature: 0,
          max_tokens: 600,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: "Retorne estritamente JSON válido seguindo o schema solicitado." },
            { role: "user", content: u }
          ]
        }, x = await c.request({
          url: M,
          method: "POST",
          headers: N,
          body: JSON.stringify(k),
          timeoutMs: Math.min(5500, Math.max(2e3, Number(d.timeoutMs || 5500)))
        });
        if (!x || x.status < 200 || x.status >= 300 || !x.body)
          return null;
        const y = JSON.parse(x.body), S = (h ? String(((j = (te = (P = y == null ? void 0 : y.content) == null ? void 0 : P.find) == null ? void 0 : te.call(P, (ye) => (ye == null ? void 0 : ye.type) === "text")) == null ? void 0 : j.text) || ((V = (K = y == null ? void 0 : y.content) == null ? void 0 : K[0]) == null ? void 0 : V.text) || "").trim() : String(((pe = (Se = (D = y == null ? void 0 : y.choices) == null ? void 0 : D[0]) == null ? void 0 : Se.message) == null ? void 0 : pe.content) || "").trim()).replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim(), E = S.indexOf("{"), L = S.lastIndexOf("}"), U = E >= 0 && L > E ? S.slice(E, L + 1) : S, R = JSON.parse(U);
        if (!R || typeof R != "object") return null;
        const z = {};
        for (const [ye, Te] of Object.entries(d.questions || {})) {
          const se = R[ye];
          if (!se || typeof se != "object") return null;
          if (Te.type === "yes_no") {
            const F = Math.max(0, Math.min(1, Number(se.probability ?? (se.answer ? 1 : 0))));
            z[ye] = { type: "yes_no", probability: Number.isFinite(F) ? F : 0.5 };
          } else if (Te.type === "choice") {
            const F = Object.keys(Te.options || {}), H = F.includes(String(se.choice)) ? String(se.choice) : F[0], Y = Number(se.confidence ?? 0.8), G = Number.isFinite(Y) ? Math.max(0, Math.min(1, Y)) : 0.8, ce = {};
            if (se.probabilities && typeof se.probabilities == "object") {
              for (const [Q, de] of Object.entries(se.probabilities))
                if (F.includes(Q)) {
                  const I = Number(de);
                  Number.isFinite(I) && (ce[Q] = Math.max(0, Math.min(1, I)));
                }
            }
            Object.keys(ce).length === 0 && H && (ce[H] = G), z[ye] = {
              type: "choice",
              choice: H,
              confidence: G,
              probabilities: ce
            };
          } else if (Te.type === "score") {
            const F = Array.isArray(Te.levels) ? Te.levels.map(String) : [], H = Math.max(1, F.length - 1), Y = Number(se.score ?? 0), G = Number.isFinite(Y) ? Math.max(0, Math.min(H, Y)) : 0, ce = Number(se.confidence ?? 0.8), Q = Number.isFinite(ce) ? Math.max(0, Math.min(1, ce)) : 0.8, de = {};
            if (se.probabilities && typeof se.probabilities == "object")
              for (const [I, X] of Object.entries(se.probabilities)) {
                const be = Number(X);
                if (!Number.isFinite(be)) continue;
                const Pe = Math.max(0, Math.min(1, be));
                if (/^\d+$/.test(I) && Number(I) >= 0 && Number(I) <= H)
                  de[I] = Pe;
                else {
                  const Ne = F.findIndex((J) => J.toLowerCase() === I.toLowerCase());
                  Ne >= 0 && (de[String(Ne)] = Pe);
                }
              }
            Object.keys(de).length === 0 && (de[String(Math.round(G))] = Q), z[ye] = {
              type: "score",
              score: G,
              confidence: Q,
              probabilities: de
            };
          }
        }
        return { outcome: "answered", model: C, answers: z };
      }, g = Nn(), f = [
        g.primaryModel,
        ...g.fallbackModels,
        ...g.autoRankFallback ? ii() : [],
        ...Object.values(a).map((w) => w.defaultModel)
      ].map((w) => String(w || "").trim()).filter(Boolean), b = Array.from(new Set(f)).slice(0, 6);
      try {
        for (const w of b) {
          if ((v = i == null ? void 0 : i.signal) != null && v.aborted)
            return { outcome: "failed", reason: "timeout" };
          const C = Mo(w, a, e);
          try {
            const h = await p(C, w);
            if (h) return h;
          } catch {
          }
        }
        return { outcome: "failed", reason: "service_error" };
      } catch {
        return { outcome: "failed", reason: "invalid_response" };
      }
    }
  };
}
const Wn = {
  strategy: "balanced",
  forceFree: !1,
  maxCostPerReqUsd: null,
  autoAssignBlocked: [],
  tierPins: {}
}, Ao = "/Users/heltonfraga/.buzz/.scratch/nexusmind-model-ranking.json", ci = [
  "/Users/heltonfraga/.buzz/.scratch/nm_usage_summary.json",
  "~/.buzz/.scratch/nm_usage_summary.json"
], di = [
  "/Users/heltonfraga/.buzz/.scratch/nm_usage.json",
  "~/.buzz/.scratch/nm_usage.json"
], ui = "nexusmind_model_ranking", Fr = "nexusmind_routing_policy";
function Kt() {
  var t, a;
  try {
    const e = (a = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.getItem) == null ? void 0 : a.call(t, Fr);
    if (!e) return { ...Wn };
    const n = JSON.parse(e);
    return {
      strategy: ["balanced", "speed", "quality", "cost"].includes(n == null ? void 0 : n.strategy) ? n.strategy : "balanced",
      forceFree: !!(n != null && n.forceFree),
      maxCostPerReqUsd: typeof (n == null ? void 0 : n.maxCostPerReqUsd) == "number" && n.maxCostPerReqUsd > 0 ? n.maxCostPerReqUsd : null,
      autoAssignBlocked: Array.isArray(n == null ? void 0 : n.autoAssignBlocked) ? n.autoAssignBlocked.map(String) : [],
      tierPins: n != null && n.tierPins && typeof n.tierPins == "object" ? { ...n.tierPins } : {}
    };
  } catch {
    return { ...Wn };
  }
}
function mi(t) {
  var a, e;
  try {
    (e = (a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : a.setItem) == null || e.call(a, Fr, JSON.stringify(t));
  } catch {
  }
}
function To(t) {
  return typeof t == "string" ? t : t instanceof Uint8Array ? new TextDecoder("utf-8").decode(t) : t instanceof ArrayBuffer ? new TextDecoder("utf-8").decode(new Uint8Array(t)) : ArrayBuffer.isView(t) ? new TextDecoder("utf-8").decode(new Uint8Array(t.buffer, t.byteOffset, t.byteLength)) : String(t ?? "");
}
function dt(t, a) {
  const e = String(t || "").toLowerCase(), n = Object.values(a), o = (r) => n.find((l) => l.platformKey === r && l.defaultKey) || n.find((l) => l.platformKey === r);
  if (e.includes("grok")) {
    const r = a.nexusmind_grok || o("grok");
    if (r) return r;
  }
  if (e.includes("/") || e.includes(":free")) {
    const r = a.nexusmind_openai || o("openai");
    if (r) return r;
  }
  if (e.includes("antigravity") || e.includes("thinking") || e.includes("-high") || e.includes("-medium") || e.includes("-low")) {
    const r = a.nexusmind_antigravity || o("antigravity");
    if (r) return r;
  }
  if (e.includes("gemini")) {
    const r = a.nexusmind_gemini || o("gemini") || a.nexusmind_antigravity || o("antigravity");
    if (r) return r;
  }
  if (e.includes("claude")) {
    const r = a.nexusmind_anthropic || o("anthropic");
    if (r) return r;
  }
  return a.nexusmind_openai ? a.nexusmind_openai : n.find((r) => !!r.defaultKey) || n[0];
}
async function Ut(t) {
  var e;
  const a = t == null ? void 0 : t.host;
  if (typeof (a == null ? void 0 : a.readFile) != "function")
    return { sampleSize: 0, byModel: {} };
  for (const n of ci)
    try {
      const o = await a.readFile(n);
      if (!o) continue;
      const r = JSON.parse(To(o));
      if (r && typeof r.byModel == "object" && r.sampleSize > 0)
        return {
          sampleSize: Number(r.sampleSize || 0),
          byModel: r.byModel
        };
    } catch {
    }
  for (const n of di)
    try {
      const o = await a.readFile(n);
      if (!o || (typeof o == "string" ? o.length : (o == null ? void 0 : o.byteLength) ?? 0) > 12e6) continue;
      const l = JSON.parse(To(o)), s = Array.isArray((e = l == null ? void 0 : l.data) == null ? void 0 : e.items) ? l.data.items : Array.isArray(l == null ? void 0 : l.items) ? l.items : Array.isArray(l) ? l : [];
      if (s.length === 0) continue;
      const d = /* @__PURE__ */ new Map();
      for (const c of s) {
        const m = String((c == null ? void 0 : c.model) || "").trim();
        if (!m) continue;
        let u = d.get(m);
        u || (u = { calls: 0, durSum: 0, durN: 0, ttftSum: 0, ttftN: 0, cost: 0, inputTok: 0, cacheReadTok: 0, lastSeen: null }, d.set(m, u)), u.calls += 1;
        const p = Number((c == null ? void 0 : c.actual_cost) ?? (c == null ? void 0 : c.total_cost) ?? 0);
        Number.isFinite(p) && p >= 0 && (u.cost += p);
        const g = Number(c == null ? void 0 : c.duration_ms);
        Number.isFinite(g) && g > 0 && g < 6e5 && (u.durSum += g, u.durN += 1);
        const f = Number(c == null ? void 0 : c.first_token_ms);
        Number.isFinite(f) && f > 0 && f < 12e4 && (u.ttftSum += f, u.ttftN += 1);
        const b = Number((c == null ? void 0 : c.input_tokens) ?? 0), v = Number((c == null ? void 0 : c.cache_read_tokens) ?? 0);
        Number.isFinite(b) && b > 0 && (u.inputTok += b), Number.isFinite(v) && v > 0 && (u.cacheReadTok += v), typeof (c == null ? void 0 : c.created_at) == "string" && (!u.lastSeen || c.created_at > u.lastSeen) && (u.lastSeen = c.created_at);
      }
      const i = {};
      for (const [c, m] of d.entries()) {
        const u = m.inputTok + m.cacheReadTok;
        i[c] = {
          calls: m.calls,
          avgDurationMs: m.durN > 0 ? Math.round(m.durSum / m.durN) : null,
          avgFirstTokenMs: m.ttftN > 0 ? Math.round(m.ttftSum / m.ttftN) : null,
          totalCostUsd: Number(m.cost.toFixed(4)),
          avgCostUsd: m.calls > 0 ? Number((m.cost / m.calls).toFixed(6)) : 0,
          cacheHitPct: u > 0 ? Number((m.cacheReadTok / u * 100).toFixed(1)) : null,
          lastSeenAt: m.lastSeen
        };
      }
      return { sampleSize: s.length, byModel: i };
    } catch {
    }
  return { sampleSize: 0, byModel: {} };
}
function pi(t, a, e, n, o) {
  const r = a === "geral" ? "tier2_balanced" : a, { capability: l, tierMatch: s } = io(t, r), d = (e == null ? void 0 : e.calls) ?? 0, i = d > 0 ? Math.min(100, Math.round(Math.log10(d + 1) * 26)) : 0;
  let c = 60;
  (n == null ? void 0 : n.status) === "ok" && typeof n.latency == "number" ? c = Math.max(15, Math.min(100, Math.round(100 - n.latency / 1e3 * 12))) : e != null && e.avgFirstTokenMs && e.avgFirstTokenMs > 0 ? c = Math.max(20, Math.min(98, Math.round(100 - e.avgFirstTokenMs / 1e3 * 8))) : e != null && e.avgDurationMs && e.avgDurationMs > 0 && (c = Math.max(20, Math.min(95, Math.round(100 - e.avgDurationMs / 1e3 * 1.4))));
  const m = (e == null ? void 0 : e.avgCostUsd) ?? 0, u = m <= 0 ? 100 : Math.max(10, Math.round(100 - Math.min(90, m * 1800)));
  let p;
  o.strategy === "speed" || a === "tier1_fast" || a === "decision" ? p = c * 0.4 + s * 0.3 + i * 0.15 + l * 0.15 : o.strategy === "quality" || a === "tier3_frontier" || a === "reasoning" ? p = l * 0.48 + s * 0.32 + i * 0.1 + c * 0.1 : o.strategy === "cost" ? p = u * 0.4 + s * 0.25 + i * 0.2 + l * 0.15 : p = l * 0.32 + s * 0.28 + i * 0.22 + c * 0.18, e != null && e.cacheHitPct && e.cacheHitPct >= 50 && (p += Math.min(5, (e.cacheHitPct - 40) / 12));
  const g = bt(t);
  return o.forceFree ? p += g ? 18 : -25 : g && (p -= 20), (n == null ? void 0 : n.status) === "ok" ? p += 8 : (n == null ? void 0 : n.status) === "error" && (p -= 60), {
    score: Number(Math.max(0, Math.min(100, p)).toFixed(1)),
    capabilityScore: l,
    tierMatchScore: s,
    adoptionScore: i,
    speedScore: c
  };
}
const fi = [
  "group/frontier",
  "group/reasoning",
  "group/code",
  "group/fast"
], gi = {
  tier1_fast: "group/fast",
  decision: "group/fast",
  tier2_balanced: "group/code",
  tier3_frontier: "group/frontier",
  reasoning: "group/reasoning"
};
function hi(t) {
  const { modelId: a, targetTier: e, isDisabled: n, accessMode: o, cpRow: r, qEntry: l, controlPlaneTierLadders: s } = t, d = a.toLowerCase(), i = s, c = [];
  if (i && typeof i == "object")
    for (const u of fi) {
      const p = i[u];
      Array.isArray(p) && p.some((g) => String((g == null ? void 0 : g.model) || "").trim().toLowerCase() === d) && c.push(u);
    }
  if (n || o === "blocked" || (r == null ? void 0 : r.policyState) === "blocked")
    return { inLadder: !1, ladderTiers: c, ladderExclusionReason: "bloqueado" };
  if (!!(r != null && r.quarantined) || !!(r != null && r.quarantineReason) || l) {
    const u = String((r == null ? void 0 : r.quarantineReason) || (l == null ? void 0 : l.reason) || "quarentena ativa").trim();
    return { inLadder: !1, ladderTiers: c, ladderExclusionReason: `quarentena: ${u}` };
  }
  if (o === "vip" || (r == null ? void 0 : r.policyState) === "vip")
    return { inLadder: !1, ladderTiers: c, ladderExclusionReason: "VIP" };
  if (!r)
    return {
      inLadder: !1,
      ladderTiers: c,
      ladderExclusionReason: "eval reprovado: sem eval no Control Plane"
    };
  if (r.evalApproved === !1) {
    const u = String(
      r.error || (r.toolCallOk === !1 ? "tool-calling falhou" : r.online === !1 ? "offline no eval" : "nota abaixo do corte")
    ).trim();
    return { inLadder: !1, ladderTiers: c, ladderExclusionReason: `eval reprovado: ${u}` };
  }
  if (r.online === !1) {
    const u = String(r.error || "offline no eval").trim();
    return { inLadder: !1, ladderTiers: c, ladderExclusionReason: `eval reprovado: ${u}` };
  }
  if (i && typeof i == "object") {
    const u = gi[e];
    if (u ? c.includes(u) : c.length > 0)
      return { inLadder: !0, ladderTiers: c, ladderExclusionReason: null };
    if (c.length > 0) {
      const g = c.map((f) => f.replace("group/", "tier/")).join(", ");
      return { inLadder: !1, ladderTiers: c, ladderExclusionReason: `fora deste tier (em ${g})` };
    }
    return { inLadder: !1, ladderTiers: c, ladderExclusionReason: "fora da escada do Control Plane" };
  }
  return {
    inLadder: r.evalApproved === !0,
    ladderTiers: c,
    ladderExclusionReason: r.evalApproved === !0 ? null : "eval reprovado: sem aprovação no Control Plane"
  };
}
function Wt(t) {
  var v, w, C;
  const a = t.tier || "geral", e = {
    ...Wn,
    ...t.policy || {},
    forceFree: ((v = t.policy) == null ? void 0 : v.forceFree) ?? t.avoidFree === !1,
    autoAssignBlocked: Array.isArray((w = t.policy) == null ? void 0 : w.autoAssignBlocked) ? t.policy.autoAssignBlocked : [],
    tierPins: (C = t.policy) != null && C.tierPins ? { ...t.policy.tierPins } : {}
  }, n = new Set(t.disabledModels || []), o = new Set(e.autoAssignBlocked.map((h) => h.toLowerCase())), r = t.liveProbes || {}, l = t.qualityBench || {}, s = t.quarantines || {}, d = /* @__PURE__ */ new Map();
  for (const h of t.controlPlaneModels || []) {
    const M = String((h == null ? void 0 : h.model) || "").trim();
    M && d.set(M.toLowerCase(), h);
  }
  const i = /* @__PURE__ */ new Map();
  for (const h of t.controlPlaneModels || []) {
    const M = String((h == null ? void 0 : h.model) || "").trim();
    if (!M || at(M)) continue;
    const N = h.provider && t.groups[h.provider] || dt(M, t.groups);
    i.set(M, { id: M, group: N });
  }
  for (const h of t.catalogModels || []) {
    const M = String((h == null ? void 0 : h.id) || "").trim();
    if (!M || at(M) || i.has(M)) continue;
    const N = h.primaryGroup && t.groups[h.primaryGroup] || Array.isArray(h.groups) && h.groups[0] && t.groups[h.groups[0]] || dt(M, t.groups);
    i.set(M, { id: M, group: N });
  }
  for (const h of Object.keys(t.usageByModel || {}))
    !at(h) && !i.has(h) && i.set(h, { id: h, group: dt(h, t.groups) });
  for (const h of Object.values(t.groups))
    h.defaultModel && !at(h.defaultModel) && !i.has(h.defaultModel) && i.set(h.defaultModel, { id: h.defaultModel, group: h });
  const c = (h) => {
    var N;
    const M = [];
    for (const k of i.values()) {
      const x = t.usageByModel[k.id], y = r[k.id], A = l[k.id], S = d.get(k.id.toLowerCase()), E = s[k.id], L = n.has(k.id), U = at(k.id);
      if (U) continue;
      const R = (S == null ? void 0 : S.policyState) === "blocked", z = t.vipPolicy ? ua(k.id, k.group.id, t.vipPolicy, t.disabledModels) : L || R || o.has(k.id.toLowerCase()) ? "blocked" : (S == null ? void 0 : S.policyState) === "vip" ? "vip" : "auto", O = U || R || o.has(k.id.toLowerCase()) || z !== "auto", P = !!(S != null && S.quarantined) || !!(S != null && S.quarantineReason), te = !!E || P, j = (S == null ? void 0 : S.quarantineReason) || (E == null ? void 0 : E.reason), K = hi({
        modelId: k.id,
        targetTier: h,
        isDisabled: L,
        accessMode: z,
        cpRow: S,
        qEntry: E,
        controlPlaneTierLadders: t.controlPlaneTierLadders
      }), V = bt(k.id), D = (x == null ? void 0 : x.avgCostUsd) ?? (S == null ? void 0 : S.avgCostUsd) ?? 0, Se = e.maxCostPerReqUsd !== null && D > 0 && D > e.maxCostPerReqUsd, pe = e.forceFree ? !V : !1, ye = (y == null ? void 0 : y.status) === "ok" ? !0 : (y == null ? void 0 : y.status) === "error" ? !1 : typeof (S == null ? void 0 : S.online) == "boolean" ? S.online : A ? A.online : null, Te = typeof (S == null ? void 0 : S.toolCallOk) == "boolean" ? S.toolCallOk : A ? A.toolCallOk : null, se = !L && !O && !te && ye !== !1 && Te !== !1 && !Se && !pe, F = pi(k.id, h, x, y, e);
      let H = F.score;
      if (S && typeof S.evalScore == "number") {
        const Y = (N = S.tierScores) == null ? void 0 : N[h];
        H = Number(
          Math.max(0, Math.min(100, typeof Y == "number" ? Y : S.evalScore)).toFixed(1)
        );
      } else A && (H = A.online ? Number(Math.max(0, Math.min(100, F.score * 0.55 + A.qualityScore * 0.45 + (A.toolCallOk ? 6 : -10))).toFixed(1)) : Math.max(0, Number((F.score - 50).toFixed(1))));
      te && (H = Math.max(0, Number((H - 45).toFixed(1)))), z === "blocked" && (H = 0), M.push({
        rank: 0,
        model: k.id,
        group: k.group.id,
        platform: k.group.platformKey,
        isFree: V,
        isDisabled: L,
        autoAssignBlocked: O,
        accessMode: z,
        quarantined: te,
        quarantineReason: j,
        inLadder: K.inLadder,
        ladderTiers: K.ladderTiers,
        ladderExclusionReason: K.ladderExclusionReason,
        qualityScore: typeof (S == null ? void 0 : S.qualityScore) == "number" ? S.qualityScore : A ? A.qualityScore : null,
        toolCallOk: Te,
        eligibleForAuto: se,
        score: L ? -1 : H,
        capabilityScore: F.capabilityScore,
        tierMatchScore: F.tierMatchScore,
        adoptionScore: F.adoptionScore,
        speedScore: F.speedScore,
        online: ye,
        pingLatencyMs: typeof (y == null ? void 0 : y.latency) == "number" ? y.latency : (S == null ? void 0 : S.latencyMs) ?? (A == null ? void 0 : A.latencyMs) ?? null,
        pingError: (y == null ? void 0 : y.errorMsg) || (A != null && A.online || A == null ? void 0 : A.errorMsg),
        calls: (x == null ? void 0 : x.calls) ?? (S == null ? void 0 : S.calls) ?? 0,
        avgDurationMs: (x == null ? void 0 : x.avgDurationMs) ?? null,
        avgFirstTokenMs: (x == null ? void 0 : x.avgFirstTokenMs) ?? null,
        cacheHitPct: (x == null ? void 0 : x.cacheHitPct) ?? null,
        avgCostUsd: D,
        totalCostUsd: (x == null ? void 0 : x.totalCostUsd) ?? 0
      });
    }
    return M.sort((k, x) => {
      if (k.isDisabled !== x.isDisabled) return k.isDisabled ? 1 : -1;
      const y = k.accessMode === "blocked", A = x.accessMode === "blocked";
      if (y !== A) return y ? 1 : -1;
      if (k.online === !1 != (x.online === !1)) return k.online === !1 ? 1 : -1;
      const S = k.toolCallOk === !0, E = x.toolCallOk === !0;
      return S !== E ? S ? -1 : 1 : x.score !== k.score ? x.score - k.score : x.calls !== k.calls ? x.calls - k.calls : (k.pingLatencyMs ?? 999999) - (x.pingLatencyMs ?? 999999);
    }), M.forEach((k, x) => {
      k.rank = x + 1;
    }), M;
  }, m = ["geral", "tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision"], u = {};
  let p = [];
  for (const h of m) {
    const M = c(h);
    h === a && (p = M);
    const N = e.tierPins[h], k = N ? M.find((y) => y.model === N && !y.isDisabled && !y.autoAssignBlocked && y.online !== !1) : void 0, x = k || M.find((y) => y.eligibleForAuto) || M.find((y) => !y.isDisabled && !y.autoAssignBlocked && y.online !== !1) || null;
    u[h] = x ? {
      model: x.model,
      group: x.group,
      platform: x.platform,
      score: x.score,
      pingLatencyMs: x.pingLatencyMs,
      calls: x.calls,
      online: x.online,
      avgCostUsd: x.avgCostUsd,
      cacheHitPct: x.cacheHitPct,
      pinned: !!k
    } : null;
  }
  const g = t.usageSampleSize > 0, f = Object.values(r).some((h) => h.status === "ok" || h.status === "error"), b = g && f ? "gateway_usage+live_probe" : g ? "gateway_usage" : f ? "live_probe" : "catalog";
  return {
    version: 2,
    generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    source: b,
    usageSampleSize: t.usageSampleSize,
    tier: a,
    policy: e,
    bestByTier: u,
    models: p
  };
}
async function Or(t, a) {
  var o, r;
  const e = JSON.stringify(
    {
      ...a,
      models: a.models.slice(0, 80)
    },
    null,
    2
  );
  try {
    (r = (o = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : o.setItem) == null || r.call(o, ui, e);
  } catch {
  }
  const n = t == null ? void 0 : t.host;
  if (typeof (n == null ? void 0 : n.writeFile) == "function")
    try {
      return await n.writeFile(Ao, e), !0;
    } catch {
    }
  if (typeof (n == null ? void 0 : n.spawn) == "function")
    try {
      const l = btoa(unescape(encodeURIComponent(e))), s = `import base64, os; p=${JSON.stringify(Ao)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(l)}))`;
      return await (await n.spawn("python", { args: [s] })).exited, !0;
    } catch {
    }
  return !1;
}
const yi = "http://127.0.0.1:4199";
function lo(t, a) {
  const e = String(t || "").trim().toLowerCase(), n = String(a || "").trim().toLowerCase();
  return e.startsWith("tier/") || n === "nexusmind_router";
}
function vi(t, a) {
  if (lo(t, a == null ? void 0 : a.id))
    return {
      url: `${yi}/v1/chat/completions`,
      isLocalRouter: !0,
      isAnthropic: !1,
      groupId: "nexusmind_router"
    };
  const e = (a == null ? void 0 : a.id) === "nexusmind_anthropic";
  return {
    url: e ? "https://api.nexusmind.digital/v1/messages" : "https://api.nexusmind.digital/v1/chat/completions",
    isLocalRouter: !1,
    isAnthropic: e,
    groupId: (a == null ? void 0 : a.id) || "nexusmind_openai"
  };
}
function fn(t, a) {
  if (typeof a == "number" && Number.isFinite(a) && a > 0)
    return a;
  const e = String(t || ""), n = e.match(/\bHTTP\s*(\d{3})\b/i) || e.match(/\((\d{3})\)/);
  if (n) {
    const o = Number(n[1]);
    if (Number.isFinite(o) && o >= 100 && o <= 599) return o;
  }
}
function $r(t, a, e) {
  const n = fn(a, e), o = String(a || "").replace(/\s+/g, " ").trim().slice(0, 140), r = !!(n && new RegExp(`\\b(?:HTTP\\s*)?${n}\\b`, "i").test(o));
  if (t !== "unknown" && t !== "ok") {
    const l = n ? `HTTP ${n} (${t})` : t;
    return !o || o.toLowerCase() === t ? l : `${l} · ${o}`;
  }
  return n && o ? r ? o : `HTTP ${n} · ${o}` : n ? `HTTP ${n} · Erro retornado pelo gateway` : o || "Erro sem detalhes retornados pelo gateway";
}
function bi(t, a, e) {
  const n = String(t || "").toLowerCase();
  if (n.includes(":free") || n.includes("-free") || n.endsWith("free")) return 0;
  if (!Number.isFinite(a) && !Number.isFinite(e)) return null;
  const o = Math.max(0, Number(a || 0)), r = Math.max(0, Number(e || 0));
  if (o === 0 && r === 0) return null;
  let l = 1, s = 3;
  return n.includes("opus") ? (l = 15, s = 75) : n.includes("sonnet") ? (l = 3, s = 15) : n.includes("haiku") ? (l = 0.8, s = 4) : n.includes("flash") ? (l = 0.15, s = 0.6) : n.includes("gemini") || n.includes("hydrogen") ? (l = 1.25, s = 5) : n.includes("gpt-6") || n.includes("gpt-5") ? (l = 2.5, s = 10) : n.includes("grok") && (l = 0.5, s = 1.5), Number((o / 1e6 * l + r / 1e6 * s).toFixed(6));
}
const Br = "nexusmind_quality_bench_v1", xi = "/Users/heltonfraga/.buzz/.scratch/nexusmind-quality-bench.json", ki = "/Users/heltonfraga/.buzz/REPOS/orgfy/docs/eval-modelos-onda5.md";
async function Rr(t, a, e) {
  const n = t == null ? void 0 : t.host;
  if (typeof (n == null ? void 0 : n.writeFile) == "function")
    try {
      return await n.writeFile(a, e), !0;
    } catch {
    }
  if (typeof (n == null ? void 0 : n.spawn) == "function")
    try {
      const o = btoa(unescape(encodeURIComponent(e))), r = `import base64, os; p=${JSON.stringify(a)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(o)}))`;
      return await (await n.spawn("python", { args: [r] })).exited, !0;
    } catch {
    }
  return !1;
}
function wi(t) {
  const a = Object.values(t).filter((o) => o && o.model).sort((o, r) => o.toolCallOk !== r.toolCallOk ? o.toolCallOk ? -1 : 1 : r.qualityScore !== o.qualityScore ? r.qualityScore - o.qualityScore : (o.latencyMs ?? 999999) - (r.latencyMs ?? 999999)), n = [
    "# Eval R5.1 — Qualidade & Tool-Calling (NexusMind Gateway)",
    "",
    `_Atualizado manualmente via NexusMind Gateway em ${(/* @__PURE__ */ new Date()).toISOString()}_`,
    "",
    "| Provider | Model | Resposta | Tool Call | Card concluído (end-to-end) | Latência Média (ms) | Custo Total (USD) | Erro Amostra |",
    "| :--- | :--- | ---: | ---: | :--- | ---: | ---: | :--- |"
  ];
  for (const o of a) {
    const r = o.online ? "10/10" : "0/10", l = o.toolCallOk ? "10/10" : "0/10", s = typeof o.latencyMs == "number" ? String(Math.round(o.latencyMs)) : "—", d = typeof o.estimatedCostUsd == "number" ? `$${o.estimatedCostUsd.toFixed(5)}` : "—", i = o.errorMsg ? String(o.errorMsg).replace(/\|/g, "/").replace(/\n/g, " ").slice(0, 90) : "—";
    n.push(`| ${o.group} | ${o.model} | ${r} | ${l} | score ${o.qualityScore}/100 | ${s} | ${d} | ${i} |`);
  }
  return n.join(`
`) + `
`;
}
async function Vn(t, a) {
  if (!a || Object.keys(a).length === 0) return !1;
  const e = wi(a);
  return Rr(t, ki, e);
}
function ma(t, a) {
  const e = String(t || "").toLowerCase();
  return e.includes("weekly limit") || e.includes("limit") && e.includes("resets") ? "weekly_limit" : e.includes("malformed_function_call") || e.includes("malformed function") || e.includes("invalid tool") || e.includes("tool_use") && e.includes("invalid") ? "malformed_tool" : e.includes("stream ended") || e.includes("upstream response stream") || e.includes("unexpected eof") || e.includes("premature close") ? "stream_cut" : a === 404 || e.includes("resource not found") || e.includes("(404)") || e.includes("model not found") ? "not_found" : a === 429 || e.includes("429") || e.includes("rate limit") || e.includes("too many requests") || e.includes("quota") ? "rate_limit" : a === 401 || a === 403 || e.includes("unauthorized") || e.includes("invalid api key") || e.includes("forbidden") ? "auth_error" : e.includes("timeout") || e.includes("timed out") || e.includes("aborted") || e.includes("etimedout") ? "timeout" : typeof a == "number" && a >= 500 || /\b50[0234]\b/.test(e) || e.includes("server error") || e.includes("bad gateway") ? "server_error" : "unknown";
}
function pa() {
  var t, a;
  try {
    const e = (a = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.getItem) == null ? void 0 : a.call(t, Br);
    if (!e) return {};
    const n = JSON.parse(e);
    return n && typeof n == "object" ? n : {};
  } catch {
    return {};
  }
}
async function Hn(t, a) {
  var n, o;
  try {
    (o = (n = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : n.setItem) == null || o.call(n, Br, JSON.stringify(a));
  } catch {
  }
  const e = JSON.stringify(
    {
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      count: Object.keys(a).length,
      results: a
    },
    null,
    2
  );
  await Rr(t, xi, e);
}
async function Dr(t, a, e) {
  var p, g, f, b;
  const n = (/* @__PURE__ */ new Date()).toISOString(), o = t == null ? void 0 : t.host, r = vi(a, e), { url: l, isLocalRouter: s, isAnthropic: d, groupId: i } = r;
  if (s && typeof (o == null ? void 0 : o.spawn) != "function" && typeof (o == null ? void 0 : o.request) != "function")
    return {
      model: a,
      group: i,
      testedAt: n,
      online: !1,
      toolCallOk: !1,
      streamOk: !1,
      latencyMs: null,
      qualityScore: 0,
      endpoint: l,
      errorKind: "unknown",
      errorMsg: "ctx.host.spawn e ctx.host.request indisponíveis para roteador local"
    };
  if (!s && typeof (o == null ? void 0 : o.request) != "function")
    return {
      model: a,
      group: i,
      testedAt: n,
      online: !1,
      toolCallOk: !1,
      streamOk: !1,
      latencyMs: null,
      qualityScore: 0,
      endpoint: l,
      errorKind: "unknown",
      errorMsg: "ctx.host.request indisponível"
    };
  const c = s ? {
    Authorization: "Bearer local-router",
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindQualityBench"
  } : d ? {
    "x-api-key": e.defaultKey,
    Authorization: `Bearer ${e.defaultKey}`,
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindQualityBench"
  } : {
    Authorization: `Bearer ${e.defaultKey}`,
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindQualityBench"
  }, m = d ? {
    model: a,
    max_tokens: 120,
    messages: [
      {
        role: "user",
        content: 'Chame a ferramenta check_status com {"service":"orgfy"} agora.'
      }
    ],
    tools: [
      {
        name: "check_status",
        description: "Verifica o status de um serviço da fábrica",
        input_schema: {
          type: "object",
          properties: { service: { type: "string" } },
          required: ["service"]
        }
      }
    ]
  } : {
    model: a,
    max_tokens: 120,
    temperature: 0,
    messages: [
      {
        role: "user",
        content: 'Chame a ferramenta check_status com {"service":"orgfy"} agora.'
      }
    ],
    tools: [
      {
        type: "function",
        function: {
          name: "check_status",
          description: "Verifica o status de um serviço da fábrica",
          parameters: {
            type: "object",
            properties: { service: { type: "string" } },
            required: ["service"]
          }
        }
      }
    ],
    tool_choice: "auto"
  }, u = Date.now();
  try {
    let v = 0, w = "", C = null, h = 0, M = null, N = null;
    if (s && typeof (o == null ? void 0 : o.spawn) == "function") {
      const R = await Gs(t, a);
      v = R.status, h = R.latencyMs, M = ((p = R.headers) == null ? void 0 : p["x-nexusmind-actual-model"]) || null, N = ((g = R.headers) == null ? void 0 : g["x-nexusmind-provider"]) || null, R.body && typeof R.body == "object" ? (C = R.body, w = JSON.stringify(R.body)) : typeof R.body == "string" ? w = R.body : R.error && (w = R.error);
    } else {
      const R = await o.request({
        url: l,
        method: "POST",
        headers: c,
        body: JSON.stringify(m),
        timeoutMs: s ? 25e3 : 14e3
      });
      h = Date.now() - u, v = Number((R == null ? void 0 : R.status) || 0), w = String((R == null ? void 0 : R.body) || "");
      const z = (R == null ? void 0 : R.headers) || {};
      M = z["x-nexusmind-actual-model"] || z["X-NexusMind-Actual-Model"] || null, N = z["x-nexusmind-provider"] || z["X-NexusMind-Provider"] || null;
    }
    if (!v || v < 200 || v >= 300) {
      const R = ma(w, v || void 0);
      return {
        model: a,
        group: i,
        testedAt: n,
        online: !1,
        toolCallOk: !1,
        streamOk: !1,
        latencyMs: h,
        qualityScore: 0,
        httpStatus: v || void 0,
        endpoint: l,
        resolvedModel: M,
        resolvedProvider: N,
        errorKind: R,
        errorMsg: `HTTP ${v || "err"} · ${w.slice(0, 140)}`
      };
    }
    if (!C)
      try {
        C = JSON.parse(w);
      } catch {
        return {
          model: a,
          group: i,
          testedAt: n,
          online: !1,
          toolCallOk: !1,
          streamOk: !1,
          latencyMs: h,
          qualityScore: 0,
          httpStatus: v,
          endpoint: l,
          resolvedModel: M,
          resolvedProvider: N,
          errorKind: "stream_cut",
          errorMsg: "Resposta JSON truncada/inválida"
        };
      }
    if (C != null && C.error) {
      const R = typeof C.error == "string" ? C.error : JSON.stringify(C.error), z = ma(R, v);
      return {
        model: a,
        group: i,
        testedAt: n,
        online: !1,
        toolCallOk: !1,
        streamOk: !1,
        latencyMs: h,
        qualityScore: 0,
        httpStatus: v,
        endpoint: l,
        resolvedModel: M,
        resolvedProvider: N,
        errorKind: z,
        errorMsg: R.slice(0, 140)
      };
    }
    let k = !1, x = !1;
    if (d) {
      const R = Array.isArray(C == null ? void 0 : C.content) ? C.content : [], z = R.find((O) => (O == null ? void 0 : O.type) === "tool_use" && (O == null ? void 0 : O.name) === "check_status");
      z && z.input && typeof z.input == "object" ? (k = !0, x = !0) : R.some((O) => (O == null ? void 0 : O.type) === "text" && String((O == null ? void 0 : O.text) || "").trim().length > 0) && (x = !0);
    } else {
      const R = (b = (f = C == null ? void 0 : C.choices) == null ? void 0 : f[0]) == null ? void 0 : b.message, O = (Array.isArray(R == null ? void 0 : R.tool_calls) ? R.tool_calls : []).find((P) => {
        var te;
        return ((te = P == null ? void 0 : P.function) == null ? void 0 : te.name) === "check_status";
      });
      if (O)
        try {
          const P = typeof O.function.arguments == "string" ? JSON.parse(O.function.arguments) : O.function.arguments;
          P && typeof P == "object" && (k = !0, x = !0);
        } catch {
          k = !1, x = !0;
        }
      else typeof (R == null ? void 0 : R.content) == "string" && R.content.trim().length > 0 && (x = !0);
    }
    const y = Math.max(0, Math.min(25, Math.round(25 - h / 1e3 * 2.5))), A = (k ? 45 : 0) + (x ? 30 : 0) + y, S = (C == null ? void 0 : C.usage) || {}, E = Number(S.input_tokens ?? S.prompt_tokens ?? 0) || 0, L = Number(S.output_tokens ?? S.completion_tokens ?? 0) || 0, U = bi(M || a, E, L);
    return {
      model: a,
      group: i,
      testedAt: n,
      online: !0,
      toolCallOk: k,
      streamOk: x,
      latencyMs: h,
      qualityScore: A,
      inputTokens: E,
      outputTokens: L,
      estimatedCostUsd: U,
      httpStatus: v,
      endpoint: l,
      resolvedModel: M,
      resolvedProvider: N,
      errorKind: "ok",
      ...k ? {} : { errorMsg: "Respondeu texto mas não executou tool_call estruturado" }
    };
  } catch (v) {
    const w = Date.now() - u, C = String((v == null ? void 0 : v.message) || v), h = fn(C);
    return {
      model: a,
      group: i,
      testedAt: n,
      online: !1,
      toolCallOk: !1,
      streamOk: !1,
      latencyMs: w,
      qualityScore: 0,
      httpStatus: h,
      endpoint: l,
      errorKind: ma(C, h),
      errorMsg: C.slice(0, 140)
    };
  }
}
async function ln(t, a, e) {
  const o = { ...pa() }, r = a.length;
  let l = 0;
  const s = [...a], d = async () => {
    for (; s.length > 0; ) {
      const i = s.shift();
      if (!i) break;
      const c = await Dr(t, i.model, i.group);
      o[i.model] = c, l += 1;
      try {
        e == null || e(l, r, c);
      } catch {
      }
    }
  };
  return await Promise.all([d(), d()]), await Hn(t, o), o;
}
const Si = [
  { brand: "claude", keys: ["ClaudeLogoArtwork", "ClaudeLogoIcon", "ClaudeIcon", "claude"] },
  { brand: "openai", keys: ["CodexLogoArtwork", "OpenAILogoArtwork", "OpenAILogoIcon", "openai", "codex"] },
  { brand: "grok", keys: ["GrokLogoIcon", "GrokLogoArtwork", "GrokIcon", "grok"] },
  { brand: "deepseek", keys: ["DeepSeekLogoIcon", "DeepSeekLogoArtwork", "DeepSeekIcon", "deepseek"] },
  { brand: "glm", keys: ["ZaiLogoIcon", "ZaiLogoArtwork", "ZaiIcon", "glm", "zai"] },
  { brand: "kimi", keys: ["KimiLogoIcon", "KimiLogoArtwork", "KimiIcon", "kimi"] },
  { brand: "goose", keys: ["GooseLogoIcon", "GooseLogoArtwork", "goose"] },
  { brand: "pi", keys: ["PiLogoIcon", "PiLogoArtwork", "pi"] },
  { brand: "hermes", keys: ["HermesLogoArtwork", "HermesLogoIcon", "hermes"] },
  { brand: "builderlab", keys: ["BuilderlabLogoIcon", "BuilderlabLogoArtwork", "builderlab"] }
];
let Eo = !1;
function oa(t, a) {
  if (!(!t || typeof t != "object" && typeof t != "function"))
    try {
      return t[a];
    } catch {
      return;
    }
}
function co(t) {
  var r, l;
  const a = { foundNames: [] };
  if (!t || typeof t != "object") return a;
  const e = [];
  try {
    const s = typeof ((r = t.reflect) == null ? void 0 : r.get) == "function" ? t.reflect.get("icons") : null;
    s && typeof s == "object" && e.push(s);
  } catch {
  }
  try {
    const s = typeof ((l = t.reflect) == null ? void 0 : l.get) == "function" ? t.reflect.get("ui") : null;
    if (s && typeof s == "object") {
      e.push(s);
      const d = oa(s, "icons");
      d && typeof d == "object" && e.push(d);
    }
  } catch {
  }
  const n = oa(t, "ui");
  if (n && typeof n == "object") {
    e.push(n);
    const s = oa(n, "icons");
    s && typeof s == "object" && e.push(s);
  }
  const o = oa(t, "icons");
  o && typeof o == "object" && e.push(o), !n && !oa(t, "reflect") && !o && e.push(t);
  for (const { brand: s, keys: d } of Si)
    for (const i of e) {
      let c = !1;
      for (const m of d) {
        const u = oa(i, m);
        if (typeof u == "function") {
          a[s] = u, a.foundNames.includes(m) || a.foundNames.push(m), c = !0;
          break;
        }
      }
      if (c) break;
    }
  if (!Eo && e.length > 0) {
    Eo = !0;
    try {
      console.info(
        "[NEXUSMIND] Probe de ícones do host:",
        a.foundNames.length > 0 ? a.foundNames.join(", ") : "nenhum logo exposto; usando artworks oficiais locais"
      );
    } catch {
    }
  }
  return a;
}
function Fa(t) {
  const a = String(t.model || "").trim().toLowerCase(), e = String(t.platform || "").trim().toLowerCase(), n = String(t.groupId || "").trim().toLowerCase(), o = String(t.groupLabel || "").trim().toLowerCase();
  if (a) {
    if (a.includes("claude") || a.startsWith("anthropic/")) return "claude";
    if (a.startsWith("gpt-") || a.includes("/gpt-") || /^o[134]($|[-_])/.test(a) || a.includes("codex") || a.startsWith("openai/") || a.includes("chatgpt"))
      return "openai";
    if (a.includes("gemma")) return "google";
    if (a.includes("gemini") || a.includes("imagen")) return "gemini";
    if (a.startsWith("google/")) return "google";
    if (a.includes("antigravity")) return "antigravity";
    if (a.includes("grok") || a.startsWith("xai/") || a.startsWith("x-ai/"))
      return "grok";
    if (a.includes("nemotron") || a.startsWith("nvidia/") || a.includes("nvidia-"))
      return "nvidia";
    if (a.includes("deepseek")) return "deepseek";
    if (a.includes("glm") || a.includes("zhipu") || a.startsWith("zai/") || a.startsWith("z-ai/"))
      return "glm";
    if (a.includes("kimi") || a.includes("moonshot")) return "kimi";
    if (a.includes("qwen") || a.includes("qwq")) return "qwen";
    if (a.includes("minimax")) return "minimax";
    if (a.includes("mistral") || a.includes("mixtral") || a.includes("codestral") || a.includes("magistral") || a.includes("pixtral"))
      return "mistral";
    if (a.includes("llama") || a.startsWith("meta-llama/") || a.startsWith("meta/"))
      return "llama";
  }
  const r = `${e} ${n} ${o}`.trim();
  return r.includes("anthropic") || r.includes("claude") ? "claude" : r.includes("openai") || r.includes("codex") ? "openai" : r.includes("gemini") || r.includes("google") ? "gemini" : r.includes("grok") || r.includes("xai") ? "grok" : r.includes("deepseek") ? "deepseek" : r.includes("glm") || r.includes("zai") || r.includes("zhipu") ? "glm" : r.includes("kimi") || r.includes("moonshot") ? "kimi" : r.includes("nvidia") || r.includes("nemotron") ? "nvidia" : r.includes("minimax") ? "minimax" : r.includes("qwen") ? "qwen" : r.includes("mistral") ? "mistral" : r.includes("llama") || r.includes("meta") ? "llama" : r.includes("antigravity") ? "antigravity" : r.includes("goose") ? "goose" : r === "pi" || r.includes("pi-") ? "pi" : "unknown";
}
const Ft = Object.freeze({
  claude: "Claude",
  openai: "OpenAI",
  gemini: "Gemini",
  google: "Google",
  grok: "Grok",
  deepseek: "DeepSeek",
  glm: "GLM",
  kimi: "Kimi",
  nvidia: "NVIDIA",
  minimax: "MiniMax",
  qwen: "Qwen",
  mistral: "Mistral",
  llama: "Meta",
  antigravity: "Antigravity",
  goose: "Goose",
  pi: "Pi",
  unknown: "Modelo"
}), _i = Object.freeze({
  claude: "C",
  openai: "O",
  gemini: "G",
  google: "G",
  grok: "X",
  deepseek: "D",
  glm: "Z",
  kimi: "K",
  nvidia: "N",
  minimax: "M",
  qwen: "Q",
  mistral: "M",
  llama: "M",
  antigravity: "A",
  goose: "G",
  pi: "P",
  unknown: "•"
}), st = "#", Ci = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4CAYAAAA5ZDbSAAAACXBIWXMAABYlAAAWJQFJUiTwAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAOdEVYdFNvZnR3YXJlAEZpZ21hnrGWYwAALItJREFUeAHtXQd8VFXWv69M7zOZ9E5IIAGMRkGkGFBBUFBZsK0iNsDFgqKiawN7r7i6KLiK2BBdQUCqgaX3YkiAhPQyyfRMn1e+e18yIYSZTMkkAT///iLJzKv33Hv6OReAv/AX/sJfiBQY/ME7/O4POPgLEYMEfQt8Wl4e8eJ1eV9mx8gnNTu9LI/A6/ZW6ipsXvqozulc8+AP27bB43jwxwt6B2iisR3+vaCBgb4DRzTLO7PKjQZrhptm0MNgDPxQQOCAh+NArZaB8nrDu0PeXjEP9A6RuXu8O/6yPOv6fSULAECPQ8AfGlyg6CsCI7bLlD1z6wdCnHjY7oXUZdlzWDENWCpGIiKdFPtB2otfzQU9B6zthzn2xM2f9U/U3EcwjGflsYoXbv3PhtdBK6ejwAWIviAwN5g/3jnxkvGDEvfVGq0UDrCAogLySCYrXsXe9vn/xCuKi9EgMyC64FjxlzcNzb5l9KUHmw1Wid3rpRg44TRiIS7XKipFcz7KABcokftCgcELCwvxvxWk7qvVW+muiIsARx9vMNmIf1yW8A8QfeJyt/h7VpZ8+vWjTpyu0wsdXi8L70kSGIabnW7W0mxJL5k75VXQStwLTuHriwem37lEs7m80cziOEaEcoLd5WWG52YsbPsz2s/M3DsyY35lpQ4QBPc8HbkaZnS6qPTkmKcX/W1EHrgA0SczssHisBGQuqEej2EAt7tp+afTRlwDoqvZcu8/Mj/rEbfH65c7EJDDVDdbmDEZSctBz3CQHkWfEJhl6INh0JeD3uZgbsrN+hicMWGign9PvWKczeaSYF2MhZhH4qXN5t/BBYg+IfCRU7r1CqkQhAcWkylE/d8aPQQpPNEiMHNRYuyLBpuzS67AJwlQZ7XvBxcg+oLA2JFKwwExj6DD5LVYnc7Mjhs+8BMQRVaZGaOKgxpzlxNGIRGCfeXGI6Bv/QYRoS8IzK6orXU2trhKMDY8EkOqsrnxqvHzry5QgFYHRLdB4kAZ7Bh0I0bkrQYXoGerz9T+E6XVPwpFAhAeWLxObwVX94tHZku3vUt5eXl8IUFIgx0H3We25XvKrCA6wCL8LiL0lS8aX0xrX/5Bq3qmpLoRgzZnyM/hpGjmqtz0mTMLCuYuPnAAETlidp0toWU8HtG1HQ5V+MomUwOIDjhX6INQj2iwWJQkjnPPjuGs8JjLXlxc3OwEUXaL9hWBmRUrVmDfCsZPnpCXvK7JbEMvGhI3gQfhTaYWfHi2YvbiA2AR6AacTWZZcGWehf+RR0H3gcbau/PhG58eOiD1VdbhOnMHOIkAn2/mP/SRCkTZY9aXnhns9q/X/4a7PQcZLDzOZHS4mNsvy34ZtMrEiN/h6sE5WqvD3eUxYj4P7Kmq3wu6B45o9Qvu3JYTq3z1ZGUjdbrZAnw/FU1moNMZlcfmTUUKZFQ9Zn1JYLRqyaeLDl4Jnfs4w7Ahz1rkRrS4vPKvrh06HnRD8bF7nclsELGnhHrC8SZDdwjMEZf+4KFjbi81qrnFyfgTSTbo/x6QrJ390o1X9ANRRF/7Vul/FRXbio+dfkIiEaKXDplYJouNmXjlkMWgG6vY6/WkBmMeOAxb4kBSBiIDkrlUxcI791brDYM8FMsEcqggn/ypegP9xOghB0Db5AdRQF8TGBGHvOizdW8nqBVmmmHDUZgwEQ5SX580JmIf8YTc9FSD3dXlMXweQVUU7UFKVrgaLqdQNbx89xYhAy7zeGhk5XU53gT0zTebWhSH501dCqIkh8+H6Agncz4pOjYhJUbBmZwhnofVm2zslLxYn+MjbBPDZHen4l2MAJp9TVZ79YpWzTYcUcARt+nVe1cCLzXG4vKErETa3V46O1Z5M4gSzpvw18M/Fe32OpwH2SBepY5goIKbHqcatWD8cDWI4F2SVeJkpovpJCRwcLjRFK785bTlhmfvWkS7PVOsLg+NhfFsPAInDtYYloEoIVICB/Ii+TIjwgWXGvPh7vJr+sWrMTZkW5DFTzeY2BnD078CreeEde8khSyW7oLCfCEf6GuaNoHQgcaFOvr41FliCTHH4nJTIEyPm1YhAetP1n8OouT0iESQoxvTP9x9zZX95LLXD9QZjgl5eAOMuBgP1Bh3v/b7gT0gMluOWbB+l/GmQSmfy4XkfR4qNBpDJYlNlCmve7uwIObxogMmEIajwElRiq6+V/BJcMDBbAehgRuX/f+YPCYjXvNpdZOJIsNw4CDAic3KSJImNuw5BKKEcGcJd/zauycMvGZIenFlk5kRkwSOXAGQXQKNSgpcFF2imf95Hjhz7XAUJ2Ia/N+37z/ghBoljChiIc5+jOHzyKKMl7++CoSeDYm73rjPUWVsCegv7R+nZK/712bRurIyT5Brcpzro78VZs8ekVNS1mDywofngfDBYji2O/u1764AUUI4LJrLYX5oVFbMhPyM4hNQpWcYBrd5vMDuoYDTS4FaGBjXG1ty2I8eZL6cPGoQaCVuOC9KQ4WG2X20/G6lVISIG6Jiw4IktXTsgyMuTgz1ncYNiRMRJMEPfEXkUPHUQ+K6QfDnIKbl5ZEPjh1cUtpgpCMkLhOrlGJFpxs/BFFEOARmhycn8z+8bUJDcV0zxfOXbtOaGYkXV+uoW8bkHdk3d8qToDXVNRxWhY9cumE5DNE1hWE24RU6M/PYmNwfQCuLDvpeHqtIhnfh5YDOCFDWbD4MgoOzdb+aNaa6uEpH8XE8kigXC7kV5mXA7pnfF30HohQpQwhLyRqcrtB6nB6Ch+FdEoyH4yRUfrz9YhRv6F65Zzdolced850CgSPQ+5sOj8mMVYVjNoFktXzE3ML89FCOHZuboEXcJxAUAh7YXa3fDLoGpzHXv3bP+oZGQxwvZJFyNmiWpdO1cmfsM0uGt10zagGHsAh8cntxvcdDuUM5lsAAr7nFwbTYHEM978xyPnnNxXGgldWFNAj/XLfnuN7lKAIh6wksXtFkYp4YOWglaJ0UXb6bzmzJxLtwYwmgi9Kut2zt4v7oc6p43q2zhR56nLdVHQ9b84XEpXLi1OQrqw+kgR5IzQ2LwEXw5m6a1ofxFjhks1iZzkS+et3wuj0P3HgjaJ2dwWQU56p7/re9k7OSNRi0jUOb0XD6KGSCS5ZMG5MT7NBrB6bl6G3OgN9LSRKsbXKfAv7lL6dUfXXLuEGZ8bJPGu3OiAIE8CWpZJWM3FlWc82CogN60AMVFGE/VKPJfpINc6Ii5/qJOj2Vk6r+ufLZv0M9ql0ud3UheumOEy2Hy5veFKOkqJDA4rUGGzPl0vSgq1hvd+WQXaxgG+3V7zhxoiXA18SCwkL8jsv7HatostBEmOZQKzBGyidJndX58ahP1iBbOwylMnSETeDDjYbNaokQtJURhQwSx0g4OWgSB1Mdb9xXDbVOPMgzcH7qgvd/fCopQeNimdBWMTQzAI8l8t65fuRFXR03Nish2xnQ1sagRWA9HuBLTql6cmJ2xYkGA03gkcldZFqqNcri/q9982DbNXuk/ilcApN3LN/yCk/IK0EmGwgTcMEQduh0h7Zn4vczr3Qvv2vcJaBrU4qTR5t3FM9Uy8WhzXCoydcYW5j7RuT8BLpYxU4PnRToclIBCQ7V+FWwWt2QL9z1S5PVloyHm/vbBi/N0jmpWlYy92NkSqL36rGiunAJjAacp3zys9zs9LgWAi5HNtyZBwkAb0qU1jbTN+al7S9/6vYXQNemFD7umy3LpCKhiQnRbILDjsGVlfnGjcOHggBUTFZLNYFy/hRQwTrSaEB50GdVOcAfquyJW2fw+dhkl5em/RXMBQPNAm92Sgzx2Zq9uaAXKhcj8UVzxMAe+FAhEPB/TtLICZplwtb8CGgvVhkslERILGh67V6Uc+xTVDo/E2c2/bijdHKCSkpwvC04sBpDCzNrWO6PwE+8OCsrS0B2kWwn4BHAYnOVgDOTg1Oqvpw4NDs5Rf2FzuL0YpHZqky8Qsw7cLp25sy1e0+CXsjSjDTYgIhBpjz/5ZQVB8tHDEyOR6uPCVcuo7IQi8vLWCz2i5n3H2CW3DJmMAgQ7J7+c9F2L8uUMiEOSusqBilvXX95Ieh0zkgVpcK6WH1eFtgWHziJtFrfCubKXadfP6z0dLWeRiYgCB8sTmC4G+C/D/9g1Weg9R17vBSmO+FCbsXd892W3djDH2FyqfBgjEyII7surKvAgUalmqV1Bub2ywccPvn0LW+0Xbujls3J0iW/l43PjFXgbGgDg9XCVXzvyNxvQadVzOPx4pkucrKhDK/wPR1oU4AMr886XFrZ6CtQCxtwctJZWrU54ZklY0EvlqJ2Nx7MtP0QCc99eVlNk/Xh7AQNiQq3QZhA2mhFg4GSCwRPWt6ZecKflv3Upu3V5c2WDXAFhaTcIPcfH8PjX5s0FA1qO0XlLjbOG+ASPBhBqqtp+l+He3tL5t+y0OO0XwQfMSKWSjEMlZceR876ZVN/0Mt1xtEK+CM5SeZ/+NNHr/+8P7V/nMoNA9e+z0MGsidR9kNtoznrB6hlb50zZRQ4o2VzE+mTo5XTMhKR8yOkayNZTP/jisHfgA6reFheRoLZ5vB7ggKa3AdbPO2FZounFeZnxKufN7lgRAWwkYwXnaxRkL8fqrhhcdHJHnFmdIVoZnRwLPvZbfvqeY/9WyoQkb/FKKREJCwb2sx4aa2ezk9WbK18djoijk/LZj5at8d6tKTmI1GIzg8oiwnIHeJemXhpe+mp0elOJgNYOBKxEJTpmpHShy1YsADcXzjoUFk9lLsgEmcGAHwCJ6wuz69jP1uzCvSQM6MrRL2YGrS5IpOeWzahsrx+8sD0BJLBsLAVMFQc3mB2UBigbnO8M6thRn4+0nrR4AgeK1n9WGqckmJCFAVIo549YsjStvMRy0wMxOVJkqAZr6QOHfuUqPZ4aVUzw4ssQsSx5sRYtTFlwVeTQJSDCKGip3Ky0IojCpasW73w902CBAHvoFopCVsBQ60UoL0JqhrN2iV3DTftmTkJ+bLdRUWA3nSs5mG1SBBSqi1crLhCLEieVpDJZXCMH5CcCFeV32MbzC0nFh844NW/evdvjdCdGaEvA0AfPDUgOZacvXL9ANCH/T16MumOy5FasKKYVi5cdtnJ8tobB6ZoSQxEspqhY6TeQOVkxP5c//KMdfAj9prFqz7RSMQGKjS7GJgsdjAyLXEy+t3poeIDRZLsTk+KbuH0GofDM97l9jKRODOQ8ydeKSWPlFRP/eJ/Zc2gD9sw9Va9K+exmQb/ff/FGTukfGJYPVR+8DD9uEixEpA4EauSGues2Zg0UBw76P4r8vbBsGRIp4todkfq2z+M2j/3b+UKIS8zkKmECs5gBCviTgI8qB5ICGx93IvLrwV93GertwuauZdddc+ECZPyM9eeqtOjUQyrMgEdjAIPqSo5DQP2boPDISKCJCD4Ts2IV9H8Rz/l2d6e2VjXbIkDPQAvlLsDk+McxCOLkDjo89ZLfVGxzhF5ASTqzJfu2iomyJH1ppaIozLhQAhXVo3Z8X6cTHQvdGvLQJQBwy9UhlZBvrVmT/KzW47oQO8RN2CiYV+2JGhdzfdNGDtpcL/NZQ16AFlmyBUAkQCyC0rIJ0ho0rIYhkX93XHowxa6PZ+nvPXj/SD07M5gCHidR3OT1XKZWrxwz9Fa0DpubOdj+5LACL6cK7b25Ts3S3D+2AYjXM1Ez6/maIOCLCE3NRbHHlqExjSqcveenByZMpHMjBXKhg5NjxmeGaMYqhDw0qVioQR6DUGtwbLlzd/3z1y8s6wctPnNfef2NYF94AZk4z2TRl5dkL7tVHUzBpXjHl3NUQYbIxFh207VTb9p2cZwyk7OWp2FhenCRLMoZVhqTEGaWnxlboLmchh96ifmkzK32wsc0JkGPX2I0wH2jILIIIsgRavEbSxzaOqvG64oKqpsT/U9XwiM4CMmU/fy9M1Sgj+2zmjtFdncXUD7nklLUDZKHl2cBEJcvXcOGSJJiAWDB8eqx1+SEjs8RizKV4kFMVCFJ8x2J3BC+99NUVxBQUhEgs4ktUSIf7v/1OyHf9nx7/aPwfkHboB+m3ndmPGD0reU1RsYhpuL7Pm6mpnEGDn+8dYj+U/9uvcP0CZyOh5QUFDAG8ia00ZnpY0ZHCe7vl+scrhGLNI6vBQw21qJyeXHsN0T2ci0oxnsx7y3v2+vTjwfCYzQng9dv3DGdjGfuKLB1ELhWGT+4J4E9DUDt5f9fsBb393q+2zOVQM0iXzp0MGJ2klDU7SFKqkwE2NYgdHuAjbIZqELs0cGPkktB+9tPJD73KaDpeA8ZNH+wK3m1TPGTbr+kv6roDeLwVtn+XmzmlHUrMLUsvpkk+X30f3ib8rUKi8mcVyKen8gd6iHpnslvIBi5HEKSbXqn0szQAfZ7o/A0VLvo4VWu7mwkHzkqvQ9UKO4RGexU8T5spqh7EM9Q2QCHjA7Q6oJiCo4dxukWFyMAmzfe3LG9T8Ufdnx+84E5jwvc0cNTDhYbyGzSJk59bbb7DBs1tddVn2bd9A7H7rxtuFZSd+U1jUzqH9GJL7iCxmt/lMMyOGE0shESI45T+vNB0p15jVTWrvTBzSTuLYDR56Y+vag5Lh5LNXqhHG4KbeTouwCHm6rN9mtdRaHHvqDG2U8YeOqkvJaAUnqYkTihh3Fp00mMc8iIoU20tlsO85L9hyAURkQXXATEGmg790xbD/jdA8w2N1ePLIcqQsGKEFfBOPUMUIeoDFgr9K37NlV3bByv65pjXb0LTUdFuBZxEU4awWb3n9gv83QUmDzePy22Uf2li98xkBFASXAo74xNDRZ5VIRHP22+UUzoIWm4TWAg88n7X/U6VsgGzPyCEyvMzv0hxoNeomApxfhvObqFltzcYPRKCZ4VrFM1ryqrMFSW1uLOqMEEhNn9ld4bNrLiUrJM3q780KymbsG1tqbSyUTA+hkZ/UtzuaTxpa9J0/VrtzTYlu/+H8lDeeeEVikthMYRXr+8/r9nhqzlYFehqjJN67arINXkIRKiRi69JDpg/QlEfxdIuSjDThaNQX4IyAJR5XeahTwSN3BuqYqu5s6bXI6yw/Um06lK8S1q4816DUikQ3V7h59YtoGCUleQzF9LUXCAxdhgeMi4ZNcHjYfjoOHZvU1+paDB6saN5ZWNm/c49KXbTiqs7edEtF2P2et4Irnbl8JI7VT3BQdcagsWmgL2QFIZG5pQrEAZHAgECFFJA8pFhTACVCtN5FtlX3n9QrmEsugzgCdGUAB2S1Fec2lOuuhww36jX80GrZUNdHFK4qLbR1OiYqye44Mdr73QFNFg1FDYH8SltdHQAQVwkmphqJLClmuzeHWHdMZN+6oal55Ul+zbcmuWiPoBXRepcSTk0eIX7/mEmutzsB5WP5CcPiWmQRymxi5CNrGPMpoc5zeV9u8Znd148+VDdTBZUePdovVRgrM39/vTh7er79W+UhunHJskkqW7qFQUSAgeXxowre50xALbYHGPIyitGo9GJdkBp3h3rNkLgKDmrQw55Np3W2gt8GVAj5QycVI43ToDJbiXXWm/+6ravi1uMF1oq23B0KvErQz/MnZzqo2VlhYSFRWVpI3JyXxaqh6MesWiIxuu/Tq/kkKEgNqL8Wo3TSt0YqlysvTYuU2j0sOLyCHbyP3UqwsUS6UJKsVIopihAxghFDP5kOC86ECjsMoDLwf/I0FqGUG1vnpaIoGDshJOk4aBmrpRuhUQBq920vTqGoR9CKQ9wpO5J/XnKx7/bi57tQ326tNnQ45b5xFfalIcYVmMwsKsJMyA5FilBM1uJUnc/DJFp6HFBFeEmrPvCyZkj8kUSmwehiBh6FlMFgfK+MLtVdmxWrdFIvnaBVPQ6WwV/UFOEFZimVOGe3eJi9Du1RSQe2akpoqFY9foaeclfsqm3VaucAqwPjOdbUtzmDXmzFjhqennEnnuy86KFzvzGqpajIHbcvfE0BiisC4FFmggho+EkUoLUiMfm9r2QF90dDVhgVezRwFMC+PIGwnG40OeEmDWEg2/+9UfZ2HYRukQkHt6Yqm+jKa1mlIQt9obrEc0dns6oED3UVFRb7mNnSXl7/AwL3QDBgcf+TSoSs1QnLin0UZ9GURIfNQwudMQSiOWCCVCoEQiiMk+HnwXxbHWB6PZE83GjdkvfbdBNAhln7ONcGFg/aco/X3TXzimrzUN043mwE02VGzz/MujNgLYPjQa5QWq2R/31NaeNU3W7bBz1Bjt7My+i8EAre7Jr+4efTE24cN/N5gcUgtLjeNY72f7dEWvWH6aZW43UUBg90BPDTTZwNJ0wydEKsiaID9GvPkv30lMu3ZnOdzOowveY15aUJB5uqZkw/318r/UWuw4ZziDEN0oA+A3IsCnDSqn/tColEJfhOzpDVdI49JUUvVPOhsh1p9r25wCC0J3O70MCTL5Nw3PBt8vP347+AMtztvV3Br2LIwX/ng8IErU7SKsad1Ji65LEh4kCFgDJFGggtgPfJuaNRk0HdOuL174l//7nLf5xOysgQjMmSDL89MvTldJZycFqPM8lAMYYQrHJl53U3HCQZUiJcepyZX/O9w7vSfd58AbfL4fCMwt2KhyYBNNB/68JLM5Dmn6wxcDiEI4mtGhW3QKUOWN5k3iXnkCBRhAz0F6LfB+VD+xcfs4z/4IWr00rFykKMkysMaI/PmXJysvWlkpvZGjUiaxyNxgcnmBFa3t2NWZNSAqhmz0+Mo3pxF7e9+vhC4XQvccO/1912dn/ZJjc5EOqELDQsuZzl7JDtJi32/v/TGLcWmtR/fWuA5rbeAHgWGMahqMSVOfVg4918Xg3PLVDo7O7B7h+f2K0jQTBiVFT81LUaez8cIuR06bExOD6CjFA1Ty0Q67bP/ie/4EH2JdgXqzQmXj5h77aWrTSaLymh3h1SYhlpFJMilpBfQ257cuHX8FygfeNEcqriqCdX09rxmDYmM2vWnximPCR/9dAjouhbJN9btRL9v2JDkdI1ozJjM+KkDk2KukPHJGIvdBUxuD2Co8AgOGQIjFfNxKJz2pi1cNqzzTXsbPgWKemHCsOTHx+T/hrF0XqXeSkM7DwfBnosFNElgOJTN1K+Hqq+dsmzdFvSx7c1ZNTV6UyLuTwGDPJEkCIziem1FMc0HrWRI5OQ4VYno0U9Q76twCs7OWuXTsrK0V2ZrhxUkKm9NS40tjJeIkixwdZsdrtbkvTM+7XagiksYUyYStQrXgT9qnxr62SrUb5obWwD6hsDcAEAXpfjp6wZ8nSSX3HRKZ2RJnGRDGXjoNaLTYhVEo9W++qlS700rVqzgPra+PnOr3toy2osI2EkRQ328EhQSYlelbnVenAo1MQNRRSuRsSStvEE8rz35/Zz86GBX6Xz8iJwY2Q1Zmfl5SeqpeVrNxBSVLNPhpXCjwwmgy5YRQqGeEqP0FJVXPbtNc+k7be7OszxbvUng9pfeO++GhQVpyc+XQwUKUQMLJVgPZypB4kR6nNL1+baSUbNXFqE+Gqgdv7vsmds/gorVgy1O9zmB/7ZibGJdcdUYKNITr85OXm5ze0APgCuFzclI8iz87qBqQVGR7yaRCtdzolBIcZuoAgNyY9WTRvSLvbtCb//u97j8F/wRtuNFehrtcnbdnVdPGXtJ/691eqvI4fWGokAhsNCvy6TEqwmLybU86eUv7wCtRETXpI/cP/Fvqf2Tfmw0WPzlkbECxMtx7OfUl5ZP0b10V5XF5kphe/C9obJED0yLI+atKkp9d8MfNcBPIlw3cI4cB0G4RU87C1CWCLto0oiB1jfurbskO3nl6UYDz0lRIBTiIttOzONh6Ula+09b9uW2EdfXIQ5D8nvwRVk/NjRbvP6SBCmWpZM0chMi7vQBSZoYsTC18yhAmeyJl4mRAyNcluoXqEUjVPKot64rrN46e/LFbc8aLYfSOeWhIMimXT1FYF8es7f8hb8vu2d07h/QAxVvtrsYPLR2RCyStf3iNaTJ5VwkmvsvxfQ1B0+0XdMXQYEKWsHJ41WNFOFnEwy4kqgBSVry0ZV7UEdXoE3SZrYFJc5avfEyEX/xgRODxQKeMZQ9ItBIwklhT1JI0ATyq0xBRZEsrdNRl2cnHtww6/qJoK2PGOgD9ASBuc43L00amsa8O9uKUeCO6mYrzeV4hZCkDp0aqEgby0pQmz8rKk4d8vbKh8CZVevrY0kbF9y5o6zRJESD6ecyjFYpI4tLKu5etONQPfogTS7Od/jprCOXCMHnx09W7TpccX2iJvjWeijxgKGZJbct+k2Sm5nAcg1lsHObypAYTqLtda7IiFvT+PyMR0Bbp17Qy4gmgdtNn+NP3PzG/DEFp4/XG8VeClXTh8Si0KplstCqdXhf5D/2acycX7bVgTOr1ncPeP1b59AEcQU6IcCDYAyJ7xzy6dr/gLaVkyqXD3VQ5y44GKmlrpSmuab+sn0PTVG7aW6D0MCAlGRykjQPDxuk1mCzP+DHa+WVIm7vqHMnBokDXo3R7uXxwPuVz96JdkpFhQC9SuRoEZhbtR9OuFjten9Og0zEe/K0zkDxWiv1gyo0yM2oFAmw1Fhl7fO/HozPf2fFC+DsVesD9q/JI3L6J6sWNbU4/O6TAOPrdP9kLR03//MRoINNenGKNt+feWR1ehyLWyswyDeLjl6bkxKH0V3tEQG50CnoF39q/KiD6E/F44v7sRi7QSMRoP3az5lBKHTbZHNQUj5+f8Mr01Hr/nC3GeoWuktgRDxuELfPmTR39rVXNJ2ua451wPgZFoqsbS3jZ3JSYsiTeutc6ROL017dvEcPzl61PnDs84Gr84+X1uhpf9vGIc9WWqKa+HLDoXzQwdhHEPOJNH8zzerx+PKp6Dc2HbDsLK1+V4qy0LsAvDdeZ7bGlD5+81vo77SXvhlPseTCZIWE9CeXkd6ht7kYl4O+yvrWzCPgTDfdHkd3CMyZPwsKCviWN2aeyo5Vv1de14wUnpBkLVq1GoUES5OJy19cu0ExatF/PwBnnPad2R33efMr9x46VW/AUP/Hcy4IJ4tGJCRP1xpembF6RzHo0Mw7Lw/w5WKB5pxToOyQYlhz+xXgfUZ9vGpecrzaRQfZI8Lp8VKZSerHP75hdAr8k5/wwtIFh+oN1w5I0ZKolVLn41HVD/RGMXpTy2Djm/dXgV4icrcI/MbkEfEv3DfCXm+wZJocbibEAm2O7Q5I1pLbyuvuEj/7RfbCdWWokxknX4H/Z6TqHpvyAgwD5rMBwjCQWCwh4JcOfnfFs+DsZtvsCFVevL9JhxLTt59uqOnwEbo/9v2+kqnxSkmX3eURhyqrN9L3XTnoKGjNohCMXvTL+jfXHMjIy4gnoXZwrtkFnwF62liD2ZbMLprj20izR2Py3SEw8+jV+YeLKxopnKuCCG3VxsrFuFohOTz7y92SKUvXo4YlPjkZaH8i9oe7xhWoUuIWmALIXbhi6JwEFb5ofRnqGH8Wa0boJ1X3d7rPrd1F7l2pRFTR+Z63fblpDU3gp5kgQVzUP6TJaFGWPH0rYtXoBvjTv+2uvvnjLYIUjdSMt/ZLPJsboQboNIOXVDXL2I8eck2YkEWC0HeFCxvdksFms53PC2HVcjVlcIUNTNUS20423KD959ICqNj4bJauHPME9FmT0y7L2X+6Tk/74xBIsUmPVROb/qgcDt2D/tg7EAq9BS7vudaPQkiCow2minMvCfAf1h4tTE/UoF1HumTVNq+X6hejevyDaSNTfa+7oriYkc5fopFLRQflQj7ub+MSNDlKqnXE2uvGO2EY0bfNbdTN1ogviPyiSgFfEuw45HBIUctxCQ/fNuuL3YIbvvxtNTizyrpaIdz+RB9Nv6ISDgTFI/y29GWlPB7Z3GL99zWfr0N7JPpNOB+emjAG9cY45wY8EtRbWqr83XzOtn01uuqmr2Fgv0sWihSoU40G5oHhQ5BWzXR4N17cM18UYHzyB8i1CLTbSudzW4ncTH8+dZTh2xsL00CYbR1DQcQXu0poE/JipSTFBNhxBQUH4KqFGjLzw6FTY1Je+qYQrlrf4AcL53D7E+leu/+/dTp9IsGV8p8LZM6oY6SVGS9+Oxuc6Qp/DgbA4Lq/gDpyXMVKpDV+TuEcKunvrrwzK1blRKYX6OphoWLZaLZoyh6/5U1wZvcYzuaNf+aLW8p1lvmpsQqePw0btaI43miipl2VW/HDjIm+LXmjRuSIL/TmjhMtv/y69/KBKbHtREYlHdC5DxKVUpCeoCZ4fGLVS8Y40d3fFW0Doa1aBE7Z2v/IDbeTtPcGL9Ss/ClIFAwBonvPXroTDQo3IfxdbFpenlQiFsb7+04mFIC1J6v0wD84Qi3bVzw6LUZBsEE8XA43RSUlqp74bEJhcoePOZv3sg9/erOmUndtdrzKr4aNdoUrrW6mplycfvT7u8aNBlH0X3dnpuA3rty+593N+/P6x8dQMDR5rNro/OFArf65J9fuvOm1Tfv6pb24/EYYyvJl+IW0xwL6ee26kZkXZSYub7Q6ucbinQ9CMi1ZpSBXHym/atnRo44uro31jyOyHQG2kUVlc3JC2mVuz/RlRfv1DvtqfpDO4Cg3u6zBwNx9TR6yc30uVQTOdz4QatgfbS7ul5cSjwIbrS7ODkAZKKW1zdRNQ9K3Hpt3+xQQJf91dzW3QBn1kVbUcTFN9oN/0CW1ejZAlzsWBroxHsusSHzl25tBkNKNZbePnX9VVuLrLe5ziZwqFXveeO4L0YKuVydnctEfzXGVVDdhwVKBhHwSeB3Um1nvfD8fnB0qbB8r/av37GYpehh0fpzTXwTJ6iSNlAfDmg/AKNinoK1uG0SIaG2r0xlsp39DAbc/keXN+4tP1hmwQC0MkdyNU0ub2ogbdFPHixLU19o9/tUEC8tYFwSP1XInf7WjeFy6WkEGY9VOD0WlJCufbHOAdER7sCTmn0svb7DYHsuIU/I6b3OANt1qMNo8crHwE7SdD+ima/N8qeLnNmis+ucdn9ptzlyA+S/Wgk4CKgc6SOat2erLfQo6s1O1ikF0AHMW6gwmECKgHlFkY8FWFjBBWfWpehMz88o8n1bdmTicB2vIOyvf+3TrHwMGJsbgrcVpWMfWR/x6cwuVpJY//9Pd4+8G3eg7fT4QmMvM2Hj/DVer5cJZFrfX7/5ESO6maOTktpK6mz7eXGoAwWU6dnVBpkIu4Mf4owhqBrO3qkkHQgNHqIeW7xo3ICmODba5CEocrDdZYsrmte/i1vl9uM/mrtpxCpv7L0KpkBxQinh4xw3F0DY+DcYWkKWR3wW6gfOBwMS8wuyYsYNTN9YYrF48ADvikQRhdrnXj/nkv/8Foe0/xF6mkQ5ocfrPv0IeT7VQUAFCBwUdGN41h8tuSlBIg+472Mqq1U9+cv3YpACHtO8ap/3nksuaHd6nMmJUZMfJg9yyOQnqoYWFhRcsi+bclG9PGlNVWqPzm5mBgOzHDLWkJW3BsmtBGPsP5cZoxtkCtBdEnXrKjJZKEB7w65f+tsrLMgeDNYxv9VUbmHvH5CBftT9W7QOnLQ9687s3lu4syR2YGtuWdMCxbMbq9ta01QFHhL4kMEfcxldm7CrXW0Wk/8wMbpOLAWmx5Ftbj4e9/9DghJhxgXb5FvAJUN4YNoE5YsxZs2lk/yQNTgVh1cgB0mC2qMuf/vtrwD+r9oH7bs7P205gDy7ClSrpkYxYJZ7TP4l4ZuUR3ybSEaGvCMxFiI7Pn/osSYHL6QAdWuCn3n5aBfnjnlPXzF+1A6XehJXQnKqS5AUqCaFhpCFNrQiHRftArdhV69pRWntdokoSVKt2QFadFCN9yo9W3RntLDvuqSWXPLBya/oDX2yKg94/CnQjK7PPVvC6W668LC1B+1KT3X+ECL6RN0Ep5unM1N9v+Wr9JhCa3PUBu25wqkohEqgCHaCWisHasrJGEBmwkR//stbi8PxKtlZidJHViJHljSbm75dn7wWhEYqbxEt2llR9uvNoU9tnEWd79gWBOQXl2tFD9lbVos2W/WdmJMglPJuLeiz91f+gzSnD3eSCHZKkGWAPUsEg48kibUbW6qt+afmkjHi1o8sUH9DKqmU8XD1t2rRIWG23Unl7m8CcP1q3cPr28hroqfITIULhv0S5lGxqsb+V/OKy90CEmzrmqlXjoTco4PcURbNlOlt3ShA5zvPJ1sO5/eLO1n79gcYw/qFDm4NG36KN3iYw/cs9102GNugImvUrdxmlSEAaDdavs1///knQFjIEESA/UTPOSQU+1c2wzqLKym538H7wp53QAtA/q5KKyK6Kfr2Qm9wRE6sGvYxeZ9HNNusUGHnxd29GCCkvkorXZb77450gch8sZ78kqqQDuyqy5vFxtHq7W8nA9Ri96P2VryhI8iTdVbsk+E0TKUgGvYxeJ/AVGUmJLm+nlQUpISRJXCaX7FY+/imqBOiOg529aUi/WDmfrwx0AMqk+aNGH61moJyv+JnVx/MHpmgDbqFrg9wkXy4YBHoZvU7gpFhVPwEPB+1btLMA9XwCYqmgVD3/s+EgRB9zVxgYLy9wdFFBiJaZmEfWguiBem/XLtfXO0vGIXcq6Kgtt7IRVquWg42StKWgl0t2e5vApGLeJ/2qTI4FOUkagk/iIC1OiWnEghPap5cOBFHarfOqjJTJRkdgBYsHQzbNNk8liC6wO7/dvLHZ4fo8Raug+8WqgEYiBJlxKhgZI/74/Pc/RqxYsQLNum4XuIX1UKD30b6X8NwHb/hw5eHqxe9uP4SC5FEhLkLlM7efcNNMdqCkSKWID5YfOvn0Y7/seR1EF75GZNjkQRmx43NSh5bVN+94b9dxJA7aNxYBvYi+7NHhs2391bxGDOSY3zwpx1XWZA5oc8qFfLDuRNWt93y37XvQMzinAQvo5ZXrQ1+2ADyr7VCUgF1KWHNdXrpLhwI0acD6k/VVoOfABvm713C+BPyjBTZewItrC/AHHFSk92il4lBjwRc0/mwExh9fu2cjQRAmlg1czI3YVkWl2Qz+H+DPRmCutcPKI2XzFSKh/5wu6OfGxQKQpNXawP8D/NkIjICdXr5lSXxiDMW0Vgh2ZNVMnExM7j/V+Mzi6O/Kdl7iz0hgZgEk8s3/2SVPi1ProIcMg4SmUBd2FKRvdrqXDvvgx1dB3yqYf6Gb8BWmg4oXbl9peWuWddXfrnwY7XnY9j0f/IU/BTrmePkcDX1p+/+Fv/AX/kIY+D935gjnRm3Q5wAAAABJRU5ErkJggg==", Ni = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAF80lEQVRo3t2aT0wUVxzHv2/+7NZSWFd3SW1ql6BBuHChxZSmloQYgYsnD/bghcSLJ4LhoMcejMZIYoIntQkHL00kMR4aFTBAk5pNw6VpCQfJ1qiEP5ZlYXd258379sDshmUFlmWApS95h52dN/P5zvv93m/m93uCJNY2IYQAoAMIAmgC8AOAbwHUAwi5/+1mUwDmAEwBGAPwG4AogH8BOFwPTDLXXbgAgEYAzwCkANgAHPfC3KOu3HvaLsOQyxQAoOcxr4E3AYQB9AB4716AZdIdl6nHZTTzBLhPPgzgJwDpMgJf39MuYzg7EwAg3KnpKXP4tSJ6XGYBAIZrX+8PAHy2v3eZDbjTMVRmNl+MTzxz2dHpenp5wAlBYX5KrSJM4a+i0M2Nzk0BaDcAfJedin1vQoP22eeo7OiDUd0AtTyDxK+9kHN/A07G5c41A0CrADDqitD2mR7CX4nDPw7C/KoFQvcDVJALU1gc6IQT/wegWh/wxjQAdVlv3l9+AT1YC/OLryF0ExAC0HToh2tgftm8+nu9YqDecB1BFH8fURDJt8f58VsRAsL8BNC0NTgEqEBprbOenICQUazpCCGg6zp8Pl/umOM4sG0bSqmix5umWSBCSglbKheSOXjKDDLTL2HHxl2LKWh60c5rGAZOnTqFmzdvwjBWhy0uLuLKlSuYn5/fEj4YDKKrqwttbW15AtLpNJ4+fYqHD3+GWpmF9ecvEJoJUsGZ/QupiYdQ1iKwyUwXtbz5fD6eO3eOlmVRSkkpJWdmZhiJRDYdJ4RgIBDgtWvXuLS0lBsrpWQymeTY2BhDoRA1TVtdQnUfheGnMPyEbhJC24qtOAF+v5/t7e20bZvZNjs7y5qamg3HaJrGqqoq3r59m4lEgkopkqRSiul0ms+fP2dDQwNN09xJ7NgdAbquMxgM8s6dO0wmkwXw4+PjPHnyJA3D2Gnw815A9snfunWLmUymAP7Vq1cMBoPUdd2L6O2tACEEq6qq2NfXlwdPMmc2kUhk1ea9ef3wToAQgkePHmVfX1+e2ZCkZVkcHh5mXV2dV0/eWwFCCIZCIfb393NlZSUPPpVKcWhoiMeOHfPC5r0XoGkaA4EA7927lwevlKJlWXz8+DGPHz++G/A7EzA3N8cTJ07k4FOpVAH8kydPGIlEvDYbbwQsLCywqamJ/f39BQ6byWQ4OjrKcDjspcN6KyCdTnNiYqIAniSTySQ7Ojro8/kohChPAUopSikL4EnmXjV6e3t55MiR3ZyF0gVs1RzH4fLyMh89esT6+nr6fL7yFSClZCKRYCqVouM4ef9ZlsXJyUm2trayoqLCa5PamQClFG3b5tTUFM+fP8/u7m6+e/eu4DwpJT98+MAbN24wFArRMAyvhOxMgG3bjMViPH36NE3TpN/v55kzZxiNRmnbdp5/ZJfWkZERNjY2euXgpQuQUvL169esra3NrfNCCBqGwerqaj548IDpdLpARHY2urq6WFlZudMYUbqAeDzOzs7OgggrhKCu6wwEArx06RJjsdhHTSqRSDAajfLu3btsaGjYn0hcW1u76dfYoUOH2NLSwuHh4YIXvKz/xONxXrhwoSQBO8oFkdz0g54kUqkUotEoLl68iIGBASwtLeXGCCFgGAZ8Ph/8fn9JDHuSzLJtG3Nzc7h69SouX76MN2/eIJPJFJXN8FRA9oln+5riyNZ1I6WwvLyMwcFBtLW14f79+4jFYrm0zHbzS2vzi04xdS/HcfD27Vu8ePECur56ejweRyKR2PZsTE9Po7u7G9evX0dzczPOnj2L6enpkuppAsAMgOqtsnNr7TWb15FSwrZtOI5TQiZRQNM06LoOTdOglEImk9mWQQCYNQBMFpNeJAnbtmHbtid+QRKO45Qkfo2AKQ3A7xvl7cq85bLTLwHIAyhAujVkhN1yzUErMQ1lS0wHusinuwcst7fuwVaCnbaMWyseAWAd/EL3/2KrwQabPYbKaLPHs402e4gtttt841Ywv3eLgeE9eAF0AMy7AfZ3d5n/Y6PtNv8Bp+yd9NWMHOkAAAAASUVORK5CYII=", qr = {
  // ClaudeLogoArtwork — reused unchanged from block/buzz-app (claude.png)
  claude: (t, a) => t(
    "svg",
    {
      width: a,
      height: a,
      viewBox: "0 0 32 32",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    t("image", { href: Ci, width: 32, height: 32 })
  ),
  // CodexLogoArtwork — OpenAI Blossom mark (block/buzz-app, OpenAI Brand Kit)
  openai: (t, a) => t(
    "svg",
    {
      width: a,
      height: a,
      fill: "currentColor",
      viewBox: "176 176 364 364",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    t("path", { d: "M508.749 317.399C516.777 287.314 508.991 253.884 485.389 230.282C461.788 206.681 428.36 198.895 398.273 206.923C376.231 184.928 343.39 174.956 311.148 183.596C278.906 192.234 255.45 217.292 247.36 247.361C217.291 255.451 192.233 278.91 183.595 311.149C174.957 343.391 184.927 376.232 206.924 398.274C198.896 428.359 206.683 461.789 230.284 485.391C253.885 508.992 287.313 516.779 317.401 508.75C339.442 530.745 372.286 540.717 404.525 532.079C436.767 523.441 460.223 498.384 468.313 468.315C498.383 460.224 523.44 436.766 532.078 404.526C540.716 372.285 530.747 339.443 508.749 317.402V317.399ZM470.899 244.776C486.892 260.77 493.488 282.601 490.687 303.412L415.577 260.046C412.411 258.218 408.509 258.218 405.345 260.046L317.401 310.82V277.526C317.401 275.191 318.652 273.005 320.676 271.837L387.644 233.174C414.178 218.353 448.346 222.223 470.901 244.776H470.899ZM357.837 311.144L398.275 334.491V381.185L357.837 404.532L317.398 381.185V334.491L357.837 311.144ZM264.776 269.693C265.207 239.305 285.644 211.649 316.453 203.393C338.3 197.54 360.505 202.744 377.127 215.573L302.014 258.937C298.848 260.764 296.898 264.144 296.898 267.798V369.346L268.065 352.699C266.043 351.531 264.776 349.353 264.776 347.017V269.691V269.693ZM203.391 316.454C209.244 294.608 224.854 277.978 244.276 269.999V356.73C244.276 360.384 246.226 363.763 249.392 365.591L337.337 416.365L308.503 433.013C306.481 434.181 303.961 434.188 301.939 433.02L234.971 394.357C208.868 378.789 195.138 347.261 203.391 316.454ZM244.775 470.9C228.781 454.906 222.186 433.075 224.986 412.264L300.096 455.63C303.263 457.457 307.164 457.457 310.328 455.63L398.273 404.856V438.149C398.273 440.485 397.022 442.671 394.997 443.839L328.029 482.502C301.495 497.322 267.327 493.452 244.772 470.9H244.775ZM450.897 445.982C450.466 476.371 430.029 504.027 399.22 512.283C377.373 518.136 355.168 512.932 338.547 500.102L413.659 456.738C416.826 454.911 418.775 451.532 418.775 447.877V346.329L447.609 362.977C449.631 364.145 450.897 366.323 450.897 368.659V445.985V445.982ZM512.282 399.221C506.429 421.068 490.819 437.697 471.397 445.676V358.946C471.397 355.292 469.448 351.912 466.281 350.085L378.336 299.311L407.17 282.663C409.192 281.495 411.712 281.487 413.734 282.655L480.702 321.318C506.805 336.887 520.536 368.415 512.282 399.221Z" })
  ),
  // DeepSeekLogoArtwork — MIT © DeepSeek, Wikimedia Commons (block/buzz-app)
  deepseek: (t, a) => t(
    "svg",
    {
      width: a,
      height: a,
      viewBox: "0 0 30 30",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    t("path", { fill: `${st}4D6BFE`, d: "M27.501 8.46875C27.249 8.3457 27.1406 8.58008 26.9932 8.69922C26.9434 8.73828 26.9004 8.78906 26.8584 8.83398C26.4902 9.22852 26.0605 9.48633 25.5 9.45508C24.6787 9.41016 23.9785 9.66797 23.3594 10.2969C23.2275 9.52148 22.79 9.05859 22.125 8.76172C21.7764 8.60742 21.4238 8.45312 21.1807 8.11719C21.0098 7.87891 20.9639 7.61328 20.8779 7.35156C20.8242 7.19336 20.7695 7.03125 20.5879 7.00391C20.3906 6.97266 20.3135 7.13867 20.2363 7.27734C19.9258 7.84375 19.8066 8.46875 19.8174 9.10156C19.8447 10.5234 20.4453 11.6562 21.6367 12.4629C21.7725 12.5547 21.8076 12.6484 21.7646 12.7832C21.6836 13.0605 21.5869 13.3301 21.501 13.6074C21.4473 13.7852 21.3662 13.8242 21.1768 13.7461C20.5225 13.4727 19.957 13.0684 19.458 12.5781C18.6104 11.7578 17.8438 10.8516 16.8877 10.1426C16.6631 9.97656 16.4395 9.82227 16.207 9.67578C15.2314 8.72656 16.335 7.94727 16.5898 7.85547C16.8574 7.75977 16.6826 7.42773 15.8193 7.43164C14.957 7.43555 14.167 7.72461 13.1611 8.10938C13.0137 8.16797 12.8594 8.21094 12.7002 8.24414C11.7871 8.07227 10.8389 8.0332 9.84766 8.14453C7.98242 8.35352 6.49219 9.23633 5.39648 10.7441C4.08105 12.5547 3.77148 14.6133 4.15039 16.7617C4.54883 19.0234 5.70215 20.8984 7.47559 22.3633C9.31348 23.8809 11.4307 24.625 13.8457 24.4824C15.3125 24.3984 16.9463 24.2012 18.7881 22.6406C19.2529 22.8711 19.7402 22.9629 20.5498 23.0332C21.1729 23.0918 21.7725 23.002 22.2373 22.9062C22.9648 22.752 22.9141 22.0781 22.6514 21.9531C20.5186 20.959 20.9863 21.3633 20.5605 21.0371C21.6445 19.752 23.2783 18.418 23.917 14.0977C23.9668 13.7539 23.9238 13.5391 23.917 13.2598C23.9131 13.0918 23.9512 13.0254 24.1445 13.0059C24.6787 12.9453 25.1973 12.7988 25.6738 12.5352C27.0557 11.7793 27.6123 10.5391 27.7441 9.05078C27.7637 8.82422 27.7402 8.58789 27.501 8.46875ZM15.46 21.8613C13.3926 20.2344 12.3906 19.6992 11.9766 19.7227C11.5898 19.7441 11.6592 20.1875 11.7441 20.4766C11.833 20.7617 11.9492 20.959 12.1123 21.209C12.2246 21.375 12.3018 21.623 12 21.8066C11.334 22.2207 10.1768 21.668 10.1221 21.6406C8.77539 20.8477 7.64941 19.7988 6.85547 18.3652C6.08984 16.9844 5.64453 15.5039 5.57129 13.9238C5.55176 13.541 5.66406 13.4062 6.04297 13.3379C6.54199 13.2461 7.05762 13.2266 7.55664 13.2988C9.66602 13.6074 11.4619 14.5527 12.9668 16.0469C13.8262 16.9004 14.4766 17.918 15.1465 18.9121C15.8584 19.9688 16.625 20.9746 17.6006 21.7988C17.9443 22.0879 18.2197 22.3086 18.4824 22.4707C17.6895 22.5586 16.3652 22.5781 15.46 21.8613ZM16.4502 15.4805C16.4502 15.3105 16.5859 15.1758 16.7568 15.1758C16.7949 15.1758 16.8301 15.1836 16.8613 15.1953C16.9033 15.2109 16.9424 15.2344 16.9727 15.2695C17.0273 15.3223 17.0586 15.4004 17.0586 15.4805C17.0586 15.6504 16.9229 15.7852 16.7529 15.7852C16.582 15.7852 16.4502 15.6504 16.4502 15.4805ZM19.5273 17.0625C19.3301 17.1426 19.1328 17.2129 18.9434 17.2207C18.6494 17.2344 18.3281 17.1152 18.1533 16.9688C17.8828 16.7422 17.6895 16.6152 17.6074 16.2168C17.5732 16.0469 17.5928 15.7852 17.623 15.6348C17.6934 15.3105 17.6152 15.1035 17.3877 14.9141C17.2012 14.7598 16.9658 14.7188 16.7061 14.7188C16.6094 14.7188 16.5205 14.6758 16.4541 14.6406C16.3457 14.5859 16.2568 14.4512 16.3418 14.2852C16.3691 14.2324 16.501 14.1016 16.5322 14.0781C16.8838 13.877 17.29 13.9434 17.666 14.0938C18.0146 14.2363 18.2773 14.498 18.6562 14.8672C19.0439 15.3145 19.1133 15.4395 19.334 15.7734C19.5078 16.0371 19.667 16.3066 19.7754 16.6152C19.8408 16.8066 19.7559 16.9648 19.5273 17.0625Z" })
  ),
  // GrokLogoArtwork — Public Domain, Wikimedia Commons (block/buzz-app)
  grok: (t, a) => t(
    "svg",
    {
      width: a,
      height: a,
      viewBox: "0 0 34 34",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    t("path", { fill: "currentColor", d: "M13.2371 21.0407L24.3186 12.8506C24.8619 12.4491 25.6384 12.6057 25.8973 13.2294C27.2597 16.5185 26.651 20.4712 23.9403 23.1851C21.2297 25.8989 17.4581 26.4941 14.0108 25.1386L10.2449 26.8843C15.6463 30.5806 22.2053 29.6665 26.304 25.5601C29.5551 22.3051 30.562 17.8683 29.6205 13.8673L29.629 13.8758C28.2637 7.99809 29.9647 5.64871 33.449 0.844576C33.5314 0.730667 33.6139 0.616757 33.6964 0.5L29.1113 5.09055V5.07631L13.2343 21.0436" }),
    t("path", { fill: "currentColor", d: "M10.9503 23.0313C7.07343 19.3235 7.74185 13.5853 11.0498 10.2763C13.4959 7.82722 17.5036 6.82767 21.0021 8.2971L24.7595 6.55998C24.0826 6.07017 23.215 5.54334 22.2195 5.17313C17.7198 3.31926 12.3326 4.24192 8.67479 7.90126C5.15635 11.4239 4.0499 16.8403 5.94992 21.4622C7.36924 24.9165 5.04257 27.3598 2.69884 29.826C1.86829 30.7002 1.0349 31.5745 0.36364 32.5L10.9474 23.0341" })
  ),
  // ZaiLogoArtwork — Public Domain, Z.ai official favicon (block/buzz-app)
  glm: (t, a) => t(
    "svg",
    {
      width: a,
      height: a,
      viewBox: "0 0 30 30",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    t("path", {
      fill: `${st}2D2D2D`,
      stroke: `${st}FFF`,
      strokeWidth: "0.6317",
      strokeMiterlimit: "10",
      d: "M24.51,28.51H5.49c-2.21,0-4-1.79-4-4V5.49c0-2.21,1.79-4,4-4h19.03c2.21,0,4,1.79,4,4v19.03   C28.51,26.72,26.72,28.51,24.51,28.51z"
    }),
    t("path", { fill: `${st}FFF`, d: "M15.47,7.1l-1.3,1.85c-0.2,0.29-0.54,0.47-0.9,0.47h-7.1V7.09C6.16,7.1,15.47,7.1,15.47,7.1z" }),
    t("polygon", { fill: `${st}FFF`, points: "24.3,7.1 13.14,22.91 5.7,22.91 16.86,7.1" }),
    t("path", { fill: `${st}FFF`, d: "M14.53,22.91l1.31-1.86c0.2-0.29,0.54-0.47,0.9-0.47h7.09v2.33H14.53z" })
  ),
  // KimiLogoArtwork — Moonshot Kimi official favicon (block/buzz-app, kimi.png)
  kimi: (t, a) => t(
    "svg",
    {
      width: a,
      height: a,
      viewBox: "0 0 48 48",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    t("image", { href: Ni, width: 48, height: 48 })
  ),
  // GooseLogoArtwork — Apache-2.0 © Block, Inc. (block/buzz-app)
  goose: (t, a) => t(
    "svg",
    {
      width: a,
      height: a,
      fill: "currentColor",
      viewBox: "0 0 45 45",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    t("path", { d: "M43.2098 39.2492L39.8118 36.4522C37.9646 34.9318 36.3923 33.1051 35.1631 31.0529C33.4647 28.2172 31.1178 25.8243 28.3164 24.071L26.9482 23.2744C26.4794 22.9485 26.1525 22.4405 26.106 21.8675C26.0762 21.4981 26.1647 21.1678 26.3712 20.8771C27.0837 19.873 30.9617 15.6995 31.6365 15.1411C32.5056 14.4228 33.4739 13.8253 34.3724 13.1412C34.5001 13.0438 34.6283 12.9469 34.7545 12.8481C34.7589 12.8437 34.7653 12.8403 34.7692 12.8363C35.0574 12.6088 35.3295 12.3671 35.5458 12.0803C36.5993 10.8604 36.5783 9.82938 36.5783 9.82938C36.5783 9.82938 36.5793 9.8284 36.5798 9.82791C36.4677 9.5534 36.0645 8.69902 35.2449 8.29825C35.9696 8.28406 36.7872 8.55564 37.1582 8.91873C37.6039 8.21947 37.8922 7.76585 38.3404 7.00347C38.4471 6.82241 38.5038 6.48771 38.2998 6.30029C38.2998 6.30029 38.2988 6.30029 38.2978 6.30029C38.2978 6.30029 38.2978 6.29931 38.2978 6.29833C38.2939 6.29442 38.289 6.29148 38.2851 6.28757C38.2812 6.28365 38.2787 6.27925 38.2743 6.27485C38.2743 6.27485 38.2734 6.27485 38.2724 6.27485C38.2724 6.27485 38.2724 6.27387 38.2724 6.27289C38.2641 6.26457 38.2548 6.25821 38.246 6.25038C38.2406 6.245 38.2362 6.23864 38.2313 6.23276C38.2254 6.22787 38.219 6.22347 38.2137 6.21808C38.2053 6.20977 38.2 6.19949 38.1911 6.19166C38.1911 6.19166 38.1897 6.19117 38.1892 6.19166C38.1892 6.19166 38.1892 6.19068 38.1892 6.1897C38.1853 6.18579 38.1804 6.18285 38.1765 6.17894C38.1726 6.17502 38.1696 6.17013 38.1657 6.16621C38.1657 6.16621 38.1642 6.16572 38.1637 6.16621C38.1637 6.16621 38.1637 6.16524 38.1637 6.16426C37.9763 5.9602 37.6416 6.01697 37.4606 6.12364C36.4692 6.70693 35.5047 7.33475 34.6351 7.88525C34.6351 7.88525 33.6046 7.86372 32.3842 8.91775C32.097 9.13452 31.8552 9.4066 31.6282 9.69433C31.6238 9.69873 31.6199 9.7046 31.6164 9.70901C31.5171 9.83476 31.4202 9.96297 31.3233 10.0912C30.6387 10.9901 30.0417 11.958 29.3234 12.8271C28.7656 13.5023 24.5915 17.3798 23.5874 18.0923C23.2967 18.2988 22.9669 18.3879 22.597 18.3575C22.0245 18.3115 21.5161 17.9842 21.1902 17.5154L20.3935 16.1472C18.6402 13.3448 16.2474 10.9989 13.4117 9.30041C11.3594 8.0712 9.5332 6.49847 8.01234 4.65172L5.2153 1.25377C5.0773 1.08642 4.81306 1.11382 4.71422 1.30662C4.39615 1.92612 3.78888 3.23411 3.32353 4.99327C3.31227 5.03487 3.32206 5.07891 3.34946 5.11218C3.92786 5.81095 5.26717 7.35089 6.8624 8.65351C6.97348 8.74403 6.88246 8.92313 6.74447 8.88496C5.36846 8.51013 4.03062 7.90825 3.02944 7.39542C2.94772 7.35383 2.84887 7.4057 2.83713 7.49672C2.68152 8.74354 2.64139 10.1127 2.80581 11.5562C2.8107 11.6032 2.84055 11.6438 2.8841 11.6629C4.02572 12.1596 5.85143 12.8804 7.76816 13.3389C7.90713 13.3722 7.90273 13.5723 7.76229 13.5992C6.26982 13.8801 4.70688 13.9427 3.43656 13.9261C3.3475 13.9251 3.28193 14.0093 3.30591 14.0949C3.56085 14.9958 3.90632 15.9118 4.3619 16.8342C4.55029 17.2487 4.75532 17.6553 4.97504 18.0532C5.01271 18.1212 5.08562 18.1618 5.16343 18.1584C6.21207 18.107 7.47946 17.9964 8.75369 17.7713C8.97095 17.7331 9.08741 18.0189 8.90391 18.1417C8.03877 18.7201 7.11588 19.2183 6.25758 19.6283C6.14259 19.6836 6.1054 19.8304 6.18125 19.9327C6.69114 20.6236 7.25191 21.2774 7.86114 21.8866C7.86114 21.8866 10.8608 24.9763 10.9425 25.2185C12.6928 23.4261 15.5701 21.4394 18.7474 19.7047C14.4921 23.1672 12.1198 25.7235 10.9258 27.1758L10.0935 28.3439C9.66091 28.9507 9.2856 29.5951 8.97193 30.2709C7.92231 32.5292 6.19201 37.0966 6.19201 37.0966C6.0594 37.4543 6.16755 37.8072 6.39753 38.0371C6.40292 38.0425 6.4083 38.0479 6.41417 38.0528C6.41955 38.0582 6.42445 38.0641 6.42983 38.0694C6.66031 38.2999 7.01263 38.4076 7.37033 38.275C7.37033 38.275 11.9368 36.5447 14.1961 35.495C14.8719 35.1814 15.5168 34.8056 16.1231 34.3735L17.4095 33.457C18.0907 32.9715 19.0234 33.0489 19.615 33.6405L22.5804 36.6058C23.1896 37.2151 23.8433 37.7758 24.5343 38.2857C24.637 38.3611 24.7833 38.3244 24.8386 38.2094C25.2492 37.3516 25.7473 36.4277 26.3252 35.5631C26.4481 35.3796 26.7343 35.4965 26.6957 35.7133C26.4701 36.988 26.3605 38.2554 26.3086 39.3035C26.3047 39.3809 26.3458 39.4543 26.4138 39.4919C26.8112 39.7121 27.2178 39.9172 27.6327 40.1051C28.5551 40.5606 29.4717 40.9066 30.3721 41.1611C30.4577 41.185 30.5419 41.1195 30.5409 41.0304C30.5237 39.7596 30.5864 38.1967 30.8677 36.7047C30.8942 36.5638 31.0943 36.5593 31.1281 36.6988C31.5861 38.616 32.3069 40.4417 32.8041 41.5829C32.8231 41.6264 32.8633 41.6558 32.9107 41.6612C34.3543 41.8256 35.7234 41.7855 36.9703 41.6298C37.0618 41.6186 37.1136 41.5197 37.0715 41.4375C36.5587 40.4364 35.9568 39.0975 35.582 37.7225C35.5443 37.584 35.7229 37.4935 35.8135 37.6046C37.1161 39.1998 38.656 40.5391 39.3548 41.1175C39.3881 41.1449 39.4326 41.1542 39.4737 41.1434C41.2333 40.6786 42.5413 40.0713 43.1604 39.7528C43.3532 39.6539 43.3806 39.3897 43.2132 39.2517L43.2098 39.2492Z" })
  ),
  // PiLogoArtwork — MIT © 2026 Earendil Inc. (block/buzz-app)
  pi: (t, a) => t(
    "svg",
    {
      width: a,
      height: a,
      viewBox: "0 0 800 800",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    t("rect", { width: 800, height: 800, rx: 120, fill: `${st}09090b` }),
    t("path", { fill: `${st}fff`, fillRule: "evenodd", d: "M165.29 165.29 H517.36 V400 H400 V517.36 H282.65 V634.72 H165.29 Z M282.65 282.65 V400 H400 V282.65 Z" }),
    t("path", { fill: `${st}fff`, d: "M517.36 400 H634.72 V634.72 H517.36 Z" })
  ),
  // Gemini — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, gemini.svg)
  gemini: (t, a) => t(
    "svg",
    {
      width: a,
      height: a,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    t("path", { d: "M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" })
  ),
  // Google — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, google-color.svg)
  google: (t, a) => t(
    "svg",
    {
      width: a,
      height: a,
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    t("path", { fill: `${st}4285F4`, d: "M23 12.245c0-.905-.075-1.565-.236-2.25h-10.54v4.083h6.186c-.124 1.014-.797 2.542-2.294 3.569l-.021.136 3.332 2.53.23.022C21.779 18.417 23 15.593 23 12.245z" }),
    t("path", { fill: `${st}34A853`, d: "M12.225 23c3.03 0 5.574-.978 7.433-2.665l-3.542-2.688c-.948.648-2.22 1.1-3.891 1.1a6.745 6.745 0 01-6.386-4.572l-.132.011-3.465 2.628-.045.124C4.043 20.531 7.835 23 12.225 23z" }),
    t("path", { fill: `${st}FBBC05`, d: "M5.84 14.175A6.65 6.65 0 015.463 12c0-.758.138-1.491.361-2.175l-.006-.147-3.508-2.67-.115.054A10.831 10.831 0 001 12c0 1.772.436 3.447 1.197 4.938l3.642-2.763z" }),
    t("path", { fill: `${st}EB4335`, d: "M12.225 5.253c2.108 0 3.529.892 4.34 1.638l3.167-3.031C17.787 2.088 15.255 1 12.225 1 7.834 1 4.043 3.469 2.197 7.062l3.63 2.763a6.77 6.77 0 016.398-4.572z" })
  ),
  // NVIDIA — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, nvidia.svg)
  nvidia: (t, a) => t(
    "svg",
    {
      width: a,
      height: a,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    t("path", { d: "M10.212 8.976V7.62c.127-.01.256-.017.388-.021 3.596-.117 5.957 3.184 5.957 3.184s-2.548 3.647-5.282 3.647a3.227 3.227 0 01-1.063-.175v-4.109c1.4.174 1.681.812 2.523 2.258l1.873-1.627a4.905 4.905 0 00-3.67-1.846 6.594 6.594 0 00-.729.044m0-4.476v2.025c.13-.01.259-.019.388-.024 5.002-.174 8.261 4.226 8.261 4.226s-3.743 4.69-7.643 4.69c-.338 0-.675-.031-1.007-.092v1.25c.278.038.558.057.838.057 3.629 0 6.253-1.91 8.794-4.169.421.347 2.146 1.193 2.501 1.564-2.416 2.083-8.048 3.763-11.24 3.763-.308 0-.603-.02-.894-.048V19.5H24v-15H10.21zm0 9.756v1.068c-3.356-.616-4.287-4.21-4.287-4.21a7.173 7.173 0 014.287-2.138v1.172h-.005a3.182 3.182 0 00-2.502 1.178s.615 2.276 2.507 2.931m-5.961-3.3c1.436-1.935 3.604-3.148 5.961-3.336V6.523C5.81 6.887 2 10.723 2 10.723s2.158 6.427 8.21 7.015v-1.166C5.77 16 4.25 10.958 4.25 10.958h-.002z" })
  ),
  // Mistral — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, mistral.svg)
  mistral: (t, a) => t(
    "svg",
    {
      width: a,
      height: a,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    t("path", { clipRule: "evenodd", d: "M3.428 3.4h3.429v3.428h3.429v3.429h-.002 3.431V6.828h3.427V3.4h3.43v13.714H24v3.429H13.714v-3.428h-3.428v-3.429h-3.43v3.428h3.43v3.429H0v-3.429h3.428V3.4zm10.286 13.715h3.428v-3.429h-3.427v3.429z" })
  ),
  // Meta / Llama — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, meta.svg)
  llama: (t, a) => t(
    "svg",
    {
      width: a,
      height: a,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    t("path", { d: "M6.897 4c1.915 0 3.516.932 5.43 3.376l.282-.373c.19-.246.383-.484.58-.71l.313-.35C14.588 4.788 15.792 4 17.225 4c1.273 0 2.469.557 3.491 1.516l.218.213c1.73 1.765 2.917 4.71 3.053 8.026l.011.392.002.25c0 1.501-.28 2.759-.818 3.7l-.14.23-.108.153c-.301.42-.664.758-1.086 1.009l-.265.142-.087.04a3.493 3.493 0 01-.302.118 4.117 4.117 0 01-1.33.208c-.524 0-.996-.067-1.438-.215-.614-.204-1.163-.56-1.726-1.116l-.227-.235c-.753-.812-1.534-1.976-2.493-3.586l-1.43-2.41-.544-.895-1.766 3.13-.343.592C7.597 19.156 6.227 20 4.356 20c-1.21 0-2.205-.42-2.936-1.182l-.168-.184c-.484-.573-.837-1.311-1.043-2.189l-.067-.32a8.69 8.69 0 01-.136-1.288L0 14.468c.002-.745.06-1.49.174-2.23l.1-.573c.298-1.53.828-2.958 1.536-4.157l.209-.34c1.177-1.83 2.789-3.053 4.615-3.16L6.897 4zm-.033 2.615l-.201.01c-.83.083-1.606.673-2.252 1.577l-.138.199-.01.018c-.67 1.017-1.185 2.378-1.456 3.845l-.004.022a12.591 12.591 0 00-.207 2.254l.002.188c.004.18.017.36.04.54l.043.291c.092.503.257.908.486 1.208l.117.137c.303.323.698.492 1.17.492 1.1 0 1.796-.676 3.696-3.641l2.175-3.4.454-.701-.139-.198C9.11 7.3 8.084 6.616 6.864 6.616zm10.196-.552l-.176.007c-.635.048-1.223.359-1.82.933l-.196.198c-.439.462-.887 1.064-1.367 1.807l.266.398c.18.274.362.56.55.858l.293.475 1.396 2.335.695 1.114c.583.926 1.03 1.6 1.408 2.082l.213.262c.282.326.529.54.777.673l.102.05c.227.1.457.138.718.138.176.002.35-.023.518-.073.338-.104.61-.32.813-.637l.095-.163.077-.162c.194-.459.29-1.06.29-1.785l-.006-.449c-.08-2.871-.938-5.372-2.2-6.798l-.176-.189c-.67-.683-1.444-1.074-2.27-1.074z" })
  ),
  // Qwen — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, qwen.svg)
  qwen: (t, a) => t(
    "svg",
    {
      width: a,
      height: a,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    t("path", { d: "M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z" })
  ),
  // MiniMax — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, minimax.svg)
  minimax: (t, a) => t(
    "svg",
    {
      width: a,
      height: a,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    t("path", { d: "M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z" })
  ),
  // Antigravity — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, antigravity.svg)
  antigravity: (t, a) => t(
    "svg",
    {
      width: a,
      height: a,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    t("path", { d: "M21.751 22.607c1.34 1.005 3.35.335 1.508-1.508C17.73 15.74 18.904 1 12.037 1 5.17 1 6.342 15.74.815 21.1c-2.01 2.009.167 2.511 1.507 1.506 5.192-3.517 4.857-9.714 9.715-9.714 4.857 0 4.522 6.197 9.714 9.715z" })
  )
};
function Mi(t, a, e, n) {
  const o = a !== "unknown" ? _i[a] : (n || "M").trim().charAt(0).toUpperCase() || "•";
  return t(
    "span",
    {
      className: "nm-brand-monogram",
      "data-monogram": "true",
      "aria-hidden": "true",
      style: {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: `${e}px`,
        height: `${e}px`,
        fontSize: `${Math.max(10, Math.round(e * 0.68))}px`,
        fontWeight: 600,
        lineHeight: 1,
        color: "var(--nm-muted, currentColor)",
        userSelect: "none"
      }
    },
    o
  );
}
const zo = /* @__PURE__ */ new WeakMap();
function Ai(t, a, e) {
  const n = qr[a];
  if (typeof n != "function") return null;
  if (typeof t != "function") return n(t, e);
  let o = zo.get(t);
  o || (o = /* @__PURE__ */ new Map(), zo.set(t, o));
  const r = `${a}:${e}`;
  if (o.has(r))
    return o.get(r);
  const l = n(t, e);
  return o.set(r, l), l;
}
function Xe(t, a) {
  const e = t.createElement, n = a.brand || Fa({
    model: a.model,
    platform: a.platform,
    groupId: a.groupId,
    groupLabel: a.groupLabel
  }), o = typeof a.size == "number" && Number.isFinite(a.size) ? a.size : 16, r = Math.max(14, Math.min(48, Math.round(o))), l = a.title || Ft[n] || "Modelo", s = a.hostIcons || (a.hostUI ? co(a.hostUI) : null), d = s && (n === "claude" ? s.claude : n === "openai" ? s.openai : n === "grok" ? s.grok : n === "deepseek" ? s.deepseek : n === "glm" ? s.glm : n === "kimi" ? s.kimi : n === "goose" ? s.goose : n === "pi" ? s.pi : null), i = qr[n], c = typeof d == "function" ? e(d, { size: r }) : typeof i == "function" ? Ai(e, n, r) : Mi(e, n, r, String(a.model || a.groupLabel || l));
  return e(
    "span",
    {
      className: a.className ? `nm-brand-logo ${a.className}` : "nm-brand-logo",
      "data-brand": n,
      "data-host-icon": typeof d == "function" ? "true" : "false",
      "data-official-artwork": typeof i == "function" ? "true" : "false",
      title: l,
      "aria-label": l,
      role: "img",
      style: {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: `${r}px`,
        height: `${r}px`,
        flexShrink: 0,
        color: "currentColor",
        verticalAlign: "middle",
        lineHeight: 1
      }
    },
    c
  );
}
const uo = `
[data-nexusmind-root="true"] .nm-icon-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  min-width: 28px;
  min-height: 28px;
  padding: 0;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--nm-fg-secondary);
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease, opacity 0.12s ease;
}

[data-nexusmind-root="true"] .nm-icon-action:hover:not(:disabled) {
  background: var(--nm-surface);
  border-color: var(--nm-border);
  color: var(--nm-fg);
}

[data-nexusmind-root="true"] .nm-icon-action[data-active="true"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
}

[data-nexusmind-root="true"] .nm-icon-action[data-destructive="true"]:hover:not(:disabled) {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

[data-nexusmind-root="true"] .nm-icon-action[data-destructive="true"][data-active="true"] {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

[data-nexusmind-root="true"] .nm-icon-action:focus-visible {
  outline: 2px solid var(--nm-primary, var(--affordance-accent-prominent));
  outline-offset: 2px;
}

[data-nexusmind-root="true"] .nm-icon-action:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-icon-action-group {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 9px;
  background: var(--nm-inset);
  border: 1px solid var(--nm-border);
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-icon-action-group .nm-icon-action {
  width: 28px;
  height: 28px;
  border-radius: 7px;
}

[data-nexusmind-root="true"] .nm-icon-action-bar {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  flex-wrap: nowrap;
  flex-shrink: 0;
}
`;
function Ti(t, a, e = 16) {
  const n = t.createElement, o = {
    viewBox: "0 0 24 24",
    width: e,
    height: e,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    focusable: "false",
    style: { display: "block", flexShrink: 0 }
  };
  switch (a) {
    case "test":
      return n(
        "svg",
        o,
        n("polyline", { points: "22 12 18 12 15 21 9 3 6 12 2 12" })
      );
    case "qualify":
      return n(
        "svg",
        o,
        n("path", {
          d: "m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"
        })
      );
    case "auto":
      return n(
        "svg",
        o,
        n("circle", { cx: 12, cy: 12, r: 3 }),
        n("path", {
          d: "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.78 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.73 0-1.25.4-1.51 1z"
        })
      );
    case "vip":
      return n(
        "svg",
        o,
        n("path", { d: "M3 18h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 18z" })
      );
    case "block":
      return n(
        "svg",
        o,
        n("circle", { cx: 12, cy: 12, r: 9 }),
        n("line", { x1: 5.6, y1: 5.6, x2: 18.4, y2: 18.4 })
      );
    case "pin":
      return n(
        "svg",
        o,
        n("line", { x1: 12, y1: 17, x2: 12, y2: 22 }),
        n("path", { d: "M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z" })
      );
    case "apply":
      return n(
        "svg",
        o,
        n("polyline", { points: "20 6 9 17 4 12" })
      );
    case "power":
    default:
      return n(
        "svg",
        o,
        n("path", { d: "M18.36 6.64a9 9 0 1 1-12.73 0" }),
        n("line", { x1: 12, y1: 2, x2: 12, y2: 12 })
      );
  }
}
function Ye(t, a) {
  var i, c;
  const e = t.createElement, n = a["aria-label"], o = a.title || n, r = Ti(t, a.kind, 16), l = (i = a.hostUI) == null ? void 0 : i.IconButton, s = (c = a.hostUI) == null ? void 0 : c.Tooltip;
  let d;
  if (typeof l == "function") {
    const m = a.destructive ? "destructive-quiet" : a.active ? "tint" : "bare";
    d = e(l, {
      "aria-label": n,
      "aria-pressed": a.active !== void 0 ? a.active ? "true" : "false" : void 0,
      icon: r,
      variant: m,
      size: "xs",
      shape: "control",
      disabled: !!(a.disabled || a.busy),
      title: o,
      onClick: a.onClick,
      ...a.dataAttrs || {}
    });
  } else
    d = e(
      "button",
      {
        type: "button",
        className: "nm-icon-action",
        "aria-label": n,
        "aria-pressed": a.active !== void 0 ? a.active ? "true" : "false" : void 0,
        "data-active": a.active ? "true" : "false",
        "data-destructive": a.destructive ? "true" : void 0,
        "data-busy": a.busy ? "true" : void 0,
        "data-icon-action": a.kind,
        title: o,
        disabled: !!(a.disabled || a.busy),
        onClick: a.onClick,
        ...a.dataAttrs || {}
      },
      r
    );
  return typeof s == "function" && o ? e(s, { content: o }, d) : d;
}
function Ur(t, a, e) {
  const n = t.createElement;
  return n(
    "div",
    {
      className: "nm-icon-action-group",
      role: "group",
      "aria-label": a
    },
    ...e
  );
}
const Po = {
  live: "ao vivo",
  stale: "desatualizado",
  error: "erro"
};
function Oa(t) {
  if (t == null) return null;
  if (t instanceof Date) {
    const a = t.getTime();
    return Number.isFinite(a) ? a : null;
  }
  if (typeof t == "number")
    return Number.isFinite(t) ? t < 1e12 ? t * 1e3 : t : null;
  if (typeof t == "string" && t.trim()) {
    const a = Date.parse(t);
    return Number.isFinite(a) ? a : null;
  }
  return null;
}
function gn(t, a = Date.now()) {
  const e = Oa(t);
  if (e === null) return "sem leitura";
  const n = Math.max(0, Math.floor((a - e) / 1e3));
  if (n < 5) return "agora";
  if (n < 60) return `há ${n}s`;
  const o = Math.floor(n / 60);
  if (o < 60) return `há ${o}m`;
  const r = Math.floor(o / 60);
  return r < 24 ? `há ${r}h` : `há ${Math.floor(r / 24)}d`;
}
function jr(t, a) {
  var s;
  const e = t.createElement, n = a.state ?? "live", o = Oa(a.updatedAt), r = (s = a.hostUI) == null ? void 0 : s.RelativeTime;
  let l;
  return typeof r == "function" && o !== null ? l = e(r, { timestamp: o }) : l = a.label ?? gn(a.updatedAt, a.nowMs), e(
    "span",
    {
      className: "nm-data-age",
      "data-state": n,
      "data-source": a.source,
      title: `${a.source} · ${Po[n]}`
    },
    e("span", { className: "nm-data-age-dot", "aria-hidden": "true" }),
    e("span", { className: "nm-data-age-state" }, Po[n]),
    e("span", { "aria-hidden": "true" }, "·"),
    e("span", null, a.source),
    e("span", { "aria-hidden": "true" }, "·"),
    e("span", { className: "nm-num" }, l)
  );
}
const Lo = Object.freeze({
  packageVersion: "0.0.0-preview.1-89e2d15",
  contextUiServiceDeclared: !1,
  existsInBuzzAuthorDesignSystem: [
    "AlertDialog",
    "Avatar",
    "AvatarStack",
    "Button",
    "Checkbox",
    "Dialog",
    "EmptyState",
    "Field",
    "Header",
    "IconButton",
    "InlineChip",
    "Input",
    "Menu",
    "ModalWindowDrag",
    "NavigationItem",
    "PanelHeader",
    "PanelHeaderLabel",
    "Popover",
    "PreferenceRow",
    "PreviewCard",
    "RadioGroup",
    "ScrollEdgeMaterial",
    "Select",
    "ShimmerText",
    "TabDragFeedback",
    "Tabs",
    "Textarea",
    "Toast",
    "Tooltip",
    "TypingDots",
    "ThinkingBadge"
  ],
  missingFromBuzzAuthorTypes: [
    "ctx.ui (Cordis Context service)",
    "Accordion",
    "SearchField",
    "Switch",
    "SwitchPreferenceRow",
    "SplitButton",
    "Badge",
    "CountBadge",
    "ValueChip",
    "KeyboardShortcut",
    "SettingsGroup",
    "SettingsGroupExpand",
    "LoadingRegion",
    "MessageListRow",
    "IdentityRow",
    "RelativeTime (React component; only relativeTimestamp helper exists)"
  ]
});
function mo(t) {
  var a;
  if (!t || typeof t != "object") return null;
  try {
    const e = typeof ((a = t.reflect) == null ? void 0 : a.get) == "function" ? t.reflect.get("ui") : null;
    if (e && typeof e == "object")
      return e;
  } catch {
  }
  return t.ui && typeof t.ui == "object" ? t.ui : null;
}
function Ei(t) {
  return t ? Object.keys(t).filter((a) => typeof t[a] == "function") : [];
}
const Gr = "nexusmind_routing_control_plane_cache_v1", Kr = "nexusmind_routing_usage_cache_v1", Dt = 80, zi = [
  { id: "geral", label: "Geral" },
  { id: "tier1_fast", label: "Tier 1 rápido" },
  { id: "tier2_balanced", label: "Tier 2 código" },
  { id: "tier3_frontier", label: "Tier 3 frontier" },
  { id: "reasoning", label: "Raciocínio" },
  { id: "decision", label: "Decisão" }
], Pi = [
  { id: "balanced", label: "Balanceado" },
  { id: "speed", label: "Velocidade" },
  { id: "quality", label: "Máxima qualidade" },
  { id: "cost", label: "Menor custo" }
], Li = [25, 50];
function We(t) {
  const a = String(t || "").trim();
  if (!a) return "";
  const e = a.split("/").filter((o) => o.length > 0);
  if (e.length <= 1) return a;
  const n = [];
  for (const o of e) {
    const r = n[n.length - 1];
    r && r.toLowerCase() === o.toLowerCase() || n.push(o);
  }
  return n.join("/");
}
function Ka(t) {
  const a = String(t || "").trim().replace(/^nexusmind_/i, "");
  if (!a) return "Provedor";
  const e = Fa({ platform: a, groupId: t });
  return e !== "unknown" && Ft[e] ? Ft[e] : a.charAt(0).toUpperCase() + a.slice(1);
}
function Ii() {
  var t, a;
  try {
    const e = (a = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.getItem) == null ? void 0 : a.call(t, Gr);
    if (!e) return null;
    const n = JSON.parse(e);
    if (n && n.data && Array.isArray(n.data.models))
      return {
        data: n.data,
        cachedAt: typeof n.cachedAt == "string" ? n.cachedAt : (/* @__PURE__ */ new Date()).toISOString()
      };
  } catch {
  }
  return null;
}
function Fi(t, a) {
  var e, n;
  if (!(!t || !Array.isArray(t.models)))
    try {
      (n = (e = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : e.setItem) == null || n.call(
        e,
        Gr,
        JSON.stringify({
          data: t,
          cachedAt: a || t.updatedAt || (/* @__PURE__ */ new Date()).toISOString()
        })
      );
    } catch {
    }
}
function Oi() {
  var t, a;
  try {
    const e = (a = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.getItem) == null ? void 0 : a.call(t, Kr);
    if (!e) return null;
    const n = JSON.parse(e);
    if (n && typeof n.byModel == "object")
      return {
        sampleSize: Number(n.sampleSize || 0),
        byModel: n.byModel,
        cachedAt: typeof n.cachedAt == "string" ? n.cachedAt : (/* @__PURE__ */ new Date()).toISOString()
      };
  } catch {
  }
  return null;
}
function $i(t, a, e) {
  var n, o;
  try {
    (o = (n = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : n.setItem) == null || o.call(
      n,
      Kr,
      JSON.stringify({
        sampleSize: t,
        byModel: a,
        cachedAt: e || (/* @__PURE__ */ new Date()).toISOString()
      })
    );
  } catch {
  }
}
function ht(t) {
  return typeof t == "number" && Number.isFinite(t) ? Math.max(0, Math.round(t)) : null;
}
function Bi(t) {
  if (!t || typeof t != "object") return "0 auto, 0 VIP, 0 bloq.";
  const a = ht(t.autoEligibleCount), e = ht(t.vipCount), n = ht(t.blockedCount), o = [];
  return a !== null && o.push(`${a} auto`), e !== null && o.push(`${e} VIP`), n !== null && o.push(`${n} bloq.`), o.length === 0 ? "Sem classificação ainda" : o.join(", ");
}
function ra(t) {
  return t == null || !Number.isFinite(t) ? "—" : t >= 1e3 ? `${(t / 1e3).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s` : `${Math.round(t)} ms`;
}
function Sa(t) {
  return t == null || !Number.isFinite(t) || t < 0 ? "—" : t.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
function Mn(t, a) {
  return `US$ ${t.toLocaleString("pt-BR", {
    minimumFractionDigits: a,
    maximumFractionDigits: a
  })}`;
}
function Io(t, a) {
  return a != null && a.isFree ? "Grátis" : Number.isFinite(t) && t > 0 ? t < 1e-3 ? `${Mn(t * 1e3, 2)}/1k` : Mn(t, 4) : typeof (a == null ? void 0 : a.estimatedProbeUsd) == "number" && a.estimatedProbeUsd > 0 ? `~${Mn(a.estimatedProbeUsd, 4)}` : "—";
}
function za(t) {
  return t.avgFirstTokenMs ?? t.avgDurationMs ?? t.pingLatencyMs ?? null;
}
function Ri(t, a, e) {
  const n = e === "asc" ? 1 : -1;
  return [...t].sort((o, r) => {
    let l = 0;
    switch (a) {
      case "model":
        l = We(o.model).localeCompare(We(r.model), "pt-BR");
        break;
      case "score":
        l = (o.score ?? -1) - (r.score ?? -1);
        break;
      case "latency": {
        const s = za(o), d = za(r);
        if (s === null && d === null) l = 0;
        else {
          if (s === null) return 1;
          if (d === null) return -1;
          l = s - d;
        }
        break;
      }
      case "calls":
        l = (o.calls ?? 0) - (r.calls ?? 0);
        break;
      case "cost": {
        const s = o.isFree ? 0 : o.avgCostUsd ?? Number.POSITIVE_INFINITY, d = r.isFree ? 0 : r.avgCostUsd ?? Number.POSITIVE_INFINITY;
        l = s - d;
        break;
      }
      case "rank":
      default:
        l = (o.rank ?? 0) - (r.rank ?? 0);
        break;
    }
    return l !== 0 ? l * n : (o.rank ?? 0) - (r.rank ?? 0);
  });
}
function Di(t, a, e) {
  const n = t.length, o = e === 50 ? 50 : 25, r = Math.max(1, Math.ceil(n / o)), l = Math.max(1, Math.min(r, Math.trunc(a) || 1)), s = (l - 1) * o, d = t.slice(s, s + o);
  return {
    items: d,
    page: l,
    totalPages: r,
    startIdx: n === 0 ? 0 : s + 1,
    endIdx: s + d.length,
    total: n
  };
}
const qi = `
${uo}

[data-routing-ranking="true"] {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  max-width: 100%;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.4;
  color: var(--nm-fg);
}

[data-routing-ranking="true"] .nm-btn,
[data-routing-ranking="true"] .nm-select,
[data-routing-ranking="true"] .nm-input {
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  height: 30px;
}

[data-routing-ranking="true"] .nm-seg-btn {
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  height: 28px;
}

[data-routing-ranking="true"] * {
  box-sizing: border-box;
}

/* ── Faixa de KPIs unificada (espelha OverviewTab .ov-today) ─────────────── */
.rt-kpi-wrap {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  overflow: hidden;
  min-width: 0;
}

.rt-kpi-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 11px 16px 9px;
  border-bottom: 1px solid var(--nm-border);
}

.rt-section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--nm-fg);
  letter-spacing: -0.01em;
}

.rt-section-sub {
  font-size: 11.5px;
  color: var(--nm-muted);
}

.rt-meta-age {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.rt-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex-shrink: 0;
  display: inline-block;
  background: var(--nm-muted);
}
.rt-dot[data-tone="ok"] { background: var(--nm-ok); }
.rt-dot[data-tone="warn"] { background: var(--nm-warn); }
.rt-dot[data-tone="danger"] { background: var(--nm-danger); }

.rt-kpi-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.rt-kpi-cell {
  padding: 13px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  border-right: 1px solid var(--nm-border);
}

.rt-kpi-cell:last-child {
  border-right: none;
}

.rt-kpi-label {
  font-size: 12px;
  color: var(--nm-muted);
  font-weight: 500;
}

.rt-kpi-val {
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.2;
  color: var(--nm-fg);
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rt-kpi-val[data-tone="ok"] { color: var(--nm-ok); }
.rt-kpi-val[data-tone="warn"] { color: var(--nm-warn); }

.rt-kpi-sub {
  font-size: 11.5px;
  color: var(--nm-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

/* ── Gráficos modernos (espelha OverviewTab .ov-grid2 e .ov-card) ────────── */
.rt-charts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  min-width: 0;
}

.rt-chart-card {
  position: relative;
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.rt-chart-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.rt-chart-tooltip {
  position: absolute;
  top: 12px;
  right: 14px;
  background: var(--nm-inset);
  border: 1px solid var(--nm-border-strong);
  border-radius: 10px;
  padding: 7px 10px;
  font-size: 11.5px;
  color: var(--nm-fg);
  pointer-events: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 3;
  max-width: 240px;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 4px 14px color-mix(in srgb, currentColor 12%, transparent);
}

.rt-chart-tooltip-title {
  font-weight: 600;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rt-chart-tooltip-sub {
  font-size: 11px;
  color: var(--nm-fg-secondary);
}

/* Gráfico 1: Melhores modelos */
.rt-bar-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 0;
}

.rt-model-bar-row {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(80px, 1.45fr) 44px 56px;
  align-items: center;
  gap: 8px;
  padding: 4px 6px;
  margin: 0 -6px;
  border-radius: 8px;
  cursor: default;
  transition: background 0.12s ease;
  min-width: 0;
}

.rt-model-bar-row:hover,
.rt-model-bar-row[data-hovered="true"] {
  background: var(--nm-surface);
}

.rt-model-bar-id {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.rt-model-bar-name {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.rt-track-wrap {
  position: relative;
  height: 9px;
  border-radius: 999px;
  background: var(--nm-inset);
  overflow: hidden;
  min-width: 0;
}

.rt-track-approved-zone {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 80%;
  right: 0;
  background: color-mix(in srgb, var(--nm-ok) 12%, transparent);
  pointer-events: none;
}

.rt-track-threshold {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 80%;
  width: 1.5px;
  background: var(--nm-fg-secondary);
  opacity: 0.65;
  pointer-events: none;
  z-index: 2;
}

.rt-track-fill {
  position: relative;
  height: 100%;
  border-radius: 999px;
  background: var(--nm-ok);
  transition: width 0.2s ease;
  z-index: 1;
}

.rt-track-fill[data-tone="accent"] { background: var(--nm-primary); }
.rt-track-fill[data-tone="warn"] { background: var(--nm-warn); }
.rt-track-fill[data-tone="danger"] { background: var(--nm-danger); }

.rt-bar-score {
  font-size: 12px;
  font-weight: 600;
  text-align: right;
  color: var(--nm-fg);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.rt-bar-lat {
  font-size: 11.5px;
  text-align: right;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.rt-threshold-legend {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 8px;
  border-top: 1px solid var(--nm-border);
  font-size: 11px;
  color: var(--nm-muted);
}

/* Gráfico 2: Saúde por provedor */
.rt-prov-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 5px 6px;
  margin: 0 -6px;
  border-radius: 8px;
  transition: background 0.12s ease;
  min-width: 0;
}

.rt-prov-row:hover,
.rt-prov-row[data-hovered="true"] {
  background: var(--nm-surface);
}

.rt-prov-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}

.rt-prov-left {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.rt-prov-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rt-prov-metrics {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
  white-space: nowrap;
}

.rt-prov-approved {
  color: var(--nm-fg);
  font-weight: 600;
}

/* ── FilterBar local (contrato T171) ─────────────────────────────────────── */
.rt-filter-bar {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.rt-filter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.rt-provider-chips {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  min-width: 0;
}

.rt-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--nm-border);
  background: var(--nm-inset);
  color: var(--nm-fg-secondary);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}

.rt-chip:hover {
  border-color: var(--nm-border-strong);
  color: var(--nm-fg);
}

.rt-chip[data-active="true"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
  font-weight: 600;
}

.rt-chip-count {
  font-size: 11px;
  opacity: 0.78;
  font-variant-numeric: tabular-nums;
}

.rt-filter-controls {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--nm-border);
  align-items: center;
  min-width: 0;
}

.rt-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.rt-field-label {
  font-size: 12px;
  color: var(--nm-muted);
  font-weight: 500;
}

.rt-field select,
.rt-field input {
  width: 100%;
  min-width: 0;
}

.rt-toggles {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.rt-toggle-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  padding: 0 10px;
  border-radius: 8px;
  cursor: pointer;
  border: 1px solid var(--nm-border);
  background: var(--nm-inset);
  color: var(--nm-fg-secondary);
  white-space: nowrap;
}

.rt-toggle-pill[data-active="true"] {
  border-color: var(--nm-primary-border);
  background: var(--nm-primary-soft);
  color: var(--nm-primary-text);
  font-weight: 600;
}

/* ── Faixa do Modelo #1 eleito ───────────────────────────────────────────── */
.rt-winner-bar {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  padding: 11px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  min-width: 0;
}

.rt-winner-bar[data-has-winner="true"] {
  border-color: var(--nm-primary-border);
}

.rt-winner-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
  flex: 1 1 240px;
}

.rt-winner-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.rt-winner-apply {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.rt-winner-agent-wrap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.rt-winner-agent-brand {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 1px solid var(--nm-border);
  background: var(--nm-inset);
  flex-shrink: 0;
}

.rt-winner-apply select {
  max-width: 200px;
  min-width: 0;
}

/* ── Tabela sem rolagem horizontal (table-layout: fixed + cards < 720px) ─── */
.rt-table-card {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  overflow: hidden;
  min-width: 0;
}

.rt-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
}

.rt-table col.rt-col-rank { width: 30px; }
.rt-table col.rt-col-model { width: auto; }
.rt-table col.rt-col-score { width: 52px; }
.rt-table col.rt-col-lat { width: 96px; }
.rt-table col.rt-col-calls { width: 72px; }
.rt-table col.rt-col-cost { width: 76px; }
.rt-table col.rt-col-mode { width: 100px; }
.rt-table col.rt-col-actions { width: 96px; }

.rt-table thead tr {
  border-bottom: 1px solid var(--nm-border);
}

.rt-table th {
  padding: 9px 6px;
  text-align: left;
  font-size: 11.5px;
  font-weight: 500;
  color: var(--nm-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rt-table th:first-child { padding-left: 12px; }
.rt-table th:last-child { padding-right: 12px; text-align: right; }
.rt-table th[data-align="right"] { text-align: right; }

.rt-sort-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: none;
  background: transparent;
  padding: 0;
  color: inherit;
  font-size: inherit;
  font-weight: inherit;
  cursor: pointer;
  max-width: 100%;
}

.rt-sort-btn:hover,
.rt-sort-btn[data-active="true"] {
  color: var(--nm-fg);
  font-weight: 600;
}

.rt-table td {
  padding: 9px 6px;
  border-bottom: 1px solid var(--nm-border);
  vertical-align: middle;
  min-width: 0;
}

.rt-table td:first-child { padding-left: 12px; }
.rt-table td:last-child { padding-right: 12px; }

.rt-table tbody tr:last-child td {
  border-bottom: none;
}

.rt-table tbody tr:hover {
  background: var(--nm-surface);
}

.rt-table tbody tr[data-blocked="true"] {
  opacity: 0.65;
}

.rt-cell-num {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rt-cell-score {
  font-weight: 600;
  color: var(--nm-fg);
}

.rt-cell-muted {
  color: var(--nm-fg-secondary);
}

.rt-model-cell {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.rt-model-icon {
  margin-top: 2px;
  flex-shrink: 0;
}

.rt-model-layers {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1;
}

.rt-model-top {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.rt-model-name {
  font-weight: 600;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.rt-model-sub {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 11px;
  color: var(--nm-muted);
  min-width: 0;
}

.rt-status-inline {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.rt-status-inline[data-tone="ok"] { color: var(--nm-ok); }
.rt-status-inline[data-tone="danger"] { color: var(--nm-danger); }
.rt-status-inline[data-tone="warn"] { color: var(--nm-warn); }

.rt-tc-badge {
  display: inline-flex;
  align-items: center;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
  border: 1px solid var(--nm-ok-border);
  background: var(--nm-ok-soft);
  color: var(--nm-ok);
  white-space: nowrap;
}

.rt-tc-badge[data-ok="false"] {
  border-color: var(--nm-danger-border);
  background: var(--nm-danger-soft);
  color: var(--nm-danger);
}

.rt-mini-tag {
  display: inline-flex;
  align-items: center;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 500;
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg-secondary);
  white-space: nowrap;
}

.rt-mini-tag[data-tone="accent"] {
  border-color: var(--nm-primary-border);
  background: var(--nm-primary-soft);
  color: var(--nm-primary-text);
}

.rt-cell-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
  flex-wrap: nowrap;
}

/* ── Paginação 25/50 ─────────────────────────────────────────────────────── */
.rt-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 14px;
  border-top: 1px solid var(--nm-border);
  font-size: 12px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

.rt-page-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

/* ── Responsivo <= 760px: gráficos e KPIs em coluna única / 2x2 ─────────── */
@media (max-width: 760px) {
  .rt-charts-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .rt-kpi-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .rt-kpi-cell {
    border-right: none;
    border-bottom: 1px solid var(--nm-border);
  }
  .rt-kpi-cell:nth-child(odd) {
    border-right: 1px solid var(--nm-border);
  }
  .rt-kpi-cell:nth-last-child(-n+2) {
    border-bottom: none;
  }
}

/* ── Abaixo de 720px: tabela vira lista de cartões sem rolagem horizontal ── */
@media (max-width: 719px) {
  .rt-table,
  .rt-table thead,
  .rt-table tbody,
  .rt-table tr,
  .rt-table td {
    display: block;
    width: 100%;
  }

  .rt-table colgroup,
  .rt-table thead {
    display: none;
  }

  .rt-table tbody {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
    padding: 10px;
  }

  .rt-table tbody tr {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    padding: 12px;
    border-radius: 12px;
    border: 1px solid var(--nm-border);
    background: var(--nm-inset);
  }

  .rt-table tbody tr.rt-empty-row {
    display: block;
    border: none;
    background: transparent;
  }

  .rt-table td {
    padding: 0;
    border-bottom: none;
  }

  .rt-table td:first-child {
    padding-left: 0;
    display: none;
  }

  .rt-table td:last-child {
    padding-right: 0;
  }

  .rt-table td[data-col="model"] {
    grid-column: 1 / -1;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--nm-border);
  }

  .rt-table td[data-col="score"],
  .rt-table td[data-col="latency"],
  .rt-table td[data-col="calls"],
  .rt-table td[data-col="cost"] {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    text-align: left;
    gap: 2px;
  }

  .rt-table td[data-col="score"]::before,
  .rt-table td[data-col="latency"]::before,
  .rt-table td[data-col="calls"]::before,
  .rt-table td[data-col="cost"]::before {
    content: attr(data-label);
    font-size: 10.5px;
    font-weight: 500;
    color: var(--nm-muted);
  }

  .rt-table td[data-col="mode"],
  .rt-table td[data-col="actions"] {
    padding-top: 6px;
    border-top: 1px solid var(--nm-border);
    display: flex;
    align-items: center;
  }

  .rt-table td[data-col="actions"] {
    justify-content: flex-end;
  }

  .rt-model-bar-row {
    grid-template-columns: minmax(0, 1fr) 42px 52px;
  }

  .rt-model-bar-row .rt-track-wrap {
    grid-column: 1 / -1;
    order: 4;
  }
}
`;
function Fo(t, a, e, n) {
  const o = t.createElement, r = Oa(e), l = a == null ? void 0 : a.RelativeTime;
  return typeof l == "function" && r !== null ? o(l, { timestamp: r }) : gn(e, n);
}
function Ui(t, a) {
  const e = t.react, n = e.createElement, o = mo(t);
  return function({
    models: l,
    disabledModels: s,
    modelTests: d,
    onTestSingleModel: i,
    onNotify: c,
    vipPolicy: m,
    onSetModelAccessMode: u,
    onQuickProtectVips: p,
    qualityBench: g,
    onUpdateQualityBench: f,
    quarantines: b,
    initialControlPlane: v,
    hostUI: w,
    nowMs: C
  }) {
    var ta, wn;
    const h = w !== void 0 ? w : o, M = e.useMemo(() => co(t), []), N = C ?? Date.now(), k = e.useMemo(() => {
      if (v)
        return {
          data: v,
          status: "live",
          fetchedAt: typeof v.updatedAt == "string" ? v.updatedAt : new Date(N).toISOString()
        };
      const _ = Ii();
      return _ ? {
        data: _.data,
        status: "stale",
        fetchedAt: _.cachedAt
      } : {
        data: null,
        status: "loading",
        fetchedAt: null
      };
    }, [v]), x = e.useMemo(() => Oi(), []), [y, A] = e.useState("geral"), [S, E] = e.useState("all"), [L, U] = e.useState(() => Kt()), [R, z] = e.useState(
      () => (x == null ? void 0 : x.byModel) || {}
    ), [O, P] = e.useState(
      () => (x == null ? void 0 : x.sampleSize) || 0
    ), [te, j] = e.useState(!1), [K, V] = e.useState(!1), [D, Se] = e.useState(null), [pe, ye] = e.useState(""), [Te, se] = e.useState(null), [F, H] = e.useState(!1), [Y, G] = e.useState(""), [ce, Q] = e.useState("rank"), [de, I] = e.useState("asc"), [X, be] = e.useState(25), [Pe, Ne] = e.useState(1), [J, q] = e.useState(null), [ge, Me] = e.useState(null), [$, Le] = e.useState(() => k.data), [$e, Be] = e.useState(
      () => k.status
    ), [T, oe] = e.useState(() => k.fetchedAt), ue = e.useCallback(async () => {
      const _ = t == null ? void 0 : t.host;
      if (typeof (_ == null ? void 0 : _.readFile) == "function")
        for (const ae of [
          "~/.buzz/.scratch/model-control-plane.json",
          "/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"
        ])
          try {
            const ie = await _.readFile(ae);
            if (!ie) continue;
            const ve = typeof ie == "string" ? ie : new TextDecoder("utf-8").decode(ie instanceof Uint8Array ? ie : new Uint8Array(ie)), _e = JSON.parse(ve);
            if (_e && Array.isArray(_e.models)) {
              const we = typeof _e.updatedAt == "string" ? _e.updatedAt : (/* @__PURE__ */ new Date()).toISOString();
              Le(_e), Be("live"), oe(we), Fi(_e, we);
              return;
            }
          } catch {
          }
    }, []);
    e.useEffect(() => {
      v || ue();
    }, [ue, v]);
    const re = (_) => {
      U((ae) => {
        const ie = _(ae);
        return mi(ie), ie;
      });
    }, he = e.useMemo(() => {
      var _, ae;
      try {
        const ie = ((ae = (_ = t == null ? void 0 : t.agents) == null ? void 0 : _.snapshot) == null ? void 0 : ae.call(_)) || {}, ve = [], _e = /* @__PURE__ */ new Set();
        for (const we of [ie.running, ie.agents])
          if (Array.isArray(we))
            for (const Ge of we)
              !(Ge != null && Ge.key) || _e.has(Ge.key) || (_e.add(Ge.key), ve.push(Ge));
        return ve.sort((we, Ge) => String(we.name || we.key).localeCompare(String(Ge.name || Ge.key)));
      } catch {
        return [];
      }
    }, [l.length, Te]);
    e.useEffect(() => {
      !pe && he.length > 0 && ye(he[0].key);
    }, [he, pe]);
    const xe = e.useCallback(async () => {
      const _ = await Ut(t);
      (_.sampleSize > 0 || Object.keys(_.byModel).length > 0) && (z(_.byModel), P(_.sampleSize), $i(_.sampleSize, _.byModel));
    }, []);
    e.useEffect(() => {
      xe();
    }, [xe]);
    const Z = e.useMemo(() => Wt({
      catalogModels: l,
      groups: a,
      usageByModel: R,
      usageSampleSize: O,
      liveProbes: d,
      disabledModels: s,
      tier: y,
      policy: L,
      vipPolicy: m,
      qualityBench: g,
      quarantines: b,
      controlPlaneModels: Array.isArray($ == null ? void 0 : $.models) ? $.models : void 0,
      controlPlaneTierLadders: $ != null && $.tierFallbackGroups && typeof $.tierFallbackGroups == "object" ? $.tierFallbackGroups : void 0
    }), [
      l,
      R,
      O,
      d,
      s,
      y,
      L,
      m,
      g,
      b,
      $
    ]);
    e.useEffect(() => {
      Z.models.length !== 0 && Or(t, Z);
    }, [Z]);
    const Ie = e.useMemo(() => {
      const _ = /* @__PURE__ */ new Map();
      let ae = 0;
      for (const ie of Z.models) {
        if (ie.isDisabled) continue;
        ae += 1;
        const ve = ie.group || "nexusmind_openai", _e = _.get(ve);
        if (_e)
          _e.count += 1;
        else {
          const we = a[ve], Ge = Ka((we == null ? void 0 : we.groupName) || ve), aa = Fa({
            platform: ie.platform || (we == null ? void 0 : we.platformKey),
            groupId: ve,
            groupLabel: Ge
          });
          _.set(ve, { id: ve, label: Ge, brand: aa, count: 1 });
        }
      }
      return {
        totalActive: ae,
        providers: Array.from(_.values()).sort((ie, ve) => ve.count - ie.count || ie.label.localeCompare(ve.label))
      };
    }, [Z.models, a]), je = e.useMemo(() => {
      const _ = Y.trim().toLowerCase();
      return Z.models.filter((ae) => {
        if (ae.isDisabled || S !== "all" && ae.group !== S || L.forceFree && !ae.isFree || F && !ae.eligibleForAuto) return !1;
        if (_) {
          const ie = We(ae.model).toLowerCase();
          if (!ae.model.toLowerCase().includes(_) && !ie.includes(_)) return !1;
        }
        return !0;
      });
    }, [Z.models, S, L.forceFree, F, Y]), He = e.useMemo(
      () => Ri(je, ce, de),
      [je, ce, de]
    ), Re = e.useMemo(
      () => Di(He, Pe, X),
      [He, Pe, X]
    );
    e.useEffect(() => {
      Pe > Re.totalPages && Ne(Re.totalPages);
    }, [Pe, Re.totalPages]);
    const Bt = (_) => {
      ce === _ ? I((ae) => ae === "asc" ? "desc" : "asc") : (Q(_), I(_ === "model" || _ === "latency" || _ === "cost" || _ === "rank" ? "asc" : "desc")), Ne(1);
    }, Ve = Z.bestByTier[y] || null, yn = L.tierPins[y] || null, vn = (_) => {
      re((ae) => {
        const ie = _.toLowerCase(), _e = ae.autoAssignBlocked.some((we) => we.toLowerCase() === ie) ? ae.autoAssignBlocked.filter((we) => we.toLowerCase() !== ie) : [...ae.autoAssignBlocked, _];
        return { ...ae, autoAssignBlocked: _e };
      });
    }, bn = (_) => {
      re((ae) => {
        const ie = { ...ae.tierPins };
        return ie[y] === _ ? delete ie[y] : ie[y] = _, { ...ae, tierPins: ie };
      });
    }, Rt = async () => {
      const _ = Re.items.slice(0, 6);
      if (_.length !== 0) {
        j(!0), c({ type: "info", text: `Testando saúde HTTP 200 dos top ${_.length} modelos...` });
        try {
          await Promise.all(_.map((ae) => i(ae.model))), await xe(), c({ type: "success", text: "Ranking e políticas sincronizados com o OrgFy e agentes." });
        } finally {
          j(!1);
        }
      }
    }, Zt = async () => {
      const _ = Re.items.slice(0, 8);
      if (_.length !== 0) {
        V(!0), Se(`Eval 0/${_.length}`), c({
          type: "info",
          text: `Rodando Eval de qualidade e tool-calling nos top ${_.length} modelos...`
        });
        try {
          const ae = _.map((we) => ({
            model: we.model,
            group: a[we.group] || dt(we.model, a)
          })), ie = await ln(t, ae, (we, Ge) => {
            Se(`Eval ${we}/${Ge}`);
          });
          f == null || f(ie), await Vn(t, ie), await xe();
          const ve = _.map((we) => ie[we.model]).filter(Boolean), _e = ve.filter((we) => we.online && we.toolCallOk).length;
          c({
            type: "success",
            text: `Eval concluído: ${_e}/${ve.length} aprovados em tool-calling. Ranking e OrgFy atualizados.`
          });
        } catch (ae) {
          c({ type: "error", text: `Erro no eval manual: ${(ae == null ? void 0 : ae.message) || ae}` });
        } finally {
          V(!1), Se(null);
        }
      }
    }, ya = async (_, ae) => {
      const ie = t == null ? void 0 : t.agents, ve = he.find((_e) => _e.key === pe);
      if (!ve || typeof (ie == null ? void 0 : ie.save) != "function") {
        c({ type: "error", text: "Selecione um agente para aplicar o modelo." });
        return;
      }
      se(_);
      try {
        const _e = {
          ...ve.config && typeof ve.config == "object" ? ve.config : {},
          model: _,
          provider: ae
        };
        await ie.save(ve.key, { config: _e }), c({ type: "success", text: `${ve.name || ve.key} atualizado para ${We(_)}.` });
      } catch (_e) {
        c({ type: "error", text: `Falha ao aplicar: ${(_e == null ? void 0 : _e.message) || _e}` });
      } finally {
        se(null);
      }
    }, nt = ($ == null ? void 0 : $.summary) || null, ea = Array.isArray($ == null ? void 0 : $.models) ? $.models : [], va = Array.isArray($ == null ? void 0 : $.providerHealth) ? $.providerHealth : [], xn = typeof ((ta = t == null ? void 0 : t.decisions) == null ? void 0 : ta.decide) == "function", ot = ea.filter((_) => _.evalApproved), yo = ot.length > 0 ? Math.round(ot.reduce((_, ae) => _ + Number(ae.latencyMs || 0), 0) / ot.length) : null, At = e.useMemo(() => ea.length > 0 ? ea.slice(0, 8).map((_) => {
      var ae;
      return {
        model: String(_.model || ""),
        displayName: We(String(_.model || "")),
        provider: String(_.provider || ""),
        score: Math.max(0, Math.min(100, Number(_.evalScore ?? 0))),
        latencyMs: typeof _.latencyMs == "number" ? _.latencyMs : null,
        online: _.online !== !1,
        evalApproved: !!_.evalApproved,
        policyState: String(_.policyState || "auto"),
        prodSuccessPct: typeof ((ae = _.prod24h) == null ? void 0 : ae.successRate24hPct) == "number" ? _.prod24h.successRate24hPct : null
      };
    }) : Z.models.filter((_) => !_.isDisabled).slice(0, 8).map((_) => ({
      model: _.model,
      displayName: We(_.model),
      provider: _.group,
      score: Math.max(0, Math.min(100, Number(_.score ?? 0))),
      latencyMs: za(_),
      online: _.online !== !1,
      evalApproved: _.score >= Dt && _.toolCallOk !== !1,
      policyState: _.accessMode,
      prodSuccessPct: null
    })), [ea, Z.models]), Ra = e.useMemo(() => {
      if (va.length > 0)
        return va.map((ae) => {
          const ie = ht(ae.total) ?? 0, ve = ht(ae.approved) ?? 0, _e = ht(ae.online) ?? 0, we = ie > 0 ? Math.round(ve / ie * 100) : Math.max(0, Math.min(100, Number(ae.healthPct ?? 0)));
          return {
            provider: String(ae.provider || ""),
            displayName: Ka(String(ae.provider || "")),
            approved: ve,
            total: ie,
            online: _e,
            healthPct: we,
            avgLatencyMs: typeof ae.avgLatencyMs == "number" ? ae.avgLatencyMs : null
          };
        });
      const _ = /* @__PURE__ */ new Map();
      for (const ae of Z.models) {
        if (ae.isDisabled) continue;
        const ie = ae.group || "nexusmind_openai", ve = _.get(ie) || { total: 0, approved: 0, online: 0, latSum: 0, latN: 0 };
        ve.total += 1, ae.score >= Dt && ae.toolCallOk !== !1 && (ve.approved += 1), ae.online === !0 && (ve.online += 1);
        const _e = za(ae);
        typeof _e == "number" && _e > 0 && (ve.latSum += _e, ve.latN += 1), _.set(ie, ve);
      }
      return Array.from(_.entries()).map(([ae, ie]) => ({
        provider: ae,
        displayName: Ka(ae),
        approved: ie.approved,
        total: ie.total,
        online: ie.online,
        healthPct: ie.total > 0 ? Math.round(ie.approved / ie.total * 100) : 0,
        avgLatencyMs: ie.latN > 0 ? Math.round(ie.latSum / ie.latN) : null
      }));
    }, [va, Z.models]), ba = $e === "live" ? "Ao vivo" : $e === "stale" ? "Em cache" : "Atualizando", kn = $e === "live" ? "ok" : $e === "stale" ? "warn" : "neutral", Tt = (_, ae, ie) => {
      const ve = ce === ae, _e = ve ? de === "asc" ? "ascending" : "descending" : "none", we = ve ? de === "asc" ? "↑" : "↓" : "";
      return n(
        "th",
        {
          key: ae,
          "aria-sort": _e,
          "data-align": ie,
          "data-sort-col": ae
        },
        n(
          "button",
          {
            type: "button",
            className: "rt-sort-btn",
            "data-active": ve ? "true" : "false",
            onClick: () => Bt(ae),
            title: `Ordenar por ${_}`
          },
          n("span", null, _),
          we ? n("span", { "aria-hidden": "true" }, we) : null
        )
      );
    }, vo = At.length > 0 || Ra.length > 0;
    return n(
      "div",
      { "data-routing-ranking": "true" },
      n("style", { "data-routing-ranking-css": "true" }, qi),
      // 0. Card do topo (KPIs + idade do snapshot em cache/ao vivo — renderiza imediatamente)
      nt && n(
        "section",
        { className: "rt-kpi-wrap", "data-nm-sota-dashboard": "true" },
        n(
          "div",
          { className: "rt-kpi-head" },
          n(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
            n("h4", { className: "rt-section-title" }, "Resumo do roteamento"),
            n("span", { className: "rt-section-sub" }, $ != null && $.evalVersion ? `Eval ${$.evalVersion}` : "Eval ativo")
          ),
          n(
            "span",
            { className: "rt-meta-age", "data-snapshot-status": $e },
            n("span", { className: "rt-dot", "data-tone": kn, "aria-hidden": "true" }),
            n("span", null, ba),
            T ? n("span", { "data-snapshot-age": "true" }, Fo(e, h, T, N)) : null
          )
        ),
        n(
          "div",
          { className: "rt-kpi-strip" },
          [
            {
              label: "Aprovados no eval",
              val: `${ht(nt.approvedCount) ?? 0}/${ht(nt.totalEvaluated) ?? 0}`,
              sub: Bi(nt),
              tone: "ok"
            },
            {
              label: "Sucesso real em 24h",
              val: typeof nt.prodSuccessRate24hPct == "number" && Number.isFinite(nt.prodSuccessRate24hPct) ? `${nt.prodSuccessRate24hPct.toLocaleString("pt-BR", {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1
              })}%` : "—",
              sub: `${(ht(nt.prodTurns24h) ?? 0).toLocaleString("pt-BR")} turnos, ${ht(nt.prodErrors24h) ?? 0} erros`,
              tone: (nt.prodSuccessRate24hPct ?? 100) >= 95 ? "ok" : "warn"
            },
            {
              label: "Latência média (aprovados)",
              val: ra(yo),
              sub: "12 ferramentas, schema ≥ 80%",
              tone: "neutral"
            },
            {
              label: "Roteamento e decisão",
              val: xn ? "Decision API" : "Eval-First",
              sub: L.forceFree ? "Modo :free ativo" : `Auto #1: ${(wn = $ == null ? void 0 : $.bestByTier) != null && wn.geral ? We(String($.bestByTier.geral)) : "—"}`,
              tone: "neutral"
            }
          ].map(
            (_) => n(
              "div",
              { key: _.label, className: "rt-kpi-cell" },
              n("span", { className: "rt-kpi-label" }, _.label),
              n("span", { className: "rt-kpi-val", "data-tone": _.tone }, _.val),
              n("span", { className: "rt-kpi-sub", title: _.sub }, _.sub)
            )
          )
        )
      ),
      // 1. Gráficos modernos (espelhando OverviewTab: logos, barras limpas, limiar 80, LED e tooltip no hover)
      vo && n(
        "div",
        { className: "rt-charts-grid", "data-routing-charts": "true" },
        // Gráfico 1: Melhores modelos
        n(
          "section",
          {
            className: "rt-chart-card",
            "data-routing-chart": "top-models",
            onMouseLeave: () => q(null)
          },
          n(
            "div",
            { className: "rt-chart-head" },
            n(
              "div",
              { style: { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 } },
              n("h4", { className: "rt-section-title" }, "Melhores modelos"),
              n("span", { className: "rt-section-sub" }, "Nota de avaliação e latência (limiar de aprovação em 80)")
            ),
            !nt && n(
              "span",
              { className: "rt-meta-age", "data-snapshot-status": $e },
              n("span", { className: "rt-dot", "data-tone": kn, "aria-hidden": "true" }),
              n("span", null, ba),
              T ? n("span", { "data-snapshot-age": "true" }, Fo(e, h, T, N)) : null
            )
          ),
          J && n(
            "div",
            { className: "rt-chart-tooltip", role: "status", "data-chart-tooltip": "top-models" },
            n("span", { className: "rt-chart-tooltip-title" }, J.displayName),
            n(
              "span",
              { className: "rt-chart-tooltip-sub" },
              `Nota ${Sa(J.score)} / 100 (${J.score >= Dt ? "acima do limiar 80" : "abaixo do limiar 80"})`
            ),
            n(
              "span",
              { className: "rt-chart-tooltip-sub" },
              `Latência ${ra(J.latencyMs)}${typeof J.prodSuccessPct == "number" ? `, sucesso 24h ${Math.round(J.prodSuccessPct)}%` : ""}`
            )
          ),
          n(
            "div",
            { className: "rt-bar-list", role: "list", "aria-label": "Melhores modelos por nota" },
            At.map((_) => {
              const ae = _.online ? _.policyState === "blocked" ? "warn" : _.policyState === "vip" ? "accent" : _.score >= Dt ? "ok" : "warn" : "danger", ie = (J == null ? void 0 : J.model) === _.model;
              return n(
                "div",
                {
                  key: _.model,
                  className: "rt-model-bar-row",
                  role: "listitem",
                  tabIndex: 0,
                  "data-hovered": ie ? "true" : "false",
                  "data-chart-model-row": _.model,
                  onMouseEnter: () => q(_),
                  onFocus: () => q(_),
                  onBlur: () => q(null)
                },
                n(
                  "div",
                  { className: "rt-model-bar-id", title: _.model },
                  Xe(e, {
                    model: _.model,
                    groupId: _.provider,
                    size: 16,
                    hostIcons: M
                  }),
                  n("span", { className: "rt-model-bar-name" }, _.displayName)
                ),
                n(
                  "div",
                  {
                    className: "rt-track-wrap",
                    title: `Nota ${Sa(_.score)} (limiar de aprovação: ${Dt})`
                  },
                  n("div", { className: "rt-track-approved-zone", "aria-hidden": "true" }),
                  n("div", {
                    className: "rt-track-threshold",
                    "data-threshold-marker": String(Dt),
                    "aria-hidden": "true"
                  }),
                  n("div", {
                    className: "rt-track-fill",
                    "data-tone": ae,
                    style: { width: `${Math.max(3, Math.min(100, _.score))}%` }
                  })
                ),
                n("span", { className: "rt-bar-score" }, Sa(_.score)),
                n("span", { className: "rt-bar-lat" }, ra(_.latencyMs))
              );
            })
          ),
          n(
            "div",
            { className: "rt-threshold-legend" },
            n("span", null, `Faixa de aprovação marcada em ${Dt} pontos`),
            n("span", { className: "nm-num" }, "Escala 0–100")
          )
        ),
        // Gráfico 2: Saúde por provedor
        n(
          "section",
          {
            className: "rt-chart-card",
            "data-routing-chart": "provider-health",
            onMouseLeave: () => Me(null)
          },
          n(
            "div",
            { className: "rt-chart-head" },
            n(
              "div",
              { style: { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 } },
              n("h4", { className: "rt-section-title" }, "Saúde por provedor"),
              n("span", { className: "rt-section-sub" }, "Aprovados sobre total e estado online")
            ),
            n("span", { className: "rt-section-sub nm-num" }, `${Ra.length} provedores`)
          ),
          ge && n(
            "div",
            { className: "rt-chart-tooltip", role: "status", "data-chart-tooltip": "provider-health" },
            n("span", { className: "rt-chart-tooltip-title" }, ge.displayName),
            n(
              "span",
              { className: "rt-chart-tooltip-sub" },
              `${ge.approved}/${ge.total} aprovados (${ge.healthPct}%), ${ge.online} online`
            ),
            n(
              "span",
              { className: "rt-chart-tooltip-sub" },
              `Latência média ${ra(ge.avgLatencyMs)}`
            )
          ),
          n(
            "div",
            { className: "rt-bar-list", role: "list", "aria-label": "Saúde por provedor" },
            Ra.map((_) => {
              const ae = Math.max(0, Math.min(100, _.healthPct)), ie = _.online > 0 && ae >= 70 ? "ok" : _.online > 0 || ae >= 40 ? "warn" : "danger", ve = ae >= 70 ? "ok" : ae >= 40 ? "warn" : "danger", _e = (ge == null ? void 0 : ge.provider) === _.provider;
              return n(
                "div",
                {
                  key: _.provider,
                  className: "rt-prov-row",
                  role: "listitem",
                  tabIndex: 0,
                  "data-hovered": _e ? "true" : "false",
                  "data-chart-provider-row": _.provider,
                  onMouseEnter: () => Me(_),
                  onFocus: () => Me(_),
                  onBlur: () => Me(null)
                },
                n(
                  "div",
                  { className: "rt-prov-head" },
                  n(
                    "span",
                    { className: "rt-prov-left" },
                    Xe(e, {
                      platform: _.provider,
                      groupId: _.provider,
                      groupLabel: _.displayName,
                      size: 16,
                      hostIcons: M
                    }),
                    n("span", { className: "rt-prov-name" }, _.displayName),
                    n("span", {
                      className: "nm-led",
                      "data-tone": ie,
                      "data-provider-led": _.provider,
                      title: `${_.online} online`,
                      "aria-label": `${_.online} online`
                    })
                  ),
                  n(
                    "span",
                    { className: "rt-prov-metrics" },
                    n("span", { className: "rt-prov-approved" }, `${_.approved}/${_.total} aprov.`),
                    n("span", null, ra(_.avgLatencyMs))
                  )
                ),
                n(
                  "div",
                  { className: "rt-track-wrap", title: `${_.approved} de ${_.total} aprovados (${ae}%)` },
                  n("div", {
                    className: "rt-track-fill",
                    "data-tone": ve,
                    style: { width: `${Math.max(ae > 0 ? 4 : 0, ae)}%` }
                  })
                )
              );
            })
          ),
          n(
            "div",
            { className: "rt-threshold-legend" },
            n("span", null, "Corte: tool-calling ≥ 80%, schema ≥ 80% e nota ≥ 80"),
            n("span", { className: "nm-mono" }, ($ == null ? void 0 : $.evalVersion) || "sota-v2")
          )
        )
      ),
      // 2. FilterBar local
      // TODO(T171): substituir esta barra local pelo componente compartilhado src/ui/FilterBar.tsx
      // quando a entrega T171 entrar na base, mantendo o mesmo contrato de filtros.
      n(
        "section",
        { className: "rt-filter-bar", "data-routing-filter-bar": "true" },
        // Linha 1: Chips de provedor com logo + ações rápidas
        n(
          "div",
          { className: "rt-filter-row" },
          n(
            "div",
            { className: "rt-provider-chips", role: "group", "aria-label": "Filtrar por provedor" },
            n(
              "button",
              {
                type: "button",
                className: "rt-chip",
                "data-provider-chip": "all",
                "data-active": S === "all" ? "true" : "false",
                onClick: () => {
                  E("all"), Ne(1);
                }
              },
              n("span", null, "Todos"),
              n("span", { className: "rt-chip-count" }, String(Ie.totalActive))
            ),
            Ie.providers.map(
              (_) => n(
                "button",
                {
                  key: _.id,
                  type: "button",
                  className: "rt-chip",
                  "data-provider-chip": _.id,
                  "data-active": S === _.id ? "true" : "false",
                  onClick: () => {
                    E(_.id), Ne(1);
                  }
                },
                Xe(e, {
                  brand: _.brand,
                  groupId: _.id,
                  groupLabel: _.label,
                  size: 14,
                  hostIcons: M
                }),
                n("span", null, _.label),
                n("span", { className: "rt-chip-count" }, String(_.count))
              )
            )
          ),
          n(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
            p && n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "soft",
                onClick: p
              },
              "Proteger VIPs"
            ),
            n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "soft",
                "data-run-manual-eval": "true",
                onClick: Zt,
                disabled: K || te || Re.items.length === 0,
                title: "Testa tool-calling, integridade e latência dos top 8 modelos e atualiza o Ranking e o OrgFy"
              },
              K ? D || "Rodando eval..." : "Rodar eval (top 8)"
            ),
            n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                onClick: Rt,
                disabled: te || K
              },
              te ? "Testando..." : "Testar top 6"
            )
          )
        ),
        // Linha 2: Tier, Critério, Teto de custo, Busca e toggles
        n(
          "div",
          { className: "rt-filter-controls" },
          n(
            "label",
            { className: "rt-field" },
            n("span", { className: "rt-field-label" }, "Tier"),
            n(
              "select",
              {
                className: "nm-select",
                "data-filter-tier": "true",
                value: y,
                onChange: (_) => {
                  A(_.target.value), Ne(1);
                }
              },
              zi.map((_) => n("option", { key: _.id, value: _.id }, _.label))
            )
          ),
          n(
            "label",
            { className: "rt-field" },
            n("span", { className: "rt-field-label" }, "Critério"),
            n(
              "select",
              {
                className: "nm-select",
                "data-filter-strategy": "true",
                value: L.strategy,
                onChange: (_) => {
                  re((ae) => ({ ...ae, strategy: _.target.value })), Ne(1);
                }
              },
              Pi.map((_) => n("option", { key: _.id, value: _.id }, _.label))
            )
          ),
          n(
            "label",
            { className: "rt-field" },
            n("span", { className: "rt-field-label" }, "Teto custo/req"),
            n(
              "select",
              {
                className: "nm-select",
                "data-filter-cost-cap": "true",
                value: L.maxCostPerReqUsd === null ? "" : String(L.maxCostPerReqUsd),
                onChange: (_) => {
                  const ae = _.target.value ? Number(_.target.value) : null;
                  re((ie) => ({ ...ie, maxCostPerReqUsd: ae })), Ne(1);
                }
              },
              n("option", { value: "" }, "Sem teto"),
              n("option", { value: "0.005" }, "≤ US$ 0,005"),
              n("option", { value: "0.02" }, "≤ US$ 0,020"),
              n("option", { value: "0.05" }, "≤ US$ 0,050")
            )
          ),
          n(
            "label",
            { className: "rt-field" },
            n("span", { className: "rt-field-label" }, "Buscar"),
            n("input", {
              type: "text",
              className: "nm-input",
              "data-filter-search": "true",
              placeholder: "Filtrar modelo...",
              value: Y,
              onChange: (_) => {
                G(_.target.value), Ne(1);
              }
            })
          )
        ),
        // Linha 3: Toggles compactos
        n(
          "div",
          { className: "rt-toggles" },
          n(
            "label",
            {
              className: "rt-toggle-pill",
              "data-active": F ? "true" : "false"
            },
            n("input", {
              type: "checkbox",
              className: "nm-check",
              "data-filter-only-eligible": "true",
              checked: F,
              onChange: (_) => {
                H(!!_.target.checked), Ne(1);
              }
            }),
            "Só elegíveis"
          ),
          n(
            "label",
            {
              className: "rt-toggle-pill",
              "data-active": L.forceFree ? "true" : "false"
            },
            n("input", {
              type: "checkbox",
              className: "nm-check",
              "data-filter-force-free": "true",
              checked: L.forceFree,
              onChange: (_) => {
                re((ae) => ({ ...ae, forceFree: !!_.target.checked })), Ne(1);
              }
            }),
            "Forçar modelos :free"
          )
        )
      ),
      // 3. Faixa única do Modelo #1 eleito + aplicação direta em agente
      n(
        "div",
        {
          className: "rt-winner-bar",
          "data-has-winner": Ve ? "true" : "false",
          "data-routing-winner": "true"
        },
        n(
          "div",
          { className: "rt-winner-left" },
          n(
            "span",
            { className: "nm-pill", "data-tone": "accent" },
            Ve != null && Ve.pinned ? "Fixado" : "Auto #1"
          ),
          Ve && Xe(e, {
            model: Ve.model,
            platform: Ve.platform,
            groupId: Ve.group,
            size: 16,
            hostIcons: M
          }),
          n(
            "span",
            {
              className: "rt-winner-name",
              title: Ve ? Ve.model : void 0
            },
            Ve ? We(Ve.model) : "Nenhum elegível"
          ),
          Ve && n(
            "span",
            { className: "nm-num", style: { fontSize: "11.5px", color: "var(--nm-muted)" } },
            `nota ${Sa(Ve.score)}, ${Ve.calls.toLocaleString("pt-BR")} reqs, ${Io(Ve.avgCostUsd)}`
          )
        ),
        he.length > 0 && (() => {
          var ve, _e;
          const _ = he.find((we) => we.key === pe) || he[0], ae = String(((ve = _ == null ? void 0 : _.config) == null ? void 0 : ve.model) || "").trim(), ie = String(((_e = _ == null ? void 0 : _.config) == null ? void 0 : _e.provider) || "").trim();
          return n(
            "div",
            { className: "rt-winner-apply" },
            n(
              "div",
              { className: "rt-winner-agent-wrap" },
              n(
                "span",
                {
                  className: "rt-winner-agent-brand",
                  "data-selected-agent-model-icon": "true",
                  title: ae ? `Modelo atual: ${ae}` : "Modelo padrão"
                },
                Xe(e, {
                  model: ae || void 0,
                  groupId: ie || void 0,
                  size: 16,
                  hostIcons: M
                })
              ),
              n(
                "select",
                {
                  className: "nm-select",
                  "data-winner-agent-select": "true",
                  "aria-label": "Selecionar agente para aplicar modelo",
                  value: pe,
                  onChange: (we) => ye(we.target.value)
                },
                he.map(
                  (we) => n("option", { key: we.key, value: we.key }, we.name || we.key)
                )
              )
            ),
            Ve && n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "soft",
                onClick: () => ya(Ve.model, Ve.group),
                disabled: Te !== null
              },
              "Aplicar #1"
            )
          );
        })()
      ),
      // 4. Tabela de duas camadas sem rolagem horizontal (cartões abaixo de 720 px)
      n(
        "section",
        { className: "rt-table-card" },
        n(
          "table",
          { className: "rt-table", "data-testid": "routing-ranking-table" },
          n(
            "colgroup",
            null,
            n("col", { className: "rt-col-rank" }),
            n("col", { className: "rt-col-model" }),
            n("col", { className: "rt-col-score" }),
            n("col", { className: "rt-col-lat" }),
            n("col", { className: "rt-col-calls" }),
            n("col", { className: "rt-col-cost" }),
            n("col", { className: "rt-col-mode" }),
            n("col", { className: "rt-col-actions" })
          ),
          n(
            "thead",
            null,
            n(
              "tr",
              null,
              n("th", { key: "rank" }, "#"),
              Tt("Modelo", "model"),
              Tt("Nota", "score", "right"),
              Tt("Latência p50", "latency", "right"),
              Tt("Chamadas", "calls", "right"),
              Tt("Custo", "cost", "right"),
              n("th", { key: "mode" }, "Modo"),
              n("th", { key: "actions", "data-align": "right" }, "Ações")
            )
          ),
          n(
            "tbody",
            null,
            Re.items.length === 0 ? n(
              "tr",
              { className: "rt-empty-row" },
              n(
                "td",
                {
                  colSpan: 8,
                  style: {
                    padding: "24px 16px",
                    textAlign: "center",
                    color: "var(--nm-muted)"
                  }
                },
                "Nenhum modelo corresponde aos critérios atuais."
              )
            ) : Re.items.map((_, ae) => {
              var Da;
              const ie = (Re.page - 1) * X + ae + 1, ve = We(_.model), _e = yn === _.model, we = _.quarantined ? "danger" : _.online === !0 ? "ok" : _.online === !1 ? "danger" : "idle", Ge = _.quarantined ? "Quarentena" : _.online === !0 ? "Online" : _.online === !1 ? "Erro" : "Sem teste", aa = Ka(_.group), na = za(_), Ae = Io(_.avgCostUsd, {
                isFree: _.isFree,
                estimatedProbeUsd: ((Da = g == null ? void 0 : g[_.model]) == null ? void 0 : Da.estimatedCostUsd) ?? null
              }), bo = u ? Ur(e, `Modo de acesso de ${ve}`, [
                Ye(e, {
                  kind: "auto",
                  "aria-label": `Auto para ${ve}`,
                  title: "Auto: liberado para pool automático dos agentes",
                  active: _.accessMode === "auto",
                  hostUI: h,
                  onClick: () => u(_.model, "auto"),
                  dataAttrs: { "data-row-mode": "auto", "data-model": _.model }
                }),
                Ye(e, {
                  kind: "vip",
                  "aria-label": `VIP para ${ve}`,
                  title: "VIP: reservado para Iris e Conselho",
                  active: _.accessMode === "vip",
                  hostUI: h,
                  onClick: () => u(_.model, "vip"),
                  dataAttrs: { "data-row-mode": "vip", "data-model": _.model }
                }),
                Ye(e, {
                  kind: "block",
                  "aria-label": `Bloquear ${ve}`,
                  title: "Bloqueado para roteamento automático",
                  active: _.accessMode === "blocked",
                  destructive: !0,
                  hostUI: h,
                  onClick: () => u(_.model, "blocked"),
                  dataAttrs: { "data-row-mode": "blocked", "data-model": _.model }
                })
              ]) : Ye(e, {
                kind: _.autoAssignBlocked ? "block" : "auto",
                "aria-label": _.autoAssignBlocked ? `Desbloquear ${ve}` : `Bloquear ${ve} para auto`,
                title: _.autoAssignBlocked ? "Bloqueado para auto (clique para liberar)" : "Liberado para auto (clique para bloquear)",
                active: !_.autoAssignBlocked,
                destructive: _.autoAssignBlocked,
                hostUI: h,
                onClick: () => vn(_.model)
              });
              return n(
                "tr",
                {
                  key: _.model,
                  "data-ranking-row": _.model,
                  "data-blocked": _.autoAssignBlocked ? "true" : "false"
                },
                n("td", { className: "rt-cell-muted nm-num" }, String(ie)),
                // Coluna Modelo em 2 camadas
                n(
                  "td",
                  { "data-col": "model" },
                  n(
                    "div",
                    { className: "rt-model-cell" },
                    n(
                      "span",
                      { className: "rt-model-icon" },
                      Xe(e, {
                        model: _.model,
                        platform: _.platform,
                        groupId: _.group,
                        size: 16,
                        hostIcons: M
                      })
                    ),
                    n(
                      "div",
                      { className: "rt-model-layers" },
                      n(
                        "div",
                        { className: "rt-model-top" },
                        n(
                          "span",
                          { className: "rt-model-name", title: _.model, "data-model-display": "true" },
                          ve
                        ),
                        _e && n("span", { className: "rt-mini-tag", "data-tone": "accent" }, "Fixado"),
                        _.isFree && n("span", { className: "rt-mini-tag" }, "Grátis")
                      ),
                      n(
                        "div",
                        { className: "rt-model-sub", "data-model-sub": "true" },
                        n("span", null, aa),
                        _.toolCallOk !== null && n(
                          "span",
                          {
                            className: "rt-tc-badge",
                            "data-ok": _.toolCallOk ? "true" : "false",
                            title: _.toolCallOk ? "Tool-calling validado" : "Falha no tool-calling"
                          },
                          _.toolCallOk ? "TC" : "TC!"
                        ),
                        n(
                          "span",
                          {
                            className: "rt-status-inline",
                            "data-tone": we === "idle" ? void 0 : we,
                            title: _.inLadder ? `Ativo na escada${_.ladderTiers.length ? ` (${_.ladderTiers.join(", ")})` : ""}` : _.ladderExclusionReason || Ge
                          },
                          n("span", { className: "nm-led", "data-tone": we === "idle" ? void 0 : we }),
                          Ge
                        )
                      )
                    )
                  )
                ),
                // Colunas numéricas compactas
                n(
                  "td",
                  { className: "rt-cell-num rt-cell-score", "data-col": "score", "data-label": "Nota" },
                  Sa(_.score)
                ),
                n(
                  "td",
                  { className: "rt-cell-num rt-cell-muted", "data-col": "latency", "data-label": "Latência p50" },
                  ra(na)
                ),
                n(
                  "td",
                  { className: "rt-cell-num rt-cell-muted", "data-col": "calls", "data-label": "Chamadas" },
                  _.calls > 0 ? _.calls.toLocaleString("pt-BR") : "—"
                ),
                n(
                  "td",
                  { className: "rt-cell-num rt-cell-muted", "data-col": "cost", "data-label": "Custo" },
                  Ae
                ),
                // Modo Auto/VIP/Bloq como IconAction
                n("td", { "data-col": "mode" }, bo),
                // Ações Fixar, Testar, Aplicar como IconAction
                n(
                  "td",
                  { "data-col": "actions" },
                  n(
                    "div",
                    { className: "rt-cell-actions" },
                    Ye(e, {
                      kind: "pin",
                      "aria-label": _e ? `Desafixar ${ve}` : `Fixar ${ve} neste tier`,
                      title: _e ? "Desafixar deste tier" : `Fixar como padrão para ${y}`,
                      active: _e,
                      hostUI: h,
                      onClick: () => bn(_.model),
                      dataAttrs: { "data-row-action": "pin", "data-model": _.model }
                    }),
                    Ye(e, {
                      kind: "test",
                      "aria-label": `Testar ${ve}`,
                      title: "Testar latência e resposta HTTP 200",
                      hostUI: h,
                      onClick: () => void i(_.model),
                      dataAttrs: { "data-row-action": "test", "data-model": _.model }
                    }),
                    Ye(e, {
                      kind: "apply",
                      "aria-label": `Aplicar ${ve} no agente`,
                      title: he.length === 0 ? "Nenhum agente selecionado" : _.accessMode === "blocked" ? "Modelo bloqueado" : "Aplicar este modelo no agente selecionado",
                      disabled: he.length === 0 || _.accessMode === "blocked" || Te === _.model,
                      busy: Te === _.model,
                      hostUI: h,
                      onClick: () => void ya(_.model, _.group),
                      dataAttrs: { "data-row-action": "apply", "data-model": _.model }
                    })
                  )
                )
              );
            })
          )
        ),
        // Rodapé de paginação 25/50
        n(
          "div",
          { className: "rt-pagination", "data-routing-pagination": "true" },
          n(
            "span",
            null,
            Re.total === 0 ? "0 modelos" : `Mostrando ${Re.startIdx}–${Re.endIdx} de ${Re.total.toLocaleString("pt-BR")} modelos`
          ),
          n(
            "div",
            { className: "rt-page-controls" },
            n(
              "div",
              { className: "nm-segmented", role: "group", "aria-label": "Itens por página" },
              Li.map(
                (_) => n(
                  "button",
                  {
                    key: _,
                    type: "button",
                    className: "nm-seg-btn",
                    "data-page-size": String(_),
                    "data-active": X === _ ? "true" : "false",
                    onClick: () => {
                      be(_), Ne(1);
                    }
                  },
                  `${_}/pág`
                )
              )
            ),
            n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-page-nav": "prev",
                disabled: Re.page <= 1,
                onClick: () => Ne((_) => Math.max(1, _ - 1))
              },
              "Anterior"
            ),
            n("span", { className: "nm-num" }, `${Re.page}/${Re.totalPages}`),
            n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-page-nav": "next",
                disabled: Re.page >= Re.totalPages,
                onClick: () => Ne((_) => Math.min(Re.totalPages, _ + 1))
              },
              "Próxima"
            )
          )
        )
      )
    );
  };
}
const po = "https://nexusmind.digital/api/v1", Kd = `${po}/mcp`, Wr = "nm_api_cache_v2:";
function fo(t) {
  if (!t) return !1;
  const a = t.trim();
  return a.startsWith("mcp_at_") || a.startsWith("mcp_");
}
function wt(t) {
  if (!t) return "";
  const a = [];
  for (const [e, n] of Object.entries(t))
    if (!(n == null || n === ""))
      if (Array.isArray(n)) {
        const o = n.filter((r) => r != null && String(r) !== "");
        if (o.length === 0) continue;
        a.push(`${encodeURIComponent(e)}=${encodeURIComponent(o.map(String).join(","))}`);
      } else
        a.push(`${encodeURIComponent(e)}=${encodeURIComponent(String(n))}`);
  return a.length > 0 ? `?${a.join("&")}` : "";
}
function ji(t, a) {
  let e;
  try {
    e = t ? JSON.parse(t) : null;
  } catch {
    return {
      ok: !1,
      error: {
        http_status: a,
        message: a >= 200 && a < 300 ? "Resposta JSON inválida da API" : `HTTP ${a}`
      }
    };
  }
  if (a < 200 || a >= 300) {
    const n = e && typeof e.message == "string" && e.message || (e == null ? void 0 : e.error) && typeof e.error.message == "string" && e.error.message || `HTTP ${a}`;
    return {
      ok: !1,
      error: {
        http_status: a,
        message: n,
        code: typeof (e == null ? void 0 : e.code) == "number" ? e.code : void 0
      }
    };
  }
  if (e && typeof e == "object" && "code" in e) {
    const n = Number(e.code);
    if (Number.isFinite(n) && n !== 0)
      return {
        ok: !1,
        error: {
          http_status: a,
          code: n,
          message: typeof e.message == "string" && e.message ? e.message : `Erro da API (code ${n})`
        }
      };
    if ("data" in e)
      return { ok: !0, data: e.data };
  }
  return { ok: !0, data: e };
}
function Gi(t, a) {
  var r, l, s, d, i, c, m;
  if (a < 200 || a >= 300)
    return {
      ok: !1,
      error: { http_status: a, message: `MCP HTTP ${a}` }
    };
  let e = t.trim();
  if (e.startsWith("event:") || e.startsWith("data:")) {
    const u = e.split(/\r?\n/).filter((p) => p.startsWith("data:")).map((p) => p.slice(5).trim()).filter(Boolean);
    u.length > 0 && (e = u[u.length - 1]);
  }
  let n;
  try {
    n = JSON.parse(e);
  } catch {
    return {
      ok: !1,
      error: { http_status: a, message: "Resposta MCP JSON inválida" }
    };
  }
  if (n != null && n.error)
    return {
      ok: !1,
      error: {
        http_status: a,
        code: typeof n.error.code == "number" ? n.error.code : void 0,
        message: n.error.message || "Erro JSON-RPC MCP"
      }
    };
  if ((r = n == null ? void 0 : n.result) != null && r.isError) {
    const u = ((d = (s = (l = n.result) == null ? void 0 : l.content) == null ? void 0 : s[0]) == null ? void 0 : d.text) || "MCP tool retornou isError";
    return {
      ok: !1,
      error: { http_status: a, message: String(u) }
    };
  }
  const o = (m = (c = (i = n == null ? void 0 : n.result) == null ? void 0 : i.content) == null ? void 0 : c[0]) == null ? void 0 : m.text;
  if (typeof o == "string" && o.trim())
    try {
      const u = JSON.parse(o);
      if (u && typeof u == "object")
        return "result" in u && u.result && typeof u.result == "object" && "data" in u.result ? { ok: !0, data: u.result.data } : "code" in u && Number(u.code) !== 0 ? {
          ok: !1,
          error: {
            http_status: a,
            code: Number(u.code),
            message: u.message || `MCP erro code ${u.code}`
          }
        } : "data" in u ? { ok: !0, data: u.data } : { ok: !0, data: u };
    } catch {
      return {
        ok: !1,
        error: { http_status: a, message: "Conteúdo interno MCP inválido" }
      };
    }
  if (n != null && n.result && typeof n.result == "object" && "structuredContent" in n.result) {
    const u = n.result.structuredContent;
    return u && typeof u == "object" && "data" in u ? { ok: !0, data: u.data } : { ok: !0, data: u };
  }
  return {
    ok: !1,
    error: { http_status: a, message: "Resposta MCP sem payload" }
  };
}
function An(t, a = Date.now()) {
  if (!t) return "sem data";
  const e = Date.parse(t);
  if (!Number.isFinite(e)) return "sem data";
  const n = Math.max(0, Math.floor((a - e) / 1e3));
  if (n < 45) return "agora";
  const o = Math.floor(n / 60);
  if (o < 60) return `há ${o} min`;
  const r = Math.floor(o / 60);
  return r < 24 ? `há ${r} h` : `há ${Math.floor(r / 24)} d`;
}
function Oo(t, a = Date.now()) {
  var e, n, o;
  if (t.status === "live") {
    const r = An(t.fetched_at, a), l = t.source === "mcp" ? "MCP" : "ao vivo";
    return r === "agora" ? `${l} · agora` : `${l} · ${r}`;
  }
  if (t.status === "stale") {
    const r = An(t.fetched_at, a), l = (e = t.error) != null && e.http_status ? ` · HTTP ${t.error.http_status}` : "";
    return r === "agora" ? `desatualizado${l}` : `desatualizado ${r}${l}`;
  }
  if (t.status === "empty") {
    const r = An(t.fetched_at, a);
    return r === "agora" ? "sem registros · agora" : `sem registros · ${r}`;
  }
  return (n = t.error) != null && n.http_status ? `erro HTTP ${t.error.http_status}` : (o = t.error) != null && o.message ? `erro: ${t.error.message}` : "indisponível";
}
function $o(t, a, e) {
  const n = Vr(e);
  if (a && n) {
    const o = Hr(n, a);
    if (o)
      return {
        status: "stale",
        data: o.data,
        fetched_at: o.fetched_at,
        source: "cache",
        route: t
      };
  }
  return {
    status: "empty",
    data: null,
    fetched_at: null,
    source: "none",
    route: t
  };
}
function Vr(t) {
  if (t !== void 0) return t;
  try {
    if (typeof localStorage < "u") return localStorage;
  } catch {
  }
  return null;
}
function Hr(t, a) {
  if (!t) return null;
  try {
    const e = t.getItem(`${Wr}${a}`);
    if (!e) return null;
    const n = JSON.parse(e);
    if (n && typeof n == "object" && typeof n.fetched_at == "string" && "data" in n)
      return n;
  } catch {
  }
  return null;
}
function Ki(t, a, e) {
  if (t)
    try {
      t.setItem(`${Wr}${a}`, JSON.stringify(e));
    } catch {
    }
}
function ha(t, a) {
  const e = (a.baseUrl || po).replace(/\/+$/, ""), n = a.mcpUrl || `${e}/mcp`, o = a.timeoutMs ?? 1e4, r = a.now || (() => /* @__PURE__ */ new Date()), l = a.userAgent || "BuzzDesktop/NexusMindPlugin-v2", s = Vr(a.storage);
  async function d(i) {
    var N;
    const c = wt(i.query), m = `${i.path}${c}`, u = `${e}${m}`, p = Hr(s, i.cacheKey), g = (k) => p ? {
      status: "stale",
      data: p.data,
      fetched_at: p.fetched_at,
      source: "cache",
      route: m,
      error: k
    } : {
      status: "error",
      data: null,
      fetched_at: null,
      source: "none",
      route: m,
      error: k
    }, f = (k, x) => {
      const y = r().toISOString();
      return Ki(s, i.cacheKey, { data: k, fetched_at: y, source: x }), {
        status: k == null || (i.isEmpty ? i.isEmpty(k) : !1) ? "empty" : "live",
        data: k,
        fetched_at: y,
        source: x,
        route: m
      };
    };
    if (!((N = t == null ? void 0 : t.host) != null && N.request))
      return g({ http_status: null, message: "ctx.host.request indisponível" });
    const b = await a.getToken(), v = typeof b == "string" ? b.trim() : "";
    if (!v)
      return g({ http_status: 401, message: "Token de autenticação ausente" });
    const w = {
      Authorization: `Bearer ${v}`,
      Accept: "application/json",
      "User-Agent": l
    };
    let C;
    i.method === "POST" && i.body !== void 0 && (w["Content-Type"] = "application/json", C = JSON.stringify(i.body));
    let h = null;
    try {
      const k = await t.host.request({
        url: u,
        method: i.method,
        headers: w,
        body: C,
        timeoutMs: o
      }), x = ji(k.body, k.status);
      if (x.ok)
        return f(x.data, "rest");
      h = x.error;
    } catch (k) {
      h = {
        http_status: null,
        message: k != null && k.message ? String(k.message) : "Erro de rede ao consultar NexusMind"
      };
    }
    if (!!i.mcpFallback && (h.http_status === 401 || h.http_status === 403) && fo(v) && i.mcpFallback)
      try {
        const k = i.mcpFallback.buildArguments ? i.mcpFallback.buildArguments() : {}, x = await t.host.request({
          url: n,
          method: "POST",
          headers: {
            Authorization: `Bearer ${v}`,
            "Content-Type": "application/json",
            Accept: "application/json, text/event-stream",
            "User-Agent": l
          },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "tools/call",
            params: {
              name: i.mcpFallback.toolName,
              arguments: k
            }
          }),
          timeoutMs: o
        }), y = Gi(x.body, x.status);
        return y.ok ? f(y.data, "mcp") : g(y.error);
      } catch (k) {
        return g({
          http_status: h.http_status,
          message: k != null && k.message ? String(k.message) : h.message
        });
      }
    return g(h);
  }
  return {
    getUserProfile() {
      return d({
        method: "GET",
        path: "/user/profile",
        cacheKey: "user_profile",
        mcpFallback: { toolName: "user_get_profile" }
      });
    },
    getWalletBalance() {
      return d({
        method: "GET",
        path: "/wallet/balance",
        cacheKey: "wallet_balance"
      });
    },
    getPlatformQuotas() {
      return d({
        method: "GET",
        path: "/user/platform-quotas",
        cacheKey: "user_platform_quotas",
        isEmpty: (i) => !Array.isArray(i == null ? void 0 : i.platform_quotas) || i.platform_quotas.length === 0
      });
    },
    getDashboardSnapshotV2(i) {
      const c = wt(i);
      return d({
        method: "GET",
        path: "/usage/dashboard/snapshot-v2",
        query: i,
        cacheKey: `dashboard_snapshot_v2:${c || "default"}`
      });
    },
    getDashboardStats() {
      return d({
        method: "GET",
        path: "/usage/dashboard/stats",
        cacheKey: "dashboard_stats",
        mcpFallback: { toolName: "user_get_dashboard" }
      });
    },
    getDashboardTrend(i) {
      const c = wt(i);
      return d({
        method: "GET",
        path: "/usage/dashboard/trend",
        query: i,
        cacheKey: `dashboard_trend:${c || "default"}`,
        isEmpty: (m) => !Array.isArray(m == null ? void 0 : m.trend) || m.trend.length === 0
      });
    },
    getDashboardModels(i) {
      const c = wt(i);
      return d({
        method: "GET",
        path: "/usage/dashboard/models",
        query: i,
        cacheKey: `dashboard_models:${c || "default"}`,
        isEmpty: (m) => !Array.isArray(m == null ? void 0 : m.models) || m.models.length === 0
      });
    },
    getUsageStats(i) {
      const c = wt(i);
      return d({
        method: "GET",
        path: "/usage/stats",
        query: i,
        cacheKey: `usage_stats:${c || "default"}`,
        mcpFallback: {
          toolName: "user_get_usage_stats",
          buildArguments: () => i ? { query: i } : {}
        }
      });
    },
    listUsage(i) {
      const c = wt(i);
      return d({
        method: "GET",
        path: "/usage",
        query: i,
        cacheKey: `usage_list:${c || "default"}`,
        isEmpty: (m) => !Array.isArray(m == null ? void 0 : m.items) || m.items.length === 0,
        mcpFallback: {
          toolName: "user_list_usage",
          buildArguments: () => i ? { query: i } : {}
        }
      });
    },
    listUsageErrors(i) {
      const c = wt(i);
      return d({
        method: "GET",
        path: "/usage/errors",
        query: i,
        cacheKey: `usage_errors:${c || "default"}`,
        isEmpty: (m) => !Array.isArray(m == null ? void 0 : m.items) || m.items.length === 0
      });
    },
    listApiKeys(i) {
      const c = wt(i);
      return d({
        method: "GET",
        path: "/keys",
        query: i,
        cacheKey: `api_keys:${c || "default"}`,
        isEmpty: (m) => !Array.isArray(m == null ? void 0 : m.items) || m.items.length === 0
      });
    },
    listAvailableGroups() {
      return d({
        method: "GET",
        path: "/groups/available",
        cacheKey: "groups_available",
        isEmpty: (i) => !Array.isArray(i) || i.length === 0
      });
    },
    getUserGroupRates() {
      return d({
        method: "GET",
        path: "/groups/rates",
        cacheKey: "groups_rates",
        isEmpty: (i) => !i || typeof i != "object" || Object.keys(i).length === 0
      });
    },
    getApiKeysUsage(i) {
      const c = [...i].sort((m, u) => m - u);
      return d({
        method: "POST",
        path: "/usage/dashboard/api-keys-usage",
        body: { api_key_ids: i },
        cacheKey: `api_keys_usage:${c.join(",") || "empty"}`,
        isEmpty: (m) => !(m != null && m.stats) || Object.keys(m.stats).length === 0
      });
    },
    listAvailableChannels() {
      return d({
        method: "GET",
        path: "/channels/available",
        cacheKey: "channels_available",
        isEmpty: (i) => !Array.isArray(i) || i.length === 0
      });
    },
    getSubscriptionsSummary() {
      return d({
        method: "GET",
        path: "/subscriptions/summary",
        cacheKey: "subscriptions_summary",
        isEmpty: (i) => !Array.isArray(i == null ? void 0 : i.subscriptions) || i.subscriptions.length === 0
      });
    },
    getChannelMonitorV2Snapshot(i) {
      const c = wt(i);
      return d({
        method: "GET",
        path: "/channel-monitor-v2/snapshot",
        query: i,
        cacheKey: `channel_monitor_v2_snapshot:${c || "default"}`
      });
    }
  };
}
const Pa = "buzz-agent:", Ot = "não atribuído";
function Qr(t) {
  if (typeof t != "string") return Ot;
  const a = t.trim();
  if (!a || !a.toLowerCase().startsWith(Pa))
    return Ot;
  const e = a.slice(Pa.length), n = e.indexOf(":");
  return (n === -1 ? e : e.slice(0, n)).trim().toLowerCase() || Ot;
}
function Wa(t, a) {
  if (!Array.isArray(t) || t.length === 0) return null;
  const e = [...t].sort((l, s) => l - s), n = e.length, o = Math.max(0, Math.min(n - 1, Math.ceil(a / 100 * n) - 1)), r = e[o];
  return Number.isInteger(r) ? r : Math.round(r * 1e3) / 1e3;
}
function Va(t) {
  if (typeof t == "boolean" || t == null) return 0;
  const a = Number(t);
  return !Number.isFinite(a) || a <= 0 ? 0 : Math.trunc(a);
}
function Bo(t) {
  if (typeof t == "boolean" || t == null) return 0;
  const a = Number(t);
  return !Number.isFinite(a) || a <= 0 ? 0 : a;
}
function Ro(t) {
  if (typeof t == "boolean" || t == null) return null;
  const a = Number(t);
  return !Number.isFinite(a) || a < 0 ? null : a;
}
function Tn(t) {
  return Math.round(t * 1e6) / 1e6;
}
function Wi(t) {
  if (!t || typeof t != "object") return !1;
  if (t.is_error === !0 || typeof t.error == "string" && t.error.trim().length > 0 || t.error && typeof t.error == "object" && Object.keys(t.error).length > 0)
    return !0;
  const a = String(t.status || "").trim().toLowerCase();
  if (a === "error" || a === "failed" || a === "failure") return !0;
  for (const e of [t.status_code, t.http_status])
    if (typeof e == "number" && Number.isFinite(e) && e >= 400)
      return !0;
  return !1;
}
function Do() {
  return {
    requests: 0,
    errorCount: 0,
    inputTokens: 0,
    outputTokens: 0,
    cacheCreationTokens: 0,
    cacheReadTokens: 0,
    actualCost: 0,
    totalCost: 0,
    durations: [],
    firstTokens: []
  };
}
function qo(t, a) {
  t.requests += 1, Wi(a) && (t.errorCount += 1), t.inputTokens += Va(a.input_tokens), t.outputTokens += Va(a.output_tokens), t.cacheCreationTokens += Va(a.cache_creation_tokens), t.cacheReadTokens += Va(a.cache_read_tokens), t.actualCost += Bo(a.actual_cost), t.totalCost += Bo(a.total_cost);
  const e = Ro(a.duration_ms);
  e !== null && t.durations.push(e);
  const n = Ro(a.first_token_ms);
  n !== null && t.firstTokens.push(n);
}
function Uo(t) {
  const a = t.requests, e = t.errorCount, n = t.cacheCreationTokens + t.cacheReadTokens, o = t.inputTokens + t.outputTokens + n;
  return {
    requests: a,
    error_count: e,
    error_rate: a > 0 ? Tn(e / a) : 0,
    tokens: {
      input: t.inputTokens,
      output: t.outputTokens,
      cache_creation: t.cacheCreationTokens,
      cache_read: t.cacheReadTokens,
      cache: n,
      total: o
    },
    actual_cost: Tn(t.actualCost),
    total_cost: Tn(t.totalCost),
    duration_ms: {
      p50: Wa(t.durations, 50),
      p95: Wa(t.durations, 95)
    },
    first_token_ms: {
      p50: Wa(t.firstTokens, 50),
      p95: Wa(t.firstTokens, 95)
    }
  };
}
function hn(t) {
  const a = /* @__PURE__ */ new Map(), e = Do();
  let n = 0, o = 0;
  for (const s of t || []) {
    if (!s || typeof s != "object") continue;
    const d = Qr(s.session_id);
    d === Ot ? o += 1 : n += 1;
    let i = a.get(d);
    i || (i = Do(), a.set(d, i)), qo(i, s), qo(e, s);
  }
  const r = Array.from(a.entries()).map(([s, d]) => ({
    agent: s,
    ...Uo(d)
  }));
  r.sort((s, d) => d.actual_cost !== s.actual_cost ? d.actual_cost - s.actual_cost : d.requests !== s.requests ? d.requests - s.requests : s.agent < d.agent ? -1 : s.agent > d.agent ? 1 : 0);
  const l = Uo(e);
  return {
    agents: r,
    totals: {
      ...l,
      attributed_requests: n,
      unattributed_requests: o
    }
  };
}
const Vi = "https://nexusmind.digital/api/v1/mcp/oauth/token", Hi = 90, Qi = 600, Vt = "Sessão expirada. Clique em Conectar conta", Ji = "Conta NexusMind", Jr = [
  "~/.buzz/.nexusmind_auth_session.json",
  "/Users/heltonfraga/.buzz/.nexusmind_auth_session.json"
];
function Ha(t) {
  if (!t || typeof t != "object") return null;
  const a = t.account && typeof t.account == "object" ? t.account : t, e = typeof a.id == "number" && Number.isFinite(a.id) ? a.id : void 0, n = typeof a.username == "string" && a.username.trim().length > 0 ? a.username.trim() : void 0, o = typeof a.email == "string" && a.email.trim().length > 0 ? a.email.trim() : void 0, r = typeof a.updated_at == "number" && Number.isFinite(a.updated_at) ? a.updated_at : void 0;
  return e === void 0 && !n && !o ? null : {
    ...e !== void 0 ? { id: e } : {},
    ...n ? { username: n } : {},
    ...o ? { email: o } : {},
    ...r !== void 0 ? { updated_at: r } : {}
  };
}
function jo(t, a) {
  const e = [
    t == null ? void 0 : t.username,
    t == null ? void 0 : t.email,
    a == null ? void 0 : a.username,
    a == null ? void 0 : a.email
  ];
  for (const n of e)
    if (typeof n == "string" && n.trim().length > 0)
      return n.trim();
  return Ji;
}
async function Go(t) {
  var a;
  if (!((a = t == null ? void 0 : t.host) != null && a.readFile)) return null;
  for (const e of Jr)
    try {
      const n = await t.host.readFile(e);
      if (!n) continue;
      const o = typeof n == "string" ? n : new TextDecoder().decode(n), r = JSON.parse(o);
      if (r && typeof r == "object")
        return { path: e, data: r };
    } catch {
    }
  return null;
}
async function En(t, a) {
  var n, o;
  try {
    typeof localStorage < "u" && (localStorage.removeItem("nexusmind_mcp_token"), localStorage.removeItem("nexusmind_auth_session"));
  } catch {
  }
  const e = JSON.stringify(a, null, 2);
  if ((n = t == null ? void 0 : t.host) != null && n.spawn)
    try {
      const r = `
import os, json
path = os.path.expanduser("~/.buzz/.nexusmind_auth_session.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
content = ${JSON.stringify(e)}
fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as f:
    f.write(content)
os.chmod(path, 0o600)
`;
      if (await (await t.host.spawn("python", { args: [r] })).exited === 0) return !0;
    } catch {
    }
  for (const r of Jr)
    try {
      if ((o = t == null ? void 0 : t.host) != null && o.writeFile)
        return await t.host.writeFile(r, e), !0;
    } catch {
    }
  return !1;
}
function Xi(t) {
  var e;
  const a = (t == null ? void 0 : t.access_token) || (t == null ? void 0 : t.token) || ((e = t == null ? void 0 : t.token_data) == null ? void 0 : e.access_token);
  return typeof a == "string" ? a.trim() : "";
}
function Qa(t) {
  var e;
  const a = ((e = t == null ? void 0 : t.token_data) == null ? void 0 : e.refresh_token) || (t == null ? void 0 : t.refresh_token);
  return typeof a == "string" ? a.trim() : "";
}
function Yi(t) {
  var e;
  const a = (t == null ? void 0 : t.client_id) || ((e = t == null ? void 0 : t.token_data) == null ? void 0 : e.client_id);
  return typeof a == "string" ? a.trim() : "";
}
function zn(t) {
  var e;
  const a = [
    (e = t == null ? void 0 : t.token_data) == null ? void 0 : e.updated_at,
    t == null ? void 0 : t.updated_at,
    t == null ? void 0 : t.started_at
  ];
  for (const n of a) {
    const o = Number(n);
    if (Number.isFinite(o) && o > 0) return o;
  }
  return 0;
}
function Ko(t) {
  var n;
  const a = ((n = t == null ? void 0 : t.token_data) == null ? void 0 : n.expires_in) ?? (t == null ? void 0 : t.expires_in), e = Number(a);
  return Number.isFinite(e) && e > 0 ? e : Qi;
}
function Zi(t, a) {
  if (t !== 400 && t !== 401) return !1;
  const e = String(a || "").trim();
  if (!e) return !1;
  try {
    const n = JSON.parse(e), o = String((n == null ? void 0 : n.error) || (n == null ? void 0 : n.code) || "").toLowerCase(), r = String((n == null ? void 0 : n.error_description) || (n == null ? void 0 : n.message) || "").toLowerCase();
    if (o === "invalid_grant" || r.includes("invalid_grant"))
      return !0;
  } catch {
  }
  return e.toLowerCase().includes("invalid_grant");
}
function Wo(t, a = {}) {
  const e = a.tokenUrl || Vi, n = a.proactiveMarginSec ?? Hi, o = a.timeoutMs ?? 15e3, r = a.userAgent ?? "BuzzDesktop/NexusMindPlugin", l = a.now ?? (() => Date.now());
  let s = null, d = null, i = !1, c = null;
  const m = /* @__PURE__ */ new Set();
  async function u() {
    const N = await Go(t), k = (N == null ? void 0 : N.data) ?? null;
    if (k && d) {
      const x = zn(k), y = zn(d), A = Qa(k), S = Qa(d);
      return (x > y || A && A !== S && !m.has(A)) && (d = k), d;
    }
    return k ? (d = k, k) : d;
  }
  function p(N) {
    if (!i || !N) return;
    const k = Qa(N);
    k && k !== c && !m.has(k) && (i = !1, c = null);
  }
  async function g(N, k, x) {
    var S, E;
    const y = Ha(N);
    if (!((S = t == null ? void 0 : t.host) != null && S.request))
      return {
        token: null,
        expired: !1,
        error: "ctx.host.request indisponível para renovar sessão",
        transientError: !0,
        httpStatus: null,
        refreshed: !1,
        account: y
      };
    const A = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: k,
      client_id: x
    }).toString();
    try {
      const L = await t.host.request({
        url: e,
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
          "User-Agent": r
        },
        body: A,
        timeoutMs: o
      });
      if (L.status >= 200 && L.status < 300 && L.body) {
        let U = null;
        try {
          U = JSON.parse(L.body);
        } catch {
          return {
            token: null,
            expired: !1,
            error: "Resposta inválida ao renovar token OAuth",
            transientError: !0,
            httpStatus: L.status,
            refreshed: !1,
            account: y
          };
        }
        const R = typeof (U == null ? void 0 : U.access_token) == "string" ? U.access_token.trim() : "";
        if (!R)
          return {
            token: null,
            expired: !1,
            error: "Servidor OAuth não retornou access_token",
            transientError: !0,
            httpStatus: L.status,
            refreshed: !1,
            account: y
          };
        const z = typeof (U == null ? void 0 : U.refresh_token) == "string" && U.refresh_token.trim().length > 0 ? U.refresh_token.trim() : k, O = typeof (U == null ? void 0 : U.expires_in) == "number" && U.expires_in > 0 ? U.expires_in : Ko(N), P = Math.floor(l() / 1e3);
        z !== k && m.add(k);
        const te = {
          ...N,
          status: "authorized",
          client_id: x,
          access_token: R,
          token: R,
          updated_at: P,
          token_data: {
            ...N.token_data && typeof N.token_data == "object" ? N.token_data : {},
            access_token: R,
            refresh_token: z,
            expires_in: O,
            token_type: (U == null ? void 0 : U.token_type) || ((E = N == null ? void 0 : N.token_data) == null ? void 0 : E.token_type) || "Bearer",
            updated_at: P
          },
          ...y ? { account: y } : {}
        };
        return await En(t, te), d = te, i = !1, c = null, {
          token: R,
          expired: !1,
          error: null,
          transientError: !1,
          httpStatus: L.status,
          refreshed: !0,
          account: y
        };
      }
      return Zi(L.status, L.body) ? (m.add(k), i = !0, c = k, {
        token: null,
        expired: !0,
        error: Vt,
        transientError: !1,
        httpStatus: L.status,
        refreshed: !1,
        account: y
      }) : {
        token: null,
        expired: !1,
        error: `Falha temporária ao renovar sessão (HTTP ${L.status})`,
        transientError: !0,
        httpStatus: L.status,
        refreshed: !1,
        account: y
      };
    } catch (L) {
      return {
        token: null,
        expired: !1,
        error: L != null && L.message ? String(L.message) : "Erro de rede ao renovar sessão",
        transientError: !0,
        httpStatus: null,
        refreshed: !1,
        account: y
      };
    }
  }
  async function f(N = {}) {
    if (s)
      return s;
    const k = await u();
    p(k);
    const x = Ha(k);
    if (i)
      return {
        token: null,
        expired: !0,
        error: Vt,
        transientError: !1,
        httpStatus: 401,
        refreshed: !1,
        account: x
      };
    if (!k)
      return {
        token: null,
        expired: !1,
        error: null,
        transientError: !1,
        httpStatus: null,
        refreshed: !1,
        account: null
      };
    const y = Xi(k), A = Qa(k), S = Yi(k), E = zn(k), L = Ko(k), U = Math.floor(l() / 1e3), R = L - (U - E), z = typeof N.failedToken == "string" ? N.failedToken.trim() : "";
    if (N.force && z && y && y !== z && R >= n)
      return {
        token: y,
        expired: !1,
        error: null,
        transientError: !1,
        httpStatus: null,
        refreshed: !0,
        account: x
      };
    const O = !!(A && S), P = O && R < n;
    if (!!!(N.force || P))
      return {
        token: y || null,
        expired: !1,
        error: null,
        transientError: !1,
        httpStatus: null,
        refreshed: !1,
        account: x
      };
    if (!O)
      return {
        token: N.force ? null : y || null,
        expired: !1,
        error: null,
        transientError: !1,
        httpStatus: null,
        refreshed: !1,
        account: x
      };
    if (m.has(A))
      return {
        token: null,
        expired: i,
        error: i ? Vt : "Refresh token já utilizado",
        transientError: !i,
        httpStatus: i ? 401 : null,
        refreshed: !1,
        account: x
      };
    if (s)
      return s;
    const j = g(k, A, S).finally(() => {
      s === j && (s = null);
    });
    return s = j, j;
  }
  async function b(N = {}) {
    return (await f(N)).token;
  }
  async function v(N) {
    if (!N || typeof N != "object") return !1;
    const k = typeof N.id == "number" && Number.isFinite(N.id) ? N.id : void 0, x = typeof N.username == "string" && N.username.trim().length > 0 ? N.username.trim() : void 0, y = typeof N.email == "string" && N.email.trim().length > 0 ? N.email.trim() : void 0;
    if (k === void 0 && !x && !y) return !1;
    if (s)
      try {
        await s;
      } catch {
      }
    const A = await u();
    if (!A || typeof A != "object") return !1;
    const S = Ha(A), E = {
      ...(S == null ? void 0 : S.id) !== void 0 ? { id: S.id } : {},
      ...S != null && S.username ? { username: S.username } : {},
      ...S != null && S.email ? { email: S.email } : {},
      ...k !== void 0 ? { id: k } : {},
      ...x ? { username: x } : {},
      ...y ? { email: y } : {},
      updated_at: Math.floor(l() / 1e3)
    };
    if (S && S.id === E.id && S.username === E.username && S.email === E.email)
      return !0;
    const L = {
      ...A,
      account: E
    }, U = await En(t, L);
    return U && (d = L), U;
  }
  async function w() {
    const N = await u();
    return Ha(N);
  }
  async function C(N) {
    var E;
    if (s)
      try {
        await s;
      } catch {
      }
    const k = ((E = await Go(t)) == null ? void 0 : E.data) || {}, x = Math.floor(l() / 1e3), y = {
      ...k.token_data && typeof k.token_data == "object" ? k.token_data : {},
      access_token: N.access_token,
      ...N.refresh_token ? { refresh_token: N.refresh_token } : {},
      ...N.expires_in ? { expires_in: N.expires_in } : {},
      updated_at: x
    }, A = {
      ...k,
      status: "authorized",
      access_token: N.access_token,
      token: N.access_token,
      ...N.client_id ? { client_id: N.client_id } : {},
      ...N.source ? { source: N.source } : {},
      updated_at: x,
      token_data: y
    };
    i = !1, c = null, m.clear();
    const S = await En(t, A);
    return d = A, S;
  }
  function h() {
    s = null, d = null, i = !1, c = null, m.clear();
  }
  function M() {
    return {
      expired: i,
      error: i ? Vt : null,
      inFlight: !!s
    };
  }
  return {
    getAccessToken: b,
    getAccessTokenResult: f,
    saveAccountIdentity: v,
    getSavedAccount: w,
    syncAuthorizedSession: C,
    reset: h,
    getState: M
  };
}
const cn = /* @__PURE__ */ new WeakMap();
function Ct(t, a) {
  if (t && (typeof t == "object" || typeof t == "function")) {
    let e = cn.get(t);
    return e || (e = Wo(t, a), cn.set(t, e)), e;
  }
  return Wo(t, a);
}
function el(t) {
  if (t && (typeof t == "object" || typeof t == "function")) {
    const a = cn.get(t);
    a && a.reset(), cn.delete(t);
  }
}
async function _a(t) {
  return Ct(t).getAccessToken();
}
const tl = "https://api.nexusmind.digital/api/v1/mcp", Xr = "nm_mcp_v1:", al = "nm_mcp_day_v1:", ut = "Sessão expirada. Clique em Conectar conta", Wd = "Sem medição de saúde ainda", Vo = 6, nl = 5, Ja = 100;
function ol() {
  try {
    if (typeof localStorage < "u" && localStorage)
      return localStorage;
  } catch {
  }
  return null;
}
function Pn(t, a) {
  if (!t) return null;
  try {
    const e = t.getItem(a);
    if (!e) return null;
    const n = JSON.parse(e);
    if (n && typeof n == "object" && typeof n.fetched_at == "string" && "data" in n)
      return n;
  } catch {
  }
  return null;
}
function Ho(t, a, e) {
  if (t)
    try {
      t.setItem(a, JSON.stringify(e));
    } catch {
    }
}
function rl(t, a) {
  const e = String(a || "").trim(), n = e.toLowerCase();
  return t === 401 || n.includes("invalid token") || n.includes("unauthorized") || n.includes("token expired") || n.includes("expired token") || n.includes("missing token") || n.includes("invalid_token") ? ut : t === 403 ? "Sem permissão para acessar este recurso na conta NexusMind." : t && t >= 500 ? `Serviço NexusMind temporariamente indisponível (HTTP ${t}).` : e || (t ? `Falha na consulta MCP (HTTP ${t}).` : "Falha ao consultar NexusMind via MCP.");
}
function fa(t, a) {
  if (t === 401) return !0;
  const e = String(a || "").toLowerCase();
  return e.includes("invalid token") || e.includes("unauthorized") || e.includes("token expired") || e.includes("expired token") || e.includes("invalid_token");
}
function Mt(t, a) {
  return typeof a == "boolean" ? a : fo(t);
}
function Qo(t) {
  var r, l;
  const a = String(t || "").trim();
  if (!a)
    return { ok: !1, message: "Resposta vazia do servidor MCP" };
  let e = null;
  try {
    e = JSON.parse(a);
  } catch {
    const s = a.split(/\r?\n/).map((d) => d.trim()).filter((d) => d.startsWith("data:")).map((d) => d.slice(5).trim()).filter((d) => d.length > 0 && d !== "[DONE]");
    for (let d = s.length - 1; d >= 0; d--)
      try {
        e = JSON.parse(s[d]);
        break;
      } catch {
      }
  }
  if (!e || typeof e != "object")
    return { ok: !1, message: "Resposta MCP fora do formato JSON-RPC esperado" };
  if (e.error) {
    const s = String(((r = e.error) == null ? void 0 : r.message) || "Erro JSON-RPC no servidor MCP"), i = Number((l = e.error) == null ? void 0 : l.code) === 401 || fa(null, s);
    return {
      ok: !1,
      message: i ? ut : s,
      isUnauthorized: i
    };
  }
  const n = e.result ?? e;
  if (n && typeof n == "object" && n.isError) {
    const d = (Array.isArray(n.content) ? n.content.map((c) => (c == null ? void 0 : c.text) || "").join(" ").trim() : "") || String(n.message || "Ferramenta MCP retornou erro"), i = fa(null, d);
    return {
      ok: !1,
      message: i ? ut : d,
      isUnauthorized: i
    };
  }
  let o = null;
  if (n && typeof n == "object" && n.structuredContent !== void 0)
    o = n.structuredContent;
  else if (Array.isArray(n == null ? void 0 : n.content)) {
    const s = n.content.find((d) => typeof (d == null ? void 0 : d.text) == "string" && d.text.trim().length > 0);
    if (s)
      try {
        o = JSON.parse(s.text);
      } catch {
        o = s.text;
      }
  } else
    o = n;
  if (o && typeof o == "object") {
    if ("code" in o && typeof o.code == "number" && o.code !== 0) {
      const s = String(o.message || o.error || `Erro código ${o.code}`), d = o.code === 401 || fa(null, s);
      return { ok: !1, message: d ? ut : s, isUnauthorized: d };
    }
    if ("result" in o && o.result && typeof o.result == "object" && "data" in o.result)
      return { ok: !0, data: o.result.data };
    if ("data" in o && o.data !== void 0 && ("code" in o || "message" in o || Object.keys(o).length <= 3))
      return { ok: !0, data: o.data };
  }
  return { ok: !0, data: o };
}
function sl(t, a) {
  const e = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || "").trim()), n = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a || "").trim());
  if (!e || !n) return [];
  const o = Date.UTC(Number(e[1]), Number(e[2]) - 1, Number(e[3])), r = Date.UTC(Number(n[1]), Number(n[2]) - 1, Number(n[3]));
  if (!Number.isFinite(o) || !Number.isFinite(r) || r < o) return [];
  const l = [], s = 864e5, d = 366;
  for (let i = o, c = 0; i <= r && c < d; i += s, c++) {
    const m = new Date(i), u = m.getUTCFullYear(), p = String(m.getUTCMonth() + 1).padStart(2, "0"), g = String(m.getUTCDate()).padStart(2, "0");
    l.push(`${u}-${p}-${g}`);
  }
  return l;
}
function Yr(t = Date.now()) {
  const a = new Date(t);
  return `${a.getFullYear()}-${String(a.getMonth() + 1).padStart(2, "0")}-${String(a.getDate()).padStart(2, "0")}`;
}
async function il(t, a, e) {
  const n = Math.max(1, Math.floor(a || 1)), o = new Array(t.length);
  let r = 0;
  const l = Array.from({ length: Math.min(n, t.length) }, async () => {
    for (; ; ) {
      const s = r++;
      if (s >= t.length) break;
      o[s] = await e(t[s], s);
    }
  });
  return await Promise.all(l), o;
}
function ne(t, a = 0) {
  const e = Number(t);
  return Number.isFinite(e) ? e : a;
}
function ll(t) {
  const a = /* @__PURE__ */ new Map();
  for (const e of t || []) {
    const n = String((e == null ? void 0 : e.model) || "").trim() || "desconhecido";
    let o = a.get(n);
    o || (o = {
      model: n,
      requests: 0,
      input_tokens: 0,
      output_tokens: 0,
      cache_creation_tokens: 0,
      cache_read_tokens: 0,
      total_tokens: 0,
      cost: 0,
      actual_cost: 0
    }, a.set(n, o));
    const r = ne(e == null ? void 0 : e.input_tokens), l = ne(e == null ? void 0 : e.output_tokens), s = ne(e == null ? void 0 : e.cache_read_tokens), d = ne(e == null ? void 0 : e.cache_creation_tokens), i = ne(e == null ? void 0 : e.total_tokens, r + l + s + d), c = ne((e == null ? void 0 : e.total_cost) ?? (e == null ? void 0 : e.cost)), m = ne(e == null ? void 0 : e.actual_cost, c);
    o.requests += 1, o.input_tokens += r, o.output_tokens += l, o.cache_creation_tokens += d, o.cache_read_tokens += s, o.total_tokens += i, o.cost += c, o.actual_cost += m;
  }
  return Array.from(a.values()).sort((e, n) => n.actual_cost !== e.actual_cost ? n.actual_cost - e.actual_cost : n.requests !== e.requests ? n.requests - e.requests : e.model.localeCompare(n.model));
}
function cl(t, a = {}) {
  var n;
  const e = /* @__PURE__ */ new Map();
  for (const o of t || []) {
    const r = o == null ? void 0 : o.group_id, l = typeof r == "number" && Number.isFinite(r) ? r : null, d = String((o == null ? void 0 : o.group_name) || ((n = o == null ? void 0 : o.group) == null ? void 0 : n.name) || "").trim() || (l !== null && a[l] ? a[l] : "") || String((o == null ? void 0 : o.platform) || "").trim() || (l !== null ? `Grupo #${l}` : "Sem grupo"), i = l !== null ? `id:${l}` : `name:${d.toLowerCase()}`;
    let c = e.get(i);
    c || (c = {
      group_id: l,
      group_name: d,
      requests: 0,
      total_tokens: 0,
      cost: 0,
      actual_cost: 0
    }, e.set(i, c));
    const m = ne(o == null ? void 0 : o.input_tokens), u = ne(o == null ? void 0 : o.output_tokens), p = ne(o == null ? void 0 : o.cache_read_tokens), g = ne(o == null ? void 0 : o.cache_creation_tokens), f = ne(o == null ? void 0 : o.total_tokens, m + u + p + g), b = ne((o == null ? void 0 : o.total_cost) ?? (o == null ? void 0 : o.cost)), v = ne(o == null ? void 0 : o.actual_cost, b);
    c.requests += 1, c.total_tokens += f, c.cost += b, c.actual_cost += v;
  }
  return Array.from(e.values()).sort((o, r) => r.actual_cost !== o.actual_cost ? r.actual_cost - o.actual_cost : r.requests !== o.requests ? r.requests - o.requests : o.group_name.localeCompare(r.group_name));
}
function dl(t) {
  const a = {};
  for (const e of t || []) {
    const n = Number(e == null ? void 0 : e.api_key_id);
    if (!Number.isFinite(n) || n <= 0) continue;
    a[n] || (a[n] = { requests: 0, tokens: 0, cost: 0, actual_cost: 0 });
    const o = ne(e == null ? void 0 : e.input_tokens), r = ne(e == null ? void 0 : e.output_tokens), l = ne(e == null ? void 0 : e.total_tokens, o + r), s = ne((e == null ? void 0 : e.total_cost) ?? (e == null ? void 0 : e.cost)), d = ne(e == null ? void 0 : e.actual_cost, s);
    a[n].requests += 1, a[n].tokens += l, a[n].cost += s, a[n].actual_cost += d;
  }
  return a;
}
function ul(t) {
  return `amostra das últimas ${Math.max(0, Math.floor(t))} requisições`;
}
function Ca(t) {
  const a = {};
  for (const [e, n] of Object.entries(t))
    n == null || n === "" || (a[e] = n);
  return a;
}
function Xt(t, a) {
  const e = (a.mcpUrl || tl).replace(/\/+$/, ""), n = a.storage !== void 0 ? a.storage : ol(), o = a.timeoutMs ?? 15e3, r = a.userAgent ?? "BuzzDesktop/2.3", l = a.now ?? (() => Date.now()), s = a.sessionManager ?? Ct(t);
  let d = 1;
  const i = async () => {
    var u;
    const m = await a.getToken();
    if (typeof m == "string" && m.trim().length > 0)
      return m.trim();
    if ((u = t == null ? void 0 : t.host) != null && u.readFile) {
      const p = await s.getAccessToken().catch(() => null);
      if (typeof p == "string" && p.trim().length > 0)
        return p.trim();
    }
    return "";
  };
  async function c(m, u = {}, p = {}) {
    var h, M;
    const g = `mcp:${m}`, f = p.cacheKey ? `${Xr}${p.cacheKey}` : null, b = f && !p.bypassCache ? Pn(n, f) : null, v = (N, k) => {
      const x = rl(N, k), y = fa(N, k);
      return !y && b ? {
        status: "stale",
        data: b.data,
        fetched_at: b.fetched_at,
        source: "cache",
        route: g,
        error: { http_status: N, message: x }
      } : {
        status: "error",
        data: null,
        fetched_at: null,
        source: "none",
        route: g,
        error: { http_status: y ? 401 : N, message: x }
      };
    };
    if (!((h = t == null ? void 0 : t.host) != null && h.request))
      return v(null, "ctx.host.request indisponível neste runtime");
    const w = async (N) => {
      const k = d++;
      return t.host.request({
        url: e,
        method: "POST",
        headers: {
          Authorization: `Bearer ${N}`,
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          "User-Agent": r
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: k,
          method: "tools/call",
          params: {
            name: m,
            arguments: u
          }
        }),
        timeoutMs: o
      });
    };
    let C = await i();
    if (!C)
      return v(401, ut);
    try {
      let N = !1, k = await w(C);
      if (((E) => {
        if (E.status === 401) return !0;
        if (E.status >= 200 && E.status < 300) {
          const L = Qo(E.body);
          if (!L.ok && L.isUnauthorized) return !0;
        }
        return !1;
      })(k) && !N)
        if (N = !0, a.refreshToken) {
          const E = await a.refreshToken(C).catch(() => null);
          if (typeof E == "string" && E.trim().length > 0 && E.trim() !== C)
            C = E.trim(), k = await w(C);
          else
            return v(401, ut);
        } else {
          const E = await s.getAccessTokenResult({ force: !0, failedToken: C }).catch(() => null);
          if (E != null && E.expired)
            return v(401, ut);
          if (E != null && E.transientError)
            return v(
              E.httpStatus,
              E.error || "Falha temporária ao renovar sessão"
            );
          if (E != null && E.token && E.token !== C)
            C = E.token, k = await w(C);
          else
            return v(401, ut);
        }
      if (k.status === 401)
        return v(401, ut);
      if (k.status < 200 || k.status >= 300) {
        let E = `HTTP ${k.status}`;
        try {
          const L = k.body ? JSON.parse(k.body) : null;
          E = ((M = L == null ? void 0 : L.error) == null ? void 0 : M.message) || (L == null ? void 0 : L.message) || (L == null ? void 0 : L.error) || E;
        } catch {
        }
        return v(k.status, String(E));
      }
      const y = Qo(k.body);
      if (!y.ok)
        return v(y.isUnauthorized ? 401 : k.status, y.message);
      const A = p.transform ? p.transform(y.data) : y.data, S = new Date(l()).toISOString();
      return f && Ho(n, f, { fetched_at: S, data: A, route: g }), p.isEmpty && p.isEmpty(A) ? {
        status: "empty",
        data: A,
        fetched_at: S,
        source: "mcp",
        route: g
      } : {
        status: "live",
        data: A,
        fetched_at: S,
        source: "mcp",
        route: g
      };
    } catch (N) {
      return v(null, N != null && N.message ? String(N.message) : "Erro de rede ao consultar MCP");
    }
  }
  return {
    mcpUrl: e,
    callTool: c,
    /** 1. user_get_profile (saldo e dados da conta) */
    getProfile: async (m) => {
      const u = await c("user_get_profile", {}, {
        cacheKey: "user_profile",
        bypassCache: m == null ? void 0 : m.bypassCache,
        transform: (p) => {
          const g = p != null && p.user && typeof p.user == "object" ? p.user : p || {};
          return {
            id: typeof g.id == "number" ? g.id : void 0,
            username: g.username || g.name || void 0,
            email: g.email || void 0,
            balance: typeof g.balance == "number" ? g.balance : void 0,
            role: g.role || void 0,
            status: g.status || void 0,
            allowed_groups: Array.isArray(g.allowed_groups) ? g.allowed_groups : void 0,
            concurrency: typeof g.concurrency == "number" ? g.concurrency : void 0
          };
        }
      });
      return u.status === "live" && u.data && s.saveAccountIdentity(u.data).catch(() => {
      }), u;
    },
    /** 2. user_get_dashboard (totais de hoje e acumulados) */
    getDashboard: (m) => c("user_get_dashboard", {}, {
      cacheKey: "user_dashboard",
      bypassCache: m == null ? void 0 : m.bypassCache,
      transform: (u) => {
        const p = u && typeof u == "object" ? u : {};
        return {
          total_api_keys: ne(p.total_api_keys),
          active_api_keys: ne(p.active_api_keys),
          total_requests: ne(p.total_requests),
          total_input_tokens: ne(p.total_input_tokens),
          total_output_tokens: ne(p.total_output_tokens),
          total_cache_creation_tokens: ne(p.total_cache_creation_tokens),
          total_cache_read_tokens: ne(p.total_cache_read_tokens),
          total_cache_tokens: ne(p.total_cache_tokens),
          total_tokens: ne(p.total_tokens),
          total_cost: ne(p.total_cost),
          total_actual_cost: ne(p.total_actual_cost, ne(p.total_cost)),
          today_requests: ne(p.today_requests),
          today_input_tokens: ne(p.today_input_tokens),
          today_output_tokens: ne(p.today_output_tokens),
          today_cache_creation_tokens: ne(p.today_cache_creation_tokens),
          today_cache_read_tokens: ne(p.today_cache_read_tokens),
          today_cache_tokens: ne(p.today_cache_tokens),
          today_tokens: ne(p.today_tokens),
          today_cost: ne(p.today_cost),
          today_actual_cost: ne(p.today_actual_cost, ne(p.today_cost)),
          average_duration_ms: ne(p.average_duration_ms),
          rpm: ne(p.rpm),
          tpm: ne(p.tpm)
        };
      }
    }),
    /** 3. user_get_usage_stats (totais agregados para um intervalo start_date..end_date) */
    getUsageStats: (m = {}, u) => {
      const p = Ca({
        api_key_id: m.api_key_id,
        group_id: m.group_id,
        model: m.model,
        start_date: m.start_date,
        end_date: m.end_date,
        timezone: m.timezone,
        period: m.period,
        stream: m.stream
      }), g = JSON.stringify(p);
      return c(
        "user_get_usage_stats",
        Object.keys(p).length > 0 ? { query: p } : {},
        {
          cacheKey: `usage_stats:${g}`,
          bypassCache: u == null ? void 0 : u.bypassCache,
          transform: (f) => {
            const b = f && typeof f == "object" ? f : {}, v = ne(b.total_cost ?? b.cost), w = ne(b.total_actual_cost ?? b.actual_cost, v);
            return {
              ...b,
              total_requests: ne(b.total_requests ?? b.requests),
              total_input_tokens: ne(b.total_input_tokens ?? b.input_tokens),
              total_output_tokens: ne(b.total_output_tokens ?? b.output_tokens),
              total_cache_tokens: ne(b.total_cache_tokens ?? b.cache_tokens),
              total_tokens: ne(b.total_tokens ?? b.tokens),
              total_cost: v,
              total_actual_cost: w,
              average_duration_ms: ne(b.average_duration_ms ?? b.avg_duration_ms)
            };
          },
          isEmpty: (f) => ne(f.total_requests) === 0 && ne(f.total_tokens) === 0 && ne(f.total_actual_cost) === 0
        }
      );
    },
    /** 4. user_list_usage (página única de logs de uso) */
    listUsage: (m = {}, u) => {
      const p = Math.min(Ja, Math.max(1, Number(m.page_size || 100))), g = Ca({
        page: m.page ?? 1,
        page_size: p,
        api_key_id: m.api_key_id,
        group_id: m.group_id,
        model: m.model,
        start_date: m.start_date,
        end_date: m.end_date,
        timezone: m.timezone,
        period: m.period,
        stream: m.stream
      });
      return c(
        "user_list_usage",
        { query: g },
        {
          cacheKey: `usage_list:${JSON.stringify(g)}`,
          bypassCache: u == null ? void 0 : u.bypassCache,
          transform: (f) => {
            const b = Array.isArray(f) ? f : Array.isArray(f == null ? void 0 : f.items) ? f.items : Array.isArray(f == null ? void 0 : f.data) ? f.data : [], v = ne(f == null ? void 0 : f.total, b.length), w = ne(f == null ? void 0 : f.page_size, p) || p;
            return {
              items: b,
              total: v,
              page: ne(f == null ? void 0 : f.page, Number(m.page || 1)),
              page_size: w,
              pages: (f == null ? void 0 : f.pages) !== void 0 ? ne(f.pages) : Math.max(1, Math.ceil(v / w))
            };
          },
          isEmpty: (f) => !Array.isArray(f.items) || f.items.length === 0
        }
      );
    },
    /** 5. user_list_api_keys */
    listApiKeys: (m = {}, u) => {
      const p = Math.min(Ja, Math.max(1, Number(m.page_size || 100))), g = Ca({
        page: m.page ?? 1,
        page_size: p,
        search: m.search,
        status: m.status,
        group_id: m.group_id
      });
      return c(
        "user_list_api_keys",
        { query: g },
        {
          cacheKey: `api_keys:${JSON.stringify(g)}`,
          bypassCache: u == null ? void 0 : u.bypassCache,
          transform: (f) => {
            const b = Array.isArray(f) ? f : Array.isArray(f == null ? void 0 : f.items) ? f.items : Array.isArray(f == null ? void 0 : f.keys) ? f.keys : Array.isArray(f == null ? void 0 : f.data) ? f.data : [], v = ne(f == null ? void 0 : f.total, b.length), w = ne(f == null ? void 0 : f.page_size, p) || p;
            return {
              items: b,
              total: v,
              page: ne(f == null ? void 0 : f.page, Number(m.page || 1)),
              page_size: w,
              pages: (f == null ? void 0 : f.pages) !== void 0 ? ne(f.pages) : Math.max(1, Math.ceil(v / w))
            };
          },
          isEmpty: (f) => !Array.isArray(f.items) || f.items.length === 0
        }
      );
    },
    /** 6. user_list_groups */
    listGroups: (m) => c("user_list_groups", {}, {
      cacheKey: "user_groups",
      bypassCache: m == null ? void 0 : m.bypassCache,
      transform: (u) => Array.isArray(u) ? u : Array.isArray(u == null ? void 0 : u.groups) ? u.groups : Array.isArray(u == null ? void 0 : u.items) ? u.items : Array.isArray(u == null ? void 0 : u.data) ? u.data : [],
      isEmpty: (u) => !Array.isArray(u) || u.length === 0
    }),
    /** 7. user_get_platform_quotas */
    getPlatformQuotas: (m) => c("user_get_platform_quotas", {}, {
      cacheKey: "platform_quotas",
      bypassCache: m == null ? void 0 : m.bypassCache,
      transform: (u) => {
        if (Array.isArray(u)) return { platform_quotas: u, quotas: u };
        const p = u && typeof u == "object" ? u : {}, g = Array.isArray(p.platform_quotas) ? p.platform_quotas : Array.isArray(p.quotas) ? p.quotas : Array.isArray(p.items) ? p.items : [];
        return { ...p, platform_quotas: g };
      }
    }),
    /**
     * Curva diária de 7 ou 30 dias usando `user_get_usage_stats` (1 chamada por dia),
     * concorrência máxima de 6 em paralelo e cache permanente em localStorage por dia fechado.
     */
    fetchDailyUsageCurve: async (m) => {
      const u = "mcp:user_get_usage_stats(daily_curve)", p = sl(m.start_date, m.end_date);
      if (p.length === 0)
        return {
          status: "empty",
          data: {
            trend: [],
            start_date: m.start_date,
            end_date: m.end_date,
            granularity: "day"
          },
          fetched_at: new Date(l()).toISOString(),
          source: "mcp",
          route: u
        };
      const g = m.todayDateKey || Yr(l()), f = Math.min(
        Vo,
        Math.max(1, Number(m.concurrency ?? Vo))
      ), b = [
        m.api_key_id ? `k${m.api_key_id}` : "",
        m.group_id ? `g${m.group_id}` : "",
        m.model ? `m${m.model}` : "",
        m.timezone ? `tz${m.timezone}` : ""
      ].filter(Boolean).join("|");
      let v = null, w = !1, C = !1, h = null, M = null;
      const N = await il(p, f, async (E) => {
        var j, K;
        const L = E < g, U = `${al}${b ? `${b}:` : ""}${E}`;
        if (L && !m.bypassCache) {
          const V = Pn(n, U);
          if (V != null && V.data)
            return C = !0, (!M || V.fetched_at > M) && (M = V.fetched_at), { ok: !0, point: V.data };
        }
        if (v)
          return { ok: !1, error: v };
        const R = Ca({
          start_date: E,
          end_date: E,
          timezone: m.timezone,
          api_key_id: m.api_key_id,
          group_id: m.group_id,
          model: m.model
        }), z = await c("user_get_usage_stats", { query: R }, {
          bypassCache: !0
        });
        if (z.status === "error") {
          if (((j = z.error) == null ? void 0 : j.http_status) === 401 ? v = z.error : !h && z.error && (h = z.error), ((K = z.error) == null ? void 0 : K.http_status) !== 401) {
            const V = Pn(n, U);
            if (V != null && V.data)
              return C = !0, { ok: !0, point: V.data };
          }
          return { ok: !1, error: z.error || { http_status: null, message: "Erro ao consultar dia" } };
        }
        const O = z.data || {}, P = {
          date: E,
          requests: ne(O.total_requests),
          input_tokens: ne(O.total_input_tokens),
          output_tokens: ne(O.total_output_tokens),
          cache_creation_tokens: ne(O.total_cache_creation_tokens),
          cache_read_tokens: ne(O.total_cache_read_tokens, ne(O.total_cache_tokens)),
          total_tokens: ne(O.total_tokens),
          cost: ne(O.total_cost),
          actual_cost: ne(O.total_actual_cost, ne(O.total_cost))
        }, te = z.fetched_at || new Date(l()).toISOString();
        return w = !0, (!M || te > M) && (M = te), Ho(n, U, {
          fetched_at: te,
          data: P,
          route: u
        }), { ok: !0, point: P };
      });
      if (v)
        return {
          status: "error",
          data: null,
          fetched_at: null,
          source: "none",
          route: u,
          error: v
        };
      const k = [];
      let x = 0;
      for (const E of N)
        E.ok ? k.push(E.point) : x += 1;
      if (k.length === 0)
        return {
          status: "error",
          data: null,
          fetched_at: null,
          source: "none",
          route: u,
          error: h || { http_status: null, message: "Não foi possível carregar a curva de uso via MCP." }
        };
      const y = {
        trend: k,
        start_date: m.start_date,
        end_date: m.end_date,
        granularity: "day"
      }, A = k.some((E) => E.requests > 0 || E.total_tokens > 0 || E.actual_cost > 0), S = M || new Date(l()).toISOString();
      return x > 0 && !w ? {
        status: "stale",
        data: y,
        fetched_at: S,
        source: "cache",
        route: u,
        error: h || void 0
      } : {
        status: A ? "live" : "empty",
        data: y,
        fetched_at: S,
        source: w ? "mcp" : C ? "cache" : "mcp",
        route: u,
        ...h && x > 0 ? { error: h } : {}
      };
    },
    /**
     * Pagina `user_list_usage` até `maxPages` páginas e agrega por modelo, grupo, chave e agente.
     * Quando truncado pelo limite de páginas, expõe `notice: "amostra das últimas N requisições"`.
     */
    fetchPaginatedUsageLogs: async (m = {}, u = {}) => {
      var y, A, S, E;
      const p = "mcp:user_list_usage(paginated)", g = Math.min(Ja, Math.max(1, Number(m.pageSize ?? Ja))), f = Math.max(1, Number(m.maxPages ?? nl)), b = [];
      let v = 0, w = 0, C = !1, h = null, M = !1;
      for (let L = 1; L <= f; L++) {
        const U = await c(
          "user_list_usage",
          {
            query: Ca({
              page: L,
              page_size: g,
              start_date: m.start_date,
              end_date: m.end_date,
              timezone: m.timezone,
              period: m.period,
              api_key_id: m.api_key_id,
              group_id: m.group_id,
              model: m.model,
              stream: m.stream
            })
          },
          {
            cacheKey: `usage_list_p${L}_${g}_${m.start_date || ""}_${m.end_date || ""}_${m.model || ""}_${m.api_key_id || ""}_${m.group_id || ""}`,
            bypassCache: m.bypassCache,
            transform: (O) => {
              const P = Array.isArray(O) ? O : Array.isArray(O == null ? void 0 : O.items) ? O.items : Array.isArray(O == null ? void 0 : O.data) ? O.data : [], te = ne(O == null ? void 0 : O.total, P.length), j = ne(O == null ? void 0 : O.page_size, g) || g;
              return {
                items: P,
                total: te,
                page: ne(O == null ? void 0 : O.page, L),
                page_size: j,
                pages: (O == null ? void 0 : O.pages) !== void 0 ? ne(O.pages) : Math.max(1, Math.ceil(te / j))
              };
            }
          }
        );
        if (U.status === "error") {
          if (L === 1 || ((y = U.error) == null ? void 0 : y.http_status) === 401)
            return {
              status: "error",
              data: null,
              fetched_at: null,
              source: "none",
              route: p,
              error: U.error
            };
          C = !0;
          break;
        }
        U.status === "stale" && (M = !0), U.fetched_at && (h = U.fetched_at);
        const R = Array.isArray((A = U.data) == null ? void 0 : A.items) ? U.data.items : [];
        b.push(...R), w = L, typeof ((S = U.data) == null ? void 0 : S.total) == "number" && U.data.total > v && (v = U.data.total);
        const z = typeof ((E = U.data) == null ? void 0 : E.pages) == "number" && U.data.pages > 0 ? U.data.pages : v > 0 ? Math.ceil(v / g) : null;
        if (R.length < g || z !== null && L >= z)
          break;
        L === f && (v > b.length || z !== null && z > f || R.length === g) && (C = !0);
      }
      const N = Math.max(v, b.length);
      N > b.length && (C = !0);
      const k = {
        items: b,
        total: N,
        pagesFetched: w,
        maxPages: f,
        pageSize: g,
        truncated: C,
        sampleSize: b.length,
        notice: C && b.length > 0 ? ul(b.length) : null,
        byModel: ll(b),
        byGroup: cl(b, u),
        byApiKey: dl(b),
        byAgent: hn(b)
      }, x = h || new Date(l()).toISOString();
      return b.length === 0 ? {
        status: "empty",
        data: k,
        fetched_at: x,
        source: M ? "cache" : "mcp",
        route: p
      } : {
        status: M ? "stale" : "live",
        data: k,
        fetched_at: x,
        source: M ? "cache" : "mcp",
        route: p
      };
    }
  };
}
function Jo(t) {
  const a = String(t || "").trim().toLowerCase();
  return a ? a.includes("openai") ? "OpenAI" : a.includes("anthropic") || a.includes("claude") ? "Claude" : a.includes("antigravity") ? "Antigravity" : a.includes("gemini") ? "Gemini" : a.includes("grok") ? "Grok" : t.replace(/^nexusmind_/, "") : "Roteador local";
}
function ml(t) {
  if (t.length === 0) return null;
  const a = [...t].sort((e, n) => e - n);
  return a[Math.floor(a.length / 2)];
}
async function pl(t, a = {}) {
  const e = a.now ?? (() => Date.now()), n = "local:router-telemetry", o = /* @__PURE__ */ new Map();
  try {
    const s = await La(t), d = Array.isArray(s == null ? void 0 : s.recent_events) ? s.recent_events : [];
    for (const i of d) {
      const c = String(i.provider || "nexusmind_router").trim() || "nexusmind_router";
      let m = o.get(c);
      m || (m = {
        id: c,
        label: Jo(c),
        ok: 0,
        total: 0,
        latencies: [],
        source: "local_router"
      }, o.set(c, m)), m.total += 1, Number(i.status) >= 200 && Number(i.status) < 300 && (m.ok += 1);
      const u = Number(i.latency_ms);
      Number.isFinite(u) && u > 0 && m.latencies.push(u);
    }
  } catch {
  }
  try {
    const s = a.qualityBench ?? pa();
    for (const d of Object.values(s || {})) {
      if (!d || typeof d != "object") continue;
      const i = String(d.group || "quality_bench").trim() || "quality_bench";
      let c = o.get(i);
      c || (c = {
        id: i,
        label: Jo(i),
        ok: 0,
        total: 0,
        latencies: [],
        source: "quality_bench"
      }, o.set(i, c)), c.total += 1, d.online && d.toolCallOk !== !1 && (c.ok += 1), typeof d.latencyMs == "number" && Number.isFinite(d.latencyMs) && d.latencyMs > 0 && c.latencies.push(d.latencyMs);
    }
  } catch {
  }
  const r = Array.from(o.values()).filter((s) => s.total > 0).map((s) => ({
    id: s.id,
    label: s.label,
    availabilityPct: Math.round(s.ok / s.total * 1e3) / 10,
    p50Ms: ml(s.latencies),
    requests: s.total,
    source: s.source
  })).sort((s, d) => d.requests - s.requests), l = new Date(e()).toISOString();
  return r.length === 0 ? {
    status: "empty",
    data: [],
    fetched_at: l,
    source: "none",
    route: n
  } : {
    status: "live",
    data: r,
    fetched_at: l,
    source: "mcp",
    route: n
  };
}
function fl(t, a) {
  var e, n;
  if (!a) return null;
  try {
    const o = t == null ? void 0 : t.agents, r = Array.isArray((n = (e = o == null ? void 0 : o.snapshot) == null ? void 0 : e.call(o)) == null ? void 0 : n.agents) ? o.snapshot().agents : [], l = String(a.pubkey || "").trim().toLowerCase(), s = String(a.agentKey || "").trim(), d = String(a.name || "").trim().toLowerCase(), i = (s ? r.find((g) => String((g == null ? void 0 : g.key) || "") === s) : null) || (l ? r.find((g) => String((g == null ? void 0 : g.pubkey) || "").toLowerCase() === l) : null) || (d ? r.find((g) => String((g == null ? void 0 : g.name) || "").toLowerCase() === d) : null) || null;
    if (!i) return null;
    const m = (typeof (o == null ? void 0 : o.types) == "function" ? o.types() : []).find((g) => String((g == null ? void 0 : g.key) || "") === String(i.type || "")), u = Array.isArray(m == null ? void 0 : m.tabs) ? m.tabs : [], p = u.find((g) => (g == null ? void 0 : g.role) === "activity" && typeof (g == null ? void 0 : g.component) == "function") || u.find(
      (g) => typeof (g == null ? void 0 : g.component) == "function" && /activity|transcript/i.test(String((g == null ? void 0 : g.id) || (g == null ? void 0 : g.title) || ""))
    ) || null;
    return p != null && p.component ? { rawAgent: i, ActivityTabComponent: p.component } : null;
  } catch {
    return null;
  }
}
function gl(t) {
  const a = t.react, e = a.createElement, n = typeof (a == null ? void 0 : a.Component) == "function" ? class extends a.Component {
    constructor(r) {
      super(r), this.state = { error: null };
    }
    static getDerivedStateFromError(r) {
      return { error: r instanceof Error ? r.message : String(r || "Erro ao renderizar Transcript") };
    }
    componentDidUpdate(r) {
      r.resetKey !== this.props.resetKey && this.state.error && this.setState({ error: null });
    }
    render() {
      return this.state.error ? e(
        "div",
        { style: { padding: "16px", display: "flex", flexDirection: "column", gap: "8px", fontSize: "12px" } },
        e("div", { style: { fontWeight: 600, color: "var(--nm-danger)" } }, "Não foi possível renderizar o Transcript nativo aqui."),
        e("div", { className: "nm-mono", style: { fontSize: "11px", color: "var(--nm-muted)" } }, this.state.error)
      ) : this.props.children;
    }
  } : ({ children: o }) => o ?? null;
  return function({
    target: r,
    onClose: l
  }) {
    var v, w;
    a.useEffect(() => {
      if (!r) return;
      const C = (h) => {
        h.key === "Escape" && l();
      };
      return window.addEventListener("keydown", C), () => window.removeEventListener("keydown", C);
    }, [r, l]);
    const s = a.useMemo(
      () => fl(t, r),
      [r == null ? void 0 : r.agentKey, r == null ? void 0 : r.pubkey, r == null ? void 0 : r.name, r == null ? void 0 : r.opening]
    ), d = a.useCallback(() => {
    }, []), i = a.useCallback(async () => {
    }, []), c = a.useMemo(() => {
      if (r != null && r.channelId)
        return {
          channelId: r.channelId,
          ...r.rootId ? { rootId: r.rootId } : {}
        };
    }, [r == null ? void 0 : r.channelId, r == null ? void 0 : r.rootId]), m = a.useMemo(() => {
      if (r != null && r.channelId)
        return { opening: r.opening, done: d };
    }, [r == null ? void 0 : r.channelId, r == null ? void 0 : r.opening, d]);
    if (!r) return null;
    const u = (s == null ? void 0 : s.rawAgent) || null, p = (s == null ? void 0 : s.ActivityTabComponent) || null, g = (u == null ? void 0 : u.name) || r.name || r.agentKey || "Agente", f = (v = u == null ? void 0 : u.config) != null && v.model ? `${((w = u == null ? void 0 : u.config) == null ? void 0 : w.provider) || "goose"} / ${u.config.model}` : "", b = `${(u == null ? void 0 : u.key) || r.agentKey || ""}:${r.channelId || ""}:${r.opening}`;
    return e(
      "div",
      {
        "data-nm-activity-drawer": "true",
        onClick: (C) => {
          C.target === C.currentTarget && l();
        },
        style: {
          position: "fixed",
          inset: 0,
          zIndex: 60,
          background: "rgba(0, 0, 0, 0.45)",
          display: "flex",
          justifyContent: "flex-end"
        }
      },
      e(
        "aside",
        {
          role: "complementary",
          "aria-label": `Atividade de ${g}`,
          style: {
            width: "min(560px, 95vw)",
            height: "100%",
            background: "var(--nm-card)",
            borderLeft: "1px solid var(--nm-border)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden"
          }
        },
        e(
          "style",
          null,
          `
            [data-nm-activity-body="true"] > div { min-height: 100%; }
            [data-nm-activity-body="true"] section[aria-label] {
              position: absolute;
              inset: 0;
              z-index: 5;
              display: flex;
              flex-direction: column;
              min-height: 0;
              height: 100%;
              overflow: hidden;
              background: var(--nm-card);
            }
          `
        ),
        e(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "12px 16px",
              borderBottom: "1px solid var(--nm-border)",
              flexShrink: 0
            }
          },
          u != null && u.picture ? e("img", {
            src: u.picture,
            alt: g,
            style: {
              width: "28px",
              height: "28px",
              objectFit: "contain",
              display: "block",
              flexShrink: 0
            }
          }) : e(
            "span",
            {
              style: {
                width: "28px",
                textAlign: "center",
                fontSize: "12px",
                fontWeight: 600,
                color: "var(--text-secondary, var(--nm-fg-secondary))",
                flexShrink: 0
              }
            },
            g.slice(0, 2).toUpperCase()
          ),
          e(
            "div",
            { style: { flex: 1, minWidth: 0 } },
            e("div", { style: { fontWeight: 600, fontSize: "13px", color: "var(--nm-fg)" } }, `Atividade de ${g}`),
            f && e("div", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, f)
          ),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              onClick: l,
              "aria-label": "Fechar atividade",
              style: { padding: "4px 9px", fontSize: "12px" }
            },
            "×"
          )
        ),
        e(
          "div",
          {
            "data-nm-activity-body": "true",
            style: {
              position: "relative",
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              padding: "14px 16px",
              display: "flex",
              flexDirection: "column"
            }
          },
          p && u ? e(
            n,
            { resetKey: b },
            e(p, {
              key: `${u.key}:${r.channelId || ""}:${r.rootId || ""}`,
              agent: u,
              conversation: c,
              initialTranscript: m,
              close: l,
              save: i
            })
          ) : e(
            "div",
            { className: "nm-surface", style: { padding: "14px", fontSize: "12px", color: "var(--nm-muted)" } },
            `Aba nativa de atividade indisponível para ${g} neste dispositivo.`
          )
        )
      )
    );
  };
}
function Ln(t) {
  const a = String(t || "").toLowerCase();
  return a.includes(":free") || a.includes("-free") || a.endsWith("free");
}
function tn(t) {
  return String(t || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function Zr(t) {
  const a = new Date(t);
  return `${a.getUTCFullYear()}-${String(a.getUTCMonth() + 1).padStart(2, "0")}-${String(a.getUTCDate()).padStart(2, "0")}`;
}
function hl(t, a) {
  const e = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (!e) return t;
  const n = Date.UTC(Number(e[1]), Number(e[2]) - 1, Number(e[3]));
  return Zr(n + a * 864e5);
}
const yl = 5 * 60 * 1e3;
function vl(t, a, e, n, o, r, l) {
  var d, i;
  if (!t) return null;
  const s = [];
  for (let c = 1; c <= o; c++) {
    const m = `${Xr}usage_list_p${c}_${n}_${a}_${e}___`;
    let u = null;
    try {
      u = t.getItem(m);
    } catch {
      return null;
    }
    if (!u)
      return c === 1 ? null : s;
    try {
      const p = JSON.parse(u), g = Date.parse((p == null ? void 0 : p.fetched_at) || "");
      if (!Number.isFinite(g) || Math.abs(r - g) > l)
        return null;
      const f = Array.isArray((d = p == null ? void 0 : p.data) == null ? void 0 : d.items) ? p.data.items : [];
      s.push(...f);
      const b = typeof ((i = p == null ? void 0 : p.data) == null ? void 0 : i.pages) == "number" ? p.data.pages : null;
      if (f.length < n || b !== null && c >= b)
        break;
    } catch {
      return null;
    }
  }
  return s;
}
async function bl(t, a) {
  var n;
  const e = String(a.token || "").trim();
  if (!e || e === "connected") return {};
  if (!Mt(e, a.preferMcp)) return {};
  try {
    const o = a.nowMs ?? Date.now(), r = Zr(o), l = hl(r, -29), s = a.maxPages ?? 5, d = 100, i = a.storage !== void 0 ? a.storage : typeof localStorage < "u" && localStorage ? localStorage : null, c = vl(
      i,
      l,
      r,
      d,
      s,
      o,
      a.cacheTtlMs ?? yl
    );
    if (c !== null)
      return c.length > 0 ? Yo(c) : {};
    const u = await Xt(t, {
      getToken: () => e,
      storage: i,
      now: () => o,
      userAgent: "BuzzDesktop/3.0"
    }).fetchPaginatedUsageLogs({
      start_date: l,
      end_date: r,
      maxPages: s,
      pageSize: d
    }), p = Array.isArray((n = u.data) == null ? void 0 : n.items) ? u.data.items : [];
    return p.length > 0 ? Yo(p) : {};
  } catch {
    return {};
  }
}
function xl(t) {
  const a = String(t || "").trim();
  if (!a) return "AG";
  const e = a.split(/\s+/).filter(Boolean);
  return e.length >= 2 ? `${e[0].charAt(0)}${e[1].charAt(0)}`.toUpperCase() : a.slice(0, 2).toUpperCase();
}
function Xo(t) {
  return typeof t != "number" || !Number.isFinite(t) || t <= 0 ? "—" : `US$ ${t.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}
function kl(t) {
  return typeof t != "number" || !Number.isFinite(t) || t <= 0 ? "—" : Math.trunc(t).toLocaleString("pt-BR");
}
function wl(t, a = Date.now()) {
  if (!t) return "—";
  const e = Date.parse(t);
  if (!Number.isFinite(e)) return "—";
  const n = Math.max(0, Math.floor((a - e) / 1e3));
  if (n < 60) return "agora";
  const o = Math.floor(n / 60);
  if (o < 60) return `há ${o} min`;
  const r = Math.floor(o / 60);
  if (r < 24) return `há ${r} h`;
  const l = Math.floor(r / 24);
  return l === 1 ? "há 1 dia" : `há ${l} dias`;
}
function Yo(t) {
  const a = {};
  for (const e of t || []) {
    if (!e || typeof e != "object") continue;
    const n = Qr(e.session_id);
    if (!n || n === Ot) continue;
    const o = tn(n);
    if (!o) continue;
    a[o] || (a[o] = { cost30dUsd: 0, requests30d: 0, lastUsedAt: null });
    const r = a[o];
    r.requests30d += 1;
    const l = e.actual_cost ?? e.total_cost, s = typeof l == "number" && Number.isFinite(l) && l > 0 ? l : 0;
    if (r.cost30dUsd += s, typeof e.created_at == "string" && e.created_at.trim()) {
      const d = Date.parse(e.created_at), i = r.lastUsedAt ? Date.parse(r.lastUsedAt) : NaN;
      Number.isFinite(d) && (!Number.isFinite(i) || d > i) && (r.lastUsedAt = e.created_at);
    }
  }
  return a;
}
function Sl(t, a) {
  if (!a || typeof a != "object")
    return { cost30dUsd: 0, requests30d: 0, lastUsedAt: null };
  const e = /* @__PURE__ */ new Set(), n = tn(t.key), o = tn(t.name);
  t.key && e.add(t.key), n && e.add(n), o && e.add(o);
  for (const r of [n, o])
    r && (r.startsWith("orgfy-") && e.add(r.slice(6)), r.startsWith("agent-") && e.add(r.slice(6)));
  for (const r of e) {
    const l = a[r];
    if (l) return l;
  }
  for (const [r, l] of Object.entries(a)) {
    const s = tn(r);
    if (s && e.has(s)) return l;
  }
  return { cost30dUsd: 0, requests30d: 0, lastUsedAt: null };
}
function Xa(t) {
  var a, e;
  try {
    const n = ((e = (a = t == null ? void 0 : t.agents) == null ? void 0 : a.snapshot) == null ? void 0 : e.call(a)) || {}, o = new Set(
      Array.isArray(n.running) ? n.running.map((s) => String((s == null ? void 0 : s.key) || "")) : []
    ), r = /* @__PURE__ */ new Set(), l = [];
    for (const s of [n.agents, n.running])
      if (Array.isArray(s))
        for (const d of s) {
          const i = String((d == null ? void 0 : d.key) || "").trim();
          if (!i || r.has(i)) continue;
          r.add(i);
          const c = d != null && d.config && typeof d.config == "object" ? d.config : {}, m = String((d == null ? void 0 : d.name) || (c == null ? void 0 : c.name) || i).trim() || i, u = typeof (d == null ? void 0 : d.picture) == "string" && d.picture.trim() ? d.picture.trim() : void 0;
          l.push({
            key: i,
            pubkey: typeof (d == null ? void 0 : d.pubkey) == "string" ? d.pubkey : void 0,
            name: m,
            picture: u,
            running: o.has(i) || (d == null ? void 0 : d.status) === "running",
            provider: String((c == null ? void 0 : c.provider) || "padrão"),
            model: String((c == null ? void 0 : c.model) || "padrão"),
            harness: String((c == null ? void 0 : c.harness) || "goose"),
            config: c
          });
        }
    return l.sort((s, d) => s.running !== d.running ? s.running ? -1 : 1 : s.name.localeCompare(d.name, "pt-BR"));
  } catch {
    return [];
  }
}
function _l(t, a) {
  const e = t.react, n = e.createElement, o = gl(t);
  return function({
    models: l,
    disabledModels: s,
    modelTests: d,
    onNotify: i,
    vipPolicy: c,
    onToggleVipAgent: m,
    onFailoverAgent: u,
    agentUsageBySlug: p,
    renderModelMark: g,
    hostUI: f,
    nowMs: b
  }) {
    const [v, w] = e.useState(() => Xa(t)), [C, h] = e.useState(""), [M, N] = e.useState(!1), [k, x] = e.useState(null), [y, A] = e.useState({}), [S, E] = e.useState(null), [L, U] = e.useState(null), [R, z] = e.useState(!1), O = e.useCallback(() => {
      w(Xa(t));
    }, []);
    e.useEffect(() => {
      O();
      const J = t == null ? void 0 : t.agents;
      if (typeof (J == null ? void 0 : J.subscribe) == "function")
        try {
          const q = J.subscribe(() => {
            O();
          });
          return () => {
            typeof q == "function" && q();
          };
        } catch {
        }
    }, [O]), e.useEffect(() => {
      let J = !0;
      return Ut(t).then((q) => {
        if (!J) return;
        const ge = Kt(), Me = Wt({
          catalogModels: l,
          groups: a,
          usageByModel: q.byModel,
          usageSampleSize: q.sampleSize,
          liveProbes: d,
          disabledModels: s,
          tier: "tier2_balanced",
          policy: ge
        }), $ = Me.bestByTier.tier2_balanced || Me.bestByTier.geral;
        $ != null && $.model && ($ != null && $.group) && E({ model: $.model, group: $.group });
      }).catch(() => {
      }), () => {
        J = !1;
      };
    }, [l, s, d]);
    const P = p ?? {}, te = e.useMemo(() => {
      const J = new Set(s || []), q = (l || []).filter((ge) => (ge == null ? void 0 : ge.id) && !J.has(ge.id)).map((ge) => ({
        id: String(ge.id),
        group: String(ge.primaryGroup || Array.isArray(ge.groups) && ge.groups[0] || "nexusmind_openai")
      }));
      return q.length > 0 ? q : Object.values(a || {}).map((ge) => ({ id: ge.defaultModel, group: ge.id }));
    }, [l, s]), j = e.useMemo(() => v.map((J) => {
      const q = Sl(J, P), ge = q.cost30dUsd > 0 || q.requests30d > 0 || !!q.lastUsedAt;
      return { agent: J, usage: q, hasUsage: ge };
    }).sort((J, q) => q.usage.cost30dUsd !== J.usage.cost30dUsd ? q.usage.cost30dUsd - J.usage.cost30dUsd : q.usage.requests30d !== J.usage.requests30d ? q.usage.requests30d - J.usage.requests30d : J.agent.running !== q.agent.running ? J.agent.running ? -1 : 1 : J.agent.name.localeCompare(q.agent.name, "pt-BR")), [v, P]), K = e.useMemo(() => {
      const J = C.trim().toLowerCase();
      return j.filter(({ agent: q }) => !(M && !Ln(q.model) || J && !q.name.toLowerCase().includes(J) && !q.model.toLowerCase().includes(J) && !q.provider.toLowerCase().includes(J)));
    }, [j, C, M]), V = e.useMemo(
      () => K.filter((J) => J.hasUsage),
      [K]
    ), D = e.useMemo(
      () => K.filter((J) => !J.hasUsage),
      [K]
    ), Se = V.length > 0, pe = Se ? V : K, ye = Se ? D : [], Te = R || C.trim().length > 0, se = e.useMemo(
      () => v.filter((J) => Ln(J.model)).length,
      [v]
    ), F = e.useMemo(
      () => v.filter((J) => J.running).length,
      [v]
    ), H = e.useMemo(
      () => j.reduce((J, q) => J + q.usage.cost30dUsd, 0),
      [j]
    ), Y = [
      { id: "tier/vip-iris", group: "nexusmind_router", label: "tier/vip-iris (VIP Iris, sticky retry)" },
      { id: "tier/diretoria", group: "nexusmind_router", label: "tier/diretoria (Diretoria e Conselho)" },
      { id: "tier/frontier", group: "nexusmind_router", label: "tier/frontier (Frontier / Arquitetura)" },
      { id: "tier/reasoning", group: "nexusmind_router", label: "tier/reasoning (Raciocínio / QA)" },
      { id: "tier/code", group: "nexusmind_router", label: "tier/code (Código / Dev)" },
      { id: "tier/fast", group: "nexusmind_router", label: "tier/fast (Rápido / PO / Ops)" }
    ], G = (J) => {
      const q = String(J || "").toLowerCase();
      return /\biris\b/.test(q) ? "tier/vip-iris" : /(\bbento\b(?!\s*arquit)|conselho|board|\bcoo\b|\bceo\b|\bcfo\b|\bcto\b|\bcro\b|\bcpo\b|\bcgo\b|lara)/.test(q) && !/arquit/.test(q) ? "tier/diretoria" : /(arquit|teo|vera|hugo|revis|\bqa\b|segur|secur)/.test(q) ? "tier/reasoning" : /(\bpo\b|or[aá]culo|scout|cron|pesquisa|\bsol\b)/.test(q) ? "tier/fast" : "tier/code";
    }, ce = (J) => {
      const q = String(J || "").toLowerCase();
      if (q.startsWith("tier/")) return "nexusmind_router";
      const ge = te.find((Me) => Me.id === J);
      return ge ? ge.group : q.includes("grok") ? "nexusmind_grok" : q.includes("gemini") || q.includes("thinking") ? "nexusmind_antigravity" : q.includes("claude") ? "nexusmind_anthropic" : "nexusmind_openai";
    }, [Q, de] = e.useState(!1), I = async () => {
      const J = t == null ? void 0 : t.agents;
      if (typeof (J == null ? void 0 : J.save) != "function") {
        i({ type: "error", text: "API ctx.agents.save() indisponível neste runtime." });
        return;
      }
      de(!0);
      let q = 0;
      try {
        const ge = Xa(t);
        for (const Me of ge) {
          const $ = G(Me.name);
          if (Me.provider.toLowerCase() === "nexusmind_router" && Me.model.toLowerCase() === $) continue;
          const $e = {
            ...Me.config && typeof Me.config == "object" ? Me.config : {},
            provider: "nexusmind_router",
            model: $
          };
          try {
            await J.save(Me.key, { config: $e }), q += 1;
          } catch {
          }
        }
        O(), i({
          type: "success",
          text: q > 0 ? `${q} agente(s) migrado(s) para nexusmind_router / tier/* com sucesso.` : "Todos os agentes já estão padronizados no Roteador Local (tier/*)."
        });
      } finally {
        de(!1);
      }
    }, X = async (J, q, ge) => {
      var Le, $e;
      const Me = t == null ? void 0 : t.agents;
      if (typeof (Me == null ? void 0 : Me.save) != "function") {
        i({ type: "error", text: "API ctx.agents.save() indisponível neste runtime." });
        return;
      }
      const $ = ge || ce(q);
      x(J.key);
      try {
        const Be = Xa(t).find((oe) => oe.key === J.key) || J, T = {
          ...Be.config && typeof Be.config == "object" ? Be.config : {},
          provider: $,
          model: q
        };
        await Me.save(J.key, { config: T }), O(), i({
          type: "success",
          text: `${J.name} atualizado para ${q} (${$.replace("nexusmind_", "")}).`
        });
        try {
          ($e = (Le = t == null ? void 0 : t.notifications) == null ? void 0 : Le.notify) == null || $e.call(Le, {
            title: "NexusMind Gateway",
            body: `${J.name} → ${q}`
          });
        } catch {
        }
      } catch (Be) {
        i({
          type: "error",
          text: `Falha ao atualizar ${J.name}: ${(Be == null ? void 0 : Be.message) || Be}`
        });
      } finally {
        x(null);
      }
    }, be = () => {
      var J, q;
      try {
        (q = (J = t == null ? void 0 : t.navigation) == null ? void 0 : J.open) == null || q.call(J, {
          version: 1,
          kind: "page",
          pluginId: "digital.cortexx.orgfy",
          pageId: "orgfy"
        });
      } catch {
      }
    }, Pe = (J) => {
      const { agent: q, usage: ge } = J, Me = k === q.key, $ = Ln(q.model), Le = y[q.key] ?? q.model, $e = !!(Le && Le !== q.model), Be = !!(c && Qt(q.name, c)), T = !!(S && !Be && q.model !== S.model), oe = typeof g == "function" ? g(q.model, q.provider) : Xe(e, {
        model: q.model,
        groupId: q.provider,
        size: 16,
        hostUI: f
      });
      return n(
        "tr",
        { key: q.key, "data-agent-row": q.key },
        // Agente: avatar direto sem caixa/fundo/borda/border-radius + nome + estado LED
        n(
          "td",
          null,
          n(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "10px", minWidth: 0 } },
            q.picture ? n("img", {
              src: q.picture,
              alt: q.name,
              "data-agent-avatar": "image",
              style: {
                width: "30px",
                height: "30px",
                objectFit: "contain",
                display: "block",
                flexShrink: 0
              }
            }) : n(
              "span",
              {
                "data-agent-avatar": "initials",
                "aria-hidden": "true",
                style: {
                  width: "30px",
                  display: "inline-block",
                  textAlign: "center",
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "var(--text-secondary, var(--nm-fg-secondary))",
                  flexShrink: 0
                }
              },
              xl(q.name)
            ),
            n(
              "div",
              { style: { minWidth: 0 } },
              n(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "6px" } },
                n("span", { style: { fontWeight: 600, color: "var(--text-primary, var(--nm-fg))" } }, q.name),
                Be && n("span", { className: "nm-pill", "data-tone": "warn", style: { fontSize: "10px", padding: "1px 6px" } }, "VIP")
              ),
              n(
                "div",
                {
                  style: {
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    fontSize: "11.5px",
                    color: "var(--text-secondary, var(--nm-muted))"
                  }
                },
                n("span", {
                  "data-agent-led": q.running ? "online" : "inactive",
                  style: {
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    backgroundColor: q.running ? "var(--nm-ok)" : "var(--nm-muted)",
                    flexShrink: 0
                  }
                }),
                q.running ? "Online" : "Inativo"
              )
            )
          )
        ),
        // Modelo atual com BrandIcon 16 px antes do nome do modelo
        n(
          "td",
          { style: { fontSize: "12.5px", color: "var(--text-primary, var(--nm-fg))" } },
          n(
            "div",
            { style: { display: "inline-flex", alignItems: "center", gap: "6px", flexWrap: "nowrap" } },
            oe ? n("span", { "data-agent-model-mark": "true", style: { display: "inline-flex", alignItems: "center" } }, oe) : null,
            n("span", null, q.model),
            $ && n(
              "span",
              {
                className: "nm-pill",
                "data-tone": "warn",
                style: { fontSize: "10px", padding: "1px 6px" }
              },
              "Grátis"
            )
          )
        ),
        // Gasto 30 d em US$ pt-BR
        n(
          "td",
          {
            className: "nm-num",
            "data-agent-spend": q.key,
            style: {
              fontSize: "12.5px",
              fontWeight: ge.cost30dUsd > 0 ? 600 : 400,
              color: ge.cost30dUsd > 0 ? "var(--text-primary, var(--nm-fg))" : "var(--text-tertiary, var(--nm-muted))",
              whiteSpace: "nowrap"
            }
          },
          Xo(ge.cost30dUsd)
        ),
        // Requisições 30 d
        n(
          "td",
          {
            className: "nm-num",
            "data-agent-requests": q.key,
            style: {
              fontSize: "12.5px",
              color: ge.requests30d > 0 ? "var(--text-secondary, var(--nm-fg-secondary))" : "var(--text-tertiary, var(--nm-muted))",
              whiteSpace: "nowrap"
            }
          },
          kl(ge.requests30d)
        ),
        // Último uso relativo
        n(
          "td",
          {
            className: "nm-num",
            "data-agent-last-used": q.key,
            style: {
              fontSize: "12px",
              color: "var(--text-secondary, var(--nm-muted))",
              whiteSpace: "nowrap"
            }
          },
          wl(ge.lastUsedAt, b)
        ),
        // Select para trocar modelo
        n(
          "td",
          null,
          n(
            "select",
            {
              className: "nm-select",
              "data-agent-model-select": q.key,
              "aria-label": `Modelo de ${q.name}`,
              value: Le,
              onChange: (ue) => A((re) => ({ ...re, [q.key]: ue.target.value })),
              style: { fontSize: "12px", maxWidth: "200px" }
            },
            !Y.some((ue) => ue.id === q.model) && !te.some((ue) => ue.id === q.model) && n("option", { key: "__current", value: q.model }, q.model),
            n(
              "optgroup",
              { key: "__tiers", label: "Roteador local (auto-fallback)" },
              Y.map(
                (ue) => n("option", { key: ue.id, value: ue.id }, ue.label)
              )
            ),
            n(
              "optgroup",
              { key: "__models", label: "Modelos diretos (catálogo)" },
              te.slice(0, 80).map(
                (ue) => n(
                  "option",
                  { key: ue.id, value: ue.id },
                  `${ue.id} (${ue.group.replace("nexusmind_", "")})`
                )
              )
            )
          )
        ),
        // Ações visíveis em ícones IconAction (16 px com aria-label e dica) + Salvar condicional
        n(
          "td",
          { style: { whiteSpace: "nowrap" } },
          n(
            "div",
            { className: "nm-icon-action-bar", "data-agent-actions": q.key },
            $e && n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                "data-agent-save": q.key,
                onClick: () => X(q, Le),
                disabled: Me,
                style: { padding: "4px 10px", fontSize: "11.5px" }
              },
              Me ? "Salvando..." : "Salvar"
            ),
            Ye(e, {
              kind: "test",
              "aria-label": `Atividade de ${q.name}`,
              title: `Atividade — ver histórico de ${q.name}`,
              hostUI: f,
              onClick: () => {
                U({
                  agentKey: q.key,
                  pubkey: q.pubkey,
                  name: q.name,
                  opening: Date.now()
                });
              },
              dataAttrs: {
                "data-agent-action": "activity",
                "data-agent-key": q.key
              }
            }),
            m && c && Ye(e, {
              kind: "vip",
              "aria-label": Be ? `Remover proteção VIP de ${q.name}` : `Proteger ${q.name} como VIP`,
              title: Be ? "VIP ativo — protegido contra troca automática" : "Proteger como agente VIP",
              active: Be,
              hostUI: f,
              onClick: () => m(q.name),
              dataAttrs: {
                "data-agent-action": "vip",
                "data-agent-key": q.key
              }
            }),
            u && Ye(e, {
              kind: "power",
              "aria-label": `Failover de ${q.name}`,
              title: `Failover — trocar modelo de ${q.name} respeitando isolamento VIP`,
              disabled: Me,
              busy: Me,
              hostUI: f,
              onClick: async () => {
                x(q.key);
                try {
                  await u(q.key), O();
                } finally {
                  x(null);
                }
              },
              dataAttrs: {
                "data-agent-action": "failover",
                "data-agent-key": q.key
              }
            }),
            T && Ye(e, {
              kind: "qualify",
              "aria-label": `Usar modelo #1 em ${q.name}`,
              title: `Usar #1 (${S.model})`,
              disabled: Me,
              busy: Me,
              hostUI: f,
              onClick: () => X(q, S.model, S.group),
              dataAttrs: {
                "data-agent-action": "use-top1",
                "data-agent-key": q.key
              }
            })
          )
        )
      );
    }, Ne = [
      "Agente",
      "Modelo atual",
      "Gasto 30 d",
      "Requisições",
      "Último uso",
      "Trocar modelo",
      "Ações"
    ];
    return n(
      "div",
      { "data-agents-tab": "true", style: { display: "flex", flexDirection: "column", gap: "14px" } },
      n("style", { "data-nm-agents-icon-actions": "true" }, uo),
      // 1. Barra de Resumo & Filtros
      n(
        "div",
        {
          className: "nm-card-pad",
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
            padding: "12px 16px",
            fontSize: "12.5px"
          }
        },
        n(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap", color: "var(--text-secondary, var(--nm-fg-secondary))" } },
          n(
            "span",
            { className: "nm-num" },
            "Agentes: ",
            n("strong", { style: { color: "var(--text-primary, var(--nm-fg))" } }, `${v.length}`)
          ),
          n(
            "span",
            { className: "nm-pill", "data-tone": "ok" },
            `${F} online`
          ),
          H > 0 ? n(
            "span",
            { className: "nm-num", style: { color: "var(--text-secondary, var(--nm-fg-secondary))" } },
            "Gasto 30 d: ",
            n("strong", { style: { color: "var(--text-primary, var(--nm-fg))" } }, Xo(H))
          ) : v.length > 0 && n(
            "span",
            { "data-agents-empty-usage": "true", style: { color: "var(--text-secondary, var(--nm-muted))" } },
            "Sem uso nos últimos 30 dias"
          ),
          se > 0 && n(
            "span",
            { className: "nm-pill", "data-tone": "warn" },
            `${se} usando :free`
          ),
          S && n(
            "span",
            { className: "nm-pill", "data-tone": "accent" },
            `#1 ${S.model}`
          )
        ),
        n(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          n("input", {
            type: "text",
            className: "nm-input",
            placeholder: "Buscar agente ou modelo",
            "aria-label": "Buscar agente ou modelo",
            value: C,
            onChange: (J) => h(J.target.value),
            style: { width: "185px", fontSize: "12px" }
          }),
          se > 0 && n(
            "label",
            {
              style: {
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "11.5px",
                color: M ? "var(--nm-warn)" : "var(--nm-muted)",
                cursor: "pointer"
              }
            },
            n("input", {
              type: "checkbox",
              className: "nm-check",
              checked: M,
              onChange: (J) => N(!!J.target.checked)
            }),
            "Só :free"
          ),
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "primary",
              disabled: Q,
              onClick: I,
              title: "Padroniza todos os agentes no Roteador Local (nexusmind_router / tier/*)",
              style: { padding: "5px 10px", fontSize: "12px" }
            },
            Q ? "Aplicando tiers..." : "Aplicar tiers em todos"
          ),
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              onClick: O,
              style: { padding: "5px 10px", fontSize: "12px" }
            },
            "Atualizar"
          ),
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "soft",
              onClick: be,
              title: "Abrir OrgFy Factory via navegação nativa do Buzz",
              style: { padding: "5px 10px", fontSize: "12px" }
            },
            "OrgFy Factory ↗"
          )
        )
      ),
      // 2. Tabela principal de agentes (ordenados por gasto 30 d)
      n(
        "div",
        { className: "nm-card", style: { overflowX: "auto" } },
        n(
          "table",
          { className: "nm-table" },
          n(
            "thead",
            null,
            n(
              "tr",
              null,
              Ne.map((J) => n("th", { key: J }, J))
            )
          ),
          n(
            "tbody",
            null,
            pe.length === 0 ? n(
              "tr",
              null,
              n(
                "td",
                { colSpan: Ne.length, style: { padding: "24px", textAlign: "center", color: "var(--nm-muted)" } },
                v.length === 0 ? "Nenhum agente retornado por ctx.agents.snapshot()." : "Nenhum agente corresponde ao filtro atual."
              )
            ) : pe.map(Pe)
          )
        ),
        // 3. Agentes sem uso nos últimos 30 dias (recolhido por padrão)
        ye.length > 0 && n(
          "div",
          {
            "data-agents-unused-group": "true",
            style: {
              borderTop: "1px solid var(--border-primary, var(--nm-border))"
            }
          },
          n(
            "button",
            {
              type: "button",
              "data-agents-unused-toggle": "true",
              "aria-expanded": Te ? "true" : "false",
              onClick: () => z((J) => !J),
              style: {
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "11px 16px",
                border: "none",
                backgroundColor: "transparent",
                color: "var(--text-secondary, var(--nm-fg-secondary))",
                fontSize: "12.5px",
                fontWeight: 500,
                cursor: "pointer",
                textAlign: "left"
              }
            },
            n(
              "span",
              { className: "nm-num" },
              `Sem uso nos últimos 30 dias (${ye.length})`
            ),
            n(
              "span",
              { style: { color: "var(--affordance-accent-prominent, var(--nm-primary-text))", fontWeight: 600 } },
              Te ? "Ocultar" : "Mostrar"
            )
          ),
          Te && n(
            "table",
            { className: "nm-table", "data-agents-unused-table": "true" },
            n("tbody", null, ye.map(Pe))
          )
        )
      ),
      n(o, {
        target: L,
        onClose: () => U(null)
      })
    );
  };
}
function Zo(t) {
  const a = t.errorCause || t.reason || "", e = fn(a, t.httpStatus), n = t.errorCause ? t.errorCause : $r(t.errorKind, t.reason, e);
  return t.errorKind !== "unknown" && t.errorKind !== "ok" ? {
    badge: e ? `HTTP ${e} · ${t.errorKind}` : t.errorKind,
    detail: n
  } : e ? {
    badge: `HTTP ${e}`,
    detail: n
  } : /manual/i.test(a) ? {
    badge: "manual",
    detail: n
  } : {
    badge: "erro",
    detail: n
  };
}
const er = {
  enabled: !0,
  wakeOnFailover: !0,
  notifyOnFailover: !0,
  benchIntervalMin: 30,
  pollIntervalSec: 12
}, tr = {
  ok: 0,
  weekly_limit: 60 * 60 * 1e3,
  not_found: 120 * 60 * 1e3,
  auth_error: 120 * 60 * 1e3,
  malformed_tool: 30 * 60 * 1e3,
  stream_cut: 10 * 60 * 1e3,
  rate_limit: 10 * 60 * 1e3,
  server_error: 10 * 60 * 1e3,
  timeout: 5 * 60 * 1e3,
  unknown: 10 * 60 * 1e3
}, es = "nexusmind_quarantine_v1", ts = "nexusmind_failover_log_v1", as = "nexusmind_autopilot_cfg_v1", Cl = "/Users/heltonfraga/.buzz/.scratch/nexusmind-failover-log.json";
function Ya() {
  var t, a;
  try {
    const e = (a = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.getItem) == null ? void 0 : a.call(t, as);
    if (!e) return { ...er };
    const n = JSON.parse(e);
    return {
      enabled: (n == null ? void 0 : n.enabled) !== !1,
      wakeOnFailover: (n == null ? void 0 : n.wakeOnFailover) !== !1,
      notifyOnFailover: (n == null ? void 0 : n.notifyOnFailover) !== !1,
      benchIntervalMin: Math.max(5, Math.min(240, Number((n == null ? void 0 : n.benchIntervalMin) || 30))),
      pollIntervalSec: Math.max(5, Math.min(120, Number((n == null ? void 0 : n.pollIntervalSec) || 12)))
    };
  } catch {
    return { ...er };
  }
}
function Nl(t) {
  var a, e;
  try {
    (e = (a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : a.setItem) == null || e.call(a, as, JSON.stringify(t));
  } catch {
  }
}
function Nt(t = Date.now()) {
  var a, e;
  try {
    const n = (e = (a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : a.getItem) == null ? void 0 : e.call(a, es);
    if (!n) return {};
    const o = JSON.parse(n);
    if (!o || typeof o != "object") return {};
    const r = {};
    for (const [l, s] of Object.entries(o)) {
      const d = Date.parse((s == null ? void 0 : s.expiresAt) || "");
      Number.isFinite(d) && d > t && (r[l] = s);
    }
    return r;
  } catch {
    return {};
  }
}
function Qn(t) {
  var a, e;
  try {
    (e = (a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : a.setItem) == null || e.call(a, es, JSON.stringify(t));
  } catch {
  }
}
function Ml(t, a, e, n, o, r = Date.now()) {
  const l = ma(e, n), s = tr[l] || tr.unknown, d = Nt(r), i = d[t], c = {
    model: t,
    group: a,
    reason: String(e || l).slice(0, 180),
    errorKind: l,
    quarantinedAt: new Date(r).toISOString(),
    expiresAt: new Date(r + s).toISOString(),
    hitCount: ((i == null ? void 0 : i.hitCount) || 0) + 1,
    lastAgent: o || (i == null ? void 0 : i.lastAgent)
  };
  return d[t] = c, Qn(d), c;
}
function ar(t) {
  if (!t)
    return Qn({}), {};
  const a = Nt();
  return delete a[t], Qn(a), a;
}
function Ea() {
  var t, a;
  try {
    const e = (a = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.getItem) == null ? void 0 : a.call(t, ts);
    if (!e) return [];
    const n = JSON.parse(e);
    return Array.isArray(n) ? n : [];
  } catch {
    return [];
  }
}
async function nr(t, a) {
  var r, l;
  const e = Ea(), n = [a, ...e].slice(0, 60);
  try {
    (l = (r = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : r.setItem) == null || l.call(r, ts, JSON.stringify(n));
  } catch {
  }
  const o = t == null ? void 0 : t.host;
  if (typeof (o == null ? void 0 : o.writeFile) == "function")
    try {
      await o.writeFile(
        Cl,
        JSON.stringify({ updatedAt: (/* @__PURE__ */ new Date()).toISOString(), events: n }, null, 2)
      );
    } catch {
    }
  return n;
}
function Al(t) {
  var f, b, v, w, C;
  const a = t.vipPolicy || Gt(), e = t.qualityBench || pa(), n = t.quarantines || Nt(), o = t.disabledModels || [], r = Qt(t.agentName, a), l = String(t.currentModel || "").trim().toLowerCase(), s = (h) => !!n[h], d = (h) => {
    const M = e[h];
    return !!(M && !M.online);
  };
  if (r) {
    const M = Array.from(
      /* @__PURE__ */ new Set([...a.vipFallbackChain || [], ...a.vipModels || []])
    ).filter((y) => {
      if (!y || at(y) || y.toLowerCase() === l) return !1;
      const A = dt(y, t.groups);
      return !(ua(y, A == null ? void 0 : A.id, a, o) === "blocked" || s(y) || d(y));
    }), N = (y) => y.sort((A, S) => {
      const E = e[A], L = e[S], U = (E != null && E.toolCallOk ? 50 : 0) + ((E == null ? void 0 : E.qualityScore) ?? 0);
      return (L != null && L.toolCallOk ? 50 : 0) + ((L == null ? void 0 : L.qualityScore) ?? 0) - U;
    }), k = M.filter((y) => !bt(y));
    if (k.length > 0) {
      N(k);
      const y = k[0], A = dt(y, t.groups);
      return {
        ok: !0,
        isVip: !0,
        model: y,
        group: (A == null ? void 0 : A.id) || "nexusmind_anthropic",
        score: ((f = e[y]) == null ? void 0 : f.qualityScore) ?? 95,
        reason: `Failover VIP pago para ${t.agentName}: ${y} (${(A == null ? void 0 : A.id) || "vip"}).`
      };
    }
    const x = (((b = t.rankingSnapshot) == null ? void 0 : b.models) || []).filter((y) => {
      var U;
      const A = String((y == null ? void 0 : y.model) || "").trim();
      if (!A || A.toLowerCase() === l || at(A) || bt(A) || y.isDisabled || y.online === !1 || s(A) || d(A)) return !1;
      const S = y.group || ((U = dt(A, t.groups)) == null ? void 0 : U.id);
      if (ua(A, S, a, o) === "blocked") return !1;
      const E = e[A];
      return !!(y.evalApproved === !0 || y.toolCallOk === !0 || E && E.online && E.toolCallOk === !0);
    }).sort((y, A) => (A.score || 0) - (y.score || 0));
    if (x.length > 0) {
      const y = x[0];
      return {
        ok: !0,
        isVip: !0,
        model: y.model,
        group: y.group || ((v = dt(y.model, t.groups)) == null ? void 0 : v.id) || "nexusmind_openai",
        score: y.score ?? 90,
        reason: `Failover VIP (pago alternativo) para ${t.agentName}: ${y.model}.`
      };
    }
    if (M.length > 0) {
      N(M);
      const y = M[0], A = dt(y, t.groups);
      return {
        ok: !0,
        isVip: !0,
        model: y,
        group: (A == null ? void 0 : A.id) || "nexusmind_openai",
        score: ((w = e[y]) == null ? void 0 : w.qualityScore) ?? 70,
        reason: `Failover VIP de contingência (0 pagos disponíveis) para ${t.agentName}: ${y}.`
      };
    }
    return {
      ok: !1,
      isVip: !0,
      model: null,
      group: null,
      score: null,
      reason: `Nenhum modelo VIP pago saudável disponível para ${t.agentName} (proteção anti-downgrade ativa).`
    };
  }
  const i = [], c = /* @__PURE__ */ new Set(), m = (h, M, N, k) => {
    var R;
    const x = String(h || "").trim();
    if (!x || c.has(x.toLowerCase()) || x.toLowerCase() === l || at(x)) return;
    c.add(x.toLowerCase());
    const y = M || ((R = dt(x, t.groups)) == null ? void 0 : R.id) || "nexusmind_openai";
    if (ua(x, y, a, o) !== "auto" || s(x) || d(x)) return;
    const S = e[x], E = !!(k === !0 || S && S.online && S.toolCallOk === !0);
    if (S && S.toolCallOk === !1) return;
    const L = E ? 40 : 0, U = S ? S.qualityScore * 0.65 + N * 0.35 : N;
    i.push({
      model: x,
      group: y,
      score: Number((U + L).toFixed(1)),
      toolCallOk: S ? S.toolCallOk : E ? !0 : null,
      evalApproved: E
    });
  };
  for (const h of ((C = t.rankingSnapshot) == null ? void 0 : C.models) || [])
    h.isDisabled || h.online === !1 || m(h.model, h.group, h.score, !!(h.evalApproved ?? h.toolCallOk));
  const u = i.some((h) => h.evalApproved);
  if (!u)
    for (const h of Object.values(t.groups))
      h != null && h.defaultModel && m(h.defaultModel, h.id, 65, !1);
  const p = u ? i.filter((h) => h.evalApproved) : i;
  p.sort((h, M) => h.evalApproved !== M.evalApproved ? h.evalApproved ? -1 : 1 : h.toolCallOk === !0 != (M.toolCallOk === !0) ? h.toolCallOk === !0 ? -1 : 1 : M.score - h.score);
  const g = p[0];
  return g ? {
    ok: !0,
    isVip: !1,
    model: g.model,
    group: g.group,
    score: g.score,
    reason: `Failover Eval-First para ${t.agentName}: ${g.model} (${g.group}, score ${g.score}${g.evalApproved ? " · Eval ✓" : ""}).`
  } : {
    ok: !1,
    isVip: !1,
    model: null,
    group: null,
    score: null,
    reason: `Nenhum modelo 'auto' aprovado no Eval e fora de quarentena disponível para ${t.agentName}.`
  };
}
async function Tl(t, a, e, n, o) {
  if (!n.ok || !n.model) return n;
  const r = t == null ? void 0 : t.decisions;
  if (typeof (r == null ? void 0 : r.decide) != "function") return n;
  const l = ((o == null ? void 0 : o.models) || []).filter((s) => !s.isDisabled && s.online !== !1 && (s.evalApproved === !0 || s.toolCallOk === !0)).filter((s) => e ? s.accessMode !== "blocked" : s.accessMode === "auto" || !s.autoAssignBlocked).slice(0, 3);
  if (l.length < 2) return n;
  try {
    const s = await r.decide({
      question: `Entre estes modelos já aprovados no Eval, qual escolher para o failover do agente ${a} (${e ? "VIP/Estratégico" : "Execução"})?`,
      options: l.map((c) => `${c.model} (${c.group}, evalScore=${c.score}, lat=${c.pingLatencyMs ?? "?"}ms)`)
    }), d = String((s == null ? void 0 : s.choice) || (s == null ? void 0 : s.decision) || (s == null ? void 0 : s.option) || "").toLowerCase(), i = l.find((c) => d.includes(String(c.model || "").toLowerCase()));
    if (i && i.model !== n.model)
      return {
        ...n,
        model: i.model,
        group: i.group,
        score: i.score,
        reason: `${n.reason} [Decision API → ${i.model}]`
      };
  } catch {
  }
  return n;
}
async function an(t, a, e) {
  var N, k, x, y, A;
  const n = t == null ? void 0 : t.agents, o = ((N = n == null ? void 0 : n.snapshot) == null ? void 0 : N.call(n)) || {}, r = [...o.running || [], ...o.agents || []], l = String(e.agentKeyOrName || "").trim().toLowerCase(), s = r.find(
    (S) => String((S == null ? void 0 : S.key) || "").toLowerCase() === l || String((S == null ? void 0 : S.name) || "").toLowerCase() === l || String((S == null ? void 0 : S.name) || "").toLowerCase().includes(l)
  ), d = (s == null ? void 0 : s.name) || e.agentKeyOrName, i = (s == null ? void 0 : s.key) || e.agentKeyOrName, c = ((k = s == null ? void 0 : s.config) == null ? void 0 : k.model) || null, m = ((x = s == null ? void 0 : s.config) == null ? void 0 : x.provider) || ((y = dt(c || "", a)) == null ? void 0 : y.id) || "nexusmind_openai", u = e.vipPolicy || Gt(), p = Qt(d, u), g = fn(e.errorText, e.httpStatus), f = e.errorText ? ma(e.errorText, g) : "unknown", b = $r(
    f,
    e.errorText || "Failover acionado manualmente",
    g
  );
  if (String(m).toLowerCase() === "nexusmind_router" || String(c || "").toLowerCase().startsWith("tier/")) {
    const S = {
      id: `fo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      agentKey: i,
      agentName: d,
      isVip: p,
      fromModel: c,
      toModel: c,
      toGroup: "nexusmind_router",
      reason: e.errorText || "Roteador local ativo",
      httpStatus: g,
      errorKind: f,
      errorCause: b,
      trigger: e.trigger,
      applied: !1,
      wokeAgent: !1,
      note: `${d} já está protegido pelo Roteador Local (nexusmind_router/${c}); failover tratado in-flight.`
    };
    return await nr(t, S), S;
  }
  c && e.errorText && Ml(c, m, e.errorText, e.httpStatus, d);
  let v = Al({
    agentName: d,
    currentModel: c,
    rankingSnapshot: e.rankingSnapshot,
    vipPolicy: u,
    qualityBench: e.qualityBench,
    disabledModels: e.disabledModels,
    groups: a
  });
  v = await Tl(t, d, p, v, e.rankingSnapshot);
  let w = !1, C = !1, h = v.reason;
  if (v.ok && v.model && s && typeof (n == null ? void 0 : n.save) == "function")
    try {
      const S = {
        ...s.config && typeof s.config == "object" ? s.config : {},
        model: v.model,
        provider: v.group || "nexusmind_openai"
      };
      if (await n.save(s.key, { config: S }), w = !0, e.wakeAfter && typeof (n == null ? void 0 : n.wake) == "function")
        try {
          await n.wake(s.key), C = !0;
        } catch {
        }
      if (e.notify && typeof ((A = t == null ? void 0 : t.notifications) == null ? void 0 : A.send) == "function")
        try {
          t.notifications.send({
            title: p ? `Failover VIP · ${d}` : `Failover Automático · ${d}`,
            body: `${c || "anterior"} → ${v.model} (${f})`
          });
        } catch {
        }
    } catch (S) {
      h = `Falha ao salvar agente: ${(S == null ? void 0 : S.message) || S}`;
    }
  else s || (h = `Agente '${e.agentKeyOrName}' não encontrado no Buzz.`);
  const M = {
    id: `fo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    agentKey: i,
    agentName: d,
    isVip: p,
    fromModel: c,
    toModel: v.model,
    toGroup: v.group,
    reason: e.errorText || "Failover acionado manualmente",
    httpStatus: g,
    errorKind: f,
    errorCause: b,
    trigger: e.trigger,
    applied: w,
    wokeAgent: C,
    note: h
  };
  await nr(t, M);
  try {
    const S = globalThis;
    typeof (S == null ? void 0 : S.dispatchEvent) == "function" && typeof (S == null ? void 0 : S.CustomEvent) == "function" && S.dispatchEvent(new S.CustomEvent("nexusmind.failover.completed", { detail: M }));
  } catch {
  }
  return M;
}
function El(t) {
  var d, i, c, m, u;
  const a = [], e = (i = (d = t == null ? void 0 : t.relay) == null ? void 0 : d.snapshot) == null ? void 0 : i.call(d), n = (c = e == null ? void 0 : e.session) == null ? void 0 : c.agentActivity;
  if (!n || typeof n != "object") return a;
  const o = ((u = (m = t == null ? void 0 : t.agents) == null ? void 0 : m.snapshot) == null ? void 0 : u.call(m)) || {}, r = [...o.running || [], ...o.agents || []], l = /* @__PURE__ */ new Map();
  for (const p of r)
    p != null && p.pubkey && l.set(String(p.pubkey).toLowerCase(), p), p != null && p.key && l.set(String(p.key).toLowerCase(), p);
  const s = n instanceof Map ? Array.from(n.entries()) : Object.entries(n);
  for (const [p, g] of s) {
    const f = Array.isArray(g) ? g : g && typeof g == "object" ? [g] : [];
    for (const b of f) {
      const v = String((b == null ? void 0 : b.error) || (b == null ? void 0 : b.statusText) || (b == null ? void 0 : b.message) || "");
      if (!((b == null ? void 0 : b.status) === "error" || /ran into this error|weekly limit|malformed_function_call|stream ended|resource not found \(404\)|http 429|50[234]/i.test(v)) || !v) continue;
      const C = ma(v);
      if (C === "ok" || C === "unknown") continue;
      const h = String((b == null ? void 0 : b.agentPubkey) || (b == null ? void 0 : b.pubkey) || p || "").toLowerCase(), M = l.get(h), N = (M == null ? void 0 : M.key) || p, k = (M == null ? void 0 : M.name) || (b == null ? void 0 : b.agentName) || p, x = String((b == null ? void 0 : b.turnId) || (b == null ? void 0 : b.id) || (b == null ? void 0 : b.updatedAt) || ""), y = `${N}:${C}:${x || v.slice(0, 48)}`;
      a.push({
        agentKey: N,
        agentName: k,
        errorText: v.slice(0, 220),
        errorKind: C,
        signature: y
      });
    }
  }
  return a;
}
function zl(t = {}) {
  const a = String(t.monitorHealth || "").trim().toLowerCase(), e = t.routerHealth, n = t.profileStatus, o = t.dashboardStatus, r = Number(t.modelsCount || 0);
  return a === "critical" || a === "down" || a === "outage" ? { state: "down", label: "Fora do ar", tone: "danger", title: "Monitor de canais em estado crítico" } : e && e.ok === !1 && n !== "live" && o !== "live" ? { state: "down", label: "Fora do ar", tone: "danger", title: "Roteador local indisponível" } : n === "error" && o === "error" || t.hasError && n !== "live" && o !== "live" && r === 0 ? { state: "down", label: "Fora do ar", tone: "danger", title: "Gateway sem resposta" } : a === "warning" || a === "degraded" || e && typeof e.openCircuits == "number" && e.openCircuits > 0 || n === "stale" || o === "stale" || n === "error" || o === "error" || t.hasError ? { state: "degraded", label: "Instável", tone: "warn", title: "Alguns canais ou dados estão degradados" } : a === "healthy" || a === "ok" || (e == null ? void 0 : e.ok) === !0 || n === "live" || o === "live" || r > 0 ? { state: "ok", label: "Gateway no ar", tone: "ok", title: "Gateway operacional" } : { state: "checking", label: "Verificando", tone: "neutral", title: "Consultando estado do gateway" };
}
function Pl(t, a) {
  const e = t.createElement;
  return e(
    "span",
    {
      className: "nm-health-pill",
      "data-health": a.state,
      "data-tone": a.tone,
      title: a.title || a.label
    },
    e("i", { className: "nm-led", "data-tone": a.tone, "aria-hidden": "true" }),
    e("span", null, a.label)
  );
}
function Ll(t, a) {
  var u, p;
  const e = t.createElement, n = (u = a.hostUI) == null ? void 0 : u.PanelHeader, o = (p = a.hostUI) == null ? void 0 : p.Tabs, r = a.tabVariant ?? "segmented", l = typeof o == "function" && a.tabsStyle !== "v3", s = a.tabs.map((g) => ({
    value: g.id,
    label: g.count !== void 0 && g.count !== null && g.count !== "" ? `${g.label} (${g.count})` : g.label,
    disabled: g.disabled
  })), d = l ? e(o, {
    value: a.activeTab,
    items: s,
    label: a.navLabel ?? a.title,
    onValueChange: a.onTabChange,
    variant: r
  }) : e(
    "nav",
    {
      className: "nm-tabs",
      role: "tablist",
      "aria-label": a.navLabel ?? a.title,
      "data-variant": r
    },
    a.tabs.map((g) => {
      const f = a.activeTab === g.id, b = g.count !== void 0 && g.count !== null && g.count !== "";
      return e(
        "button",
        {
          key: g.id,
          type: "button",
          role: "tab",
          "aria-selected": f ? "true" : "false",
          className: "nm-tab",
          "data-active": f ? "true" : "false",
          disabled: !!g.disabled,
          onClick: () => a.onTabChange(g.id)
        },
        g.label,
        b ? e("span", { className: "nm-tab-count nm-num" }, String(g.count)) : null
      );
    })
  ), i = e(
    "span",
    { className: "nm-brand" },
    a.icon ? e("span", { className: "nm-brand-mark", "aria-hidden": "true" }, a.icon) : null,
    e("span", { className: "nm-shell-title" }, a.title),
    a.statusBadge ?? null
  ), c = typeof n == "function" ? e(n, {
    title: i,
    actions: a.actions,
    variant: a.headerVariant ?? "default"
  }) : e(
    "header",
    { className: "nm-shell-header nm-top", "data-shell-mode": "fallback" },
    e(
      "div",
      { className: "nm-brand" },
      a.icon ? e("span", { className: "nm-brand-mark", "aria-hidden": "true" }, a.icon) : null,
      e("h1", { className: "nm-shell-title" }, a.title),
      a.statusBadge ?? null
    ),
    a.actions ? e("div", { className: "nm-shell-actions" }, a.actions) : null
  ), m = l ? e("div", { className: "nm-shell-nav-wrap" }, d) : d;
  return e(
    "div",
    {
      className: "nm-shell",
      "data-host-ui-header": typeof n == "function" ? "true" : "false",
      "data-host-ui-tabs": l ? "true" : "false"
    },
    c,
    m,
    a.banner ?? null,
    e("div", { className: "nm-shell-body" }, a.children)
  );
}
const Il = "https://nexusmind.digital", In = `${Il}/redeem`, Fl = "overview";
function Ol(t) {
  const a = Number.isFinite(t) ? t : 0;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(a).replace(/\u00a0/g, " ");
}
function $l(t = {}) {
  const a = Number(t.activeModelsCount || 0), e = Number(t.agentsCount || 0);
  return [
    { id: "overview", label: "Visão geral" },
    { id: "usage", label: "Uso" },
    { id: "models", label: "Modelos", count: a > 0 ? a : void 0 },
    { id: "routing", label: "Roteamento" },
    { id: "quality", label: "Qualidade" },
    { id: "agents", label: "Agentes", count: e > 0 ? e : void 0 },
    ...t.devShowcaseEnabled ? [{ id: "showcase", label: "Vitrine (dev)" }] : []
  ];
}
function Bl(t, a) {
  const e = t.createElement;
  return e(
    "div",
    {
      className: "nm-status-border",
      "data-status": a.status,
      "data-pulse": a.pulse ? "true" : "false",
      role: a.ariaLabel ? "region" : void 0,
      "aria-label": a.ariaLabel,
      style: a.padding ? { padding: a.padding } : void 0
    },
    a.children
  );
}
function Ht(t, a) {
  const e = t.createElement, n = a.kind ?? "custom", o = a.tone ?? "neutral";
  return e(
    "span",
    {
      className: "nm-metric-chip",
      "data-kind": n,
      "data-tone": o,
      title: a.title ?? `${a.label}: ${a.value}`
    },
    e("span", { className: "nm-metric-chip-label" }, a.label),
    e("span", { className: "nm-metric-chip-val" }, a.value)
  );
}
function go(t = "accent") {
  switch (t) {
    case "ok":
      return "var(--nm-ok)";
    case "warn":
      return "var(--nm-warn)";
    case "danger":
      return "var(--nm-danger)";
    case "info":
      return "var(--nm-info)";
    default:
      return "var(--nm-primary)";
  }
}
function Rl(t, a) {
  const e = t.createElement, n = Math.max(40, a.width ?? 112), o = Math.max(16, a.height ?? 28), r = 2, l = (a.values || []).filter((w) => typeof w == "number" && Number.isFinite(w)), s = go(a.tone);
  if (l.length === 0)
    return e(
      "svg",
      {
        className: "nm-sparkline",
        viewBox: `0 0 ${n} ${o}`,
        width: n,
        height: o,
        role: "img",
        "aria-label": a.ariaLabel ?? "Sem dados"
      },
      e("line", {
        x1: r,
        y1: o / 2,
        x2: n - r,
        y2: o / 2,
        stroke: "var(--nm-border-strong)",
        strokeWidth: 1.25,
        strokeDasharray: "3 3"
      })
    );
  const d = Math.min(...l), c = Math.max(...l) - d || 1, m = n - r * 2, u = o - r * 2, p = l.map((w, C) => {
    const h = l.length === 1 ? n / 2 : r + C / (l.length - 1) * m, M = r + (1 - (w - d) / c) * u;
    return [Number(h.toFixed(2)), Number(M.toFixed(2))];
  }), g = p.map(([w, C], h) => `${h === 0 ? "M" : "L"}${w} ${C}`).join(" "), f = p[p.length - 1], b = p[0], v = p.length > 1 ? `${g} L${f[0]} ${o - r} L${b[0]} ${o - r} Z` : "";
  return e(
    "svg",
    {
      className: "nm-sparkline",
      viewBox: `0 0 ${n} ${o}`,
      width: n,
      height: o,
      role: "img",
      "aria-label": a.ariaLabel ?? "Tendência"
    },
    v && e("path", {
      d: v,
      fill: s,
      fillOpacity: 0.14
    }),
    p.length > 1 && e("path", {
      d: g,
      fill: "none",
      stroke: s,
      strokeWidth: 1.75,
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }),
    e("circle", {
      cx: f[0],
      cy: f[1],
      r: 2.3,
      fill: s
    })
  );
}
let Dl = 0;
function ql(t, a) {
  const e = t.createElement, n = Math.max(120, a.width ?? 360), o = Math.max(64, a.height ?? 110), r = 6, l = 8, s = (a.points || []).filter(
    (N) => N && typeof N.value == "number" && Number.isFinite(N.value)
  ), d = go(a.tone), i = a.formatValue ?? ((N) => String(N));
  if (s.length === 0)
    return e(
      "div",
      { className: "nm-area-chart", "data-empty": "true" },
      e("div", { className: "nm-kpi-sub" }, "Sem pontos para exibir.")
    );
  const c = s.map((N) => N.value), m = Math.min(...c), u = Math.max(...c), p = u - m || 1, g = n - r * 2, f = o - l * 2, b = s.map((N, k) => {
    const x = s.length === 1 ? n / 2 : r + k / (s.length - 1) * g, y = l + (1 - (N.value - m) / p) * f;
    return [Number(x.toFixed(2)), Number(y.toFixed(2)), N];
  }), v = b.map(([N, k], x) => `${x === 0 ? "M" : "L"}${N} ${k}`).join(" "), w = b[0], C = b[b.length - 1], h = b.length > 1 ? `${v} L${C[0]} ${o - l} L${w[0]} ${o - l} Z` : "", M = `nm-area-grad-${++Dl}`;
  return e(
    "div",
    { className: "nm-area-chart" },
    e(
      "svg",
      {
        className: "nm-area-chart-svg",
        viewBox: `0 0 ${n} ${o}`,
        role: "img",
        "aria-label": a.ariaLabel ?? "Gráfico de área"
      },
      e(
        "defs",
        null,
        e(
          "linearGradient",
          { id: M, x1: "0", y1: "0", x2: "0", y2: "1" },
          e("stop", { offset: "0%", style: { stopColor: d, stopOpacity: 0.24 } }),
          e("stop", { offset: "100%", style: { stopColor: d, stopOpacity: 0 } })
        )
      ),
      // Linhas de grade sutis (topo, meio, base)
      [0, 0.5, 1].map(
        (N, k) => e("line", {
          key: k,
          x1: r,
          y1: Number((l + N * f).toFixed(2)),
          x2: n - r,
          y2: Number((l + N * f).toFixed(2)),
          stroke: "var(--nm-border)",
          style: { strokeWidth: 1 }
        })
      ),
      h && e("path", {
        d: h,
        fill: `url(#${M})`
      }),
      b.length > 1 && e("path", {
        d: v,
        fill: "none",
        stroke: d,
        style: {
          strokeWidth: 2,
          strokeLinecap: "round",
          strokeLinejoin: "round"
        }
      }),
      b.map(
        ([N, k, x], y) => e("circle", {
          key: `${x.label}-${y}`,
          cx: N,
          cy: k,
          r: y === b.length - 1 ? 3.5 : 2,
          fill: y === b.length - 1 ? "var(--nm-card-bg, var(--bg-panel, Canvas))" : d,
          stroke: y === b.length - 1 ? d : void 0,
          style: y === b.length - 1 ? { strokeWidth: 2 } : void 0
        })
      )
    ),
    e(
      "div",
      { className: "nm-area-chart-axis" },
      e("span", null, s[0].label),
      e("span", null, `mín ${i(m)} · máx ${i(u)}`),
      e("span", null, s[s.length - 1].label)
    )
  );
}
function Jn(t, a) {
  const e = t.createElement, n = a.items || [];
  if (n.length === 0)
    return e(
      "div",
      { className: "nm-bar-list", "data-empty": "true" },
      e("div", { className: "nm-kpi-sub" }, "Sem itens para listar.")
    );
  const o = Math.max(
    a.maxValue ?? 0,
    ...n.map((r) => Number.isFinite(r.value) ? r.value : 0),
    1
  );
  return e(
    "div",
    {
      className: "nm-bar-list",
      role: "list",
      "aria-label": a.ariaLabel ?? "Lista de barras"
    },
    n.map((r, l) => {
      const s = Math.max(0, Math.min(100, Math.max(0, r.value) / o * 100)), d = go(r.tone);
      return e(
        "div",
        {
          key: r.id ?? `${r.label}-${l}`,
          className: "nm-bar-list-item",
          role: "listitem"
        },
        e(
          "div",
          { className: "nm-bar-list-head" },
          e("span", { className: "nm-bar-list-label" }, r.label),
          e("span", { className: "nm-bar-list-val" }, r.valueLabel ?? String(r.value))
        ),
        e(
          "svg",
          {
            viewBox: "0 0 100 6",
            width: "100%",
            height: 6,
            preserveAspectRatio: "none",
            "aria-hidden": "true"
          },
          e("rect", {
            x: 0,
            y: 0,
            width: 100,
            height: 6,
            rx: 3,
            fill: "var(--nm-surface)"
          }),
          e("rect", {
            x: 0,
            y: 0,
            width: Number(s.toFixed(2)),
            height: 6,
            rx: 3,
            fill: d
          })
        )
      );
    })
  );
}
let Fn = 0;
function or(t) {
  Fn += 1;
  const a = String(t || "").replace(/[^a-zA-Z0-9_-]/g, "");
  return a ? `nm-trend-grad-${a}-${Fn}` : `nm-trend-grad-${Fn}`;
}
function Ul(t) {
  return t === "ok" ? "var(--nm-ok)" : t === "warn" ? "var(--nm-warn)" : t === "danger" ? "var(--nm-danger)" : t === "info" ? "var(--nm-info)" : "var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))";
}
function ns(t) {
  const a = t.createElement;
  return function(n) {
    var ye, Te;
    const o = typeof t.useId == "function" ? t.useId() : "", r = typeof t.useMemo == "function" ? t.useMemo(() => or(o), []) : or(o), [l, s] = t.useState(null), d = (n.points || []).filter(
      (se) => se && typeof se.value == "number" && Number.isFinite(se.value)
    );
    if (d.length === 0)
      return a(
        "div",
        {
          className: "ov-chart-empty",
          ...n.wrapperAttr || {}
        },
        n.emptyLabel || "Sem série temporal disponível para o período."
      );
    const i = Math.max(160, n.width ?? 680), c = Math.max(80, n.height ?? 160), m = 6, u = 6, p = 18, g = 18, f = i - m - u, b = c - p - g, v = n.accentColor || Ul(n.tone), w = n.panelBgColor || "var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))", C = n.gridColor || "var(--ov-border, var(--nm-border, var(--border-primary)))", h = n.mutedColor || "var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))", M = n.borderStrongColor || "var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))", N = n.surfaceInsetColor || "var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))", k = d.map((se) => se.value), x = typeof n.avgValue == "number" && Number.isFinite(n.avgValue) && n.avgValue > 0 ? n.avgValue : null, y = Math.max(...k, x ?? 0, 0.01), A = d.map((se, F) => {
      const H = d.length === 1 ? m + f / 2 : m + F / (d.length - 1) * f, Y = p + b - se.value / y * b;
      return { x: H, y: Y, pt: se };
    }), S = A[A.length - 1], E = !!(S != null && S.pt.isPartialToday && A.length >= 2), L = E ? A.slice(0, -1) : A, U = E ? A[A.length - 2] : null, R = E ? S : null, z = L.map((se, F) => `${F === 0 ? "M" : "L"}${se.x.toFixed(1)},${se.y.toFixed(1)}`).join(" "), O = L.length > 0 ? L : A, P = (p + b).toFixed(1), te = O.length >= 2 ? `${O.map((se, F) => `${F === 0 ? "M" : "L"}${se.x.toFixed(1)},${se.y.toFixed(1)}`).join(" ")} L${O[O.length - 1].x.toFixed(1)},${P} L${O[0].x.toFixed(1)},${P} Z` : "", j = x !== null ? p + b - x / y * b : null, K = l !== null && A[l] ? A[l] : null, V = ((ye = d[0]) == null ? void 0 : ye.label) || "", D = d.length >= 3 && ((Te = d[Math.floor(d.length / 2)]) == null ? void 0 : Te.label) || "", Se = S != null && S.pt.isPartialToday ? "hoje, parcial" : (S == null ? void 0 : S.pt.label) || "", pe = d.length > 1 ? f / (d.length - 1) : f;
    return a(
      "div",
      {
        className: "ov-chart-wrap",
        style: { position: "relative", width: "100%", minWidth: 0 },
        onMouseLeave: () => s(null),
        ...n.wrapperAttr || {}
      },
      K && a(
        "div",
        {
          className: "ov-chart-tooltip",
          "data-chart-tooltip": "true",
          style: {
            position: "absolute",
            top: "6px",
            right: "8px",
            background: N,
            border: `1px solid ${M}`,
            borderRadius: "10px",
            padding: "6px 10px",
            fontSize: "12px",
            pointerEvents: "none",
            zIndex: 2,
            fontVariantNumeric: "tabular-nums"
          }
        },
        a(
          "div",
          { style: { fontWeight: 600 } },
          K.pt.tooltipTitle || (K.pt.isPartialToday ? `${K.pt.label} (hoje, parcial)` : K.pt.label)
        ),
        K.pt.tooltipValue && a("div", null, K.pt.tooltipValue),
        K.pt.tooltipSub && a(
          "div",
          { style: { color: h, fontSize: "11px" } },
          K.pt.tooltipSub
        )
      ),
      a(
        "svg",
        {
          className: "ov-chart-svg",
          style: { width: "100%", height: "auto", display: "block", overflow: "visible" },
          viewBox: `0 0 ${i} ${c}`,
          role: "img",
          "aria-label": n.ariaLabel || "Gráfico de tendência"
        },
        a(
          "defs",
          null,
          a(
            "linearGradient",
            { id: r, x1: "0", y1: "0", x2: "0", y2: "1" },
            a("stop", {
              offset: "0%",
              style: { stopColor: v, stopOpacity: 0.28 }
            }),
            a("stop", {
              offset: "100%",
              style: { stopColor: v, stopOpacity: 0 }
            })
          )
        ),
        // Linha de base
        a("line", {
          x1: m,
          y1: p + b,
          x2: i - u,
          y2: p + b,
          stroke: C,
          style: { strokeWidth: 1 }
        }),
        // Área com degradê do acento
        te && a("path", {
          d: te,
          fill: `url(#${r})`
        }),
        // Linha média tracejada opcional
        j !== null && a(
          "g",
          { "data-avg-line": "true" },
          a("line", {
            x1: m,
            y1: j.toFixed(1),
            x2: i - u,
            y2: j.toFixed(1),
            stroke: h,
            style: { strokeWidth: 1, strokeDasharray: "4 4", opacity: 0.75 }
          }),
          n.avgLabel && a(
            "text",
            {
              x: (i - u - 6).toFixed(1),
              y: Math.max(12, j - 5).toFixed(1),
              textAnchor: "end",
              style: {
                textAnchor: "end",
                fontSize: "10.5px",
                fill: h
              }
            },
            n.avgLabel
          )
        ),
        // Curva sólida (2 px)
        z && a("path", {
          d: z,
          fill: "none",
          stroke: v,
          style: {
            strokeWidth: 2,
            strokeLinecap: "round",
            strokeLinejoin: "round"
          }
        }),
        // Segmento tracejado para "hoje, parcial" + ponto final vazado
        U && R && a(
          "g",
          { "data-partial-today-segment": "true" },
          a("line", {
            x1: U.x.toFixed(1),
            y1: U.y.toFixed(1),
            x2: R.x.toFixed(1),
            y2: R.y.toFixed(1),
            stroke: v,
            style: {
              strokeWidth: 2,
              strokeDasharray: "4 4",
              strokeLinecap: "round"
            }
          }),
          a("circle", {
            cx: R.x.toFixed(1),
            cy: R.y.toFixed(1),
            r: "4",
            fill: w,
            stroke: v,
            style: { strokeWidth: 2 }
          })
        ),
        // Ponto final vazado quando série não tem segmento parcial tracejado
        !E && S && a("circle", {
          cx: S.x.toFixed(1),
          cy: S.y.toFixed(1),
          r: "4",
          fill: w,
          stroke: v,
          style: { strokeWidth: 2 }
        }),
        // Ponto destacado no hover
        K && a(
          "g",
          null,
          a("line", {
            x1: K.x.toFixed(1),
            y1: p,
            x2: K.x.toFixed(1),
            y2: p + b,
            stroke: M,
            style: { strokeWidth: 1, strokeDasharray: "2 2" }
          }),
          a("circle", {
            cx: K.x.toFixed(1),
            cy: K.y.toFixed(1),
            r: "4.5",
            fill: v,
            stroke: w,
            style: { strokeWidth: 2 }
          })
        ),
        // Colunas interativas de hover/focus por ponto
        A.map(
          (se, F) => a("rect", {
            key: se.pt.id || `${se.pt.label}-${F}`,
            x: Math.max(0, se.x - pe / 2).toFixed(1),
            y: 0,
            width: Math.max(10, pe).toFixed(1),
            height: c,
            fill: "transparent",
            style: { cursor: "crosshair" },
            onMouseEnter: () => s(F),
            onFocus: () => s(F),
            tabIndex: 0,
            "aria-label": se.pt.tooltipValue ? `${se.pt.tooltipTitle || se.pt.label}: ${se.pt.tooltipValue}` : se.pt.label
          })
        )
      ),
      a(
        "div",
        {
          className: "ov-chart-axis",
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "11px",
            color: h,
            marginTop: "4px",
            fontVariantNumeric: "tabular-nums"
          }
        },
        a("span", null, V),
        D ? a("span", null, D) : null,
        a(
          "span",
          {
            style: S != null && S.pt.isPartialToday ? { color: "var(--ov-fg-sec, var(--nm-fg, inherit))", fontWeight: 500 } : void 0
          },
          Se
        )
      )
    );
  };
}
function On(t, a) {
  const e = t.createElement, n = a.status ? "ui-card nm-kpi-tile nm-status-border" : "ui-card nm-kpi-tile";
  return e(
    "div",
    {
      className: n,
      "data-status": a.status
    },
    e(
      "div",
      { className: "nm-kpi-head" },
      e("span", { className: "nm-kpi-label" }, a.label),
      a.delta && e(
        "span",
        {
          className: "nm-kpi-delta",
          "data-tone": a.deltaTone ?? "neutral"
        },
        a.delta
      )
    ),
    e(
      "div",
      { className: "nm-kpi-val-row" },
      e("div", { className: "nm-kpi-val" }, a.value),
      a.sparkline ? Rl(t, a.sparkline) : null
    ),
    a.subtitle ? e("div", { className: "nm-kpi-sub" }, a.subtitle) : null,
    a.dataAge ? jr(t, { ...a.dataAge, hostUI: a.hostUI }) : null
  );
}
function pt(t, a) {
  var r;
  const e = t.createElement, n = (r = a.hostUI) == null ? void 0 : r.EmptyState;
  if (typeof n == "function")
    return e(n, {
      icon: a.icon,
      title: a.title,
      description: a.description,
      action: a.action,
      level: a.level ?? 3
    });
  const o = a.level === 4 ? "h4" : "h3";
  return e(
    "div",
    { className: "nm-empty-state", role: "status" },
    a.icon ? e("div", { className: "nm-empty-icon", "aria-hidden": "true" }, a.icon) : null,
    e(o, { className: "nm-empty-title" }, a.title),
    a.description ? e("p", { className: "nm-empty-desc" }, a.description) : null,
    a.action ? e("div", null, a.action) : null
  );
}
function os(t, a = {}) {
  const e = t.createElement, n = Math.max(1, Math.floor(a.count ?? 1)), o = a.width ?? "100%", r = a.height ?? 14, l = a.radius ?? 8, s = (d) => e("span", {
    key: d,
    className: "nm-skeleton",
    "aria-hidden": "true",
    style: {
      width: typeof o == "number" ? `${o}px` : o,
      height: typeof r == "number" ? `${r}px` : r,
      borderRadius: typeof l == "number" ? `${l}px` : l
    }
  });
  return n === 1 ? e(
    "span",
    {
      className: "nm-skeleton",
      role: "status",
      "aria-label": a.ariaLabel ?? "Carregando",
      style: {
        width: typeof o == "number" ? `${o}px` : o,
        height: typeof r == "number" ? `${r}px` : r,
        borderRadius: typeof l == "number" ? `${l}px` : l
      }
    }
  ) : e(
    "div",
    {
      role: "status",
      "aria-label": a.ariaLabel ?? "Carregando",
      style: {
        display: "flex",
        flexDirection: "column",
        gap: `${a.gap ?? 8}px`,
        width: "100%"
      }
    },
    Array.from({ length: n }, (d, i) => s(i))
  );
}
const jl = "nexusmind_dev_showcase";
function Gl(t) {
  var e, n, o, r;
  const a = t ?? (typeof window < "u" ? window : null);
  if (!a) return !1;
  try {
    const l = String(((e = a.location) == null ? void 0 : e.search) || ""), s = String(((n = a.location) == null ? void 0 : n.hash) || "");
    if (/(?:^|[?&])dev(?:=1|=true|&|$)/i.test(l) || /(?:[?&]|#.*(?:[?&]|\/))dev(?:=1|=true|&|$)/i.test(s)) return !0;
  } catch {
  }
  try {
    if (((r = (o = a.localStorage) == null ? void 0 : o.getItem) == null ? void 0 : r.call(o, jl)) === "1") return !0;
  } catch {
  }
  return !1;
}
const Kl = Object.freeze([180, 210, 195, 160, 172, 154, 148]), Wl = Object.freeze([
  { label: "Ex. T-5", value: 42 },
  { label: "Ex. T-4", value: 58 },
  { label: "Ex. T-3", value: 51 },
  { label: "Ex. T-2", value: 74 },
  { label: "Ex. T-1", value: 68 },
  { label: "Ex. T0", value: 82 }
]), Vl = Object.freeze([
  { id: "ex-1", label: "Modelo Exemplo A (ilustrativo)", value: 86, valueLabel: "86% (exemplo)", tone: "ok" },
  { id: "ex-2", label: "Modelo Exemplo B (ilustrativo)", value: 64, valueLabel: "64% (exemplo)", tone: "accent" },
  { id: "ex-3", label: "Modelo Exemplo C (ilustrativo)", value: 38, valueLabel: "38% (exemplo)", tone: "warn" }
]);
function Hl(t) {
  const a = t.createElement;
  return function(n) {
    const [o, r] = t.useState("live"), [l, s] = t.useState("ok"), [d, i] = t.useState(!1), c = n.nowMs ?? Date.now(), m = o === "live" ? 12e3 : o === "stale" ? 9 * 6e4 : 45 * 6e4, u = c - m, p = Ei(n.hostUI ?? null);
    return a(
      "div",
      { className: "nm-shell-body", "data-dev-showcase": "true" },
      // Banner explícito de dados de exemplo
      a(
        "div",
        { className: "nm-showcase-banner", role: "note" },
        a(
          "div",
          null,
          a("strong", null, "Vitrine Dev (Design System Nativo Buzz 1.0.14) — "),
          a(
            "span",
            null,
            "Todos os valores abaixo são dados de exemplo ilustrativos para validação visual; nenhuma métrica real de conta ou gateway é exibida aqui."
          )
        ),
        a(
          "div",
          { style: { display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" } },
          ["live", "stale", "error"].map(
            (g) => a(
              "button",
              {
                key: g,
                type: "button",
                className: "nm-btn",
                "data-variant": o === g ? "primary" : void 0,
                onClick: () => r(g)
              },
              `DataAge: ${g}`
            )
          ),
          a(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": d ? "soft" : void 0,
              onClick: () => i((g) => !g)
            },
            d ? "Mostrar conteúdo" : "Simular Skeleton"
          )
        )
      ),
      // 1. KpiTiles + Sparkline + DataAge (Exemplo)
      d ? a(
        "div",
        { className: "nm-kpi-grid" },
        [0, 1, 2].map(
          (g) => a(
            "div",
            { key: g, className: "ui-card-pad" },
            os(t, { count: 3, height: 14, gap: 10 })
          )
        )
      ) : a(
        "div",
        { className: "nm-kpi-grid" },
        On(t, {
          label: "EXEMPLO · LATÊNCIA P50",
          value: "148 ms",
          delta: "-12% (ex.)",
          deltaTone: "ok",
          subtitle: "Dado ilustrativo de demonstração",
          sparkline: { values: Kl, tone: "ok", ariaLabel: "Sparkline de exemplo" },
          dataAge: { source: "exemplo", updatedAt: u, state: o, nowMs: c },
          status: "ok",
          hostUI: n.hostUI
        }),
        On(t, {
          label: "EXEMPLO · TAXA DE SUCESSO",
          value: "98.4%",
          delta: "estável (ex.)",
          deltaTone: "info",
          subtitle: "Dado ilustrativo de demonstração",
          sparkline: { values: [96, 97, 98, 97.5, 98.4], tone: "info", ariaLabel: "Sparkline de exemplo" },
          dataAge: { source: "exemplo", updatedAt: u, state: o, nowMs: c },
          status: "degraded",
          hostUI: n.hostUI
        }),
        On(t, {
          label: "EXEMPLO · CUSTO ESTIMADO",
          value: "$0.0042",
          delta: "amostra",
          deltaTone: "warn",
          subtitle: "Dado ilustrativo de demonstração",
          sparkline: { values: [50, 48, 45, 44, 42], tone: "accent", ariaLabel: "Sparkline de exemplo" },
          dataAge: { source: "exemplo", updatedAt: u, state: o, nowMs: c },
          status: "failover",
          hostUI: n.hostUI
        })
      ),
      // 2. MetricChips + StatusBorder (Hermes LED)
      a(
        "div",
        { className: "nm-showcase-grid" },
        Bl(t, {
          status: l,
          pulse: l === "failover",
          padding: "14px 16px",
          ariaLabel: "Exemplo StatusBorder",
          children: a(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: "10px" } },
            a(
              "div",
              { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" } },
              a("span", { className: "nm-kpi-label" }, `EXEMPLO · STATUSBORDER (${l})`),
              a(
                "div",
                { style: { display: "flex", gap: "4px", flexWrap: "wrap" } },
                ["ok", "degraded", "failover", "idle"].map(
                  (g) => a(
                    "button",
                    {
                      key: g,
                      type: "button",
                      className: "nm-seg-btn",
                      "data-active": l === g ? "true" : "false",
                      onClick: () => s(g)
                    },
                    g
                  )
                )
              )
            ),
            a(
              "div",
              { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
              Ht(t, { kind: "latency", label: "Latência (ex.)", value: "148ms", tone: "ok" }),
              Ht(t, { kind: "success", label: "Sucesso (ex.)", value: "98.4%", tone: "info" }),
              Ht(t, { kind: "cost", label: "Custo (ex.)", value: "$0.004", tone: "warn" }),
              Ht(t, { kind: "custom", label: "Fallback (ex.)", value: "1 hop", tone: "danger" })
            ),
            jr(t, {
              source: "vitrine-exemplo",
              updatedAt: u,
              state: o,
              nowMs: c,
              hostUI: n.hostUI
            })
          )
        }),
        // 3. AreaChart SVG puro
        a(
          "div",
          { className: "ui-card-pad", style: { display: "flex", flexDirection: "column", gap: "10px" } },
          a("span", { className: "nm-kpi-label" }, "EXEMPLO · AREACHART (SVG PURO)"),
          ql(t, {
            points: Wl,
            tone: "accent",
            formatValue: (g) => `${g} (ex.)`,
            ariaLabel: "Gráfico de área de exemplo"
          })
        ),
        // 4. BarList SVG puro
        a(
          "div",
          { className: "ui-card-pad", style: { display: "flex", flexDirection: "column", gap: "10px" } },
          a("span", { className: "nm-kpi-label" }, "EXEMPLO · BARLIST (SVG PURO)"),
          Jn(t, {
            items: Vl,
            maxValue: 100,
            ariaLabel: "Lista de barras de exemplo"
          })
        )
      ),
      // 5. EmptyState + Inventário real de ctx.ui
      a(
        "div",
        { className: "nm-showcase-grid" },
        pt(t, {
          title: "Exemplo de EmptyState",
          description: "Quando ctx.ui.EmptyState existir no host, delega automaticamente; senão usa este fallback nativo.",
          action: a(
            "button",
            { type: "button", className: "nm-btn", "data-variant": "soft", onClick: () => s("ok") },
            "Ação de exemplo"
          ),
          hostUI: n.hostUI
        }),
        a(
          "div",
          { className: "ui-card-pad", style: { display: "flex", flexDirection: "column", gap: "8px", fontSize: "12px" } },
          a("span", { className: "nm-kpi-label" }, "AUDITORIA RUNTIME · CTX.UI"),
          a(
            "div",
            { className: "nm-kpi-sub" },
            `Pacote @buzz/author: ${Lo.packageVersion} · ctx.ui em runtime: ${p.length > 0 ? p.join(", ") : "ausente (usando fallback nativo)"}`
          ),
          a(
            "div",
            { className: "nm-kpi-sub" },
            `Design System no pacote (${Lo.existsInBuzzAuthorDesignSystem.length}): PanelHeader, Tabs, EmptyState, Button, InlineChip, Tooltip...`
          )
        )
      )
    );
  };
}
const Ql = 150, rs = 25, Jl = Object.freeze([25, 50, 100]);
function Xl(t, a, e) {
  const n = Number.isFinite(t) ? Math.max(0, Math.floor(t)) : 0, o = Number.isFinite(e) && e > 0 ? Math.floor(e) : rs, r = Math.max(1, Math.ceil(n / o)), l = Number.isFinite(a) ? Math.floor(a) : 1, s = Math.min(r, Math.max(1, l)), d = n === 0 ? 0 : (s - 1) * o, i = n === 0 ? 0 : Math.min(n, d + o), c = n === 0 ? 0 : d + 1, m = i, u = n === 0 ? "Mostrando 0 de 0" : `Mostrando ${c}–${m} de ${n}`;
  return {
    page: s,
    pageSize: o,
    totalItems: n,
    totalPages: r,
    startIndex: d,
    endIndex: i,
    startDisplay: c,
    endDisplay: m,
    summaryText: u
  };
}
function Yl(t, a) {
  if (a <= 7) {
    const r = [];
    for (let l = 1; l <= a; l++) r.push(l);
    return r;
  }
  const e = [1], n = Math.max(2, t - 1), o = Math.min(a - 1, t + 1);
  n > 2 && e.push("ellipsis");
  for (let r = n; r <= o; r++) e.push(r);
  return o < a - 1 && e.push("ellipsis"), e.push(a), e;
}
function Zl(t, a, e, n) {
  try {
    const o = n ?? (typeof localStorage < "u" ? localStorage : null);
    if (!o) return { ...a };
    const r = o.getItem(t);
    if (!r) return { ...a };
    const l = JSON.parse(r);
    return !l || typeof l != "object" ? { ...a } : e(l, a);
  } catch {
    return { ...a };
  }
}
function ec(t, a, e) {
  try {
    const n = e ?? (typeof localStorage < "u" ? localStorage : null);
    if (!n) return;
    n.setItem(t, JSON.stringify(a));
  } catch {
  }
}
const tc = `
[data-nexusmind-root="true"] .nm-filterbar {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-search {
  flex: 1 1 200px;
  min-width: 140px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg);
  border-radius: 10px;
  padding: 7px 12px;
  font-size: 13.5px;
  outline: none;
  transition: border-color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-filterbar-search::placeholder {
  color: var(--nm-muted);
}

[data-nexusmind-root="true"] .nm-filterbar-search:focus {
  border-color: var(--nm-primary-border);
}

[data-nexusmind-root="true"] .nm-filterbar-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg);
  border-radius: 10px;
  padding: 7px 11px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 0.12s ease, border-color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-filterbar-btn:hover {
  background: var(--nm-surface);
  border-color: var(--nm-border-strong);
}

[data-nexusmind-root="true"] .nm-filterbar-btn[aria-expanded="true"] {
  border-color: var(--nm-primary-border);
  background: var(--nm-surface);
}

[data-nexusmind-root="true"] .nm-filterbar-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--nm-primary-soft);
  color: var(--nm-primary-text);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

[data-nexusmind-root="true"] .nm-filterbar-select-wrap {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  border-radius: 10px;
  padding: 0 8px 0 10px;
  height: 33px;
  flex-shrink: 0;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-select-wrap[data-active="true"] {
  border-color: var(--nm-primary-border);
}

[data-nexusmind-root="true"] .nm-filterbar-select-label {
  font-size: 12px;
  color: var(--nm-muted);
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-filterbar-select {
  border: 0;
  background: transparent;
  color: var(--nm-fg);
  font-size: 12.5px;
  font-weight: 500;
  outline: none;
  cursor: pointer;
  padding: 4px 2px;
  font-variant-numeric: tabular-nums;
  max-width: 170px;
}

[data-nexusmind-root="true"] .nm-filterbar-summary {
  font-size: 12.5px;
  color: var(--nm-muted);
  white-space: nowrap;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

[data-nexusmind-root="true"] .nm-filterbar-clear {
  border: 0;
  background: transparent;
  color: var(--nm-primary-text);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 8px;
  white-space: nowrap;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-clear:hover {
  background: var(--nm-surface);
  text-decoration: underline;
}

[data-nexusmind-root="true"] .nm-filterbar-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
  overflow-x: auto;
  white-space: nowrap;
  scrollbar-width: none;
  min-width: 0;
  padding-bottom: 1px;
}

[data-nexusmind-root="true"] .nm-filterbar-strip::-webkit-scrollbar {
  display: none;
}

[data-nexusmind-root="true"] .nm-filterbar-strip-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--nm-muted);
  white-space: nowrap;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg-secondary);
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-filterbar-chip:hover:not(:disabled) {
  color: var(--nm-fg);
  border-color: var(--nm-border-strong);
}

[data-nexusmind-root="true"] .nm-filterbar-chip[aria-pressed="true"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-fg);
  font-weight: 600;
}

[data-nexusmind-root="true"] .nm-filterbar-chip:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-filterbar-chip-count {
  font-size: 11.5px;
  font-weight: 400;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

[data-nexusmind-root="true"] .nm-filterbar-chip[aria-pressed="true"] .nm-filterbar-chip-count {
  color: var(--nm-fg-secondary);
}

[data-nexusmind-root="true"] .nm-filterbar-facets {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--nm-inset);
  border: 1px solid var(--nm-border);
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-facets[hidden] {
  display: none;
}

[data-nexusmind-root="true"] .nm-filterbar-facets-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-facets-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px 14px;
  border-top: 1px solid var(--nm-border);
  font-size: 12.5px;
  color: var(--nm-fg-secondary);
  font-variant-numeric: tabular-nums;
}

[data-nexusmind-root="true"] .nm-pagination-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

[data-nexusmind-root="true"] .nm-pagination-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 0 8px;
  border-radius: 8px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  font-variant-numeric: tabular-nums;
  transition: background 0.12s ease, border-color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-pagination-btn:hover:not(:disabled) {
  background: var(--nm-surface);
  border-color: var(--nm-border-strong);
}

[data-nexusmind-root="true"] .nm-pagination-btn[aria-current="page"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
  font-weight: 600;
}

[data-nexusmind-root="true"] .nm-pagination-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-pagination-ellipsis {
  padding: 0 4px;
  color: var(--nm-muted);
}

@media (max-width: 600px) {
  [data-nexusmind-root="true"] .nm-filterbar-row {
    flex-wrap: wrap;
  }
  [data-nexusmind-root="true"] .nm-filterbar-search {
    flex: 1 1 100%;
  }
  [data-nexusmind-root="true"] .nm-filterbar-facets {
    padding: 8px 10px;
  }
}
`;
function ac(t, a) {
  const e = t.createElement, n = new Set(a.selectedProviders || []), o = a.itemNoun || "modelos", r = `${a.matchedCount} de ${a.totalCount} ${o}`, l = Array.isArray(a.facets) && a.facets.length > 0, s = Array.isArray(a.providerChips) && a.providerChips.length > 0, d = Array.isArray(a.groupTabs) && a.groupTabs.length > 0;
  return e(
    "div",
    {
      className: "nm-filterbar",
      "data-filterbar": a.dataFilterBarId || "true"
    },
    // Linha 1: compacta em uma linha > 600 px (busca + botão Filtros + ordenar + resumo + limpar + ações)
    e(
      "div",
      { className: "nm-filterbar-row", "data-filterbar-row": "true" },
      e("input", {
        type: "search",
        className: "nm-filterbar-search",
        placeholder: a.searchPlaceholder || "Buscar modelo ou ID",
        "aria-label": a.searchAriaLabel || "Buscar modelo",
        "data-filter-search": "true",
        value: a.searchValue,
        onChange: (i) => {
          var c;
          return a.onSearchChange(String(((c = i == null ? void 0 : i.target) == null ? void 0 : c.value) ?? ""));
        }
      }),
      (l || d) && a.onToggleFiltersOpen && e(
        "button",
        {
          type: "button",
          className: "nm-filterbar-btn",
          "aria-expanded": a.filtersOpen ? "true" : "false",
          "data-filter-toggle-panel": "true",
          onClick: a.onToggleFiltersOpen
        },
        e("span", null, "Filtros"),
        typeof a.activeFacetCount == "number" && a.activeFacetCount > 0 ? e(
          "span",
          { className: "nm-filterbar-badge", "data-active-facets": String(a.activeFacetCount) },
          String(a.activeFacetCount)
        ) : null,
        e("span", { "aria-hidden": "true" }, a.filtersOpen ? "▴" : "▾")
      ),
      Array.isArray(a.sortOptions) && a.sortOptions.length > 0 && a.onSortChange && e(
        "label",
        {
          className: "nm-filterbar-select-wrap",
          "data-filter-sort-wrap": "true"
        },
        e("span", { className: "nm-filterbar-select-label" }, "Ordenar"),
        e(
          "select",
          {
            className: "nm-filterbar-select",
            "aria-label": "Ordenar por",
            "data-filter-sort": "true",
            value: a.sortValue || a.sortOptions[0].value,
            onChange: (i) => {
              var c, m;
              return (m = a.onSortChange) == null ? void 0 : m.call(a, String(((c = i == null ? void 0 : i.target) == null ? void 0 : c.value) ?? ""));
            }
          },
          a.sortOptions.map(
            (i) => e(
              "option",
              { key: i.value, value: i.value, disabled: !!i.disabled },
              i.label
            )
          )
        )
      ),
      e(
        "span",
        {
          className: "nm-filterbar-summary",
          "data-filter-summary": "true",
          "aria-live": "polite"
        },
        r
      ),
      a.hasActiveFilters && e(
        "button",
        {
          type: "button",
          className: "nm-filterbar-clear",
          "data-filter-clear": "true",
          onClick: a.onClearFilters
        },
        "Limpar filtros"
      ),
      a.trailingActions || null
    ),
    // Linha 2: Provedor (visível por padrão) com rótulo explícito, BrandIcon e contagem
    s && e(
      "div",
      {
        className: "nm-filterbar-strip",
        role: "group",
        "aria-label": "Provedor",
        "data-filter-providers": "true"
      },
      e(
        "span",
        { className: "nm-filterbar-strip-label", "data-filter-providers-label": "true" },
        "Provedor"
      ),
      a.providerChips.map((i) => {
        const c = n.has(i.value);
        return e(
          "button",
          {
            key: i.value,
            type: "button",
            className: "nm-filterbar-chip",
            "aria-pressed": c ? "true" : "false",
            "data-provider-chip": i.value,
            disabled: !!i.disabled,
            title: i.title || i.label,
            onClick: () => {
              var m;
              i.disabled || (m = a.onToggleProvider) == null || m.call(a, i.value);
            }
          },
          i.brand ? Xe(t, {
            brand: i.brand,
            hostIcons: a.hostIcons,
            size: 14
          }) : null,
          e("span", null, i.label),
          e("span", { className: "nm-filterbar-chip-count" }, String(i.count))
        );
      })
    ),
    // Linha 3: painel recolhível de Filtros (Grupo da conta, Estado, Designação, Qualidade, Custo)
    (d || l) && e(
      "div",
      {
        className: "nm-filterbar-facets",
        hidden: !a.filtersOpen,
        "data-filter-facets-panel": a.filtersOpen ? "open" : "closed"
      },
      d && e(
        "div",
        { className: "nm-filterbar-facets-row", "data-filter-group-row": "true" },
        e(
          "span",
          { className: "nm-filterbar-strip-label", "data-filter-group-label": "true" },
          "Grupo da conta"
        ),
        e(
          "div",
          { className: "nm-models-seg-scroll" },
          e(
            "div",
            {
              className: "nm-models-seg",
              role: "group",
              "aria-label": "Grupo da conta",
              "data-models-group-tabs": "true"
            },
            a.groupTabs.map((i) => {
              const c = a.selectedGroup === i.value;
              return e(
                "button",
                {
                  key: i.value,
                  type: "button",
                  className: "nm-models-seg-btn",
                  "aria-pressed": c ? "true" : "false",
                  "data-group-tab": i.value,
                  disabled: !!i.disabled,
                  title: i.title || i.label,
                  onClick: () => {
                    var m;
                    i.disabled || (m = a.onSelectGroup) == null || m.call(a, i.value);
                  }
                },
                i.brand ? Xe(t, {
                  brand: i.brand,
                  hostIcons: a.hostIcons,
                  size: 15
                }) : null,
                e("span", null, i.label),
                e("span", { className: "nm-models-seg-count" }, String(i.count))
              );
            })
          )
        )
      ),
      l && a.filtersOpen && e(
        "div",
        { className: "nm-filterbar-facets-group", "data-filter-selects": "true" },
        a.facets.map((i) => {
          const c = i.value !== i.defaultValue;
          return e(
            "label",
            {
              key: i.id,
              className: "nm-filterbar-select-wrap",
              "data-filter-facet": i.id,
              "data-active": c ? "true" : "false"
            },
            e("span", { className: "nm-filterbar-select-label" }, i.label),
            e(
              "select",
              {
                className: "nm-filterbar-select",
                "aria-label": i.ariaLabel || i.label,
                "data-filter-select": i.id,
                value: i.value,
                onChange: (m) => {
                  var u;
                  return i.onChange(String(((u = m == null ? void 0 : m.target) == null ? void 0 : u.value) ?? ""));
                }
              },
              i.options.map(
                (m) => e(
                  "option",
                  { key: m.value, value: m.value, disabled: !!m.disabled },
                  typeof m.count == "number" ? `${m.label} (${m.count})` : m.label
                )
              )
            )
          );
        })
      )
    )
  );
}
function nc(t, a) {
  const e = t.createElement, { pagination: n } = a;
  if (n.totalItems === 0) return null;
  const o = Yl(n.page, n.totalPages), r = a.pageSizeOptions || Jl;
  return e(
    "div",
    {
      className: "nm-pagination",
      "data-pagination-bar": "true",
      role: "navigation",
      "aria-label": "Paginação da lista"
    },
    e(
      "span",
      { "data-pagination-summary": "true" },
      n.summaryText
    ),
    e(
      "div",
      { className: "nm-pagination-controls" },
      e(
        "label",
        { className: "nm-filterbar-select-wrap", "data-pagination-size-wrap": "true" },
        e("span", { className: "nm-filterbar-select-label" }, "Por página"),
        e(
          "select",
          {
            className: "nm-filterbar-select",
            "aria-label": "Itens por página",
            "data-pagination-size": "true",
            value: String(n.pageSize),
            onChange: (l) => {
              var d;
              const s = Number((d = l == null ? void 0 : l.target) == null ? void 0 : d.value);
              (s === 25 || s === 50 || s === 100) && a.onPageSizeChange(s);
            }
          },
          r.map((l) => e("option", { key: String(l), value: String(l) }, String(l)))
        )
      ),
      e(
        "button",
        {
          type: "button",
          className: "nm-pagination-btn",
          "data-pagination-prev": "true",
          disabled: n.page <= 1,
          "aria-label": "Página anterior",
          onClick: () => a.onPageChange(Math.max(1, n.page - 1))
        },
        "Anterior"
      ),
      o.map(
        (l, s) => l === "ellipsis" ? e("span", { key: `el-${s}`, className: "nm-pagination-ellipsis", "aria-hidden": "true" }, "…") : e(
          "button",
          {
            key: `p-${l}`,
            type: "button",
            className: "nm-pagination-btn",
            "data-pagination-page": String(l),
            "aria-current": l === n.page ? "page" : void 0,
            onClick: () => a.onPageChange(l)
          },
          String(l)
        )
      ),
      e(
        "button",
        {
          type: "button",
          className: "nm-pagination-btn",
          "data-pagination-next": "true",
          disabled: n.page >= n.totalPages,
          "aria-label": "Próxima página",
          onClick: () => a.onPageChange(Math.min(n.totalPages, n.page + 1))
        },
        "Próxima"
      )
    )
  );
}
const oc = `
.nm-ap-root {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}
.nm-ap-root *, .nm-ap-root *::before, .nm-ap-root *::after {
  box-sizing: border-box;
}
.nm-ap-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 12px;
}
.nm-ap-table th {
  padding: 7px 8px;
  text-align: left;
  font-weight: 500;
  color: var(--nm-muted);
  border-bottom: 1px solid var(--nm-border);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nm-ap-table td {
  padding: 7px 8px;
  border-bottom: 1px solid var(--nm-border);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
}
.nm-ap-table th.nm-ap-num,
.nm-ap-table td.nm-ap-num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.nm-ap-cards {
  display: none;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
}
.nm-ap-card {
  border: 1px solid var(--nm-border);
  border-radius: 8px;
  padding: 10px 12px;
  background: var(--surface-inset, var(--nm-inset));
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.nm-ap-ladder-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}
.nm-ap-ladder-input {
  flex: 1 1 180px;
  min-width: 0;
  max-width: 100%;
}
@media (max-width: 720px) {
  .nm-ap-table-wrap { display: none; }
  .nm-ap-cards { display: flex; }
}
`;
function rc(t) {
  const a = Date.parse(t) - Date.now();
  if (!Number.isFinite(a) || a <= 0) return "expirando";
  const e = Math.ceil(a / 6e4);
  return e >= 60 ? `${Math.floor(e / 60)}h ${e % 60}m` : `${e}m`;
}
function rr(t) {
  try {
    return new Date(t).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  } catch {
    return t;
  }
}
function Xn(t) {
  const a = String(t || "").trim();
  if (!a) return !1;
  const e = a.toLowerCase();
  return e !== "padrão" && e !== "padrao" && e !== "default" && e !== "none" && e !== "null";
}
function zt(t) {
  return String(t || "").trim().toLowerCase();
}
function Za(t) {
  const a = /* @__PURE__ */ new Set(), e = [];
  for (const n of t) {
    if (!Xn(n)) continue;
    const o = n.trim(), r = o.toLowerCase();
    a.has(r) || (a.add(r), e.push(o));
  }
  return e;
}
function sc(t, a) {
  const e = t.react, n = e.createElement;
  return function({
    models: r,
    disabledModels: l,
    vipPolicy: s,
    onUpdateVipPolicy: d,
    autopilotCfg: i,
    onUpdateAutopilotCfg: c,
    quarantines: m,
    onRefreshQuarantines: u,
    qualityBench: p,
    onUpdateQualityBench: g,
    failoverLog: f,
    onRefreshFailoverLog: b,
    rankingSnapshot: v,
    onNotify: w,
    hostUI: C
  }) {
    const [h, M] = e.useState(!1), [N, k] = e.useState(null), [x, y] = e.useState(""), [A, S] = e.useState(null), [E, L] = e.useState("all"), [U, R] = e.useState(null), [z, O] = e.useState(null), [P, te] = e.useState(
      () => (s.vipFallbackChain || []).join(", ")
    ), [j, K] = e.useState(
      () => (s.vipFallbackChain || []).join(", ")
    ), [V, D] = e.useState(null), Se = e.useCallback(async () => {
      const T = await Zs(t);
      if (!T) return;
      O(T);
      const oe = T["tier/vip-iris"].map((re) => re.model), ue = T["tier/diretoria"].map((re) => re.model);
      oe.length > 0 && te(oe.join(", ")), ue.length > 0 && K(ue.join(", "));
    }, []);
    e.useEffect(() => {
      Se();
    }, [Se]);
    const pe = e.useMemo(() => {
      var T, oe;
      try {
        const ue = ((oe = (T = t == null ? void 0 : t.agents) == null ? void 0 : T.snapshot) == null ? void 0 : oe.call(T)) || {}, re = /* @__PURE__ */ new Set(), he = [];
        for (const xe of [ue.running, ue.agents])
          if (Array.isArray(xe))
            for (const Z of xe)
              !(Z != null && Z.key) || re.has(Z.key) || (re.add(Z.key), he.push(Z));
        return he.sort((xe, Z) => String(xe.name || xe.key).localeCompare(String(Z.name || Z.key)));
      } catch {
        return [];
      }
    }, [f.length, U]), ye = pe.filter((T) => Qt(T.name || T.key, s)), Te = pe.filter((T) => !Qt(T.name || T.key, s)), se = e.useMemo(() => {
      var oe, ue;
      const T = /* @__PURE__ */ new Map();
      for (const re of r || []) {
        const he = String((re == null ? void 0 : re.id) || "").trim(), xe = (re == null ? void 0 : re.primaryGroup) || (Array.isArray(re == null ? void 0 : re.groups) ? re.groups[0] : void 0);
        he && xe && a[xe] && T.set(he.toLowerCase(), xe);
      }
      for (const re of pe) {
        const he = String(((oe = re == null ? void 0 : re.config) == null ? void 0 : oe.model) || "").trim(), xe = String(((ue = re == null ? void 0 : re.config) == null ? void 0 : ue.provider) || "").trim();
        Xn(he) && xe && a[xe] && !T.has(he.toLowerCase()) && T.set(he.toLowerCase(), xe);
      }
      return T;
    }, [r, pe]), F = (T) => {
      if (lo(T))
        return {
          id: "nexusmind_router",
          platformKey: "router",
          groupName: "Roteador Local",
          displayName: "NexusMind Local Router (4199)",
          defaultKey: "local-router",
          defaultModel: T,
          defaultCtx: 131072,
          defaultOut: 8192
        };
      const oe = se.get(T.toLowerCase());
      return oe && a[oe] ? a[oe] : (T.includes("/") || T.toLowerCase().includes(":free")) && a.nexusmind_openai ? a.nexusmind_openai : dt(T, a);
    }, H = e.useMemo(
      () => Za(ye.map((T) => {
        var oe;
        return String(((oe = T == null ? void 0 : T.config) == null ? void 0 : oe.model) || "");
      })),
      [ye]
    ), Y = e.useMemo(
      () => Za(pe.map((T) => {
        var oe;
        return String(((oe = T == null ? void 0 : T.config) == null ? void 0 : oe.model) || "");
      })),
      [pe]
    ), G = e.useMemo(() => {
      const T = ((z == null ? void 0 : z["tier/vip-iris"]) || []).map((re) => re.model), oe = ((z == null ? void 0 : z["tier/diretoria"]) || []).map((re) => re.model), ue = [...T, ...oe];
      return Za([
        ...H,
        ...ue.length > 0 ? ue : s.vipFallbackChain || [],
        ...s.vipModels || []
      ]);
    }, [H, z, s.vipModels, s.vipFallbackChain]), ce = e.useMemo(
      () => new Set(G.map(zt)),
      [G]
    ), Q = e.useMemo(
      () => new Set(Y.map(zt)),
      [Y]
    ), de = (T) => {
      if (!Xn(T)) return null;
      const oe = p[T.trim()];
      if (oe) return oe;
      const ue = T.trim().toLowerCase(), re = String(T.split("/").pop() || T).trim().toLowerCase();
      for (const [he, xe] of Object.entries(p || {})) {
        const Z = he.toLowerCase();
        if (Z === ue || Z === re || String(he.split("/").pop() || he).toLowerCase() === re)
          return xe;
      }
      return null;
    }, I = Object.values(m || {}), X = Object.values(p || {}).sort((T, oe) => T.online !== oe.online ? T.online ? -1 : 1 : T.toolCallOk !== oe.toolCallOk ? T.toolCallOk ? -1 : 1 : oe.qualityScore - T.qualityScore), be = X.filter((T) => T.online && T.toolCallOk).length, Pe = X.filter((T) => !T.online || !T.toolCallOk).length, Ne = X.filter((T) => ce.has(zt(T.model))).length, J = X.filter((T) => Q.has(zt(T.model))).length, q = e.useMemo(() => X.filter((T) => E === "vip" ? ce.has(zt(T.model)) : E === "in_use" ? Q.has(zt(T.model)) : E === "ok" ? T.online && T.toolCallOk : E === "issues" ? !T.online || !T.toolCallOk : !0), [X, E, ce, Q]), ge = async (T) => {
      M(!0), k(T);
      try {
        let oe = [], ue = "";
        if (T === "vip_all")
          oe = G, ue = "VIPs (agentes VIP + marcados + cadeia)";
        else if (T === "in_use")
          oe = Y, ue = "modelos em uso nos agentes";
        else {
          const je = ((v == null ? void 0 : v.models) || []).filter((He) => He.accessMode === "auto" && !He.isDisabled).slice(0, 8).map((He) => He.model);
          oe = je.length > 0 ? je : Object.values(a).filter((He) => He.id !== "nexusmind_anthropic").map((He) => He.defaultModel), ue = "Pool Auto (Top 8)";
        }
        if (oe.length === 0) {
          w({ type: "info", text: `Nenhum modelo encontrado para testar em ${ue}.` });
          return;
        }
        const re = oe.map((je) => ({
          model: je,
          group: F(je)
        }));
        L(T === "vip_all" ? "vip" : T === "in_use" ? "in_use" : "all"), y(`Testando 0/${re.length} (${ue})...`);
        const he = await ln(t, re, (je, He, Re) => {
          y(
            `${je}/${He} — ${Re.model} (${Re.online ? Re.toolCallOk ? `TC OK (${Re.qualityScore})` : `Sem TC (${Re.qualityScore})` : Re.errorKind})`
          );
        });
        g(he), await Vn(t, he);
        const xe = oe.map((je) => he[je]).filter(Boolean), Z = xe.filter((je) => je.online && je.toolCallOk).length, Ie = xe.filter((je) => !je.online || !je.toolCallOk).length;
        w({
          type: Ie > 0 ? "info" : "success",
          text: `Bench ${ue}: ${Z}/${xe.length} OK em Tool-Calling${Ie > 0 ? `, ${Ie} com falha` : ""}. Ranking e OrgFy sincronizados.`
        });
      } finally {
        M(!1), k(null), y("");
      }
    }, Me = async (T) => {
      S(T);
      try {
        const oe = F(T), ue = await Dr(t, T, oe), re = { ...p || {}, [T]: ue };
        await Hn(t, re), await Vn(t, re), g(re), w({
          type: ue.online && ue.toolCallOk ? "success" : "error",
          text: ue.online && ue.toolCallOk ? `${T}: OK (Tool-Calling, ${ue.latencyMs} ms, ${ue.qualityScore}/100).` : `${T}: ${ue.errorMsg || ue.errorKind} (${ue.qualityScore}/100).`
        });
      } finally {
        S(null);
      }
    }, $ = async () => {
      await Hn(t, {}), g({}), w({ type: "info", text: "Histórico do benchmark limpo." });
    }, Le = async (T) => {
      R(T.key);
      try {
        const oe = await an(t, a, {
          agentKeyOrName: T.key,
          errorText: "Failover manual acionado no Cockpit NexusMind",
          trigger: "manual",
          rankingSnapshot: v,
          vipPolicy: s,
          qualityBench: p,
          disabledModels: l,
          wakeAfter: i.wakeOnFailover,
          notify: i.notifyOnFailover
        });
        u(), b(), w({
          type: oe.applied ? "success" : "error",
          text: oe.applied ? `${oe.agentName}: ${oe.fromModel || "anterior"} → ${oe.toModel}` : oe.note || `Não foi possível trocar ${oe.agentName}.`
        });
      } finally {
        R(null);
      }
    }, $e = async (T, oe) => {
      const ue = Ys(oe, (re) => F(re).id);
      if (ue.length === 0) {
        w({ type: "error", text: `Informe ao menos 1 modelo para ${T}.` });
        return;
      }
      D(T);
      try {
        const re = await ei(t, T, ue);
        if (!re.ok) {
          w({ type: "error", text: re.message });
          return;
        }
        const he = {
          "tier/vip-iris": T === "tier/vip-iris" ? ue : (z == null ? void 0 : z["tier/vip-iris"]) || [],
          "tier/diretoria": T === "tier/diretoria" ? ue : (z == null ? void 0 : z["tier/diretoria"]) || [],
          manualTierGroups: Array.from(/* @__PURE__ */ new Set([...(z == null ? void 0 : z.manualTierGroups) || [], re.groupKey])),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        O(he);
        const xe = Za([
          ...he["tier/vip-iris"].map((Z) => Z.model),
          ...he["tier/diretoria"].map((Z) => Z.model)
        ]);
        xe.length > 0 && d({ ...s, vipFallbackChain: xe }), w({ type: "success", text: re.message });
      } finally {
        D(null);
      }
    }, Be = () => {
      const T = zr(s, r);
      d(T), w({
        type: "success",
        text: "Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + modelos frontier travados para Iris e Conselho."
      });
    };
    return n(
      "div",
      { className: "nm-ap-root" },
      n("style", { "data-autopilot-style": "true" }, oc),
      // 1. KPI Strip do Autopiloto
      n(
        "div",
        { className: "nm-kpi-grid" },
        n(
          "div",
          { className: "nm-kpi-card" },
          n(
            "div",
            { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px" } },
            n("span", { className: "nm-kpi-label" }, "Autopiloto failover"),
            n(
              "span",
              { className: "nm-pill", "data-tone": i.enabled ? "ok" : "warn" },
              i.enabled ? "Ativo" : "Pausado"
            )
          ),
          n("div", { className: "nm-kpi-val nm-num" }, i.enabled ? "Vigilância 24/7" : "Manual"),
          n(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `Verificação a cada ${i.pollIntervalSec}s, ${f.length} eventos`
          )
        ),
        n(
          "div",
          { className: "nm-kpi-card" },
          n("span", { className: "nm-kpi-label" }, "Escudo VIP (Iris e Conselho)"),
          n("div", { className: "nm-kpi-val nm-num" }, `${ye.length} VIP / ${Te.length} pool`),
          n(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${G.length} modelos VIP (${H.length} em uso, ${s.vipModels.length} marcados)`
          )
        ),
        n(
          "div",
          { className: "nm-kpi-card" },
          n("span", { className: "nm-kpi-label" }, "Circuit breaker (quarentena)"),
          n(
            "div",
            { className: "nm-kpi-val nm-num", style: { color: I.length > 0 ? "var(--nm-danger)" : "var(--nm-ok)" } },
            `${I.length} isolado${I.length === 1 ? "" : "s"}`
          ),
          n(
            "div",
            { style: { fontSize: "11px", color: "var(--nm-muted)" } },
            I.length > 0 ? "Auto-expira após cooldown" : "Nenhum modelo em quarentena"
          )
        ),
        n(
          "div",
          { className: "nm-kpi-card" },
          n("span", { className: "nm-kpi-label" }, "Benchmark tool-calling"),
          n("div", { className: "nm-kpi-val nm-num" }, X.length > 0 ? `${be}/${X.length} OK` : "Não rodado"),
          n(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            x || (Pe > 0 ? `${Pe} modelo(s) com erro ou sem TC` : "Valida tool_calls, stream e latência")
          )
        )
      ),
      // 2. Controles do Autopiloto + Ações Rápidas
      n(
        "div",
        {
          className: "nm-card-pad",
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px"
          }
        },
        n(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" } },
          n(
            "label",
            { style: { display: "inline-flex", alignItems: "center", gap: "7px", fontSize: "12px", fontWeight: 600, cursor: "pointer" } },
            n("input", {
              type: "checkbox",
              className: "nm-check",
              checked: i.enabled,
              onChange: (T) => c({ ...i, enabled: !!T.target.checked })
            }),
            "Auto-Failover Inteligente"
          ),
          n(
            "label",
            { style: { display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11.5px", color: "var(--nm-fg-secondary)", cursor: "pointer" } },
            n("input", {
              type: "checkbox",
              className: "nm-check",
              checked: i.wakeOnFailover,
              onChange: (T) => c({ ...i, wakeOnFailover: !!T.target.checked })
            }),
            "Acordar agente após troca"
          ),
          n(
            "label",
            { style: { display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11.5px", color: "var(--nm-fg-secondary)", cursor: "pointer" } },
            n("input", {
              type: "checkbox",
              className: "nm-check",
              checked: s.autoProtectAnthropic,
              onChange: (T) => d({ ...s, autoProtectAnthropic: !!T.target.checked })
            }),
            "Travar toda Anthropic como VIP"
          )
        ),
        n(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "soft",
              onClick: Be
            },
            "Proteger VIPs (1-clique)"
          ),
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "primary",
              "data-bench-vip-all": "true",
              disabled: h || G.length === 0,
              onClick: () => ge("vip_all"),
              title: `Testa todos os ${G.length} modelos VIP`
            },
            h && N === "vip_all" ? "Testando VIPs..." : `Testar VIPs (${G.length})`
          ),
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "soft",
              "data-bench-in-use": "true",
              disabled: h || Y.length === 0,
              onClick: () => ge("in_use"),
              title: `Testa todos os ${Y.length} modelos distintos configurados nos agentes do Buzz agora`
            },
            h && N === "in_use" ? "Testando em uso..." : `Testar em Uso (${Y.length})`
          ),
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: h,
              onClick: () => ge("auto_top"),
              title: "Testa os 8 melhores candidatos do pool automático para workers"
            },
            h && N === "auto_top" ? "Testando Pool..." : "Bench Pool Auto (Top 8)"
          )
        )
      ),
      // 3. Quarentena / Circuit Breaker
      I.length > 0 && n(
        "div",
        { className: "nm-card" },
        n(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "10px 14px",
              borderBottom: "1px solid var(--nm-border)",
              flexWrap: "wrap",
              gap: "8px"
            }
          },
          n("span", { style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-danger)" } }, `Circuit Breaker — ${I.length} modelo(s) em quarentena`),
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              onClick: () => {
                ar(), u(), w({ type: "info", text: "Quarentena limpa para todos os modelos." });
              },
              style: { padding: "4px 9px", fontSize: "11px" }
            },
            "Liberar todos"
          )
        ),
        I.map(
          (T) => n(
            "div",
            { key: T.model, className: "nm-list-row", style: { flexWrap: "wrap", gap: "8px" } },
            n(
              "div",
              { style: { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0, flex: "1 1 200px" } },
              n(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                Xe(e, { model: T.model, size: 14, hostUI: C }),
                n("span", { style: { fontSize: "12px", fontWeight: 600 }, title: T.model }, We(T.model)),
                n("span", { className: "nm-pill", "data-tone": "danger" }, T.errorKind),
                n("span", { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } }, `expira em ${rc(T.expiresAt)}`)
              ),
              n("div", { style: { fontSize: "11px", color: "var(--nm-muted)", wordBreak: "break-word" } }, `${T.reason}${T.lastAgent ? ` (${T.lastAgent})` : ""}`)
            ),
            n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                onClick: () => {
                  ar(T.model), u();
                },
                style: { padding: "4px 9px", fontSize: "11px" }
              },
              "Liberar"
            )
          )
        )
      ),
      // 4. Escudo VIP
      n(
        "div",
        { className: "nm-card-pad", style: { display: "flex", flexDirection: "column", gap: "10px", minWidth: 0 } },
        n(
          "div",
          { style: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" } },
          n("span", { style: { fontSize: "12.5px", fontWeight: 600 } }, "Escadas VIP no roteador local"),
          n(
            "span",
            { style: { fontSize: "11px", color: "var(--nm-muted)" } },
            z ? "Sincronizado com group/vip-iris e group/vip-leadership" : "Carregando model-control-plane.json..."
          )
        ),
        n(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "8px", minWidth: 0 } },
          n(
            "div",
            { className: "nm-ap-ladder-row" },
            n("span", { className: "nm-pill", "data-tone": "warn", style: { minWidth: "100px", justifyContent: "center" } }, "tier/vip-iris"),
            n("input", {
              type: "text",
              className: "nm-input nm-mono nm-ap-ladder-input",
              value: P,
              onChange: (T) => te(T.target.value),
              placeholder: "gemini-4-hydrogen-sonar, gemini-4-hydrogen-high, claude-sonnet-4-6"
            }),
            n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "soft",
                disabled: V === "tier/vip-iris",
                onClick: () => $e("tier/vip-iris", P)
              },
              V === "tier/vip-iris" ? "Salvando..." : "Salvar Iris"
            )
          ),
          n(
            "div",
            { className: "nm-ap-ladder-row" },
            n("span", { className: "nm-pill", "data-tone": "info", style: { minWidth: "100px", justifyContent: "center" } }, "tier/diretoria"),
            n("input", {
              type: "text",
              className: "nm-input nm-mono nm-ap-ladder-input",
              value: j,
              onChange: (T) => K(T.target.value),
              placeholder: "gemini-4-hydrogen-high, claude-sonnet-4-6, gemini-4-hydrogen-sonar"
            }),
            n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "soft",
                disabled: V === "tier/diretoria",
                onClick: () => $e("tier/diretoria", j)
              },
              V === "tier/diretoria" ? "Salvando..." : "Salvar Diretoria"
            )
          )
        ),
        G.length > 0 && n(
          "div",
          { style: { fontSize: "11px", color: "var(--nm-muted)", lineHeight: "1.45", wordBreak: "break-word" } },
          n("strong", { style: { color: "var(--nm-fg-secondary)", fontWeight: 600 } }, `Modelos incluídos em "Testar VIPs (${G.length})": `),
          n("span", { className: "nm-mono" }, G.join(", "))
        ),
        pe.length > 0 && n(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "6px", paddingTop: "4px" } },
          pe.map((T) => {
            var Ie;
            const oe = Qt(T.name || T.key, s), ue = String(((Ie = T.config) == null ? void 0 : Ie.model) || "padrão"), re = We(ue), he = de(ue), xe = he ? he.online ? he.toolCallOk ? "var(--nm-ok)" : "var(--nm-warn)" : "var(--nm-danger)" : null, Z = he ? he.online ? he.toolCallOk ? `Bench OK, Tool-Calling válido (${he.latencyMs ?? "?"} ms, ${he.qualityScore}/100)` : `Respondeu mas falhou em Tool-Calling (${he.qualityScore}/100)` : `Falha no Bench: ${he.errorMsg || he.errorKind}` : "Modelo ainda não testado no Bench";
            return n(
              "div",
              {
                key: T.key,
                className: "nm-surface",
                title: Z,
                style: {
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  padding: "4px 8px",
                  fontSize: "11px",
                  maxWidth: "100%",
                  borderColor: he && (!he.online || !he.toolCallOk) ? "var(--nm-danger)" : oe ? "var(--nm-warn-border)" : "var(--nm-border)"
                }
              },
              xe && n("span", {
                style: {
                  width: "7px",
                  height: "7px",
                  borderRadius: "999px",
                  backgroundColor: xe,
                  flexShrink: 0
                }
              }),
              n("span", { style: { fontWeight: 600 } }, T.name || T.key),
              n("span", { style: { fontSize: "10.5px", color: "var(--nm-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, re),
              n(
                "button",
                {
                  type: "button",
                  className: "nm-pill",
                  "data-tone": oe ? "warn" : "info",
                  onClick: () => d(Gn(s, T.name || T.key)),
                  title: oe ? "Agente VIP protegido (clique para mover ao Pool Auto)" : "Agente no Pool Auto (clique para promover a VIP)",
                  style: { cursor: "pointer" }
                },
                oe ? "VIP" : "Pool"
              ),
              n(
                "button",
                {
                  type: "button",
                  className: "nm-btn",
                  "data-variant": "ghost",
                  disabled: U === T.key,
                  onClick: () => Le(T),
                  title: "Forçar failover inteligente agora",
                  style: { padding: "1px 5px", fontSize: "10px" }
                },
                U === T.key ? "..." : "Trocar"
              )
            );
          })
        )
      ),
      // 5. Resultados do Benchmark de Qualidade (sem rolagem lateral)
      X.length > 0 && n(
        "div",
        { className: "nm-card", style: { minWidth: 0 } },
        n(
          "div",
          {
            style: {
              padding: "10px 14px",
              borderBottom: "1px solid var(--nm-border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "8px"
            }
          },
          n(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
            n("span", { style: { fontSize: "12px", fontWeight: 600 } }, `Benchmark de qualidade real (${q.length}/${X.length})`),
            n(
              "div",
              { className: "nm-segmented", style: { flexWrap: "wrap" } },
              [
                { id: "all", label: `Todos (${X.length})` },
                { id: "vip", label: `VIPs (${Ne})` },
                { id: "in_use", label: `Em uso (${J})` },
                { id: "ok", label: `TC OK (${be})` },
                { id: "issues", label: `Com problema (${Pe})` }
              ].map(
                (T) => n(
                  "button",
                  {
                    key: T.id,
                    type: "button",
                    className: "nm-seg-btn",
                    "data-active": E === T.id ? "true" : "false",
                    onClick: () => L(T.id),
                    style: { fontSize: "10.5px", padding: "3px 7px" }
                  },
                  T.label
                )
              )
            )
          ),
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "ghost",
              onClick: $,
              style: { fontSize: "11px", padding: "3px 8px" }
            },
            "Limpar histórico"
          )
        ),
        n(
          "div",
          { className: "nm-ap-table-wrap" },
          n(
            "table",
            { className: "nm-ap-table" },
            n(
              "colgroup",
              null,
              n("col", { style: { width: "31%" } }),
              n("col", { style: { width: "11%" } }),
              n("col", { style: { width: "10%" } }),
              n("col", { style: { width: "10%" } }),
              n("col", { style: { width: "10%" } }),
              n("col", { style: { width: "18%" } }),
              n("col", { style: { width: "10%" } })
            ),
            n(
              "thead",
              null,
              n(
                "tr",
                null,
                n("th", null, "Modelo"),
                n("th", null, "Escopo"),
                n("th", { className: "nm-ap-num" }, "Nota"),
                n("th", null, "TC / Stream"),
                n("th", { className: "nm-ap-num" }, "Latência"),
                n("th", null, "Estado / erro"),
                n("th", { className: "nm-ap-num" }, "Ação")
              )
            ),
            n(
              "tbody",
              null,
              q.length === 0 ? n(
                "tr",
                null,
                n("td", { colSpan: 7, style: { padding: "18px", textAlign: "center", color: "var(--nm-muted)", fontSize: "11.5px" } }, "Nenhum modelo testado neste filtro.")
              ) : q.slice(0, 30).map((T) => {
                const oe = ce.has(zt(T.model)), ue = Q.has(zt(T.model)), re = A === T.model;
                return n(
                  "tr",
                  { key: T.model },
                  n(
                    "td",
                    { title: T.model },
                    n(
                      "div",
                      { style: { display: "flex", alignItems: "center", gap: "6px", minWidth: 0 } },
                      Xe(e, { model: T.model, groupId: T.group, size: 14, hostUI: C }),
                      n(
                        "span",
                        { style: { fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis" } },
                        We(T.model)
                      )
                    )
                  ),
                  n(
                    "td",
                    null,
                    oe ? n("span", { className: "nm-pill", "data-tone": "warn", style: { fontSize: "9.5px" } }, "VIP") : ue ? n("span", { className: "nm-pill", "data-tone": "info", style: { fontSize: "9.5px" } }, "Em uso") : n("span", { style: { fontSize: "10px", color: "var(--nm-muted)" } }, "Pool")
                  ),
                  n(
                    "td",
                    {
                      className: "nm-ap-num",
                      style: {
                        fontWeight: 700,
                        color: T.qualityScore >= 75 ? "var(--nm-ok)" : T.qualityScore >= 40 ? "var(--nm-warn)" : "var(--nm-danger)"
                      }
                    },
                    `${T.qualityScore}/100`
                  ),
                  n(
                    "td",
                    null,
                    n("span", { className: "nm-pill", "data-tone": T.toolCallOk ? "ok" : "danger" }, T.toolCallOk ? "TC OK" : "Sem TC")
                  ),
                  n("td", { className: "nm-ap-num", style: { color: "var(--nm-muted)" } }, T.latencyMs !== null ? `${T.latencyMs}ms` : "—"),
                  n("td", { style: { fontSize: "11px", color: T.online ? "var(--nm-muted)" : "var(--nm-danger)" }, title: T.errorMsg || "Saudável" }, T.errorMsg || "Saudável"),
                  n(
                    "td",
                    { className: "nm-ap-num" },
                    n(
                      "button",
                      {
                        type: "button",
                        className: "nm-btn",
                        disabled: re || h,
                        onClick: () => Me(T.model),
                        style: { padding: "3px 7px", fontSize: "10px" }
                      },
                      re ? "..." : "Testar"
                    )
                  )
                );
              })
            )
          )
        ),
        n(
          "div",
          { className: "nm-ap-cards" },
          q.slice(0, 30).map((T) => {
            const oe = A === T.model;
            return n(
              "div",
              { key: `bcard-${T.model}`, className: "nm-ap-card" },
              n(
                "div",
                { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" } },
                n(
                  "div",
                  { style: { display: "flex", alignItems: "center", gap: "6px", minWidth: 0 } },
                  Xe(e, { model: T.model, groupId: T.group, size: 14, hostUI: C }),
                  n(
                    "span",
                    { style: { fontSize: "12px", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, title: T.model },
                    We(T.model)
                  )
                ),
                n("span", { className: "nm-num", style: { fontWeight: 700, fontSize: "12px" } }, `${T.qualityScore}/100`)
              ),
              n(
                "div",
                { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px", flexWrap: "wrap", fontSize: "11px", color: "var(--nm-muted)" } },
                n("span", null, `${T.toolCallOk ? "TC OK" : "Sem TC"} / ${T.latencyMs !== null ? `${T.latencyMs}ms` : "—"} / ${T.errorMsg || "Saudável"}`),
                n(
                  "button",
                  {
                    type: "button",
                    className: "nm-btn",
                    disabled: oe || h,
                    onClick: () => Me(T.model),
                    style: { padding: "2px 7px", fontSize: "10px" }
                  },
                  oe ? "..." : "Re-testar"
                )
              )
            );
          })
        )
      ),
      // 6. Histórico de Failovers (sem rolagem lateral)
      n(
        "div",
        { className: "nm-card", style: { minWidth: 0 } },
        n(
          "div",
          { style: { padding: "10px 14px", borderBottom: "1px solid var(--nm-border)", fontSize: "12px", fontWeight: 600 } },
          `Telemetria de failovers (${f.length})`
        ),
        f.length === 0 ? n(
          "div",
          { style: { padding: "20px", textAlign: "center", fontSize: "12px", color: "var(--nm-muted)" } },
          "Nenhum failover disparado ainda. O watchdog monitora erros reais (404, weekly limit, stream ended, malformed_function_call) e troca automaticamente."
        ) : n(
          e.Fragment,
          null,
          n(
            "div",
            { className: "nm-ap-table-wrap" },
            n(
              "table",
              { className: "nm-ap-table" },
              n(
                "colgroup",
                null,
                n("col", { style: { width: "11%" } }),
                n("col", { style: { width: "16%" } }),
                n("col", { style: { width: "28%" } }),
                n("col", { style: { width: "22%" } }),
                n("col", { style: { width: "10%" } }),
                n("col", { style: { width: "13%" } })
              ),
              n(
                "thead",
                null,
                n("tr", null, ["Hora", "Agente", "Troca", "Erro", "Origem", "Resultado"].map((T) => n("th", { key: T }, T)))
              ),
              n(
                "tbody",
                null,
                f.slice(0, 15).map((T) => {
                  const oe = Zo(T), ue = `${T.fromModel ? We(T.fromModel) : "—"} → ${T.toModel ? We(T.toModel) : "bloqueado"}`;
                  return n(
                    "tr",
                    { key: T.id },
                    n("td", { className: "nm-num", style: { fontSize: "11.5px", color: "var(--nm-muted)" } }, rr(T.timestamp)),
                    n(
                      "td",
                      null,
                      n("span", { style: { fontWeight: 600 } }, T.agentName),
                      T.isVip && n("span", { className: "nm-pill", "data-tone": "warn", style: { marginLeft: "6px", fontSize: "9.5px" } }, "VIP")
                    ),
                    n(
                      "td",
                      { style: { fontSize: "11px" }, title: `${T.fromModel || "—"} → ${T.toModel || "bloqueado"}` },
                      ue
                    ),
                    n(
                      "td",
                      { title: oe.detail },
                      n("span", { className: "nm-pill", "data-tone": oe.badge === "manual" ? "info" : "danger" }, oe.badge)
                    ),
                    n("td", { style: { fontSize: "11.5px", color: "var(--nm-muted)" } }, T.trigger),
                    n(
                      "td",
                      null,
                      n(
                        "span",
                        { className: "nm-pill", "data-tone": T.applied ? "ok" : "warn" },
                        T.applied ? T.wokeAgent ? "Aplicado + Wake" : "Aplicado" : "Protegido"
                      )
                    )
                  );
                })
              )
            )
          ),
          n(
            "div",
            { className: "nm-ap-cards" },
            f.slice(0, 15).map((T) => {
              const oe = Zo(T);
              return n(
                "div",
                { key: `fcard-${T.id}`, className: "nm-ap-card" },
                n(
                  "div",
                  { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" } },
                  n("span", { style: { fontWeight: 600, fontSize: "12px" } }, T.agentName),
                  n("span", { className: "nm-pill", "data-tone": T.applied ? "ok" : "warn", style: { fontSize: "10px" } }, T.applied ? "Aplicado" : "Protegido")
                ),
                n("div", { style: { fontSize: "11px", color: "var(--nm-fg-secondary)", wordBreak: "break-word" } }, `${T.fromModel ? We(T.fromModel) : "—"} → ${T.toModel ? We(T.toModel) : "bloqueado"}`),
                n("div", { style: { fontSize: "10.5px", color: "var(--nm-muted)" } }, `${rr(T.timestamp)} / ${oe.badge} / ${T.trigger}`)
              );
            })
          )
        )
      )
    );
  };
}
const ic = `
.nm-lr-root {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}
.nm-lr-root *, .nm-lr-root *::before, .nm-lr-root *::after {
  box-sizing: border-box;
}
.nm-lr-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 12px;
}
.nm-lr-table th {
  padding: 6px 8px;
  font-weight: 500;
  text-align: left;
  color: var(--nm-muted);
  border-bottom: 1px solid var(--border-primary, var(--nm-border));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nm-lr-table td {
  padding: 6px 8px;
  border-bottom: 1px solid var(--border-primary, var(--nm-border));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
}
.nm-lr-table th.nm-lr-num,
.nm-lr-table td.nm-lr-num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.nm-lr-cards {
  display: none;
  flex-direction: column;
  gap: 8px;
}
.nm-lr-card {
  border: 1px solid var(--border-primary, var(--nm-border));
  border-radius: 8px;
  padding: 10px 12px;
  background: var(--surface-inset, var(--nm-inset));
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.nm-lr-pill-model {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  min-width: 0;
}
.nm-lr-pill-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}
@media (max-width: 720px) {
  .nm-lr-table-wrap { display: none; }
  .nm-lr-cards { display: flex; }
}
`, lc = [
  { alias: "tier/vip-iris", groupKey: "group/vip-iris", label: "VIP Iris (CEO)", badge: "VIP (Sticky Retry 2×5s)" },
  { alias: "tier/diretoria", groupKey: "group/vip-leadership", label: "Diretoria e Conselho", badge: "VIP" },
  { alias: "tier/frontier", groupKey: "group/frontier", label: "Frontier / Arquitetura (Pool Auto)" },
  { alias: "tier/reasoning", groupKey: "group/reasoning", label: "Raciocínio / QA (Pool Auto)" },
  { alias: "tier/code", groupKey: "group/code", label: "Código / Dev (Pool Auto)" },
  { alias: "tier/fast", groupKey: "group/fast", label: "Rápido / Operações (Pool Auto)" }
], ss = [
  { id: "nexusmind_openai", shortLabel: "OpenAI", label: "OpenAI / Nvidia / Mistral (nexusmind_openai)" },
  { id: "nexusmind_anthropic", shortLabel: "Anthropic", label: "Anthropic Claude (nexusmind_anthropic)" },
  { id: "nexusmind_antigravity", shortLabel: "Antigravity", label: "Antigravity / Gemini (nexusmind_antigravity)" },
  { id: "nexusmind_grok", shortLabel: "Grok", label: "xAI Grok (nexusmind_grok)" }
];
function $n(t) {
  const a = ss.find((e) => e.id === t);
  return a ? a.shortLabel : String(t || "OpenAI").replace(/^nexusmind_/, "");
}
function cc(t) {
  if (!t || t < 0) return "—";
  if (t < 60) return `${Math.round(t)}s`;
  if (t < 3600) return `${Math.floor(t / 60)}m ${Math.round(t % 60)}s`;
  const a = Math.floor(t / 3600), e = Math.floor(t % 3600 / 60);
  return `${a}h ${e}m`;
}
function Bn(t) {
  if (!t) return "—";
  try {
    return new Date(t).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  } catch {
    return t.slice(11, 19) || "—";
  }
}
function dc(t) {
  const a = t.react, e = a.createElement;
  return function(o) {
    const [r, l] = a.useState(null), [s, d] = a.useState(null), [i, c] = a.useState(null), [m, u] = a.useState({}), [p, g] = a.useState(null), [f, b] = a.useState(null), [v, w] = a.useState("nexusmind_anthropic"), [C, h] = a.useState(""), [M, N] = a.useState(""), [k, x] = a.useState("0"), [y, A] = a.useState(null), S = a.useMemo(() => {
      if (Array.isArray(o.models) && o.models.length > 0) return o.models;
      try {
        const F = localStorage.getItem("nexusmind_cached_models");
        return F ? JSON.parse(F) : [];
      } catch {
        return [];
      }
    }, [o.models]), E = a.useMemo(() => {
      const F = S.filter((Y) => (Array.isArray(Y == null ? void 0 : Y.groups) ? Y.groups : Y != null && Y.primaryGroup ? [Y.primaryGroup] : []).includes(v)).map((Y) => String((Y == null ? void 0 : Y.id) || "").trim()).filter(Boolean), H = Array.from(new Set(F)).sort((Y, G) => Y.localeCompare(G));
      return H.length > 0 ? H : v === "nexusmind_anthropic" ? ["claude-sonnet-4-6", "claude-opus-4-6", "claude-sonnet-5-5", "claude-opus-5-5", "claude-haiku-5-5"] : v === "nexusmind_antigravity" ? ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-3.8-flash", "claude-opus-4-6-thinking"] : v === "nexusmind_grok" ? ["grok-4.5", "grok-4", "grok-3"] : [
        "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
        "nvidia/nvidia/nemotron-3.5-bolt-e4b",
        "nvidia/mistralai/mistral-large-4-1t-a52b",
        "gpt-6.1-terra",
        "gpt-6.2-sol"
      ];
    }, [S, v]);
    a.useEffect(() => {
      E.includes(C) || h(E[0] || "");
    }, [E, C]);
    const L = a.useCallback(async () => {
      const [F, H] = await Promise.all([on(t), La(t)]);
      l(F), d(H);
    }, []);
    a.useEffect(() => {
      L();
      const F = setInterval(() => {
        L();
      }, 8e3);
      return () => clearInterval(F);
    }, [L]);
    const U = async (F, H) => {
      var Y;
      c(F);
      try {
        const G = await H();
        (Y = o.onNotify) == null || Y.call(o, { type: G.ok ? "success" : "error", text: G.message }), await L();
      } finally {
        c(null);
      }
    }, R = async (F) => {
      var H;
      g(F);
      try {
        const Y = await Mr(t, F);
        u((G) => ({ ...G, [F]: Y })), (H = o.onNotify) == null || H.call(o, {
          type: Y.ok ? "success" : "error",
          text: Y.ok ? `${F} → ${Y.actualModel || "OK"} (${Y.provider || "router"}, hop ${Y.hop}, ${Y.latencyMs}ms)` : `${F} falhou: ${Y.error || `HTTP ${Y.status}`}`
        }), await L();
      } finally {
        g(null);
      }
    }, z = async (F, H) => {
      var Y;
      A(F);
      try {
        const G = await Ar(t, F, H);
        (Y = o.onNotify) == null || Y.call(o, { type: G.ok ? "success" : "error", text: G.message }), await L();
      } finally {
        A(null);
      }
    }, O = async (F, H, Y, G) => {
      const ce = Y + G;
      if (ce < 0 || ce >= H.length) return;
      const Q = H.map((I) => ({ model: I.model, provider: I.provider })), [de] = Q.splice(Y, 1);
      Q.splice(ce, 0, de), await z(F, Q);
    }, P = async (F, H, Y) => {
      var ce;
      if (H.length <= 1) {
        (ce = o.onNotify) == null || ce.call(o, { type: "error", text: "Mantenha pelo menos 1 modelo no tier ou clique em 'Voltar p/ Auto'." });
        return;
      }
      const G = H.filter((Q, de) => de !== Y).map((Q) => ({ model: Q.model, provider: Q.provider }));
      await z(F, G);
    }, te = async (F, H) => {
      var Q;
      const Y = M.trim() || C.trim();
      if (!Y) {
        (Q = o.onNotify) == null || Q.call(o, { type: "error", text: "Selecione ou digite um modelo para adicionar." });
        return;
      }
      const G = H.filter((de) => !(de.model.toLowerCase() === Y.toLowerCase() && de.provider.toLowerCase() === v.toLowerCase())).map((de) => ({ model: de.model, provider: de.provider })), ce = { model: Y, provider: v };
      if (k === "last")
        G.push(ce);
      else {
        const de = Math.max(0, Math.min(G.length, Number(k) || 0));
        G.splice(de, 0, ce);
      }
      N(""), await z(F, G);
    }, j = async (F) => {
      var H;
      A(F);
      try {
        const Y = await Ks(t, F);
        (H = o.onNotify) == null || H.call(o, { type: Y.ok ? "success" : "error", text: Y.message }), await L();
      } finally {
        A(null);
      }
    }, K = !!(r != null && r.online), V = (r == null ? void 0 : r.open_circuits) || {}, D = (r == null ? void 0 : r.open_provider_circuits) || {}, Se = new Set((r == null ? void 0 : r.manualTierGroups) || []), pe = Object.keys(V).length + Object.keys(D).length, ye = Object.entries((s == null ? void 0 : s.absorbed_errors) || {}), Te = ye.reduce((F, [, H]) => F + Number(H || 0), 0), se = ((s == null ? void 0 : s.recent_events) || []).slice(0, 15);
    return e(
      "div",
      { className: "nm-lr-root" },
      e("style", { "data-local-router-style": "true" }, ic),
      // 1. Barra de Controle do Daemon Local
      e(
        "div",
        {
          className: "nm-surface",
          style: {
            padding: "12px 14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
            minWidth: 0
          }
        },
        e(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", minWidth: 0 } },
          e(
            "span",
            {
              className: "nm-pill",
              "data-tone": K ? "ok" : "err",
              style: { fontSize: "11px", fontWeight: 600 }
            },
            K ? "Online" : "Offline"
          ),
          e(
            "span",
            { className: "nm-mono", style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-fg)", wordBreak: "break-all" } },
            Bs
          ),
          K && e(
            "span",
            { className: "nm-num", style: { fontSize: "11.5px", color: "var(--nm-muted)" } },
            `v${(r == null ? void 0 : r.version) || "2.0"}, PID ${(r == null ? void 0 : r.pid) || "—"}, uptime ${cc(r == null ? void 0 : r.uptime_sec)}`
          )
        ),
        e(
          "div",
          { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "primary",
              disabled: i !== null,
              onClick: () => U("start", () => Ds(t))
            },
            i === "start" ? "Iniciando..." : K ? "Reiniciar" : "Iniciar Roteador"
          ),
          K && e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: i !== null,
              onClick: () => U("stop", () => qs(t))
            },
            i === "stop" ? "Parando..." : "Parar"
          ),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: i !== null || !K,
              onClick: () => U("reset", () => Cr(t))
            },
            i === "reset" ? "Limpando..." : "Resetar Circuitos"
          ),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: i !== null,
              onClick: () => U("register", () => Nr(t))
            },
            i === "register" ? "Registrando..." : "Registrar Goose e Pi"
          ),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: i !== null,
              onClick: () => U("discover", () => Us(t, { maxModels: 80 }))
            },
            i === "discover" ? "Testando 4 APIs..." : "Descobrir e Testar (4 APIs)"
          ),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: i !== null,
              onClick: () => U("launchagent", () => js(t))
            },
            i === "launchagent" ? "Instalando..." : "Auto-Start macOS"
          ),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "ghost",
              onClick: () => void L()
            },
            "Atualizar"
          )
        )
      ),
      // 2. KPI Strip (4 cards)
      e(
        "div",
        { className: "nm-kpi-grid" },
        e(
          "div",
          { className: "nm-kpi-card" },
          e("span", { className: "nm-kpi-label" }, "Taxa de sucesso"),
          e("div", { className: "nm-kpi-val nm-num" }, `${((s == null ? void 0 : s.success_rate_pct) ?? 100).toFixed(1)}%`),
          e(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${(s == null ? void 0 : s.ok_count) ?? 0}/${(s == null ? void 0 : s.window_size) ?? 0} HTTP 200, ${(s == null ? void 0 : s.failed_count) ?? 0} falhas`
          )
        ),
        e(
          "div",
          { className: "nm-kpi-card" },
          e("span", { className: "nm-kpi-label" }, "Recuperações em voo"),
          e("div", { className: "nm-kpi-val nm-num" }, String((s == null ? void 0 : s.hops_recovered) ?? 0)),
          e(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${Te} erro(s) upstream absorvidos`
          )
        ),
        e(
          "div",
          { className: "nm-kpi-card" },
          e("span", { className: "nm-kpi-label" }, "Latência mediana (p50)"),
          e(
            "div",
            { className: "nm-kpi-val nm-num" },
            s != null && s.p50_latency_ms ? `${(s.p50_latency_ms / 1e3).toFixed(2)}s` : "—"
          ),
          e(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            "Circuit breaker de latência ativo (60s/120s)"
          )
        ),
        e(
          "div",
          { className: "nm-kpi-card" },
          e("span", { className: "nm-kpi-label" }, "Circuitos abertos"),
          e("div", { className: "nm-kpi-val nm-num" }, String(pe)),
          e(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${Object.keys(V).length} modelo(s), ${Object.keys(D).length} provedor(es)`
          )
        )
      ),
      // 3. Circuitos Abertos
      pe > 0 && e(
        "div",
        {
          className: "nm-surface",
          style: {
            padding: "12px 14px",
            borderColor: "var(--nm-warn-border)",
            display: "flex",
            flexDirection: "column",
            gap: "8px"
          }
        },
        e(
          "div",
          { style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-warn)" } },
          "Circuit breakers ativos (cooldown 180s)"
        ),
        e(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "8px" } },
          ...Object.entries(D).map(
            ([F, H]) => e(
              "span",
              { key: `prov-${F}`, className: "nm-pill nm-num", "data-tone": "err", title: H.reason },
              `Provedor ${F} (${Math.round(H.remaining_sec)}s)`
            )
          ),
          ...Object.entries(V).map(
            ([F, H]) => e(
              "span",
              { key: `mod-${F}`, className: "nm-pill nm-num", "data-tone": "warn", title: H.reason },
              `${We(F)} (${Math.round(H.remaining_sec)}s)`
            )
          )
        )
      ),
      // 3.5 Cobertura das 4 APIs
      (r == null ? void 0 : r.discovery_report) && e(
        "div",
        {
          className: "nm-surface",
          style: {
            padding: "10px 14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px",
            fontSize: "11.5px"
          }
        },
        e(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          e("span", { style: { fontWeight: 600, color: "var(--nm-fg)" } }, "Cobertura 4 APIs:"),
          ...(r.discovery_report.apis || []).map(
            (F) => e(
              "span",
              {
                key: F.provider,
                className: "nm-pill nm-num",
                "data-tone": (F.approvedCount || 0) > 0 ? "ok" : F.online ? void 0 : "err",
                style: { fontSize: "10.5px", display: "inline-flex", alignItems: "center", gap: "5px" }
              },
              Xe(a, { platform: F.platform, groupId: F.provider, size: 12, hostUI: o.hostUI }),
              `${F.platform}: ${F.approvedCount ?? 0} aprov. / ${F.rawCount} cat.`
            )
          )
        ),
        e(
          "span",
          { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
          `${r.discovery_report.autoApprovedCount ?? 0} auto, ${r.discovery_report.vipApprovedCount ?? 0} VIP (${Bn(r.discovery_report.updatedAt)})`
        )
      ),
      // 4. Escadas Ativas por Tier (com Editor Manual de API + Modelo + Posição)
      e(
        "div",
        {
          className: "nm-surface",
          "data-tier-ladder-editor": "true",
          style: { padding: "12px 14px", display: "flex", flexDirection: "column", gap: "10px", minWidth: 0 }
        },
        e(
          "div",
          { style: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px" } },
          e(
            "span",
            { style: { fontSize: "13px", fontWeight: 600, color: "var(--nm-fg)" } },
            "Escadas de failover por tier"
          ),
          e(
            "span",
            { style: { fontSize: "11px", color: "var(--nm-muted)" } },
            "Clique em Editar em qualquer tier para escolher API, modelo e posição (#1 ao último)"
          )
        ),
        e(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "8px", minWidth: 0 } },
          lc.map((F) => {
            var I;
            const H = ((I = r == null ? void 0 : r.tierFallbackGroups) == null ? void 0 : I[F.groupKey]) || [], Y = m[F.alias], G = p === F.alias, ce = f === F.groupKey, Q = Se.has(F.groupKey), de = y === F.groupKey;
            return e(
              "div",
              {
                key: F.alias,
                style: {
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  backgroundColor: "var(--surface-inset, var(--nm-inset))",
                  border: `1px solid ${ce ? "var(--nm-primary)" : "var(--border-primary, var(--nm-border))"}`,
                  minWidth: 0
                }
              },
              e(
                "div",
                {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "10px",
                    minWidth: 0
                  }
                },
                e(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: "6px", minWidth: 0, flex: "1 1 220px" } },
                  e(
                    "div",
                    { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                    e(
                      "code",
                      { className: "nm-mono", style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-fg)" } },
                      F.alias
                    ),
                    e("span", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, F.label),
                    F.badge && e(
                      "span",
                      { className: "nm-pill", "data-tone": "accent", style: { fontSize: "10px" } },
                      F.badge
                    ),
                    Q && e(
                      "span",
                      { className: "nm-pill", "data-tone": "ok", style: { fontSize: "10px" } },
                      "Ordem manual"
                    )
                  ),
                  e(
                    "div",
                    { style: { display: "flex", gap: "6px", flexWrap: "wrap", minWidth: 0 } },
                    H.length === 0 ? e("span", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, "Aguardando Control Plane...") : H.slice(0, 8).map((X, be) => {
                      const Pe = !!V[X.model.toLowerCase()], Ne = !!D[X.provider.toLowerCase()], J = Pe || Ne ? "warn" : be === 0 ? "ok" : void 0, q = We(X.model);
                      return e(
                        "span",
                        {
                          key: `${F.alias}-${X.provider}-${X.model}-${be}`,
                          className: "nm-pill nm-lr-pill-model",
                          "data-tone": J,
                          style: {
                            fontSize: "10.5px",
                            padding: ce ? "2px 6px" : void 0
                          },
                          title: `${X.model} (${X.provider})${Pe ? " — circuito modelo aberto" : Ne ? " — circuito provedor aberto" : ""}`
                        },
                        Xe(a, {
                          model: X.model,
                          groupId: X.provider,
                          size: 12,
                          hostUI: o.hostUI
                        }),
                        e("span", { className: "nm-lr-pill-text" }, `#${be + 1} ${q}`),
                        e(
                          "span",
                          { style: { opacity: 0.72, fontSize: "9.5px", flexShrink: 0 } },
                          `(${$n(X.provider)})`
                        ),
                        ce && e(
                          "span",
                          { style: { display: "inline-flex", alignItems: "center", gap: "2px", marginLeft: "3px", flexShrink: 0 } },
                          e(
                            "button",
                            {
                              type: "button",
                              disabled: de || be === 0,
                              onClick: () => void O(F.groupKey, H, be, -1),
                              title: "Subir colocação",
                              style: {
                                background: "transparent",
                                border: "none",
                                color: "inherit",
                                cursor: be === 0 ? "default" : "pointer",
                                opacity: be === 0 ? 0.3 : 0.9,
                                padding: "0 2px",
                                fontSize: "10px"
                              }
                            },
                            "◀"
                          ),
                          e(
                            "button",
                            {
                              type: "button",
                              disabled: de || be === H.length - 1,
                              onClick: () => void O(F.groupKey, H, be, 1),
                              title: "Descer colocação",
                              style: {
                                background: "transparent",
                                border: "none",
                                color: "inherit",
                                cursor: be === H.length - 1 ? "default" : "pointer",
                                opacity: be === H.length - 1 ? 0.3 : 0.9,
                                padding: "0 2px",
                                fontSize: "10px"
                              }
                            },
                            "▶"
                          ),
                          e(
                            "button",
                            {
                              type: "button",
                              disabled: de,
                              onClick: () => void P(F.groupKey, H, be),
                              title: "Remover deste tier",
                              style: {
                                background: "transparent",
                                border: "none",
                                color: "var(--nm-danger)",
                                cursor: "pointer",
                                padding: "0 2px",
                                fontSize: "11px",
                                fontWeight: 700
                              }
                            },
                            "×"
                          )
                        )
                      );
                    })
                  )
                ),
                e(
                  "div",
                  { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
                  Y && e(
                    "span",
                    {
                      className: "nm-pill nm-num",
                      "data-tone": Y.ok ? "ok" : "err",
                      style: { fontSize: "10.5px" }
                    },
                    Y.ok ? `${We(Y.actualModel || "OK")} (hop ${Y.hop}, ${Y.latencyMs}ms)` : `HTTP ${Y.status || "erro"}`
                  ),
                  Q && e(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      "data-variant": "ghost",
                      disabled: de,
                      onClick: () => void j(F.groupKey),
                      style: { fontSize: "10.5px", padding: "4px 8px" }
                    },
                    "Voltar p/ Auto"
                  ),
                  e(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      "data-variant": ce ? "primary" : void 0,
                      onClick: () => b(ce ? null : F.groupKey),
                      style: { fontSize: "11px", padding: "4px 10px" }
                    },
                    ce ? "Concluir" : "Editar"
                  ),
                  e(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      disabled: !K || G,
                      onClick: () => void R(F.alias),
                      style: { fontSize: "11px", padding: "4px 10px" }
                    },
                    G ? "Testando..." : "Testar"
                  )
                )
              ),
              ce && e(
                "div",
                {
                  style: {
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: "8px",
                    paddingTop: "8px",
                    borderTop: "1px dashed var(--border-primary, var(--nm-border))",
                    minWidth: 0
                  }
                },
                e(
                  "select",
                  {
                    className: "nm-select",
                    value: v,
                    onChange: (X) => w(String(X.target.value)),
                    title: "API / Provedor",
                    style: {
                      backgroundColor: "var(--bg-panel, var(--nm-surface))",
                      border: "1px solid var(--border-primary, var(--nm-border))",
                      color: "var(--text-primary, var(--nm-fg))",
                      borderRadius: "6px",
                      padding: "5px 8px",
                      fontSize: "11.5px",
                      maxWidth: "100%"
                    }
                  },
                  ss.map((X) => e("option", { key: X.id, value: X.id }, X.label))
                ),
                e(
                  "select",
                  {
                    className: "nm-select",
                    value: C,
                    onChange: (X) => h(String(X.target.value)),
                    title: "Modelo do catálogo desta API",
                    style: {
                      backgroundColor: "var(--bg-panel, var(--nm-surface))",
                      border: "1px solid var(--border-primary, var(--nm-border))",
                      color: "var(--text-primary, var(--nm-fg))",
                      borderRadius: "6px",
                      padding: "5px 8px",
                      fontSize: "11.5px",
                      flex: "1 1 180px",
                      minWidth: 0,
                      maxWidth: "100%"
                    }
                  },
                  E.map((X) => e("option", { key: X, value: X }, X))
                ),
                e("input", {
                  type: "text",
                  className: "nm-input",
                  placeholder: "ou digite ID exato do modelo...",
                  value: M,
                  onChange: (X) => N(String(X.target.value)),
                  style: {
                    backgroundColor: "var(--bg-panel, var(--nm-surface))",
                    border: "1px solid var(--border-primary, var(--nm-border))",
                    color: "var(--text-primary, var(--nm-fg))",
                    borderRadius: "6px",
                    padding: "5px 8px",
                    fontSize: "11.5px",
                    flex: "1 1 160px",
                    minWidth: 0,
                    maxWidth: "100%"
                  }
                }),
                e(
                  "select",
                  {
                    className: "nm-select",
                    value: k,
                    onChange: (X) => x(String(X.target.value)),
                    title: "Posição na escada",
                    style: {
                      backgroundColor: "var(--bg-panel, var(--nm-surface))",
                      border: "1px solid var(--border-primary, var(--nm-border))",
                      color: "var(--text-primary, var(--nm-fg))",
                      borderRadius: "6px",
                      padding: "5px 8px",
                      fontSize: "11.5px"
                    }
                  },
                  [
                    { v: "0", label: "#1 (Primeiro)" },
                    ...Array.from({ length: Math.max(4, H.length) }, (X, be) => ({
                      v: String(be + 1),
                      label: `#${be + 2}`
                    })),
                    { v: "last", label: "Último" }
                  ].map((X) => e("option", { key: X.v, value: X.v }, X.label))
                ),
                e(
                  "button",
                  {
                    type: "button",
                    className: "nm-btn",
                    "data-variant": "primary",
                    disabled: de,
                    onClick: () => void te(F.groupKey, H),
                    style: { fontSize: "11px", padding: "5px 12px" }
                  },
                  de ? "Salvando..." : "+ Adicionar na Posição"
                )
              )
            );
          })
        )
      ),
      // 5. Telemetria Recente (Últimas Requisições — sem rolagem lateral)
      e(
        "div",
        {
          className: "nm-surface",
          style: { padding: "12px 14px", display: "flex", flexDirection: "column", gap: "8px", minWidth: 0 }
        },
        e(
          "div",
          { style: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px" } },
          e(
            "span",
            { style: { fontSize: "13px", fontWeight: 600, color: "var(--nm-fg)" } },
            "Últimas requisições no roteador"
          ),
          ye.length > 0 && e(
            "span",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `Erros absorvidos: ${ye.slice(0, 3).map(([F, H]) => `${F} (${H}×)`).join(", ")}`
          )
        ),
        se.length === 0 ? e(
          "div",
          { style: { fontSize: "12px", color: "var(--nm-muted)", padding: "12px 0" } },
          "Nenhuma requisição registrada ainda em router-telemetry.jsonl."
        ) : e(
          a.Fragment,
          null,
          e(
            "div",
            { className: "nm-lr-table-wrap" },
            e(
              "table",
              { className: "nm-lr-table" },
              e(
                "colgroup",
                null,
                e("col", { style: { width: "11%" } }),
                e("col", { style: { width: "17%" } }),
                e("col", { style: { width: "30%" } }),
                e("col", { style: { width: "14%" } }),
                e("col", { style: { width: "10%" } }),
                e("col", { style: { width: "8%" } }),
                e("col", { style: { width: "10%" } })
              ),
              e(
                "thead",
                null,
                e(
                  "tr",
                  null,
                  e("th", null, "Hora"),
                  e("th", null, "Tier"),
                  e("th", null, "Modelo real"),
                  e("th", null, "Provedor"),
                  e("th", null, "Hop"),
                  e("th", null, "Estado"),
                  e("th", { className: "nm-lr-num" }, "Latência")
                )
              ),
              e(
                "tbody",
                null,
                se.map(
                  (F, H) => e(
                    "tr",
                    { key: `${F.ts}-${H}` },
                    e("td", { className: "nm-num", style: { color: "var(--nm-muted)" } }, Bn(F.ts)),
                    e("td", { className: "nm-mono", style: { color: "var(--nm-fg)" }, title: F.requested_model }, F.requested_model),
                    e(
                      "td",
                      { title: F.actual_model || "—" },
                      e(
                        "div",
                        { style: { display: "flex", alignItems: "center", gap: "6px", minWidth: 0 } },
                        F.actual_model && Xe(a, { model: F.actual_model, groupId: F.provider || void 0, size: 13, hostUI: o.hostUI }),
                        e(
                          "span",
                          { style: { overflow: "hidden", textOverflow: "ellipsis", color: "var(--nm-fg-secondary)" } },
                          F.actual_model ? We(F.actual_model) : "—"
                        )
                      )
                    ),
                    e("td", { style: { color: "var(--nm-muted)" } }, $n(F.provider)),
                    e(
                      "td",
                      null,
                      e(
                        "span",
                        {
                          className: "nm-pill nm-num",
                          "data-tone": F.hop > 0 ? "warn" : "ok",
                          style: { fontSize: "10.5px" }
                        },
                        F.sticky_attempt && F.sticky_attempt > 0 ? `sticky #${F.sticky_attempt}` : `hop ${F.hop}`
                      )
                    ),
                    e(
                      "td",
                      null,
                      e(
                        "span",
                        {
                          className: "nm-pill nm-num",
                          "data-tone": F.status === 200 ? "ok" : "err",
                          style: { fontSize: "10.5px" }
                        },
                        String(F.status)
                      )
                    ),
                    e(
                      "td",
                      { className: "nm-lr-num", style: { color: "var(--nm-muted)" } },
                      `${F.latency_ms}ms`
                    )
                  )
                )
              )
            )
          ),
          e(
            "div",
            { className: "nm-lr-cards" },
            se.map(
              (F, H) => e(
                "div",
                { key: `card-${F.ts}-${H}`, className: "nm-lr-card" },
                e(
                  "div",
                  { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" } },
                  e(
                    "div",
                    { style: { display: "flex", alignItems: "center", gap: "6px", minWidth: 0 } },
                    F.actual_model && Xe(a, { model: F.actual_model, groupId: F.provider || void 0, size: 14, hostUI: o.hostUI }),
                    e(
                      "span",
                      {
                        style: { fontSize: "12px", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
                        title: F.actual_model || F.requested_model
                      },
                      F.actual_model ? We(F.actual_model) : F.requested_model
                    )
                  ),
                  e(
                    "span",
                    { className: "nm-pill nm-num", "data-tone": F.status === 200 ? "ok" : "err", style: { fontSize: "10px" } },
                    String(F.status)
                  )
                ),
                e(
                  "div",
                  { style: { display: "flex", justifyContent: "space-between", gap: "8px", fontSize: "11px", color: "var(--nm-muted)", flexWrap: "wrap" } },
                  e("span", { className: "nm-mono" }, F.requested_model),
                  e("span", { className: "nm-num" }, `${$n(F.provider)} / hop ${F.hop} / ${F.latency_ms}ms / ${Bn(F.ts)}`)
                )
              )
            )
          )
        )
      )
    );
  };
}
const uc = "https://nexusmind.digital/api/v1", mc = "nexusmind_channel_monitor_v2_cache:", pc = [
  { value: "90m", label: "90 min" },
  { value: "24h", label: "24 h" },
  { value: "7d", label: "7 dias" },
  { value: "30d", label: "30 dias" }
];
function $a(t, a) {
  const e = new URLSearchParams();
  if (t != null && t.range && e.set("range", t.range), t != null && t.platforms && t.platforms.length > 0) {
    const o = t.platforms.map((r) => r.trim()).filter(Boolean);
    o.length > 0 && e.set("platform", o.join(","));
  }
  if (t != null && t.models && t.models.length > 0) {
    const o = t.models.map((r) => r.trim()).filter(Boolean);
    o.length > 0 && e.set("model", o.join(","));
  }
  if (t != null && t.group_ids && t.group_ids.length > 0) {
    const o = t.group_ids.filter((r) => Number.isInteger(r) && r > 0);
    o.length > 0 && e.set("group_id", o.join(","));
  }
  a && e.set("group_by", a);
  const n = e.toString();
  return n ? `?${n}` : "";
}
function fc(t) {
  var a, e;
  try {
    const n = (e = (a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : a.getItem) == null ? void 0 : e.call(a, t);
    if (!n) return null;
    const o = JSON.parse(n);
    return o && typeof o == "object" && "data" in o && typeof o.fetched_at == "string" ? o : null;
  } catch {
    return null;
  }
}
function gc(t, a, e) {
  var n, o;
  try {
    (o = (n = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : n.setItem) == null || o.call(
      n,
      t,
      JSON.stringify({ data: a, fetched_at: e })
    );
  } catch {
  }
}
function hc(t) {
  if (!t || !t.trim())
    return { ok: !1, error: "Resposta vazia do gateway" };
  let a;
  try {
    a = JSON.parse(t);
  } catch {
    return { ok: !1, error: "JSON inválido retornado pelo gateway" };
  }
  if (a && typeof a == "object" && "code" in a) {
    if (a.code !== 0) {
      const e = a.message || a.reason || `Erro API (code=${a.code})`;
      return { ok: !1, error: String(e) };
    }
    return { ok: !0, data: a.data };
  }
  return { ok: !0, data: a };
}
async function Ba(t, a, e, n, o, r) {
  var g;
  const l = (r != null && r.now ? r.now() : /* @__PURE__ */ new Date()).toISOString(), d = `${((r == null ? void 0 : r.baseUrl) || uc).replace(/\/+$/, "")}/channel-monitor-v2/${e}${n}`, i = (r == null ? void 0 : r.useCache) !== !1, c = `${mc}${e}${n}`, m = (f, b) => {
    if (i) {
      const v = fc(c);
      if (v && v.data !== null && v.data !== void 0)
        return {
          status: "stale",
          data: v.data,
          fetched_at: v.fetched_at,
          http_status: b,
          error: f,
          source: "cache"
        };
    }
    return {
      status: "error",
      data: null,
      fetched_at: l,
      http_status: b,
      error: f,
      source: "none"
    };
  }, u = String(a || "").trim();
  if (!u)
    return m("Token de autenticação ausente");
  const p = t == null ? void 0 : t.host;
  if (!p || typeof p.request != "function")
    return m("ctx.host.request indisponível neste runtime");
  try {
    const f = await p.request({
      url: d,
      method: "GET",
      headers: {
        Authorization: `Bearer ${u}`,
        Accept: "application/json",
        "User-Agent": "BuzzDesktop/NexusMindQualityV2"
      },
      timeoutMs: (r == null ? void 0 : r.timeoutMs) ?? 12e3
    }), b = Number((f == null ? void 0 : f.status) || 0), v = typeof (f == null ? void 0 : f.body) == "string" ? f.body : "";
    if (b < 200 || b >= 300) {
      let h = `HTTP ${b || "ERR"}`;
      try {
        const M = v ? JSON.parse(v) : null, N = (M == null ? void 0 : M.message) || ((g = M == null ? void 0 : M.error) == null ? void 0 : g.message) || (M == null ? void 0 : M.reason);
        N && (h = `HTTP ${b}: ${String(N)}`);
      } catch {
      }
      return m(h, b || void 0);
    }
    const w = hc(v);
    if (!w.ok)
      return m(w.error, b);
    const C = w.data;
    return C == null || o(C) ? {
      status: "empty",
      data: C ?? null,
      fetched_at: l,
      http_status: b,
      source: "channel-monitor-v2"
    } : (i && gc(c, C, l), {
      status: "live",
      data: C,
      fetched_at: l,
      http_status: b,
      source: "channel-monitor-v2"
    });
  } catch (f) {
    const b = f != null && f.message ? String(f.message) : String(f || "Falha de rede");
    return m(b);
  }
}
function yc(t) {
  var l, s, d, i, c, m;
  if (!t || typeof t != "object") return !0;
  const a = Array.isArray(t.trend) && t.trend.length > 0, e = t.metrics, n = typeof (e == null ? void 0 : e.success_rate) == "number" && (e.success_rate > 0 || typeof e.error_rate == "number" && e.error_rate > 0), o = ((l = e == null ? void 0 : e.ttft) == null ? void 0 : l.p50_ms) !== null && ((s = e == null ? void 0 : e.ttft) == null ? void 0 : s.p50_ms) !== void 0 || ((d = e == null ? void 0 : e.duration) == null ? void 0 : d.p50_ms) !== null && ((i = e == null ? void 0 : e.duration) == null ? void 0 : i.p50_ms) !== void 0, r = ((c = t.health) == null ? void 0 : c.score) !== null && ((m = t.health) == null ? void 0 : m.score) !== void 0;
  return !a && !n && !o && !r;
}
async function vc(t, a, e, n) {
  const o = $a(e);
  return Ba(
    t,
    a,
    "dimensions",
    o,
    (r) => (!Array.isArray(r == null ? void 0 : r.platforms) || r.platforms.length === 0) && (!Array.isArray(r == null ? void 0 : r.groups) || r.groups.length === 0) && (!Array.isArray(r == null ? void 0 : r.models) || r.models.length === 0),
    n
  );
}
async function bc(t, a, e, n) {
  const o = $a(e);
  return Ba(
    t,
    a,
    "snapshot",
    o,
    yc,
    n
  );
}
async function is(t, a, e, n) {
  const o = $a(e);
  return Ba(
    t,
    a,
    "models",
    o,
    (r) => !Array.isArray(r == null ? void 0 : r.items) || r.items.length === 0,
    n
  );
}
async function xc(t, a, e, n = "platform_model", o) {
  const r = $a(e, n);
  return Ba(
    t,
    a,
    "matrix",
    r,
    (l) => !Array.isArray(l == null ? void 0 : l.items) || l.items.length === 0,
    o
  );
}
async function kc(t, a, e, n) {
  const o = $a(e);
  return Ba(
    t,
    a,
    "errors",
    o,
    (r) => !Array.isArray(r == null ? void 0 : r.items) || r.items.length === 0,
    n
  );
}
async function ls(t, a, e, n = "platform_model", o) {
  if (fo(a)) {
    const m = { status: "empty", data: null, fetched_at: (o != null && o.now ? o.now() : /* @__PURE__ */ new Date()).toISOString(), source: "none" };
    return { dimensions: m, snapshot: m, models: m, matrix: m, errors: m };
  }
  const [r, l, s, d, i] = await Promise.all([
    vc(t, a, e, o),
    bc(t, a, e, o),
    is(t, a, e, o),
    xc(t, a, e, n, o),
    kc(t, a, e, o)
  ]);
  return { dimensions: r, snapshot: l, models: s, matrix: d, errors: i };
}
function Yt(t) {
  if (typeof t != "number" || !Number.isFinite(t)) return null;
  const a = t <= 1 && t >= 0 ? t * 100 : t;
  return Math.max(0, Math.min(100, a));
}
function sr(t) {
  const a = Yt(t);
  return a === null ? "—" : `${a.toFixed(1)}%`;
}
function ir(t) {
  const a = Yt(t);
  return a === null ? "—" : `${a.toFixed(2)}%`;
}
function mt(t) {
  return typeof t != "number" || !Number.isFinite(t) ? "—" : t >= 1e3 ? `${(t / 1e3).toFixed(2)}s` : `${Math.round(t)}ms`;
}
function Rn(t, a = Date.now()) {
  if (!t) return "—";
  const e = Date.parse(t);
  if (!Number.isFinite(e)) return "—";
  const n = Math.max(0, Math.floor((a - e) / 1e3));
  if (n < 10) return "agora";
  if (n < 60) return `há ${n}s`;
  const o = Math.floor(n / 60);
  if (o < 60) return `há ${o}min`;
  const r = Math.floor(o / 60);
  return r < 24 ? `há ${r}h` : `há ${Math.floor(r / 24)}d`;
}
function wc(t, a) {
  var l, s, d, i, c, m;
  const e = a || {}, n = /* @__PURE__ */ new Map();
  for (const [u, p] of Object.entries(e))
    p && p.model && (n.set(u.toLowerCase(), p), n.set(p.model.toLowerCase(), p));
  const o = /* @__PURE__ */ new Set(), r = [];
  for (const u of t || []) {
    if (!(u != null && u.model)) continue;
    const p = e[u.model] || n.get(u.model.toLowerCase()) || null;
    p != null && p.model && o.add(p.model.toLowerCase());
    const g = u.metrics, f = typeof (g == null ? void 0 : g.success_rate) == "number" && (g.success_rate > 0 || typeof g.error_rate == "number" && g.error_rate > 0 || g.request_count > 0);
    r.push({
      key: `${u.platform || "unknown"}::${u.model}`,
      platform: u.platform || "—",
      model: u.model,
      availabilityPct: f ? Yt(g.success_rate) : null,
      errorRatePct: f ? Yt(g.error_rate) : null,
      ttftP50Ms: typeof ((l = g == null ? void 0 : g.ttft) == null ? void 0 : l.p50_ms) == "number" ? g.ttft.p50_ms : null,
      ttftP95Ms: typeof ((s = g == null ? void 0 : g.ttft) == null ? void 0 : s.p95_ms) == "number" ? g.ttft.p95_ms : null,
      durationP50Ms: typeof ((d = g == null ? void 0 : g.duration) == null ? void 0 : d.p50_ms) == "number" ? g.duration.p50_ms : null,
      durationP95Ms: typeof ((i = g == null ? void 0 : g.duration) == null ? void 0 : i.p95_ms) == "number" ? g.duration.p95_ms : null,
      healthBand: ((c = u.health) == null ? void 0 : c.overall) || "unknown",
      healthScore: typeof ((m = u.health) == null ? void 0 : m.score) == "number" ? u.health.score : null,
      hasGatewayData: !0,
      bench: p
    });
  }
  for (const u of Object.values(e))
    u != null && u.model && (o.has(u.model.toLowerCase()) || r.push({
      key: `bench::${u.model}`,
      platform: u.group ? u.group.replace(/^nexusmind_/, "") : "local",
      model: u.model,
      availabilityPct: null,
      errorRatePct: null,
      ttftP50Ms: null,
      ttftP95Ms: null,
      durationP50Ms: null,
      durationP95Ms: null,
      healthBand: "unknown",
      healthScore: null,
      hasGatewayData: !1,
      bench: u
    }));
  return r;
}
function Sc(t) {
  const a = t.platform || "unknown";
  return t.group_name ? `${a} · ${t.group_name}` : t.group_id ? `${a} #${t.group_id}` : a;
}
function _c(t) {
  const a = /* @__PURE__ */ new Set(), e = /* @__PURE__ */ new Set(), n = {};
  for (const o of (t == null ? void 0 : t.items) || []) {
    const r = Sc(o), l = o.model || "(todos)";
    a.add(r), e.add(l), n[r] || (n[r] = {}), n[r][l] = o;
  }
  return {
    channels: Array.from(a).sort((o, r) => o.localeCompare(r)),
    models: Array.from(e).sort((o, r) => o.localeCompare(r)),
    cells: n
  };
}
const yt = {
  ok: "#22c55e",
  warn: "#f59e0b",
  error: "#ef4444"
};
function sa(t) {
  const a = String(t || "").toLowerCase();
  return a === "healthy" || a === "ok" ? "ok" : a === "warning" || a === "degraded" ? "warn" : a === "critical" || a === "error" ? "error" : "neutral";
}
function Dn(t) {
  const a = String(t || "").toLowerCase();
  return a === "healthy" || a === "ok" ? "Saudável" : a === "warning" || a === "degraded" ? "Alerta" : a === "critical" || a === "error" ? "Crítico" : "Sem amostra";
}
function Cc(t) {
  return t === "live" ? "ok" : t === "stale" ? "warn" : t === "error" ? "error" : "neutral";
}
function Nc(t) {
  return t === "live" ? "Ao vivo" : t === "stale" ? "Desatualizado" : t === "error" ? "Erro" : "Sem dados";
}
function Na(t) {
  return t === "ok" ? yt.ok : t === "warn" ? yt.warn : t === "error" ? yt.error : "var(--text-secondary)";
}
const Ma = {
  backgroundColor: "var(--bg-panel)",
  border: "1px solid var(--border-primary)",
  borderRadius: "16px",
  padding: "12px 14px",
  fontFamily: "inherit"
}, qt = {
  fontVariantNumeric: "tabular-nums",
  fontFamily: "inherit"
};
function Mc(t) {
  if (!t) return { status: "empty", fetched_at: null };
  const a = [
    t.models,
    t.snapshot,
    t.matrix,
    t.errors
  ], e = a.find((r) => r.status === "live");
  if (e)
    return { status: "live", fetched_at: e.fetched_at, http_status: e.http_status };
  const n = a.find((r) => r.status === "stale");
  if (n)
    return {
      status: "stale",
      fetched_at: n.fetched_at,
      error: n.error,
      http_status: n.http_status
    };
  const o = a.find((r) => r.status === "error");
  return o ? {
    status: "error",
    fetched_at: o.fetched_at,
    error: o.error,
    http_status: o.http_status
  } : { status: "empty", fetched_at: t.models.fetched_at || t.snapshot.fetched_at };
}
function Ac(t) {
  const a = t.react, e = a.createElement;
  function n(i) {
    const c = Na(i.tone);
    return e(
      "span",
      {
        title: i.title,
        style: {
          display: "inline-flex",
          alignItems: "center",
          gap: "5px",
          padding: "2px 8px",
          borderRadius: "999px",
          fontSize: "11px",
          fontWeight: 600,
          lineHeight: "16px",
          color: c,
          backgroundColor: "var(--affordance-subtle)",
          border: `1px solid ${i.tone === "neutral" ? "var(--border-primary)" : c}`,
          whiteSpace: "nowrap",
          ...qt
        }
      },
      e("span", {
        style: {
          width: "6px",
          height: "6px",
          borderRadius: "50%",
          backgroundColor: c,
          flexShrink: 0
        }
      }),
      i.label
    );
  }
  function o(i) {
    const { aggStatus: c } = i, m = Cc(c.status);
    return e(
      "div",
      {
        "data-quality-status-bar": "true",
        className: "ui-card",
        style: {
          ...Ma,
          display: "flex",
          flexDirection: "column",
          gap: "10px"
        }
      },
      e(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px"
          }
        },
        e(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          e(
            "span",
            { style: { fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" } },
            "Qualidade do gateway"
          ),
          e(n, {
            tone: m,
            label: Nc(c.status),
            title: c.error || "Fonte: /api/v1/channel-monitor-v2"
          }),
          e(
            "span",
            {
              "data-quality-summary-meta": "true",
              title: "Fonte: /api/v1/channel-monitor-v2",
              style: {
                fontSize: "11.5px",
                color: "var(--text-secondary)",
                ...qt
              }
            },
            `${i.measuredCount} ${i.measuredCount === 1 ? "modelo medido" : "modelos medidos"}, última medição ${i.lastMeasuredIso ? Rn(i.lastMeasuredIso) : "nunca"}, ${i.approvedCount} aprovados e ${i.rejectedCount} reprovados`
          )
        ),
        e(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
          e(
            "div",
            {
              role: "group",
              "aria-label": "Período",
              style: {
                display: "inline-flex",
                flexWrap: "nowrap",
                overflowX: "auto",
                maxWidth: "100%",
                backgroundColor: "var(--surface-inset)",
                border: "1px solid var(--border-primary)",
                borderRadius: "8px",
                padding: "2px",
                gap: "2px"
              }
            },
            pc.map((u) => {
              const p = i.range === u.value;
              return e(
                "button",
                {
                  key: u.value,
                  type: "button",
                  "data-range": u.value,
                  "data-active": p ? "true" : "false",
                  onClick: () => i.onChangeRange(u.value),
                  style: {
                    fontFamily: "inherit",
                    fontSize: "11px",
                    fontWeight: p ? 600 : 500,
                    padding: "4px 8px",
                    borderRadius: "6px",
                    border: "none",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    backgroundColor: p ? "var(--affordance-selected)" : "transparent",
                    color: p ? "var(--text-primary)" : "var(--text-secondary)"
                  }
                },
                u.label
              );
            })
          ),
          i.platforms.length > 0 && e(
            "select",
            {
              "aria-label": "Filtrar plataforma",
              value: i.platform,
              onChange: (u) => i.onChangePlatform(String(u.target.value)),
              style: {
                fontFamily: "inherit",
                fontSize: "11px",
                padding: "5px 8px",
                borderRadius: "8px",
                backgroundColor: "var(--surface-inset)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-primary)"
              }
            },
            e("option", { value: "all" }, "Todas plataformas"),
            i.platforms.map(
              (u) => e("option", { key: u.value, value: u.value }, u.label || u.value)
            )
          ),
          e(
            "button",
            {
              type: "button",
              "data-quality-measure-now": "true",
              disabled: i.measuring || i.loading,
              onClick: i.onMeasureNow,
              style: {
                fontFamily: "inherit",
                fontSize: "11.5px",
                fontWeight: 600,
                padding: "5px 11px",
                borderRadius: "8px",
                border: "1px solid var(--affordance-accent-prominent, var(--border-primary))",
                backgroundColor: "var(--affordance-accent-prominent, var(--affordance-selected))",
                color: "var(--text-on-accent, var(--text-primary))",
                cursor: i.measuring || i.loading ? "not-allowed" : "pointer",
                opacity: i.measuring || i.loading ? 0.65 : 1,
                whiteSpace: "nowrap"
              }
            },
            i.measuring ? i.measureProgress || "Medindo..." : "Medir agora"
          ),
          e(
            "button",
            {
              type: "button",
              disabled: i.loading || i.measuring,
              onClick: i.onRefresh,
              style: {
                fontFamily: "inherit",
                fontSize: "11px",
                fontWeight: 500,
                padding: "5px 10px",
                borderRadius: "8px",
                border: "1px solid var(--border-primary)",
                backgroundColor: "var(--affordance-subtle)",
                color: "var(--text-primary)",
                cursor: i.loading || i.measuring ? "not-allowed" : "pointer"
              }
            },
            i.loading ? "Atualizando..." : "Atualizar"
          )
        )
      ),
      c.error && e(
        "div",
        {
          "data-quality-error-banner": "true",
          style: {
            fontSize: "11.5px",
            color: c.status === "stale" ? yt.warn : yt.error,
            backgroundColor: "var(--surface-inset)",
            border: `1px solid ${c.status === "stale" ? yt.warn : yt.error}`,
            borderRadius: "8px",
            padding: "7px 10px"
          }
        },
        c.status === "stale" ? `Exibindo último snapshot em cache (${Rn(c.fetched_at)}) — falha ao atualizar: ${c.error}` : `Não foi possível carregar channel-monitor-v2: ${c.error}`
      )
    );
  }
  function r(i) {
    var f, b, v, w, C, h, M, N, k;
    const c = (f = i.snapshot) == null ? void 0 : f.data, m = c == null ? void 0 : c.metrics, u = c == null ? void 0 : c.health, p = !!m && typeof (m == null ? void 0 : m.success_rate) == "number" && (m.success_rate > 0 || typeof m.error_rate == "number" && m.error_rate > 0 || m.request_count > 0), g = [
      {
        label: "Disponibilidade",
        value: p ? sr(m == null ? void 0 : m.success_rate) : "—",
        sub: p ? `Erro: ${ir(m == null ? void 0 : m.error_rate)}` : "Sem amostras no período",
        tone: sa(u == null ? void 0 : u.error_rate)
      },
      {
        label: "TTFT p50 / p95",
        value: m ? `${mt((b = m.ttft) == null ? void 0 : b.p50_ms)} / ${mt((v = m.ttft) == null ? void 0 : v.p95_ms)}` : "—",
        sub: ((w = m == null ? void 0 : m.ttft) == null ? void 0 : w.avg_ms) !== null && ((C = m == null ? void 0 : m.ttft) == null ? void 0 : C.avg_ms) !== void 0 ? `Média: ${mt(m.ttft.avg_ms)}` : "Primeiro token",
        tone: sa(u == null ? void 0 : u.ttft)
      },
      {
        label: "Duração p50 / p95",
        value: m ? `${mt((h = m.duration) == null ? void 0 : h.p50_ms)} / ${mt((M = m.duration) == null ? void 0 : M.p95_ms)}` : "—",
        sub: ((N = m == null ? void 0 : m.duration) == null ? void 0 : N.avg_ms) !== null && ((k = m == null ? void 0 : m.duration) == null ? void 0 : k.avg_ms) !== void 0 ? `Média: ${mt(m.duration.avg_ms)}` : "Resposta completa"
      },
      {
        label: "Saúde geral",
        value: typeof (u == null ? void 0 : u.score) == "number" ? `${Math.round(u.score)}/100` : Dn(u == null ? void 0 : u.overall),
        sub: c != null && c.coverage && typeof c.coverage.aggregation_lag_seconds == "number" ? `Atraso de agregação: ${c.coverage.aggregation_lag_seconds}s` : "Monitor de canais",
        tone: sa(u == null ? void 0 : u.overall)
      }
    ];
    return e(
      "div",
      {
        "data-quality-kpi-strip": "true",
        style: {
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "12px"
        }
      },
      g.map(
        (x) => e(
          "div",
          {
            key: x.label,
            className: "ui-card",
            style: {
              ...Ma,
              borderLeft: x.tone && x.tone !== "neutral" ? `3px solid ${Na(x.tone)}` : "1px solid var(--border-primary)",
              display: "flex",
              flexDirection: "column",
              gap: "4px"
            }
          },
          e(
            "span",
            {
              style: {
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "11.5px",
                fontWeight: 500,
                color: "var(--text-secondary)"
              }
            },
            x.tone && x.tone !== "neutral" ? e("span", {
              style: {
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                backgroundColor: Na(x.tone),
                flexShrink: 0
              }
            }) : null,
            x.label
          ),
          e(
            "div",
            {
              style: {
                fontSize: "17px",
                fontWeight: 700,
                color: "var(--text-primary)",
                ...qt
              }
            },
            x.value
          ),
          e(
            "span",
            {
              style: {
                fontSize: "11px",
                color: "var(--text-secondary)",
                ...qt
              }
            },
            x.sub
          )
        )
      )
    );
  }
  function l(i) {
    return e(
      "div",
      {
        "data-quality-models-table": "true",
        className: "ui-card",
        style: {
          ...Ma,
          display: "flex",
          flexDirection: "column",
          gap: "10px"
        }
      },
      e(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px"
          }
        },
        e(
          "span",
          { style: { fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" } },
          `Modelos (${i.rows.length})`
        ),
        e(
          "span",
          { style: { fontSize: "11px", color: "var(--text-secondary)" } },
          "Disponibilidade e latência do gateway com benchmark local de tool-calling"
        )
      ),
      i.rows.length === 0 ? e(
        "div",
        {
          "data-quality-empty-state": "true",
          style: {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            padding: "24px 16px",
            borderRadius: "12px",
            backgroundColor: "var(--surface-inset)",
            border: "1px dashed var(--border-primary)",
            textAlign: "center"
          }
        },
        e(
          "span",
          { style: { fontSize: "13px", fontWeight: 500, color: "var(--text-primary)" } },
          "Nenhuma medição ainda. Medir agora leva ~1 min."
        ),
        e(
          "button",
          {
            type: "button",
            "data-quality-empty-measure": "true",
            disabled: i.measuring,
            onClick: i.onMeasureNow,
            style: {
              fontFamily: "inherit",
              fontSize: "12px",
              fontWeight: 600,
              padding: "6px 14px",
              borderRadius: "8px",
              border: "1px solid var(--affordance-accent-prominent, var(--border-primary))",
              backgroundColor: "var(--affordance-accent-prominent, var(--affordance-selected))",
              color: "var(--text-on-accent, var(--text-primary))",
              cursor: i.measuring ? "not-allowed" : "pointer"
            }
          },
          i.measuring ? i.measureProgress || "Medindo..." : "Medir agora"
        )
      ) : e(
        "div",
        { style: { overflowX: "auto" } },
        e(
          "table",
          {
            style: {
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "12px",
              ...qt
            }
          },
          e(
            "thead",
            null,
            e(
              "tr",
              {
                style: {
                  textAlign: "left",
                  color: "var(--text-secondary)",
                  borderBottom: "1px solid var(--border-primary)"
                }
              },
              [
                "Modelo",
                "Canal",
                "Score",
                "Disponibilidade",
                "TTFT p50 / p95",
                "Duração p50 / p95",
                "Erros",
                "Tool-calling"
              ].map(
                (c) => e(
                  "th",
                  {
                    key: c,
                    style: {
                      padding: "7px 8px",
                      fontWeight: 600,
                      fontSize: "11px",
                      whiteSpace: "nowrap"
                    }
                  },
                  c
                )
              )
            )
          ),
          e(
            "tbody",
            null,
            i.rows.map((c) => {
              const m = sa(c.healthBand), u = c.bench, p = u ? u.toolCallOk && u.online ? "ok" : u.online ? "warn" : "error" : "neutral", g = u ? u.toolCallOk ? `OK (${u.qualityScore}/100)` : `Falha (${u.qualityScore}/100)` : "Sem bench", f = typeof (u == null ? void 0 : u.qualityScore) == "number" ? Math.max(0, Math.min(100, Math.round(u.qualityScore))) : typeof c.healthScore == "number" ? Math.max(0, Math.min(100, Math.round(c.healthScore))) : typeof c.availabilityPct == "number" ? Math.max(0, Math.min(100, Math.round(c.availabilityPct))) : null, b = f === null ? "neutral" : f >= 80 ? "ok" : f >= 50 ? "warn" : "error";
              return e(
                "tr",
                {
                  key: c.key,
                  style: {
                    borderBottom: "1px solid var(--border-primary)"
                  }
                },
                e(
                  "td",
                  {
                    style: {
                      padding: "8px",
                      fontWeight: 500,
                      color: "var(--text-primary)",
                      whiteSpace: "nowrap"
                    }
                  },
                  c.model
                ),
                e(
                  "td",
                  {
                    style: {
                      padding: "8px",
                      color: "var(--text-secondary)",
                      whiteSpace: "nowrap"
                    }
                  },
                  c.platform || "—"
                ),
                e(
                  "td",
                  { style: { padding: "8px", whiteSpace: "nowrap", minWidth: "116px" } },
                  e(
                    "div",
                    { style: { display: "flex", alignItems: "center", gap: "8px" } },
                    e(
                      "div",
                      {
                        "data-quality-score-bar": "true",
                        style: {
                          width: "64px",
                          height: "5px",
                          borderRadius: "999px",
                          backgroundColor: "var(--surface-inset)",
                          overflow: "hidden",
                          flexShrink: 0
                        }
                      },
                      f !== null && e("div", {
                        style: {
                          width: `${Math.max(4, f)}%`,
                          height: "100%",
                          borderRadius: "999px",
                          backgroundColor: Na(b)
                        }
                      })
                    ),
                    e(
                      "span",
                      { style: { fontSize: "11.5px", fontWeight: 600, color: "var(--text-primary)" } },
                      f !== null ? `${f}` : "—"
                    )
                  )
                ),
                e(
                  "td",
                  { style: { padding: "8px", whiteSpace: "nowrap" } },
                  e(
                    "div",
                    { style: { display: "inline-flex", alignItems: "center", gap: "6px" } },
                    e(
                      "span",
                      { style: { fontWeight: 600, color: "var(--text-primary)" } },
                      c.availabilityPct !== null ? `${c.availabilityPct.toFixed(1)}%` : "—"
                    ),
                    c.hasGatewayData && e(n, {
                      tone: m,
                      label: c.healthScore !== null ? `${Math.round(c.healthScore)}` : Dn(c.healthBand)
                    })
                  )
                ),
                e(
                  "td",
                  { style: { padding: "8px", color: "var(--text-primary)", whiteSpace: "nowrap" } },
                  `${mt(c.ttftP50Ms)} / ${mt(c.ttftP95Ms)}`
                ),
                e(
                  "td",
                  { style: { padding: "8px", color: "var(--text-secondary)", whiteSpace: "nowrap" } },
                  `${mt(c.durationP50Ms)} / ${mt(c.durationP95Ms)}`
                ),
                e(
                  "td",
                  {
                    style: {
                      padding: "8px",
                      color: c.errorRatePct !== null && c.errorRatePct >= 5 ? yt.error : c.errorRatePct !== null && c.errorRatePct > 0 ? yt.warn : "var(--text-secondary)",
                      whiteSpace: "nowrap"
                    }
                  },
                  c.errorRatePct !== null ? `${c.errorRatePct.toFixed(2)}%` : "—"
                ),
                e(
                  "td",
                  { style: { padding: "8px", whiteSpace: "nowrap" } },
                  e(n, {
                    tone: p,
                    label: g,
                    title: u ? `${u.errorMsg || "Tool-calling verificado"} (${Rn(u.testedAt)})` : "Execute o benchmark local na aba Ranking ou Autopiloto"
                  })
                )
              );
            })
          )
        )
      )
    );
  }
  function s(i) {
    var m;
    const c = _c((m = i.matrixState) == null ? void 0 : m.data);
    return e(
      "div",
      {
        "data-quality-matrix": "true",
        className: "ui-card",
        style: {
          ...Ma,
          display: "flex",
          flexDirection: "column",
          gap: "10px"
        }
      },
      e(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px"
          }
        },
        e(
          "span",
          { style: { fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" } },
          "Matriz Canal × Modelo"
        ),
        e(
          "div",
          { style: { display: "inline-flex", gap: "4px" } },
          [
            { id: "platform_model", label: "Plataforma × Modelo" },
            { id: "platform_group_model", label: "Canal/Grupo × Modelo" }
          ].map((u) => {
            const p = i.groupBy === u.id;
            return e(
              "button",
              {
                key: u.id,
                type: "button",
                onClick: () => i.onChangeGroupBy(u.id),
                style: {
                  fontFamily: "inherit",
                  fontSize: "11px",
                  fontWeight: p ? 600 : 500,
                  padding: "4px 8px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-primary)",
                  backgroundColor: p ? "var(--affordance-selected)" : "transparent",
                  color: p ? "var(--text-primary)" : "var(--text-secondary)",
                  cursor: "pointer"
                }
              },
              u.label
            );
          })
        )
      ),
      c.channels.length === 0 || c.models.length === 0 ? e(
        "div",
        { style: { fontSize: "12px", color: "var(--text-secondary)", padding: "10px 0" } },
        "Sem combinações canal × modelo registradas neste período."
      ) : e(
        "div",
        { style: { overflowX: "auto" } },
        e(
          "table",
          {
            style: {
              width: "100%",
              borderCollapse: "separate",
              borderSpacing: "4px",
              fontSize: "11.5px",
              ...qt
            }
          },
          e(
            "thead",
            null,
            e(
              "tr",
              null,
              e(
                "th",
                {
                  style: {
                    textAlign: "left",
                    padding: "6px 8px",
                    color: "var(--text-secondary)",
                    fontWeight: 600
                  }
                },
                "Canal"
              ),
              c.models.map(
                (u) => e(
                  "th",
                  {
                    key: u,
                    style: {
                      textAlign: "center",
                      padding: "6px 8px",
                      color: "var(--text-secondary)",
                      fontWeight: 600,
                      whiteSpace: "nowrap"
                    }
                  },
                  u
                )
              )
            )
          ),
          e(
            "tbody",
            null,
            c.channels.map(
              (u) => e(
                "tr",
                { key: u },
                e(
                  "td",
                  {
                    style: {
                      padding: "6px 8px",
                      fontWeight: 600,
                      color: "var(--text-primary)",
                      whiteSpace: "nowrap"
                    }
                  },
                  u
                ),
                c.models.map((p) => {
                  var v, w, C, h, M, N, k, x;
                  const g = (v = c.cells[u]) == null ? void 0 : v[p];
                  if (!g)
                    return e(
                      "td",
                      {
                        key: `${u}::${p}`,
                        style: {
                          textAlign: "center",
                          padding: "6px 8px",
                          borderRadius: "8px",
                          backgroundColor: "var(--surface-inset)",
                          color: "var(--text-secondary)"
                        }
                      },
                      "—"
                    );
                  const f = sa((w = g.health) == null ? void 0 : w.overall), b = f === "neutral" ? "var(--border-primary)" : Na(f);
                  return e(
                    "td",
                    {
                      key: `${u}::${p}`,
                      title: `${u} / ${p} — Saúde: ${Dn((C = g.health) == null ? void 0 : C.overall)}`,
                      style: {
                        textAlign: "center",
                        padding: "6px 8px",
                        borderRadius: "8px",
                        backgroundColor: "var(--surface-inset)",
                        border: `1px solid ${b}`,
                        whiteSpace: "nowrap"
                      }
                    },
                    e(
                      "div",
                      { style: { fontWeight: 600, color: "var(--text-primary)" } },
                      sr((h = g.metrics) == null ? void 0 : h.success_rate)
                    ),
                    e(
                      "div",
                      { style: { fontSize: "10.5px", color: "var(--text-secondary)" } },
                      `p50 ${mt(((N = (M = g.metrics) == null ? void 0 : M.ttft) == null ? void 0 : N.p50_ms) ?? ((x = (k = g.metrics) == null ? void 0 : k.duration) == null ? void 0 : x.p50_ms))}`
                    )
                  );
                })
              )
            )
          )
        )
      )
    );
  }
  function d(i) {
    var m, u;
    const c = ((u = (m = i.errorsState) == null ? void 0 : m.data) == null ? void 0 : u.items) || [];
    return e(
      "div",
      {
        "data-quality-errors": "true",
        className: "ui-card",
        style: {
          ...Ma,
          display: "flex",
          flexDirection: "column",
          gap: "8px"
        }
      },
      e(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "6px"
          }
        },
        e(
          "span",
          { style: { fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" } },
          `Erros recentes (${c.length})`
        ),
        e(
          "span",
          { style: { fontSize: "11px", color: "var(--text-secondary)" } },
          "Taxonomia do monitor de canais"
        )
      ),
      c.length === 0 ? e(
        "div",
        { style: { fontSize: "12px", color: "var(--text-secondary)", padding: "8px 0" } },
        "Nenhum erro registrado no período."
      ) : e(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "6px" } },
        c.map(
          (p) => e(
            "div",
            {
              key: p.category,
              style: {
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "8px",
                padding: "7px 10px",
                borderRadius: "8px",
                backgroundColor: "var(--surface-inset)",
                border: "1px solid var(--border-primary)",
                opacity: p.ignored ? 0.65 : 1,
                ...qt
              }
            },
            e(
              "div",
              { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
              e(
                "span",
                { style: { fontSize: "12px", fontWeight: 600, color: "var(--text-primary)" } },
                p.category
              ),
              p.ignored && e(n, { tone: "neutral", label: "Ignorado no score" }),
              p.details && p.details.length > 0 && e(
                "span",
                { style: { fontSize: "11px", color: "var(--text-secondary)" } },
                p.details.slice(0, 2).map(
                  (g) => [g.platform, g.model, g.status_code ? `HTTP ${g.status_code}` : null].filter(Boolean).join(" — ")
                ).filter(Boolean).join(", ")
              )
            ),
            e(
              "div",
              { style: { display: "flex", alignItems: "center", gap: "8px" } },
              p.count > 0 && e(
                "span",
                { style: { fontSize: "11px", color: "var(--text-secondary)" } },
                `${p.count}×`
              ),
              e(
                "span",
                {
                  style: {
                    fontSize: "12px",
                    fontWeight: 600,
                    color: p.ignored ? "var(--text-secondary)" : yt.error
                  }
                },
                ir(p.rate)
              )
            )
          )
        )
      )
    );
  }
  return function(c) {
    const [m, u] = a.useState("24h"), [p, g] = a.useState("all"), [f, b] = a.useState("platform_model"), [v, w] = a.useState(!1), [C, h] = a.useState(!1), [M, N] = a.useState(null), [k, x] = a.useState(
      () => c.initialBundle ?? null
    ), y = a.useCallback(async () => {
      if (!(c.initialBundle && !c.token && !c.loadToken)) {
        w(!0);
        try {
          let R = String(c.token || "").trim();
          !R && typeof c.loadToken == "function" && (R = String(await c.loadToken() || "").trim());
          const z = {
            range: m,
            ...p !== "all" ? { platforms: [p] } : {}
          }, O = await ls(t, R, z, f);
          x(O);
        } finally {
          w(!1);
        }
      }
    }, [m, p, f, c.token]), A = a.useCallback(async () => {
      if (!C) {
        h(!0), N("Medindo...");
        try {
          typeof c.onMeasureNow == "function" && await c.onMeasureNow((R) => N(R)), await y();
        } finally {
          h(!1), N(null);
        }
      }
    }, [C, c.onMeasureNow, y]);
    a.useEffect(() => {
      c.initialBundle || y();
    }, [y, c.initialBundle]);
    const S = a.useMemo(() => {
      var O, P, te, j;
      const R = ((P = (O = k == null ? void 0 : k.dimensions) == null ? void 0 : O.data) == null ? void 0 : P.platforms) || [];
      return R.length > 0 ? R.map((K) => ({ value: K.value, label: K.label || K.value })) : Array.from(
        new Set((((j = (te = k == null ? void 0 : k.models) == null ? void 0 : te.data) == null ? void 0 : j.items) || []).map((K) => K.platform).filter(Boolean))
      ).map((K) => ({ value: K, label: K }));
    }, [k]), E = a.useMemo(
      () => {
        var R, z;
        return wc((z = (R = k == null ? void 0 : k.models) == null ? void 0 : R.data) == null ? void 0 : z.items, c.qualityBench);
      },
      [k, c.qualityBench]
    ), L = a.useMemo(() => Mc(k), [k]), U = a.useMemo(() => {
      let R = 0, z = 0, O = 0, P = L.fetched_at || null;
      if (P) {
        const te = Date.parse(P);
        Number.isFinite(te) && (O = te);
      }
      for (const te of E) {
        const j = te.bench;
        if (j != null && j.testedAt) {
          const K = Date.parse(j.testedAt);
          Number.isFinite(K) && K > O && (O = K, P = j.testedAt);
        }
        if (j)
          j.online && j.toolCallOk ? R += 1 : z += 1;
        else {
          const K = sa(te.healthBand);
          K === "ok" ? R += 1 : K === "error" && (z += 1);
        }
      }
      return {
        measuredCount: E.length,
        approvedCount: R,
        rejectedCount: z,
        lastMeasuredIso: P
      };
    }, [E, L.fetched_at]);
    return e(
      "div",
      {
        "data-quality-tab": "true",
        style: {
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          fontFamily: "inherit"
        }
      },
      e(o, {
        range: m,
        onChangeRange: u,
        platform: p,
        platforms: S,
        onChangePlatform: g,
        loading: v,
        measuring: C,
        measureProgress: M,
        onMeasureNow: () => void A(),
        onRefresh: () => void y(),
        aggStatus: L,
        measuredCount: U.measuredCount,
        approvedCount: U.approvedCount,
        rejectedCount: U.rejectedCount,
        lastMeasuredIso: U.lastMeasuredIso
      }),
      e(r, { snapshot: (k == null ? void 0 : k.snapshot) ?? null }),
      e(l, {
        rows: E,
        modelsState: (k == null ? void 0 : k.models) ?? null,
        measuring: C,
        measureProgress: M,
        onMeasureNow: () => void A()
      }),
      e(s, {
        matrixState: (k == null ? void 0 : k.matrix) ?? null,
        groupBy: f,
        onChangeGroupBy: b
      }),
      e(d, { errorsState: (k == null ? void 0 : k.errors) ?? null })
    );
  };
}
const Yn = [
  {
    id: "ranking",
    label: "Ranking",
    title: "Ranking de modelos",
    description: "Compara disponibilidade, latência, custo e qualidade dos modelos disponíveis para escolha automática."
  },
  {
    id: "router",
    label: "Roteador local",
    title: "Roteador local",
    description: "Gerencia os tiers locais, cobertura das APIs, circuit breakers e registros recentes de failover."
  },
  {
    id: "autopilot",
    label: "Autopiloto e VIP",
    title: "Autopiloto e VIP",
    description: "Controla a troca automática em caso de falha, proteção prioritária dos agentes VIP e quarentenas ativas."
  }
];
function Tc(t, a) {
  var d;
  const e = t.createElement, n = (d = a.hostUI) == null ? void 0 : d.Tabs, o = Number(a.quarantinesCount), r = Number.isFinite(o) && o > 0 ? Math.trunc(o) : 0, l = Yn.map((i) => ({
    value: i.id,
    label: i.id === "autopilot" && r > 0 ? `${i.label} (${r})` : i.label
  })), s = {
    display: "flex",
    alignItems: "center",
    flexWrap: "nowrap",
    overflowX: "auto",
    maxWidth: "100%"
  };
  return typeof n == "function" ? e(
    "div",
    {
      className: "nm-routing-subnav",
      "data-testid": "routing-subnav",
      "data-host-ui-segmented": "true",
      style: s
    },
    e(n, {
      value: a.active,
      items: l,
      label: "Subseções de Roteamento",
      onValueChange: a.onChange,
      variant: "segmented"
    })
  ) : e(
    "div",
    {
      className: "nm-routing-subnav",
      "data-testid": "routing-subnav",
      "data-host-ui-segmented": "false",
      style: s
    },
    e(
      "div",
      {
        className: "nm-segmented",
        role: "tablist",
        "aria-label": "Subseções de Roteamento",
        style: {
          display: "inline-flex",
          flexWrap: "nowrap",
          whiteSpace: "nowrap",
          flexShrink: 0
        }
      },
      l.map((i) => {
        const c = a.active === i.value;
        return e(
          "button",
          {
            key: i.value,
            type: "button",
            role: "tab",
            className: "nm-seg-btn",
            "aria-selected": c ? "true" : "false",
            "data-active": c ? "true" : "false",
            onClick: () => a.onChange(i.value),
            style: {
              display: "inline-flex",
              alignItems: "center",
              height: "28px",
              fontFamily: "inherit",
              fontSize: "12px",
              lineHeight: 1.2,
              whiteSpace: "nowrap",
              flexShrink: 0
            }
          },
          i.label
        );
      })
    )
  );
}
function Ec(t) {
  const a = t.react, e = a.createElement;
  return function(o) {
    const [r, l] = a.useState(o.initialSubsection ?? "ranking"), s = Yn.find((i) => i.id === r) ?? Yn[0], d = r === "router" ? o.routerElement : r === "autopilot" ? o.autopilotElement : o.rankingElement;
    return e(
      "section",
      {
        className: "nm-routing-tab",
        "data-testid": "routing-tab",
        "data-active-subsection": r,
        style: { display: "flex", flexDirection: "column", gap: "14px", minWidth: 0, maxWidth: "100%" }
      },
      Tc(a, {
        active: r,
        onChange: l,
        quarantinesCount: o.quarantinesCount,
        hostUI: o.hostUI
      }),
      e(
        "header",
        {
          className: "nm-routing-sub-header",
          "data-testid": "routing-subsection-header",
          style: { display: "flex", flexDirection: "column", gap: "2px" }
        },
        e(
          "h3",
          {
            "data-testid": "routing-subsection-title",
            style: {
              margin: 0,
              fontSize: "15px",
              fontWeight: 600,
              lineHeight: "20px",
              color: "var(--text-primary, var(--nm-fg))"
            }
          },
          s.title
        ),
        e(
          "p",
          {
            "data-testid": "routing-subsection-description",
            style: {
              margin: 0,
              fontSize: "12.5px",
              lineHeight: "18px",
              color: "var(--text-secondary, var(--nm-muted))"
            }
          },
          s.description
        )
      ),
      d
    );
  };
}
const zc = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro"
], Pc = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez"
];
function ze(t) {
  if (typeof t == "number" && Number.isFinite(t)) return t;
  if (typeof t == "string" && t.trim() !== "") {
    const a = Number(t);
    if (Number.isFinite(a)) return a;
  }
  return null;
}
function da(t) {
  const a = ze(t);
  if (a === null) return "—";
  const e = Math.abs(a), n = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(e);
  return a < 0 ? `-US$ ${n}` : `US$ ${n}`;
}
function $t(t) {
  const a = ze(t);
  return a === null ? "—" : new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(Math.round(a));
}
function Zn(t) {
  const a = ze(t);
  if (a === null) return "—";
  const e = Math.abs(a), n = a < 0 ? "-" : "";
  return e >= 1e9 ? `${n}${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(e / 1e9)}B` : e >= 1e6 ? `${n}${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(e / 1e6)}M` : e >= 1e3 ? `${n}${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(e / 1e3)}k` : $t(a);
}
function eo(t) {
  const a = ze(t);
  return a === null || a < 0 ? "—" : a >= 1e3 ? `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  }).format(a / 1e3)} s` : `${Math.round(a)} ms`;
}
function dn(t, a = 1) {
  const e = ze(t);
  return e === null ? "—" : `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: a,
    maximumFractionDigits: a
  }).format(e)}%`;
}
function lr(t) {
  const a = t.getUTCDate(), e = zc[t.getUTCMonth()] ?? "";
  return `${a} de ${e}`;
}
function Lc(t) {
  const a = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(t || "").trim());
  if (!a) return String(t || "");
  const e = Number(a[3]), n = Number(a[2]) - 1, o = Pc[n] ?? a[2];
  return `${e} ${o}`;
}
function cs(t) {
  const a = new Date(t), e = a.getUTCFullYear(), n = String(a.getUTCMonth() + 1).padStart(2, "0"), o = String(a.getUTCDate()).padStart(2, "0");
  return `${e}-${n}-${o}`;
}
function Ic(t, a) {
  const e = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (!e) return t;
  const n = Date.UTC(Number(e[1]), Number(e[2]) - 1, Number(e[3]));
  return cs(n + a * 864e5);
}
function ia(t, a) {
  const e = (a == null ? void 0 : a.http_status) ?? null, n = String((a == null ? void 0 : a.message) || "").trim();
  return fa(e, n) || n === ut ? ut : e === 403 ? `Não foi possível carregar ${t}: sem permissão (HTTP 403).` : typeof e == "number" && e > 0 ? `Não foi possível carregar ${t}: HTTP ${e}.` : n ? `Não foi possível carregar ${t}: ${n}.` : `Não foi possível carregar ${t}.`;
}
function ds(t, a) {
  if (!Array.isArray(t) || t.length === 0) return [];
  const e = /* @__PURE__ */ new Map();
  for (const n of t) {
    const o = String((n == null ? void 0 : n.date) || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(o) || o > a) continue;
    const r = Math.max(0, ze(n.actual_cost) ?? ze(n.cost) ?? 0), l = Math.max(
      0,
      ze(n.total_tokens) ?? (ze(n.input_tokens) ?? 0) + (ze(n.output_tokens) ?? 0)
    ), s = Math.max(0, ze(n.requests) ?? 0), d = e.get(o);
    d ? (d.cost += r, d.tokens += l, d.requests += s) : e.set(o, {
      date: o,
      labelShort: Lc(o),
      cost: r,
      tokens: l,
      requests: s,
      isPartialToday: o === a
    });
  }
  return Array.from(e.values()).sort((n, o) => n.date.localeCompare(o.date));
}
function us(t, a, e = 7) {
  const n = t.filter((u) => !u.isPartialToday && u.date < a).sort((u, p) => u.date.localeCompare(p.date));
  if (n.length === 0)
    return {
      avgDailyCost: null,
      avgDailyTokens: null,
      avgDailyRequests: null,
      completeDaysUsed: 0,
      hasHistory: !1
    };
  const o = n.slice(-Math.max(1, e)), r = o.length, l = o.reduce((u, p) => u + p.cost, 0), s = o.reduce((u, p) => u + p.tokens, 0), d = o.reduce((u, p) => u + p.requests, 0), i = l / r, c = s / r, m = d / r;
  return {
    avgDailyCost: i,
    avgDailyTokens: c,
    avgDailyRequests: m,
    completeDaysUsed: r,
    hasHistory: i > 0
  };
}
function ms(t, a, e = Date.now()) {
  if (t === null || !Number.isFinite(t))
    return {
      days: null,
      avgDailyCost: a,
      estimatedDateLabel: null,
      sentence: "Ainda sem histórico para estimar a duração do saldo",
      hasHistory: !1
    };
  if (a === null || !Number.isFinite(a) || a <= 0)
    return {
      days: null,
      avgDailyCost: null,
      estimatedDateLabel: null,
      sentence: "Ainda sem histórico para estimar a duração do saldo",
      hasHistory: !1
    };
  const o = Math.max(0, t) / a, r = Math.floor(o), l = da(a);
  if (r <= 0)
    return {
      days: 0,
      avgDailyCost: a,
      estimatedDateLabel: lr(new Date(e)),
      sentence: `No ritmo dos últimos 7 dias (${l}/dia), o saldo deve se esgotar hoje.`,
      hasHistory: !0
    };
  const s = new Date(e + r * 864e5), d = lr(s), i = r === 1 ? "dia" : "dias";
  return {
    days: r,
    avgDailyCost: a,
    estimatedDateLabel: d,
    sentence: `No ritmo dos últimos 7 dias (${l}/dia), dura cerca de ${$t(r)} ${i} — até ${d}.`,
    hasHistory: !0
  };
}
const Fc = 2 * 60 * 60 * 1e3, Oc = 24 * 60 * 60 * 1e3;
function ga(t, a, e = !0, n = /* @__PURE__ */ new Date()) {
  const o = n instanceof Date ? n : new Date(n);
  if (!Number.isFinite(o.getTime()))
    return { pct: null, label: "", tone: "neutral" };
  const r = ((o.getHours() * 60 + o.getMinutes()) * 60 + o.getSeconds()) * 1e3 + o.getMilliseconds();
  if (r < Fc)
    return { pct: null, label: "", tone: "neutral" };
  if (t === null || a === null || !Number.isFinite(t) || !Number.isFinite(a) || a <= 0)
    return { pct: null, label: "", tone: "neutral" };
  const l = Math.min(1, r / Oc), s = a * l;
  if (s <= 0)
    return { pct: null, label: "", tone: "neutral" };
  const d = (t - s) / s * 100, i = Math.round(d), m = `${i > 0 ? "+" : i < 0 ? "−" : ""}${Math.abs(i)}% contra o mesmo horário`;
  let u = "neutral";
  return e ? u = i <= 0 ? "ok" : "warn" : u = i >= 0 ? "ok" : "warn", { pct: d, label: m, tone: u };
}
function ps(t) {
  var c, m, u;
  const a = /* @__PURE__ */ new Map(), e = (p, g) => {
    const f = String(g || p).trim() || p, b = f.toLowerCase();
    let v = a.get(b);
    return v || (v = { id: p, name: f, costUsd: 0, requests: 0, tokens: 0 }, a.set(b, v)), v;
  };
  if (Array.isArray(t.snapshotGroups) && t.snapshotGroups.length > 0)
    for (const p of t.snapshotGroups) {
      const g = String(p.group_name || (p.group_id ? `Grupo #${p.group_id}` : "Sem grupo")).trim(), f = e(String(p.group_id ?? g), g);
      f.costUsd += Math.max(0, ze(p.actual_cost) ?? ze(p.cost) ?? 0), f.requests += Math.max(0, ze(p.requests) ?? 0), f.tokens += Math.max(0, ze(p.total_tokens) ?? 0);
    }
  else if (Array.isArray(t.apiKeys) && t.apiKeys.length > 0 && ((c = t.apiKeysUsage) != null && c.stats))
    for (const p of t.apiKeys) {
      const g = String(((m = p.group) == null ? void 0 : m.name) || (p.group_id ? `Grupo #${p.group_id}` : p.name || `Chave #${p.id}`)), f = e(String(p.group_id ?? p.id), g), b = t.apiKeysUsage.stats[String(p.id)];
      b && (f.costUsd += Math.max(0, ze(b.total_actual_cost) ?? 0));
    }
  if (Array.isArray(t.apiKeys))
    for (const p of t.apiKeys)
      (u = p.group) != null && u.name && e(String(p.group_id ?? p.group.id ?? p.group.name), p.group.name);
  if (Array.isArray(t.availableChannels))
    for (const p of t.availableChannels) {
      const g = String(p.name || p.platform || "").trim();
      g && e(String(p.id ?? g), g);
    }
  const n = Array.from(a.values()).sort((p, g) => g.costUsd !== p.costUsd ? g.costUsd - p.costUsd : p.name.localeCompare(g.name)), o = n.reduce((p, g) => p + g.costUsd, 0), r = n.map((p) => {
    const g = p.costUsd <= 0 && p.requests <= 0, f = o > 0 ? p.costUsd / o * 100 : 0;
    return {
      id: p.id,
      name: p.name,
      costUsd: p.costUsd,
      requests: p.requests,
      tokens: p.tokens,
      sharePct: f,
      unused: g,
      subtitle: g ? "sem uso" : p.requests > 0 ? `${$t(p.requests)} ${p.requests === 1 ? "requisição" : "requisições"}` : ""
    };
  }), l = /* @__PURE__ */ new Map();
  if (Array.isArray(t.snapshotModels))
    for (const p of t.snapshotModels) {
      const g = String(p.model || "").trim();
      if (!g) continue;
      const f = g.toLowerCase();
      let b = l.get(f);
      b || (b = { id: g, name: g, costUsd: 0, requests: 0, tokens: 0 }, l.set(f, b)), b.costUsd += Math.max(0, ze(p.actual_cost) ?? ze(p.cost) ?? 0), b.requests += Math.max(0, ze(p.requests) ?? 0), b.tokens += Math.max(0, ze(p.total_tokens) ?? 0);
    }
  const s = Array.from(l.values()).sort((p, g) => g.costUsd !== p.costUsd ? g.costUsd - p.costUsd : p.name.localeCompare(g.name)), d = s.reduce((p, g) => p + g.costUsd, 0), i = s.map((p) => {
    const g = p.costUsd <= 0 && p.requests <= 0, f = d > 0 ? p.costUsd / d * 100 : 0;
    return {
      id: p.id,
      name: p.name,
      costUsd: p.costUsd,
      requests: p.requests,
      tokens: p.tokens,
      sharePct: f,
      unused: g,
      subtitle: g ? "sem uso" : p.requests > 0 ? `${$t(p.requests)} ${p.requests === 1 ? "requisição" : "requisições"}` : ""
    };
  });
  return {
    groups: r,
    models: i,
    totalGroupCostUsd: o,
    totalModelCostUsd: d
  };
}
function $c(t, a) {
  const e = String(t || "").toLowerCase();
  return e === "critical" || e === "error" ? "err" : e === "warning" || e === "degraded" ? "warn" : e === "healthy" || e === "ok" ? "ok" : typeof a == "number" ? a < 95 ? "err" : a < 99 ? "warn" : "ok" : "ok";
}
function fs(t) {
  return t === "err" ? "Crítico" : t === "warn" ? "Instável" : "Estável";
}
function Bc(t, a, e, n) {
  const o = t.toLowerCase();
  if (Array.isArray(a) && a.length > 0) {
    for (const l of a) {
      if (l.ignored) continue;
      const s = (l.details || []).find(
        (d) => d.platform && d.platform.toLowerCase() === o
      );
      if (s) {
        const d = s.status_code ? `HTTP ${s.status_code}` : "", i = l.category || "erro upstream";
        return d ? `${i} (${d})` : i;
      }
    }
    const r = a.find((l) => !l.ignored);
    if (r && e !== null && e > 0)
      return `${r.category} (${dn(Yt(r.rate), 1)})`;
  }
  return e !== null && e >= 1 ? `Taxa de erro elevada (${dn(e, 1)})` : n !== null && n >= 2500 ? `Latência inicial alta (TTFT p50 ${eo(n)})` : null;
}
function Rc(t) {
  var s, d, i, c, m, u, p, g, f, b, v, w, C, h, M, N, k, x;
  if (!t) return [];
  const a = ((d = (s = t.errors) == null ? void 0 : s.data) == null ? void 0 : d.items) || [], e = ((c = (i = t.matrix) == null ? void 0 : i.data) == null ? void 0 : c.items) || [], n = ((u = (m = t.models) == null ? void 0 : m.data) == null ? void 0 : u.items) || [], o = /* @__PURE__ */ new Map(), r = { ok: 0, warn: 1, err: 2 }, l = (y, A, S, E, L, U, R, z) => {
    const O = A.toLowerCase(), P = Math.max(1, E || 1), te = Yt(L), j = Yt(U), K = $c(z, te);
    let V = o.get(O);
    V || (V = {
      id: y,
      name: A,
      platform: S,
      weightSum: 0,
      successWeighted: 0,
      errorWeighted: 0,
      ttftValues: [],
      worstTone: K
    }, o.set(O, V)), V.weightSum += P, te !== null && (V.successWeighted += te * P), j !== null && (V.errorWeighted += j * P), typeof R == "number" && Number.isFinite(R) && V.ttftValues.push(R), r[K] > r[V.worstTone] && (V.worstTone = K);
  };
  if (e.length > 0)
    for (const y of e) {
      const A = y.group_name || y.platform || "Grupo";
      l(
        String(y.group_id ?? y.platform ?? A),
        A,
        y.platform || A,
        ((p = y.metrics) == null ? void 0 : p.request_count) || 0,
        (g = y.metrics) == null ? void 0 : g.success_rate,
        (f = y.metrics) == null ? void 0 : f.error_rate,
        (v = (b = y.metrics) == null ? void 0 : b.ttft) == null ? void 0 : v.p50_ms,
        (w = y.health) == null ? void 0 : w.overall
      );
    }
  else if (n.length > 0)
    for (const y of n) {
      const A = y.platform || "Gateway";
      l(
        A,
        A,
        A,
        ((C = y.metrics) == null ? void 0 : C.request_count) || 0,
        (h = y.metrics) == null ? void 0 : h.success_rate,
        (M = y.metrics) == null ? void 0 : M.error_rate,
        (k = (N = y.metrics) == null ? void 0 : N.ttft) == null ? void 0 : k.p50_ms,
        (x = y.health) == null ? void 0 : x.overall
      );
    }
  return Array.from(o.values()).map((y) => {
    const A = y.weightSum > 0 ? y.successWeighted / y.weightSum : null, S = y.weightSum > 0 ? y.errorWeighted / y.weightSum : null, E = y.ttftValues.length > 0 ? y.ttftValues.reduce((U, R) => U + R, 0) / y.ttftValues.length : null, L = y.worstTone !== "ok" ? Bc(y.platform, a, S, E) : null;
    return {
      id: y.id,
      name: y.name,
      tone: y.worstTone,
      statusLabel: fs(y.worstTone),
      availabilityPct: A,
      ttftP50Ms: E,
      errorRatePct: S,
      cause: L
    };
  }).sort((y, A) => r[A.tone] !== r[y.tone] ? r[A.tone] - r[y.tone] : y.name.localeCompare(A.name));
}
function gs(t) {
  if (!t || typeof t != "object") return t;
  const a = t.host;
  return !a || typeof a.request != "function" ? t : {
    ...t,
    host: {
      ...a,
      request: (e) => a.request(e)
    }
  };
}
function et(t, a) {
  const e = a instanceof Error ? a.message : String(a || "Erro inesperado");
  return {
    status: "error",
    data: null,
    fetched_at: null,
    source: "none",
    route: t,
    error: { http_status: null, message: e }
  };
}
function to(t, a) {
  return {
    status: t.status,
    data: t.data ? a(t.data) : null,
    fetched_at: t.fetched_at,
    source: t.source,
    route: t.route,
    error: t.error
  };
}
function Dc(t) {
  return t.map((a) => {
    const e = a.availabilityPct, n = e === null ? "ok" : e < 95 ? "err" : e < 99 ? "warn" : "ok", o = e !== null ? Math.max(0, Math.round((100 - e) * 10) / 10) : null;
    return {
      id: a.id,
      name: a.label,
      tone: n,
      statusLabel: fs(n),
      availabilityPct: e,
      ttftP50Ms: a.p50Ms,
      errorRatePct: o,
      cause: n !== "ok" && o !== null ? `Taxa de erro local de ${dn(o, 1)}` : null
    };
  });
}
async function qc(t, a, e, n, o, r) {
  var te, j, K, V;
  const l = Xt(t, {
    mcpUrl: a.mcpUrl,
    getToken: () => r,
    storage: a.storage,
    now: () => e,
    userAgent: "BuzzDesktop/3.0"
  }), [s, d, i, c, m, u, p] = await Promise.all([
    l.getProfile().catch((D) => et("mcp:user_get_profile", D)),
    l.getDashboard().catch((D) => et("mcp:user_get_dashboard", D)),
    l.fetchDailyUsageCurve({
      start_date: o,
      end_date: n,
      todayDateKey: n
    }).catch((D) => et("mcp:user_get_usage_stats", D)),
    l.listGroups().catch((D) => et("mcp:user_list_groups", D)),
    l.listApiKeys({ page: 1, page_size: 100 }).catch((D) => et("mcp:user_list_api_keys", D)),
    l.fetchPaginatedUsageLogs({
      start_date: o,
      end_date: n,
      maxPages: a.usageMaxPages ?? 5,
      pageSize: 100
    }).catch((D) => et("mcp:user_list_usage", D)),
    pl(t, { now: () => e }).catch(
      (D) => et("local:router-telemetry", D)
    )
  ]), g = ze((te = s.data) == null ? void 0 : te.balance), f = g !== null && s.data ? to(s, (D) => {
    var Se;
    return {
      balanceUsd: g,
      username: D.username ?? null,
      email: D.email ?? null,
      activeApiKeys: ze(((Se = d.data) == null ? void 0 : Se.active_api_keys) ?? D.active_api_keys)
    };
  }) : s.status === "error" ? {
    status: "error",
    data: null,
    fetched_at: s.fetched_at,
    source: s.source,
    route: s.route,
    error: s.error
  } : {
    status: "empty",
    data: { balanceUsd: null, username: null, email: null, activeApiKeys: null },
    fetched_at: s.fetched_at,
    source: s.source,
    route: "mcp:user_get_profile"
  }, b = ds((j = i.data) == null ? void 0 : j.trend, n), v = us(b, n, 7), w = ms(((K = f.data) == null ? void 0 : K.balanceUsd) ?? null, v.avgDailyCost, e), C = i.status === "error" && b.length === 0 ? {
    status: "error",
    data: null,
    fetched_at: i.fetched_at,
    source: i.source,
    route: i.route,
    error: i.error
  } : {
    status: b.length === 0 && i.status === "live" ? "empty" : i.status,
    data: { points: b, average7d: v, runway: w },
    fetched_at: i.fetched_at,
    source: i.source,
    route: i.route,
    error: i.error
  }, h = b.find((D) => D.isPartialToday) ?? null, M = d.status === "error" && !h ? {
    status: "error",
    data: null,
    fetched_at: d.fetched_at,
    source: d.source,
    route: d.route,
    error: d.error
  } : (() => {
    const D = d.data, Se = ze(D == null ? void 0 : D.today_actual_cost) ?? ze(D == null ? void 0 : D.today_cost) ?? (h ? h.cost : null), pe = ze(D == null ? void 0 : D.today_tokens) ?? (h ? h.tokens : null), ye = ze(D == null ? void 0 : D.today_requests) ?? (h ? h.requests : null), Te = ze(D == null ? void 0 : D.average_duration_ms);
    return {
      status: d.status === "error" ? "stale" : d.status,
      data: {
        costUsd: Se,
        tokens: pe,
        requests: ye,
        ttftMs: Te,
        costDelta: ga(Se, v.avgDailyCost, !0, e),
        tokensDelta: ga(pe, v.avgDailyTokens, !0, e),
        requestsDelta: ga(ye, v.avgDailyRequests, !0, e)
      },
      fetched_at: d.fetched_at ?? C.fetched_at,
      source: d.source,
      route: d.route,
      error: d.error
    };
  })(), N = {}, k = [];
  for (const D of Array.isArray(c.data) ? c.data : [])
    D && typeof D.id == "number" && D.name && (N[D.id] = String(D.name)), D && (D.name || D.platform) && k.push({
      name: String(D.name || D.platform),
      description: String(D.description || ""),
      platforms: []
    });
  const x = Array.isArray((V = m.data) == null ? void 0 : V.items) ? m.data.items : [], y = u.data, A = ((y == null ? void 0 : y.byGroup) || []).map((D) => ({
    group_id: D.group_id ?? 0,
    group_name: D.group_id && N[D.group_id] || D.group_name,
    requests: D.requests,
    total_tokens: D.total_tokens,
    cost: D.cost,
    actual_cost: D.actual_cost
  })), S = (y == null ? void 0 : y.byModel) || [], E = {
    ...ps({
      snapshotGroups: A,
      snapshotModels: S,
      apiKeys: x,
      availableChannels: k
    }),
    sampleNotice: (y == null ? void 0 : y.notice) ?? null
  }, L = E.groups.length > 0 || E.models.length > 0, U = u.status === "error" && !L ? {
    status: "error",
    data: null,
    fetched_at: u.fetched_at,
    source: u.source,
    route: u.route,
    error: u.error
  } : {
    status: L ? u.status === "error" ? "stale" : u.status : "empty",
    data: E,
    fetched_at: u.fetched_at ?? c.fetched_at,
    source: u.source !== "none" ? u.source : c.source,
    route: "mcp:user_list_usage",
    error: u.error
  }, R = Array.isArray(p.data) ? p.data : [], z = Dc(R), O = {
    status: z.length > 0 ? "live" : "empty",
    data: z,
    fetched_at: p.fetched_at,
    source: z.length > 0 ? "mcp" : "none",
    route: "local:router-telemetry"
  };
  let P;
  if (u.status === "error" && !y)
    P = {
      status: "error",
      data: null,
      fetched_at: u.fetched_at,
      source: u.source,
      route: u.route,
      error: u.error
    };
  else {
    const D = (y == null ? void 0 : y.byAgent) ?? hn([]), Se = D.totals.attributed_requests > 0;
    P = {
      status: Se ? u.status === "stale" ? "stale" : "live" : "empty",
      data: {
        report: D,
        hasAttributedAgents: Se,
        sampleNotice: (y == null ? void 0 : y.notice) ?? null
      },
      fetched_at: u.fetched_at,
      source: u.source,
      route: "mcp:user_list_usage",
      error: u.error
    };
  }
  return {
    generatedAt: new Date(e).toISOString(),
    todayDateKey: n,
    balance: f,
    trend: C,
    today: M,
    money: U,
    health: O,
    agents: P
  };
}
async function Uc(t, a) {
  var j, K, V, D, Se, pe, ye, Te, se, F, H, Y, G, ce;
  const e = a.nowMs ?? Date.now(), n = cs(e), o = Ic(n, -29), r = String(a.token || "").trim();
  if (!a.client && Mt(r, a.preferMcp))
    return qc(t, a, e, n, o, r);
  const l = a.client ?? ha(t, {
    getToken: () => r,
    baseUrl: a.baseUrl,
    storage: a.storage,
    now: () => new Date(e),
    userAgent: "BuzzDesktop/3.0"
  }), s = gs(t), d = a.channelMonitorFetcher ?? ls, [
    i,
    c,
    m,
    u,
    p,
    g,
    f,
    b
  ] = await Promise.all([
    l.getUserProfile().catch((Q) => et("/user/profile", Q)),
    l.getWalletBalance().catch((Q) => et("/wallet/balance", Q)),
    l.getDashboardStats().catch((Q) => et("/usage/dashboard/stats", Q)),
    l.getDashboardSnapshotV2({
      start_date: o,
      end_date: n,
      granularity: "day",
      include_trend: !0,
      include_model_stats: !0,
      include_group_stats: !0
    }).catch((Q) => et("/usage/dashboard/snapshot-v2", Q)),
    l.listApiKeys({ page: 1, page_size: 100 }).catch((Q) => et("/keys", Q)),
    l.listAvailableChannels().catch((Q) => et("/groups/available", Q)),
    l.listUsage({
      start_date: o,
      end_date: n,
      page: 1,
      page_size: 200
    }).catch((Q) => et("/usage", Q)),
    d(s, r, { range: "24h" }, "platform_group_model").catch(
      (Q) => ({ __error: Q })
    )
  ]);
  let v = null;
  (u.status === "error" || !u.data || !Array.isArray(u.data.trend)) && (v = await l.getDashboardTrend({
    start_date: o,
    end_date: n,
    granularity: "day"
  }).catch(() => null));
  const w = Array.isArray((j = p.data) == null ? void 0 : j.items) ? p.data.items : [];
  let C = null;
  if ((!((K = u.data) != null && K.groups) || u.data.groups.length === 0) && w.length > 0) {
    const Q = w.map((de) => de.id).filter((de) => typeof de == "number" && de > 0).slice(0, 100);
    if (Q.length > 0) {
      const de = await l.getApiKeysUsage(Q).catch(() => null);
      de != null && de.data && (C = de.data);
    }
  }
  let h;
  const M = ze((V = i.data) == null ? void 0 : V.balance), N = ze((D = c.data) == null ? void 0 : D.balance_usd);
  M !== null && i.data ? h = to(i, (Q) => ({
    balanceUsd: M,
    username: Q.username ?? null,
    email: Q.email ?? null,
    activeApiKeys: ze(Q.active_api_keys)
  })) : N !== null && c.data ? h = to(c, () => {
    var Q, de, I;
    return {
      balanceUsd: N,
      username: ((Q = i.data) == null ? void 0 : Q.username) ?? null,
      email: ((de = i.data) == null ? void 0 : de.email) ?? null,
      activeApiKeys: ze((I = i.data) == null ? void 0 : I.active_api_keys)
    };
  }) : i.status === "error" ? h = {
    status: "error",
    data: null,
    fetched_at: i.fetched_at,
    source: i.source,
    route: i.route,
    error: i.error
  } : c.status === "error" ? h = {
    status: "error",
    data: null,
    fetched_at: c.fetched_at,
    source: c.source,
    route: c.route,
    error: c.error
  } : h = {
    status: "empty",
    data: { balanceUsd: null, username: null, email: null, activeApiKeys: null },
    fetched_at: i.fetched_at ?? c.fetched_at,
    source: i.source,
    route: "/user/profile"
  };
  const k = (Se = u.data) != null && Se.trend && u.data.trend.length > 0 ? u.data.trend : ((pe = v == null ? void 0 : v.data) == null ? void 0 : pe.trend) ?? null, x = (ye = u.data) != null && ye.trend && u.data.trend.length > 0 ? u : v ?? u, y = ds(k, n), A = us(y, n, 7), S = ms(
    ((Te = h.data) == null ? void 0 : Te.balanceUsd) ?? null,
    A.avgDailyCost,
    e
  ), E = x.status === "error" && y.length === 0 ? {
    status: "error",
    data: null,
    fetched_at: x.fetched_at,
    source: x.source,
    route: x.route,
    error: x.error
  } : {
    status: y.length === 0 && x.status === "live" ? "empty" : x.status,
    data: { points: y, average7d: A, runway: S },
    fetched_at: x.fetched_at,
    source: x.source,
    route: x.route,
    error: x.error
  }, L = y.find((Q) => Q.isPartialToday) ?? null, U = m.status === "error" && !L ? {
    status: "error",
    data: null,
    fetched_at: m.fetched_at,
    source: m.source,
    route: m.route,
    error: m.error
  } : (() => {
    var Ne, J, q, ge;
    const Q = m.data, de = ze(Q == null ? void 0 : Q.today_actual_cost) ?? ze(Q == null ? void 0 : Q.today_cost) ?? (L ? L.cost : null), I = ze(Q == null ? void 0 : Q.today_tokens) ?? (L ? L.tokens : null), X = ze(Q == null ? void 0 : Q.today_requests) ?? (L ? L.requests : null), Pe = (b && !b.__error ? ze((ge = (q = (J = (Ne = b.snapshot) == null ? void 0 : Ne.data) == null ? void 0 : J.metrics) == null ? void 0 : q.ttft) == null ? void 0 : ge.p50_ms) : null) ?? ze(Q == null ? void 0 : Q.average_duration_ms);
    return {
      status: m.status === "error" ? "stale" : m.status,
      data: {
        costUsd: de,
        tokens: I,
        requests: X,
        ttftMs: Pe,
        costDelta: ga(de, A.avgDailyCost, !0, e),
        tokensDelta: ga(I, A.avgDailyTokens, !0, e),
        requestsDelta: ga(X, A.avgDailyRequests, !0, e)
      },
      fetched_at: m.fetched_at ?? E.fetched_at,
      source: m.source,
      route: m.route,
      error: m.error
    };
  })(), R = ps({
    snapshotGroups: (se = u.data) == null ? void 0 : se.groups,
    snapshotModels: (F = u.data) == null ? void 0 : F.models,
    apiKeys: w,
    apiKeysUsage: C,
    availableChannels: g.data ?? void 0
  }), z = R.groups.length > 0 || R.models.length > 0, O = u.status === "error" && !z ? {
    status: "error",
    data: null,
    fetched_at: u.fetched_at,
    source: u.source,
    route: u.route,
    error: u.error
  } : {
    status: z ? u.status : "empty",
    data: R,
    fetched_at: u.fetched_at ?? p.fetched_at,
    source: u.source,
    route: u.route,
    error: u.error
  };
  let P;
  if (b && b.__error)
    P = et(
      "/channel-monitor-v2/matrix",
      b.__error
    );
  else {
    const Q = b, de = Rc(Q), I = ((H = Q.matrix) == null ? void 0 : H.status) !== "empty" ? Q.matrix : Q.models, X = ((Y = Q.matrix) == null ? void 0 : Y.status) !== "empty" ? "/channel-monitor-v2/matrix" : "/channel-monitor-v2/models";
    de.length === 0 && (I == null ? void 0 : I.status) === "error" ? P = {
      status: "error",
      data: null,
      fetched_at: I.fetched_at,
      source: "none",
      route: X,
      error: {
        http_status: I.http_status ?? null,
        message: I.error || "Falha ao carregar saúde dos grupos"
      }
    } : P = {
      status: de.length === 0 ? "empty" : (I == null ? void 0 : I.status) === "stale" ? "stale" : "live",
      data: de,
      fetched_at: (I == null ? void 0 : I.fetched_at) ?? ((G = Q.snapshot) == null ? void 0 : G.fetched_at) ?? null,
      source: (I == null ? void 0 : I.status) === "stale" ? "cache" : "channel-monitor-v2",
      route: X,
      error: I != null && I.error ? { http_status: I.http_status ?? null, message: I.error } : void 0
    };
  }
  let te;
  if (f.status === "error" && !f.data)
    te = {
      status: "error",
      data: null,
      fetched_at: f.fetched_at,
      source: f.source,
      route: f.route,
      error: f.error
    };
  else {
    const Q = Array.isArray((ce = f.data) == null ? void 0 : ce.items) ? f.data.items : [], de = hn(Q), I = de.totals.attributed_requests > 0;
    te = {
      status: I ? f.status === "stale" ? "stale" : "live" : "empty",
      data: {
        report: de,
        hasAttributedAgents: I
      },
      fetched_at: f.fetched_at,
      source: f.source,
      route: f.route,
      error: f.error
    };
  }
  return {
    generatedAt: new Date(e).toISOString(),
    todayDateKey: n,
    balance: h,
    trend: E,
    today: U,
    money: O,
    health: P,
    agents: te
  };
}
const St = Object.freeze({
  dark: { ok: "#4cc38a", warn: "#e0a43a", err: "#e5484d" },
  light: { ok: "#1f9d63", warn: "#b7791f", err: "#d13438" }
}), jc = `
[data-overview-tab] {
  --ov-ok: var(--green-11, ${St.dark.ok});
  --ov-warn: var(--amber-11, ${St.dark.warn});
  --ov-err: var(--red-11, ${St.dark.err});
  --ov-bg-panel: var(--bg-panel, var(--surface-panel, Canvas));
  --ov-surface-inset: var(--surface-inset, var(--bg-app, Canvas));
  --ov-border: var(--border-primary, var(--border-standard, currentColor));
  --ov-border-strong: var(--border-prominent, var(--border-control, currentColor));
  --ov-fg: var(--text-primary, CanvasText);
  --ov-fg-sec: var(--text-secondary, CanvasText);
  --ov-fg-ter: var(--text-tertiary, GrayText);
  --ov-accent: var(--affordance-accent-prominent, var(--accent-9, AccentColor));
  --ov-accent-soft: var(--accent-3, color-mix(in srgb, var(--ov-accent) 14%, transparent));
  --ov-accent-border: var(--accent-7, color-mix(in srgb, var(--ov-accent) 42%, transparent));
  --ov-on-accent: var(--text-on-accent, Canvas);
  --ov-subtle: var(--affordance-subtle, color-mix(in srgb, currentColor 6%, transparent));
  --ov-selected: var(--affordance-selected, color-mix(in srgb, currentColor 12%, transparent));

  display: flex;
  flex-direction: column;
  gap: 14px;
  font-family: inherit;
  color: var(--ov-fg);
  min-width: 0;
}

@media (prefers-color-scheme: light) {
  [data-overview-tab]:not([data-theme="dark"]) {
    --ov-ok: var(--green-11, ${St.light.ok});
    --ov-warn: var(--amber-11, ${St.light.warn});
    --ov-err: var(--red-11, ${St.light.err});
  }
}

[data-theme="light"] [data-overview-tab],
[data-overview-tab][data-theme="light"] {
  --ov-ok: var(--green-11, ${St.light.ok});
  --ov-warn: var(--amber-11, ${St.light.warn});
  --ov-err: var(--red-11, ${St.light.err});
}

[data-overview-tab] * {
  box-sizing: border-box;
}

[data-overview-tab] button {
  font-family: inherit;
}

.ov-num {
  font-variant-numeric: tabular-nums;
}

.ov-card {
  background: var(--ov-bg-panel);
  border: 1px solid var(--ov-border);
  border-radius: 16px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.ov-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.ov-section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--ov-fg);
  letter-spacing: -0.01em;
}

.ov-meta-line {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--ov-fg-ter);
  font-variant-numeric: tabular-nums;
}

.ov-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex-shrink: 0;
  display: inline-block;
}

.ov-dot[data-tone="ok"] { background: var(--ov-ok); }
.ov-dot[data-tone="warn"] { background: var(--ov-warn); }
.ov-dot[data-tone="err"] { background: var(--ov-err); }
.ov-dot[data-tone="neutral"] { background: var(--ov-fg-ter); }

/* ── Hero de autonomia ────────────────────────────────────────────────────── */
.ov-hero-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.ov-hero-balance-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.ov-hero-kicker {
  font-size: 12.5px;
  color: var(--ov-fg-sec);
  font-weight: 500;
}

.ov-hero-balance {
  font-size: 32px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.1;
  color: var(--ov-fg);
  font-variant-numeric: tabular-nums;
}

.ov-hero-sentence {
  margin: 4px 0 0;
  font-size: 13.5px;
  line-height: 1.45;
  color: var(--ov-fg-sec);
}

.ov-controls-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.ov-seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 10px;
  background: var(--ov-surface-inset);
  border: 1px solid var(--ov-border);
}

.ov-seg-btn {
  border: none;
  background: transparent;
  color: var(--ov-fg-ter);
  font-size: 12px;
  font-weight: 500;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, color 0.12s ease;
}

.ov-seg-btn:hover {
  color: var(--ov-fg);
}

.ov-seg-btn[data-active="true"] {
  background: var(--ov-selected);
  color: var(--ov-fg);
  font-weight: 600;
}

.ov-refresh-btn {
  border: 1px solid var(--ov-border);
  background: var(--ov-subtle);
  color: var(--ov-fg-sec);
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  border-radius: 9px;
  cursor: pointer;
}

.ov-refresh-btn:hover:not(:disabled) {
  border-color: var(--ov-border-strong);
  color: var(--ov-fg);
}

.ov-refresh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* ── Gráfico SVG de área ──────────────────────────────────────────────────── */
.ov-chart-wrap {
  position: relative;
  width: 100%;
  min-width: 0;
}

.ov-chart-svg {
  width: 100%;
  height: auto;
  display: block;
  overflow: visible;
}

.ov-chart-axis {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--ov-fg-ter);
  margin-top: 4px;
  font-variant-numeric: tabular-nums;
}

.ov-chart-tooltip {
  position: absolute;
  top: 6px;
  right: 8px;
  background: var(--ov-surface-inset);
  border: 1px solid var(--ov-border-strong);
  border-radius: 10px;
  padding: 7px 10px;
  font-size: 11.5px;
  color: var(--ov-fg);
  pointer-events: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 2;
  font-variant-numeric: tabular-nums;
}

.ov-hero-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--ov-border);
}

/* ── Faixa "Hoje" (1 faixa horizontal com divisórias, não 4 cards) ────────── */
.ov-today-wrap {
  background: var(--ov-bg-panel);
  border: 1px solid var(--ov-border);
  border-radius: 16px;
  overflow: hidden;
  min-width: 0;
}

.ov-today-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 18px 10px;
  border-bottom: 1px solid var(--ov-border);
  gap: 8px;
  flex-wrap: wrap;
}

.ov-today {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.ov-today-cell {
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  border-right: 1px solid var(--ov-border);
}

.ov-today-cell:last-child {
  border-right: none;
}

.ov-today-label {
  font-size: 12px;
  color: var(--ov-fg-ter);
  font-weight: 500;
}

.ov-today-val {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--ov-fg);
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.ov-today-delta {
  font-size: 11.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.ov-today-delta[data-tone="ok"] { color: var(--ov-ok); }
.ov-today-delta[data-tone="warn"] { color: var(--ov-warn); }
.ov-today-delta[data-tone="neutral"] { color: var(--ov-fg-ter); }

/* ── Grid 2 colunas (Dinheiro + Saúde) ────────────────────────────────────── */
.ov-grid2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  min-width: 0;
}

/* ── Barras horizontais ("Para onde vai o dinheiro") ──────────────────────── */
.ov-bars {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ov-bar-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.ov-bar-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  font-size: 12.5px;
  min-width: 0;
}

.ov-bar-name {
  color: var(--ov-fg);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ov-bar-name[data-unused="true"] {
  color: var(--ov-fg-ter);
}

.ov-bar-right {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

.ov-bar-cost {
  font-weight: 600;
  color: var(--ov-fg);
}

.ov-bar-sub {
  font-size: 11.5px;
  color: var(--ov-fg-ter);
}

.ov-bar-track {
  height: 6px;
  border-radius: 999px;
  background: var(--ov-surface-inset);
  overflow: hidden;
}

.ov-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--ov-accent);
  transition: width 0.2s ease;
}

/* ── Saúde dos grupos ─────────────────────────────────────────────────────── */
.ov-health-list {
  display: flex;
  flex-direction: column;
}

.ov-health-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 0;
  border-bottom: 1px solid var(--ov-border);
}

.ov-health-row:first-child { padding-top: 2px; }
.ov-health-row:last-child { border-bottom: none; padding-bottom: 2px; }

.ov-health-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.ov-health-name-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.ov-health-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--ov-fg);
}

.ov-health-metrics {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: var(--ov-fg-sec);
  font-variant-numeric: tabular-nums;
}

.ov-health-cause {
  font-size: 11.5px;
  padding-left: 15px;
  color: var(--ov-warn);
}

.ov-health-cause[data-tone="err"] {
  color: var(--ov-err);
}

/* ── Gasto por agente ─────────────────────────────────────────────────────── */
.ov-root {
  padding-bottom: 36px;
  overflow: visible;
}

.ov-card {
  overflow: visible;
}

.ov-meta-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.ov-empty-agents {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  padding: 14px 16px;
  border-radius: 12px;
  background: var(--ov-surface-inset);
}

.ov-empty-agents p {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--ov-fg-sec);
  max-width: 62ch;
}

.ov-empty-agents p strong {
  color: var(--ov-fg);
  font-weight: 600;
}

.ov-empty-agents-cta {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.ov-btn-disabled {
  border: 1px solid var(--ov-border);
  background: var(--ov-subtle);
  color: var(--ov-fg-ter);
  font-size: 12.5px;
  font-weight: 500;
  padding: 7px 14px;
  border-radius: 9px;
  cursor: not-allowed;
  opacity: 0.65;
}

.ov-hint {
  font-size: 11.5px;
  color: var(--ov-fg-ter);
}

/* ── Erros isolados por bloco e Skeleton ──────────────────────────────────── */
.ov-block-error {
  padding: 11px 13px;
  border-radius: 10px;
  background: var(--ov-surface-inset);
  border: 1px solid var(--ov-err);
  color: var(--ov-err);
  font-size: 12px;
  line-height: 1.45;
}

.ov-stale-note {
  font-size: 11.5px;
  color: var(--ov-warn);
}

@keyframes ov-pulse {
  0% { opacity: 0.45; }
  50% { opacity: 0.85; }
  100% { opacity: 0.45; }
}

.ov-skel {
  display: block;
  background: var(--ov-subtle);
  border-radius: 8px;
  animation: ov-pulse 1.3s ease-in-out infinite;
}

/* ── Responsividade (420px / <= 760px) ────────────────────────────────────── */
@media (max-width: 760px) {
  .ov-grid2 {
    grid-template-columns: 1fr;
  }
  .ov-today {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ov-today-cell {
    border-right: none;
    border-bottom: 1px solid var(--ov-border);
  }
  .ov-today-cell:nth-child(odd) {
    border-right: 1px solid var(--ov-border);
  }
  .ov-today-cell:nth-last-child(-n+2) {
    border-bottom: none;
  }
  .ov-card {
    padding: 14px 14px;
  }
  .ov-hero-balance {
    font-size: 27px;
  }
}
`;
function Gc(t, a, e, n) {
  const o = t.createElement, r = Oa(e), l = a == null ? void 0 : a.RelativeTime;
  return typeof l == "function" && r !== null ? o(l, { timestamp: r }) : gn(e, n);
}
function cr(t, a) {
  return a === "tokens" ? t.tokens : a === "requests" ? t.requests : t.cost;
}
function dr(t, a) {
  return a === "tokens" ? Zn(t) : a === "requests" ? $t(t) : da(t);
}
function Kc(t, a) {
  var n;
  const e = (n = t == null ? void 0 : t.trend.data) == null ? void 0 : n.average7d;
  return e ? a === "tokens" ? e.avgDailyTokens : a === "requests" ? e.avgDailyRequests : e.avgDailyCost : null;
}
function Wc(t) {
  const a = t.react, e = a.createElement, n = mo(t);
  function o(s) {
    var m, u;
    const d = ((m = s.block) == null ? void 0 : m.status) ?? "empty", i = d === "live" ? "ok" : d === "stale" ? "warn" : d === "error" ? "err" : "neutral", c = d === "live" ? "Ao vivo" : d === "stale" ? "Em cache" : d === "error" ? "Erro" : "Sem leitura";
    return e(
      "span",
      { className: "ov-meta-line", "data-block-status": d, title: s.sourceLabel },
      e(
        "span",
        { className: "ov-meta-status" },
        e("span", { className: "ov-dot", "data-tone": i, "aria-hidden": "true" }),
        e("span", null, c)
      ),
      ((u = s.block) == null ? void 0 : u.fetched_at) && e("span", { className: "ov-num" }, Gc(a, n, s.block.fetched_at, s.nowMs))
    );
  }
  const r = ns(a);
  function l(s) {
    const i = a.useMemo(() => s.points.length <= s.range ? s.points : s.points.slice(-s.range), [s.points, s.range]).map((m) => ({
      id: m.date,
      label: m.labelShort,
      value: cr(m, s.metric),
      isPartialToday: m.isPartialToday,
      tooltipTitle: m.isPartialToday ? `${m.labelShort} (hoje, parcial)` : m.labelShort,
      tooltipValue: dr(cr(m, s.metric), s.metric),
      tooltipSub: `${Zn(m.tokens)} tokens, ${$t(m.requests)} requisições`
    })), c = s.avgValue !== null && Number.isFinite(s.avgValue) && s.avgValue > 0 ? `média 7d ${dr(s.avgValue, s.metric)}` : void 0;
    return e(r, {
      points: i,
      width: 680,
      height: 160,
      accentColor: "var(--ov-accent)",
      panelBgColor: "var(--ov-bg-panel)",
      gridColor: "var(--ov-border)",
      mutedColor: "var(--ov-fg-ter)",
      borderStrongColor: "var(--ov-border-strong)",
      surfaceInsetColor: "var(--ov-surface-inset)",
      avgValue: s.avgValue,
      avgLabel: c,
      ariaLabel: `Curva de ${s.metric} dos últimos ${s.range} dias`,
      emptyLabel: "Sem pontos de uso registrados neste período.",
      wrapperAttr: { "data-overview-chart": "true" }
    });
  }
  return function(d) {
    var ye, Te, se, F, H, Y;
    const [i, c] = a.useState(
      () => d.initialSnapshot ?? null
    ), [m, u] = a.useState(
      () => d.initialLoading ?? (!d.initialSnapshot && !!(d.token || d.loadToken))
    ), [p, g] = a.useState("cost"), [f, b] = a.useState(30), [v, w] = a.useState("group"), C = d.nowMs ?? Date.now(), h = a.useCallback(async () => {
      if (!(d.initialSnapshot && !d.token && !d.loadToken)) {
        u(!0);
        try {
          let G = String(d.token || "").trim();
          !G && typeof d.loadToken == "function" && (G = String(await d.loadToken() || "").trim());
          const ce = await Uc(t, { token: G, nowMs: d.nowMs });
          c(ce), typeof d.onRefresh == "function" && d.onRefresh();
        } finally {
          u(!1);
        }
      }
    }, [d.token, d.loadToken, d.initialSnapshot, d.nowMs]);
    a.useEffect(() => {
      if (d.initialSnapshot) {
        c(d.initialSnapshot), u(!!d.initialLoading);
        return;
      }
      !d.token && !d.loadToken || h();
    }, [d.initialSnapshot, d.initialLoading, d.token, h]);
    const M = m && !i, N = (i == null ? void 0 : i.balance) ?? null, k = (i == null ? void 0 : i.trend) ?? null, x = Kc(i, p), y = ((ye = k == null ? void 0 : k.data) == null ? void 0 : ye.runway.sentence) || "Ainda sem histórico para estimar a duração do saldo", A = e(
      "section",
      { className: "ov-card", "data-overview-block": "autonomy" },
      M ? e(
        a.Fragment,
        null,
        e("span", { className: "ov-skel", style: { width: "120px", height: "14px" } }),
        e("span", { className: "ov-skel", style: { width: "210px", height: "36px" } }),
        e("span", { className: "ov-skel", style: { width: "68%", height: "16px" } }),
        e("span", { className: "ov-skel", style: { width: "100%", height: "148px" } })
      ) : e(
        a.Fragment,
        null,
        e(
          "div",
          { className: "ov-hero-top" },
          e(
            "div",
            { className: "ov-hero-balance-wrap" },
            e("span", { className: "ov-hero-kicker" }, "Saldo disponível"),
            (N == null ? void 0 : N.status) === "error" ? e(
              "div",
              { className: "ov-block-error", "data-block-error": "balance" },
              ia("o saldo", N.error)
            ) : e(
              "div",
              { className: "ov-hero-balance", "data-overview-balance": "true" },
              da(((Te = N == null ? void 0 : N.data) == null ? void 0 : Te.balanceUsd) ?? null)
            ),
            e(
              "p",
              { className: "ov-hero-sentence", "data-overview-runway": "true" },
              y
            )
          ),
          e(
            "div",
            { className: "ov-controls-row" },
            e(
              "div",
              { className: "ov-seg", role: "group", "aria-label": "Métrica da curva" },
              [
                { id: "cost", label: "Custo" },
                { id: "tokens", label: "Tokens" },
                { id: "requests", label: "Requisições" }
              ].map(
                (G) => e(
                  "button",
                  {
                    key: G.id,
                    type: "button",
                    className: "ov-seg-btn",
                    "data-metric": G.id,
                    "data-active": p === G.id ? "true" : "false",
                    onClick: () => g(G.id)
                  },
                  G.label
                )
              )
            ),
            e(
              "div",
              { className: "ov-seg", role: "group", "aria-label": "Janela da curva" },
              [
                { id: 7, label: "7 dias" },
                { id: 30, label: "30 dias" }
              ].map(
                (G) => e(
                  "button",
                  {
                    key: G.id,
                    type: "button",
                    className: "ov-seg-btn",
                    "data-range": String(G.id),
                    "data-active": f === G.id ? "true" : "false",
                    onClick: () => b(G.id)
                  },
                  G.label
                )
              )
            ),
            e(
              "button",
              {
                type: "button",
                className: "ov-refresh-btn",
                disabled: m,
                onClick: () => void h()
              },
              m ? "Atualizando..." : "Atualizar"
            )
          )
        ),
        (k == null ? void 0 : k.status) === "error" ? e(
          "div",
          { className: "ov-block-error", "data-block-error": "trend" },
          ia("a curva de gasto", k.error)
        ) : e(l, {
          points: ((se = k == null ? void 0 : k.data) == null ? void 0 : se.points) || [],
          metric: p,
          range: f,
          avgValue: x
        }),
        e(
          "div",
          { className: "ov-hero-foot" },
          e(o, {
            block: k ?? N,
            sourceLabel: "NexusMind API",
            nowMs: C
          }),
          ((N == null ? void 0 : N.status) === "stale" || (k == null ? void 0 : k.status) === "stale") && e(
            "span",
            { className: "ov-stale-note" },
            "Exibindo último snapshot em cache enquanto o gateway responde."
          )
        )
      )
    ), S = (i == null ? void 0 : i.today) ?? null, E = (S == null ? void 0 : S.data) ?? null, L = e(
      "section",
      { className: "ov-today-wrap", "data-overview-block": "today" },
      e(
        "div",
        { className: "ov-today-head" },
        e("h2", { className: "ov-section-title" }, "Hoje"),
        e(o, { block: S, sourceLabel: "dashboard/stats", nowMs: C })
      ),
      M ? e(
        "div",
        { style: { padding: "14px 18px", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px" } },
        [0, 1, 2, 3].map(
          (G) => e("span", { key: G, className: "ov-skel", style: { height: "54px" } })
        )
      ) : (S == null ? void 0 : S.status) === "error" ? e(
        "div",
        { style: { padding: "14px 18px" } },
        e(
          "div",
          { className: "ov-block-error", "data-block-error": "today" },
          ia("os dados de hoje", S.error)
        )
      ) : e(
        "div",
        { className: "ov-today" },
        e(
          "div",
          { className: "ov-today-cell" },
          e("span", { className: "ov-today-label" }, "Gasto até agora"),
          e("span", { className: "ov-today-val" }, da((E == null ? void 0 : E.costUsd) ?? null)),
          E != null && E.costDelta.label ? e(
            "span",
            {
              className: "ov-today-delta",
              "data-tone": E.costDelta.tone
            },
            E.costDelta.label
          ) : null
        ),
        e(
          "div",
          { className: "ov-today-cell" },
          e("span", { className: "ov-today-label" }, "Tokens"),
          e("span", { className: "ov-today-val" }, Zn((E == null ? void 0 : E.tokens) ?? null)),
          E != null && E.tokensDelta.label ? e(
            "span",
            {
              className: "ov-today-delta",
              "data-tone": E.tokensDelta.tone
            },
            E.tokensDelta.label
          ) : null
        ),
        e(
          "div",
          { className: "ov-today-cell" },
          e("span", { className: "ov-today-label" }, "Requisições"),
          e("span", { className: "ov-today-val" }, $t((E == null ? void 0 : E.requests) ?? null)),
          E != null && E.requestsDelta.label ? e(
            "span",
            {
              className: "ov-today-delta",
              "data-tone": E.requestsDelta.tone
            },
            E.requestsDelta.label
          ) : null
        ),
        e(
          "div",
          { className: "ov-today-cell" },
          e("span", { className: "ov-today-label" }, "Até o primeiro token"),
          e("span", { className: "ov-today-val" }, eo((E == null ? void 0 : E.ttftMs) ?? null)),
          e("span", { className: "ov-today-delta", "data-tone": "neutral" }, "mediana p50")
        )
      )
    ), U = (i == null ? void 0 : i.money) ?? null, R = v === "group" ? ((F = U == null ? void 0 : U.data) == null ? void 0 : F.groups) || [] : ((H = U == null ? void 0 : U.data) == null ? void 0 : H.models) || [], z = R.reduce((G, ce) => Math.max(G, ce.costUsd), 0), O = e(
      "section",
      { className: "ov-card", "data-overview-block": "money" },
      e(
        "div",
        { className: "ov-section-head" },
        e(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "2px" } },
          e("h2", { className: "ov-section-title" }, "Para onde vai o dinheiro"),
          e(
            "span",
            { className: "ov-hint" },
            (Y = U == null ? void 0 : U.data) != null && Y.sampleNotice ? `Últimos 30 dias (${U.data.sampleNotice})` : "Últimos 30 dias"
          )
        ),
        e(
          "div",
          { className: "ov-seg", role: "group", "aria-label": "Agrupar gasto" },
          [
            { id: "group", label: "Grupo" },
            { id: "model", label: "Modelo" }
          ].map(
            (G) => e(
              "button",
              {
                key: G.id,
                type: "button",
                className: "ov-seg-btn",
                "data-money-mode": G.id,
                "data-active": v === G.id ? "true" : "false",
                onClick: () => w(G.id)
              },
              G.label
            )
          )
        )
      ),
      M ? e(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "12px" } },
        [0, 1, 2, 3].map(
          (G) => e("span", { key: G, className: "ov-skel", style: { height: "28px" } })
        )
      ) : (U == null ? void 0 : U.status) === "error" ? e(
        "div",
        { className: "ov-block-error", "data-block-error": "money" },
        ia("a distribuição de gasto", U.error)
      ) : R.length === 0 ? e(
        "div",
        { style: { fontSize: "12.5px", color: "var(--ov-fg-ter)", padding: "8px 0" } },
        "Nenhum gasto registrado nos últimos 30 dias."
      ) : e(
        "div",
        { className: "ov-bars" },
        R.slice(0, 8).map((G) => {
          const ce = z > 0 && G.costUsd > 0 ? Math.max(3, Math.min(100, G.costUsd / z * 100)) : 0;
          return e(
            "div",
            { key: G.id, className: "ov-bar-row", "data-money-item": G.name },
            e(
              "div",
              { className: "ov-bar-head" },
              e(
                "span",
                { className: "ov-bar-name", "data-unused": G.unused ? "true" : "false" },
                G.name
              ),
              e(
                "span",
                { className: "ov-bar-right" },
                !G.unused && e("span", { className: "ov-bar-cost" }, da(G.costUsd)),
                e("span", { className: "ov-bar-sub" }, G.subtitle)
              )
            ),
            e(
              "div",
              { className: "ov-bar-track" },
              e("div", {
                className: "ov-bar-fill",
                style: { width: `${ce.toFixed(1)}%` }
              })
            )
          );
        })
      )
    ), P = (i == null ? void 0 : i.health) ?? null, te = (P == null ? void 0 : P.data) || [], j = e(
      "section",
      { className: "ov-card", "data-overview-block": "health" },
      e(
        "div",
        { className: "ov-section-head" },
        e(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "2px" } },
          e("h2", { className: "ov-section-title" }, "Saúde dos grupos"),
          e("span", { className: "ov-hint" }, "Últimas 24 horas")
        ),
        e(o, { block: P, sourceLabel: "channel-monitor-v2", nowMs: C })
      ),
      M ? e(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "12px" } },
        [0, 1, 2, 3].map(
          (G) => e("span", { key: G, className: "ov-skel", style: { height: "30px" } })
        )
      ) : (P == null ? void 0 : P.status) === "error" ? e(
        "div",
        { className: "ov-block-error", "data-block-error": "health" },
        ia("a saúde dos grupos", P.error)
      ) : te.length === 0 ? e(
        "div",
        { style: { fontSize: "12.5px", color: "var(--ov-fg-ter)", padding: "8px 0" } },
        "Sem medição de saúde ainda"
      ) : e(
        "div",
        { className: "ov-health-list" },
        te.map(
          (G) => e(
            "div",
            { key: G.id, className: "ov-health-row", "data-health-group": G.name },
            e(
              "div",
              { className: "ov-health-main" },
              e(
                "span",
                { className: "ov-health-name-wrap" },
                e("span", { className: "ov-dot", "data-tone": G.tone, "aria-hidden": "true" }),
                e("span", { className: "ov-health-name" }, G.name)
              ),
              e(
                "span",
                { className: "ov-health-metrics" },
                e("span", null, dn(G.availabilityPct, 1)),
                e("span", { style: { color: "var(--ov-fg-ter)" } }, eo(G.ttftP50Ms))
              )
            ),
            G.cause && e(
              "div",
              { className: "ov-health-cause", "data-tone": G.tone },
              G.cause
            )
          )
        )
      )
    ), K = (i == null ? void 0 : i.agents) ?? null, V = (K == null ? void 0 : K.data) ?? null, D = ((V == null ? void 0 : V.report.agents) || []).filter(
      (G) => G.agent !== Ot
    ), Se = D.reduce((G, ce) => Math.max(G, ce.actual_cost), 0), pe = e(
      "section",
      { className: "ov-card", "data-overview-block": "agents" },
      e(
        "div",
        { className: "ov-section-head" },
        e(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "2px" } },
          e("h2", { className: "ov-section-title" }, "Gasto por agente"),
          e(
            "span",
            { className: "ov-hint" },
            V != null && V.sampleNotice ? `Quem do Buzz está consumindo o saldo (${V.sampleNotice})` : "Quem do Buzz está consumindo o saldo"
          )
        ),
        e(o, { block: K, sourceLabel: "usage", nowMs: C })
      ),
      M ? e("span", { className: "ov-skel", style: { height: "72px" } }) : (K == null ? void 0 : K.status) === "error" ? e(
        "div",
        { className: "ov-block-error", "data-block-error": "agents" },
        ia("o gasto por agente", K.error)
      ) : !(V != null && V.hasAttributedAgents) || D.length === 0 ? e(
        "div",
        { className: "ov-empty-agents", "data-agents-empty-state": "true" },
        e(
          "p",
          null,
          e("strong", null, "Os agentes ainda não se identificam ao roteador. "),
          "Ative a identificação para ver o gasto de cada agente aqui e nos KPIs do OrgFy. A sincronização grava uma chave local por agente; nada muda na sua conta do NexusMind."
        ),
        e(
          "div",
          { className: "ov-empty-agents-cta" },
          e(
            "button",
            {
              type: "button",
              className: "ov-btn-disabled",
              disabled: !0,
              "aria-disabled": "true"
            },
            "Ativar identificação"
          ),
          e("span", { className: "ov-hint" }, "Aguardando liberação")
        )
      ) : e(
        "div",
        { className: "ov-bars" },
        D.map((G) => {
          const ce = Se > 0 && G.actual_cost > 0 ? Math.max(3, Math.min(100, G.actual_cost / Se * 100)) : 0;
          return e(
            "div",
            { key: G.agent, className: "ov-bar-row", "data-agent-row": G.agent },
            e(
              "div",
              { className: "ov-bar-head" },
              e("span", { className: "ov-bar-name" }, G.agent),
              e(
                "span",
                { className: "ov-bar-right" },
                e("span", { className: "ov-bar-cost" }, da(G.actual_cost)),
                e(
                  "span",
                  { className: "ov-bar-sub" },
                  `${$t(G.requests)} ${G.requests === 1 ? "requisição" : "requisições"}`
                )
              )
            ),
            e(
              "div",
              { className: "ov-bar-track" },
              e("div", {
                className: "ov-bar-fill",
                style: { width: `${ce.toFixed(1)}%` }
              })
            )
          );
        })
      )
    );
    return e(
      "div",
      { className: "ov-root", "data-overview-tab": "true" },
      e("style", { "data-overview-tab-css": "true" }, jc),
      A,
      L,
      e("div", { className: "ov-grid2" }, O, j),
      pe
    );
  };
}
const Vc = "nexusmind.models.filters.v1", Hc = 5 * 60 * 1e3, ao = Object.freeze({
  search: "",
  providers: [],
  group: "all",
  state: "active",
  designation: "all",
  quality: "all",
  cost: "all",
  sort: "most_used_30d",
  pageSize: rs
}), Qc = /* @__PURE__ */ new Set(["active", "disabled", "all"]), Jc = /* @__PURE__ */ new Set(["all", "auto", "vip", "blocked"]), Xc = /* @__PURE__ */ new Set(["all", "approved", "rejected", "unmeasured"]), Yc = /* @__PURE__ */ new Set(["all", "free", "up_to_1", "up_to_5", "above_5"]), Zc = /* @__PURE__ */ new Set(["most_used_30d", "name", "cost", "latency", "score"]), ed = /* @__PURE__ */ new Set([25, 50, 100]);
function td(t, a = { ...ao, providers: [] }) {
  const e = Array.isArray(t.providers) ? Array.from(
    new Set(
      t.providers.map((c) => String(c || "").trim().toLowerCase()).filter((c) => !!c && c in Ft)
    )
  ) : [...a.providers], n = Qc.has(t.state) ? t.state : a.state, o = Jc.has(t.designation) ? t.designation : a.designation, r = Xc.has(t.quality) ? t.quality : a.quality, l = Yc.has(t.cost) ? t.cost : a.cost, s = Zc.has(t.sort) ? t.sort : a.sort, d = Number(t.pageSize), i = ed.has(d) ? d : a.pageSize;
  return {
    search: typeof t.search == "string" ? t.search : a.search,
    providers: e,
    group: typeof t.group == "string" && t.group.trim() ? t.group.trim() : a.group,
    state: n,
    designation: o,
    quality: r,
    cost: l,
    sort: s,
    pageSize: i
  };
}
function ad(t) {
  return t.search.trim() !== "" || t.providers.length > 0 || t.group !== "all" || t.state !== "active" || t.designation !== "all" || t.quality !== "all" || t.cost !== "all" || t.sort !== "most_used_30d";
}
function ur(t) {
  let a = 0;
  return t.group !== "all" && (a += 1), t.state !== "active" && (a += 1), t.designation !== "all" && (a += 1), t.quality !== "all" && (a += 1), t.cost !== "all" && (a += 1), a;
}
const un = /* @__PURE__ */ new Map();
function hs(t) {
  const a = t.trim();
  return a ? `${a.slice(0, 12)}:${a.length}` : "";
}
function mr(t, a = Date.now()) {
  const e = hs(t);
  if (!e) return null;
  const n = un.get(e);
  return n ? a - n.fetchedAt > Hc ? (un.delete(e), null) : n : null;
}
function nd(t, a, e = Date.now()) {
  const n = hs(t);
  n && un.set(n, { ...a, fetchedAt: e });
}
function Hd() {
  un.clear();
}
const pr = Object.freeze([
  { id: "enable_filtered", label: "Ativar filtrados", destructive: !1 },
  {
    id: "disable_filtered",
    label: "Desativar filtrados",
    destructive: !0,
    confirmTitle: "Desativar modelos filtrados?",
    confirmDescription: "Os modelos ativos no filtro atual serão ocultados do catálogo e removidos na próxima sincronização."
  },
  {
    id: "disable_free",
    label: "Desativar modelos :free",
    destructive: !0,
    confirmTitle: "Desativar modelos :free?",
    confirmDescription: "Todos os modelos gratuitos (:free) do catálogo serão desativados para evitar limites de taxa."
  },
  { id: "test_visible", label: "Testar visíveis", destructive: !1 },
  { id: "qualify_visible", label: "Qualificar visíveis", destructive: !1 },
  { id: "protect_vips", label: "Proteger VIPs", destructive: !1 },
  {
    id: "disable_unavailable",
    label: "Desativar com erro",
    destructive: !0,
    confirmTitle: "Desativar modelos com falha no teste?",
    confirmDescription: "Modelos que falharam nos testes recentes serão desativados do catálogo local."
  },
  { id: "refresh_catalog", label: "Atualizar catálogo", destructive: !1 }
]), od = Object.freeze([
  { value: "most_used_30d", label: "Mais usado (30 d)" },
  { value: "name", label: "Nome" },
  { value: "cost", label: "Custo" },
  { value: "latency", label: "Latência" },
  { value: "score", label: "Nota" }
]);
function rd(t) {
  const a = Number.isFinite(t) ? Math.max(0, Math.floor(t)) : 0;
  return a === 0 ? "Ainda não usado" : a === 1 ? "Usado por 1 agente" : `Usado por ${a} agentes`;
}
function sd(t) {
  return typeof t != "number" || !Number.isFinite(t) || t <= 0 ? "—" : Ol(t);
}
function id(t) {
  return typeof t != "number" || !Number.isFinite(t) || t <= 0 ? "—" : t < 1e3 ? `${Math.round(t)} ms` : `${(t / 1e3).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })} s`;
}
function ld(t, a) {
  const e = Math.max(0, Math.floor(t));
  return a ? {
    text: e === 1 ? "1 modelo desativado exibido ao final da lista." : `${e} modelos desativados exibidos ao final da lista.`,
    actionLabel: "Ocultar desativados"
  } : {
    text: e === 1 ? "1 modelo desativado está oculto." : `${e} modelos desativados estão ocultos.`,
    actionLabel: "Mostrar desativados"
  };
}
function qn(t) {
  var e, n;
  const a = {};
  try {
    const o = ((n = (e = t == null ? void 0 : t.agents) == null ? void 0 : e.snapshot) == null ? void 0 : n.call(e)) || {}, r = /* @__PURE__ */ new Set();
    for (const l of [o.agents, o.running])
      if (Array.isArray(l))
        for (const s of l) {
          const d = String((s == null ? void 0 : s.key) || "");
          if (!d || r.has(d)) continue;
          r.add(d);
          const i = s != null && s.config && typeof s.config == "object" ? s.config : {}, c = String((i == null ? void 0 : i.model) || "").trim();
          c && (a[c] = (a[c] ?? 0) + 1);
        }
  } catch {
  }
  return a;
}
function cd(t, a) {
  var o;
  const e = String((t == null ? void 0 : t.id) || "").trim().toLowerCase();
  if (e.includes(":free") || e.endsWith("-free") || e.endsWith("/free"))
    return 0;
  const n = [t.costPerMillion, t.price_per_m, (o = t.pricing) == null ? void 0 : o.per_million];
  for (const r of n) {
    const l = typeof r == "string" ? Number(r) : r;
    if (typeof l == "number" && Number.isFinite(l) && l >= 0)
      return l;
  }
  if (t.pricing && (t.pricing.prompt !== void 0 || t.pricing.completion !== void 0)) {
    const r = Number(t.pricing.prompt ?? 0), l = Number(t.pricing.completion ?? 0);
    if (Number.isFinite(r) && Number.isFinite(l) && r >= 0 && l >= 0) {
      if (r === 0 && l === 0) return 0;
      const s = l > 0 ? r * 0.7 + l * 0.3 : r;
      return s < 0.01 ? s * 1e6 : s;
    }
  }
  if (a && typeof a == "object") {
    const r = Number(a.costPerMillion ?? a.cost_per_m);
    if (Number.isFinite(r) && r >= 0) return r;
    const l = Number(a.actual_cost ?? a.cost), s = Number(a.total_tokens ?? a.tokens);
    if (Number.isFinite(l) && Number.isFinite(s) && s > 0 && l >= 0)
      return l / s * 1e6;
  }
  return null;
}
function dd(t) {
  return t === null || !Number.isFinite(t) ? "unknown" : t <= 0 ? "free" : t <= 1 ? "up_to_1" : t <= 5 ? "up_to_5" : "above_5";
}
function ud(t, a) {
  const e = typeof (t == null ? void 0 : t.score) == "number" && Number.isFinite(t.score) ? t.score : typeof (a == null ? void 0 : a.qualityScore) == "number" && Number.isFinite(a.qualityScore) ? a.qualityScore : null;
  return (t == null ? void 0 : t.status) === "approved" || (a == null ? void 0 : a.toolCallOk) === !0 ? { bucket: "approved", score: e } : (t == null ? void 0 : t.status) === "rejected" || (a == null ? void 0 : a.toolCallOk) === !1 || a && a.online === !1 ? { bucket: "rejected", score: e } : { bucket: "unmeasured", score: e };
}
function md(t) {
  var l, s, d, i, c, m, u, p, g;
  if (t.isDisabled)
    return { state: "disabled", label: "Desativado", tone: "disabled" };
  if (((l = t.testRes) == null ? void 0 : l.status) === "testing" || ((s = t.qualRes) == null ? void 0 : s.status) === "testing")
    return { state: "testing", label: "Testando...", tone: "info" };
  if (((d = t.testRes) == null ? void 0 : d.status) === "error")
    return {
      state: "error",
      label: "Falha no teste",
      tone: "danger",
      detail: t.testRes.errorMsg || "Falha no teste de conectividade"
    };
  if (((i = t.qualRes) == null ? void 0 : i.status) === "rejected")
    return {
      state: "error",
      label: "Falha no teste",
      tone: "danger",
      detail: t.qualRes.error || "Reprovado na qualificação de Tier"
    };
  const a = String(((c = t.monitor) == null ? void 0 : c.health) || "").trim().toLowerCase(), e = typeof ((m = t.monitor) == null ? void 0 : m.errorRate) == "number" ? t.monitor.errorRate : 0, n = (u = t.quarantine) != null && u.expiresAt ? Date.parse(t.quarantine.expiresAt) : NaN, o = !!(t.quarantine && (!Number.isFinite(n) || n > Date.now())), r = !!(t.qualityBench && (!t.qualityBench.online || t.qualityBench.toolCallOk === !1));
  return o || a === "degraded" || a === "warning" || a === "critical" || e >= 0.05 || r ? { state: "unstable", label: "Instável", tone: "warn", detail: o ? ((p = t.quarantine) == null ? void 0 : p.reason) || "Modelo em quarentena temporária" : e >= 0.05 ? `Taxa de erro de ${Math.round(e * 100)}% nas últimas 24 h` : r ? ((g = t.qualityBench) == null ? void 0 : g.errorMsg) || "Instabilidade detectada no benchmark" : "Canal degradado nas últimas 24 h" } : { state: "active", label: "Ativo", tone: "ok" };
}
function no(t, a) {
  const e = a[t], n = String((e == null ? void 0 : e.groupName) || (e == null ? void 0 : e.platformLabel) || t.replace(/^nexusmind_/, "") || "Geral").trim();
  return n.replace(/^saldo\s+/i, "").replace(/[-\s]+saldo$/i, "").trim() || (e == null ? void 0 : e.platformLabel) || n || "Geral";
}
function fr(t, a, e) {
  switch (e) {
    case "name":
      return t.id.localeCompare(a.id);
    case "cost": {
      const n = t.costPerMillionUsd === null ? Number.POSITIVE_INFINITY : t.costPerMillionUsd, o = a.costPerMillionUsd === null ? Number.POSITIVE_INFINITY : a.costPerMillionUsd;
      return n !== o ? n - o : t.id.localeCompare(a.id);
    }
    case "latency": {
      const n = t.latencyP50Ms === null ? Number.POSITIVE_INFINITY : t.latencyP50Ms, o = a.latencyP50Ms === null ? Number.POSITIVE_INFINITY : a.latencyP50Ms;
      return n !== o ? n - o : t.id.localeCompare(a.id);
    }
    case "score": {
      const n = t.qualityScore === null ? Number.NEGATIVE_INFINITY : t.qualityScore, o = a.qualityScore === null ? Number.NEGATIVE_INFINITY : a.qualityScore;
      return o !== n ? o - n : t.id.localeCompare(a.id);
    }
    case "most_used_30d":
    default: {
      const n = t.spend30dUsd ?? 0, o = a.spend30dUsd ?? 0;
      return o !== n ? o - n : a.agentCount !== t.agentCount ? a.agentCount - t.agentCount : t.id.localeCompare(a.id);
    }
  }
}
function pd(t) {
  const a = new Set(t.disabledModels || []), e = t.spendByModel || {}, n = t.monitorByModel || {}, o = t.agentCountsByModel || {}, r = t.usageByModelCache || {}, l = t.modelTests || {}, s = t.modelQualifications || {}, d = t.qualityBench || {}, i = t.quarantines || {}, c = String(t.searchQuery || "").trim().toLowerCase(), m = Array.isArray(t.selectedProviders) ? t.selectedProviders : [], u = new Set(m), p = t.stateFilter ?? (t.showDisabled ? "all" : "active"), g = t.designationFilter ?? "all", f = t.qualityFilter ?? "all", b = t.costFilter ?? "all", v = t.sortBy ?? "most_used_30d", w = [], C = {};
  for (const z of t.models || []) {
    const O = String((z == null ? void 0 : z.id) || "").trim();
    if (!O) continue;
    const P = t.getModelGroups(z, t.activeGroupsMap), te = a.has(O), j = (t.selectedGroup !== "all" && P.includes(t.selectedGroup) ? t.selectedGroup : null) || (z.primaryGroup && t.activeGroupsMap[z.primaryGroup] ? z.primaryGroup : null) || P[0] || "nexusmind_openai", K = no(j, t.activeGroupsMap), V = t.activeGroupsMap[j], D = Fa({
      model: O,
      platform: V == null ? void 0 : V.platformKey,
      groupId: j,
      groupLabel: K
    });
    C[D] = (C[D] ?? 0) + 1;
    const Se = Number(o[O] ?? 0), pe = r[O], ye = typeof e[O] == "number" ? e[O] : typeof (pe == null ? void 0 : pe.actual_cost) == "number" ? pe.actual_cost : typeof (pe == null ? void 0 : pe.cost) == "number" ? pe.cost : null, Te = typeof ye == "number" && Number.isFinite(ye) && ye > 0 ? ye : null, se = cd(z, pe), F = dd(se), H = l[O], Y = s[O], G = n[O], ce = d[O], Q = typeof (G == null ? void 0 : G.p50Ms) == "number" && G.p50Ms > 0 ? G.p50Ms : typeof (H == null ? void 0 : H.latency) == "number" && H.latency > 0 ? H.latency : typeof (ce == null ? void 0 : ce.latencyMs) == "number" && ce.latencyMs > 0 ? ce.latencyMs : typeof (pe == null ? void 0 : pe.avgLatencyMs) == "number" && pe.avgLatencyMs > 0 ? pe.avgLatencyMs : null, de = ud(Y, ce), I = md({
      isDisabled: te,
      testRes: H,
      qualRes: Y,
      monitor: G,
      qualityBench: ce,
      quarantine: i[O]
    }), X = t.vipPolicy ? ua(O, j, t.vipPolicy, t.disabledModels) : te ? "blocked" : "auto";
    w.push({
      id: O,
      item: z,
      brand: D,
      isDisabled: te,
      groupId: j,
      groups: P,
      groupLabel: K,
      agentCount: Se,
      usageSubtext: rd(Se),
      spend30dUsd: Te,
      costPerMillionUsd: se,
      costBucket: F,
      latencyP50Ms: Q,
      qualityBucket: de.bucket,
      qualityScore: de.score,
      status: I,
      accessMode: X,
      testRes: H,
      qualRes: Y
    });
  }
  const h = (z) => !c || z.id.toLowerCase().includes(c) || z.groupLabel.toLowerCase().includes(c) || (Ft[z.brand] || "").toLowerCase().includes(c), M = (z) => u.size === 0 || u.has(z.brand), N = (z) => t.selectedGroup === "all" || z.groups.includes(t.selectedGroup), k = (z) => p === "all" || (p === "active" ? !z.isDisabled : z.isDisabled), x = (z) => g === "all" || z.accessMode === g, y = (z) => f === "all" || z.qualityBucket === f, A = (z) => b === "all" || z.costBucket === b, S = {
    providers: {},
    groups: { all: 0 },
    state: { active: 0, disabled: 0, all: 0 },
    designation: { all: 0, auto: 0, vip: 0, blocked: 0 },
    quality: { all: 0, approved: 0, rejected: 0, unmeasured: 0 },
    cost: { all: 0, free: 0, up_to_1: 0, up_to_5: 0, above_5: 0 }
  };
  for (const z of t.activeGroups)
    S.groups[z.id] = 0;
  const E = [], L = [];
  for (const z of w) {
    const O = h(z), P = M(z), te = N(z), j = k(z), K = x(z), V = y(z), D = A(z);
    if (O && te && j && K && V && D && (S.providers[z.brand] = (S.providers[z.brand] ?? 0) + 1), O && P && j && K && V && D) {
      S.groups.all += 1;
      for (const Se of z.groups)
        S.groups[Se] = (S.groups[Se] ?? 0) + 1;
    }
    O && P && te && K && V && D && (S.state.all += 1, z.isDisabled ? S.state.disabled += 1 : S.state.active += 1), O && P && te && j && V && D && (S.designation.all += 1, S.designation[z.accessMode] += 1), O && P && te && j && K && D && (S.quality.all += 1, S.quality[z.qualityBucket] += 1), O && P && te && j && K && V && (S.cost.all += 1, z.costBucket !== "unknown" && (S.cost[z.costBucket] += 1)), O && P && te && K && V && D && (z.isDisabled ? L.push(z) : E.push(z));
  }
  E.sort((z, O) => fr(z, O, v)), L.sort(
    (z, O) => v === "most_used_30d" ? z.id.localeCompare(O.id) : fr(z, O, v)
  );
  let U;
  p === "disabled" ? U = [...L] : p === "all" ? U = [...E, ...L] : U = [...E];
  const R = Object.keys(C).sort((z, O) => {
    const P = S.providers[z] ?? 0, te = S.providers[O] ?? 0;
    if (te !== P) return te - P;
    const j = C[z] ?? 0, K = C[O] ?? 0;
    return K !== j ? K - j : (Ft[z] || z).localeCompare(Ft[O] || O);
  });
  return {
    visibleRows: U,
    activeRows: E,
    disabledRows: L,
    activeCount: E.length,
    disabledCount: L.length,
    totalInScope: E.length + L.length,
    totalCatalogCount: w.length,
    groupCounts: S.groups,
    facetCounts: S,
    availableProviders: R
  };
}
function fd(t = /* @__PURE__ */ new Date()) {
  const a = new Date(t.getTime()), e = new Date(t.getTime());
  e.setDate(e.getDate() - 29);
  const n = (o) => `${o.getFullYear()}-${String(o.getMonth() + 1).padStart(2, "0")}-${String(o.getDate()).padStart(2, "0")}`;
  return { start_date: n(e), end_date: n(a) };
}
const gd = `
[data-nexusmind-root="true"] .nm-models-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-seg-scroll {
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
  flex-shrink: 1;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-seg-scroll::-webkit-scrollbar {
  display: none;
}

[data-nexusmind-root="true"] .nm-models-seg {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  background: var(--nm-inset);
  border-radius: 10px;
  padding: 3px;
  gap: 2px;
  max-width: 100%;
  overflow-x: auto;
  white-space: nowrap;
  scrollbar-width: none;
}

[data-nexusmind-root="true"] .nm-models-seg::-webkit-scrollbar {
  display: none;
}

[data-nexusmind-root="true"] .nm-models-seg-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  background: transparent;
  padding: 5px 10px;
  border-radius: 8px;
  color: var(--nm-fg-secondary);
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 0.12s ease, color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-models-seg-count {
  font-size: 11.5px;
  font-weight: 400;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

[data-nexusmind-root="true"] .nm-models-seg-btn[aria-pressed="true"] .nm-models-seg-count {
  color: var(--nm-fg-secondary);
}

[data-nexusmind-root="true"] .nm-models-seg-btn:hover:not(:disabled) {
  color: var(--nm-fg);
}

[data-nexusmind-root="true"] .nm-models-seg-btn[aria-pressed="true"] {
  background: var(--nm-card);
  color: var(--nm-fg);
  font-weight: 600;
  box-shadow: 0 0 0 1px var(--nm-border);
}

[data-nexusmind-root="true"] .nm-models-seg-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-models-actions-anchor {
  position: relative;
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-models-menu-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg);
  border-radius: 10px;
  padding: 7px 12px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, border-color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-models-menu-trigger:hover {
  background: var(--nm-surface);
  border-color: var(--nm-border-strong);
}

[data-nexusmind-root="true"] .nm-models-popover {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 30;
  min-width: 220px;
  padding: 6px;
  border-radius: 12px;
  background: var(--nm-card);
  border: 1px solid var(--nm-border-strong);
  box-shadow: 0 10px 28px color-mix(in srgb, CanvasText 18%, transparent);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

[data-nexusmind-root="true"] .nm-models-menu-item {
  width: 100%;
  border: 0;
  background: transparent;
  color: var(--nm-fg);
  text-align: left;
  padding: 7px 10px;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

[data-nexusmind-root="true"] .nm-models-menu-item:hover:not(:disabled) {
  background: var(--nm-surface);
}

[data-nexusmind-root="true"] .nm-models-menu-item[data-destructive="true"] {
  color: var(--nm-danger);
}

[data-nexusmind-root="true"] .nm-models-menu-item:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-models-menu-sep {
  height: 1px;
  background: var(--nm-border);
  margin: 4px 4px;
}

[data-nexusmind-root="true"] .nm-models-confirm {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 12px;
  background: var(--nm-danger-soft);
  border: 1px solid var(--nm-danger-border);
  color: var(--nm-fg);
  font-size: 13px;
}

[data-nexusmind-root="true"] .nm-models-confirm-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-confirm-title {
  font-weight: 600;
  color: var(--nm-danger);
}

[data-nexusmind-root="true"] .nm-models-confirm-desc {
  font-size: 12.5px;
  color: var(--nm-fg-secondary);
}

[data-nexusmind-root="true"] .nm-models-confirm-btns {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-models-panel {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  overflow: visible;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 6.5rem 6.2rem 5rem 6.8rem 12.5rem;
  gap: 10px;
  align-items: center;
  padding: 10px 14px;
  border-top: 1px solid var(--nm-border);
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-row.is-head {
  font-size: 12px;
  color: var(--nm-muted);
  border-top: 0;
  padding-top: 12px;
  padding-bottom: 10px;
}

[data-nexusmind-root="true"] .nm-models-head-actions {
  text-align: right;
}

[data-nexusmind-root="true"] .nm-models-row.is-disabled {
  opacity: 0.62;
}

[data-nexusmind-root="true"] .nm-models-name-wrap {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

[data-nexusmind-root="true"] .nm-models-name-col {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

[data-nexusmind-root="true"] .nm-models-name-line {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-name {
  font-weight: 550;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-models-row.is-disabled .nm-models-name {
  color: var(--nm-fg-secondary);
  text-decoration: none;
}

[data-nexusmind-root="true"] .nm-models-sub {
  font-size: 12px;
  color: var(--nm-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-models-cell-muted {
  color: var(--nm-fg-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-models-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--nm-fg);
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-models-row.is-disabled .nm-models-status {
  color: var(--nm-muted);
}

[data-nexusmind-root="true"] .nm-models-row-actions {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-models-row-confirm {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 6px;
  border-radius: 8px;
  background: var(--nm-danger-soft);
  border: 1px solid var(--nm-danger-border);
  font-size: 12px;
  color: var(--nm-fg);
}

[data-nexusmind-root="true"] .nm-models-footer {
  padding: 12px 16px;
  border-top: 1px solid var(--nm-border);
  font-size: 13px;
  color: var(--nm-fg-secondary);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

[data-nexusmind-root="true"] .nm-models-linkbtn {
  border: 0;
  background: none;
  color: var(--nm-primary-text);
  cursor: pointer;
  padding: 0;
  font-size: 13px;
  font-weight: 600;
}

[data-nexusmind-root="true"] .nm-models-linkbtn:hover {
  text-decoration: underline;
}

[data-nexusmind-root="true"] .nm-models-empty {
  padding: 28px 18px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: var(--nm-fg-secondary);
  font-size: 13.5px;
}

[data-nexusmind-root="true"] .nm-models-empty-title {
  font-weight: 600;
  color: var(--nm-fg);
}

[data-nexusmind-root="true"] .nm-models-source-note {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  font-size: 12px;
  color: var(--nm-muted);
}

[data-nexusmind-root="true"] .nm-models-skel-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 6.5rem 6.2rem 5rem 6.8rem 12.5rem;
  gap: 10px;
  align-items: center;
  padding: 13px 14px;
  border-top: 1px solid var(--nm-border);
}

[data-nexusmind-root="true"] .nm-models-mobile-meta {
  display: none;
}

@media (max-width: 760px) {
  [data-nexusmind-root="true"] .nm-models-row.is-head {
    display: none;
  }
  [data-nexusmind-root="true"] .nm-models-row {
    grid-template-columns: minmax(0, 1fr) auto;
    row-gap: 6px;
    padding: 12px 14px;
  }
  [data-nexusmind-root="true"] .nm-models-col-group,
  [data-nexusmind-root="true"] .nm-models-col-spend,
  [data-nexusmind-root="true"] .nm-models-col-latency,
  [data-nexusmind-root="true"] .nm-models-col-status {
    display: none;
  }
  [data-nexusmind-root="true"] .nm-models-mobile-meta {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 12px;
    font-size: 12.5px;
    color: var(--nm-fg-secondary);
  }
  [data-nexusmind-root="true"] .nm-models-skel-row {
    grid-template-columns: 1fr 4.5rem;
  }
  [data-nexusmind-root="true"] .nm-models-skel-row > :nth-child(n+3) {
    display: none;
  }
}
` + tc + uo;
function hd(t, a) {
  if (t.confirmAction !== a.confirmAction || t.hostUI !== a.hostUI || t.hostIcons !== a.hostIcons) return !1;
  const e = t.row, n = a.row;
  return e.id === n.id && e.brand === n.brand && e.isDisabled === n.isDisabled && e.groupLabel === n.groupLabel && e.agentCount === n.agentCount && e.spend30dUsd === n.spend30dUsd && e.latencyP50Ms === n.latencyP50Ms && e.status.state === n.status.state && e.status.label === n.status.label && e.status.tone === n.status.tone && e.status.detail === n.status.detail && e.accessMode === n.accessMode && e.testRes === n.testRes && e.qualRes === n.qualRes;
}
function yd(t) {
  const a = t.react, e = a.createElement;
  function n(l) {
    var g, f, b, v, w, C, h, M, N, k;
    const { row: s, confirmAction: d, hostIcons: i, hostUI: c } = l, m = sd(s.spend30dUsd), u = id(s.latencyP50Ms), p = s.status.tone === "ok" ? "ok" : s.status.tone === "warn" ? "warn" : s.status.tone === "danger" ? "danger" : void 0;
    return e(
      "div",
      {
        key: s.id,
        className: `nm-models-row nm-num${s.isDisabled ? " is-disabled" : ""}`,
        "data-model-row": s.id,
        "data-model-disabled": s.isDisabled ? "true" : "false",
        "data-model-state": s.status.state,
        "data-model-brand": s.brand
      },
      // Coluna 1: BrandIcon (SVG em cache) + Modelo + linha secundária ("Usado por N agentes")
      e(
        "div",
        { className: "nm-models-name-wrap" },
        Xe(a, {
          brand: s.brand,
          model: s.id,
          platform: s.groupLabel,
          hostIcons: i,
          size: 18
        }),
        e(
          "div",
          { className: "nm-models-name-col" },
          e(
            "div",
            { className: "nm-models-name-line" },
            e("span", { className: "nm-models-name", title: s.id }, s.id),
            s.accessMode === "vip" && !s.isDisabled && e("span", { className: "nm-pill", "data-tone": "warn" }, "VIP")
          ),
          e("span", { className: "nm-models-sub" }, s.usageSubtext)
        )
      ),
      // Coluna 2: Grupo
      e("span", { className: "nm-models-col-group nm-models-cell-muted", title: s.groupLabel }, s.groupLabel),
      // Coluna 3: Gasto 30 dias
      e("span", { className: "nm-models-col-spend" }, m),
      // Coluna 4: Latência p50
      e("span", { className: "nm-models-col-latency nm-models-cell-muted" }, u),
      // Coluna 5: Estado (LED + rótulo)
      e(
        "span",
        {
          className: "nm-models-col-status nm-models-status",
          title: s.status.detail || s.status.label
        },
        e("i", { className: "nm-led", "data-tone": p, "aria-hidden": "true" }),
        e("span", null, s.status.label)
      ),
      // Coluna 6: Ações diretas em ícone
      e(
        "div",
        { className: "nm-models-row-actions" },
        d ? e(
          "div",
          { className: "nm-models-row-confirm", "data-row-confirm": s.id },
          e("span", null, d === "block" ? "Bloquear?" : "Desativar?"),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-row-confirm-cancel": "true",
              onClick: l.onCancelConfirm
            },
            "Cancelar"
          ),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "danger",
              "data-row-confirm-accept": d,
              onClick: () => l.onAcceptConfirm(s.id, d)
            },
            "Confirmar"
          )
        ) : e(
          a.Fragment,
          null,
          Ye(a, {
            kind: "test",
            "aria-label": ((g = s.testRes) == null ? void 0 : g.status) === "testing" ? "Testando modelo" : "Testar modelo",
            title: ((f = s.testRes) == null ? void 0 : f.status) === "ok" && typeof s.testRes.latency == "number" ? `Testado (${s.testRes.latency} ms)` : ((b = s.testRes) == null ? void 0 : b.status) === "error" ? s.testRes.errorMsg || "Falha no teste" : "Testar modelo",
            active: ((v = s.testRes) == null ? void 0 : v.status) === "ok",
            busy: ((w = s.testRes) == null ? void 0 : w.status) === "testing",
            hostUI: c,
            dataAttrs: { "data-row-action": "test", "data-model-id": s.id },
            onClick: () => l.onTest(s.id)
          }),
          Ye(a, {
            kind: "qualify",
            "aria-label": ((C = s.qualRes) == null ? void 0 : C.status) === "testing" ? "Qualificando modelo" : "Qualificar modelo",
            title: ((h = s.qualRes) == null ? void 0 : h.status) === "approved" ? `Qualificado (${s.qualRes.score ?? 100} pts)` : ((M = s.qualRes) == null ? void 0 : M.status) === "rejected" ? s.qualRes.error || "Não qualificado" : "Qualificar para Tiers",
            active: ((N = s.qualRes) == null ? void 0 : N.status) === "approved",
            busy: ((k = s.qualRes) == null ? void 0 : k.status) === "testing",
            hostUI: c,
            dataAttrs: { "data-row-action": "qualify", "data-model-id": s.id },
            onClick: () => l.onQualify(s.id)
          }),
          Ur(a, `Modo de acesso de ${s.id}`, [
            Ye(a, {
              kind: "auto",
              "aria-label": "Modo Automático",
              title: "Modo Automático",
              active: s.accessMode === "auto",
              hostUI: c,
              dataAttrs: { "data-row-mode": "auto", "data-model-id": s.id },
              onClick: () => l.onSetAccessMode(s.id, "auto")
            }),
            Ye(a, {
              kind: "vip",
              "aria-label": "Modo VIP",
              title: "Modo VIP",
              active: s.accessMode === "vip",
              hostUI: c,
              dataAttrs: { "data-row-mode": "vip", "data-model-id": s.id },
              onClick: () => l.onSetAccessMode(s.id, "vip")
            }),
            Ye(a, {
              kind: "block",
              "aria-label": "Bloquear modelo",
              title: "Bloquear modelo",
              active: s.accessMode === "blocked",
              destructive: !0,
              hostUI: c,
              dataAttrs: { "data-row-mode": "blocked", "data-model-id": s.id },
              onClick: () => {
                s.accessMode !== "blocked" && l.onRequestConfirm(s.id, "block");
              }
            })
          ]),
          Ye(a, {
            kind: "power",
            "aria-label": s.isDisabled ? "Ativar modelo" : "Desativar modelo",
            title: s.isDisabled ? "Ativar modelo" : "Desativar modelo",
            active: !s.isDisabled,
            destructive: !s.isDisabled,
            hostUI: c,
            dataAttrs: { "data-row-action": "toggle", "data-model-id": s.id },
            onClick: () => {
              s.isDisabled ? l.onToggleEnable(s.id) : l.onRequestConfirm(s.id, "toggle");
            }
          })
        )
      ),
      // Resumo compacto para telas <= 760 px
      e(
        "div",
        { className: "nm-models-mobile-meta" },
        e("span", null, s.groupLabel),
        e("span", null, m),
        e("span", null, u),
        e(
          "span",
          { className: "nm-models-status" },
          e("i", { className: "nm-led", "data-tone": p, "aria-hidden": "true" }),
          e("span", null, s.status.label)
        )
      )
    );
  }
  const o = typeof a.memo == "function", r = o ? a.memo(n, hd) : n;
  return function(s) {
    const d = s.storageKey || Vc, i = s.persistFilters !== !1, [c, m] = a.useState(() => {
      const I = {
        ...ao,
        providers: [],
        state: s.initialShowDisabled ? "all" : "active"
      }, X = i ? Zl(d, I, td) : I;
      return typeof s.initialShowDisabled == "boolean" && (X.state = s.initialShowDisabled ? "all" : "active"), X;
    }), [u, p] = a.useState(c.search), [g, f] = a.useState(1), [b, v] = a.useState(
      () => typeof s.initialFiltersOpen == "boolean" ? s.initialFiltersOpen : ur(c) > 0
    ), [w, C] = a.useState(!!s.initialBulkMenuOpen), [h, M] = a.useState(null), [N, k] = a.useState(
      s.initialPendingConfirmAction ?? null
    ), x = a.useMemo(() => co(t), []);
    a.useEffect(() => {
      if (u === c.search) return;
      const I = setTimeout(() => {
        m((X) => X.search === u ? X : { ...X, search: u }), f(1);
      }, Ql);
      return () => clearTimeout(I);
    }, [u, c.search]), a.useEffect(() => {
      i && ec(d, c);
    }, [i, d, c]);
    const y = !s.initialSpendByModel && s.token ? mr(s.token) : null, [A, S] = a.useState(
      () => s.initialSpendByModel || (y == null ? void 0 : y.spendByModel) || {}
    ), [E, L] = a.useState(
      () => s.initialMonitorByModel || (y == null ? void 0 : y.monitorByModel) || {}
    ), [U, R] = a.useState(
      () => (y == null ? void 0 : y.telemetryNote) ?? null
    ), [z, O] = a.useState(
      () => s.initialAgentCountsByModel || qn(t)
    );
    a.useEffect(() => {
      if (s.initialAgentCountsByModel) return;
      O(qn(t));
      const I = t == null ? void 0 : t.agents;
      if (typeof (I == null ? void 0 : I.subscribe) == "function")
        try {
          const X = I.subscribe(() => {
            O(qn(t));
          });
          return () => {
            typeof X == "function" && X();
          };
        } catch {
        }
    }, [s.initialAgentCountsByModel]), a.useEffect(() => {
      if (s.initialSpendByModel && s.initialMonitorByModel) return;
      let I = !1;
      return (async () => {
        var $, Le, $e, Be, T, oe;
        let be = String(s.token || "").trim();
        if (!be && typeof s.loadToken == "function")
          try {
            be = String(await s.loadToken() || "").trim();
          } catch {
          }
        if (!be || I) return;
        const Pe = mr(be);
        if (Pe) {
          S(Pe.spendByModel), L(Pe.monitorByModel), R(Pe.telemetryNote);
          return;
        }
        const { start_date: Ne, end_date: J } = fd();
        let q = {}, ge = {}, Me = null;
        if (Mt(be)) {
          const ue = Xt(t, { getToken: () => be }), [re, he] = await Promise.all([
            ue.fetchPaginatedUsageLogs({ start_date: Ne, end_date: J, pageSize: 100, maxPages: 5 }).catch(() => null),
            La(t).catch(() => null)
          ]);
          if (I) return;
          if (re != null && re.data && Array.isArray(re.data.byModel)) {
            for (const Z of re.data.byModel) {
              if (!(Z != null && Z.model)) continue;
              const Ie = typeof Z.actual_cost == "number" ? Z.actual_cost : Z.cost;
              typeof Ie == "number" && Number.isFinite(Ie) && (q[Z.model] = Ie);
            }
            re.data.notice ? Me = `Gasto de 30 dias (${re.data.notice})` : re.status === "stale" && (Me = "Gasto de 30 dias em cache local");
          }
          const xe = he == null ? void 0 : he.by_model;
          if (xe && typeof xe == "object")
            for (const [Z, Ie] of Object.entries(xe)) {
              const je = typeof (Ie == null ? void 0 : Ie.p50_latency_ms) == "number" ? Ie.p50_latency_ms : null, He = typeof (Ie == null ? void 0 : Ie.total) == "number" ? Ie.total : 0, Re = typeof (Ie == null ? void 0 : Ie.ok) == "number" ? Ie.ok : He, Bt = He > 0 ? Math.max(0, (He - Re) / He) : null;
              ge[Z] = {
                p50Ms: je,
                health: Bt !== null && Bt >= 0.05 ? "degraded" : "healthy",
                errorRate: Bt
              };
            }
        } else {
          const ue = ha(t, { getToken: () => be }), re = gs(t), [he, xe] = await Promise.all([
            ue.getDashboardModels({ start_date: Ne, end_date: J }).catch(() => null),
            is(re, be, { range: "24h" }).catch(() => null)
          ]);
          if (I) return;
          if (he != null && he.data && Array.isArray(he.data.models)) {
            for (const Z of he.data.models) {
              if (!(Z != null && Z.model)) continue;
              const Ie = typeof Z.actual_cost == "number" ? Z.actual_cost : Z.cost;
              typeof Ie == "number" && Number.isFinite(Ie) && (q[Z.model] = Ie);
            }
            he.status === "stale" && (Me = "Gasto de 30 dias em cache (API indisponível no momento)");
          }
          if (xe != null && xe.data && Array.isArray(xe.data.items))
            for (const Z of xe.data.items) {
              const Ie = String((Z == null ? void 0 : Z.model) || "").trim();
              if (!Ie) continue;
              const je = typeof ((Le = ($ = Z == null ? void 0 : Z.metrics) == null ? void 0 : $.ttft) == null ? void 0 : Le.p50_ms) == "number" ? Z.metrics.ttft.p50_ms : typeof ((Be = ($e = Z == null ? void 0 : Z.metrics) == null ? void 0 : $e.duration) == null ? void 0 : Be.p50_ms) == "number" ? Z.metrics.duration.p50_ms : null;
              ge[Ie] = {
                p50Ms: je,
                health: ((T = Z == null ? void 0 : Z.health) == null ? void 0 : T.overall) ?? null,
                errorRate: typeof ((oe = Z == null ? void 0 : Z.metrics) == null ? void 0 : oe.error_rate) == "number" ? Z.metrics.error_rate : null
              };
            }
        }
        nd(be, {
          spendByModel: q,
          monitorByModel: ge,
          telemetryNote: Me
        }), S(q), L(ge), R(Me);
      })(), () => {
        I = !0;
      };
    }, [s.token]);
    const P = a.useMemo(
      () => pd({
        models: s.models,
        disabledModels: s.disabledModels,
        activeGroups: s.activeGroups,
        activeGroupsMap: s.activeGroupsMap,
        getModelGroups: s.getModelGroups,
        selectedGroup: c.group,
        searchQuery: c.search,
        showDisabled: c.state === "all",
        selectedProviders: c.providers,
        stateFilter: c.state,
        designationFilter: c.designation,
        qualityFilter: c.quality,
        costFilter: c.cost,
        sortBy: c.sort,
        spendByModel: A,
        monitorByModel: E,
        agentCountsByModel: z,
        usageByModelCache: s.usageByModelCache,
        modelTests: s.modelTests,
        modelQualifications: s.modelQualifications,
        qualityBench: s.qualityBench,
        quarantines: s.quarantines,
        vipPolicy: s.vipPolicy
      }),
      [
        s.models,
        s.disabledModels,
        s.activeGroups,
        s.activeGroupsMap,
        s.getModelGroups,
        c,
        A,
        E,
        z,
        s.usageByModelCache,
        s.modelTests,
        s.modelQualifications,
        s.qualityBench,
        s.quarantines,
        s.vipPolicy
      ]
    ), te = a.useMemo(
      () => Xl(P.visibleRows.length, g, c.pageSize),
      [P.visibleRows.length, g, c.pageSize]
    ), j = a.useMemo(
      () => P.visibleRows.slice(te.startIndex, te.endIndex),
      [P.visibleRows, te.startIndex, te.endIndex]
    ), K = a.useRef(s);
    K.current = s;
    const V = a.useMemo(
      () => ({
        onTest: (I) => void K.current.onTestSingleModel(I),
        onQualify: (I) => void K.current.onQualifySingleModel(I),
        onSetAccessMode: (I, X) => {
          M(null), K.current.onSetModelAccessMode(I, X);
        },
        onRequestConfirm: (I, X) => {
          C(!1), M({ modelId: I, action: X });
        },
        onCancelConfirm: () => M(null),
        onAcceptConfirm: (I, X) => {
          M(null), X === "block" ? K.current.onSetModelAccessMode(I, "blocked") : K.current.onToggleModel(I);
        },
        onToggleEnable: (I) => {
          C(!1), K.current.onToggleModel(I);
        }
      }),
      []
    ), D = (I, X) => {
      m((be) => ({ ...be, [I]: X })), f(1);
    }, Se = (I) => {
      const X = I;
      m((be) => {
        const Ne = be.providers.includes(X) ? be.providers.filter((J) => J !== X) : [...be.providers, X];
        return { ...be, providers: Ne };
      }), f(1);
    }, pe = () => {
      p(""), m((I) => ({
        ...ao,
        providers: [],
        pageSize: I.pageSize
      })), f(1);
    }, ye = (I) => {
      const X = [...P.activeRows, ...P.disabledRows].map((Pe) => Pe.id), be = P.activeRows.map((Pe) => Pe.id);
      switch (C(!1), k(null), I) {
        case "enable_filtered":
          s.onEnableFilteredBulk(X);
          break;
        case "disable_filtered":
          s.onDisableFilteredBulk(be.length > 0 ? be : X);
          break;
        case "disable_free":
          s.onDisableFreeBulk();
          break;
        case "test_visible":
          s.onBatchTestVisible(be);
          break;
        case "qualify_visible":
          s.onBatchQualifyVisible(be);
          break;
        case "protect_vips":
          s.onQuickProtectVips();
          break;
        case "disable_unavailable":
          s.onBatchDisableUnavailable();
          break;
        case "refresh_catalog":
          s.onPullModels && s.onPullModels();
          break;
      }
    }, Te = (I) => {
      if (C(!1), I.destructive) {
        k(I.id);
        return;
      }
      ye(I.id);
    }, se = P.availableProviders.map((I) => ({
      value: I,
      label: Ft[I] || I,
      brand: I,
      count: P.facetCounts.providers[I] ?? 0
    })), F = [
      { value: "all", label: "Todos", count: P.facetCounts.groups.all ?? 0 },
      ...s.activeGroups.map((I) => ({
        value: I.id,
        label: no(I.id, s.activeGroupsMap),
        brand: Fa({
          platform: I.platformKey,
          groupId: I.id,
          groupLabel: I.groupName
        }),
        count: P.facetCounts.groups[I.id] ?? 0,
        disabled: !I.enabled,
        title: !I.enabled && I.disabledReason ? I.disabledReason : no(I.id, s.activeGroupsMap)
      }))
    ], H = [
      {
        id: "state",
        label: "Estado",
        value: c.state,
        defaultValue: "active",
        onChange: (I) => D("state", I),
        options: [
          { value: "active", label: "Ativos", count: P.facetCounts.state.active },
          { value: "disabled", label: "Desativados", count: P.facetCounts.state.disabled },
          { value: "all", label: "Todos", count: P.facetCounts.state.all }
        ]
      },
      {
        id: "designation",
        label: "Designação",
        value: c.designation,
        defaultValue: "all",
        onChange: (I) => D("designation", I),
        options: [
          { value: "all", label: "Todas", count: P.facetCounts.designation.all },
          { value: "auto", label: "Auto", count: P.facetCounts.designation.auto },
          { value: "vip", label: "VIP", count: P.facetCounts.designation.vip },
          { value: "blocked", label: "Bloqueado", count: P.facetCounts.designation.blocked }
        ]
      },
      {
        id: "quality",
        label: "Qualidade",
        value: c.quality,
        defaultValue: "all",
        onChange: (I) => D("quality", I),
        options: [
          { value: "all", label: "Todas", count: P.facetCounts.quality.all },
          { value: "approved", label: "Aprovado tool-calling", count: P.facetCounts.quality.approved },
          { value: "rejected", label: "Reprovado", count: P.facetCounts.quality.rejected },
          { value: "unmeasured", label: "Sem medição", count: P.facetCounts.quality.unmeasured }
        ]
      },
      {
        id: "cost",
        label: "Custo",
        value: c.cost,
        defaultValue: "all",
        onChange: (I) => D("cost", I),
        options: [
          { value: "all", label: "Todos", count: P.facetCounts.cost.all },
          { value: "free", label: "Grátis", count: P.facetCounts.cost.free },
          { value: "up_to_1", label: "Até US$ 1/M", count: P.facetCounts.cost.up_to_1 },
          { value: "up_to_5", label: "Até US$ 5/M", count: P.facetCounts.cost.up_to_5 },
          { value: "above_5", label: "Acima de US$ 5/M", count: P.facetCounts.cost.above_5 }
        ]
      }
    ], Y = u.trim() !== "" || ad(c), G = e(
      a.Fragment,
      null,
      s.isOfflineGroups && e(
        "span",
        {
          className: "nm-pill",
          "data-tone": "warn",
          title: "Usando lista mínima offline porque a API da conta está indisponível"
        },
        "Sem conexão"
      ),
      e(
        "div",
        { className: "nm-models-actions-anchor" },
        e(
          "button",
          {
            type: "button",
            className: "nm-models-menu-trigger",
            "aria-haspopup": "menu",
            "aria-expanded": w ? "true" : "false",
            "data-models-bulk-trigger": "true",
            onClick: () => {
              M(null), C((I) => !I);
            }
          },
          "Ações ▾"
        ),
        w && e(
          "div",
          {
            className: "nm-models-popover",
            role: "menu",
            "aria-label": "Ações em massa",
            "data-models-bulk-menu": "true"
          },
          pr.map(
            (I, X) => e(
              a.Fragment,
              { key: I.id },
              X === 3 || X === 6 ? e("div", { className: "nm-models-menu-sep" }) : null,
              e(
                "button",
                {
                  type: "button",
                  role: "menuitem",
                  className: "nm-models-menu-item",
                  "data-action-id": I.id,
                  "data-destructive": I.destructive ? "true" : void 0,
                  onClick: () => Te(I)
                },
                I.label
              )
            )
          )
        )
      )
    ), ce = N && pr.find((I) => I.id === N) || null, Q = P.disabledCount > 0 && c.state !== "disabled", de = ld(
      P.disabledCount,
      c.state === "all"
    );
    return e(
      "div",
      { className: "nm-models-wrap", "data-models-tab-v3": "true" },
      e("style", { "data-models-tab-css": "true" }, gd),
      // 1. Barra de filtros compacta e reutilizável (FilterBar)
      ac(a, {
        dataFilterBarId: "models",
        searchValue: u,
        onSearchChange: (I) => p(I),
        searchPlaceholder: "Buscar modelo ou ID",
        searchAriaLabel: "Buscar modelo",
        providerChips: se,
        selectedProviders: c.providers,
        onToggleProvider: Se,
        groupTabs: F,
        selectedGroup: c.group,
        onSelectGroup: (I) => D("group", I),
        facets: H,
        filtersOpen: b,
        onToggleFiltersOpen: () => v((I) => !I),
        activeFacetCount: ur(c),
        sortValue: c.sort,
        sortOptions: od,
        onSortChange: (I) => D("sort", I),
        matchedCount: P.visibleRows.length,
        totalCount: P.totalCatalogCount,
        itemNoun: "modelos",
        hasActiveFilters: Y,
        onClearFilters: pe,
        trailingActions: G,
        hostIcons: x
      }),
      // 2. Confirmação explícita para ações destrutivas em massa
      ce && e(
        "div",
        {
          className: "nm-models-confirm",
          role: "alertdialog",
          "aria-label": ce.confirmTitle || ce.label,
          "data-models-confirm-dialog": ce.id
        },
        e(
          "div",
          { className: "nm-models-confirm-text" },
          e("span", { className: "nm-models-confirm-title" }, ce.confirmTitle || ce.label),
          e(
            "span",
            { className: "nm-models-confirm-desc" },
            ce.confirmDescription || "Confirme para aplicar esta ação em massa."
          )
        ),
        e(
          "div",
          { className: "nm-models-confirm-btns" },
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-confirm-cancel": "true",
              onClick: () => k(null)
            },
            "Cancelar"
          ),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "danger",
              "data-confirm-accept": ce.id,
              onClick: () => ye(ce.id)
            },
            "Confirmar"
          )
        )
      ),
      // 3. Painel da lista paginada de modelos (linhas memoizadas por id)
      e(
        "section",
        { className: "nm-models-panel", "aria-label": "Lista de modelos" },
        e(
          "div",
          { className: "nm-models-row is-head", role: "row", "data-models-table-head": "true" },
          e("span", null, "Modelo"),
          e("span", null, "Grupo"),
          e("span", null, "Gasto 30 d"),
          e("span", null, "Latência"),
          e("span", null, "Estado"),
          e("span", { className: "nm-models-head-actions" }, "Ações")
        ),
        s.loadingCatalog && s.models.length === 0 ? [0, 1, 2, 3, 4].map(
          (I) => e(
            "div",
            { key: `skel-${I}`, className: "nm-models-skel-row" },
            e("span", { className: "nm-skeleton", style: { height: "16px", width: "70%" } }),
            e("span", { className: "nm-skeleton", style: { height: "14px", width: "80%" } }),
            e("span", { className: "nm-skeleton", style: { height: "14px", width: "75%" } }),
            e("span", { className: "nm-skeleton", style: { height: "14px", width: "65%" } }),
            e("span", { className: "nm-skeleton", style: { height: "14px", width: "70%" } }),
            e("span", { className: "nm-skeleton", style: { height: "20px", width: "20px" } })
          )
        ) : j.length === 0 ? e(
          "div",
          { className: "nm-models-empty", "data-models-empty": "true" },
          e(
            "span",
            { className: "nm-models-empty-title" },
            s.models.length === 0 ? "Nenhum modelo carregado ainda." : "Nenhum modelo com esses filtros"
          ),
          e(
            "div",
            { style: { display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "center" } },
            Y && e(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-empty-clear-filters": "true",
                onClick: pe
              },
              "Limpar filtros"
            ),
            P.disabledCount > 0 && c.state === "active" && e(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-empty-show-disabled": "true",
                onClick: () => D("state", "all")
              },
              "Mostrar desativados"
            ),
            s.models.length === 0 && s.onPullModels && e(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                onClick: () => {
                  var I;
                  return void ((I = s.onPullModels) == null ? void 0 : I.call(s));
                }
              },
              "Atualizar catálogo"
            )
          )
        ) : j.map((I) => {
          const X = {
            row: I,
            confirmAction: h && h.modelId === I.id ? h.action : null,
            hostIcons: x,
            hostUI: s.hostUI,
            onTest: V.onTest,
            onQualify: V.onQualify,
            onSetAccessMode: V.onSetAccessMode,
            onRequestConfirm: V.onRequestConfirm,
            onCancelConfirm: V.onCancelConfirm,
            onAcceptConfirm: V.onAcceptConfirm,
            onToggleEnable: V.onToggleEnable
          };
          return o ? e(r, { key: I.id, ...X }) : n(X);
        }),
        // Barra de paginação client-side ("Mostrando 1–25 de 32" + 25/50/100 + páginas)
        nc(a, {
          pagination: te,
          onPageChange: (I) => f(I),
          onPageSizeChange: (I) => D("pageSize", I)
        }),
        // Rodapé de desativados ocultos / exibidos ao final
        Q && e(
          "div",
          { className: "nm-models-footer", "data-models-disabled-footer": "true" },
          e("span", { className: "nm-num" }, de.text),
          e(
            "button",
            {
              type: "button",
              className: "nm-models-linkbtn",
              "data-models-toggle-disabled": "true",
              onClick: () => D("state", c.state === "all" ? "active" : "all")
            },
            de.actionLabel
          )
        )
      ),
      U && e("div", { className: "nm-models-source-note" }, U)
    );
  };
}
const vd = `
[data-usage-tab="true"] {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-bottom: 36px;
  font-family: inherit;
  min-width: 0;
}

.ut-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

.ut-meta-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.ut-dot {
  width: 7px;
  height: 7px;
  border-radius: 9999px;
  flex-shrink: 0;
  display: inline-block;
  background: var(--nm-muted);
}

.ut-dot[data-tone="ok"] { background: var(--nm-ok); }
.ut-dot[data-tone="warn"] { background: var(--nm-warn); }
.ut-dot[data-tone="danger"] { background: var(--nm-danger); }

.ut-summary {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  overflow: hidden;
  min-width: 0;
}

.ut-summary-hero {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 18px 20px 14px;
  border-bottom: 1px solid var(--nm-border);
}

.ut-summary-kicker {
  font-size: 12.5px;
  color: var(--nm-fg-secondary);
  font-weight: 500;
}

.ut-summary-cost {
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.1;
  color: var(--nm-fg);
  font-variant-numeric: tabular-nums;
  margin-top: 4px;
}

.ut-summary-sub {
  font-size: 12.5px;
  color: var(--nm-muted);
  margin-top: 4px;
  font-variant-numeric: tabular-nums;
}

.ut-summary-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.ut-strip-cell {
  padding: 14px 20px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  border-right: 1px solid var(--nm-border);
}

.ut-strip-cell:last-child {
  border-right: none;
}

.ut-strip-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--nm-muted);
}

.ut-strip-val {
  font-size: 19px;
  font-weight: 650;
  letter-spacing: -0.02em;
  color: var(--nm-fg);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.ut-strip-sub {
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

.ut-grid2 {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 14px;
  min-width: 0;
}

.ut-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.ut-section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--nm-fg);
}

@media (max-width: 760px) {
  .ut-grid2 {
    grid-template-columns: 1fr;
  }
  .ut-summary-strip {
    grid-template-columns: 1fr;
  }
  .ut-strip-cell {
    border-right: none;
    border-bottom: 1px solid var(--nm-border);
    padding: 12px 16px;
  }
  .ut-strip-cell:last-child {
    border-bottom: none;
  }
}
`, gr = [
  { id: "today", label: "Hoje" },
  { id: "7d", label: "7 d" },
  { id: "30d", label: "30 d" }
];
function hr(t) {
  return t < 10 ? `0${t}` : String(t);
}
function yr(t) {
  return `${t.getFullYear()}-${hr(t.getMonth() + 1)}-${hr(t.getDate())}`;
}
function bd() {
  try {
    const t = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (t && typeof t == "string") return t;
  } catch {
  }
  return "UTC";
}
function ys(t, a = /* @__PURE__ */ new Date(), e = bd()) {
  const n = new Date(a.getTime()), o = new Date(a.getTime());
  let r = "day";
  return t === "today" ? r = "hour" : t === "7d" ? (o.setDate(o.getDate() - 6), r = "day") : (o.setDate(o.getDate() - 29), r = "day"), {
    period: t,
    start_date: yr(o),
    end_date: yr(n),
    granularity: r,
    timezone: e
  };
}
function It(t) {
  return typeof t != "number" || !Number.isFinite(t) ? "—" : Math.round(t).toLocaleString("pt-BR");
}
function Pt(t) {
  if (typeof t != "number" || !Number.isFinite(t)) return "—";
  const a = Math.abs(t), e = t < 0 ? "-" : "";
  return a >= 1e9 ? `${e}${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(a / 1e9)}B` : a >= 1e6 ? `${e}${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(a / 1e6)}M` : a >= 1e3 ? `${e}${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(a / 1e3)}k` : It(t);
}
function _t(t) {
  if (typeof t != "number" || !Number.isFinite(t)) return "—";
  const a = Math.abs(t), e = a > 0 && a < 0.01 ? 4 : 2, n = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: e,
    maximumFractionDigits: e
  }).format(a);
  return t < 0 ? `-US$ ${n}` : `US$ ${n}`;
}
function vr(t) {
  return typeof t != "number" || !Number.isFinite(t) || t < 0 ? "—" : t >= 1e3 ? `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(t / 1e3)} s` : `${Math.round(t)} ms`;
}
function xd(t) {
  if (!t) return "—";
  const a = Date.parse(t);
  if (!Number.isFinite(a)) return "—";
  try {
    return new Date(a).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return t.slice(0, 16).replace("T", " ");
  }
}
const br = [
  "jan.",
  "fev.",
  "mar.",
  "abr.",
  "mai.",
  "jun.",
  "jul.",
  "ago.",
  "set.",
  "out.",
  "nov.",
  "dez."
];
function xr(t) {
  const a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || "").trim());
  return a ? { year: Number(a[1]), month: Number(a[2]), day: Number(a[3]) } : null;
}
function kr(t, a) {
  const e = xr(t), n = xr(a);
  if (!e || !n)
    return t && a && t === a ? t : `${t} a ${a}`;
  const o = br[e.month - 1] || String(e.month), r = br[n.month - 1] || String(n.month);
  return e.year === n.year && e.month === n.month && e.day === n.day ? `${e.day} de ${o}` : e.year === n.year && e.month === n.month ? `${e.day} a ${n.day} de ${r}` : e.year === n.year ? `${e.day} de ${o} a ${n.day} de ${r}` : `${e.day} de ${o} de ${e.year} a ${n.day} de ${r} de ${n.year}`;
}
function it(t) {
  var a, e, n, o;
  return !t || t.status !== "error" ? null : fa((a = t.error) == null ? void 0 : a.http_status, (e = t.error) == null ? void 0 : e.message) ? ut : (n = t.error) != null && n.http_status ? `erro: ${t.error.http_status}` : `erro: ${((o = t.error) == null ? void 0 : o.message) || "indisponível"}`;
}
function Aa(t) {
  return t ? t.status === "live" || t.status === "empty" ? "live" : t.status === "stale" ? "stale" : "error" : "stale";
}
function kd(t) {
  if (!Array.isArray(t) || t.length === 0) return [];
  const a = /* @__PURE__ */ new Map();
  for (const e of t) {
    const n = typeof (e == null ? void 0 : e.status_code) == "number" && Number.isFinite(e.status_code) ? e.status_code : 0;
    let o = a.get(n);
    o || (o = {
      status_code: n,
      count: 0,
      categories: {},
      latest_at: null,
      sample_message: null
    }, a.set(n, o)), o.count += 1;
    const r = ((e == null ? void 0 : e.category) || (e == null ? void 0 : e.error_type) || (e == null ? void 0 : e.error_phase) || "outro").trim() || "outro";
    o.categories[r] = (o.categories[r] || 0) + 1, e != null && e.created_at && (!o.latest_at || e.created_at > o.latest_at) && (o.latest_at = e.created_at), !o.sample_message && (e != null && e.message) && e.message.trim() && (o.sample_message = e.message.trim());
  }
  return Array.from(a.values()).sort((e, n) => n.count - e.count || n.status_code - e.status_code);
}
function wd(t, a) {
  if (!Array.isArray(t) || t.length === 0) return [];
  const e = a && typeof a == "object" ? a : null;
  return t.map((n) => {
    var i;
    const o = e ? e[String(n.id)] : void 0, r = o && typeof o.today_actual_cost == "number" && Number.isFinite(o.today_actual_cost) ? o.today_actual_cost : null, l = o && typeof o.total_actual_cost == "number" && Number.isFinite(o.total_actual_cost) ? o.total_actual_cost : null, s = typeof n.quota == "number" && Number.isFinite(n.quota) ? n.quota : null, d = typeof n.quota_used == "number" && Number.isFinite(n.quota_used) ? n.quota_used : null;
    return {
      id: n.id,
      name: n.name || `Chave #${n.id}`,
      status: n.status || "unknown",
      group_name: ((i = n.group) == null ? void 0 : i.name) || null,
      today_cost: r,
      total_cost: l,
      quota: s,
      quota_used: d,
      last_used_at: n.last_used_at || null
    };
  }).sort((n, o) => {
    const r = n.total_cost ?? -1, l = o.total_cost ?? -1;
    if (l !== r) return l - r;
    const s = n.today_cost ?? -1, d = o.today_cost ?? -1;
    return d !== s ? d - s : n.name.localeCompare(o.name);
  });
}
function Sd(t) {
  var n, o, r;
  if (!t) return [];
  const a = (n = t.snapshot.data) == null ? void 0 : n.trend;
  if (Array.isArray(a) && a.length > 0) return a;
  const e = (r = (o = t.trendFallback) == null ? void 0 : o.data) == null ? void 0 : r.trend;
  return Array.isArray(e) && e.length > 0 ? e : [];
}
function _d(t) {
  var e;
  const a = (e = t == null ? void 0 : t.snapshot.data) == null ? void 0 : e.models;
  return !Array.isArray(a) || a.length === 0 ? [] : [...a].sort((n, o) => (o.actual_cost || 0) - (n.actual_cost || 0) || (o.requests || 0) - (n.requests || 0));
}
function Cd(t, a) {
  if (!t) return "";
  if (a === "hour") {
    const n = t.match(/(\d{2}:\d{2})/);
    return n ? n[1] : t.slice(-5);
  }
  const e = t.match(/(\d{4})-(\d{2})-(\d{2})/);
  return e ? `${e[3]}/${e[2]}` : t;
}
function wr(t) {
  return t >= 500 ? "danger" : t === 429 || t >= 400 ? "warn" : "info";
}
function Nd(t) {
  const a = t.toLowerCase();
  return a === "active" ? "ok" : a === "inactive" || a === "disabled" ? "warn" : a === "revoked" || a === "expired" ? "danger" : "neutral";
}
function Ta(t, a) {
  var s;
  const e = a.state === "live" ? "ok" : a.state === "stale" ? "warn" : "danger", n = a.label || (a.state === "live" ? "Ao vivo" : a.state === "stale" ? "Em cache" : "Erro"), o = Oa(a.updatedAt), r = (s = a.hostUI) == null ? void 0 : s.RelativeTime, l = a.updatedAt && typeof r == "function" && o !== null ? t.createElement(r, { timestamp: o }) : a.updatedAt ? gn(a.updatedAt) : null;
  return t.createElement(
    "span",
    { className: "ut-meta", "data-state": a.state, title: a.source },
    t.createElement(
      "span",
      { className: "ut-meta-status" },
      t.createElement("span", { className: "ut-dot", "data-tone": e, "aria-hidden": "true" }),
      t.createElement("span", null, n)
    ),
    l ? t.createElement("span", { className: "nm-num" }, l) : null
  );
}
async function Md(t, a, e) {
  var g, f;
  const n = ys(a, e == null ? void 0 : e.now, e == null ? void 0 : e.timezone), o = (e == null ? void 0 : e.granularity) || n.granularity, r = {
    start_date: n.start_date,
    end_date: n.end_date,
    timezone: n.timezone
  }, [l, s, d, i, c] = await Promise.all([
    t.getUsageStats(r),
    t.getDashboardSnapshotV2({
      ...r,
      granularity: o,
      include_trend: !0,
      include_model_stats: !0,
      include_group_stats: !1
    }),
    t.listApiKeys({ page: 1, page_size: 100 }),
    t.listUsageErrors({ ...r, page: 1, page_size: 100 }),
    t.listUsage({ ...r, page: 1, page_size: 100 })
  ]);
  let m = null;
  s.status !== "error" && (!Array.isArray((g = s.data) == null ? void 0 : g.trend) || s.data.trend.length === 0) && (m = await t.getDashboardTrend({
    ...r,
    granularity: o
  }));
  let u;
  const p = Array.isArray((f = d.data) == null ? void 0 : f.items) ? d.data.items.map((b) => b.id).filter((b) => typeof b == "number" && Number.isFinite(b)) : [];
  return p.length > 0 ? u = await t.getApiKeysUsage(p) : u = {
    status: d.status === "error" ? "error" : "empty",
    data: d.status === "error" ? null : { stats: {} },
    fetched_at: d.fetched_at,
    source: d.source,
    route: "/usage/dashboard/api-keys-usage",
    error: d.error
  }, {
    period: a,
    granularity: o,
    range: n,
    stats: l,
    snapshot: s,
    trendFallback: m,
    apiKeys: d,
    apiKeysUsage: u,
    errors: i,
    logs: c,
    logsNotice: null
  };
}
async function Ad(t, a, e) {
  var N, k, x, y, A, S, E, L;
  const n = (e == null ? void 0 : e.now) || /* @__PURE__ */ new Date(), o = ys(a, n, e == null ? void 0 : e.timezone), r = (e == null ? void 0 : e.granularity) || o.granularity, l = (e == null ? void 0 : e.mcpClient) || Xt(t, {
    getToken: (e == null ? void 0 : e.getToken) || (() => null),
    now: () => n.getTime()
  }), s = {
    start_date: o.start_date,
    end_date: o.end_date,
    timezone: o.timezone
  }, d = Yr(n.getTime()), [i, c, m, u] = await Promise.all([
    l.getUsageStats(s),
    l.fetchDailyUsageCurve({
      start_date: o.start_date,
      end_date: o.end_date,
      timezone: o.timezone,
      concurrency: (e == null ? void 0 : e.maxConcurrency) ?? 6,
      todayDateKey: d
    }),
    l.fetchPaginatedUsageLogs({
      ...s,
      pageSize: 100,
      maxPages: (e == null ? void 0 : e.maxLogPages) ?? 5
    }),
    l.listApiKeys({ page: 1, page_size: 100 })
  ]), p = ((N = c.data) == null ? void 0 : N.trend) || [], g = ((k = m.data) == null ? void 0 : k.byModel) || [], f = c.status === "error" && m.status === "error" ? "error" : c.status === "stale" || m.status === "stale" ? "stale" : p.length > 0 || g.length > 0 ? "live" : "empty", b = {
    status: f,
    data: f === "error" ? null : {
      generated_at: c.fetched_at || m.fetched_at || n.toISOString(),
      start_date: o.start_date,
      end_date: o.end_date,
      granularity: r,
      trend: p,
      models: g
    },
    fetched_at: c.fetched_at || m.fetched_at || i.fetched_at,
    source: c.source !== "none" ? c.source : m.source,
    route: "mcp:user_get_usage_stats+user_list_usage",
    error: f === "error" ? c.error || m.error : void 0
  }, v = {}, w = ((x = m.data) == null ? void 0 : x.byApiKey) || {};
  for (const [U, R] of Object.entries(w))
    v[U] = {
      api_key_id: Number(U),
      today_actual_cost: R.actual_cost,
      total_actual_cost: R.actual_cost
    };
  const C = {
    status: u.status === "error" ? "error" : Object.keys(v).length > 0 ? m.status === "stale" ? "stale" : "live" : "empty",
    data: u.status === "error" ? null : { stats: v },
    fetched_at: m.fetched_at || u.fetched_at,
    source: m.source,
    route: "mcp:user_list_usage",
    error: u.status === "error" ? u.error : void 0
  }, h = {
    status: "empty",
    data: { items: [], total: 0, page: 1, page_size: 100, pages: 0 },
    fetched_at: i.fetched_at,
    source: i.source,
    route: "mcp:unavailable"
  }, M = m.status === "error" ? {
    status: "error",
    data: null,
    fetched_at: m.fetched_at,
    source: m.source,
    route: m.route,
    error: m.error
  } : {
    status: m.status,
    data: {
      items: ((y = m.data) == null ? void 0 : y.items) || [],
      total: ((A = m.data) == null ? void 0 : A.total) || 0,
      page: 1,
      page_size: ((S = m.data) == null ? void 0 : S.pageSize) || 100,
      pages: ((E = m.data) == null ? void 0 : E.pagesFetched) || 1
    },
    fetched_at: m.fetched_at,
    source: m.source,
    route: m.route,
    error: m.error
  };
  return {
    period: a,
    granularity: r,
    range: o,
    stats: i,
    snapshot: b,
    trendFallback: null,
    apiKeys: u,
    apiKeysUsage: C,
    errors: h,
    logs: M,
    logsNotice: ((L = m.data) == null ? void 0 : L.notice) ?? null
  };
}
function Td(t) {
  const a = t == null ? void 0 : t.react, e = ns(a);
  return function(o) {
    var de, I, X, be, Pe, Ne, J, q, ge, Me;
    const { token: r, loadToken: l, hostUI: s = null, apiClient: d } = o, [i, c] = a.useState("7d"), [m, u] = a.useState(null), [p, g] = a.useState("actual_cost"), [f, b] = a.useState(null), [v, w] = a.useState(!1), C = m || (i === "today" ? "hour" : "day"), h = a.useCallback(async () => r && r.trim() ? r.trim() : l ? l() : null, [r, l]), M = a.useRef(null);
    M.current ? d && M.current !== d && (M.current = d) : M.current = d || ha(t, {
      getToken: h
    });
    const N = a.useCallback(
      async ($, Le) => {
        w(!0);
        try {
          if (!d) {
            const Be = await h();
            if (Mt(Be)) {
              const T = await Ad(t, $, {
                granularity: Le,
                getToken: () => Be
              });
              b(T);
              return;
            }
          }
          if (!M.current) return;
          const $e = await Md(M.current, $, {
            granularity: Le
          });
          b($e);
        } finally {
          w(!1);
        }
      },
      [d, h]
    );
    a.useEffect(() => {
      N(i, C);
    }, [i, C, N]);
    const k = ($) => {
      c($ === "today" || $ === "30d" ? $ : "7d"), u(null);
    }, x = (f == null ? void 0 : f.stats) || null, y = (f == null ? void 0 : f.snapshot) || null, A = (x == null ? void 0 : x.data) || null, S = Sd(f), E = _d(f), L = wd((de = f == null ? void 0 : f.apiKeys.data) == null ? void 0 : de.items, (I = f == null ? void 0 : f.apiKeysUsage.data) == null ? void 0 : I.stats), U = kd((X = f == null ? void 0 : f.errors.data) == null ? void 0 : X.items), R = a.useMemo(
      () => {
        var $;
        return hn((($ = f == null ? void 0 : f.logs.data) == null ? void 0 : $.items) || []);
      },
      [(be = f == null ? void 0 : f.logs.data) == null ? void 0 : be.items]
    ), z = it(x) || it(y), O = z ? "error" : Aa(x || y), P = (x == null ? void 0 : x.fetched_at) || (y == null ? void 0 : y.fetched_at) || null, te = s != null && s.Tabs ? a.createElement(s.Tabs, {
      items: gr.map(($) => ({ id: $.id, label: $.label })),
      value: i,
      onChange: k,
      variant: "segmented"
    }) : a.createElement(
      "div",
      { className: "nm-segmented", role: "tablist", "aria-label": "Período de uso" },
      ...gr.map(
        ($) => a.createElement(
          "button",
          {
            key: $.id,
            type: "button",
            role: "tab",
            "aria-selected": i === $.id,
            className: "nm-seg-btn",
            "data-active": i === $.id ? "true" : "false",
            onClick: () => k($.id)
          },
          $.label
        )
      )
    ), j = a.createElement(
      "div",
      {
        className: "nm-shell-header-row",
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px"
        }
      },
      a.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        a.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          a.createElement("h3", { className: "nm-shell-title" }, "Uso"),
          z ? a.createElement("span", { className: "nm-pill", "data-tone": "danger" }, z) : null
        ),
        Ta(a, {
          source: "Sub2API",
          updatedAt: P,
          state: O,
          label: z || void 0,
          hostUI: s
        })
      ),
      a.createElement(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
        te,
        a.createElement(
          "button",
          {
            type: "button",
            className: "nm-btn",
            disabled: v,
            onClick: () => N(i, C)
          },
          v ? "Atualizando…" : "Atualizar"
        )
      )
    ), K = A && typeof A.total_cache_tokens == "number" ? A.total_cache_tokens : A && (typeof A.total_cache_creation_tokens == "number" || typeof A.total_cache_read_tokens == "number") ? (A.total_cache_creation_tokens || 0) + (A.total_cache_read_tokens || 0) : null, V = v && !f ? os(a, { count: 4, height: 76 }) : a.createElement(
      "section",
      { className: "ut-summary", "data-section": "usage-kpis" },
      a.createElement(
        "div",
        { className: "ut-summary-hero" },
        a.createElement(
          "div",
          null,
          a.createElement("div", { className: "ut-summary-kicker" }, "Custo cobrado no período"),
          a.createElement("div", { className: "ut-summary-cost" }, _t(A == null ? void 0 : A.total_actual_cost)),
          a.createElement(
            "div",
            { className: "ut-summary-sub" },
            A && typeof A.total_cost == "number" ? `Preço de tabela: ${_t(A.total_cost)}` : f ? `Janela ${kr(f.range.start_date, f.range.end_date)}` : "Sem leitura no período"
          )
        ),
        f ? a.createElement(
          "span",
          { className: "ut-strip-sub" },
          kr(f.range.start_date, f.range.end_date)
        ) : null
      ),
      a.createElement(
        "div",
        { className: "ut-summary-strip" },
        a.createElement(
          "div",
          { className: "ut-strip-cell" },
          a.createElement("span", { className: "ut-strip-label" }, "Requisições"),
          a.createElement("span", { className: "ut-strip-val" }, It(A == null ? void 0 : A.total_requests)),
          a.createElement(
            "span",
            { className: "ut-strip-sub" },
            (x == null ? void 0 : x.status) === "stale" ? "Cache local" : "Chamadas contabilizadas"
          )
        ),
        a.createElement(
          "div",
          { className: "ut-strip-cell" },
          a.createElement("span", { className: "ut-strip-label" }, "Tokens"),
          a.createElement("span", { className: "ut-strip-val" }, Pt(A == null ? void 0 : A.total_tokens)),
          a.createElement(
            "span",
            { className: "ut-strip-sub" },
            A ? `Entrada ${Pt(A.total_input_tokens)}, saída ${Pt(A.total_output_tokens)}, cache ${Pt(K)}` : "Entrada, saída e cache"
          )
        ),
        a.createElement(
          "div",
          { className: "ut-strip-cell" },
          a.createElement("span", { className: "ut-strip-label" }, "Duração média"),
          a.createElement("span", { className: "ut-strip-val" }, vr(A == null ? void 0 : A.average_duration_ms)),
          a.createElement(
            "span",
            { className: "ut-strip-sub" },
            (x == null ? void 0 : x.status) === "stale" ? "Cache local" : "Tempo médio por resposta"
          )
        )
      )
    ), D = it(y) || it(f == null ? void 0 : f.trendFallback), Se = ($) => p === "requests" ? It($) : p === "total_tokens" ? Pt($) : _t($), pe = S.map(($) => {
      const Le = Cd($.date, C), $e = p === "requests" ? $.requests : p === "total_tokens" ? $.total_tokens : $.actual_cost;
      return {
        id: $.date,
        label: Le,
        value: $e,
        tooltipTitle: Le,
        tooltipValue: Se($e),
        tooltipSub: `${Pt($.total_tokens)} tokens, ${It($.requests)} requisições`
      };
    }), ye = a.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-trend" },
      a.createElement(
        "div",
        { className: "ut-section-head" },
        a.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          a.createElement("h4", { className: "ut-section-title" }, "Tendência"),
          a.createElement(
            "span",
            { className: "nm-pill" },
            C === "hour" ? "por hora" : "por dia"
          ),
          D ? a.createElement("span", { className: "nm-pill", "data-tone": "danger" }, D) : null
        ),
        a.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
          a.createElement(
            "div",
            { className: "nm-segmented" },
            ...[
              { id: "actual_cost", label: "Custo" },
              { id: "requests", label: "Requisições" },
              { id: "total_tokens", label: "Tokens" }
            ].map(
              ($) => a.createElement(
                "button",
                {
                  key: $.id,
                  type: "button",
                  className: "nm-seg-btn",
                  "data-active": p === $.id ? "true" : "false",
                  onClick: () => g($.id)
                },
                $.label
              )
            )
          ),
          a.createElement(
            "div",
            { className: "nm-segmented" },
            ...[
              { id: "hour", label: "Hora" },
              { id: "day", label: "Dia" }
            ].map(
              ($) => a.createElement(
                "button",
                {
                  key: $.id,
                  type: "button",
                  className: "nm-seg-btn",
                  "data-active": C === $.id ? "true" : "false",
                  onClick: () => u($.id)
                },
                $.label
              )
            )
          )
        )
      ),
      D ? pt(a, {
        title: `Falha ao carregar tendência (${D})`,
        description: ((Pe = y == null ? void 0 : y.error) == null ? void 0 : Pe.message) || "A API não respondeu para o período selecionado.",
        hostUI: s
      }) : pe.length > 0 ? a.createElement(e, {
        points: pe,
        width: 680,
        height: 160,
        tone: p === "actual_cost" ? "accent" : p === "requests" ? "info" : "ok",
        accentColor: p === "actual_cost" ? "var(--affordance-accent-prominent, var(--nm-primary, AccentColor))" : void 0,
        panelBgColor: "var(--nm-card-bg, var(--bg-panel, Canvas))",
        gridColor: "var(--nm-border, var(--border-primary))",
        mutedColor: "var(--nm-muted, var(--text-tertiary))",
        borderStrongColor: "var(--nm-border-strong, var(--border-prominent))",
        surfaceInsetColor: "var(--nm-surface-inset, var(--surface-inset, Canvas))",
        ariaLabel: "Gráfico de tendência de uso"
      }) : pt(a, {
        title: "Sem série temporal no período",
        description: "Nenhum ponto de consumo retornado pelo gateway para esta janela.",
        hostUI: s
      })
    ), Te = a.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-models" },
      a.createElement(
        "div",
        { className: "ut-section-head" },
        a.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          a.createElement("h4", { className: "ut-section-title" }, "Ranking de modelos"),
          f != null && f.logsNotice ? a.createElement("span", { className: "nm-pill" }, f.logsNotice) : null
        ),
        Ta(a, {
          source: "snapshot-v2",
          updatedAt: (y == null ? void 0 : y.fetched_at) || null,
          state: Aa(y),
          label: it(y) || void 0,
          hostUI: s
        })
      ),
      it(y) ? pt(a, {
        title: `Ranking indisponível (${it(y)})`,
        description: (Ne = y == null ? void 0 : y.error) == null ? void 0 : Ne.message,
        hostUI: s
      }) : E.length === 0 ? pt(a, {
        title: "Sem consumo por modelo",
        description: "Nenhuma requisição registrada no período selecionado.",
        hostUI: s
      }) : a.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "12px" } },
        Jn(a, {
          items: E.slice(0, 12).map(($) => ({
            id: $.model,
            label: $.model,
            value: $.actual_cost > 0 ? $.actual_cost : $.requests,
            valueLabel: `${_t($.actual_cost)} (${It($.requests)} requisições)`,
            tone: "accent"
          })),
          ariaLabel: "Ranking de modelos por custo cobrado"
        }),
        a.createElement(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "6px" } },
          ...E.slice(0, 6).map(
            ($) => Ht(a, {
              kind: "cost",
              label: $.model,
              value: `${Pt($.total_tokens)} tokens`,
              tone: "info"
            })
          )
        )
      )
    ), se = it(f == null ? void 0 : f.apiKeys) || it(f == null ? void 0 : f.apiKeysUsage), F = a.createElement(
      "section",
      { className: "ui-card", "data-section": "usage-api-keys" },
      a.createElement(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px",
            padding: "14px 16px 10px"
          }
        },
        a.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          a.createElement("h4", { className: "ut-section-title" }, "Chaves de API"),
          se ? a.createElement("span", { className: "nm-pill", "data-tone": "danger" }, se) : null
        ),
        Ta(a, {
          source: "api-keys-usage",
          updatedAt: (f == null ? void 0 : f.apiKeysUsage.fetched_at) || (f == null ? void 0 : f.apiKeys.fetched_at) || null,
          state: se ? "error" : Aa(f == null ? void 0 : f.apiKeys),
          label: se || void 0,
          hostUI: s
        })
      ),
      it(f == null ? void 0 : f.apiKeys) ? a.createElement(
        "div",
        { style: { padding: "0 16px 16px" } },
        pt(a, {
          title: `Chaves indisponíveis (${it(f == null ? void 0 : f.apiKeys)})`,
          description: (J = f == null ? void 0 : f.apiKeys.error) == null ? void 0 : J.message,
          hostUI: s
        })
      ) : L.length === 0 ? a.createElement(
        "div",
        { style: { padding: "0 16px 16px" } },
        pt(a, {
          title: "Nenhuma chave de API encontrada",
          description: "Crie ou vincule uma chave na conta NexusMind para acompanhar o consumo por chave.",
          hostUI: s
        })
      ) : a.createElement(
        "div",
        { style: { width: "100%", overflowX: "auto" } },
        a.createElement(
          "table",
          { className: "nm-table" },
          a.createElement(
            "thead",
            null,
            a.createElement(
              "tr",
              null,
              a.createElement("th", null, "Chave"),
              a.createElement("th", null, "Status"),
              a.createElement("th", null, "Hoje"),
              a.createElement("th", null, "Acumulado"),
              a.createElement("th", null, "Cota"),
              a.createElement("th", null, "Último uso")
            )
          ),
          a.createElement(
            "tbody",
            null,
            ...L.map(($) => {
              const Le = $.quota !== null && $.quota > 0 ? `${_t($.quota_used)} / ${_t($.quota)}` : $.quota === 0 ? "ilimitada" : "—";
              return a.createElement(
                "tr",
                { key: $.id },
                a.createElement(
                  "td",
                  null,
                  a.createElement("div", { style: { fontWeight: 600 } }, $.name),
                  $.group_name ? a.createElement(
                    "div",
                    { style: { fontSize: "11.5px", color: "var(--nm-muted)" } },
                    $.group_name
                  ) : null
                ),
                a.createElement(
                  "td",
                  null,
                  a.createElement(
                    "span",
                    { className: "nm-pill", "data-tone": Nd($.status) },
                    $.status
                  )
                ),
                a.createElement("td", { className: "nm-num" }, _t($.today_cost)),
                a.createElement("td", { className: "nm-num" }, _t($.total_cost)),
                a.createElement("td", { className: "nm-num" }, Le),
                a.createElement("td", { className: "nm-num" }, xd($.last_used_at))
              );
            })
          )
        )
      )
    ), H = it(f == null ? void 0 : f.errors), Y = a.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-errors" },
      a.createElement(
        "div",
        { className: "ut-section-head" },
        a.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          a.createElement("h4", { className: "ut-section-title" }, "Erros por status HTTP"),
          H ? a.createElement("span", { className: "nm-pill", "data-tone": "danger" }, H) : null
        ),
        Ta(a, {
          source: "/usage/errors",
          updatedAt: (f == null ? void 0 : f.errors.fetched_at) || null,
          state: Aa(f == null ? void 0 : f.errors),
          label: H || void 0,
          hostUI: s
        })
      ),
      H ? pt(a, {
        title: `Falha ao consultar erros (${H})`,
        description: ((q = f == null ? void 0 : f.errors.error) == null ? void 0 : q.http_status) === 403 ? "Visualização de erros por usuário desabilitada no servidor ou sem permissão." : (ge = f == null ? void 0 : f.errors.error) == null ? void 0 : ge.message,
        hostUI: s
      }) : U.length === 0 ? pt(a, {
        title: "Nenhum erro no período",
        description: "Nenhuma requisição com falha retornada por /usage/errors nesta janela.",
        hostUI: s
      }) : a.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "8px" } },
        ...U.map(($) => {
          const Le = Object.entries($.categories).sort(($e, Be) => Be[1] - $e[1]).map(([$e, Be]) => `${$e} (${Be})`).join(", ");
          return a.createElement(
            "div",
            {
              key: $.status_code,
              className: "nm-list-row",
              style: { padding: "8px 0" }
            },
            a.createElement(
              "div",
              { style: { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 } },
              a.createElement(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                a.createElement(
                  "span",
                  { className: "nm-pill", "data-tone": wr($.status_code) },
                  `HTTP ${$.status_code}`
                ),
                a.createElement(
                  "span",
                  { style: { fontSize: "12px", color: "var(--nm-fg-secondary)" } },
                  Le
                )
              ),
              $.sample_message ? a.createElement(
                "span",
                {
                  style: {
                    fontSize: "11.5px",
                    color: "var(--nm-muted)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap"
                  }
                },
                $.sample_message
              ) : null
            ),
            Ht(a, {
              kind: "custom",
              label: "ocorrências",
              value: It($.count),
              tone: wr($.status_code)
            })
          );
        })
      )
    ), G = it(f == null ? void 0 : f.logs), ce = R.totals.attributed_requests > 0, Q = a.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-by-agent" },
      a.createElement(
        "div",
        { className: "ut-section-head" },
        a.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          a.createElement("h4", { className: "ut-section-title" }, "Por agente"),
          a.createElement("span", { className: "nm-pill nm-mono" }, `${Pa}<slug>`),
          f != null && f.logsNotice ? a.createElement("span", { className: "nm-pill" }, f.logsNotice) : null,
          G ? a.createElement("span", { className: "nm-pill", "data-tone": "danger" }, G) : null
        ),
        Ta(a, {
          source: "/usage",
          updatedAt: (f == null ? void 0 : f.logs.fetched_at) || null,
          state: Aa(f == null ? void 0 : f.logs),
          label: G || void 0,
          hostUI: s
        })
      ),
      G ? pt(a, {
        title: `Logs de uso indisponíveis (${G})`,
        description: (Me = f == null ? void 0 : f.logs.error) == null ? void 0 : Me.message,
        hostUI: s
      }) : ce ? a.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "12px" } },
        Jn(a, {
          items: R.agents.map(($) => {
            const Le = $.agent !== Ot;
            return {
              id: $.agent,
              label: $.agent,
              value: $.actual_cost > 0 ? $.actual_cost : $.requests,
              valueLabel: `${_t($.actual_cost)} (${It($.requests)} requisições)`,
              tone: Le ? "accent" : "info"
            };
          }),
          ariaLabel: "Consumo agrupado por agente"
        }),
        a.createElement(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "6px" } },
          ...R.agents.map(($) => {
            const Le = $.agent !== Ot;
            return Ht(a, {
              kind: "cost",
              label: $.agent,
              value: `${Pt($.tokens.total)} tokens, p50 ${vr($.duration_ms.p50)}`,
              tone: Le ? "ok" : "neutral"
            });
          })
        )
      ) : pt(a, {
        title: "Agentes ainda não se identificam nas requisições",
        description: R.totals.unattributed_requests > 0 ? `${It(R.totals.unattributed_requests)} requisições no período chegaram sem session_id "${Pa}<slug>". Assim que os agentes enviarem o cabeçalho de sessão, o custo por agente aparece aqui.` : `Nenhuma requisição identificada com session_id "${Pa}<slug>" neste período.`,
        hostUI: s
      })
    );
    return a.createElement(
      "div",
      {
        className: "nm-shell-body",
        "data-usage-tab": "true",
        "data-usage-period": i
      },
      a.createElement("style", { "data-usage-tab-css": "true" }, vd),
      j,
      V,
      ye,
      a.createElement("div", { className: "ut-grid2" }, Te, Y),
      F,
      Q
    );
  };
}
const en = Object.freeze({
  ok: "#3dd68c",
  warn: "#fbbf24",
  danger: "#f87171",
  info: "#60a5fa"
}), Sr = `
[data-nexusmind-root="true"] {
  /* Superfícies & texto 100% herdados do Buzz Desktop (sem hex fixos) */
  --nm-bg: var(--bg-app, var(--surface-base, Canvas));
  --nm-fg: var(--text-primary, var(--text-standard, CanvasText));
  --nm-fg-secondary: var(--text-secondary, var(--text-subtle, color-mix(in srgb, currentColor 76%, transparent)));
  --nm-muted: var(--text-tertiary, var(--text-metadata, color-mix(in srgb, currentColor 54%, transparent)));
  --nm-card: var(--bg-panel, var(--surface-panel, var(--nm-bg)));
  --nm-surface: var(--affordance-subtle, var(--surface-inset, color-mix(in srgb, currentColor 6%, transparent)));
  --nm-surface-hover: var(--affordance-subtle-hover, color-mix(in srgb, currentColor 10%, transparent));
  --nm-inset: var(--surface-inset, var(--bg-app, color-mix(in srgb, currentColor 4%, transparent)));
  --nm-selected: var(--affordance-selected, color-mix(in srgb, currentColor 12%, transparent));
  --nm-border: var(--border-primary, var(--border-standard, color-mix(in srgb, currentColor 12%, transparent)));
  --nm-border-strong: var(--border-prominent, var(--border-control, color-mix(in srgb, currentColor 22%, transparent)));

  /* Acento 100% herdado do Buzz Desktop (Bee, Citrus, Cobalt, Iris, Magenta, Mono) */
  --nm-primary: var(--affordance-accent-prominent, var(--accent-9, AccentColor));
  --nm-primary-hover: var(--affordance-accent-prominent-hover, var(--accent-10, var(--nm-primary)));
  --nm-primary-pressed: var(--affordance-accent-prominent-pressed, var(--accent-pressed, var(--nm-primary)));
  --nm-primary-fg: var(--text-on-accent, var(--accent-contrast, Canvas));
  --nm-primary-soft: var(--accent-3, color-mix(in srgb, var(--nm-primary) 14%, transparent));
  --nm-primary-border: var(--accent-7, color-mix(in srgb, var(--nm-primary) 42%, transparent));
  --nm-primary-text: var(--accent-link, var(--accent-11, var(--nm-primary)));

  /* Estados semânticos (únicas cores hex fixas permitidas como fallback) */
  --nm-ok: var(--green-11, ${en.ok});
  --nm-ok-soft: var(--green-3, color-mix(in srgb, var(--nm-ok) 14%, transparent));
  --nm-ok-border: var(--green-7, color-mix(in srgb, var(--nm-ok) 38%, transparent));
  --nm-warn: var(--amber-11, ${en.warn});
  --nm-warn-soft: var(--amber-3, color-mix(in srgb, var(--nm-warn) 14%, transparent));
  --nm-warn-border: var(--amber-7, color-mix(in srgb, var(--nm-warn) 38%, transparent));
  --nm-danger: var(--red-11, ${en.danger});
  --nm-danger-soft: var(--red-3, color-mix(in srgb, var(--nm-danger) 14%, transparent));
  --nm-danger-border: var(--red-7, color-mix(in srgb, var(--nm-danger) 42%, transparent));
  --nm-info: var(--blue-11, ${en.info});
  --nm-info-soft: var(--blue-3, color-mix(in srgb, var(--nm-info) 14%, transparent));
  --nm-info-border: var(--blue-7, color-mix(in srgb, var(--nm-info) 38%, transparent));

  /* Geometria & espaçamento nativos do Buzz 1.0.14 */
  --nm-panel-inset: var(--space-panel-inset, 16px);
  --nm-space-2: var(--space-2, 8px);
  --nm-gutter: 12px;
  --nm-radius-card: 16px;
  --nm-radius-control: 10px;
  --nm-radius-pill: 9999px;

  --nm-font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

  color: var(--nm-fg);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.4;
  box-sizing: border-box;
  -webkit-font-smoothing: antialiased;
}

[data-nexusmind-root="true"] *,
[data-nexusmind-root="true"] *::before,
[data-nexusmind-root="true"] *::after {
  box-sizing: border-box;
}

:where([data-nexusmind-root="true"]) :where(button, input, select, textarea) {
  font-family: inherit;
  font-size: inherit;
}

/* ── Workspace & AppShell ────────────────────────────────────────────────── */
.nm-workspace {
  width: 100%;
  height: 100%;
  min-height: 100%;
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  background: transparent;
}

.nm-container {
  width: 100%;
  max-width: 1180px;
  min-width: 0;
  margin: 0 auto;
  padding: var(--nm-panel-inset) var(--nm-panel-inset) 40px;
  display: flex;
  flex-direction: column;
  gap: var(--nm-gutter);
}

.nm-shell {
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--nm-gutter);
}

.nm-shell-header,
.nm-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--nm-gutter);
  flex-wrap: wrap;
  min-width: 0;
}

.nm-brand,
.nm-shell-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-right: auto;
  min-width: 0;
  flex-wrap: wrap;
}

.nm-brand-mark {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--nm-primary);
  color: var(--nm-primary-fg);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 14px;
  flex-shrink: 0;
}

.nm-shell-title {
  font-size: 17px;
  font-weight: 600;
  margin: 0;
  color: var(--nm-fg);
  letter-spacing: -0.01em;
  line-height: 1.25;
  white-space: nowrap;
}

.nm-health-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--nm-fg-secondary);
  padding: 3px 9px 3px 7px;
  border-radius: var(--nm-radius-pill);
  background: var(--nm-surface);
  white-space: nowrap;
}

.nm-led {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: var(--nm-radius-pill);
  background: var(--nm-muted);
  flex-shrink: 0;
}

.nm-led[data-tone="ok"] {
  background: var(--nm-ok);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--nm-ok) 22%, transparent);
}

.nm-led[data-tone="warn"] {
  background: var(--nm-warn);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--nm-warn) 22%, transparent);
}

.nm-led[data-tone="danger"] {
  background: var(--nm-danger);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--nm-danger) 22%, transparent);
}

.nm-account {
  font-size: 13px;
  color: var(--nm-fg-secondary);
  white-space: nowrap;
}

.nm-shell-actions {
  display: flex;
  align-items: center;
  gap: var(--nm-space-2);
  flex-wrap: wrap;
  min-width: 0;
}

/* Navegação v3: 6 abas curtas numa linha, rolagem horizontal se faltar espaço */
.nm-tabs {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 2px;
  border-bottom: 1px solid var(--nm-border);
  overflow-x: auto;
  scrollbar-width: none;
  max-width: 100%;
}

.nm-tabs::-webkit-scrollbar {
  display: none;
}

.nm-tab {
  border: 0;
  background: none;
  padding: 9px 12px 11px;
  color: var(--nm-fg-secondary);
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: color 0.12s ease;
}

.nm-tab:hover {
  color: var(--nm-fg);
}

.nm-tab[aria-selected="true"] {
  color: var(--nm-fg);
  font-weight: 600;
}

.nm-tab[aria-selected="true"]::after {
  content: "";
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: -1px;
  height: 2px;
  border-radius: 2px;
  background: var(--nm-primary);
}

.nm-tab:focus-visible {
  outline: 2px solid var(--nm-primary);
  outline-offset: 2px;
}

.nm-tab-count {
  color: var(--nm-muted);
  font-weight: 400;
  margin-left: 2px;
  font-size: 12.5px;
}

.nm-shell-nav-wrap {
  display: flex;
  align-items: center;
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--nm-border);
}

.nm-shell-nav-wrap::-webkit-scrollbar {
  display: none;
}

.nm-status-banner {
  padding: 8px 12px;
  border-radius: var(--nm-radius-control);
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  font-size: 12.5px;
  font-weight: 500;
  color: var(--nm-fg-secondary);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--nm-space-2);
}

.nm-status-banner[data-tone="ok"] {
  border-color: var(--nm-ok-border);
  color: var(--nm-ok);
}

.nm-status-banner[data-tone="danger"] {
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

.nm-routing-subnav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
  max-width: 100%;
  gap: var(--nm-space-2);
}

.nm-routing-subnav::-webkit-scrollbar {
  display: none;
}

.nm-shell-body {
  display: flex;
  flex-direction: column;
  gap: var(--nm-gutter);
  min-width: 0;
}

/* Compatibilidade com cabeçalho anterior */
.nm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--nm-gutter);
  padding-bottom: var(--nm-gutter);
  border-bottom: 1px solid var(--nm-border);
}

.nm-brand-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--nm-primary-soft);
  border: 1px solid var(--nm-primary-border);
  color: var(--nm-primary-text);
  flex-shrink: 0;
}

/* ── Cards nativos (ui-card + 16px radius) ───────────────────────────────── */
.ui-card,
.nm-card {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: var(--nm-radius-card);
  overflow: hidden;
  min-width: 0;
}

.ui-card-pad,
.nm-card-pad {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: var(--nm-radius-card);
  padding: var(--nm-panel-inset);
  min-width: 0;
}

.nm-surface {
  background: var(--nm-surface);
  border: 1px solid var(--nm-border);
  border-radius: var(--nm-radius-control);
}

/* ── Grid & KpiTile ──────────────────────────────────────────────────────── */
.nm-kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: var(--nm-gutter);
}

.nm-kpi-card,
.nm-kpi-tile {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: var(--nm-radius-card);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: var(--nm-space-2);
  min-width: 0;
  transition: border-color 0.14s ease;
}

.nm-kpi-card:hover,
.nm-kpi-tile:hover {
  border-color: var(--nm-border-strong);
}

.nm-kpi-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--nm-space-2);
  min-width: 0;
}

.nm-kpi-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--nm-muted);
}

.nm-kpi-val-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--nm-space-2);
  flex-wrap: wrap;
}

.nm-kpi-val {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--nm-fg);
  line-height: 1.15;
}

.nm-kpi-delta {
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 1px 6px;
  border-radius: var(--nm-radius-pill);
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg-secondary);
}

.nm-kpi-delta[data-tone="ok"] {
  background: var(--nm-ok-soft);
  border-color: var(--nm-ok-border);
  color: var(--nm-ok);
}

.nm-kpi-delta[data-tone="warn"] {
  background: var(--nm-warn-soft);
  border-color: var(--nm-warn-border);
  color: var(--nm-warn);
}

.nm-kpi-delta[data-tone="danger"] {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

.nm-kpi-delta[data-tone="info"] {
  background: var(--nm-info-soft);
  border-color: var(--nm-info-border);
  color: var(--nm-info);
}

.nm-kpi-sub {
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

/* ── StatusBorder (borda LED sutil inspirada no Hermes) ──────────────────── */
.nm-status-border {
  position: relative;
  border-radius: var(--nm-radius-card);
  border: 1px solid var(--nm-border);
  border-left-width: 3px;
  background: var(--nm-card);
  min-width: 0;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.nm-status-border[data-status="ok"] {
  border-left-color: var(--nm-ok);
}

.nm-status-border[data-status="degraded"] {
  border-left-color: var(--nm-warn);
}

.nm-status-border[data-status="failover"] {
  border-left-color: var(--nm-danger);
}

.nm-status-border[data-status="idle"] {
  border-left-color: var(--nm-border-strong);
}

.nm-status-border[data-pulse="true"][data-status="failover"] {
  box-shadow: inset 3px 0 10px -4px var(--nm-danger-soft);
}

/* ── DataAge (fonte + idade + estado live/stale/error) ───────────────────── */
.nm-data-age {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.nm-data-age-dot {
  width: 6px;
  height: 6px;
  border-radius: var(--nm-radius-pill);
  flex-shrink: 0;
  background: var(--nm-muted);
}

.nm-data-age[data-state="live"] .nm-data-age-dot {
  background: var(--nm-ok);
}

.nm-data-age[data-state="stale"] .nm-data-age-dot {
  background: var(--nm-warn);
}

.nm-data-age[data-state="error"] .nm-data-age-dot {
  background: var(--nm-danger);
}

.nm-data-age-state {
  font-weight: 600;
  font-size: 11px;
}

.nm-data-age[data-state="live"] .nm-data-age-state {
  color: var(--nm-ok);
}

.nm-data-age[data-state="stale"] .nm-data-age-state {
  color: var(--nm-warn);
}

.nm-data-age[data-state="error"] .nm-data-age-state {
  color: var(--nm-danger);
}

/* ── MetricChip (latência / sucesso / custo) ─────────────────────────────── */
.nm-metric-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: var(--nm-radius-pill);
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg-secondary);
  font-size: 11px;
  line-height: 1.25;
  white-space: nowrap;
}

.nm-metric-chip-label {
  color: var(--nm-muted);
  font-weight: 500;
}

.nm-metric-chip-val {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: var(--nm-fg);
}

.nm-metric-chip[data-tone="ok"] {
  background: var(--nm-ok-soft);
  border-color: var(--nm-ok-border);
}

.nm-metric-chip[data-tone="ok"] .nm-metric-chip-val {
  color: var(--nm-ok);
}

.nm-metric-chip[data-tone="warn"] {
  background: var(--nm-warn-soft);
  border-color: var(--nm-warn-border);
}

.nm-metric-chip[data-tone="warn"] .nm-metric-chip-val {
  color: var(--nm-warn);
}

.nm-metric-chip[data-tone="danger"] {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
}

.nm-metric-chip[data-tone="danger"] .nm-metric-chip-val {
  color: var(--nm-danger);
}

.nm-metric-chip[data-tone="info"] {
  background: var(--nm-info-soft);
  border-color: var(--nm-info-border);
}

.nm-metric-chip[data-tone="info"] .nm-metric-chip-val {
  color: var(--nm-info);
}

.nm-metric-chip[data-tone="accent"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
}

.nm-metric-chip[data-tone="accent"] .nm-metric-chip-val {
  color: var(--nm-primary-text);
}

/* ── Gráficos SVG puros (Sparkline, AreaChart, BarList) ──────────────────── */
.nm-sparkline {
  display: block;
  overflow: visible;
}

.nm-area-chart {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--nm-space-2);
  min-width: 0;
}

.nm-area-chart-svg {
  width: 100%;
  height: auto;
  display: block;
  overflow: visible;
}

.nm-area-chart-axis {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

.nm-bar-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  min-width: 0;
}

.nm-bar-list-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.nm-bar-list-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--nm-space-2);
  font-size: 12px;
  min-width: 0;
}

.nm-bar-list-label {
  color: var(--nm-fg);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nm-bar-list-val {
  color: var(--nm-fg-secondary);
  font-variant-numeric: tabular-nums;
  font-size: 11.5px;
  font-weight: 600;
  flex-shrink: 0;
}

/* ── EmptyState & Skeleton ───────────────────────────────────────────────── */
.nm-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: var(--nm-space-2);
  padding: 28px 20px;
  border-radius: var(--nm-radius-card);
  border: 1px dashed var(--nm-border-strong);
  background: var(--nm-inset);
}

.nm-empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--nm-radius-control);
  background: var(--nm-surface);
  border: 1px solid var(--nm-border);
  color: var(--nm-muted);
}

.nm-empty-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--nm-fg);
}

.nm-empty-desc {
  margin: 0;
  max-width: 380px;
  font-size: 12px;
  line-height: 1.45;
  color: var(--nm-muted);
}

@keyframes nm-shimmer {
  0% { opacity: 0.45; }
  50% { opacity: 0.85; }
  100% { opacity: 0.45; }
}

.nm-skeleton {
  display: block;
  background: var(--nm-surface);
  border-radius: 8px;
  animation: nm-shimmer 1.4s ease-in-out infinite;
}

/* ── Controles & Tabelas ─────────────────────────────────────────────────── */
.nm-bar-track {
  height: 5px;
  border-radius: var(--nm-radius-pill);
  background: var(--nm-surface);
  overflow: hidden;
}

.nm-bar-fill {
  height: 100%;
  border-radius: var(--nm-radius-pill);
  background: var(--nm-primary);
  transition: width 0.25s ease;
}

.nm-segmented {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
  gap: 2px;
  padding: 2px;
  border-radius: var(--nm-radius-control);
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  max-width: 100%;
}

.nm-segmented::-webkit-scrollbar {
  display: none;
}

.nm-seg-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  padding: 0 11px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--nm-muted);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, color 0.12s ease;
}

.nm-seg-btn:hover {
  color: var(--nm-fg);
}

.nm-seg-btn[data-active="true"] {
  background: var(--nm-selected);
  color: var(--nm-fg);
  font-weight: 600;
}

.nm-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 30px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease, opacity 0.12s ease;
}

.nm-btn:hover:not(:disabled) {
  background: var(--nm-surface-hover);
  border-color: var(--nm-border-strong);
}

.nm-btn[data-variant="primary"] {
  background: var(--nm-primary);
  border-color: var(--nm-primary);
  color: var(--nm-primary-fg);
  font-weight: 600;
}

.nm-btn[data-variant="primary"]:hover:not(:disabled) {
  background: var(--nm-primary-hover);
  border-color: var(--nm-primary-hover);
  color: var(--nm-primary-fg);
}

.nm-btn[data-variant="primary"]:active:not(:disabled) {
  background: var(--nm-primary-pressed);
  border-color: var(--nm-primary-pressed);
  color: var(--nm-primary-fg);
}

.nm-btn[data-variant="soft"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
  font-weight: 600;
}

.nm-btn[data-variant="ghost"] {
  background: transparent;
  border-color: transparent;
  color: var(--nm-muted);
}

.nm-btn[data-variant="ghost"]:hover:not(:disabled) {
  background: var(--nm-surface);
  color: var(--nm-fg);
}

.nm-btn[data-variant="danger"] {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

.nm-btn:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}

.nm-input, .nm-select {
  height: 30px;
  border-radius: 8px;
  background: var(--nm-inset);
  border: 1px solid var(--nm-border);
  color: var(--nm-fg);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  padding: 0 10px;
  outline: none;
  transition: border-color 0.12s ease;
}

.nm-input:focus, .nm-select:focus {
  border-color: var(--nm-primary-border);
}

.nm-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: var(--nm-radius-pill);
  font-size: 11.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg-secondary);
  white-space: nowrap;
}

.nm-pill[data-tone="accent"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
}

.nm-pill[data-tone="ok"] {
  background: var(--nm-ok-soft);
  border-color: var(--nm-ok-border);
  color: var(--nm-ok);
}

.nm-pill[data-tone="warn"] {
  background: var(--nm-warn-soft);
  border-color: var(--nm-warn-border);
  color: var(--nm-warn);
}

.nm-pill[data-tone="danger"] {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

.nm-pill[data-tone="info"] {
  background: var(--nm-info-soft);
  border-color: var(--nm-info-border);
  color: var(--nm-info);
}

.nm-list-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 14px;
  border-top: 1px solid var(--nm-border);
  transition: background 0.12s ease;
}

.nm-list-row:first-child {
  border-top: none;
}

.nm-list-row:hover {
  background: var(--nm-surface);
}

.nm-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.nm-table th {
  text-align: left;
  padding: 9px 12px;
  font-size: 12px;
  font-weight: 500;
  color: var(--nm-muted);
  border-bottom: 1px solid var(--nm-border);
}

.nm-table td {
  padding: 8px 12px;
  border-bottom: 1px solid var(--nm-border);
}

.nm-table tbody tr:last-child td {
  border-bottom: none;
}

.nm-table tbody tr:hover {
  background: var(--nm-surface);
}

.nm-check {
  cursor: pointer;
  accent-color: var(--nm-primary);
  width: 14px;
  height: 14px;
}

.nm-mode-group {
  display: inline-flex;
  align-items: center;
  border-radius: 7px;
  border: 1px solid var(--nm-border);
  background: var(--nm-inset);
  padding: 2px;
  gap: 2px;
}

.nm-mode-btn {
  border: none;
  background: transparent;
  color: var(--nm-muted);
  font-size: 10.5px;
  font-weight: 500;
  padding: 2px 7px;
  border-radius: 5px;
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}

.nm-mode-btn:hover {
  color: var(--nm-fg);
}

.nm-mode-btn[data-active="auto"] {
  background: var(--nm-ok-soft);
  color: var(--nm-ok);
  font-weight: 600;
}

.nm-mode-btn[data-active="vip"] {
  background: var(--nm-warn-soft);
  color: var(--nm-warn);
  font-weight: 600;
}

.nm-mode-btn[data-active="blocked"] {
  background: var(--nm-danger-soft);
  color: var(--nm-danger);
  font-weight: 600;
}

/* ── Dev Showcase (Vitrine) ──────────────────────────────────────────────── */
.nm-showcase-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--nm-gutter);
  padding: 12px 16px;
  border-radius: var(--nm-radius-card);
  border: 1px solid var(--nm-warn-border);
  background: var(--nm-warn-soft);
  color: var(--nm-fg);
  font-size: 12px;
}

.nm-showcase-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: var(--nm-gutter);
}

.nm-mono { font-family: var(--nm-font-mono); }
.nm-num { font-variant-numeric: tabular-nums; }

/* ── Responsividade até 360px com scroll interno ─────────────────────────── */
@media (max-width: 640px) {
  .nm-container {
    padding: 12px 12px 32px;
  }
  .nm-shell-header-row {
    align-items: flex-start;
  }
  .nm-kpi-grid,
  .nm-showcase-grid {
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  }
}

@media (max-width: 420px) {
  .nm-container {
    padding: 10px 10px 28px;
    gap: 10px;
  }
  .nm-kpi-grid,
  .nm-showcase-grid {
    grid-template-columns: 1fr;
  }
  .nm-kpi-val {
    font-size: 18px;
  }
  .nm-seg-btn {
    padding: 5px 8px;
    font-size: 11.5px;
  }
}
`;
function Ed() {
  try {
    const t = new URL(po), a = t.hostname.startsWith("api.") ? t.hostname : `api.${t.hostname}`;
    return `${t.protocol}//${a}`;
  } catch {
    return "https://api.nexusmind.digital";
  }
}
const Jt = Ed(), tt = `${Jt}/v1`, vs = `${Jt}/v1beta`;
function ca(t) {
  return `${t}_API_KEY`;
}
const zd = Object.freeze({
  openai: {
    platformKey: "openai",
    label: "OpenAI",
    logoKey: "openai",
    accentToken: "var(--accent-9)",
    accentSoftToken: "var(--accent-3)",
    accentBorderToken: "var(--accent-7)",
    engine: "openai",
    baseUrl: tt,
    piApi: "openai-compatible",
    piBaseUrl: tt,
    apiKeyEnv: ca("OPENAI"),
    defaultModel: "gpt-6.1-terra",
    defaultCtx: 131072,
    defaultOut: 8192,
    isGeneric: !1
  },
  anthropic: {
    platformKey: "anthropic",
    label: "Anthropic",
    logoKey: "claude",
    accentToken: "var(--accent-9)",
    accentSoftToken: "var(--accent-3)",
    accentBorderToken: "var(--accent-7)",
    engine: "anthropic",
    baseUrl: Jt,
    piApi: "anthropic-messages",
    piBaseUrl: Jt,
    apiKeyEnv: ca("ANTHROPIC"),
    defaultModel: "claude-sonnet-4-6",
    defaultCtx: 2e5,
    defaultOut: 8192,
    isGeneric: !1
  },
  gemini: {
    platformKey: "gemini",
    label: "Gemini",
    logoKey: "gemini",
    accentToken: "var(--accent-9)",
    accentSoftToken: "var(--accent-3)",
    accentBorderToken: "var(--accent-7)",
    engine: "openai",
    baseUrl: tt,
    nativeBaseUrl: vs,
    piApi: "openai-compatible",
    piBaseUrl: tt,
    apiKeyEnv: ca("GEMINI"),
    defaultModel: "gemini-2.5-flash",
    defaultCtx: 1048576,
    defaultOut: 65536,
    isGeneric: !1
  },
  antigravity: {
    platformKey: "antigravity",
    label: "Antigravity",
    logoKey: "gemini",
    accentToken: "var(--accent-9)",
    accentSoftToken: "var(--accent-3)",
    accentBorderToken: "var(--accent-7)",
    engine: "openai",
    baseUrl: tt,
    piApi: "openai-compatible",
    piBaseUrl: tt,
    apiKeyEnv: ca("ANTIGRAVITY"),
    defaultModel: "gemini-2.5-flash",
    defaultCtx: 1048576,
    defaultOut: 65536,
    isGeneric: !1
  },
  grok: {
    platformKey: "grok",
    label: "Grok",
    logoKey: "grok",
    accentToken: "var(--accent-9)",
    accentSoftToken: "var(--accent-3)",
    accentBorderToken: "var(--accent-7)",
    engine: "openai",
    baseUrl: tt,
    piApi: "openai-compatible",
    piBaseUrl: tt,
    apiKeyEnv: ca("GROK"),
    defaultModel: "grok-4.5",
    defaultCtx: 131072,
    defaultOut: 8192,
    isGeneric: !1
  }
}), Pd = Object.freeze({
  openai: "nexusmind_openai",
  anthropic: "nexusmind_anthropic",
  gemini: "nexusmind_gemini",
  antigravity: "nexusmind_antigravity",
  grok: "nexusmind_grok"
});
function mn(t, a) {
  const e = String(t || "").trim().toLowerCase();
  if (e === "claude") return "anthropic";
  if (e === "xai") return "grok";
  if (e === "google" || e === "google-ai" || e === "vertex-gemini") return "gemini";
  if (e) return e;
  const n = String(a || "").trim().toLowerCase();
  return n.includes("antigravity") ? "antigravity" : n.includes("gemini") ? "gemini" : n.includes("claude") || n.includes("anthropic") ? "anthropic" : n.includes("grok") || n.includes("xai") ? "grok" : n.includes("openai") || n.includes("gpt") ? "openai" : "custom";
}
function bs(t) {
  return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "group";
}
function xs(t, a) {
  const e = mn(t, a), n = zd[e];
  if (n) return n;
  const o = e === "custom" ? String(a || "").trim() || "Grupo" : e.charAt(0).toUpperCase() + e.slice(1), r = bs(e === "custom" ? a || "custom" : e).toUpperCase();
  return {
    platformKey: e,
    label: o,
    logoKey: "generic",
    accentToken: "var(--accent-9)",
    accentSoftToken: "var(--accent-3)",
    accentBorderToken: "var(--accent-7)",
    engine: "openai",
    baseUrl: tt,
    piApi: "openai-compatible",
    piBaseUrl: tt,
    apiKeyEnv: ca(`NEXUSMIND_${r}`),
    defaultModel: "",
    defaultCtx: 131072,
    defaultOut: 8192,
    isGeneric: !0
  };
}
function Ld(t, a) {
  const e = mn(t.platform, t.name), n = Pd[e];
  if (n && !a.has(n))
    return a.add(n), n;
  const o = bs(t.name || e), r = o.startsWith("nexusmind_") ? o : `nexusmind_${o}`;
  if (!a.has(r))
    return a.add(r), r;
  const l = `${r}_${t.id}`;
  return a.add(l), l;
}
function Qd(t) {
  return typeof t != "number" || !Number.isFinite(t) || t <= 0 ? "1x" : `${Number(t.toFixed(2))}x`;
}
function Id(t) {
  const a = Array.isArray(t.keys) ? t.keys : [], e = t.rates && typeof t.rates == "object" ? t.rates : {}, n = t.localKeys && typeof t.localKeys == "object" ? t.localKeys : {}, o = /* @__PURE__ */ new Map();
  for (const c of Array.isArray(t.groups) ? t.groups : [])
    c && typeof c.id == "number" && o.set(c.id, c);
  for (const c of a)
    c != null && c.group && typeof c.group.id == "number" && !o.has(c.group.id) && o.set(c.group.id, c.group);
  const r = /* @__PURE__ */ new Map();
  for (const c of a)
    !c || typeof c.group_id != "number" || !(String(c.status || "active").toLowerCase() === "active") || r.has(c.group_id) || r.set(c.group_id, c);
  const l = {
    openai: 1,
    anthropic: 2,
    antigravity: 3,
    grok: 4,
    gemini: 5
  }, s = Array.from(o.values()).sort((c, m) => {
    const u = l[mn(c.platform, c.name)] ?? 99, p = l[mn(m.platform, m.name)] ?? 99;
    return u !== p ? u - p : String(c.name || "").localeCompare(String(m.name || ""));
  }), d = /* @__PURE__ */ new Set(), i = [];
  for (const c of s) {
    const m = Ld(c, d), u = xs(c.platform, c.name), p = r.get(c.id) || null, g = typeof n[m] == "string" ? n[m].trim() : "", b = (typeof (p == null ? void 0 : p.key) == "string" ? p.key.trim() : "") || g, v = !!(p || g), w = String(c.status || "active").toLowerCase(), C = w === "active", h = C && v;
    let M = null;
    C ? v || (M = "Sem chave ativa vinculada a este grupo") : M = `Grupo inativo na conta (${w})`;
    const N = e[String(c.id)], k = typeof N == "number" && Number.isFinite(N) && N > 0 ? N : typeof c.rate_multiplier == "number" && Number.isFinite(c.rate_multiplier) && c.rate_multiplier > 0 ? c.rate_multiplier : 1, x = String(c.name || u.label).trim() || u.label, y = x.toLowerCase().startsWith("nexusmind") ? x : `NexusMind ${x}`;
    i.push({
      id: m,
      groupId: c.id,
      platformKey: u.platformKey,
      platformLabel: u.label,
      groupName: x,
      displayName: y,
      description: String(c.description || "").trim() || `Grupo ${x} (${u.label}) via NexusMind Gateway`,
      logoKey: u.logoKey,
      accentToken: u.accentToken,
      accentSoftToken: u.accentSoftToken,
      accentBorderToken: u.accentBorderToken,
      rateMultiplier: k,
      subscriptionType: String(c.subscription_type || "standard"),
      isExclusive: !!c.is_exclusive,
      status: w,
      hasActiveKey: v,
      enabled: h,
      disabledReason: M,
      activeKeyId: (p == null ? void 0 : p.id) ?? null,
      activeKeyName: (p == null ? void 0 : p.name) ?? null,
      defaultKey: b,
      defaultModel: u.defaultModel,
      defaultCtx: u.defaultCtx,
      defaultOut: u.defaultOut,
      engine: u.engine,
      baseUrl: u.baseUrl,
      nativeBaseUrl: u.nativeBaseUrl,
      piApi: u.piApi,
      piBaseUrl: u.piBaseUrl,
      apiKeyEnv: u.apiKeyEnv,
      isGenericPlatform: u.isGeneric,
      isOfflineFallback: !1
    });
  }
  return i;
}
function ks(t = {}) {
  return [
    { id: "nexusmind_openai", platform: "openai", name: "Saldo OpenAI" },
    { id: "nexusmind_anthropic", platform: "anthropic", name: "Saldo Claude" },
    { id: "nexusmind_antigravity", platform: "antigravity", name: "Antigravity-Saldo" },
    { id: "nexusmind_grok", platform: "grok", name: "Grok" },
    { id: "nexusmind_gemini", platform: "gemini", name: "Gemini-Saldo" }
  ].map((e) => {
    const n = xs(e.platform, e.name), o = typeof t[e.id] == "string" ? t[e.id].trim() : "", r = !!o;
    return {
      id: e.id,
      groupId: null,
      platformKey: n.platformKey,
      platformLabel: n.label,
      groupName: e.name,
      displayName: `NexusMind ${e.name}`,
      description: `${e.name} (modo offline — sem conexão)`,
      logoKey: n.logoKey,
      accentToken: n.accentToken,
      accentSoftToken: n.accentSoftToken,
      accentBorderToken: n.accentBorderToken,
      rateMultiplier: 1,
      subscriptionType: "standard",
      isExclusive: !1,
      status: "offline",
      hasActiveKey: r,
      enabled: r,
      disabledReason: r ? null : "Sem conexão e sem chave local em auth.json",
      activeKeyId: null,
      activeKeyName: null,
      defaultKey: o,
      defaultModel: n.defaultModel,
      defaultCtx: n.defaultCtx,
      defaultOut: n.defaultOut,
      engine: n.engine,
      baseUrl: n.baseUrl,
      nativeBaseUrl: n.nativeBaseUrl,
      piApi: n.piApi,
      piBaseUrl: n.piBaseUrl,
      apiKeyEnv: n.apiKeyEnv,
      isGenericPlatform: n.isGeneric,
      isOfflineFallback: !0
    };
  });
}
function ws(t) {
  const a = {};
  for (const e of t)
    e != null && e.id && (a[e.id] = e);
  return a;
}
async function _r(t, a) {
  var g;
  const e = await a.getToken(), n = Mt(e, a.preferMcp);
  let o, r, l = null;
  if (n) {
    const f = Xt(t, {
      mcpUrl: a.mcpUrl,
      getToken: () => e,
      storage: a.storage,
      timeoutMs: a.timeoutMs,
      now: a.now ? () => a.now().getTime() : void 0
    }), [b, v] = await Promise.all([
      f.listGroups(),
      f.listApiKeys({ page: 1, page_size: 100 })
    ]);
    o = b, r = v;
  } else {
    const f = ha(t, {
      baseUrl: a.baseUrl,
      getToken: () => e,
      storage: a.storage,
      timeoutMs: a.timeoutMs,
      now: a.now
    }), [b, v, w] = await Promise.all([
      f.listAvailableGroups(),
      f.listApiKeys({ page: 1, page_size: 100 }),
      f.getUserGroupRates()
    ]);
    o = b, r = v, l = w;
  }
  const s = Array.isArray(o.data) ? o.data : [], d = Array.isArray((g = r.data) == null ? void 0 : g.items) ? r.data.items : [], i = l != null && l.data && typeof l.data == "object" ? l.data : null;
  if ((o.status === "error" || o.status === "empty") && s.length === 0 && d.length === 0)
    return {
      status: o.status === "error" ? "error" : "empty",
      data: null,
      fetched_at: o.fetched_at || r.fetched_at || null,
      source: o.source,
      route: n ? "mcp:user_list_groups" : "/groups/available",
      error: o.error || r.error
    };
  const m = Id({
    groups: s,
    keys: d,
    rates: i,
    localKeys: a.localKeys
  }), u = o.status === "stale" || r.status === "stale";
  return {
    status: m.length === 0 ? "empty" : u ? "stale" : "live",
    data: m,
    fetched_at: o.fetched_at || r.fetched_at || (a.now ? a.now() : /* @__PURE__ */ new Date()).toISOString(),
    source: o.source !== "none" ? o.source : r.source,
    route: n ? "mcp:user_list_groups" : "/groups/available",
    ...o.error || r.error ? { error: o.error || r.error } : {}
  };
}
function Fd(t) {
  const a = {};
  for (const e of t)
    e != null && e.id && (a[e.id] = {
      id: e.id,
      groupName: e.groupName,
      platform: e.platformKey,
      engine: e.engine,
      api_key_env: e.apiKeyEnv,
      base_url: e.baseUrl,
      ...e.nativeBaseUrl ? { native_base_url: e.nativeBaseUrl } : {},
      display_name: e.displayName,
      description: e.description,
      default_ctx: e.defaultCtx,
      default_out: e.defaultOut,
      default_model: e.defaultModel,
      pi_api: e.piApi,
      pi_baseUrl: e.piBaseUrl,
      rate_multiplier: e.rateMultiplier,
      enabled: e.enabled
    });
  return a;
}
const oo = 40;
function Od(t) {
  var m;
  const a = Math.max(1, t.limit ?? oo), e = t.usageByModel || {}, n = t.liveProbes || {}, o = Kt(), r = t.groups && Object.keys(t.groups).length > 0 ? t.groups : ft(), l = {};
  for (const [u, p] of Object.entries(n))
    ((p == null ? void 0 : p.status) === "ok" || (p == null ? void 0 : p.status) === "error") && (l[u] = { status: p.status, latency: p.latency, errorMsg: p.errorMsg });
  const s = Wt({
    catalogModels: t.catalogModels || [],
    groups: r,
    usageByModel: e,
    usageSampleSize: t.usageSampleSize || 0,
    liveProbes: l,
    tier: "geral",
    avoidFree: !o.forceFree,
    policy: o
  }), d = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map();
  for (const u of s.models || [])
    u != null && u.model && (d.set(u.model, typeof u.score == "number" ? u.score : 0), i.set(u.model, typeof u.calls == "number" ? u.calls : 0));
  const c = {};
  for (const [u, p] of Object.entries(t.groupModelsMap)) {
    const g = Array.from(new Set((p || []).filter(Boolean))), f = (m = r[u]) == null ? void 0 : m.defaultModel, b = g.map((v) => {
      var y;
      const w = v.toLowerCase(), C = l[v], h = i.get(v) ?? Number(((y = e[v]) == null ? void 0 : y.calls) || 0), M = io(v, "tier2_balanced"), N = d.get(v) ?? M.capability + M.tierMatch, k = w.includes(":free") || w.includes("-free") || w.endsWith("free");
      let x = N;
      return f && v === f && (x += 80), (C == null ? void 0 : C.status) === "ok" ? x += 200 : (C == null ? void 0 : C.status) === "error" && (x -= 150), h > 0 && (x += Math.min(60, Math.log10(h + 1) * 20)), k && !o.forceFree && (x -= 40), { mid: v, priority: x, calls: h };
    });
    b.sort((v, w) => w.priority !== v.priority ? w.priority - v.priority : w.calls !== v.calls ? w.calls - v.calls : v.mid.localeCompare(w.mid)), c[u] = b.slice(0, a).map((v) => v.mid);
  }
  return c;
}
const Jd = `
def _parse_yaml_scalar(raw_val):
    s = raw_val.strip()
    if not s:
        return ""
    if s[0] == '"':
        out = []
        esc = False
        for ch in s[1:]:
            if esc:
                out.append(ch)
                esc = False
            elif ch == '\\\\':
                esc = True
            elif ch == '"':
                break
            else:
                out.append(ch)
        return "".join(out)
    if s[0] == "'":
        end = s.find("'", 1)
        return s[1:end] if end != -1 else s[1:]
    idx = s.find(" #")
    if idx != -1:
        s = s[:idx].rstrip()
    return s

def _format_yaml_value(val):
    s = str(val)
    needs_quote = any(c in s for c in ["#", ":", "'", '"', "\\n", "\\r"]) or s.startswith((" ", "-", "?", "!", "*", "&", "{", "[")) or s.endswith(" ")
    return json.dumps(s, ensure_ascii=False) if needs_quote else s

def merge_goose_secrets(path, updates):
    try:
        import yaml
        data = {}
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                loaded = yaml.safe_load(f)
            if isinstance(loaded, dict):
                data = loaded
        for k, v in updates.items():
            if v:
                data[k] = v
        dumped = yaml.safe_dump(data, sort_keys=False, default_flow_style=False, allow_unicode=True)
        write_private(path, dumped)
        return {str(k): str(v) for k, v in data.items() if v is not None}
    except Exception:
        # Fallback preservando comentários, linhas desconhecidas, aspas e '#' em valores
        raw_lines = []
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                raw_lines = f.readlines()
        parsed = {}
        seen = set()
        out_lines = []
        for line in raw_lines:
            stripped = line.strip()
            if not stripped or stripped.startswith("#"): 
                out_lines.append(line)
                continue
            if ":" in line:
                k_part, v_part = line.split(":", 1)
                k = k_part.strip()
                if k and not k.startswith("-") and " " not in k:
                    if k in updates and updates[k]:
                        out_lines.append(f"{k}: {_format_yaml_value(updates[k])}\\n")
                        parsed[k] = str(updates[k])
                        seen.add(k)
                    else:
                        out_lines.append(line)
                        parsed[k] = _parse_yaml_scalar(v_part)
                        seen.add(k)
                    continue
            out_lines.append(line)
        for k, v in updates.items():
            if v and k not in seen:
                if out_lines and not out_lines[-1].endswith("\\n"):
                    out_lines[-1] = out_lines[-1] + "\\n"
                out_lines.append(f"{k}: {_format_yaml_value(v)}\\n")
                parsed[k] = str(v)
        write_private(path, "".join(out_lines))
        return parsed
`, la = {
  // Official Brand Logos
  openai: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...t },
    t.h("path", {
      d: "M22.28 12.06a5.53 5.53 0 0 0-.47-2.92 5.58 5.58 0 0 0-3.32-2.88 5.6 5.6 0 0 0-1.63-.24 5.57 5.57 0 0 0-4.04 1.76l-.42.48-1.78-1.03a5.57 5.57 0 0 0-5.74.52 5.57 5.57 0 0 0-2.3 4.88 5.54 5.54 0 0 0 .46 2.92 5.57 5.57 0 0 0 3.32 2.88c.52.16 1.07.24 1.63.24a5.58 5.58 0 0 0 4.04-1.76l.42-.48 1.78 1.03a5.57 5.57 0 0 0 5.74-.52 5.58 5.58 0 0 0 2.3-4.89zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"
    })
  ),
  claude: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...t },
    t.h("path", {
      d: "M13.5 2h-3l-.8 7.2L3.5 6 2 8.6l6.6 3.4L2 15.4 3.5 18l6.2-3.2.8 7.2h3l.8-7.2 6.2 3.2 1.5-2.6-6.6-3.4 6.6-3.4-1.5-2.6-6.2 3.2-.8-7.2z"
    })
  ),
  gemini: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...t },
    t.h("path", {
      d: "M12 2C12 7.52 7.52 12 2 12c5.48 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z"
    })
  ),
  grok: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...t },
    t.h("path", {
      d: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
    })
  ),
  generic: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 18, height: 18, ...t },
    t.h("polygon", { points: "12 2 2 7 12 12 22 7 12 2" }),
    t.h("polyline", { points: "2 17 12 22 22 17" }),
    t.h("polyline", { points: "2 12 12 17 22 12" })
  ),
  // Minimalist Functional Icons (Buzz UI Standard)
  dashboard: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...t },
    t.h("rect", { x: 3, y: 3, width: 7, height: 7, rx: 1 }),
    t.h("rect", { x: 14, y: 3, width: 7, height: 7, rx: 1 }),
    t.h("rect", { x: 14, y: 14, width: 7, height: 7, rx: 1 }),
    t.h("rect", { x: 3, y: 14, width: 7, height: 7, rx: 1 })
  ),
  sync: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...t },
    t.h("path", { d: "M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" })
  ),
  pull: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...t },
    t.h("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }),
    t.h("polyline", { points: "7 10 12 15 17 10" }),
    t.h("line", { x1: 12, y1: 15, x2: 12, y2: 3 })
  ),
  search: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...t },
    t.h("circle", { cx: 11, cy: 11, r: 8 }),
    t.h("line", { x1: 21, y1: 21, x2: 16.65, y2: 16.65 })
  ),
  check: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...t },
    t.h("polyline", { points: "20 6 9 17 4 12" })
  ),
  cross: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...t },
    t.h("line", { x1: 18, y1: 6, x2: 6, y2: 18 }),
    t.h("line", { x1: 6, y1: 6, x2: 18, y2: 18 })
  ),
  chevronLeft: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...t },
    t.h("polyline", { points: "15 18 9 12 15 6" })
  ),
  chevronRight: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...t },
    t.h("polyline", { points: "9 18 15 12 9 6" })
  ),
  external: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...t },
    t.h("path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" }),
    t.h("polyline", { points: "15 3 21 3 21 9" }),
    t.h("line", { x1: 10, y1: 14, x2: 21, y2: 3 })
  ),
  copy: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...t },
    t.h("rect", { x: 9, y: 9, width: 13, height: 13, rx: 2, ry: 2 }),
    t.h("path", { d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" })
  ),
  plug: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...t },
    t.h("path", { d: "M12 2v6m0 8v6M5 9h14M7 9v4a5 5 0 0 0 10 0V9" })
  ),
  shield: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...t },
    t.h("path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" })
  ),
  pulse: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...t },
    t.h("polyline", { points: "22 12 18 12 15 21 9 3 6 12 2 12" })
  ),
  wallet: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...t },
    t.h("rect", { x: 2, y: 4, width: 20, height: 16, rx: 2 }),
    t.h("line", { x1: 2, y1: 10, x2: 22, y2: 10 })
  ),
  sparkles: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...t },
    t.h("path", { d: "m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" })
  ),
  user: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 15, height: 15, ...t },
    t.h("path", { d: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" }),
    t.h("circle", { cx: 12, cy: 7, r: 4 })
  ),
  filter: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...t },
    t.h("polygon", { points: "22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" })
  ),
  power: (t = {}) => t.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...t },
    t.h("path", { d: "M18.36 6.64a9 9 0 1 1-12.73 0" }),
    t.h("line", { x1: 12, y1: 2, x2: 12, y2: 12 })
  )
}, Xd = ["react", "pages", "settingsCards", "host", "agents", "decisions", "navigation", "notifications", "shortcuts", "relay"], $d = "data:image/svg+xml;base64," + btoa(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V6l14 12V6"/><circle cx="5" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>'
), ho = {
  nexusmind_openai: {
    id: "nexusmind_openai",
    platformKey: "openai",
    groupName: "Saldo OpenAI",
    displayName: "NexusMind OpenAI",
    defaultKey: "",
    defaultModel: "gpt-6.1-terra",
    defaultCtx: 131072,
    defaultOut: 8192,
    accentColor: "#10a37f",
    logoKey: "openai"
  },
  nexusmind_anthropic: {
    id: "nexusmind_anthropic",
    platformKey: "anthropic",
    groupName: "Saldo Claude",
    displayName: "NexusMind Anthropic",
    defaultKey: "",
    defaultModel: "claude-sonnet-4-6",
    defaultCtx: 2e5,
    defaultOut: 8192,
    accentColor: "#d97706",
    logoKey: "claude"
  },
  nexusmind_antigravity: {
    id: "nexusmind_antigravity",
    platformKey: "antigravity",
    groupName: "Antigravity-Saldo",
    displayName: "NexusMind Anti-Gravity",
    defaultKey: "",
    defaultModel: "gemini-2.5-flash",
    defaultCtx: 1048576,
    defaultOut: 65536,
    accentColor: "#0284c7",
    logoKey: "gemini"
  },
  nexusmind_grok: {
    id: "nexusmind_grok",
    platformKey: "grok",
    groupName: "Grok",
    displayName: "NexusMind Grok",
    defaultKey: "",
    defaultModel: "grok-4.5",
    defaultCtx: 131072,
    defaultOut: 8192,
    accentColor: "#a855f7",
    logoKey: "grok"
  }
}, Ss = [
  "/Users/heltonfraga/.buzz/.pi/auth.json",
  "~/.buzz/.pi/auth.json",
  "/Users/heltonfraga/.buzz/.pi/agent/auth.json",
  "~/.buzz/.pi/agent/auth.json"
];
let vt = null;
async function jt(t, a) {
  var e, n, o;
  if (!a) return "";
  if (typeof ((e = t == null ? void 0 : t.host) == null ? void 0 : e.readFile) == "function")
    for (const r of Ss)
      try {
        const l = await t.host.readFile(r);
        if (!l) continue;
        const s = typeof l == "string" ? l : new TextDecoder().decode(l), d = JSON.parse(s), i = d == null ? void 0 : d[a], c = i && typeof i.key == "string" ? i.key : "";
        if (c) return c;
      } catch {
      }
  if (typeof ((n = t == null ? void 0 : t.host) == null ? void 0 : n.spawn) == "function")
    try {
      const r = Date.now();
      if (!vt || r - vt.ts > 6e4) {
        const d = [
          "import os, json",
          "for p in [os.path.expanduser('~/.buzz/.pi/auth.json'), os.path.expanduser('~/.buzz/.pi/agent/auth.json')]:",
          "  if os.path.exists(p):",
          "    try:",
          "      print(open(p, 'r', encoding='utf-8').read())",
          "      break",
          "    except Exception: pass"
        ].join(`
`);
        let i = "";
        await (await t.host.spawn("python", {
          args: [d],
          onStdout: (u) => {
            i += u;
          }
        })).exited;
        const m = i.trim() ? JSON.parse(i.trim()) : null;
        m && typeof m == "object" && (vt = { ts: r, data: m });
      }
      const l = (o = vt == null ? void 0 : vt.data) == null ? void 0 : o[a], s = l && typeof l.key == "string" ? l.key : "";
      if (s) return s;
    } catch {
    }
  return "";
}
let Ia = ks();
function Bd() {
  return Ia;
}
function ft() {
  return ws(Ia);
}
function Rd(t) {
  if (!(!Array.isArray(t) || t.length === 0)) {
    Ia = t;
    for (const a of t) {
      const e = ho[a.id];
      e && a.defaultKey && (e.defaultKey = a.defaultKey);
    }
  }
}
async function nn(t) {
  var e, n;
  const a = {};
  if (typeof ((e = t == null ? void 0 : t.host) == null ? void 0 : e.readFile) == "function")
    for (const o of Ss)
      try {
        const r = await t.host.readFile(o);
        if (!r) continue;
        const l = typeof r == "string" ? r : new TextDecoder().decode(r), s = JSON.parse(l);
        if (s && typeof s == "object")
          for (const [d, i] of Object.entries(s)) {
            const c = i && typeof i.key == "string" ? i.key : "";
            c && !a[d] && (a[d] = c);
          }
      } catch {
      }
  if (Object.keys(a).length === 0 && typeof ((n = t == null ? void 0 : t.host) == null ? void 0 : n.spawn) == "function")
    try {
      if (await jt(t, "nexusmind_openai"), vt != null && vt.data)
        for (const [o, r] of Object.entries(vt.data)) {
          const l = r && typeof r.key == "string" ? r.key : "";
          l && !a[o] && (a[o] = l);
        }
    } catch {
    }
  return a;
}
async function Dd(t) {
  const a = await nn(t).catch(() => ({}));
  for (const e of Object.values(ho))
    try {
      e.defaultKey = a[e.id] || await jt(t, e.id);
    } catch {
    }
  Ia = Ia.map((e) => {
    const n = a[e.id] || e.defaultKey;
    return n && n !== e.defaultKey ? { ...e, defaultKey: n, hasActiveKey: !0, enabled: !0, disabledReason: null } : e;
  });
}
const qd = /* @__PURE__ */ new Set([
  "claude-fable-5-2",
  "claude-haiku-4-5-20251001",
  "claude-haiku-5-5",
  "claude-mythos-5-2",
  "claude-opus-4-5-20251101",
  "claude-opus-5",
  "claude-sonnet-4-5-20250929",
  "claude-sonnet-5"
]), Ud = /* @__PURE__ */ new Set([
  "claude-opus-4-5-thinking",
  "claude-opus-4-6-thinking",
  "claude-opus-5-5-high",
  "claude-opus-5-5-low",
  "claude-opus-5-5-medium",
  "claude-sonnet-4-5-thinking",
  "claude-sonnet-5-5-high",
  "claude-sonnet-5-5-low",
  "claude-sonnet-5-5-medium"
]);
function Lt(t, a) {
  if (!t) return [];
  if (Array.isArray(t.groups) && t.groups.length > 0) return t.groups;
  const e = typeof t == "string" ? t : t.id || "", n = e.toLowerCase();
  if (!n) return [];
  const o = a || ft(), r = [];
  if (n.includes("grok") && r.push("nexusmind_grok"), n.includes("gemini")) {
    const l = Object.values(o).find(
      (s) => (s == null ? void 0 : s.platformKey) === "gemini" || (s == null ? void 0 : s.id) === "nexusmind_gemini"
    );
    l && !r.includes(l.id) && r.push(l.id), r.includes("nexusmind_antigravity") || r.push("nexusmind_antigravity");
  }
  return (n.includes("antigravity") || n.includes("tab_flash") || n.includes("gpt-oss") || n.includes("imagen")) && (r.includes("nexusmind_antigravity") || r.push("nexusmind_antigravity")), n.includes("claude") && (Ud.has(e) || n.includes("thinking") || n.includes("-high") || n.includes("-low") || n.includes("-medium") ? r.includes("nexusmind_antigravity") || r.push("nexusmind_antigravity") : qd.has(e) || n.includes("2025") || n.includes("mythos") ? r.includes("nexusmind_anthropic") || r.push("nexusmind_anthropic") : (r.includes("nexusmind_anthropic") || r.push("nexusmind_anthropic"), r.includes("nexusmind_antigravity") || r.push("nexusmind_antigravity"))), (n.includes("mistral") || n.includes("stepfun") || n.includes("nvidia") || n.includes("gemma") || n.includes("nemotron") || n.includes("glimmer") || n.includes("poolside") || n.includes("luna") || n.includes("gpt-6") || n.includes("ising") || n.includes("riva") || n.includes("muse") || n.includes("laguna")) && (r.includes("nexusmind_openai") || r.push("nexusmind_openai")), r.length === 0 && r.push("nexusmind_openai"), r;
}
const Yd = [
  {
    id: "default",
    label: "Endpoints da API",
    tag: "Padrão",
    tagColor: "#10b981",
    url: "https://api.nexusmind.digital",
    desc: "Host raiz do gateway e healthcheck"
  },
  {
    id: "anthropic",
    label: "Anthropic API",
    tag: "Messages",
    tagColor: "#d97706",
    url: "https://api.nexusmind.digital",
    desc: "Endpoint nativo Anthropic Claude (/v1/messages)"
  },
  {
    id: "openai",
    label: "OpenAI-compatible API",
    tag: "v1",
    tagColor: "#3b82f6",
    url: "https://api.nexusmind.digital/v1",
    desc: "OpenAI, Codex, Grok, NIM (/v1/chat/completions)"
  },
  {
    id: "responses",
    label: "Responses API",
    tag: "Streaming",
    tagColor: "#8b5cf6",
    url: "https://api.nexusmind.digital/responses",
    desc: "OpenAI Responses API e WebSockets"
  },
  {
    id: "gemini",
    label: "Gemini Native API",
    tag: "v1beta",
    tagColor: "var(--accent-9)",
    url: vs,
    desc: "Google GenAI SDK nativo (/v1beta/models)"
  },
  {
    id: "antigravity",
    label: "Antigravity Bridge",
    tag: "Contingência",
    tagColor: "#f59e0b",
    url: "https://api.nexusmind.digital/antigravity",
    desc: "Bridge Vertex AI de alta performance para Claude e Gemini"
  }
];
function Zd(t) {
  var p, g, f;
  const a = t.react, e = a.createElement;
  Dd(t);
  function n({ isSettingsCard: b = !1 }) {
    const [v, w] = a.useState(() => {
      try {
        return localStorage.removeItem("nexusmind_mcp_token"), localStorage.getItem("nexusmind_connected") === "false" ? "" : "connected";
      } catch {
        return "connected";
      }
    }), [C, h] = a.useState(() => {
      try {
        return localStorage.getItem("nexusmind_connected") !== "false";
      } catch {
        return !0;
      }
    }), [M, N] = a.useState(
      () => $o("/user/profile", "user_profile")
    ), [k, x] = a.useState(
      () => $o("/usage/dashboard/stats", "dashboard_stats")
    ), [y, A] = a.useState(null), S = M.data;
    k.data;
    const [E, L] = a.useState(!1), [U, R] = a.useState(""), [z, O] = a.useState(""), [P, te] = a.useState(() => {
      try {
        const B = localStorage.getItem("nexusmind_cached_models");
        return B ? JSON.parse(B) : [];
      } catch {
        return [];
      }
    }), [j, K] = a.useState(() => {
      try {
        const B = localStorage.getItem("nexusmind_disabled_models");
        return B ? JSON.parse(B) : [];
      } catch {
        return [];
      }
    }), [V, D] = a.useState({}), [Se, pe] = a.useState({}), [ye, Te] = a.useState(Fl), [se, F] = a.useState(null), H = a.useMemo(() => mo(t), [t]), Y = a.useMemo(() => Gl(), []), [G, ce] = a.useState(!1), [Q, de] = a.useState(() => Gt()), [I, X] = a.useState(() => Ya()), [be, Pe] = a.useState(() => Nt()), [Ne, J] = a.useState(() => pa()), [q, ge] = a.useState(() => Ea()), [Me, $] = a.useState({}), [Le, $e] = a.useState(0), [Be, T] = a.useState({});
    a.useRef(/* @__PURE__ */ new Set());
    const oe = a.useMemo(
      () => Wc(t),
      []
    ), ue = a.useMemo(
      () => Ec(t),
      []
    ), [re, he] = a.useState(() => ({
      status: "empty",
      data: Bd(),
      fetched_at: null,
      source: "none",
      route: "/groups/available"
    })), xe = a.useMemo(
      () => Array.isArray(re.data) && re.data.length > 0 ? re.data : ks(),
      [re.data]
    ), Z = a.useMemo(() => ws(xe), [xe]), Ie = a.useMemo(() => xe.some((B) => B.isOfflineFallback), [xe]), je = a.useMemo(
      () => Ui(t, Z),
      [Z]
    ), He = a.useMemo(
      () => dc(t),
      []
    ), Re = a.useMemo(
      () => _l(t, Z),
      [Z]
    ), Bt = a.useMemo(
      () => sc(t, Z),
      [Z]
    ), Ve = a.useMemo(
      () => Hl(a),
      []
    ), yn = a.useMemo(
      () => Ac(t),
      []
    ), vn = a.useMemo(
      () => Td(t),
      []
    ), bn = a.useMemo(
      () => yd(t),
      []
    );
    a.useEffect(() => {
      C && on(t).then((B) => {
        if (B && typeof B == "object") {
          const ee = Object.keys(B.open_circuits || {}).length + Object.keys(B.open_provider_circuits || {}).length;
          F({
            ok: !!B.online,
            status: B.online ? "online" : "offline",
            openCircuits: ee
          });
        }
      }).catch(() => {
      });
    }, [C]), a.useEffect(() => {
      Ut(t).then((B) => {
        $(B.byModel), $e(B.sampleSize);
      }).catch(() => {
      });
    }, [P.length]), a.useEffect(() => {
      if (!C || ye !== "agents") return;
      let B = !1;
      return (async () => {
        const ee = v && v !== "connected" ? v : await _a(t).catch(() => null) || "";
        if (!ee || B) return;
        const W = await bl(t, { token: ee });
        !B && W && typeof W == "object" && T(W);
      })().catch(() => {
      }), () => {
        B = !0;
      };
    }, [C, v, ye]);
    const Rt = a.useMemo(() => Wt({
      catalogModels: P,
      groups: Z,
      usageByModel: Me,
      usageSampleSize: Le,
      liveProbes: V,
      disabledModels: j,
      tier: "geral",
      policy: Kt(),
      vipPolicy: Q,
      qualityBench: Ne,
      quarantines: be
    }), [P, Z, Me, Le, V, j, Q, Ne, be]), Zt = (B) => {
      de(B), Ga(t, B, j);
    };
    a.useEffect(() => {
      Ga(t, Q, j);
    }, [j]);
    const ya = (B, ee) => {
      const W = jn(Q, B, ee);
      if (Zt(W), ee !== "blocked" && j.includes(B)) {
        const le = j.filter((me) => me !== B);
        K(le);
        try {
          localStorage.setItem("nexusmind_disabled_models", JSON.stringify(le));
        } catch {
        }
      }
      Ae({
        type: "info",
        text: ee === "vip" ? `${B} travado como VIP (exclusivo Iris e Conselho).` : ee === "blocked" ? `${B} bloqueado para roteamento automático.` : `${B} liberado no pool Auto dos agentes.`
      });
    }, nt = () => {
      const B = zr(Q, P);
      Zt(B), Ae({
        type: "success",
        text: "Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + frontier reservados para Iris e Conselho."
      });
    }, ea = (B) => {
      const ee = Gn(Q, B);
      Zt(ee);
    }, va = async (B, ee, W = "manual") => {
      const le = await an(t, Z, {
        agentKeyOrName: B,
        errorText: ee,
        trigger: W,
        rankingSnapshot: Rt,
        vipPolicy: Q,
        qualityBench: Ne,
        disabledModels: j,
        wakeAfter: I.wakeOnFailover,
        notify: I.notifyOnFailover
      });
      Pe(Nt()), ge(Ea()), Ae({
        type: le.applied ? "success" : "error",
        text: le.applied ? `Failover: ${le.agentName} (${le.fromModel || "anterior"} → ${le.toModel})` : le.note || `Não foi possível trocar ${le.agentName}.`
      });
    };
    a.useEffect(() => {
      const B = (ee) => {
        const W = ee == null ? void 0 : ee.detail;
        Pe(Nt()), ge(Ea()), W != null && W.applied && (W != null && W.agentName) && Ae({
          type: "success",
          text: `Autopiloto: ${W.agentName} (${W.fromModel || "anterior"} → ${W.toModel})`
        });
      };
      try {
        typeof window < "u" && window.addEventListener && window.addEventListener("nexusmind.failover.completed", B);
      } catch {
      }
      return () => {
        try {
          typeof window < "u" && window.removeEventListener && window.removeEventListener("nexusmind.failover.completed", B);
        } catch {
        }
      };
    }, []);
    const xn = a.useMemo(() => {
      var B, ee;
      try {
        const W = ((ee = (B = t == null ? void 0 : t.agents) == null ? void 0 : B.snapshot) == null ? void 0 : ee.call(B)) || {}, le = /* @__PURE__ */ new Set();
        for (const me of [W.agents, W.running])
          if (Array.isArray(me))
            for (const fe of me) fe != null && fe.key && le.add(String(fe.key));
        return le.size;
      } catch {
        return 0;
      }
    }, [ye, P.length]), [ot, yo] = a.useState("all"), [At, Ra] = a.useState("all"), [ba, kn] = a.useState(!1), [Tt, vo] = a.useState(!1), [ta, wn] = a.useState(""), [_, ae] = a.useState(15), [ie, ve] = a.useState(1), [_e, we] = a.useState(!1), [Ge, aa] = a.useState(!1), [na, Ae] = a.useState(null), [bo, Da] = a.useState(() => {
      try {
        return localStorage.getItem("nexusmind_last_sync_time") || "";
      } catch {
        return "";
      }
    }), [jd, Gd] = a.useState(null), qa = async (B) => {
      var fe, Oe, Qe, De;
      let ee = B.trim();
      if (!ee || ee === "connected") return;
      const W = Ct(t), le = await nn(t).catch(() => ({})), me = async (Ee) => {
        if (Mt(Ee)) {
          const rt = Xt(t, {
            getToken: async () => await W.getAccessToken() || Ee,
            sessionManager: W,
            userAgent: "BuzzDesktop/2.3"
          }), [ka, Cn, ja] = await Promise.all([
            rt.getProfile(),
            rt.getDashboard(),
            _r(t, {
              getToken: async () => await W.getAccessToken() || Ee,
              localKeys: le,
              preferMcp: !0
            })
          ]);
          return { profRes: ka, dashRes: Cn, groupsRes: ja };
        }
        const Ue = ha(t, {
          getToken: () => Ee,
          userAgent: "BuzzDesktop/2.3"
        }), [ke, Fe, Ke] = await Promise.all([
          Ue.getUserProfile(),
          Ue.getDashboardStats(),
          _r(t, {
            getToken: () => Ee,
            localKeys: le
          })
        ]);
        return { profRes: ke, dashRes: Fe, groupsRes: Ke };
      };
      try {
        let { profRes: Ee, dashRes: Ue, groupsRes: ke } = await me(ee);
        if (Mt(ee)) {
          const Fe = await W.getAccessToken().catch(() => null);
          Fe && Fe !== ee && w(Fe);
        } else if (((fe = Ee.error) == null ? void 0 : fe.http_status) === 401 || ((Oe = Ue.error) == null ? void 0 : Oe.http_status) === 401 || ((Qe = ke.error) == null ? void 0 : Qe.http_status) === 401) {
          const Ke = await m(!0).catch(() => null);
          if (Ke && Ke !== ee) {
            ee = Ke, w(Ke);
            const rt = await me(ee);
            Ee = rt.profRes, Ue = rt.dashRes, ke = rt.groupsRes;
          }
        }
        if (N(Ee), x(Ue), he(ke), Array.isArray(ke.data) && ke.data.length > 0 && Rd(ke.data), Ee.status === "live" && Ee.data) {
          const Fe = {
            ...typeof Ee.data.id == "number" ? { id: Ee.data.id } : {},
            ...Ee.data.username ? { username: Ee.data.username } : {},
            ...Ee.data.email ? { email: Ee.data.email } : {}
          };
          (Fe.username || Fe.email || Fe.id !== void 0) && (A((Ke) => ({ ...Ke || {}, ...Fe })), W.saveAccountIdentity(Ee.data).catch(() => {
          }));
        }
        if (W.getState().expired && Ae({
          type: "error",
          text: Vt
        }), Ue.status === "live" && Ue.data)
          try {
            (De = t.host) != null && De.writeFile && t.host.writeFile(
              "~/.buzz/.scratch/nm_dashboard_live.json",
              JSON.stringify(
                {
                  fetched_at: Ue.fetched_at || (/* @__PURE__ */ new Date()).toISOString(),
                  ...Ue.data
                },
                null,
                2
              )
            );
          } catch {
          }
      } catch (Ee) {
        const Ue = Ee != null && Ee.message ? String(Ee.message) : "falha inesperada ao consultar telemetria";
        N(
          (ke) => ke.data && ke.fetched_at ? { ...ke, status: "stale", error: { http_status: null, message: Ue } } : { status: "error", data: null, fetched_at: null, source: "none", route: "/user/profile", error: { http_status: null, message: Ue } }
        ), x(
          (ke) => ke.data && ke.fetched_at ? { ...ke, status: "stale", error: { http_status: null, message: Ue } } : { status: "error", data: null, fetched_at: null, source: "none", route: "/usage/dashboard/stats", error: { http_status: null, message: Ue } }
        );
      }
    };
    a.useEffect(() => {
      if (!C) return;
      P.length === 0 && Ua();
      const B = Ct(t);
      let ee = !1;
      return (async () => {
        const W = await B.getSavedAccount().catch(() => null);
        !ee && W && A(W);
        const le = await B.getAccessTokenResult().catch(() => null);
        if (ee) return;
        if (le != null && le.account && A(le.account), le != null && le.expired) {
          Ae({ type: "error", text: Vt });
          return;
        }
        const me = (le == null ? void 0 : le.token) || (v && v !== "connected" ? v : null);
        me && (w(me), qa(me));
      })().catch(() => {
      }), () => {
        ee = !0;
      };
    }, [C]);
    const _s = async () => {
      L(!0), Ae({
        type: "info",
        text: "Iniciando processo de autorização PKCE seguro..."
      });
      try {
        t.host && t.host.spawn && (await t.host.spawn("python", {
          args: [`
import os, sys, subprocess
script_path = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/mcp_auth.py")
subprocess.run([sys.executable, script_path])
`],
          onStdout: (W) => {
            const le = W.split(`
`);
            for (const me of le)
              if (me.trim())
                try {
                  const fe = JSON.parse(me.trim());
                  fe.type === "auth_url_ready" && fe.auth_url ? (R(fe.auth_url), Ae({
                    type: "info",
                    text: "Navegador aberto! Complete o login no NexusMind para conectar."
                  })) : fe.type === "authorized" && fe.token && (w(fe.token), Ct(t).syncAuthorizedSession({
                    access_token: fe.token,
                    source: "oauth_pkce"
                  }), localStorage.setItem("nexusmind_connected", "true"), h(!0), L(!1), Ae({
                    type: "success",
                    text: "Autenticação NexusMind concluída com sucesso! Cockpit conectado."
                  }), qa(fe.token));
                } catch {
                }
          }
        })).exited.then(async (W) => {
          if (L(!1), W === 0)
            try {
              const le = Ct(t);
              le.reset();
              const me = await le.getAccessTokenResult();
              if (me.account && A(me.account), me.token) {
                w(me.token);
                try {
                  localStorage.removeItem("nexusmind_mcp_token");
                } catch {
                }
                localStorage.setItem("nexusmind_connected", "true"), h(!0), qa(me.token);
              }
            } catch {
            }
        });
      } catch (B) {
        L(!1), Ae({
          type: "error",
          text: `Falha ao iniciar autenticação: ${B.message}`
        });
      }
    }, Cs = async () => {
      const B = U || "https://nexusmind.digital/oauth/mcp/authorize";
      if (/^https?:\/\//i.test(B))
        try {
          t.host && t.host.spawn && await t.host.spawn("open", { args: [B] });
        } catch {
          window.open(B, "_blank");
        }
    }, Ns = async () => {
      const B = U || "https://nexusmind.digital/oauth/mcp/authorize";
      try {
        await navigator.clipboard.writeText(B), Ae({
          type: "success",
          text: "Link copiado para a área de transferência!"
        });
      } catch {
        Ae({
          type: "info",
          text: `Copie manualmente: ${B}`
        });
      }
    }, Ms = async () => {
      const B = z.trim();
      if (!B) {
        Ae({
          type: "error",
          text: "Por favor, insira sua API Key ou Token NexusMind."
        });
        return;
      }
      w(B), await Ct(t).syncAuthorizedSession({
        access_token: B,
        source: "manual_key"
      }), localStorage.setItem("nexusmind_connected", "true"), h(!0), qa(B), Ae({
        type: "success",
        text: "Chave vinculada com sucesso e salva em sessão privada (0600)! Cockpit conectado."
      }), P.length === 0 && Ua();
    }, As = () => {
      el(t), w(""), A(null), h(!1);
      try {
        localStorage.setItem("nexusmind_connected", "false"), localStorage.removeItem("nexusmind_mcp_token");
      } catch {
      }
      Ae({
        type: "info",
        text: "Desconectado do NexusMind Gateway."
      });
    }, Ua = async () => {
      we(!0);
      const B = await nn(t).catch(() => ({})), ee = [];
      for (const W of xe) {
        const le = W.defaultKey || B[W.id] || await jt(t, W.id);
        le && ee.push({
          gid: W.id,
          key: le,
          baseUrl: `${tt}/models`
        });
      }
      Ae({
        type: "info",
        text: `Consultando catálogo de modelos em tempo real nos ${ee.length} grupos ativos da conta...`
      });
      try {
        const W = /* @__PURE__ */ new Map(), le = ee.map(async ({ gid: fe, key: Oe, baseUrl: Qe }) => {
          try {
            const De = await t.host.request({
              url: Qe,
              method: "GET",
              headers: {
                Authorization: `Bearer ${Oe}`,
                "User-Agent": "BuzzDesktop/2.3"
              },
              timeoutMs: 14e3
            });
            if (De.status === 200) {
              const Ue = JSON.parse(De.body).data || [];
              for (const ke of Ue) {
                const Fe = ke.id;
                if (Fe)
                  if (!W.has(Fe))
                    W.set(Fe, {
                      ...ke,
                      groups: [fe],
                      primaryGroup: fe
                    });
                  else {
                    const Ke = W.get(Fe);
                    Ke.groups.includes(fe) || Ke.groups.push(fe);
                  }
              }
            }
          } catch (De) {
            console.warn(`Erro ao puxar grupo ${fe}:`, De);
          }
        });
        await Promise.all(le);
        const me = Array.from(W.values()).sort(
          (fe, Oe) => (fe.id || "").localeCompare(Oe.id || "")
        );
        if (me.length > 0)
          te(me), localStorage.setItem("nexusmind_cached_models", JSON.stringify(me)), Ae({
            type: "success",
            text: `${me.length} modelos recuperados dos ${ee.length} grupos ativos da conta com sucesso!`
          });
        else
          throw new Error("Nenhum modelo foi retornado pelos provedores ativos.");
      } catch (W) {
        Ae({
          type: "error",
          text: `Erro ao buscar modelos do NexusMind: ${W.message}`
        });
      } finally {
        we(!1);
      }
    }, xo = (B) => {
      var le, me;
      if (ot !== "all" && ot in Z && B.includes(ot))
        return ot;
      const ee = B.find((fe) => {
        var Oe;
        return (Oe = Z[fe]) == null ? void 0 : Oe.enabled;
      });
      if (ee) return ee;
      const W = B.find((fe) => fe in Z);
      return W || ((le = xe.find((fe) => fe.enabled)) == null ? void 0 : le.id) || ((me = xe[0]) == null ? void 0 : me.id) || "nexusmind_openai";
    }, Sn = async (B) => {
      var Ue;
      if (lo(B)) {
        D((Fe) => ({
          ...Fe,
          [B]: { status: "testing" }
        }));
        const ke = await Mr(t, B);
        ke.ok ? D((Fe) => ({
          ...Fe,
          [B]: { status: "ok", latency: ke.latencyMs }
        })) : D((Fe) => ({
          ...Fe,
          [B]: {
            status: "error",
            errorMsg: ke.error || `HTTP ${ke.status || "ERR"}`,
            latency: ke.latencyMs
          }
        }));
        return;
      }
      const ee = P.find((ke) => ke.id === B), W = Lt(ee || B, Z), le = xo(W), me = Z[le], fe = (me == null ? void 0 : me.defaultKey) || await jt(t, le), Oe = (me == null ? void 0 : me.platformKey) === "anthropic" || le === "nexusmind_anthropic", Qe = Oe ? `${Jt}/v1/messages` : `${tt}/chat/completions`, De = Oe ? {
        "x-api-key": fe,
        Authorization: `Bearer ${fe}`,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
        "User-Agent": "BuzzDesktop/2.3"
      } : {
        Authorization: `Bearer ${fe}`,
        "Content-Type": "application/json",
        "User-Agent": "BuzzDesktop/2.3"
      };
      D((ke) => ({
        ...ke,
        [B]: { status: "testing" }
      }));
      const Ee = Date.now();
      try {
        const ke = await t.host.request({
          url: Qe,
          method: "POST",
          headers: De,
          body: JSON.stringify({
            model: B,
            messages: [{ role: "user", content: "oi" }],
            max_tokens: Oe ? 16 : 5
          }),
          timeoutMs: 14e3
        }), Fe = Date.now() - Ee;
        if (ke.status === 200)
          D((Ke) => ({
            ...Ke,
            [B]: { status: "ok", latency: Fe }
          }));
        else {
          let Ke = `Status ${ke.status}`;
          try {
            const rt = JSON.parse(ke.body), ka = ((Ue = rt.error) == null ? void 0 : Ue.message) || rt.message;
            ka && (Ke = `HTTP ${ke.status}: ${ka}`);
          } catch {
          }
          D((rt) => ({
            ...rt,
            [B]: { status: "error", errorMsg: Ke, latency: Fe }
          }));
        }
      } catch (ke) {
        const Fe = Date.now() - Ee;
        D((Ke) => ({
          ...Ke,
          [B]: { status: "error", errorMsg: ke.message, latency: Fe }
        }));
      }
    }, ko = async (B) => {
      const ee = P.find((fe) => fe.id === B), W = Lt(ee || B, Z), le = xo(W);
      pe((fe) => ({
        ...fe,
        [B]: { status: "testing" }
      }));
      const me = await Ws(t, B, le);
      if (me.ok && me.evalApproved) {
        pe((Oe) => ({
          ...Oe,
          [B]: {
            status: "approved",
            score: me.evalScore,
            latencyMs: me.latencyMs,
            qualifiedTiers: me.qualifiedTiers,
            error: null
          }
        })), D((Oe) => ({
          ...Oe,
          [B]: { status: "ok", latency: me.latencyMs ?? void 0 }
        }));
        const fe = me.qualifiedTiers.length > 0 ? ` Entrou nos Tiers: ${me.qualifiedTiers.join(", ")}.` : " Aprovado no catálogo de Tiers (pronto para uso no Roteador Local).";
        Ae({
          type: "success",
          text: `${B} qualificado com ${me.evalScore} pts (${me.latencyMs ?? "-"}ms).${fe}`
        });
      } else {
        const fe = me.error || (me.online ? me.toolCallOk ? `score ${me.evalScore} < 70` : "falhou em tool-calling/schema" : "offline");
        pe((Oe) => ({
          ...Oe,
          [B]: {
            status: "rejected",
            score: me.evalScore,
            latencyMs: me.latencyMs,
            qualifiedTiers: [],
            error: fe
          }
        })), me.online || D((Oe) => ({
          ...Oe,
          [B]: { status: "error", errorMsg: fe, latency: me.latencyMs ?? void 0 }
        })), Ae({
          type: "error",
          text: `${B} não qualificado para Tier: ${fe}.`
        });
      }
    }, Ts = async (B) => {
      const ee = Array.isArray(B) ? B.filter((W) => W && !j.includes(W)) : So.filter((W) => !j.includes(W.id)).map((W) => W.id);
      if (ee.length !== 0) {
        Ae({
          type: "info",
          text: `Rodando teste de qualificação de Tier (Tool-Calling + Schema) em ${ee.length} modelo(s) visíveis...`
        });
        for (const W of ee)
          await ko(W);
        Ae({
          type: "success",
          text: `Qualificação concluída para os ${ee.length} modelos visíveis. Escadas de Tier atualizadas.`
        });
      }
    }, Es = async (B) => {
      const ee = Array.isArray(B) ? B.filter((W) => W && !j.includes(W)) : So.filter((W) => !j.includes(W.id)).map((W) => W.id);
      if (ee.length !== 0) {
        Ae({
          type: "info",
          text: `Executando healthcheck em lote para ${ee.length} modelos visíveis...`
        });
        for (const W of ee)
          await Sn(W);
        Ae({
          type: "success",
          text: "Healthcheck concluído para os modelos visíveis."
        });
      }
    }, zs = () => {
      const B = Object.entries(V).filter(([W, le]) => le.status === "error").map(([W]) => W);
      if (B.length === 0) {
        Ae({
          type: "info",
          text: "Nenhum modelo com erro identificado nos testes recentes."
        });
        return;
      }
      const ee = Array.from(/* @__PURE__ */ new Set([...j, ...B]));
      K(ee), localStorage.setItem("nexusmind_disabled_models", JSON.stringify(ee)), Ae({
        type: "success",
        text: `${B.length} modelo(s) indisponível(is) foram desativados do catálogo local.`
      });
    }, Ps = (B) => {
      let ee;
      j.includes(B) ? ee = j.filter((W) => W !== B) : ee = [...j, B], K(ee), localStorage.setItem("nexusmind_disabled_models", JSON.stringify(ee));
    }, Ls = (B) => {
      const ee = new Set(
        Array.isArray(B) ? B.filter(Boolean) : xa.map((le) => le.id)
      );
      if (ee.size === 0) return;
      const W = j.filter((le) => !ee.has(le));
      K(W), localStorage.setItem("nexusmind_disabled_models", JSON.stringify(W)), Ae({ type: "success", text: `${ee.size} modelo(s) filtrado(s) ativados em massa.` });
    }, Is = (B) => {
      const ee = (Array.isArray(B) ? B : xa.map((le) => le.id)).filter(Boolean);
      if (ee.length === 0) return;
      const W = Array.from(/* @__PURE__ */ new Set([...j, ...ee]));
      K(W), localStorage.setItem("nexusmind_disabled_models", JSON.stringify(W)), Ae({ type: "info", text: `${ee.length} modelo(s) filtrado(s) desativados em massa.` });
    }, Fs = () => {
      const B = P.map((W) => W.id).filter((W) => {
        const le = String(W || "").toLowerCase();
        return le.includes(":free") || le.includes("-free") || le.endsWith("free");
      });
      if (B.length === 0) return;
      const ee = Array.from(/* @__PURE__ */ new Set([...j, ...B]));
      K(ee), localStorage.setItem("nexusmind_disabled_models", JSON.stringify(ee)), Ae({ type: "info", text: `${B.length} modelo(s) :free desativados em massa.` });
    }, wo = async () => {
      var B, ee, W, le;
      aa(!0), Ae({
        type: "info",
        text: "Sincronizando grupos dinâmicos e modelos validados com Goose e Pi..."
      });
      try {
        const me = await nn(t).catch(() => ({})), fe = Object.values(Fd(xe)), Oe = {};
        for (const Ce of xe)
          Oe[Ce.id] = Ce.defaultKey || me[Ce.id] || await jt(t, Ce.id);
        Oe.nexusmind_openai && !fe.some((Ce) => Ce.id === "nexusmind_responses") && (fe.push({
          id: "nexusmind_responses",
          groupName: "NexusMind Responses",
          engine: "openai",
          api_key_env: "OPENAI_API_KEY",
          base_url: `${Jt}/responses`,
          display_name: "NexusMind Responses",
          description: "OpenAI Responses API e WebSocket streaming via NexusMind",
          default_ctx: 131072,
          default_out: 8192,
          default_model: "gpt-5",
          pi_api: "openai-compatible",
          pi_baseUrl: `${Jt}/responses`,
          platform: "openai",
          rate_multiplier: 1,
          enabled: !0
        }), Oe.nexusmind_responses = Oe.nexusmind_openai);
        const Qe = /* @__PURE__ */ new Set(), De = /* @__PURE__ */ new Set();
        if (typeof ((B = t == null ? void 0 : t.host) == null ? void 0 : B.readFile) == "function")
          for (const Ce of [
            "~/.buzz/.scratch/model-control-plane.json",
            "/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"
          ])
            try {
              const qe = await t.host.readFile(Ce);
              if (!qe) continue;
              const Ze = typeof qe == "string" ? qe : new TextDecoder().decode(qe), Et = JSON.parse(Ze);
              if (Array.isArray(Et == null ? void 0 : Et.models)) {
                for (const xt of Et.models) {
                  const wa = String((xt == null ? void 0 : xt.model) || "").trim().toLowerCase();
                  wa && (xt.policyState === "blocked" || xt.online === !1 ? De.add(wa) : xt.evalApproved && xt.online && Qe.add(wa));
                }
                break;
              }
            } catch {
            }
        const Ee = new Set(Qe), Ue = new Set(De);
        for (const [Ce, qe] of Object.entries(Ne || {})) {
          const Ze = String(Ce || "").trim().toLowerCase();
          Ze && (qe != null && qe.online && (qe != null && qe.toolCallOk) ? Ee.add(Ze) : qe && (!qe.online || qe.toolCallOk === !1) && Ue.add(Ze));
        }
        for (const [Ce, qe] of Object.entries(V || {})) {
          const Ze = String(Ce || "").trim().toLowerCase();
          Ze && ((qe == null ? void 0 : qe.status) === "ok" ? Ee.add(Ze) : (qe == null ? void 0 : qe.status) === "error" && Ue.add(Ze));
        }
        const ke = {};
        for (const Ce of fe)
          ke[Ce.id] = [];
        const Fe = /* @__PURE__ */ new Set();
        for (const Ce of P) Ce != null && Ce.id && Fe.add(String(Ce.id));
        for (const Ce of Object.keys(Ne || {})) Fe.add(Ce);
        for (const Ce of Object.keys(V || {})) Fe.add(Ce);
        for (const Ce of Qe) {
          const qe = ((ee = P.find((Ze) => String((Ze == null ? void 0 : Ze.id) || "").toLowerCase() === Ce)) == null ? void 0 : ee.id) || Ce;
          Fe.add(qe);
        }
        for (const Ce of Fe) {
          if (!Ce || j.includes(Ce) || at(Ce)) continue;
          const qe = Ce.toLowerCase();
          if (Ue.has(qe)) continue;
          const Ze = P.find((kt) => (kt == null ? void 0 : kt.id) === Ce) || { id: Ce }, Et = Lt(Ze, Z), xt = Et[0];
          if (ua(Ce, xt, Q, j) === "blocked") continue;
          const wa = Et.some((kt) => {
            var No;
            return ((No = Z[kt]) == null ? void 0 : No.platformKey) === "gemini";
          });
          if (!(Ee.size > 0 && !Ee.has(qe) && !wa))
            for (const kt of Et)
              ke[kt] && !ke[kt].includes(Ce) && ke[kt].push(Ce);
        }
        for (const Ce of fe)
          (!ke[Ce.id] || ke[Ce.id].length === 0) && (ke[Ce.id] = [Ce.default_model]);
        let Ke = { byModel: {}, sampleSize: 0 };
        try {
          Ke = await Ut(t);
        } catch {
        }
        const rt = Od({
          groupModelsMap: ke,
          groups: Z,
          catalogModels: P,
          usageByModel: Ke.byModel,
          usageSampleSize: Ke.sampleSize,
          liveProbes: V,
          limit: oo
        }), Cn = `
import os, sys, json
payload = json.loads(${JSON.stringify(JSON.stringify({
          effectiveKeys: Oe,
          providers: fe,
          groupModels: ke,
          gooseModels: rt
        }))})
scripts_dir = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts")
if os.path.isdir(scripts_dir) and scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)
import sync_providers
res = sync_providers.sync_from_payload(payload, update_keychain=True)
print("SYNC_SUCCESS", json.dumps(res))
`;
        t.host && t.host.spawn && (await (await t.host.spawn("python", {
          args: [Cn]
        })).exited, await Nr(t).catch(() => {
        }));
        const ja = (/* @__PURE__ */ new Date()).toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit"
        });
        Da(ja), localStorage.setItem("nexusmind_last_sync_time", ja);
        const _o = P.filter((Ce) => !j.includes(Ce.id)).length, Co = Object.values(rt).reduce((Ce, qe) => Ce + qe.length, 0);
        Ae({
          type: "success",
          text: `Sincronização concluída (${fe.length} provedores)! Goose: ${Co} modelos (top ${oo} por provedor). Pi: ${_o} ativos (${j.length} desativados expurgados).`
        });
        try {
          (le = (W = t == null ? void 0 : t.notifications) == null ? void 0 : W.notify) == null || le.call(W, {
            title: "NexusMind Gateway",
            body: `Sincronizado (${fe.length} provedores): ${Co} modelos no Goose e ${_o} ativos no Pi.`
          });
        } catch {
        }
      } catch (me) {
        Ae({
          type: "error",
          text: `Erro ao sincronizar com Buzz: ${me.message}`
        });
      } finally {
        aa(!1);
      }
    };
    a.useMemo(() => {
      const B = { all: P.length };
      for (const ee of xe)
        B[ee.id] = 0;
      for (const ee of P) {
        const W = Lt(ee, Z);
        for (const le of W)
          B[le] = (B[le] ?? 0) + 1;
      }
      return B;
    }, [P, xe, Z]), a.useMemo(() => {
      const B = P.filter((fe) => !(ot !== "all" && !Lt(fe).includes(ot)));
      let ee = 0, W = 0, le = 0, me = 0;
      for (const fe of B) {
        const Oe = fe.id || "";
        j.includes(Oe) ? W++ : ee++;
        const Qe = V[Oe];
        (Qe == null ? void 0 : Qe.status) === "ok" ? le++ : (Qe == null ? void 0 : Qe.status) === "error" && me++;
      }
      return { all: B.length, active: ee, disabled: W, online: le, error: me };
    }, [P, ot, j, V]);
    const xa = a.useMemo(() => P.filter((B) => {
      var fe;
      const ee = B.id || "", W = ee.toLowerCase();
      if (ot !== "all" && !Lt(B).includes(ot))
        return !1;
      const le = j.includes(ee), me = (fe = V[ee]) == null ? void 0 : fe.status;
      return !(At === "active" && le || At === "disabled" && !le || At === "online" && me !== "ok" || At === "error" && me !== "error" || ba && !W.includes(":free") && !W.includes("free") || Tt && !W.includes("reasoning") && !W.includes("think") && !W.includes("r1") && !W.includes("luna") || ta.trim() && !W.includes(ta.trim().toLowerCase()));
    }), [P, ot, At, j, V, ba, Tt, ta]), _n = _ === 0 ? 1 : Math.max(1, Math.ceil(xa.length / (_ || 15)));
    a.useEffect(() => {
      ie > _n && ve(_n);
    }, [_n, ie]);
    const So = _ === 0 ? xa : xa.slice((ie - 1) * _, ie * _);
    if (b) {
      const B = () => {
        var ee, W;
        try {
          if ((ee = t.navigation) != null && ee.open) {
            t.navigation.open({
              version: 1,
              kind: "page",
              pluginId: "digital.nexusmind.buzz",
              pageId: "nexusmind"
            });
            return;
          }
          if ((W = t.navigation) != null && W.navigate) {
            t.navigation.navigate("nexusmind");
            return;
          }
        } catch {
        }
        window.location.hash = "#/nexusmind";
      };
      return e(
        "div",
        {
          "data-nexusmind-root": "true",
          className: "nm-card-pad",
          style: { display: "flex", flexDirection: "column", gap: "12px" }
        },
        e("style", { "data-nexusmind-theme": "true" }, Sr),
        e(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              flexWrap: "wrap"
            }
          },
          e(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "10px" } },
            e("div", { className: "nm-brand-icon", style: { width: "32px", height: "32px" } }, la.dashboard({ h: e, width: 16, height: 16 })),
            e(
              "div",
              null,
              e(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "6px" } },
                e("span", { style: { fontWeight: "600", fontSize: "13px", color: "var(--nm-fg)" } }, "NexusMind Gateway"),
                e("span", { className: "nm-pill", "data-tone": "accent", style: { fontSize: "10px" } }, "v2.8")
              ),
              e(
                "div",
                { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
                `${jo(S, y)} · ${S && typeof S.balance == "number" ? `$${S.balance.toFixed(2)}${M.status === "stale" ? ` (${Oo(M)})` : ""}` : Oo(M)} · ${P.length} modelos`
              )
            )
          ),
          e(
            "button",
            { type: "button", className: "nm-btn", onClick: B },
            "Abrir Cockpit ↗"
          )
        ),
        e(
          "div",
          { style: { display: "flex", gap: "8px", flexWrap: "wrap" } },
          e(
            "button",
            { type: "button", className: "nm-btn", onClick: Ua, disabled: _e },
            _e ? "Puxando..." : "Puxar Modelos"
          ),
          e(
            "button",
            { type: "button", className: "nm-btn", "data-variant": "primary", onClick: wo, disabled: Ge },
            Ge ? "Sincronizando..." : "Sincronizar no Buzz"
          )
        )
      );
    }
    const Os = () => e(
      "div",
      {
        style: {
          maxWidth: "520px",
          margin: "48px auto",
          backgroundColor: "var(--bg-panel, #1a1a1a)",
          border: "1px solid var(--border-primary, #2e2e2e)",
          borderRadius: "12px",
          padding: "28px 32px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center"
        }
      },
      e(
        "div",
        {
          style: {
            width: "44px",
            height: "44px",
            borderRadius: "10px",
            backgroundColor: "var(--affordance-subtle, #282828)",
            border: "1px solid var(--border-primary, #333333)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--text-primary, #ffffff)",
            marginBottom: "14px"
          }
        },
        la.plug({ h: e, width: 22, height: 22 })
      ),
      e(
        "h1",
        { style: { fontSize: "18px", fontWeight: "600", margin: "0 0 6px", color: "var(--text-primary, #ffffff)" } },
        "NexusMind Gateway"
      ),
      e(
        "p",
        {
          style: {
            fontSize: "13px",
            color: "var(--text-tertiary, #a4a4a4)",
            lineHeight: "1.5",
            margin: "0 0 22px"
          }
        },
        "Conecte sua conta NexusMind para sincronizar modelos OpenAI, Anthropic Claude, Google Gemini e xAI Grok com os agentes do Buzz Desktop."
      ),
      e(
        "button",
        {
          type: "button",
          className: "nm-btn",
          "data-variant": "primary",
          onClick: _s,
          disabled: E,
          style: { width: "100%", padding: "10px 18px", fontSize: "13px", marginBottom: "10px" }
        },
        la.plug({ h: e, width: 15, height: 15 }),
        E ? "Aguardando no Navegador..." : "Conectar via OAuth / MCP"
      ),
      e(
        "div",
        { style: { display: "flex", gap: "8px", width: "100%", marginBottom: "20px" } },
        e(
          "button",
          {
            onClick: Cs,
            style: {
              flex: "1",
              borderRadius: "6px",
              padding: "8px 12px",
              backgroundColor: "var(--affordance-subtle, #232323)",
              color: "var(--text-primary, #ffffff)",
              border: "1px solid var(--border-primary, #333333)",
              cursor: "pointer",
              fontSize: "12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px"
            }
          },
          la.external({ h: e, width: 13, height: 13 }),
          "Abrir no Navegador"
        ),
        e(
          "button",
          {
            onClick: Ns,
            style: {
              flex: "1",
              borderRadius: "6px",
              padding: "8px 12px",
              backgroundColor: "var(--affordance-subtle, #232323)",
              color: "var(--text-primary, #ffffff)",
              border: "1px solid var(--border-primary, #333333)",
              cursor: "pointer",
              fontSize: "12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px"
            }
          },
          la.copy({ h: e, width: 13, height: 13 }),
          "Copiar Link"
        )
      ),
      e(
        "div",
        {
          style: {
            width: "100%",
            height: "1px",
            backgroundColor: "var(--border-primary, #2e2e2e)",
            marginBottom: "16px"
          }
        }
      ),
      e(
        "div",
        { style: { width: "100%", textAlign: "left" } },
        e(
          "label",
          { style: { fontSize: "11px", color: "var(--text-tertiary, #a4a4a4)", display: "block", marginBottom: "6px" } },
          "Ou conecte manualmente com API Key (sk-...) ou Token:"
        ),
        e(
          "div",
          { style: { display: "flex", gap: "8px" } },
          e("input", {
            type: "password",
            placeholder: "sk-... ou mcp_at_...",
            value: z,
            onChange: (B) => O(B.target.value),
            style: {
              flex: "1",
              backgroundColor: "var(--surface-inset, #101010)",
              border: "1px solid var(--border-primary, #333333)",
              borderRadius: "6px",
              padding: "8px 12px",
              color: "var(--text-primary, #ffffff)",
              fontSize: "12px",
              outline: "none"
            }
          }),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "primary",
              onClick: Ms,
              style: { padding: "8px 14px" }
            },
            "Conectar"
          )
        )
      )
    );
    return e(
      "div",
      {
        "data-nexusmind-root": "true",
        className: "nm-workspace"
      },
      e("style", { "data-nexusmind-theme": "true" }, Sr),
      C ? e(
        "div",
        { className: "nm-container" },
        // 1. CASCA V3 DO NEXUSMIND (T160: marca + saúde + ações + 6 abas em uma linha)
        (() => {
          const B = P.filter((De) => !j.includes(De.id)).length, ee = $l({
            activeModelsCount: B,
            agentsCount: xn,
            devShowcaseEnabled: Y
          }), W = zl({
            routerHealth: se,
            profileStatus: M.status,
            dashboardStatus: k.status,
            modelsCount: P.length
          }), le = async () => {
            try {
              if (t.host && t.host.spawn) {
                await t.host.spawn("open", { args: [In] });
                return;
              }
            } catch {
            }
            try {
              typeof window < "u" && window.open && window.open(In, "_blank");
            } catch {
            }
          }, me = jo(S, y), fe = e(
            "div",
            { className: "nm-shell-actions" },
            e(
              "span",
              { className: "nm-account", title: me },
              me,
              e(
                "button",
                {
                  type: "button",
                  className: "nm-btn",
                  "data-variant": "ghost",
                  onClick: As,
                  title: "Desconectar conta",
                  "aria-label": "Desconectar conta",
                  style: { padding: "0 4px", fontSize: "11px" }
                },
                "✕"
              )
            ),
            e(
              "button",
              {
                type: "button",
                className: "nm-btn",
                onClick: le,
                title: `Abrir recarga (${In})`
              },
              "Recarregar saldo"
            ),
            e(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                onClick: wo,
                disabled: Ge
              },
              la.sync({ h: e, width: 13, height: 13 }),
              Ge ? "Sincronizando..." : "Sincronizar modelos"
            )
          ), Oe = na ? e(
            "div",
            {
              className: "nm-status-banner",
              role: "status",
              "data-tone": na.type === "success" ? "ok" : na.type === "error" ? "danger" : "info"
            },
            e("span", null, na.text),
            e(
              "button",
              {
                type: "button",
                className: "nm-status-banner-close",
                onClick: () => Ae(null),
                "aria-label": "Fechar mensagem"
              },
              "✕"
            )
          ) : null, Qe = ye === "overview" ? e(oe, {
            token: v !== "connected" ? v : "",
            loadToken: () => _a(t)
          }) : ye === "showcase" && Y ? e(Ve, { hostUI: H }) : ye === "routing" ? e(ue, {
            hostUI: H,
            quarantinesCount: Object.keys(be).length,
            rankingElement: e(je, {
              models: P,
              disabledModels: j,
              modelTests: V,
              onTestSingleModel: Sn,
              onNotify: Ae,
              vipPolicy: Q,
              onSetModelAccessMode: ya,
              onQuickProtectVips: nt,
              qualityBench: Ne,
              onUpdateQualityBench: J,
              quarantines: be,
              hostUI: H
            }),
            routerElement: e(He, {
              models: P,
              onNotify: Ae,
              hostUI: H
            }),
            autopilotElement: e(Bt, {
              models: P,
              disabledModels: j,
              vipPolicy: Q,
              onUpdateVipPolicy: Zt,
              autopilotCfg: I,
              onUpdateAutopilotCfg: (De) => {
                X(De), Nl(De);
              },
              quarantines: be,
              onRefreshQuarantines: () => Pe(Nt()),
              qualityBench: Ne,
              onUpdateQualityBench: J,
              failoverLog: q,
              onRefreshFailoverLog: () => ge(Ea()),
              rankingSnapshot: Rt,
              onNotify: Ae,
              hostUI: H
            })
          }) : ye === "usage" ? e(vn, {
            token: v !== "connected" ? v : "",
            loadToken: () => _a(t),
            hostUI: H,
            onNotify: (De) => Ae({ type: "info", text: De })
          }) : ye === "quality" ? e(yn, {
            token: v !== "connected" ? v : "",
            loadToken: () => _a(t),
            qualityBench: Ne,
            onNotify: Ae,
            onMeasureNow: async (De) => {
              const Ee = ((Rt == null ? void 0 : Rt.models) || []).filter((ke) => !ke.isDisabled).slice(0, 8).map((ke) => ({
                model: ke.model,
                group: Z[ke.group] || xe[0]
              }));
              if (Ee.length === 0) return;
              De(`Medindo 0/${Ee.length}...`);
              const Ue = await ln(
                t,
                Ee,
                (ke, Fe) => De(`Medindo ${ke}/${Fe}...`)
              );
              J(Ue), Ae({
                type: "success",
                text: `Medição concluída para ${Ee.length} modelos.`
              });
            }
          }) : ye === "agents" ? e(Re, {
            models: P,
            disabledModels: j,
            modelTests: V,
            onNotify: Ae,
            vipPolicy: Q,
            onToggleVipAgent: ea,
            onFailoverAgent: (De) => va(De, "Failover manual pela aba Agentes", "manual"),
            agentUsageBySlug: Be,
            hostUI: H,
            renderModelMark: (De, Ee) => Xe(a, {
              model: De,
              groupId: Ee,
              size: 16,
              hostUI: H
            })
          }) : e(bn, {
            models: P,
            disabledModels: j,
            activeGroups: xe,
            activeGroupsMap: Z,
            isOfflineGroups: Ie,
            getModelGroups: Lt,
            modelTests: V,
            modelQualifications: Se,
            qualityBench: Ne,
            quarantines: be,
            vipPolicy: Q,
            usageByModelCache: Me,
            loadingCatalog: _e,
            token: v !== "connected" ? v : "",
            loadToken: () => _a(t),
            hostUI: H,
            onToggleModel: Ps,
            onTestSingleModel: Sn,
            onQualifySingleModel: ko,
            onSetModelAccessMode: ya,
            onEnableFilteredBulk: Ls,
            onDisableFilteredBulk: Is,
            onDisableFreeBulk: Fs,
            onBatchTestVisible: Es,
            onBatchQualifyVisible: Ts,
            onQuickProtectVips: nt,
            onBatchDisableUnavailable: zs,
            onPullModels: Ua
          });
          return Ll(a, {
            title: "NexusMind",
            icon: "N",
            statusBadge: Pl(a, W),
            tabs: ee,
            activeTab: ye,
            onTabChange: (De) => Te(De),
            tabVariant: "navigation",
            tabsStyle: "v3",
            navLabel: "Navegação do NexusMind",
            actions: fe,
            banner: Oe,
            hostUI: H,
            children: Qe
          });
        })()
      ) : e("div", { className: "nm-container" }, Os())
    );
  }
  t.pages.register({
    id: "nexusmind",
    title: "NexusMind Gateway",
    layout: "workspace",
    primary: !0,
    placement: "topbar",
    icon: $d,
    component: function() {
      return e(n, { isSettingsCard: !1 });
    }
  }), t.settingsCards && t.settingsCards.register({
    id: "nexusmind-settings",
    title: "NexusMind Gateway",
    group: "AI Models & Gateways",
    component: function() {
      return e(n, { isSettingsCard: !0 });
    }
  });
  const o = /* @__PURE__ */ new Set(), r = /* @__PURE__ */ new Set(), l = async (b, v, w, C) => {
    const h = String(b || "").trim().toLowerCase();
    if (!(!h || r.has(h))) {
      r.add(h);
      try {
        const M = Ya(), N = Gt(), k = pa();
        let x = [], y = [];
        try {
          const L = localStorage.getItem("nexusmind_cached_models");
          L && (x = JSON.parse(L));
          const U = localStorage.getItem("nexusmind_disabled_models");
          U && (y = JSON.parse(U));
        } catch {
        }
        const A = await Ut(t).catch(() => ({ byModel: {}, sampleSize: 0 })), S = ft(), E = Wt({
          catalogModels: x,
          groups: S,
          usageByModel: A.byModel,
          usageSampleSize: A.sampleSize,
          disabledModels: y,
          tier: "geral",
          policy: Kt(),
          vipPolicy: N,
          qualityBench: k,
          quarantines: Nt()
        });
        await an(t, S, {
          agentKeyOrName: b,
          errorText: v,
          httpStatus: C,
          trigger: w,
          rankingSnapshot: E,
          vipPolicy: N,
          qualityBench: k,
          disabledModels: y,
          wakeAfter: M.wakeOnFailover,
          notify: M.notifyOnFailover
        });
      } catch (M) {
        console.warn("[NEXUSMIND] Falha no failover em background:", M);
      } finally {
        r.delete(h);
      }
    }
  }, s = (b) => {
    const v = (b == null ? void 0 : b.detail) || b || {}, w = v.agentKey || v.agente || v.agentName || v.agent_pubkey;
    if (!w) return;
    const C = Number(v.httpStatus ?? v.status ?? v.statusCode), h = Number.isFinite(C) && C >= 100 && C <= 599 ? C : void 0;
    l(
      String(w),
      String(v.error || v.reason || "orgfy.failover.requested"),
      "orgfy_event",
      h
    );
  };
  try {
    typeof window < "u" && window.addEventListener && window.addEventListener("orgfy.failover.requested", s);
    const b = (t == null ? void 0 : t.events) || (t == null ? void 0 : t.bus);
    typeof (b == null ? void 0 : b.on) == "function" && b.on("orgfy.failover.requested", s);
  } catch {
  }
  let d = null;
  (() => {
    d && clearInterval(d);
    const b = Ya(), v = Math.max(5, b.pollIntervalSec || 12) * 1e3;
    d = setInterval(() => {
      if (!Ya().enabled) return;
      const C = El(t);
      for (const h of C)
        o.has(h.signature) || (o.add(h.signature), l(h.agentKey, h.errorText, "watchdog"));
    }, v), typeof (d == null ? void 0 : d.unref) == "function" && d.unref();
  })(), typeof (t == null ? void 0 : t.on) == "function" && t.on("dispose", () => {
    d && (clearInterval(d), d = null);
    try {
      typeof window < "u" && window.removeEventListener && window.removeEventListener("orgfy.failover.requested", s);
      const b = (t == null ? void 0 : t.events) || (t == null ? void 0 : t.bus);
      typeof (b == null ? void 0 : b.off) == "function" && b.off("orgfy.failover.requested", s);
    } catch {
    }
  });
  const c = async (b, v, w = 1e4) => {
    var k;
    if (!((k = t == null ? void 0 : t.host) != null && k.request))
      throw new Error("ctx.host.request indisponível neste runtime do Buzz");
    const C = performance.now(), h = await t.host.request({
      url: b,
      method: "GET",
      headers: {
        Authorization: `Bearer ${v}`,
        Accept: "application/json",
        "User-Agent": "BuzzDesktop/NexusMindPlugin"
      },
      timeoutMs: w
    }), M = Math.round(performance.now() - C);
    let N = null;
    try {
      N = h.body ? JSON.parse(h.body) : null;
    } catch {
      N = null;
    }
    return { status: h.status, body: h.body, json: N, latencyMs: M };
  }, m = async (b = !1) => {
    try {
      localStorage.removeItem("nexusmind_mcp_token");
    } catch {
    }
    return Ct(t).getAccessToken({ force: b });
  }, u = async () => {
    const b = Ct(t);
    let v = await m(!1);
    if (!v)
      return {
        status: "unavailable",
        source: "unavailable",
        balanceUsd: null,
        currency: "USD",
        accountHolder: null,
        reason: b.getState().expired ? Vt : "Nenhum token OAuth/MCP da conta encontrado em ~/.buzz/.nexusmind_auth_session.json"
      };
    const w = async (h) => {
      var x, y, A;
      const M = performance.now(), N = Mt(h) ? await Xt(t, {
        getToken: () => h,
        sessionManager: b,
        storage: null,
        userAgent: "BuzzDesktop/NexusMindPlugin"
      }).getProfile() : await ha(t, {
        getToken: () => h,
        storage: null,
        userAgent: "BuzzDesktop/NexusMindPlugin"
      }).getUserProfile(), k = Math.round(performance.now() - M);
      if (N.status === "live" && N.data) {
        const S = N.data, E = typeof S.balance == "number" ? S.balance : null;
        return {
          status: E !== null ? "active" : "partial",
          source: N.source === "mcp" ? "live_mcp" : "live_api",
          httpStatus: 200,
          latencyMs: k,
          balanceUsd: E,
          currency: "USD",
          accountHolder: S.username || S.email || null,
          role: S.role || null
        };
      }
      return {
        status: ((x = N.error) == null ? void 0 : x.http_status) === 401 ? "unauthorized" : "error",
        httpStatus: ((y = N.error) == null ? void 0 : y.http_status) ?? null,
        error: ((A = N.error) == null ? void 0 : A.message) || "Erro ao consultar perfil"
      };
    };
    let C = await w(v);
    if (!Mt(v) && (!C || C.httpStatus === 401)) {
      const h = await m(!0);
      h && h !== v && (v = h, C = await w(v));
    }
    return C && (C.status === "active" || C.status === "partial") ? C : {
      status: "unavailable",
      source: "live_api_error",
      httpStatus: (C == null ? void 0 : C.httpStatus) ?? null,
      balanceUsd: null,
      currency: "USD",
      accountHolder: null,
      error: (C == null ? void 0 : C.error) || "Sessão expirada ou sem permissão de leitura de saldo"
    };
  };
  if ((p = t.decisions) != null && p.registerProvider)
    try {
      const b = t.decisions.registerProvider(
        li(t, ft())
      );
      t.on && typeof b == "function" && t.on("dispose", () => {
        try {
          b();
        } catch {
        }
      }), console.log("[NEXUSMIND] DecisionProvider 'nexusmind-fast' registrado em ctx.decisions.");
    } catch (b) {
      console.warn("[NEXUSMIND] Falha ao registrar DecisionProvider:", b);
    }
  if ((g = t.agents) != null && g.addInstructions)
    try {
      t.agents.addInstructions({
        id: "nexusmind-gateway-v2",
        text: `NexusMind AI Gateway (Cortexx Platform) — Roteamento Unificado & Melhor Modelo por Tier:
Acesso dinâmico a todos os grupos de modelos LLM ativos na conta NexusMind (OpenAI, Claude, Gemini-Saldo, Antigravity, Grok e novos grupos) com roteamento inteligente, ping real e DecisionProvider nativo.
Ferramentas nativas do Gateway:
1. nexusmind_models({ group? }): Consulta modelos disponíveis em tempo real (/v1/models) via host bridge com latência real.
2. nexusmind_status(): Ping HTTP real nos grupos ativos da conta e consulta ao vivo de saldo/perfil (/api/v1/user/profile).
3. nexusmind_best_model({ tier?, exclude_models?, prefer_free?, avoid_free?, max_probes? }): Faz ping real em paralelo e elege o melhor modelo saudável para o tier ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision'), evitando modelos :free com rate limit por padrão.
4. nexusmind_apply_best_model({ agente, tier?, exclude_models?, prefer_free? }): Seleciona o melhor modelo saudável para o tier e já aplica diretamente no agente via ctx.agents.save().
5. nexusmind_model_ranking({ tier?, live_probe?, avoid_free?, limit? }): Retorna o ranking real de modelos combinando telemetria do Gateway (nm_usage.json) + ping ao vivo, e atualiza ~/.buzz/.scratch/nexusmind-model-ranking.json para todo o ecossistema.
Use nexusmind_model_ranking, nexusmind_best_model ou nexusmind_apply_best_model sempre que precisar garantir o melhor modelo online para um card ou recuperar de erro 429/502.`
      }), console.log("[NEXUSMIND] ctx.agents.addInstructions registrado com sucesso.");
    } catch (b) {
      console.warn("[NEXUSMIND] Falha ao registrar addInstructions:", b);
    }
  if ((f = t.agents) != null && f.addTool)
    try {
      t.agents.addTool({
        name: "nexusmind_models",
        description: "Lista todos os modelos de IA disponíveis em tempo real no gateway NexusMind via ctx.host.request, com provedores, grupos, latência real e endpoints.",
        inputSchema: {
          type: "object",
          properties: {
            group: {
              type: "string",
              description: "Filtrar por grupo dinâmico da conta (ex: 'nexusmind_openai', 'nexusmind_anthropic', 'nexusmind_gemini', 'nexusmind_antigravity', 'nexusmind_grok') ou 'all' (default: 'all')"
            }
          }
        },
        call: async (b, v, w) => {
          const C = (w == null ? void 0 : w.group) || "all", h = ft(), M = Object.entries(h).filter(
            ([E, L]) => C === "all" || E === C || L.platformKey === C
          ), N = {}, k = /* @__PURE__ */ new Map();
          await Promise.all(
            M.map(async ([E, L]) => {
              var z, O, P, te;
              const U = performance.now(), R = L.defaultKey || await jt(t, L.id || E);
              if (!R) {
                N[E] = {
                  status: "disabled",
                  reason: L.disabledReason || "Sem chave ativa configurada"
                };
                return;
              }
              try {
                const j = await c(`${tt}/models`, R, 1e4);
                if (j.status < 200 || j.status >= 300) {
                  const V = ((O = (z = j.json) == null ? void 0 : z.error) == null ? void 0 : O.message) || ((P = j.json) == null ? void 0 : P.message) || `HTTP ${j.status}`;
                  N[E] = {
                    status: "error",
                    httpStatus: j.status,
                    error: V,
                    latencyMs: j.latencyMs
                  };
                  return;
                }
                const K = Array.isArray((te = j.json) == null ? void 0 : te.data) ? j.json.data : [];
                N[E] = {
                  status: "operational",
                  httpStatus: j.status,
                  latencyMs: j.latencyMs,
                  totalModels: K.length
                };
                for (const V of K) {
                  const D = V == null ? void 0 : V.id;
                  if (!D) continue;
                  const Se = k.get(D);
                  Se ? (Se.groups.includes(E) || Se.groups.push(E), Se.latencyMs = Math.min(Se.latencyMs, j.latencyMs)) : k.set(D, {
                    id: D,
                    displayName: V.display_name || D,
                    group: E,
                    groups: [E],
                    platform: L.platformKey,
                    baseUrl: tt,
                    status: "active",
                    latencyMs: j.latencyMs,
                    createdAt: V.created_at ?? V.created ?? null
                  });
                }
              } catch (j) {
                const K = Math.round(performance.now() - U);
                N[E] = {
                  status: "error",
                  httpStatus: null,
                  error: (j == null ? void 0 : j.message) || String(j),
                  latencyMs: K
                };
              }
            })
          );
          const x = Array.from(k.values()).sort((E, L) => E.id.localeCompare(L.id)), y = Object.values(N), A = y.some((E) => E.status === "error"), S = y.length === 0 || y.every((E) => E.status === "error");
          return JSON.stringify({
            gateway: "https://api.nexusmind.digital",
            transport: "ctx.host.request",
            protocol: "OpenAI-compatible /v1",
            fetchedAt: (/* @__PURE__ */ new Date()).toISOString(),
            status: S ? "error" : A ? "degraded" : "operational",
            filter: C,
            totalGroups: M.length,
            groups: N,
            totalModels: x.length,
            models: x
          }, null, 2);
        }
      }), t.agents.addTool({
        name: "nexusmind_status",
        description: "Retorna a telemetria ao vivo do gateway NexusMind via ctx.host.request nos grupos ativos da conta e consulta real de saldo/quota na API do usuário (sem valores hardcoded).",
        inputSchema: {
          type: "object",
          properties: {}
        },
        call: async (b, v) => {
          const w = ft(), C = {};
          let h = 0, M = 0;
          const [, N] = await Promise.all([
            Promise.all(
              Object.entries(w).map(async ([A, S]) => {
                var U, R, z, O;
                const E = performance.now(), L = S.defaultKey || await jt(t, S.id || A);
                if (!L) {
                  C[A] = {
                    groupName: S.groupName,
                    platform: S.platformKey,
                    status: "disabled",
                    reason: S.disabledReason || "Sem chave ativa configurada"
                  };
                  return;
                }
                try {
                  const P = await c(`${tt}/models`, L, 1e4);
                  if (P.status >= 200 && P.status < 300) {
                    const te = Array.isArray((U = P.json) == null ? void 0 : U.data) ? P.json.data.length : 0;
                    C[A] = {
                      groupName: S.groupName,
                      platform: S.platformKey,
                      status: "operational",
                      httpStatus: P.status,
                      latencyMs: P.latencyMs,
                      activeModels: te,
                      defaultModel: S.defaultModel
                    }, h += P.latencyMs, M++;
                  } else {
                    const te = ((z = (R = P.json) == null ? void 0 : R.error) == null ? void 0 : z.message) || ((O = P.json) == null ? void 0 : O.message) || `HTTP ${P.status}`;
                    C[A] = {
                      groupName: S.groupName,
                      platform: S.platformKey,
                      status: "error",
                      httpStatus: P.status,
                      error: te,
                      latencyMs: P.latencyMs
                    };
                  }
                } catch (P) {
                  const te = Math.round(performance.now() - E);
                  C[A] = {
                    groupName: S.groupName,
                    platform: S.platformKey,
                    status: "offline",
                    httpStatus: null,
                    error: (P == null ? void 0 : P.message) || String(P),
                    latencyMs: te
                  };
                }
              })
            ),
            u()
          ]), k = M > 0, x = M > 0 ? Math.round(h / M) : null, y = M === Object.keys(w).length ? "operational" : M > 0 ? "degraded" : "outage";
          return JSON.stringify({
            gateway: "https://api.nexusmind.digital",
            transport: "ctx.host.request",
            online: k,
            status: y,
            protocol: "OpenAI-compatible /v1",
            measuredAt: (/* @__PURE__ */ new Date()).toISOString(),
            averageLatencyMs: x,
            activeGroupsCount: `${M}/${Object.keys(w).length}`,
            groups: C,
            syncedWithHarness: !0,
            quota: N
          }, null, 2);
        }
      }), t.agents.addTool({
        name: "nexusmind_best_model",
        description: "Faz ping real em paralelo nos melhores candidatos do NexusMind para o tier solicitado ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision') e retorna o melhor modelo online (capacidade + menor latência), evitando modelos :free instáveis por padrão.",
        inputSchema: {
          type: "object",
          properties: {
            tier: {
              type: "string",
              enum: ["tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision"],
              description: "Tier desejado para a tarefa (default: 'tier2_balanced')"
            },
            exclude_models: {
              type: "array",
              items: { type: "string" },
              description: "Lista de modelos em erro/rate-limit a excluir do ranking"
            },
            prefer_free: {
              type: "boolean",
              description: "Se true, restringe a candidatos FREE (default: false)"
            },
            avoid_free: {
              type: "boolean",
              description: "Se true (padrão), evita modelos :free propensos a HTTP 429"
            },
            max_probes: {
              type: "number",
              description: "Quantidade máxima de modelos testados ao vivo (1..8, default: 5)"
            }
          }
        },
        call: async (b, v, w) => {
          const C = await sn(t, ft(), {
            tier: w == null ? void 0 : w.tier,
            exclude_models: Array.isArray(w == null ? void 0 : w.exclude_models) ? w.exclude_models : void 0,
            prefer_free: !!(w != null && w.prefer_free),
            avoid_free: (w == null ? void 0 : w.avoid_free) !== !1,
            max_probes: typeof (w == null ? void 0 : w.max_probes) == "number" ? w.max_probes : void 0
          });
          return JSON.stringify(C, null, 2);
        }
      }), t.agents.addTool({
        name: "nexusmind_apply_best_model",
        description: "Elege ao vivo o melhor modelo saudável no NexusMind para o tier solicitado e atualiza automaticamente a configuração do agente alvo no Buzz Desktop via ctx.agents.save().",
        inputSchema: {
          type: "object",
          properties: {
            agente: {
              type: "string",
              description: "Nome ou key do agente alvo no Buzz (ex: 'OrgFy Teo', 'OrgFy Val')"
            },
            tier: {
              type: "string",
              enum: ["tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision"],
              description: "Tier desejado (default: 'tier2_balanced')"
            },
            exclude_models: {
              type: "array",
              items: { type: "string" },
              description: "Modelos a excluir do ranking (ex: modelo com 429)"
            },
            prefer_free: {
              type: "boolean",
              description: "Se true, prioriza modelos FREE (default: false)"
            }
          },
          required: ["agente"]
        },
        call: async (b, v, w) => {
          const C = await ni(t, ft(), {
            agente: String((w == null ? void 0 : w.agente) || ""),
            tier: w == null ? void 0 : w.tier,
            exclude_models: Array.isArray(w == null ? void 0 : w.exclude_models) ? w.exclude_models : void 0,
            prefer_free: !!(w != null && w.prefer_free)
          });
          return JSON.stringify(C, null, 2);
        }
      }), t.agents.addTool({
        name: "nexusmind_model_ranking",
        description: "Retorna o ranking real de modelos do NexusMind Gateway combinando telemetria de uso real (nm_usage.json), latência, cache hit, custo e opcionalmente ping HTTP 200 ao vivo, persistindo o snapshot compartilhado em ~/.buzz/.scratch/nexusmind-model-ranking.json.",
        inputSchema: {
          type: "object",
          properties: {
            tier: {
              type: "string",
              enum: ["geral", "tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision"],
              description: "Tier do ranking desejado (default: 'geral')"
            },
            live_probe: {
              type: "boolean",
              description: "Se true, faz ping HTTP 200 ao vivo nos top candidatos antes de ranquear (default: false)"
            },
            avoid_free: {
              type: "boolean",
              description: "Se true (padrão), penaliza modelos :free propensos a HTTP 429"
            },
            limit: {
              type: "number",
              description: "Quantidade de modelos retornados no ranking (default: 15)"
            }
          }
        },
        call: async (b, v, w) => {
          const C = (w == null ? void 0 : w.tier) || "geral", h = (w == null ? void 0 : w.avoid_free) !== !1, M = Math.max(1, Math.min(50, Number((w == null ? void 0 : w.limit) || 15))), N = await Ut(t), k = {}, x = ft();
          if (w != null && w.live_probe) {
            const E = await sn(t, x, {
              tier: C === "geral" ? "tier2_balanced" : C,
              avoid_free: h,
              max_probes: 6
            });
            for (const L of E.ranking)
              k[L.model] = {
                status: L.online ? "ok" : "error",
                latency: L.latencyMs ?? void 0,
                errorMsg: L.error
              };
          }
          let y = [];
          try {
            const E = localStorage.getItem("nexusmind_cached_models");
            E && (y = JSON.parse(E));
          } catch {
          }
          const A = Kt(), S = Wt({
            catalogModels: y,
            groups: x,
            usageByModel: N.byModel,
            usageSampleSize: N.sampleSize,
            liveProbes: k,
            tier: C,
            avoidFree: A.forceFree ? !1 : h,
            policy: A
          });
          return await Or(t, S), JSON.stringify(
            {
              ...S,
              models: S.models.slice(0, M)
            },
            null,
            2
          );
        }
      }), t.agents.addTool({
        name: "nexusmind_failover_agent",
        description: "Executa failover inteligente com Circuit Breaker e proteção estrita VIP: coloca o modelo que falhou em quarentena (TTL por classe de erro) e troca o agente para o melhor candidato saudável do pool apropriado (Auto para workers, cadeia VIP para Iris/Conselho).",
        inputSchema: {
          type: "object",
          properties: {
            agente: { type: "string", description: "Nome ou key do agente alvo no Buzz" },
            erro: { type: "string", description: "Mensagem de erro observada (ex: weekly limit, 404, malformed_function_call, stream ended)" },
            wake: { type: "boolean", description: "Se true, acorda o agente após aplicar o novo modelo (default: true)" }
          },
          required: ["agente"]
        },
        call: async (b, v, w) => {
          const C = await Ut(t);
          let h = [];
          try {
            const A = localStorage.getItem("nexusmind_cached_models");
            A && (h = JSON.parse(A));
          } catch {
          }
          const M = Gt(), N = pa(), k = ft(), x = Wt({
            catalogModels: h,
            groups: k,
            usageByModel: C.byModel,
            usageSampleSize: C.sampleSize,
            tier: "geral",
            policy: Kt(),
            vipPolicy: M,
            qualityBench: N,
            quarantines: Nt()
          }), y = await an(t, k, {
            agentKeyOrName: String((w == null ? void 0 : w.agente) || ""),
            errorText: w != null && w.erro ? String(w.erro) : void 0,
            trigger: "tool",
            rankingSnapshot: x,
            vipPolicy: M,
            qualityBench: N,
            wakeAfter: (w == null ? void 0 : w.wake) !== !1,
            notify: !0
          });
          return JSON.stringify(y, null, 2);
        }
      }), t.agents.addTool({
        name: "nexusmind_quality_bench",
        description: "Roda sonda real de qualidade (Tool-Calling Fidelity + integridade de resposta + latência) nos modelos informados ou nos principais do catálogo, salvando o resultado em ~/.buzz/.scratch/nexusmind-quality-bench.json.",
        inputSchema: {
          type: "object",
          properties: {
            modelos: { type: "array", items: { type: "string" }, description: "Lista opcional de modelos a testar" }
          }
        },
        call: async (b, v, w) => {
          const C = ft(), h = Object.values(C), M = C.nexusmind_openai || h[0] || ho.nexusmind_openai, k = (Array.isArray(w == null ? void 0 : w.modelos) && w.modelos.length > 0 ? w.modelos.map(String) : h.filter((y) => y.enabled !== !1).map((y) => y.defaultModel)).slice(0, 8).map((y) => ({
            model: y,
            group: C[Lt(y)[0]] || M
          })), x = await ln(t, k);
          return JSON.stringify({ tested: k.length, results: x }, null, 2);
        }
      }), t.agents.addTool({
        name: "nexusmind_vip_policy",
        description: "Consulta ou atualiza a política de proteção VIP (3 estados: auto | vip | blocked) e agentes protegidos (OrgFy Iris, Conselho).",
        inputSchema: {
          type: "object",
          properties: {
            action: { type: "string", enum: ["get", "set_model_mode", "toggle_vip_agent"], description: "Ação (default: 'get')" },
            model: { type: "string", description: "ID do modelo quando action='set_model_mode'" },
            mode: { type: "string", enum: ["auto", "vip", "blocked"], description: "Novo modo do modelo" },
            agent: { type: "string", description: "Nome do agente quando action='toggle_vip_agent'" }
          }
        },
        call: async (b, v, w) => {
          let C = Gt();
          return (w == null ? void 0 : w.action) === "set_model_mode" && (w != null && w.model) && (w != null && w.mode) ? (C = jn(C, String(w.model), w.mode), await Ga(t, C)) : (w == null ? void 0 : w.action) === "toggle_vip_agent" && (w != null && w.agent) && (C = Gn(C, String(w.agent)), await Ga(t, C)), JSON.stringify(C, null, 2);
        }
      }), t.agents.addTool({
        name: "nexusmind_router_status",
        description: "Consulta saúde, métricas reais (taxa de sucesso, hops, latência p50, circuitos abertos) ou reseta os Circuit Breakers do Roteador Local NexusMind (porta 4199).",
        inputSchema: {
          type: "object",
          properties: {
            action: {
              type: "string",
              enum: ["status", "metrics", "reset_circuits"],
              description: "Ação desejada (default: 'status')"
            }
          }
        },
        call: async (b, v, w) => {
          const C = String((w == null ? void 0 : w.action) || "status");
          if (C === "reset_circuits")
            return JSON.stringify(await Cr(t), null, 2);
          if (C === "metrics")
            return JSON.stringify(await La(t), null, 2);
          const [h, M] = await Promise.all([on(t), La(t)]);
          return JSON.stringify({ health: h, metrics: M }, null, 2);
        }
      }), console.log("[NEXUSMIND] 9 agentTools + DecisionProvider registrados com sucesso no harness do Buzz.");
    } catch (b) {
      console.warn("[NEXUSMIND] Falha ao registrar agentTools:", b);
    }
}
export {
  qd as ANTHROPIC_ONLY_CLAUDE,
  Ud as ANTIGRAVITY_ONLY_CLAUDE,
  Ft as BRAND_DISPLAY_NAMES,
  ho as CANONICAL_GROUPS,
  mc as CHANNEL_MONITOR_CACHE_PREFIX,
  uc as CHANNEL_MONITOR_DEFAULT_BASE_URL,
  pc as CHANNEL_MONITOR_RANGES,
  Kn as DECISION_CONTEXT_MAX_CHARS,
  Ji as DEFAULT_ACCOUNT_LABEL,
  ao as DEFAULT_MODELS_FILTER_STATE,
  rs as DEFAULT_PAGE_SIZE,
  Qi as DEFAULT_TOKEN_LIFETIME_SEC,
  Fl as DEFAULT_WORKSPACE_SECTION,
  tc as FILTER_BAR_CSS,
  Ql as FILTER_SEARCH_DEBOUNCE_MS,
  Jt as GATEWAY_ANTHROPIC_BASE_URL,
  vs as GATEWAY_GEMINI_NATIVE_BASE_URL,
  tt as GATEWAY_OPENAI_BASE_URL,
  oo as GOOSE_MAX_MODELS_PER_GROUP,
  Jd as GOOSE_SECRETS_MERGE_PY,
  Lo as HOST_UI_AUDIT,
  uo as ICON_ACTION_CSS,
  yi as LOCAL_ROUTER_BASE_URL,
  Wd as MCP_EMPTY_HEALTH_MESSAGE,
  ut as MCP_SESSION_EXPIRED_MESSAGE,
  Vc as MODELS_FILTERS_STORAGE_KEY,
  Hc as MODELS_METRICS_CACHE_TTL_MS,
  od as MODELS_SORT_OPTIONS,
  pr as MODELS_TAB_BULK_ACTIONS,
  gd as MODELS_TAB_CSS,
  po as NEXUSMIND_API_BASE_URL,
  Ss as NEXUSMIND_AUTH_JSON_PATHS,
  Wr as NEXUSMIND_CACHE_PREFIX,
  tl as NEXUSMIND_MCP_API_URL,
  Kd as NEXUSMIND_MCP_ENDPOINT,
  In as NEXUSMIND_RECHARGE_URL,
  Sr as NEXUSMIND_THEME_CSS,
  Vi as OAUTH_TOKEN_URL,
  qr as OFFICIAL_ARTWORK,
  Yd as OFFICIAL_ENDPOINTS,
  St as OVERVIEW_SEMANTIC_COLORS,
  jc as OVERVIEW_TAB_CSS,
  Jl as PAGE_SIZE_OPTIONS,
  zd as PLATFORM_PRESENTATION_MAP,
  Hi as PROACTIVE_REFRESH_MARGIN_SEC,
  qi as ROUTING_RANKING_CSS,
  Yn as ROUTING_SUBSECTIONS,
  en as SEMANTIC_HEX_ALLOWLIST,
  Vt as SESSION_EXPIRED_MESSAGE,
  Jr as SESSION_FILE_PATHS,
  Pa as SESSION_ID_PREFIX,
  Ot as UNATTRIBUTED_AGENT,
  gr as USAGE_PERIOD_OPTIONS,
  Vs as VIP_TIER_GROUP_MAP,
  ws as accountGroupsToMap,
  ps as aggregateMoneyDistribution,
  hn as aggregateUsageByAgent,
  dl as aggregateUsageLogsByApiKey,
  cl as aggregateUsageLogsByGroup,
  ll as aggregateUsageLogsByModel,
  Zd as apply,
  ni as applyBestModelToAgent,
  zr as applyQuickVipPreset,
  Xs as applyVipLaddersToControlPlane,
  Id as buildAccountGroupsFromApi,
  _c as buildChannelModelMatrixGrid,
  $a as buildChannelMonitorQuery,
  Fd as buildDynamicSyncProviders,
  Rc as buildGroupHealthRows,
  Wt as buildModelRankingSnapshot,
  $l as buildV3ShellTabs,
  Yl as buildVisiblePageNumbers,
  ma as classifyGatewayError,
  dd as classifyModelCostBucket,
  Hd as clearModelsMetricsCache,
  us as computeAverageDailySpend,
  ms as computeBalanceRunway,
  Xl as computePagination,
  Wa as computePercentile,
  ga as computeTodayDeltaVsAverage,
  ur as countActiveSecondaryFacets,
  qn as countAgentsByModelFromSnapshot,
  Wo as createAccountSessionManager,
  sc as createAutopilotFailoverTabComponent,
  Hl as createDevShowcaseTabComponent,
  $o as createInitialResourceState,
  dc as createLocalRouterTabComponent,
  Ui as createModelRankingTabComponent,
  yd as createModelsTabComponent,
  _l as createNexusMindAgentsTabComponent,
  ha as createNexusMindApiClient,
  li as createNexusMindDecisionProvider,
  Xt as createNexusMindMcpClient,
  Wc as createOverviewTabComponent,
  Ac as createQualityTabComponent,
  Ec as createRoutingTabComponent,
  ns as createTrendAreaChartComponent,
  Td as createUsageTabComponent,
  zl as deriveGatewayHealth,
  Ld as deriveProviderIdForGroup,
  co as detectHostBrandIcons,
  sl as enumerateDateRange,
  an as executeAgentFailover,
  Ha as extractAccountIdentity,
  Qr as extractAgentFromSessionId,
  fn as extractHttpStatusFromText,
  _d as extractModelStats,
  Sd as extractTrendPoints,
  Js as extractVipLaddersFromControlPlane,
  ls as fetchChannelMonitorBundle,
  vc as fetchChannelMonitorDimensions,
  kc as fetchChannelMonitorErrors,
  xc as fetchChannelMonitorMatrix,
  is as fetchChannelMonitorModels,
  bc as fetchChannelMonitorSnapshot,
  Md as fetchUsageTabBundle,
  Ad as fetchUsageTabBundleViaMcp,
  sr as formatAvailabilityPct,
  ia as formatBlockErrorMessage,
  Zn as formatCompactTokensPtBr,
  da as formatCurrencyPtBr,
  An as formatDataAge,
  lr as formatDayMonthLongPtBr,
  ir as formatErrorRatePct,
  Zo as formatFailoverErrorDisplay,
  ld as formatHiddenDisabledNotice,
  $t as formatIntegerPtBr,
  mt as formatLatencyMs,
  eo as formatLatencyPtBr,
  Sc as formatMatrixChannelLabel,
  id as formatModelLatencyP50PtBr,
  sd as formatModelSpend30dPtBr,
  rd as formatModelUsageSubtext,
  dn as formatPercentPtBr,
  Qd as formatRateMultiplier,
  Rn as formatRelativeAge,
  Oo as formatResourceStatusLabel,
  $r as formatTelemetryErrorCause,
  ul as formatTruncationNotice,
  _t as formatUsageCostUsd,
  xd as formatUsageDateTimeShort,
  vr as formatUsageDurationMs,
  it as formatUsageErrorTag,
  It as formatUsageNumber,
  kr as formatUsagePeriodLabelPtBr,
  Pt as formatUsageTokens,
  Ol as formatUsdPtBr,
  Ct as getAccountSessionManager,
  Bd as getActiveAccountGroups,
  ft as getActiveGroupsMap,
  Ai as getCachedOfficialBrandSvg,
  ua as getModelAccessMode,
  Lt as getModelGroups,
  mr as getModelsMetricsCacheEntry,
  ks as getOfflineFallbackGroups,
  xs as getPlatformPresentation,
  Yr as getTodayDateKey,
  kd as groupUsageErrorsByStatus,
  ad as hasActiveModelsFilters,
  Dd as hydrateCanonicalGroupKeys,
  dt as inferCanonicalGroupForModel,
  Xd as inject,
  Gl as isDevShowcaseEnabled,
  lo as isLocalRouterTierModel,
  fo as isMcpToken,
  fa as isMcpUnauthorizedError,
  Wi as isUsageLogError,
  Qt as isVipAgent,
  _r as loadAccountGroups,
  bl as loadAgentUsage30dFromMcp,
  Ut as loadGatewayUsageByModel,
  pl as loadLocalGroupHealth,
  Uc as loadOverviewData,
  _a as loadPersistedAccountToken,
  Zl as loadPersistedFilters,
  Nt as loadQuarantines,
  Zs as loadVipLaddersFromControlPlane,
  Gt as loadVipPolicy,
  Aa as mapResourceStateToDataAge,
  wd as mergeApiKeysWithUsage,
  wc as mergeModelsWithQualityBench,
  or as nextTrendGradientId,
  rl as normalizeMcpErrorMessage,
  mn as normalizePlatformKey,
  ds as normalizeTrendPoints,
  Qo as parseMcpToolResponse,
  Ys as parseVipLadderInput,
  Or as persistModelRankingSnapshot,
  Al as pickFailoverCandidate,
  pd as prepareModelsList,
  Ml as quarantineModel,
  Yt as rateToPercent,
  nn as readAllLocalGroupKeys,
  Go as readPrivateSessionFile,
  ar as releaseQuarantine,
  Ll as renderAppShell,
  ql as renderAreaChart,
  Jn as renderBarList,
  Xe as renderBrandIcon,
  jr as renderDataAge,
  pt as renderEmptyState,
  ac as renderFilterBar,
  Pl as renderGatewayHealthPill,
  Ye as renderIconAction,
  Ur as renderIconActionGroup,
  On as renderKpiTile,
  Ht as renderMetricChip,
  nc as renderPaginationBar,
  Tc as renderRoutingSubnav,
  os as renderSkeleton,
  Rl as renderSparkline,
  Bl as renderStatusBorder,
  el as resetAccountSessionManager,
  jo as resolveAccountDisplayLabel,
  Fa as resolveBrandFromModelOrPlatform,
  jt as resolveGroupKey,
  mo as resolveHostUI,
  bd as resolveLocalTimezone,
  cd as resolveModelCostPerMillionUsd,
  ud as resolveModelQualityInfo,
  md as resolveModelRowStatus,
  vi as resolveQualityProbeEndpoint,
  no as resolveShortGroupLabel,
  ys as resolveUsagePeriodRange,
  ln as runBatchQualityBench,
  Dr as runModelQualityProbe,
  il as runWithConcurrencyLimit,
  We as sanitizeDisplayModelName,
  td as sanitizeModelsFilterState,
  ec as savePersistedFilters,
  ei as saveVipLadderToControlPlane,
  Ga as saveVipPolicy,
  El as scanLiveAgentErrors,
  io as scoreModelForTier,
  sn as selectBestModelByTier,
  Od as selectTopGooseModelsByGroup,
  Rd as setActiveAccountGroups,
  jn as setModelAccessMode,
  nd as setModelsMetricsCacheEntry,
  Mt as shouldUseMcp,
  ti as sliceDecisionContext,
  bs as slugifyGroupSegment,
  Gn as toggleVipAgent,
  ji as unwrapApiEnvelope,
  gs as wrapHostContextForChannelMonitor,
  En as writePrivateSessionData
};
