const cs = "127.0.0.1";
const ds = `http://${cs}:4199`, us = "~/.buzz/.scratch/router-telemetry.jsonl";
function Ze(a) {
  if (!a) return null;
  try {
    return JSON.parse(a);
  } catch {
    return null;
  }
}
async function He(a, t) {
  var c;
  if (!((c = a == null ? void 0 : a.host) != null && c.spawn))
    throw new Error("ctx.host.spawn indisponível neste runtime.");
  const e = [
    "import os, sys, subprocess",
    "script = os.path.expanduser('~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/local_router.py')",
    `cmd = [sys.executable, script] + ${JSON.stringify(t)}`,
    "res = subprocess.run(cmd, capture_output=True, text=True)",
    "print(res.stdout or res.stderr)",
    "sys.exit(res.returncode)"
  ].join(`
`);
  let n = "";
  const o = await a.host.spawn("python", {
    args: [e],
    onStdout: (s) => {
      n += s;
    }
  });
  return { code: Number(await o.exited), stdout: n.trim() };
}
async function za(a) {
  try {
    const { stdout: t } = await He(a, ["--health-json"]), e = Ze(t), n = e == null ? void 0 : e.body;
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
  } catch (t) {
    return {
      online: !1,
      open_circuits: {},
      open_provider_circuits: {},
      tierFallbackGroups: {},
      error: (t == null ? void 0 : t.message) || "Roteador local offline na porta 4199"
    };
  }
}
async function la(a) {
  var t;
  try {
    const { stdout: e } = await He(a, ["--metrics-json"]), n = Ze(e), o = n == null ? void 0 : n.body;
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
  if (typeof ((t = a == null ? void 0 : a.host) == null ? void 0 : t.readFile) == "function")
    for (const e of [
      us,
      "/Users/heltonfraga/.buzz/.scratch/router-telemetry.jsonl"
    ])
      try {
        const n = await a.host.readFile(e);
        if (!n) continue;
        const r = (typeof n == "string" ? n : new TextDecoder().decode(n)).split(`
`).filter((p) => p.trim().length > 0).slice(-300), c = [];
        for (const p of r) {
          const g = Ze(p);
          g && c.push(g);
        }
        const s = c.filter((p) => Number(p.status) === 200).length, u = c.filter((p) => Number(p.status) === 200 && Number(p.hop) > 0).length, l = c.map((p) => Number(p.latency_ms || 0)).filter((p) => p > 0).sort((p, g) => p - g), i = l.length > 0 ? l[Math.floor(l.length / 2)] : 0, m = {}, d = {}, f = {};
        for (const p of c) {
          const g = String(p.requested_model || "unknown");
          if (m[g] = (m[g] || 0) + 1, p.actual_model) {
            const C = `${p.actual_model} (${p.provider || "nexusmind"})`;
            d[C] = (d[C] || 0) + 1;
          }
          for (const C of p.failed_attempts || []) {
            const _ = `${C.model} HTTP ${C.status}`;
            f[_] = (f[_] || 0) + 1;
          }
        }
        return {
          online: !1,
          window_size: c.length,
          ok_count: s,
          failed_count: c.length - s,
          success_rate_pct: c.length > 0 ? Math.round(s / c.length * 1e4) / 100 : 100,
          hops_recovered: u,
          p50_latency_ms: i,
          by_tier: m,
          by_model: d,
          absorbed_errors: f,
          open_circuits: {},
          open_provider_circuits: {},
          recent_events: c.slice(-20).reverse()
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
async function Ro(a) {
  try {
    const { stdout: t } = await He(a, ["--reset-circuits"]), e = Ze(t), n = e == null ? void 0 : e.body;
    return e != null && e.ok && (e == null ? void 0 : e.status) === 200 && (n != null && n.ok) ? {
      ok: !0,
      message: `Circuitos limpos: ${n.models_cleared ?? 0} modelo(s) e ${n.providers_cleared ?? 0} provedor(es).`
    } : { ok: !1, message: (e == null ? void 0 : e.error) || "Falha ao limpar circuitos." };
  } catch (t) {
    return { ok: !1, message: (t == null ? void 0 : t.message) || "Roteador local não respondeu." };
  }
}
async function ms(a) {
  try {
    const { code: t } = await He(a, ["--start-daemon"]);
    if (t !== 0)
      return { ok: !1, message: `Falha ao iniciar roteador (exit ${t}).` };
    await new Promise((n) => setTimeout(n, 900));
    const e = await za(a);
    return e.online ? {
      ok: !0,
      message: `Roteador Local v${e.version || "2.0"} ativo na porta 4199 (PID ${e.pid || "-"}).`
    } : {
      ok: !1,
      message: "Processo disparado, mas /health ainda não respondeu. Verifique ~/.buzz/.scratch/local-router.log."
    };
  } catch (t) {
    return { ok: !1, message: `Erro ao iniciar roteador: ${(t == null ? void 0 : t.message) || String(t)}` };
  }
}
async function ps(a) {
  try {
    const { code: t } = await He(a, ["--stop-daemon"]);
    return t === 0 ? { ok: !0, message: "Roteador local parado." } : { ok: !1, message: `Falha ao parar roteador (exit ${t}).` };
  } catch (t) {
    return { ok: !1, message: `Erro ao parar roteador: ${(t == null ? void 0 : t.message) || String(t)}` };
  }
}
async function qo(a) {
  try {
    const { code: t, stdout: e } = await He(a, ["--register-provider"]);
    return t === 0 ? { ok: !0, message: "Provedor nexusmind_router registrado no Goose e no Pi." } : { ok: !1, message: `Falha ao registrar provedor (exit ${t}): ${e.slice(0, 140)}` };
  } catch (t) {
    return { ok: !1, message: `Erro ao registrar provedor: ${(t == null ? void 0 : t.message) || String(t)}` };
  }
}
async function fs(a, t = {}) {
  try {
    const e = ["--discover-and-eval", "--max-models", String(t.maxModels ?? 80)];
    t.force && e.push("--force");
    const { code: n, stdout: o } = await He(a, e), r = Ze(o);
    return n === 0 && (r != null && r.ok) ? {
      ok: !0,
      report: r,
      message: `Descoberta 4 APIs concluída: ${r.totalCatalog4Apis ?? 0} modelos no catálogo, ${r.activeCandidates ?? 0} ativos, ${r.approvedCount ?? 0} aprovados (${r.autoApprovedCount ?? 0} Auto · ${r.vipApprovedCount ?? 0} VIP).`
    } : { ok: !1, message: `Falha na descoberta/eval (exit ${n}): ${o.slice(0, 140)}` };
  } catch (e) {
    return { ok: !1, message: `Erro ao descobrir/testar modelos: ${(e == null ? void 0 : e.message) || String(e)}` };
  }
}
async function gs(a) {
  try {
    const { code: t, stdout: e } = await He(a, ["--install-launchagent"]), n = Ze(e);
    return t === 0 && (n != null && n.ok) ? {
      ok: !0,
      message: n.loaded ? `LaunchAgent instalado e ativo (${n.label}). Sobrevive a reinícios do Mac.` : `Plist gravado em ${n.plist_path}. Execute launchctl bootstrap se necessário.`
    } : { ok: !1, message: `Falha ao instalar LaunchAgent (exit ${t}).` };
  } catch (t) {
    return { ok: !1, message: `Erro ao instalar LaunchAgent: ${(t == null ? void 0 : t.message) || String(t)}` };
  }
}
async function Uo(a, t) {
  const e = Date.now();
  try {
    const { stdout: n } = await He(a, ["--probe-tier", t]), o = Ze(n), r = (o == null ? void 0 : o.headers) || {};
    return {
      tier: t,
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
      tier: t,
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
async function ys(a, t) {
  const e = Date.now(), { stdout: n } = await He(a, ["--probe-quality-tier", t]), o = Ze(n);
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
async function jo(a, t, e) {
  try {
    const { code: n, stdout: o } = await He(a, [
      "--set-tier-ladder",
      t,
      JSON.stringify(e)
    ]), r = Ze(o);
    return n === 0 && (r != null && r.ok) ? {
      ok: !0,
      message: `Escada manual salva para ${t} (${e.length} modelo${e.length === 1 ? "" : "s"}). Roteador atualizado ao vivo.`
    } : { ok: !1, message: (r == null ? void 0 : r.error) || `Falha ao salvar escada (exit ${n}): ${o.slice(0, 140)}` };
  } catch (n) {
    return { ok: !1, message: `Erro ao salvar escada manual: ${(n == null ? void 0 : n.message) || String(n)}` };
  }
}
async function hs(a, t) {
  try {
    const { code: e, stdout: n } = await He(a, ["--clear-tier-ladder", t]), o = Ze(n);
    return e === 0 && (o != null && o.ok) ? {
      ok: !0,
      message: `Tier ${t} restaurado para ordenação automática.`
    } : { ok: !1, message: (o == null ? void 0 : o.error) || `Falha ao restaurar tier (exit ${e}).` };
  } catch (e) {
    return { ok: !1, message: `Erro ao restaurar tier: ${(e == null ? void 0 : e.message) || String(e)}` };
  }
}
async function vs(a, t, e) {
  try {
    const { code: n, stdout: o } = await He(a, ["--qualify-model", t, e]), r = Ze(o);
    return n === 0 && (r != null && r.ok) ? {
      ok: !0,
      model: String(r.model || t),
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
      model: t,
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
      model: t,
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
const bs = {
  "tier/vip-iris": "group/vip-iris",
  "tier/diretoria": "group/vip-leadership"
}, Go = [
  "~/.buzz/.scratch/model-control-plane.json",
  "/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"
], Ko = "nexusmind_vip_policy_v1", xs = "/Users/heltonfraga/.buzz/.scratch/nexusmind-routing-policy.json", wn = [
  "gpt-6.1-terra",
  "claude-sonnet-4-6",
  "claude-sonnet-5-5",
  "claude-opus-4-6",
  "claude-opus-4-6-thinking",
  "claude-opus-5-5"
], $a = [
  "OrgFy Iris",
  "OrgFy Bento",
  "Conselho *"
], Cn = [
  "claude-sonnet-4-6",
  "claude-sonnet-5-5",
  "claude-opus-4-6",
  "gpt-6.1-terra"
], sn = {
  version: 1,
  vipModels: [...wn],
  blockedModels: [],
  vipAgentPatterns: [...$a],
  vipFallbackChain: [...Cn],
  autoProtectAnthropic: !0,
  explicitAutoOverrides: []
};
function Ve(a) {
  return String(a || "").trim().toLowerCase();
}
function Be(a) {
  const t = /* @__PURE__ */ new Set(), e = [];
  for (const n of a) {
    const o = String(n || "").trim();
    if (!o) continue;
    const r = o.toLowerCase();
    t.has(r) || (t.add(r), e.push(o));
  }
  return e;
}
function ks(a, t) {
  const e = Ve(a);
  return e ? t === "nexusmind_anthropic" ? !0 : e === "gpt-6.1-terra" || e.startsWith("claude-opus") || e.startsWith("claude-sonnet-5") || e === "claude-sonnet-4-6" || e.startsWith("gpt-6") || e.startsWith("gpt-5") : !1;
}
function wt() {
  var a, t, e, n;
  try {
    const o = (t = (a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : a.getItem) == null ? void 0 : t.call(a, Ko);
    if (!o) {
      const c = [];
      try {
        const s = (n = (e = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : e.getItem) == null ? void 0 : n.call(e, "nexusmind_routing_policy");
        if (s) {
          const u = JSON.parse(s);
          Array.isArray(u == null ? void 0 : u.autoAssignBlocked) && c.push(...u.autoAssignBlocked.map(String));
        }
      } catch {
      }
      return {
        ...sn,
        blockedModels: Be(c)
      };
    }
    const r = JSON.parse(o);
    return {
      version: 1,
      vipModels: Array.isArray(r == null ? void 0 : r.vipModels) ? Be(r.vipModels) : [...wn],
      blockedModels: Array.isArray(r == null ? void 0 : r.blockedModels) ? Be(r.blockedModels) : [],
      vipAgentPatterns: Array.isArray(r == null ? void 0 : r.vipAgentPatterns) && r.vipAgentPatterns.length > 0 ? Be([...r.vipAgentPatterns, "OrgFy Bento"]) : [...$a],
      vipFallbackChain: Array.isArray(r == null ? void 0 : r.vipFallbackChain) && r.vipFallbackChain.length > 0 ? Be(r.vipFallbackChain) : [...Cn],
      autoProtectAnthropic: (r == null ? void 0 : r.autoProtectAnthropic) !== !1,
      explicitAutoOverrides: Array.isArray(r == null ? void 0 : r.explicitAutoOverrides) ? Be(r.explicitAutoOverrides) : []
    };
  } catch {
    return { ...sn };
  }
}
async function va(a, t, e) {
  var l, i, m, d;
  const n = {
    version: 1,
    vipModels: Be(t.vipModels || []),
    blockedModels: Be(t.blockedModels || []),
    vipAgentPatterns: Be(t.vipAgentPatterns || $a),
    vipFallbackChain: Be(t.vipFallbackChain || Cn),
    autoProtectAnthropic: t.autoProtectAnthropic !== !1,
    explicitAutoOverrides: Be(t.explicitAutoOverrides || [])
  };
  let o = Array.isArray(e) ? Be(e) : [];
  if (!Array.isArray(e))
    try {
      const f = (i = (l = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : l.getItem) == null ? void 0 : i.call(l, "nexusmind_disabled_models");
      if (f) {
        const p = JSON.parse(f);
        Array.isArray(p) && (o = Be(p.map(String)));
      }
    } catch {
    }
  try {
    (d = (m = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : m.setItem) == null || d.call(m, Ko, JSON.stringify(n));
  } catch {
  }
  const r = {
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    vipModels: n.vipModels,
    blockedModels: Be([...n.blockedModels, ...o]),
    disabledModels: o,
    vipPolicy: n
  }, c = JSON.stringify(r, null, 2) + `
`, s = a == null ? void 0 : a.host;
  let u = !1;
  if (typeof (s == null ? void 0 : s.writeFile) == "function")
    try {
      await s.writeFile(xs, c), u = !0;
    } catch {
    }
  if (!u && typeof (s == null ? void 0 : s.spawn) == "function")
    try {
      const f = [
        "import os",
        "path = os.path.expanduser('~/.buzz/.scratch/nexusmind-routing-policy.json')",
        "os.makedirs(os.path.dirname(path), exist_ok=True)",
        `data = ${JSON.stringify(c)}`,
        "tmp = path + '.tmp'",
        "with open(tmp, 'w', encoding='utf-8') as f: f.write(data)",
        "os.replace(tmp, path)"
      ].join(`
`);
      await (await s.spawn("python", { args: [f] })).exited;
    } catch {
    }
}
function Nt(a, t = sn) {
  const e = Ve(a);
  if (!e) return !1;
  for (const n of t.vipAgentPatterns || $a) {
    const o = Ve(n);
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
function Rt(a, t, e, n) {
  const o = Ve(a);
  return !o || (n || []).some((r) => Ve(r) === o) || (e.blockedModels || []).some((r) => Ve(r) === o) ? "blocked" : (e.explicitAutoOverrides || []).some((r) => Ve(r) === o) ? "auto" : (e.vipModels || []).some((r) => Ve(r) === o) || e.autoProtectAnthropic && t === "nexusmind_anthropic" ? "vip" : "auto";
}
function ln(a, t, e) {
  const n = Ve(t), o = (u) => (u || []).filter((l) => Ve(l) !== n), r = o(a.vipModels), c = o(a.blockedModels), s = o(a.explicitAutoOverrides);
  return e === "vip" ? r.push(t) : e === "blocked" ? c.push(t) : s.push(t), {
    ...a,
    vipModels: Be(r),
    blockedModels: Be(c),
    explicitAutoOverrides: Be(s)
  };
}
function Wo(a, t) {
  let e = {
    ...a,
    autoProtectAnthropic: !0,
    vipModels: Be([...a.vipModels, ...wn])
  };
  for (const n of t || [])
    ks(n.id, n.primaryGroup) && (e = ln(e, n.id, "vip"));
  return e;
}
function cn(a, t) {
  const e = String(t || "").trim();
  if (!e) return a;
  const n = Ve(e);
  return (a.vipAgentPatterns || []).some((r) => Ve(r) === n) ? {
    ...a,
    vipAgentPatterns: a.vipAgentPatterns.filter((r) => Ve(r) !== n)
  } : {
    ...a,
    vipAgentPatterns: Be([...a.vipAgentPatterns, e])
  };
}
function Ea(a) {
  if (!Array.isArray(a)) return [];
  const t = /* @__PURE__ */ new Set(), e = [];
  for (const n of a) {
    if (!n || typeof n != "object") continue;
    const o = String(n.model || "").trim(), r = String(n.provider || "").trim() || "nexusmind_openai";
    if (!o) continue;
    const c = `${o.toLowerCase()}::${r.toLowerCase()}`;
    t.has(c) || (t.add(c), e.push({
      model: o,
      provider: r,
      ...typeof n.score == "number" ? { score: n.score } : {},
      ...typeof n.manual == "boolean" ? { manual: n.manual } : {}
    }));
  }
  return e;
}
function _s(a) {
  const t = (a && typeof a == "object" ? a.tierFallbackGroups : null) || {};
  return {
    "tier/vip-iris": Ea(t["group/vip-iris"]),
    "tier/diretoria": Ea(t["group/vip-leadership"]),
    manualTierGroups: Array.isArray(a == null ? void 0 : a.manualTierGroups) ? a.manualTierGroups.map(String) : [],
    updatedAt: typeof (a == null ? void 0 : a.updatedAt) == "string" ? a.updatedAt : void 0
  };
}
function Ss(a, t, e) {
  const n = a && typeof a == "object" ? { ...a } : {}, o = n.tierFallbackGroups && typeof n.tierFallbackGroups == "object" ? { ...n.tierFallbackGroups } : {}, r = Ea(e).map((s) => ({
    ...s,
    manual: !0
  }));
  o[t] = r;
  const c = new Set(
    Array.isArray(n.manualTierGroups) ? n.manualTierGroups.map(String) : []
  );
  return c.add(t), {
    ...n,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    manualTierGroups: Array.from(c),
    tierFallbackGroups: o
  };
}
function ws(a, t) {
  const e = String(a || "").split(/[,\n]+/).map((r) => r.trim()).filter(Boolean), n = /* @__PURE__ */ new Set(), o = [];
  for (const r of e) {
    let c = r, s = "";
    const u = r.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (u)
      c = u[1].trim(), s = u[2].trim();
    else if (r.includes("@") && !r.startsWith("@")) {
      const [i, m] = r.split("@", 2);
      c = i.trim(), s = m.trim();
    }
    if (!c) continue;
    s || (s = String(t(c) || "nexusmind_openai").trim()), s.startsWith("nexusmind_") || (s = `nexusmind_${s}`);
    const l = c.toLowerCase();
    n.has(l) || (n.add(l), o.push({ model: c, provider: s, manual: !0 }));
  }
  return o;
}
async function Vo(a) {
  const t = a == null ? void 0 : a.host;
  if (typeof (t == null ? void 0 : t.readFile) == "function")
    for (const e of Go)
      try {
        const n = await t.readFile(e);
        if (!n) continue;
        const o = typeof n == "string" ? n : new TextDecoder().decode(n), r = JSON.parse(o);
        if (r && typeof r == "object") return r;
      } catch {
      }
  if (typeof (t == null ? void 0 : t.spawn) == "function")
    try {
      const e = [
        "import os",
        "p = os.path.expanduser('~/.buzz/.scratch/model-control-plane.json')",
        "print(open(p, 'r', encoding='utf-8').read()) if os.path.exists(p) else print('')"
      ].join(`
`);
      let n = "";
      await (await t.spawn("python", {
        args: [e],
        onStdout: (c) => {
          n += c;
        }
      })).exited;
      const r = n.trim();
      if (r) {
        const c = JSON.parse(r);
        if (c && typeof c == "object") return c;
      }
    } catch {
    }
  return null;
}
async function Cs(a) {
  const t = await Vo(a);
  return t ? _s(t) : null;
}
async function Ms(a, t, e) {
  const n = bs[t], o = Ea(e).map((c) => ({
    model: c.model,
    provider: c.provider
  }));
  if (o.length === 0)
    return { ok: !1, message: `Informe ao menos 1 modelo para ${t}.`, groupKey: n };
  const r = a == null ? void 0 : a.host;
  if (typeof (r == null ? void 0 : r.spawn) == "function") {
    const c = await jo(a, n, o);
    return { ok: c.ok, message: c.message, groupKey: n };
  }
  if (typeof (r == null ? void 0 : r.writeFile) == "function")
    try {
      const c = await Vo(a) || {}, s = Ss(c, n, o);
      return await r.writeFile(Go[1], JSON.stringify(s, null, 2) + `
`), {
        ok: !0,
        message: `Escada ${t} (${n}) gravada em model-control-plane.json (${o.length} modelos).`,
        groupKey: n
      };
    } catch (c) {
      return { ok: !1, message: `Erro ao gravar model-control-plane.json: ${(c == null ? void 0 : c.message) || c}`, groupKey: n };
    }
  return { ok: !1, message: "Host indisponível para gravar model-control-plane.json.", groupKey: n };
}
const dn = 48e3;
function As(a, t = dn) {
  const e = String(a ?? ""), n = Math.max(256, Math.floor(Number(t) || dn));
  if (e.length <= n) return e;
  const o = (d) => `

[... ${d} caracteres centrais omitidos para respeitar o limite de ${n} chars ...]

`, r = o(e.length), c = Math.max(64, n - r.length), s = Math.floor(c * 0.4), u = c - s, l = Math.max(0, e.length - s - u), i = o(l), m = e.slice(0, s) + i + e.slice(e.length - u);
  return m.length <= n ? m : m.slice(0, n);
}
function rt(a) {
  const t = String(a || "").trim().toLowerCase();
  return t.includes(":free") || t.includes("-free") || t.includes("/free") || t.endsWith("free") || t.startsWith("pol/") || t.startsWith("pollinations/");
}
function je(a) {
  const t = String(a || "").trim().toLowerCase();
  return t ? t === "haiku" || t === "flash" || t === "nex-n2-pro" || t === "grok-4.5" || t === "grok-4.5-latest" || t.startsWith("pol/") || t.startsWith("pollinations/") || t.includes("pol/community/") || t.includes("pollinations/community/") || t.includes("gemini-3.8-flash-medium") || t.includes("gemini-4-hydrogen-medium") || t.includes("mistral-large-4-1t-a52b") || t.includes("gemini-3-pro-low") || t.includes("gemini-3-pro-high") || t.includes("claude-sonnet-5-5") || t.includes("claude-opus-5-5") || t.includes("minimax-m3.1-flash") || t.startsWith("auto/") || t.includes("tab_flash") || t.includes("tab_jump") || t.includes("autocomplete") || t.includes("fim-") || t.includes("embedding") || t.includes("rerank") || t.includes("whisper") || t.includes("tts") || t.includes("imagen") || t.includes("-image") || t.includes("dall-e") || t.includes("moderation") || t.includes("safety-guard") || t.endsWith(":batch") : !0;
}
function Mn(a, t) {
  const e = String(a || "").toLowerCase();
  let n = 55, o = 50;
  return /(opus|gpt-5|gpt-6|claude-sonnet-5|claude-opus-5|gemini-3\.?5?-pro|gemini-2\.5-pro|grok-4\.5)/.test(e) ? n = 92 : /(claude-sonnet-4-6|sonnet|deepseek-r1|deepseek-v3|qwen3-coder|mistral-large|grok-4|codestral)/.test(e) ? n = 84 : /(gemini-3\.8-flash|gemini-2\.5-flash|haiku|flash|devstral|nemotron|kimi)/.test(e) ? n = 74 : /(mini|lite|nano|8b|7b|3b)/.test(e) && (n = 58), t === "decision" || t === "tier1_fast" ? /(flash|haiku|mini|fast|lite|gemma|devstral)/.test(e) ? o = 95 : /(sonnet|mistral-large)/.test(e) ? o = 70 : /(opus|thinking|r1)/.test(e) && (o = 35) : t === "tier2_balanced" ? /(claude-sonnet-4-6|sonnet|mistral-large|gemini-3\.8-flash-medium|grok-4|qwen3-coder)/.test(e) ? o = 95 : /(pro|opus|flash)/.test(e) && (o = 75) : t === "tier3_frontier" ? /(opus|gpt-5|gpt-6|claude-sonnet-5|gemini-3\.?5?-pro|grok-4\.5)/.test(e) ? o = 98 : /(sonnet-4-6|thinking|reasoning|mistral-large)/.test(e) ? o = 82 : /(nano|tiny|mini|lite)/.test(e) && (o = 25) : t === "reasoning" && (/(thinking|reasoning|r1|opus-4-6|opus-5|o3|gpt-5)/.test(e) ? o = 98 : /(sonnet|pro|grok-4)/.test(e) && (o = 75)), { capability: n, tierMatch: o };
}
function Ns() {
  var a, t;
  try {
    const e = (t = (a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : a.getItem) == null ? void 0 : t.call(a, "nexusmind_disabled_models");
    if (!e) return /* @__PURE__ */ new Set();
    const n = JSON.parse(e);
    return Array.isArray(n) ? new Set(n.map((o) => String(o))) : /* @__PURE__ */ new Set();
  } catch {
    return /* @__PURE__ */ new Set();
  }
}
async function Ho(a, t, e) {
  const n = a == null ? void 0 : a.host;
  if (typeof (n == null ? void 0 : n.request) != "function")
    return { online: !1, latencyMs: null, error: "ctx.host.request indisponível" };
  const o = e.platformKey === "anthropic" || e.id === "nexusmind_anthropic", r = o ? "https://api.nexusmind.digital/v1/messages" : "https://api.nexusmind.digital/v1/chat/completions", c = o ? {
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
    const u = o ? {
      model: t,
      messages: [{ role: "user", content: "ok" }],
      max_tokens: 16,
      tools: [{ name: "ping", description: "healthcheck", input_schema: { type: "object", properties: {} } }]
    } : {
      model: t,
      messages: [{ role: "user", content: "ok" }],
      max_tokens: 5,
      tools: [{ type: "function", function: { name: "ping", description: "healthcheck", parameters: { type: "object", properties: {} } } }]
    }, l = await n.request({
      url: r,
      method: "POST",
      headers: c,
      body: JSON.stringify(u),
      timeoutMs: 9e3
    }), i = Date.now() - s;
    return (l == null ? void 0 : l.status) >= 200 && (l == null ? void 0 : l.status) < 300 ? { online: !0, latencyMs: i } : { online: !1, latencyMs: i, error: `HTTP ${(l == null ? void 0 : l.status) ?? "err"}` };
  } catch (u) {
    return { online: !1, latencyMs: Date.now() - s, error: String((u == null ? void 0 : u.message) || u).slice(0, 100) };
  }
}
async function Pa(a, t, e = {}) {
  var O, x;
  const n = e.tier || "tier2_balanced";
  let o = {};
  try {
    const y = (x = (O = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : O.getItem) == null ? void 0 : x.call(O, "nexusmind_routing_policy");
    y && (o = JSON.parse(y) || {});
  } catch {
  }
  const r = !!e.is_vip, c = r ? !1 : e.prefer_free !== void 0 ? !!e.prefer_free : !!o.forceFree, s = r ? !0 : e.avoid_free !== !1 && !c, u = Math.max(1, Math.min(8, Number(e.max_probes || 5))), l = Ns(), i = new Set((o.autoAssignBlocked || []).map((y) => String(y || "").trim().toLowerCase()).filter(Boolean)), m = /* @__PURE__ */ new Set([
    ...(e.exclude_models || []).map((y) => String(y || "").trim().toLowerCase()).filter(Boolean),
    ...i
  ]), d = a == null ? void 0 : a.host, f = /* @__PURE__ */ new Map();
  if (typeof (d == null ? void 0 : d.request) == "function" && await Promise.all(
    Object.values(t).filter((y) => !!y.defaultKey).map(async (y) => {
      try {
        const h = await d.request({
          url: "https://api.nexusmind.digital/v1/models",
          method: "GET",
          headers: {
            Authorization: `Bearer ${y.defaultKey}`,
            "User-Agent": "BuzzDesktop/NexusMindRouter"
          },
          timeoutMs: 8e3
        });
        if ((h == null ? void 0 : h.status) >= 200 && (h == null ? void 0 : h.status) < 300 && (h != null && h.body)) {
          const M = JSON.parse(h.body);
          for (const k of Array.isArray(M == null ? void 0 : M.data) ? M.data : []) {
            const v = String((k == null ? void 0 : k.id) || "").trim();
            !v || je(v) || l.has(v) || m.has(v.toLowerCase()) || f.has(v) || f.set(v, { id: v, group: y });
          }
        }
      } catch {
      }
    })
  ), f.size === 0)
    for (const y of Object.values(t))
      !l.has(y.defaultModel) && !m.has(y.defaultModel.toLowerCase()) && f.set(y.defaultModel, { id: y.defaultModel, group: y });
  let p = Array.from(f.values());
  if (c) {
    const y = p.filter((h) => rt(h.id));
    y.length > 0 && (p = y);
  } else if (s) {
    const y = p.filter((h) => !rt(h.id));
    y.length > 0 && (p = y);
  }
  const g = p.map((y) => {
    const { capability: h, tierMatch: M } = Mn(y.id, n), k = M * 0.65 + h * 0.35;
    return { ...y, capability: h, tierMatch: M, preScore: k };
  }).sort((y, h) => h.preScore - y.preScore).slice(0, u), C = await Promise.all(
    g.map(async (y) => {
      const h = await Ho(a, y.id, y.group), M = n === "decision" || n === "tier1_fast" ? 8 : 3.5, k = h.latencyMs !== null ? Math.min(35, h.latencyMs / 1e3 * M) : 35, v = h.online ? Number((y.preScore - k).toFixed(2)) : -1;
      return {
        model: y.id,
        group: y.group.id,
        platform: y.group.platformKey,
        tierMatch: y.tierMatch,
        capabilityScore: y.capability,
        latencyMs: h.latencyMs,
        combinedScore: v,
        online: h.online,
        isFree: rt(y.id),
        error: h.error
      };
    })
  );
  C.sort((y, h) => y.online !== h.online ? y.online ? -1 : 1 : h.combinedScore !== y.combinedScore ? h.combinedScore - y.combinedScore : (y.latencyMs ?? 999999) - (h.latencyMs ?? 999999));
  const _ = C.find((y) => y.online) || null;
  return {
    ok: !!_,
    tier: n,
    selectedModel: (_ == null ? void 0 : _.model) || null,
    selectedGroup: (_ == null ? void 0 : _.group) || null,
    selectedPlatform: (_ == null ? void 0 : _.platform) || null,
    selectedLatencyMs: (_ == null ? void 0 : _.latencyMs) ?? null,
    selectedScore: (_ == null ? void 0 : _.combinedScore) ?? null,
    candidatesTested: C.length,
    ranking: C,
    message: _ ? `Melhor modelo para '${n}': ${_.model} (${_.group}, ${_.latencyMs}ms, score ${_.combinedScore}).` : `Nenhum dos ${C.length} modelos testados respondeu HTTP 200 para '${n}'.`
  };
}
async function Ts(a, t, e) {
  var d, f, p;
  const n = e.is_vip ?? Nt(e.agente, wt()), o = await Pa(a, t, { ...e, is_vip: n });
  if (!o.ok || !o.selectedModel)
    return { ...o, applied: !1, agentKey: null, previousModel: null };
  const r = a == null ? void 0 : a.agents, c = ((d = r == null ? void 0 : r.snapshot) == null ? void 0 : d.call(r)) || {}, s = [...c.running || [], ...c.agents || []], u = String(e.agente || "").trim().toLowerCase(), l = s.find(
    (g) => String((g == null ? void 0 : g.key) || "").toLowerCase() === u || String((g == null ? void 0 : g.name) || "").toLowerCase() === u || String((g == null ? void 0 : g.name) || "").toLowerCase().includes(u)
  );
  if (!l || typeof (r == null ? void 0 : r.save) != "function")
    return {
      ...o,
      applied: !1,
      agentKey: (l == null ? void 0 : l.key) || null,
      previousModel: ((f = l == null ? void 0 : l.config) == null ? void 0 : f.model) || null,
      message: `${o.message} (Agente '${e.agente}' não encontrado ou ctx.agents.save indisponível).`
    };
  const i = ((p = l == null ? void 0 : l.config) == null ? void 0 : p.model) || null, m = {
    ...l.config && typeof l.config == "object" ? l.config : {},
    model: o.selectedModel,
    provider: o.selectedGroup || "nexusmind_antigravity"
  };
  return await r.save(l.key, { config: m }), {
    ...o,
    applied: !0,
    agentKey: l.key,
    previousModel: i,
    message: `Agente '${l.name || l.key}' atualizado de '${i || "padrão"}' para '${o.selectedModel}' (${o.selectedGroup}, ${o.selectedLatencyMs}ms).`
  };
}
const Qo = "nexusmind_decisions_config_v1", zs = "/Users/heltonfraga/.buzz/.scratch/nexusmind-decisions-config.json";
function Va(a) {
  var e, n;
  const t = {
    primaryModel: "claude-sonnet-4-6",
    fallbackModels: ["claude-sonnet-5-5", "gemini-2.5-flash", "gemini-3.8-flash-medium"],
    autoRankFallback: !0
  };
  try {
    const o = (n = (e = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : e.getItem) == null ? void 0 : n.call(e, Qo);
    if (!o) return t;
    const r = JSON.parse(o), c = String((r == null ? void 0 : r.primaryModel) || "").trim(), s = c && !je(c) ? c : t.primaryModel, u = Array.isArray(r == null ? void 0 : r.fallbackModels) ? r.fallbackModels.map((m) => String(m || "").trim()).filter((m) => !!m && !je(m) && m !== "gpt-6.1-terra" && m !== "grok-4.1-fast") : [], l = u.length > 0 ? u : t.fallbackModels, i = (r == null ? void 0 : r.autoRankFallback) !== !1;
    return { primaryModel: s, fallbackModels: l, autoRankFallback: i };
  } catch {
    return t;
  }
}
function Es(a, t) {
  var e, n;
  try {
    (n = (e = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : e.setItem) == null || n.call(e, Qo, JSON.stringify(t));
  } catch {
  }
  try {
    const o = a == null ? void 0 : a.host;
    typeof (o == null ? void 0 : o.writeFile) == "function" && o.writeFile(zs, JSON.stringify(t, null, 2));
  } catch {
  }
}
function Hn(a, t, e) {
  const n = String(a || "").toLowerCase(), o = Object.values(t), r = (c) => o.find((s) => s.platformKey === c && s.defaultKey) || o.find((s) => s.platformKey === c);
  if (n.includes("grok")) {
    const c = t.nexusmind_grok || r("grok");
    if (c) return c;
  }
  if (n.includes("claude")) {
    const c = t.nexusmind_anthropic || r("anthropic");
    if (c) return c;
  }
  if (n.includes("antigravity") || n.includes("thinking") || n.includes("-high") || n.includes("-medium") || n.includes("-low")) {
    const c = t.nexusmind_antigravity || r("antigravity");
    if (c) return c;
  }
  if (n.includes("gemini")) {
    const c = t.nexusmind_gemini || r("gemini") || t.nexusmind_antigravity || r("antigravity");
    if (c) return c;
  }
  return t.nexusmind_openai ? t.nexusmind_openai : o.find((c) => !!c.defaultKey) || e;
}
function Ps(a) {
  var e, n, o, r;
  const t = /* @__PURE__ */ new Set();
  for (const c of Object.values(a))
    c != null && c.defaultModel && !je(c.defaultModel) && t.add(c.defaultModel);
  for (const c of [
    "gemini-2.5-flash",
    "gemini-3.8-flash-medium",
    "claude-sonnet-4-6",
    "claude-sonnet-5-5"
  ])
    t.add(c);
  try {
    const c = (n = (e = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : e.getItem) == null ? void 0 : n.call(e, "nexusmind_model_ranking");
    if (c) {
      const s = JSON.parse(c);
      for (const u of Array.isArray(s == null ? void 0 : s.models) ? s.models : [])
        u != null && u.model && !je(u.model) && (u == null ? void 0 : u.online) !== !1 && !(u != null && u.isDisabled) && !rt(u.model) && t.add(String(u.model));
    }
  } catch {
  }
  try {
    const c = (r = (o = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : o.getItem) == null ? void 0 : r.call(o, "nexusmind_cached_models");
    if (c) {
      const s = JSON.parse(c);
      for (const u of Array.isArray(s) ? s : [])
        u != null && u.id && !je(u.id) && !rt(u.id) && t.add(String(u.id));
    }
  } catch {
  }
  return Array.from(t);
}
function Ls() {
  var a, t;
  try {
    const e = (t = (a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : a.getItem) == null ? void 0 : t.call(a, "nexusmind_model_ranking");
    if (!e) return [];
    const n = JSON.parse(e);
    return Array.isArray(n == null ? void 0 : n.models) ? n.models.filter((o) => (o == null ? void 0 : o.model) && (o == null ? void 0 : o.online) !== !1 && !(o != null && o.isDisabled) && !rt(o.model)).slice(0, 6).map((o) => String(o.model)) : [];
  } catch {
    return [];
  }
}
function Fs(a, t) {
  const e = t.nexusmind_antigravity || Object.values(t)[0], n = (e == null ? void 0 : e.defaultModel) || "gemini-3.8-flash-medium", o = /* @__PURE__ */ new Set(), r = () => {
    for (const u of Array.from(o))
      try {
        u();
      } catch {
      }
  }, c = a == null ? void 0 : a.react, s = c != null && c.createElement ? function() {
    const l = c.createElement, [i, m] = c.useState(() => Va()), [d, f] = c.useState(
      () => Va().fallbackModels.join(", ")
    ), [p, g] = c.useState(""), [C, _] = c.useState({
      busy: !1,
      text: ""
    }), O = c.useMemo(() => Ps(t), []), x = (v, b) => {
      m(v), f(v.fallbackModels.join(", ")), Es(a, v), r(), g(b);
    }, y = () => {
      const v = String(i.primaryModel || "").trim() || n, b = d.split(/[,\n]+/).map((A) => A.trim()).filter((A) => !!A && A.toLowerCase() !== v.toLowerCase());
      x(
        {
          primaryModel: v,
          fallbackModels: Array.from(new Set(b)),
          autoRankFallback: i.autoRankFallback
        },
        `Salvo: ${v} (+ ${b.length} fallback${b.length === 1 ? "" : "s"})`
      );
    }, h = async () => {
      _({ busy: !0, text: "Testando modelos mais rápidos no NexusMind..." });
      try {
        const v = await Pa(a, t, { tier: "decision", max_probes: 5 });
        if (v.ok && v.selectedModel) {
          const b = v.ranking.filter((S) => S.online && S.model !== v.selectedModel).map((S) => S.model), A = Array.from(/* @__PURE__ */ new Set([...b, ...i.fallbackModels])).filter(
            (S) => S !== v.selectedModel
          );
          x(
            { primaryModel: v.selectedModel, fallbackModels: A.slice(0, 5), autoRankFallback: !0 },
            `Auto-selecionado: ${v.selectedModel} (${v.selectedLatencyMs}ms)`
          ), _({ busy: !1, ok: !0, text: `Online: ${v.selectedModel} (${v.selectedLatencyMs}ms)` });
        } else
          _({ busy: !1, ok: !1, text: v.message });
      } catch (v) {
        _({ busy: !1, ok: !1, text: `Erro ao testar: ${(v == null ? void 0 : v.message) || v}` });
      }
    }, M = async () => {
      const v = String(i.primaryModel || "").trim() || n, b = Hn(v, t, e);
      _({ busy: !0, text: `Pingando ${v} via ${b.id}...` });
      const A = await Ho(a, v, b);
      _({
        busy: !1,
        ok: A.online,
        text: A.online ? `OK · ${v} respondeu em ${A.latencyMs}ms (${b.id})` : `FALHA · ${v} (${A.error || "indisponível"}) — failover automático entrará em ação se ocorrer em produção.`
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
    return l(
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
      l(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "6px" } },
        l("label", { style: { fontSize: "12px", fontWeight: "600", color: "#e5e7eb" } }, "Modelo Principal (Customizável)"),
        l("input", {
          type: "text",
          value: i.primaryModel,
          placeholder: "Ex.: gemini-3.8-flash-medium, gpt-6.1-terra, claude-sonnet-5-5",
          onChange: (v) => {
            g(""), m({ ...i, primaryModel: v.target.value });
          },
          style: k
        }),
        l(
          "select",
          {
            value: O.includes(i.primaryModel) ? i.primaryModel : "",
            onChange: (v) => {
              v.target.value && (g(""), m({ ...i, primaryModel: v.target.value }));
            },
            style: { ...k, cursor: "pointer" }
          },
          l("option", { value: "" }, "— Escolher da lista do NexusMind Gateway —"),
          ...O.map((v) => l("option", { key: v, value: v }, v))
        )
      ),
      l(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "6px" } },
        l(
          "label",
          { style: { fontSize: "12px", fontWeight: "600", color: "#e5e7eb" } },
          "Cadeia de Fallback Automático (separados por vírgula)"
        ),
        l("input", {
          type: "text",
          value: d,
          placeholder: "gpt-6.1-terra, claude-sonnet-5-5, grok-4.1-fast",
          onChange: (v) => {
            g(""), f(v.target.value);
          },
          style: k
        })
      ),
      l(
        "label",
        { style: { display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "#cbd5e1", cursor: "pointer" } },
        l("input", {
          type: "checkbox",
          checked: i.autoRankFallback,
          onChange: (v) => {
            g(""), m({ ...i, autoRankFallback: !!v.target.checked });
          }
        }),
        "Usar Ranking NexusMind automaticamente como failover se principal + fallbacks falharem"
      ),
      l(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
        l(
          "button",
          {
            type: "button",
            onClick: y,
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
        l(
          "button",
          {
            type: "button",
            onClick: M,
            disabled: C.busy,
            style: {
              padding: "7px 12px",
              borderRadius: "6px",
              border: "1px solid rgba(56,189,248,0.45)",
              backgroundColor: "rgba(56,189,248,0.12)",
              color: "#38bdf8",
              fontSize: "12px",
              fontWeight: "600",
              cursor: C.busy ? "wait" : "pointer"
            }
          },
          C.busy ? "Testando..." : "Testar Modelo"
        ),
        l(
          "button",
          {
            type: "button",
            onClick: h,
            disabled: C.busy,
            style: {
              padding: "7px 12px",
              borderRadius: "6px",
              border: "1px solid rgba(255,255,255,0.16)",
              backgroundColor: "rgba(255,255,255,0.06)",
              color: "#e5e7eb",
              fontSize: "12px",
              fontWeight: "600",
              cursor: C.busy ? "wait" : "pointer"
            }
          },
          "⚡ Auto (Melhor Online)"
        )
      ),
      p && l("div", { style: { fontSize: "11px", color: "#34d399", fontFamily: "monospace" } }, p),
      C.text && l(
        "div",
        {
          style: {
            fontSize: "11px",
            color: C.ok === !1 ? "#fca5a5" : C.ok === !0 ? "#34d399" : "#93c5fd",
            fontFamily: "monospace"
          }
        },
        C.text
      )
    );
  } : void 0;
  return {
    id: "nexusmind-fast",
    label: "NexusMind Fast Decisions",
    description: "Modelo customizável via NexusMind Gateway com fallback automático para Attention e roteamento OrgFy.",
    order: 5,
    status: () => e != null && e.defaultKey ? "ready" : "needs-setup",
    subscribe: (u) => (o.add(u), () => {
      o.delete(u);
    }),
    ...s ? { Settings: s } : {},
    decide: async (u, l) => {
      var _;
      const i = a == null ? void 0 : a.host;
      if (typeof (i == null ? void 0 : i.request) != "function")
        return { outcome: "failed", reason: "unavailable" };
      const d = [
        "Você é um motor de decisão determinístico ultrarrápido. Responda APENAS um objeto JSON válido (sem markdown, sem comentários) mapeando cada chave de pergunta para sua resposta exata.",
        "Perguntas:",
        ...Object.entries(u.questions || {}).map(([O, x]) => {
          var y;
          return x.type === "yes_no" ? `- "${O}" (yes_no): ${x.instructions} -> retorne {"type":"yes_no","probability": <numero 0..1>}` : x.type === "choice" ? `- "${O}" (choice): ${x.instructions} | opcoes: ${JSON.stringify(x.options)} -> retorne {"type":"choice","choice":"<uma das chaves>","confidence":<0..1>,"probabilities":{}}` : `- "${O}" (score): ${x.instructions} | niveis 0..${(((y = x.levels) == null ? void 0 : y.length) || 2) - 1}: ${JSON.stringify(x.levels)} -> retorne {"type":"score","score":<numero 0..N-1>,"confidence":<0..1>,"probabilities":{}}`;
        }),
        "",
        "Texto para julgar (state):",
        As(u.state, dn)
      ].join(`
`), f = async (O, x) => {
        var R, q, K, oe, F, ee, P, ue, ge;
        if ((R = l == null ? void 0 : l.signal) != null && R.aborted)
          return { outcome: "failed", reason: "timeout" };
        const y = O.platformKey === "anthropic" || O.id === "nexusmind_anthropic", h = y ? "https://api.nexusmind.digital/v1/messages" : "https://api.nexusmind.digital/v1/chat/completions", M = y ? {
          "x-api-key": O.defaultKey,
          Authorization: `Bearer ${O.defaultKey}`,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
          "User-Agent": "BuzzDesktop/NexusMindDecisions"
        } : {
          Authorization: `Bearer ${O.defaultKey}`,
          "Content-Type": "application/json",
          "User-Agent": "BuzzDesktop/NexusMindDecisions"
        }, k = y ? {
          model: x,
          max_tokens: 600,
          system: "Retorne estritamente JSON válido seguindo o schema solicitado.",
          messages: [{ role: "user", content: d }]
        } : {
          model: x,
          temperature: 0,
          max_tokens: 600,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: "Retorne estritamente JSON válido seguindo o schema solicitado." },
            { role: "user", content: d }
          ]
        }, v = await i.request({
          url: h,
          method: "POST",
          headers: M,
          body: JSON.stringify(k),
          timeoutMs: Math.min(5500, Math.max(2e3, Number(u.timeoutMs || 5500)))
        });
        if (!v || v.status < 200 || v.status >= 300 || !v.body)
          return null;
        const b = JSON.parse(v.body), S = (y ? String(((oe = (K = (q = b == null ? void 0 : b.content) == null ? void 0 : q.find) == null ? void 0 : K.call(q, (he) => (he == null ? void 0 : he.type) === "text")) == null ? void 0 : oe.text) || ((ee = (F = b == null ? void 0 : b.content) == null ? void 0 : F[0]) == null ? void 0 : ee.text) || "").trim() : String(((ge = (ue = (P = b == null ? void 0 : b.choices) == null ? void 0 : P[0]) == null ? void 0 : ue.message) == null ? void 0 : ge.content) || "").trim()).replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim(), L = S.indexOf("{"), B = S.lastIndexOf("}"), G = L >= 0 && B > L ? S.slice(L, B + 1) : S, E = JSON.parse(G);
        if (!E || typeof E != "object") return null;
        const T = {};
        for (const [he, ve] of Object.entries(u.questions || {})) {
          const I = E[he];
          if (!I || typeof I != "object") return null;
          if (ve.type === "yes_no") {
            const H = Math.max(0, Math.min(1, Number(I.probability ?? (I.answer ? 1 : 0))));
            T[he] = { type: "yes_no", probability: Number.isFinite(H) ? H : 0.5 };
          } else if (ve.type === "choice") {
            const H = Object.keys(ve.options || {}), W = H.includes(String(I.choice)) ? String(I.choice) : H[0], te = Number(I.confidence ?? 0.8), j = Number.isFinite(te) ? Math.max(0, Math.min(1, te)) : 0.8, ce = {};
            if (I.probabilities && typeof I.probabilities == "object") {
              for (const [Y, ie] of Object.entries(I.probabilities))
                if (H.includes(Y)) {
                  const N = Number(ie);
                  Number.isFinite(N) && (ce[Y] = Math.max(0, Math.min(1, N)));
                }
            }
            Object.keys(ce).length === 0 && W && (ce[W] = j), T[he] = {
              type: "choice",
              choice: W,
              confidence: j,
              probabilities: ce
            };
          } else if (ve.type === "score") {
            const H = Array.isArray(ve.levels) ? ve.levels.map(String) : [], W = Math.max(1, H.length - 1), te = Number(I.score ?? 0), j = Number.isFinite(te) ? Math.max(0, Math.min(W, te)) : 0, ce = Number(I.confidence ?? 0.8), Y = Number.isFinite(ce) ? Math.max(0, Math.min(1, ce)) : 0.8, ie = {};
            if (I.probabilities && typeof I.probabilities == "object")
              for (const [N, se] of Object.entries(I.probabilities)) {
                const xe = Number(se);
                if (!Number.isFinite(xe)) continue;
                const Te = Math.max(0, Math.min(1, xe));
                if (/^\d+$/.test(N) && Number(N) >= 0 && Number(N) <= W)
                  ie[N] = Te;
                else {
                  const Fe = H.findIndex((Q) => Q.toLowerCase() === N.toLowerCase());
                  Fe >= 0 && (ie[String(Fe)] = Te);
                }
              }
            Object.keys(ie).length === 0 && (ie[String(Math.round(j))] = Y), T[he] = {
              type: "score",
              score: j,
              confidence: Y,
              probabilities: ie
            };
          }
        }
        return { outcome: "answered", model: x, answers: T };
      }, p = Va(), g = [
        p.primaryModel,
        ...p.fallbackModels,
        ...p.autoRankFallback ? Ls() : [],
        ...Object.values(t).map((O) => O.defaultModel)
      ].map((O) => String(O || "").trim()).filter(Boolean), C = Array.from(new Set(g)).slice(0, 6);
      try {
        for (const O of C) {
          if ((_ = l == null ? void 0 : l.signal) != null && _.aborted)
            return { outcome: "failed", reason: "timeout" };
          const x = Hn(O, t, e);
          try {
            const y = await f(x, O);
            if (y) return y;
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
const un = {
  strategy: "balanced",
  forceFree: !1,
  maxCostPerReqUsd: null,
  autoAssignBlocked: [],
  tierPins: {}
}, Qn = "/Users/heltonfraga/.buzz/.scratch/nexusmind-model-ranking.json", Is = [
  "/Users/heltonfraga/.buzz/.scratch/nm_usage_summary.json",
  "~/.buzz/.scratch/nm_usage_summary.json"
], Os = [
  "/Users/heltonfraga/.buzz/.scratch/nm_usage.json",
  "~/.buzz/.scratch/nm_usage.json"
], $s = "nexusmind_model_ranking", Jo = "nexusmind_routing_policy";
function Ct() {
  var a, t;
  try {
    const e = (t = (a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : a.getItem) == null ? void 0 : t.call(a, Jo);
    if (!e) return { ...un };
    const n = JSON.parse(e);
    return {
      strategy: ["balanced", "speed", "quality", "cost"].includes(n == null ? void 0 : n.strategy) ? n.strategy : "balanced",
      forceFree: !!(n != null && n.forceFree),
      maxCostPerReqUsd: typeof (n == null ? void 0 : n.maxCostPerReqUsd) == "number" && n.maxCostPerReqUsd > 0 ? n.maxCostPerReqUsd : null,
      autoAssignBlocked: Array.isArray(n == null ? void 0 : n.autoAssignBlocked) ? n.autoAssignBlocked.map(String) : [],
      tierPins: n != null && n.tierPins && typeof n.tierPins == "object" ? { ...n.tierPins } : {}
    };
  } catch {
    return { ...un };
  }
}
function Bs(a) {
  var t, e;
  try {
    (e = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.setItem) == null || e.call(t, Jo, JSON.stringify(a));
  } catch {
  }
}
function Jn(a) {
  return typeof a == "string" ? a : a instanceof Uint8Array ? new TextDecoder("utf-8").decode(a) : a instanceof ArrayBuffer ? new TextDecoder("utf-8").decode(new Uint8Array(a)) : ArrayBuffer.isView(a) ? new TextDecoder("utf-8").decode(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)) : String(a ?? "");
}
function Qe(a, t) {
  const e = String(a || "").toLowerCase(), n = Object.values(t), o = (r) => n.find((c) => c.platformKey === r && c.defaultKey) || n.find((c) => c.platformKey === r);
  if (e.includes("grok")) {
    const r = t.nexusmind_grok || o("grok");
    if (r) return r;
  }
  if (e.includes("/") || e.includes(":free")) {
    const r = t.nexusmind_openai || o("openai");
    if (r) return r;
  }
  if (e.includes("antigravity") || e.includes("thinking") || e.includes("-high") || e.includes("-medium") || e.includes("-low")) {
    const r = t.nexusmind_antigravity || o("antigravity");
    if (r) return r;
  }
  if (e.includes("gemini")) {
    const r = t.nexusmind_gemini || o("gemini") || t.nexusmind_antigravity || o("antigravity");
    if (r) return r;
  }
  if (e.includes("claude")) {
    const r = t.nexusmind_anthropic || o("anthropic");
    if (r) return r;
  }
  return t.nexusmind_openai ? t.nexusmind_openai : n.find((r) => !!r.defaultKey) || n[0];
}
async function _t(a) {
  var e;
  const t = a == null ? void 0 : a.host;
  if (typeof (t == null ? void 0 : t.readFile) != "function")
    return { sampleSize: 0, byModel: {} };
  for (const n of Is)
    try {
      const o = await t.readFile(n);
      if (!o) continue;
      const r = JSON.parse(Jn(o));
      if (r && typeof r.byModel == "object" && r.sampleSize > 0)
        return {
          sampleSize: Number(r.sampleSize || 0),
          byModel: r.byModel
        };
    } catch {
    }
  for (const n of Os)
    try {
      const o = await t.readFile(n);
      if (!o || (typeof o == "string" ? o.length : (o == null ? void 0 : o.byteLength) ?? 0) > 12e6) continue;
      const c = JSON.parse(Jn(o)), s = Array.isArray((e = c == null ? void 0 : c.data) == null ? void 0 : e.items) ? c.data.items : Array.isArray(c == null ? void 0 : c.items) ? c.items : Array.isArray(c) ? c : [];
      if (s.length === 0) continue;
      const u = /* @__PURE__ */ new Map();
      for (const i of s) {
        const m = String((i == null ? void 0 : i.model) || "").trim();
        if (!m) continue;
        let d = u.get(m);
        d || (d = { calls: 0, durSum: 0, durN: 0, ttftSum: 0, ttftN: 0, cost: 0, inputTok: 0, cacheReadTok: 0, lastSeen: null }, u.set(m, d)), d.calls += 1;
        const f = Number((i == null ? void 0 : i.actual_cost) ?? (i == null ? void 0 : i.total_cost) ?? 0);
        Number.isFinite(f) && f >= 0 && (d.cost += f);
        const p = Number(i == null ? void 0 : i.duration_ms);
        Number.isFinite(p) && p > 0 && p < 6e5 && (d.durSum += p, d.durN += 1);
        const g = Number(i == null ? void 0 : i.first_token_ms);
        Number.isFinite(g) && g > 0 && g < 12e4 && (d.ttftSum += g, d.ttftN += 1);
        const C = Number((i == null ? void 0 : i.input_tokens) ?? 0), _ = Number((i == null ? void 0 : i.cache_read_tokens) ?? 0);
        Number.isFinite(C) && C > 0 && (d.inputTok += C), Number.isFinite(_) && _ > 0 && (d.cacheReadTok += _), typeof (i == null ? void 0 : i.created_at) == "string" && (!d.lastSeen || i.created_at > d.lastSeen) && (d.lastSeen = i.created_at);
      }
      const l = {};
      for (const [i, m] of u.entries()) {
        const d = m.inputTok + m.cacheReadTok;
        l[i] = {
          calls: m.calls,
          avgDurationMs: m.durN > 0 ? Math.round(m.durSum / m.durN) : null,
          avgFirstTokenMs: m.ttftN > 0 ? Math.round(m.ttftSum / m.ttftN) : null,
          totalCostUsd: Number(m.cost.toFixed(4)),
          avgCostUsd: m.calls > 0 ? Number((m.cost / m.calls).toFixed(6)) : 0,
          cacheHitPct: d > 0 ? Number((m.cacheReadTok / d * 100).toFixed(1)) : null,
          lastSeenAt: m.lastSeen
        };
      }
      return { sampleSize: s.length, byModel: l };
    } catch {
    }
  return { sampleSize: 0, byModel: {} };
}
function Ds(a, t, e, n, o) {
  const r = t === "geral" ? "tier2_balanced" : t, { capability: c, tierMatch: s } = Mn(a, r), u = (e == null ? void 0 : e.calls) ?? 0, l = u > 0 ? Math.min(100, Math.round(Math.log10(u + 1) * 26)) : 0;
  let i = 60;
  (n == null ? void 0 : n.status) === "ok" && typeof n.latency == "number" ? i = Math.max(15, Math.min(100, Math.round(100 - n.latency / 1e3 * 12))) : e != null && e.avgFirstTokenMs && e.avgFirstTokenMs > 0 ? i = Math.max(20, Math.min(98, Math.round(100 - e.avgFirstTokenMs / 1e3 * 8))) : e != null && e.avgDurationMs && e.avgDurationMs > 0 && (i = Math.max(20, Math.min(95, Math.round(100 - e.avgDurationMs / 1e3 * 1.4))));
  const m = (e == null ? void 0 : e.avgCostUsd) ?? 0, d = m <= 0 ? 100 : Math.max(10, Math.round(100 - Math.min(90, m * 1800)));
  let f;
  o.strategy === "speed" || t === "tier1_fast" || t === "decision" ? f = i * 0.4 + s * 0.3 + l * 0.15 + c * 0.15 : o.strategy === "quality" || t === "tier3_frontier" || t === "reasoning" ? f = c * 0.48 + s * 0.32 + l * 0.1 + i * 0.1 : o.strategy === "cost" ? f = d * 0.4 + s * 0.25 + l * 0.2 + c * 0.15 : f = c * 0.32 + s * 0.28 + l * 0.22 + i * 0.18, e != null && e.cacheHitPct && e.cacheHitPct >= 50 && (f += Math.min(5, (e.cacheHitPct - 40) / 12));
  const p = rt(a);
  return o.forceFree ? f += p ? 18 : -25 : p && (f -= 20), (n == null ? void 0 : n.status) === "ok" ? f += 8 : (n == null ? void 0 : n.status) === "error" && (f -= 60), {
    score: Number(Math.max(0, Math.min(100, f)).toFixed(1)),
    capabilityScore: c,
    tierMatchScore: s,
    adoptionScore: l,
    speedScore: i
  };
}
const Rs = [
  "group/frontier",
  "group/reasoning",
  "group/code",
  "group/fast"
], qs = {
  tier1_fast: "group/fast",
  decision: "group/fast",
  tier2_balanced: "group/code",
  tier3_frontier: "group/frontier",
  reasoning: "group/reasoning"
};
function Us(a) {
  const { modelId: t, targetTier: e, isDisabled: n, accessMode: o, cpRow: r, qEntry: c, controlPlaneTierLadders: s } = a, u = t.toLowerCase(), l = s, i = [];
  if (l && typeof l == "object")
    for (const d of Rs) {
      const f = l[d];
      Array.isArray(f) && f.some((p) => String((p == null ? void 0 : p.model) || "").trim().toLowerCase() === u) && i.push(d);
    }
  if (n || o === "blocked" || (r == null ? void 0 : r.policyState) === "blocked")
    return { inLadder: !1, ladderTiers: i, ladderExclusionReason: "bloqueado" };
  if (!!(r != null && r.quarantined) || !!(r != null && r.quarantineReason) || c) {
    const d = String((r == null ? void 0 : r.quarantineReason) || (c == null ? void 0 : c.reason) || "quarentena ativa").trim();
    return { inLadder: !1, ladderTiers: i, ladderExclusionReason: `quarentena: ${d}` };
  }
  if (o === "vip" || (r == null ? void 0 : r.policyState) === "vip")
    return { inLadder: !1, ladderTiers: i, ladderExclusionReason: "VIP" };
  if (!r)
    return {
      inLadder: !1,
      ladderTiers: i,
      ladderExclusionReason: "eval reprovado: sem eval no Control Plane"
    };
  if (r.evalApproved === !1) {
    const d = String(
      r.error || (r.toolCallOk === !1 ? "tool-calling falhou" : r.online === !1 ? "offline no eval" : "nota abaixo do corte")
    ).trim();
    return { inLadder: !1, ladderTiers: i, ladderExclusionReason: `eval reprovado: ${d}` };
  }
  if (r.online === !1) {
    const d = String(r.error || "offline no eval").trim();
    return { inLadder: !1, ladderTiers: i, ladderExclusionReason: `eval reprovado: ${d}` };
  }
  if (l && typeof l == "object") {
    const d = qs[e];
    if (d ? i.includes(d) : i.length > 0)
      return { inLadder: !0, ladderTiers: i, ladderExclusionReason: null };
    if (i.length > 0) {
      const p = i.map((g) => g.replace("group/", "tier/")).join(", ");
      return { inLadder: !1, ladderTiers: i, ladderExclusionReason: `fora deste tier (em ${p})` };
    }
    return { inLadder: !1, ladderTiers: i, ladderExclusionReason: "fora da escada do Control Plane" };
  }
  return {
    inLadder: r.evalApproved === !0,
    ladderTiers: i,
    ladderExclusionReason: r.evalApproved === !0 ? null : "eval reprovado: sem aprovação no Control Plane"
  };
}
function Mt(a) {
  var _, O, x;
  const t = a.tier || "geral", e = {
    ...un,
    ...a.policy || {},
    forceFree: ((_ = a.policy) == null ? void 0 : _.forceFree) ?? a.avoidFree === !1,
    autoAssignBlocked: Array.isArray((O = a.policy) == null ? void 0 : O.autoAssignBlocked) ? a.policy.autoAssignBlocked : [],
    tierPins: (x = a.policy) != null && x.tierPins ? { ...a.policy.tierPins } : {}
  }, n = new Set(a.disabledModels || []), o = new Set(e.autoAssignBlocked.map((y) => y.toLowerCase())), r = a.liveProbes || {}, c = a.qualityBench || {}, s = a.quarantines || {}, u = /* @__PURE__ */ new Map();
  for (const y of a.controlPlaneModels || []) {
    const h = String((y == null ? void 0 : y.model) || "").trim();
    h && u.set(h.toLowerCase(), y);
  }
  const l = /* @__PURE__ */ new Map();
  for (const y of a.controlPlaneModels || []) {
    const h = String((y == null ? void 0 : y.model) || "").trim();
    if (!h || je(h)) continue;
    const M = y.provider && a.groups[y.provider] || Qe(h, a.groups);
    l.set(h, { id: h, group: M });
  }
  for (const y of a.catalogModels || []) {
    const h = String((y == null ? void 0 : y.id) || "").trim();
    if (!h || je(h) || l.has(h)) continue;
    const M = y.primaryGroup && a.groups[y.primaryGroup] || Array.isArray(y.groups) && y.groups[0] && a.groups[y.groups[0]] || Qe(h, a.groups);
    l.set(h, { id: h, group: M });
  }
  for (const y of Object.keys(a.usageByModel || {}))
    !je(y) && !l.has(y) && l.set(y, { id: y, group: Qe(y, a.groups) });
  for (const y of Object.values(a.groups))
    y.defaultModel && !je(y.defaultModel) && !l.has(y.defaultModel) && l.set(y.defaultModel, { id: y.defaultModel, group: y });
  const i = (y) => {
    var M;
    const h = [];
    for (const k of l.values()) {
      const v = a.usageByModel[k.id], b = r[k.id], A = c[k.id], S = u.get(k.id.toLowerCase()), L = s[k.id], B = n.has(k.id), G = je(k.id);
      if (G) continue;
      const E = (S == null ? void 0 : S.policyState) === "blocked", T = a.vipPolicy ? Rt(k.id, k.group.id, a.vipPolicy, a.disabledModels) : B || E || o.has(k.id.toLowerCase()) ? "blocked" : (S == null ? void 0 : S.policyState) === "vip" ? "vip" : "auto", R = G || E || o.has(k.id.toLowerCase()) || T !== "auto", q = !!(S != null && S.quarantined) || !!(S != null && S.quarantineReason), K = !!L || q, oe = (S == null ? void 0 : S.quarantineReason) || (L == null ? void 0 : L.reason), F = Us({
        modelId: k.id,
        targetTier: y,
        isDisabled: B,
        accessMode: T,
        cpRow: S,
        qEntry: L,
        controlPlaneTierLadders: a.controlPlaneTierLadders
      }), ee = rt(k.id), P = (v == null ? void 0 : v.avgCostUsd) ?? (S == null ? void 0 : S.avgCostUsd) ?? 0, ue = e.maxCostPerReqUsd !== null && P > 0 && P > e.maxCostPerReqUsd, ge = e.forceFree ? !ee : !1, he = (b == null ? void 0 : b.status) === "ok" ? !0 : (b == null ? void 0 : b.status) === "error" ? !1 : typeof (S == null ? void 0 : S.online) == "boolean" ? S.online : A ? A.online : null, ve = typeof (S == null ? void 0 : S.toolCallOk) == "boolean" ? S.toolCallOk : A ? A.toolCallOk : null, I = !B && !R && !K && he !== !1 && ve !== !1 && !ue && !ge, H = Ds(k.id, y, v, b, e);
      let W = H.score;
      if (S && typeof S.evalScore == "number") {
        const te = (M = S.tierScores) == null ? void 0 : M[y];
        W = Number(
          Math.max(0, Math.min(100, typeof te == "number" ? te : S.evalScore)).toFixed(1)
        );
      } else A && (W = A.online ? Number(Math.max(0, Math.min(100, H.score * 0.55 + A.qualityScore * 0.45 + (A.toolCallOk ? 6 : -10))).toFixed(1)) : Math.max(0, Number((H.score - 50).toFixed(1))));
      K && (W = Math.max(0, Number((W - 45).toFixed(1)))), T === "blocked" && (W = 0), h.push({
        rank: 0,
        model: k.id,
        group: k.group.id,
        platform: k.group.platformKey,
        isFree: ee,
        isDisabled: B,
        autoAssignBlocked: R,
        accessMode: T,
        quarantined: K,
        quarantineReason: oe,
        inLadder: F.inLadder,
        ladderTiers: F.ladderTiers,
        ladderExclusionReason: F.ladderExclusionReason,
        qualityScore: typeof (S == null ? void 0 : S.qualityScore) == "number" ? S.qualityScore : A ? A.qualityScore : null,
        toolCallOk: ve,
        eligibleForAuto: I,
        score: B ? -1 : W,
        capabilityScore: H.capabilityScore,
        tierMatchScore: H.tierMatchScore,
        adoptionScore: H.adoptionScore,
        speedScore: H.speedScore,
        online: he,
        pingLatencyMs: typeof (b == null ? void 0 : b.latency) == "number" ? b.latency : (S == null ? void 0 : S.latencyMs) ?? (A == null ? void 0 : A.latencyMs) ?? null,
        pingError: (b == null ? void 0 : b.errorMsg) || (A != null && A.online || A == null ? void 0 : A.errorMsg),
        calls: (v == null ? void 0 : v.calls) ?? (S == null ? void 0 : S.calls) ?? 0,
        avgDurationMs: (v == null ? void 0 : v.avgDurationMs) ?? null,
        avgFirstTokenMs: (v == null ? void 0 : v.avgFirstTokenMs) ?? null,
        cacheHitPct: (v == null ? void 0 : v.cacheHitPct) ?? null,
        avgCostUsd: P,
        totalCostUsd: (v == null ? void 0 : v.totalCostUsd) ?? 0
      });
    }
    return h.sort((k, v) => {
      if (k.isDisabled !== v.isDisabled) return k.isDisabled ? 1 : -1;
      const b = k.accessMode === "blocked", A = v.accessMode === "blocked";
      if (b !== A) return b ? 1 : -1;
      if (k.online === !1 != (v.online === !1)) return k.online === !1 ? 1 : -1;
      const S = k.toolCallOk === !0, L = v.toolCallOk === !0;
      return S !== L ? S ? -1 : 1 : v.score !== k.score ? v.score - k.score : v.calls !== k.calls ? v.calls - k.calls : (k.pingLatencyMs ?? 999999) - (v.pingLatencyMs ?? 999999);
    }), h.forEach((k, v) => {
      k.rank = v + 1;
    }), h;
  }, m = ["geral", "tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision"], d = {};
  let f = [];
  for (const y of m) {
    const h = i(y);
    y === t && (f = h);
    const M = e.tierPins[y], k = M ? h.find((b) => b.model === M && !b.isDisabled && !b.autoAssignBlocked && b.online !== !1) : void 0, v = k || h.find((b) => b.eligibleForAuto) || h.find((b) => !b.isDisabled && !b.autoAssignBlocked && b.online !== !1) || null;
    d[y] = v ? {
      model: v.model,
      group: v.group,
      platform: v.platform,
      score: v.score,
      pingLatencyMs: v.pingLatencyMs,
      calls: v.calls,
      online: v.online,
      avgCostUsd: v.avgCostUsd,
      cacheHitPct: v.cacheHitPct,
      pinned: !!k
    } : null;
  }
  const p = a.usageSampleSize > 0, g = Object.values(r).some((y) => y.status === "ok" || y.status === "error"), C = p && g ? "gateway_usage+live_probe" : p ? "gateway_usage" : g ? "live_probe" : "catalog";
  return {
    version: 2,
    generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    source: C,
    usageSampleSize: a.usageSampleSize,
    tier: t,
    policy: e,
    bestByTier: d,
    models: f
  };
}
async function Xo(a, t) {
  var o, r;
  const e = JSON.stringify(
    {
      ...t,
      models: t.models.slice(0, 80)
    },
    null,
    2
  );
  try {
    (r = (o = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : o.setItem) == null || r.call(o, $s, e);
  } catch {
  }
  const n = a == null ? void 0 : a.host;
  if (typeof (n == null ? void 0 : n.writeFile) == "function")
    try {
      return await n.writeFile(Qn, e), !0;
    } catch {
    }
  if (typeof (n == null ? void 0 : n.spawn) == "function")
    try {
      const c = btoa(unescape(encodeURIComponent(e))), s = `import base64, os; p=${JSON.stringify(Qn)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(c)}))`;
      return await (await n.spawn("python", { args: [s] })).exited, !0;
    } catch {
    }
  return !1;
}
const js = "http://127.0.0.1:4199";
function An(a, t) {
  const e = String(a || "").trim().toLowerCase(), n = String(t || "").trim().toLowerCase();
  return e.startsWith("tier/") || n === "nexusmind_router";
}
function Gs(a, t) {
  if (An(a, t == null ? void 0 : t.id))
    return {
      url: `${js}/v1/chat/completions`,
      isLocalRouter: !0,
      isAnthropic: !1,
      groupId: "nexusmind_router"
    };
  const e = (t == null ? void 0 : t.id) === "nexusmind_anthropic";
  return {
    url: e ? "https://api.nexusmind.digital/v1/messages" : "https://api.nexusmind.digital/v1/chat/completions",
    isLocalRouter: !1,
    isAnthropic: e,
    groupId: (t == null ? void 0 : t.id) || "nexusmind_openai"
  };
}
function Ba(a, t) {
  if (typeof t == "number" && Number.isFinite(t) && t > 0)
    return t;
  const e = String(a || ""), n = e.match(/\bHTTP\s*(\d{3})\b/i) || e.match(/\((\d{3})\)/);
  if (n) {
    const o = Number(n[1]);
    if (Number.isFinite(o) && o >= 100 && o <= 599) return o;
  }
}
function Yo(a, t, e) {
  const n = Ba(t, e), o = String(t || "").replace(/\s+/g, " ").trim().slice(0, 140), r = !!(n && new RegExp(`\\b(?:HTTP\\s*)?${n}\\b`, "i").test(o));
  if (a !== "unknown" && a !== "ok") {
    const c = n ? `HTTP ${n} (${a})` : a;
    return !o || o.toLowerCase() === a ? c : `${c} · ${o}`;
  }
  return n && o ? r ? o : `HTTP ${n} · ${o}` : n ? `HTTP ${n} · Erro retornado pelo gateway` : o || "Erro sem detalhes retornados pelo gateway";
}
function Ks(a, t, e) {
  const n = String(a || "").toLowerCase();
  if (n.includes(":free") || n.includes("-free") || n.endsWith("free")) return 0;
  if (!Number.isFinite(t) && !Number.isFinite(e)) return null;
  const o = Math.max(0, Number(t || 0)), r = Math.max(0, Number(e || 0));
  if (o === 0 && r === 0) return null;
  let c = 1, s = 3;
  return n.includes("opus") ? (c = 15, s = 75) : n.includes("sonnet") ? (c = 3, s = 15) : n.includes("haiku") ? (c = 0.8, s = 4) : n.includes("flash") ? (c = 0.15, s = 0.6) : n.includes("gemini") || n.includes("hydrogen") ? (c = 1.25, s = 5) : n.includes("gpt-6") || n.includes("gpt-5") ? (c = 2.5, s = 10) : n.includes("grok") && (c = 0.5, s = 1.5), Number((o / 1e6 * c + r / 1e6 * s).toFixed(6));
}
const Zo = "nexusmind_quality_bench_v1", Ws = "/Users/heltonfraga/.buzz/.scratch/nexusmind-quality-bench.json", Vs = "/Users/heltonfraga/.buzz/REPOS/orgfy/docs/eval-modelos-onda5.md";
async function er(a, t, e) {
  const n = a == null ? void 0 : a.host;
  if (typeof (n == null ? void 0 : n.writeFile) == "function")
    try {
      return await n.writeFile(t, e), !0;
    } catch {
    }
  if (typeof (n == null ? void 0 : n.spawn) == "function")
    try {
      const o = btoa(unescape(encodeURIComponent(e))), r = `import base64, os; p=${JSON.stringify(t)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(o)}))`;
      return await (await n.spawn("python", { args: [r] })).exited, !0;
    } catch {
    }
  return !1;
}
function Hs(a) {
  const t = Object.values(a).filter((o) => o && o.model).sort((o, r) => o.toolCallOk !== r.toolCallOk ? o.toolCallOk ? -1 : 1 : r.qualityScore !== o.qualityScore ? r.qualityScore - o.qualityScore : (o.latencyMs ?? 999999) - (r.latencyMs ?? 999999)), n = [
    "# Eval R5.1 — Qualidade & Tool-Calling (NexusMind Gateway)",
    "",
    `_Atualizado manualmente via NexusMind Gateway em ${(/* @__PURE__ */ new Date()).toISOString()}_`,
    "",
    "| Provider | Model | Resposta | Tool Call | Card concluído (end-to-end) | Latência Média (ms) | Custo Total (USD) | Erro Amostra |",
    "| :--- | :--- | ---: | ---: | :--- | ---: | ---: | :--- |"
  ];
  for (const o of t) {
    const r = o.online ? "10/10" : "0/10", c = o.toolCallOk ? "10/10" : "0/10", s = typeof o.latencyMs == "number" ? String(Math.round(o.latencyMs)) : "—", u = typeof o.estimatedCostUsd == "number" ? `$${o.estimatedCostUsd.toFixed(5)}` : "—", l = o.errorMsg ? String(o.errorMsg).replace(/\|/g, "/").replace(/\n/g, " ").slice(0, 90) : "—";
    n.push(`| ${o.group} | ${o.model} | ${r} | ${c} | score ${o.qualityScore}/100 | ${s} | ${u} | ${l} |`);
  }
  return n.join(`
`) + `
`;
}
async function mn(a, t) {
  if (!t || Object.keys(t).length === 0) return !1;
  const e = Hs(t);
  return er(a, Vs, e);
}
function qt(a, t) {
  const e = String(a || "").toLowerCase();
  return e.includes("weekly limit") || e.includes("limit") && e.includes("resets") ? "weekly_limit" : e.includes("malformed_function_call") || e.includes("malformed function") || e.includes("invalid tool") || e.includes("tool_use") && e.includes("invalid") ? "malformed_tool" : e.includes("stream ended") || e.includes("upstream response stream") || e.includes("unexpected eof") || e.includes("premature close") ? "stream_cut" : t === 404 || e.includes("resource not found") || e.includes("(404)") || e.includes("model not found") ? "not_found" : t === 429 || e.includes("429") || e.includes("rate limit") || e.includes("too many requests") || e.includes("quota") ? "rate_limit" : t === 401 || t === 403 || e.includes("unauthorized") || e.includes("invalid api key") || e.includes("forbidden") ? "auth_error" : e.includes("timeout") || e.includes("timed out") || e.includes("aborted") || e.includes("etimedout") ? "timeout" : typeof t == "number" && t >= 500 || /\b50[0234]\b/.test(e) || e.includes("server error") || e.includes("bad gateway") ? "server_error" : "unknown";
}
function Ut() {
  var a, t;
  try {
    const e = (t = (a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : a.getItem) == null ? void 0 : t.call(a, Zo);
    if (!e) return {};
    const n = JSON.parse(e);
    return n && typeof n == "object" ? n : {};
  } catch {
    return {};
  }
}
async function pn(a, t) {
  var n, o;
  try {
    (o = (n = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : n.setItem) == null || o.call(n, Zo, JSON.stringify(t));
  } catch {
  }
  const e = JSON.stringify(
    {
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      count: Object.keys(t).length,
      results: t
    },
    null,
    2
  );
  await er(a, Ws, e);
}
async function tr(a, t, e) {
  var f, p, g, C;
  const n = (/* @__PURE__ */ new Date()).toISOString(), o = a == null ? void 0 : a.host, r = Gs(t, e), { url: c, isLocalRouter: s, isAnthropic: u, groupId: l } = r;
  if (s && typeof (o == null ? void 0 : o.spawn) != "function" && typeof (o == null ? void 0 : o.request) != "function")
    return {
      model: t,
      group: l,
      testedAt: n,
      online: !1,
      toolCallOk: !1,
      streamOk: !1,
      latencyMs: null,
      qualityScore: 0,
      endpoint: c,
      errorKind: "unknown",
      errorMsg: "ctx.host.spawn e ctx.host.request indisponíveis para roteador local"
    };
  if (!s && typeof (o == null ? void 0 : o.request) != "function")
    return {
      model: t,
      group: l,
      testedAt: n,
      online: !1,
      toolCallOk: !1,
      streamOk: !1,
      latencyMs: null,
      qualityScore: 0,
      endpoint: c,
      errorKind: "unknown",
      errorMsg: "ctx.host.request indisponível"
    };
  const i = s ? {
    Authorization: "Bearer local-router",
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindQualityBench"
  } : u ? {
    "x-api-key": e.defaultKey,
    Authorization: `Bearer ${e.defaultKey}`,
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindQualityBench"
  } : {
    Authorization: `Bearer ${e.defaultKey}`,
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindQualityBench"
  }, m = u ? {
    model: t,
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
    model: t,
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
  }, d = Date.now();
  try {
    let _ = 0, O = "", x = null, y = 0, h = null, M = null;
    if (s && typeof (o == null ? void 0 : o.spawn) == "function") {
      const E = await ys(a, t);
      _ = E.status, y = E.latencyMs, h = ((f = E.headers) == null ? void 0 : f["x-nexusmind-actual-model"]) || null, M = ((p = E.headers) == null ? void 0 : p["x-nexusmind-provider"]) || null, E.body && typeof E.body == "object" ? (x = E.body, O = JSON.stringify(E.body)) : typeof E.body == "string" ? O = E.body : E.error && (O = E.error);
    } else {
      const E = await o.request({
        url: c,
        method: "POST",
        headers: i,
        body: JSON.stringify(m),
        timeoutMs: s ? 25e3 : 14e3
      });
      y = Date.now() - d, _ = Number((E == null ? void 0 : E.status) || 0), O = String((E == null ? void 0 : E.body) || "");
      const T = (E == null ? void 0 : E.headers) || {};
      h = T["x-nexusmind-actual-model"] || T["X-NexusMind-Actual-Model"] || null, M = T["x-nexusmind-provider"] || T["X-NexusMind-Provider"] || null;
    }
    if (!_ || _ < 200 || _ >= 300) {
      const E = qt(O, _ || void 0);
      return {
        model: t,
        group: l,
        testedAt: n,
        online: !1,
        toolCallOk: !1,
        streamOk: !1,
        latencyMs: y,
        qualityScore: 0,
        httpStatus: _ || void 0,
        endpoint: c,
        resolvedModel: h,
        resolvedProvider: M,
        errorKind: E,
        errorMsg: `HTTP ${_ || "err"} · ${O.slice(0, 140)}`
      };
    }
    if (!x)
      try {
        x = JSON.parse(O);
      } catch {
        return {
          model: t,
          group: l,
          testedAt: n,
          online: !1,
          toolCallOk: !1,
          streamOk: !1,
          latencyMs: y,
          qualityScore: 0,
          httpStatus: _,
          endpoint: c,
          resolvedModel: h,
          resolvedProvider: M,
          errorKind: "stream_cut",
          errorMsg: "Resposta JSON truncada/inválida"
        };
      }
    if (x != null && x.error) {
      const E = typeof x.error == "string" ? x.error : JSON.stringify(x.error), T = qt(E, _);
      return {
        model: t,
        group: l,
        testedAt: n,
        online: !1,
        toolCallOk: !1,
        streamOk: !1,
        latencyMs: y,
        qualityScore: 0,
        httpStatus: _,
        endpoint: c,
        resolvedModel: h,
        resolvedProvider: M,
        errorKind: T,
        errorMsg: E.slice(0, 140)
      };
    }
    let k = !1, v = !1;
    if (u) {
      const E = Array.isArray(x == null ? void 0 : x.content) ? x.content : [], T = E.find((R) => (R == null ? void 0 : R.type) === "tool_use" && (R == null ? void 0 : R.name) === "check_status");
      T && T.input && typeof T.input == "object" ? (k = !0, v = !0) : E.some((R) => (R == null ? void 0 : R.type) === "text" && String((R == null ? void 0 : R.text) || "").trim().length > 0) && (v = !0);
    } else {
      const E = (C = (g = x == null ? void 0 : x.choices) == null ? void 0 : g[0]) == null ? void 0 : C.message, R = (Array.isArray(E == null ? void 0 : E.tool_calls) ? E.tool_calls : []).find((q) => {
        var K;
        return ((K = q == null ? void 0 : q.function) == null ? void 0 : K.name) === "check_status";
      });
      if (R)
        try {
          const q = typeof R.function.arguments == "string" ? JSON.parse(R.function.arguments) : R.function.arguments;
          q && typeof q == "object" && (k = !0, v = !0);
        } catch {
          k = !1, v = !0;
        }
      else typeof (E == null ? void 0 : E.content) == "string" && E.content.trim().length > 0 && (v = !0);
    }
    const b = Math.max(0, Math.min(25, Math.round(25 - y / 1e3 * 2.5))), A = (k ? 45 : 0) + (v ? 30 : 0) + b, S = (x == null ? void 0 : x.usage) || {}, L = Number(S.input_tokens ?? S.prompt_tokens ?? 0) || 0, B = Number(S.output_tokens ?? S.completion_tokens ?? 0) || 0, G = Ks(h || t, L, B);
    return {
      model: t,
      group: l,
      testedAt: n,
      online: !0,
      toolCallOk: k,
      streamOk: v,
      latencyMs: y,
      qualityScore: A,
      inputTokens: L,
      outputTokens: B,
      estimatedCostUsd: G,
      httpStatus: _,
      endpoint: c,
      resolvedModel: h,
      resolvedProvider: M,
      errorKind: "ok",
      ...k ? {} : { errorMsg: "Respondeu texto mas não executou tool_call estruturado" }
    };
  } catch (_) {
    const O = Date.now() - d, x = String((_ == null ? void 0 : _.message) || _), y = Ba(x);
    return {
      model: t,
      group: l,
      testedAt: n,
      online: !1,
      toolCallOk: !1,
      streamOk: !1,
      latencyMs: O,
      qualityScore: 0,
      httpStatus: y,
      endpoint: c,
      errorKind: qt(x, y),
      errorMsg: x.slice(0, 140)
    };
  }
}
async function La(a, t, e) {
  const o = { ...Ut() }, r = t.length;
  let c = 0;
  const s = [...t], u = async () => {
    for (; s.length > 0; ) {
      const l = s.shift();
      if (!l) break;
      const i = await tr(a, l.model, l.group);
      o[l.model] = i, c += 1;
      try {
        e == null || e(c, r, i);
      } catch {
      }
    }
  };
  return await Promise.all([u(), u()]), await pn(a, o), o;
}
const Qs = [
  { id: "geral", label: "Geral" },
  { id: "tier1_fast", label: "Tier 1 Rápido" },
  { id: "tier2_balanced", label: "Tier 2 Código" },
  { id: "tier3_frontier", label: "Tier 3 Frontier" },
  { id: "reasoning", label: "Raciocínio" },
  { id: "decision", label: "Decisão" }
], Js = [
  { id: "balanced", label: "Balanceado" },
  { id: "speed", label: "Velocidade" },
  { id: "quality", label: "Máxima qualidade" },
  { id: "cost", label: "Menor custo" }
];
function tt(a) {
  return typeof a == "number" && Number.isFinite(a) ? Math.max(0, Math.round(a)) : null;
}
function Xs(a) {
  if (!a || typeof a != "object") return "0 auto, 0 VIP, 0 bloq.";
  const t = tt(a.autoEligibleCount), e = tt(a.vipCount), n = tt(a.blockedCount), o = [];
  return t !== null && o.push(`${t} auto`), e !== null && o.push(`${e} VIP`), n !== null && o.push(`${n} bloq.`), o.length === 0 ? "Sem classificação ainda" : o.join(", ");
}
function ba(a) {
  return a == null || !Number.isFinite(a) ? "—" : a >= 1e3 ? `${(a / 1e3).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s` : `${Math.round(a)} ms`;
}
function Ha(a, t) {
  return `US$ ${a.toLocaleString("pt-BR", {
    minimumFractionDigits: t,
    maximumFractionDigits: t
  })}`;
}
function Xn(a, t) {
  return t != null && t.isFree ? "Grátis" : Number.isFinite(a) && a > 0 ? a < 1e-3 ? `${Ha(a * 1e3, 2)}/1k` : Ha(a, 4) : typeof (t == null ? void 0 : t.estimatedProbeUsd) == "number" && t.estimatedProbeUsd > 0 ? `~${Ha(t.estimatedProbeUsd, 4)}` : "—";
}
function Ys(a, t) {
  const e = a.react, n = e.createElement;
  return function({
    models: r,
    disabledModels: c,
    modelTests: s,
    onTestSingleModel: u,
    onNotify: l,
    vipPolicy: i,
    onSetModelAccessMode: m,
    onQuickProtectVips: d,
    qualityBench: f,
    onUpdateQualityBench: p,
    quarantines: g,
    initialControlPlane: C
  }) {
    var Se, U;
    const [_, O] = e.useState("geral"), [x, y] = e.useState(() => Ct()), [h, M] = e.useState({}), [k, v] = e.useState(0), [b, A] = e.useState(!1), [S, L] = e.useState(!1), [B, G] = e.useState(null), [E, T] = e.useState(""), [R, q] = e.useState(null), [K, oe] = e.useState(!1), [F, ee] = e.useState(""), [P, ue] = e.useState(() => C ?? null), ge = e.useCallback(async () => {
      const z = a == null ? void 0 : a.host;
      if (typeof (z == null ? void 0 : z.readFile) == "function")
        for (const re of ["~/.buzz/.scratch/model-control-plane.json", "/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"])
          try {
            const w = await z.readFile(re);
            if (!w) continue;
            const X = typeof w == "string" ? w : new TextDecoder("utf-8").decode(w instanceof Uint8Array ? w : new Uint8Array(w)), ae = JSON.parse(X);
            if (ae && Array.isArray(ae.models)) {
              ue(ae);
              return;
            }
          } catch {
          }
    }, []);
    e.useEffect(() => {
      ge();
    }, [ge]);
    const he = (z) => {
      y((re) => {
        const w = z(re);
        return Bs(w), w;
      });
    }, ve = e.useMemo(() => {
      var z, re;
      try {
        const w = ((re = (z = a == null ? void 0 : a.agents) == null ? void 0 : z.snapshot) == null ? void 0 : re.call(z)) || {}, X = [], ae = /* @__PURE__ */ new Set();
        for (const J of [w.running, w.agents])
          if (Array.isArray(J))
            for (const le of J)
              !(le != null && le.key) || ae.has(le.key) || (ae.add(le.key), X.push(le));
        return X.sort((J, le) => String(J.name || J.key).localeCompare(String(le.name || le.key)));
      } catch {
        return [];
      }
    }, [r.length, R]);
    e.useEffect(() => {
      !E && ve.length > 0 && T(ve[0].key);
    }, [ve, E]);
    const I = e.useCallback(async () => {
      const z = await _t(a);
      M(z.byModel), v(z.sampleSize);
    }, []);
    e.useEffect(() => {
      I();
    }, [I]);
    const H = e.useMemo(() => Mt({
      catalogModels: r,
      groups: t,
      usageByModel: h,
      usageSampleSize: k,
      liveProbes: s,
      disabledModels: c,
      tier: _,
      policy: x,
      vipPolicy: i,
      qualityBench: f,
      quarantines: g,
      controlPlaneModels: Array.isArray(P == null ? void 0 : P.models) ? P.models : void 0,
      controlPlaneTierLadders: P != null && P.tierFallbackGroups && typeof P.tierFallbackGroups == "object" ? P.tierFallbackGroups : void 0
    }), [r, h, k, s, c, _, x, i, f, g, P]);
    e.useEffect(() => {
      H.models.length !== 0 && Xo(a, H);
    }, [H]);
    const W = e.useMemo(() => {
      const z = F.trim().toLowerCase();
      return H.models.filter((re) => !(re.isDisabled || x.forceFree && !re.isFree || K && !re.eligibleForAuto || z && !re.model.toLowerCase().includes(z))).slice(0, 40);
    }, [H, x.forceFree, K, F]), te = H.bestByTier[_] || null, j = x.tierPins[_] || null, ce = (z) => {
      he((re) => {
        const w = z.toLowerCase(), ae = re.autoAssignBlocked.some((J) => J.toLowerCase() === w) ? re.autoAssignBlocked.filter((J) => J.toLowerCase() !== w) : [...re.autoAssignBlocked, z];
        return { ...re, autoAssignBlocked: ae };
      });
    }, Y = (z) => {
      he((re) => {
        const w = { ...re.tierPins };
        return w[_] === z ? delete w[_] : w[_] = z, { ...re, tierPins: w };
      });
    }, ie = async () => {
      const z = W.slice(0, 6);
      if (z.length !== 0) {
        A(!0), l({ type: "info", text: `Testando saúde HTTP 200 dos top ${z.length} modelos...` });
        try {
          await Promise.all(z.map((re) => u(re.model))), await I(), l({ type: "success", text: "Ranking e políticas sincronizados com o OrgFy e agentes." });
        } finally {
          A(!1);
        }
      }
    }, N = async () => {
      const z = W.slice(0, 8);
      if (z.length !== 0) {
        L(!0), G(`Eval 0/${z.length}`), l({
          type: "info",
          text: `Rodando Eval de Qualidade & Tool-Calling nos top ${z.length} modelos...`
        });
        try {
          const re = z.map((J) => ({
            model: J.model,
            group: t[J.group] || Qe(J.model, t)
          })), w = await La(a, re, (J, le) => {
            G(`Eval ${J}/${le}`);
          });
          p == null || p(w), await mn(a, w), await I();
          const X = z.map((J) => w[J.model]).filter(Boolean), ae = X.filter((J) => J.online && J.toolCallOk).length;
          l({
            type: "success",
            text: `Eval concluído: ${ae}/${X.length} aprovados em Tool-Calling. Ranking e OrgFy atualizados.`
          });
        } catch (re) {
          l({ type: "error", text: `Erro no Eval manual: ${(re == null ? void 0 : re.message) || re}` });
        } finally {
          L(!1), G(null);
        }
      }
    }, se = async (z, re) => {
      const w = a == null ? void 0 : a.agents, X = ve.find((ae) => ae.key === E);
      if (!X || typeof (w == null ? void 0 : w.save) != "function") {
        l({ type: "error", text: "Selecione um agente para aplicar o modelo." });
        return;
      }
      q(z);
      try {
        const ae = {
          ...X.config && typeof X.config == "object" ? X.config : {},
          model: z,
          provider: re
        };
        await w.save(X.key, { config: ae }), l({ type: "success", text: `${X.name || X.key} atualizado para ${z}.` });
      } catch (ae) {
        l({ type: "error", text: `Falha ao aplicar: ${(ae == null ? void 0 : ae.message) || ae}` });
      } finally {
        q(null);
      }
    }, xe = (P == null ? void 0 : P.summary) || null, Te = Array.isArray(P == null ? void 0 : P.models) ? P.models : [], Fe = Array.isArray(P == null ? void 0 : P.providerHealth) ? P.providerHealth : [], Q = typeof ((Se = a == null ? void 0 : a.decisions) == null ? void 0 : Se.decide) == "function", D = Te.filter((z) => z.evalApproved), ke = D.length > 0 ? Math.round(D.reduce((z, re) => z + Number(re.latencyMs || 0), 0) / D.length) : null;
    return n(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: "14px" } },
      // 0. Dashboard SOTA Eval-First Control Plane (KPIs + Gráficos SVG nativos)
      xe && n(
        "div",
        { "data-nm-sota-dashboard": "true", style: { display: "flex", flexDirection: "column", gap: "12px" } },
        n(
          "div",
          { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "10px" } },
          [
            {
              label: "Aprovados no eval",
              val: `${tt(xe.approvedCount) ?? 0}/${tt(xe.totalEvaluated) ?? 0}`,
              sub: Xs(xe),
              tone: "ok"
            },
            {
              label: "Sucesso real em 24h",
              val: typeof xe.prodSuccessRate24hPct == "number" && Number.isFinite(xe.prodSuccessRate24hPct) ? `${xe.prodSuccessRate24hPct.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%` : "—",
              sub: `${(tt(xe.prodTurns24h) ?? 0).toLocaleString("pt-BR")} turnos, ${tt(xe.prodErrors24h) ?? 0} erros`,
              tone: (xe.prodSuccessRate24hPct ?? 100) >= 95 ? "ok" : "warn"
            },
            {
              label: "Latência média (aprovados)",
              val: ba(ke),
              sub: "12 ferramentas, schema ≥ 80%",
              tone: "neutral"
            },
            {
              label: "Roteamento e decisão",
              val: Q ? "Decision API" : "Eval-First",
              sub: x.forceFree ? "Modo :free ativo" : `Auto #1: ${((U = P == null ? void 0 : P.bestByTier) == null ? void 0 : U.geral) || "—"}`,
              tone: "accent"
            }
          ].map(
            (z) => n(
              "div",
              { key: z.label, className: "nm-card-pad", style: { padding: "11px 13px" } },
              n("div", { style: { fontSize: "11.5px", fontWeight: 500, color: "var(--nm-muted)" } }, z.label),
              n("div", { className: "nm-num", style: { fontSize: "18px", fontWeight: 700, marginTop: "4px", color: z.tone === "ok" ? "var(--nm-ok)" : z.tone === "warn" ? "var(--nm-warn)" : "var(--nm-fg)" } }, z.val),
              n("div", { style: { fontSize: "11px", color: "var(--nm-muted)", marginTop: "2px" } }, z.sub)
            )
          )
        ),
        n(
          "div",
          { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "12px" } },
          // Gráfico 1: SVG Eval Score × Latência × Sucesso 24h (Top 8)
          n(
            "div",
            { className: "nm-card-pad", style: { display: "flex", flexDirection: "column", gap: "8px", padding: "12px 14px" } },
            n(
              "div",
              { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
              n("span", { style: { fontSize: "12.5px", fontWeight: 600 } }, "Eval SOTA v2 (score, latência e prod 24h)"),
              n("span", { className: "nm-num", style: { fontSize: "10.5px", color: "var(--nm-muted)" } }, "0–100 pts")
            ),
            n(
              "svg",
              { viewBox: "0 0 440 212", style: { width: "100%", height: "212px", display: "block" }, role: "img", "aria-label": "Ranking Eval Score por modelo" },
              Te.slice(0, 8).map((z, re) => {
                var ye;
                const w = 8 + re * 25, X = Math.max(0, Math.min(100, Number(z.evalScore || 0))), ae = Math.max(4, X / 100 * 190), J = z.online ? z.policyState === "blocked" ? "var(--nm-warn)" : z.policyState === "vip" ? "var(--nm-primary)" : "var(--nm-ok)" : "var(--nm-danger)", le = String(z.model || "").split("/").pop() || z.model, be = le.length > 22 ? le.slice(0, 20) + "…" : le, ze = (ye = z.prod24h) == null ? void 0 : ye.successRate24hPct;
                return n(
                  "g",
                  { key: z.model },
                  n("text", { x: 0, y: w + 12, fill: "var(--text-secondary, var(--nm-fg-secondary))", fontSize: "10.5", style: { fontFamily: "inherit" } }, be),
                  n("rect", { x: 150, y: w + 2, width: 190, height: 13, rx: 4, fill: "var(--surface-inset, var(--nm-inset))" }),
                  n("rect", { x: 150, y: w + 2, width: ae, height: 13, rx: 4, fill: J }),
                  n(
                    "text",
                    { x: 348, y: w + 12, fill: "var(--text-primary, var(--nm-fg))", fontSize: "10", style: { fontFamily: "inherit", fontVariantNumeric: "tabular-nums" } },
                    `${X.toFixed(1)}, ${ba(z.latencyMs)}${typeof ze == "number" ? `, ${Math.round(ze)}%` : ""}`
                  )
                );
              })
            )
          ),
          // Gráfico 2: Saúde por Provedor (Provider Health Matrix)
          n(
            "div",
            { className: "nm-card-pad", style: { display: "flex", flexDirection: "column", gap: "10px", padding: "12px 14px" } },
            n(
              "div",
              { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
              n("span", { style: { fontSize: "12.5px", fontWeight: 600 } }, "Saúde por provedor (API NexusMind)"),
              n("span", { className: "nm-num", style: { fontSize: "10.5px", color: "var(--nm-muted)" } }, `${Fe.length} provedores`)
            ),
            Fe.map((z) => {
              const re = Math.max(0, Math.min(100, Number(z.healthPct || 0))), w = re >= 70 ? "var(--nm-ok)" : re >= 40 ? "var(--nm-warn)" : "var(--nm-danger)";
              return n(
                "div",
                { key: z.provider, style: { display: "flex", flexDirection: "column", gap: "4px" } },
                n(
                  "div",
                  { style: { display: "flex", justifyContent: "space-between", fontSize: "11.5px" } },
                  n("span", { style: { fontWeight: 600 } }, String(z.provider || "").replace("nexusmind_", "")),
                  n("span", { className: "nm-num", style: { color: "var(--nm-muted)", fontSize: "10.5px" } }, `${tt(z.approved) ?? 0}/${tt(z.total) ?? 0} aprov., ${tt(z.online) ?? 0} online, ${ba(z.avgLatencyMs)}`)
                ),
                n(
                  "div",
                  { style: { height: "8px", borderRadius: "999px", backgroundColor: "var(--surface-inset, var(--nm-inset))", overflow: "hidden" } },
                  n("div", { style: { width: `${Math.max(4, re)}%`, height: "100%", borderRadius: "999px", backgroundColor: w } })
                )
              );
            }),
            n(
              "div",
              { style: { marginTop: "auto", paddingTop: "8px", borderTop: "1px solid var(--nm-border)", fontSize: "10.5px", color: "var(--nm-muted)", display: "flex", justifyContent: "space-between" } },
              n("span", null, "Hard Gate: Tool Call ≥ 80% + Schema ≥ 80% + Score ≥ 80"),
              n("span", { className: "nm-mono" }, (P == null ? void 0 : P.evalVersion) || "sota-v2")
            )
          )
        )
      ),
      // 1. Barra compacta de Tier + Critérios de Roteamento (CodeDen + Buzz Theme)
      n(
        "div",
        {
          className: "nm-card-pad",
          style: { display: "flex", flexDirection: "column", gap: "10px", padding: "12px 14px" }
        },
        // Linha 1: Tiers + Ação de Healthcheck
        n(
          "div",
          { style: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" } },
          n(
            "div",
            { className: "nm-segmented", style: { flexWrap: "nowrap", overflowX: "auto", maxWidth: "100%" } },
            Qs.map((z) => {
              const re = _ === z.id;
              return n(
                "button",
                {
                  key: z.id,
                  type: "button",
                  className: "nm-seg-btn",
                  "data-active": re ? "true" : "false",
                  onClick: () => O(z.id)
                },
                z.label
              );
            })
          ),
          n(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
            d && n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "soft",
                onClick: d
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
                onClick: N,
                disabled: S || b || W.length === 0,
                title: "Testa Tool-Calling, integridade e latência dos top 8 modelos e atualiza o Ranking + OrgFy"
              },
              S ? B || "Rodando Eval..." : "Rodar Eval (Top 8)"
            ),
            n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                onClick: ie,
                disabled: b || S
              },
              b ? "Testando..." : "Testar Top 6"
            )
          )
        ),
        // Linha 2: Critérios de Política (Estratégia, Teto de Custo, Forçar :free, Busca)
        n(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "10px",
              paddingTop: "8px",
              borderTop: "1px solid var(--border-primary, var(--nm-border))"
            }
          },
          n(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
            // Estratégia
            n(
              "label",
              { style: { display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11.5px", color: "var(--text-secondary, var(--nm-muted))" } },
              "Critério:",
              n(
                "select",
                {
                  className: "nm-select",
                  value: x.strategy,
                  onChange: (z) => he((re) => ({ ...re, strategy: z.target.value })),
                  style: {
                    backgroundColor: "var(--surface-inset, var(--nm-inset))",
                    color: "var(--text-primary, var(--nm-fg))",
                    border: "1px solid var(--border-primary, var(--nm-border))",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "11.5px"
                  }
                },
                Js.map((z) => n("option", { key: z.id, value: z.id }, z.label))
              )
            ),
            // Teto de custo por requisição
            n(
              "label",
              { style: { display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11.5px", color: "var(--text-secondary, var(--nm-muted))" } },
              "Teto custo/req:",
              n(
                "select",
                {
                  className: "nm-select",
                  value: x.maxCostPerReqUsd === null ? "" : String(x.maxCostPerReqUsd),
                  onChange: (z) => {
                    const re = z.target.value ? Number(z.target.value) : null;
                    he((w) => ({ ...w, maxCostPerReqUsd: re }));
                  },
                  style: {
                    backgroundColor: "var(--surface-inset, var(--nm-inset))",
                    color: "var(--text-primary, var(--nm-fg))",
                    border: "1px solid var(--border-primary, var(--nm-border))",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "11.5px"
                  }
                },
                n("option", { value: "" }, "Sem teto"),
                n("option", { value: "0.005" }, "≤ US$ 0,005"),
                n("option", { value: "0.02" }, "≤ US$ 0,020"),
                n("option", { value: "0.05" }, "≤ US$ 0,050")
              )
            ),
            // Toggle Forçar :free (explicitamente pedido)
            n(
              "label",
              {
                style: {
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "11px",
                  padding: "4px 9px",
                  borderRadius: "7px",
                  cursor: "pointer",
                  border: `1px solid ${x.forceFree ? "var(--nm-primary-border)" : "var(--nm-border)"}`,
                  backgroundColor: x.forceFree ? "var(--nm-primary-soft)" : "transparent",
                  color: x.forceFree ? "var(--nm-primary-text)" : "var(--nm-fg-secondary)",
                  fontWeight: x.forceFree ? "600" : "500"
                }
              },
              n("input", {
                type: "checkbox",
                className: "nm-check",
                checked: x.forceFree,
                onChange: (z) => he((re) => ({ ...re, forceFree: !!z.target.checked }))
              }),
              "Forçar modelos :free"
            ),
            // Filtro elegíveis para auto-designação
            n(
              "label",
              { style: { display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "11px", color: "var(--nm-muted)", cursor: "pointer" } },
              n("input", {
                type: "checkbox",
                className: "nm-check",
                checked: K,
                onChange: (z) => oe(!!z.target.checked)
              }),
              "Só elegíveis (Auto)"
            )
          ),
          n("input", {
            type: "text",
            className: "nm-input",
            placeholder: "Filtrar modelo...",
            value: F,
            onChange: (z) => ee(z.target.value),
            style: { width: "170px", fontSize: "11.5px" }
          })
        )
      ),
      // 2. Faixa única do Modelo #1 Eleito + Aplicação Direta (com acento herdado do Buzz)
      n(
        "div",
        {
          className: "nm-card-pad",
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
            padding: "11px 14px",
            borderColor: te ? "var(--nm-primary-border)" : "var(--nm-border)"
          }
        },
        n(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
          n(
            "span",
            { className: "nm-pill", "data-tone": "accent" },
            te != null && te.pinned ? "Fixado" : "Auto #1"
          ),
          n(
            "span",
            { className: "nm-mono", style: { fontSize: "13px", fontWeight: "700", color: "var(--nm-fg)" } },
            te ? te.model : "Nenhum elegível"
          ),
          te && n(
            "span",
            { className: "nm-num", style: { fontSize: "11.5px", color: "var(--nm-muted)" } },
            `score ${te.score}, ${te.calls.toLocaleString("pt-BR")} reqs, ${Xn(te.avgCostUsd)}`
          ),
          n(
            "span",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `(${k.toLocaleString("pt-BR")} chamadas, ${x.autoAssignBlocked.length} bloqueados p/ auto)`
          )
        ),
        ve.length > 0 && n(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px" } },
          n(
            "select",
            {
              className: "nm-select",
              value: E,
              onChange: (z) => T(z.target.value),
              style: { fontSize: "11.5px" }
            },
            ve.map(
              (z) => {
                var re;
                return n("option", { key: z.key, value: z.key }, `${z.name || z.key} (${((re = z.config) == null ? void 0 : re.model) || "padrão"})`);
              }
            )
          ),
          te && n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "soft",
              onClick: () => se(te.model, te.group),
              disabled: R !== null,
              style: { padding: "5px 10px", fontSize: "11.5px" }
            },
            "Aplicar #1"
          )
        )
      ),
      // 3. Tabela minimalista de Ranking + Controle de Auto-Designação por Modelo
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
              {
                style: {
                  borderBottom: "1px solid var(--border-primary, var(--nm-border))",
                  textAlign: "left",
                  color: "var(--text-secondary, var(--nm-muted))",
                  fontSize: "11.5px"
                }
              },
              ["#", "Modelo", "Auto-designação", "Score", "Na escada", "Estado", "Chamadas", "Latência p50", "Custo", "Ações"].map(
                (z) => n("th", { key: z, style: { padding: "9px 12px", fontWeight: "600" } }, z)
              )
            )
          ),
          n(
            "tbody",
            null,
            W.length === 0 ? n(
              "tr",
              null,
              n(
                "td",
                { colSpan: 10, style: { padding: "24px", textAlign: "center", color: "var(--text-secondary, var(--nm-muted))" } },
                "Nenhum modelo corresponde aos critérios atuais."
              )
            ) : W.map((z, re) => {
              var le;
              const w = j === z.model, X = z.quarantined ? "danger" : z.online === !0 ? "ok" : z.online === !1 ? "danger" : "idle", ae = z.quarantined ? "Quarentena" : z.online === !0 ? "Online" : z.online === !1 ? "Erro" : "Sem teste", J = z.quarantined ? "var(--nm-danger)" : z.online === !0 ? "var(--nm-ok)" : z.online === !1 ? "var(--nm-danger)" : "var(--text-secondary, var(--nm-muted))";
              return n(
                "tr",
                {
                  key: z.model,
                  style: {
                    borderBottom: "1px solid var(--border-primary, var(--nm-border))",
                    opacity: z.autoAssignBlocked ? 0.65 : 1
                  }
                },
                n("td", { className: "nm-num", style: { padding: "8px 12px", color: "var(--text-secondary, var(--nm-muted))" } }, `${re + 1}`),
                n(
                  "td",
                  { style: { padding: "8px 12px", fontWeight: "500", color: "var(--text-primary, var(--nm-fg))" } },
                  n("span", null, z.model),
                  n(
                    "span",
                    { style: { marginLeft: "6px", fontSize: "11px", color: "var(--text-secondary, var(--nm-muted))" } },
                    z.group.replace("nexusmind_", "")
                  ),
                  z.isFree && n(
                    "span",
                    { className: "nm-pill", style: { marginLeft: "6px", fontSize: "10px", padding: "1px 6px" } },
                    "Grátis"
                  ),
                  w && n(
                    "span",
                    { className: "nm-pill", "data-tone": "accent", style: { marginLeft: "6px", fontSize: "10px", padding: "1px 6px" } },
                    "Fixado"
                  )
                ),
                // Controle 1-clique em 3 estados: Auto | VIP | Bloq.
                n(
                  "td",
                  { style: { padding: "8px 12px" } },
                  m ? n(
                    "div",
                    { className: "nm-mode-group" },
                    [
                      { id: "auto", label: "Auto" },
                      { id: "vip", label: "VIP" },
                      { id: "blocked", label: "Bloq." }
                    ].map(
                      (be) => n(
                        "button",
                        {
                          key: be.id,
                          type: "button",
                          className: "nm-mode-btn",
                          "data-active": z.accessMode === be.id ? be.id : void 0,
                          onClick: () => m(z.model, be.id),
                          title: be.id === "auto" ? "Liberado para pool automático dos agentes" : be.id === "vip" ? "Reservado apenas para Iris e Conselho" : "Bloqueado para roteamento automático"
                        },
                        be.label
                      )
                    )
                  ) : n(
                    "button",
                    {
                      onClick: () => ce(z.model),
                      className: "nm-btn",
                      style: { padding: "3px 8px", fontSize: "11px" }
                    },
                    z.autoAssignBlocked ? "Bloq." : "Auto"
                  )
                ),
                n(
                  "td",
                  { className: "nm-num", style: { padding: "8px 12px", fontWeight: "600", color: "var(--nm-fg)" } },
                  `${z.score}`,
                  z.toolCallOk !== null && n(
                    "span",
                    {
                      className: "nm-pill",
                      "data-tone": z.toolCallOk ? "ok" : "danger",
                      style: { marginLeft: "6px", fontSize: "9.5px", padding: "1px 5px" },
                      title: z.toolCallOk ? "Tool-Calling validado" : "Falha no Tool-Calling"
                    },
                    z.toolCallOk ? "TC" : "TC!"
                  )
                ),
                n(
                  "td",
                  {
                    style: { padding: "8px 12px", fontSize: "11px", maxWidth: "220px" },
                    title: z.inLadder ? `Ativo na escada do Control Plane${z.ladderTiers.length ? ` (${z.ladderTiers.join(", ")})` : ""}` : z.ladderExclusionReason || "Fora da escada"
                  },
                  z.inLadder ? n(
                    "span",
                    { className: "nm-pill", "data-tone": "ok", style: { fontSize: "10px", padding: "1px 6px" } },
                    "Sim"
                  ) : n(
                    "div",
                    { style: { display: "flex", flexDirection: "column", gap: "2px", alignItems: "flex-start" } },
                    n(
                      "span",
                      {
                        className: "nm-pill",
                        "data-tone": z.ladderExclusionReason === "VIP" ? "accent" : z.ladderExclusionReason === "bloqueado" ? "warn" : "danger",
                        style: { fontSize: "10px", padding: "1px 6px" }
                      },
                      "Não"
                    ),
                    z.ladderExclusionReason && n(
                      "span",
                      {
                        style: {
                          fontSize: "10.5px",
                          color: "var(--text-secondary, var(--nm-muted))",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          maxWidth: "200px",
                          display: "inline-block"
                        }
                      },
                      z.ladderExclusionReason
                    )
                  )
                ),
                n(
                  "td",
                  { className: "nm-num", style: { padding: "8px 12px", fontSize: "11.5px", color: J, whiteSpace: "nowrap" } },
                  n(
                    "span",
                    { style: { display: "inline-flex", alignItems: "center", gap: "6px" } },
                    n("span", { className: "nm-led", "data-tone": X === "idle" ? void 0 : X }),
                    ae
                  )
                ),
                n("td", { className: "nm-num", style: { padding: "8px 12px", color: "var(--text-secondary, var(--nm-fg-secondary))" } }, z.calls > 0 ? z.calls.toLocaleString("pt-BR") : "—"),
                n("td", { className: "nm-num", style: { padding: "8px 12px", color: "var(--text-secondary, var(--nm-muted))" } }, ba(z.avgFirstTokenMs ?? z.avgDurationMs ?? z.pingLatencyMs)),
                n("td", { className: "nm-num", style: { padding: "8px 12px", color: "var(--text-secondary, var(--nm-muted))" } }, Xn(z.avgCostUsd, { isFree: z.isFree, estimatedProbeUsd: ((le = f == null ? void 0 : f[z.model]) == null ? void 0 : le.estimatedCostUsd) ?? null })),
                n(
                  "td",
                  { style: { padding: "8px 12px", whiteSpace: "nowrap" } },
                  n(
                    "div",
                    { style: { display: "flex", gap: "5px" } },
                    n(
                      "button",
                      {
                        type: "button",
                        className: "nm-btn",
                        "data-variant": w ? "soft" : "ghost",
                        onClick: () => Y(z.model),
                        title: w ? "Desafixar deste tier" : `Fixar como padrão para ${_}`,
                        style: { padding: "3px 8px", fontSize: "11px" }
                      },
                      w ? "Desafixar" : "Fixar"
                    ),
                    n(
                      "button",
                      {
                        type: "button",
                        className: "nm-btn",
                        "data-variant": "ghost",
                        onClick: () => u(z.model),
                        style: { padding: "3px 8px", fontSize: "11px" }
                      },
                      "Testar"
                    ),
                    ve.length > 0 && z.accessMode !== "blocked" && n(
                      "button",
                      {
                        type: "button",
                        className: "nm-btn",
                        "data-variant": "soft",
                        onClick: () => se(z.model, z.group),
                        disabled: R === z.model,
                        style: { padding: "3px 8px", fontSize: "11px", fontWeight: "600" }
                      },
                      R === z.model ? "..." : "Aplicar"
                    )
                  )
                )
              );
            })
          )
        )
      )
    );
  };
}
const Nn = "https://nexusmind.digital/api/v1", ud = `${Nn}/mcp`, ar = "nm_api_cache_v2:";
function Tn(a) {
  if (!a) return !1;
  const t = a.trim();
  return t.startsWith("mcp_at_") || t.startsWith("mcp_");
}
function ct(a) {
  if (!a) return "";
  const t = [];
  for (const [e, n] of Object.entries(a))
    if (!(n == null || n === ""))
      if (Array.isArray(n)) {
        const o = n.filter((r) => r != null && String(r) !== "");
        if (o.length === 0) continue;
        t.push(`${encodeURIComponent(e)}=${encodeURIComponent(o.map(String).join(","))}`);
      } else
        t.push(`${encodeURIComponent(e)}=${encodeURIComponent(String(n))}`);
  return t.length > 0 ? `?${t.join("&")}` : "";
}
function Zs(a, t) {
  let e;
  try {
    e = a ? JSON.parse(a) : null;
  } catch {
    return {
      ok: !1,
      error: {
        http_status: t,
        message: t >= 200 && t < 300 ? "Resposta JSON inválida da API" : `HTTP ${t}`
      }
    };
  }
  if (t < 200 || t >= 300) {
    const n = e && typeof e.message == "string" && e.message || (e == null ? void 0 : e.error) && typeof e.error.message == "string" && e.error.message || `HTTP ${t}`;
    return {
      ok: !1,
      error: {
        http_status: t,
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
          http_status: t,
          code: n,
          message: typeof e.message == "string" && e.message ? e.message : `Erro da API (code ${n})`
        }
      };
    if ("data" in e)
      return { ok: !0, data: e.data };
  }
  return { ok: !0, data: e };
}
function ei(a, t) {
  var r, c, s, u, l, i, m;
  if (t < 200 || t >= 300)
    return {
      ok: !1,
      error: { http_status: t, message: `MCP HTTP ${t}` }
    };
  let e = a.trim();
  if (e.startsWith("event:") || e.startsWith("data:")) {
    const d = e.split(/\r?\n/).filter((f) => f.startsWith("data:")).map((f) => f.slice(5).trim()).filter(Boolean);
    d.length > 0 && (e = d[d.length - 1]);
  }
  let n;
  try {
    n = JSON.parse(e);
  } catch {
    return {
      ok: !1,
      error: { http_status: t, message: "Resposta MCP JSON inválida" }
    };
  }
  if (n != null && n.error)
    return {
      ok: !1,
      error: {
        http_status: t,
        code: typeof n.error.code == "number" ? n.error.code : void 0,
        message: n.error.message || "Erro JSON-RPC MCP"
      }
    };
  if ((r = n == null ? void 0 : n.result) != null && r.isError) {
    const d = ((u = (s = (c = n.result) == null ? void 0 : c.content) == null ? void 0 : s[0]) == null ? void 0 : u.text) || "MCP tool retornou isError";
    return {
      ok: !1,
      error: { http_status: t, message: String(d) }
    };
  }
  const o = (m = (i = (l = n == null ? void 0 : n.result) == null ? void 0 : l.content) == null ? void 0 : i[0]) == null ? void 0 : m.text;
  if (typeof o == "string" && o.trim())
    try {
      const d = JSON.parse(o);
      if (d && typeof d == "object")
        return "result" in d && d.result && typeof d.result == "object" && "data" in d.result ? { ok: !0, data: d.result.data } : "code" in d && Number(d.code) !== 0 ? {
          ok: !1,
          error: {
            http_status: t,
            code: Number(d.code),
            message: d.message || `MCP erro code ${d.code}`
          }
        } : "data" in d ? { ok: !0, data: d.data } : { ok: !0, data: d };
    } catch {
      return {
        ok: !1,
        error: { http_status: t, message: "Conteúdo interno MCP inválido" }
      };
    }
  if (n != null && n.result && typeof n.result == "object" && "structuredContent" in n.result) {
    const d = n.result.structuredContent;
    return d && typeof d == "object" && "data" in d ? { ok: !0, data: d.data } : { ok: !0, data: d };
  }
  return {
    ok: !1,
    error: { http_status: t, message: "Resposta MCP sem payload" }
  };
}
function Qa(a, t = Date.now()) {
  if (!a) return "sem data";
  const e = Date.parse(a);
  if (!Number.isFinite(e)) return "sem data";
  const n = Math.max(0, Math.floor((t - e) / 1e3));
  if (n < 45) return "agora";
  const o = Math.floor(n / 60);
  if (o < 60) return `há ${o} min`;
  const r = Math.floor(o / 60);
  return r < 24 ? `há ${r} h` : `há ${Math.floor(r / 24)} d`;
}
function Yn(a, t = Date.now()) {
  var e, n, o;
  if (a.status === "live") {
    const r = Qa(a.fetched_at, t), c = a.source === "mcp" ? "MCP" : "ao vivo";
    return r === "agora" ? `${c} · agora` : `${c} · ${r}`;
  }
  if (a.status === "stale") {
    const r = Qa(a.fetched_at, t), c = (e = a.error) != null && e.http_status ? ` · HTTP ${a.error.http_status}` : "";
    return r === "agora" ? `desatualizado${c}` : `desatualizado ${r}${c}`;
  }
  if (a.status === "empty") {
    const r = Qa(a.fetched_at, t);
    return r === "agora" ? "sem registros · agora" : `sem registros · ${r}`;
  }
  return (n = a.error) != null && n.http_status ? `erro HTTP ${a.error.http_status}` : (o = a.error) != null && o.message ? `erro: ${a.error.message}` : "indisponível";
}
function Zn(a, t, e) {
  const n = nr(e);
  if (t && n) {
    const o = or(n, t);
    if (o)
      return {
        status: "stale",
        data: o.data,
        fetched_at: o.fetched_at,
        source: "cache",
        route: a
      };
  }
  return {
    status: "empty",
    data: null,
    fetched_at: null,
    source: "none",
    route: a
  };
}
function nr(a) {
  if (a !== void 0) return a;
  try {
    if (typeof localStorage < "u") return localStorage;
  } catch {
  }
  return null;
}
function or(a, t) {
  if (!a) return null;
  try {
    const e = a.getItem(`${ar}${t}`);
    if (!e) return null;
    const n = JSON.parse(e);
    if (n && typeof n == "object" && typeof n.fetched_at == "string" && "data" in n)
      return n;
  } catch {
  }
  return null;
}
function ti(a, t, e) {
  if (a)
    try {
      a.setItem(`${ar}${t}`, JSON.stringify(e));
    } catch {
    }
}
function Wt(a, t) {
  const e = (t.baseUrl || Nn).replace(/\/+$/, ""), n = t.mcpUrl || `${e}/mcp`, o = t.timeoutMs ?? 1e4, r = t.now || (() => /* @__PURE__ */ new Date()), c = t.userAgent || "BuzzDesktop/NexusMindPlugin-v2", s = nr(t.storage);
  async function u(l) {
    var M;
    const i = ct(l.query), m = `${l.path}${i}`, d = `${e}${m}`, f = or(s, l.cacheKey), p = (k) => f ? {
      status: "stale",
      data: f.data,
      fetched_at: f.fetched_at,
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
    }, g = (k, v) => {
      const b = r().toISOString();
      return ti(s, l.cacheKey, { data: k, fetched_at: b, source: v }), {
        status: k == null || (l.isEmpty ? l.isEmpty(k) : !1) ? "empty" : "live",
        data: k,
        fetched_at: b,
        source: v,
        route: m
      };
    };
    if (!((M = a == null ? void 0 : a.host) != null && M.request))
      return p({ http_status: null, message: "ctx.host.request indisponível" });
    const C = await t.getToken(), _ = typeof C == "string" ? C.trim() : "";
    if (!_)
      return p({ http_status: 401, message: "Token de autenticação ausente" });
    const O = {
      Authorization: `Bearer ${_}`,
      Accept: "application/json",
      "User-Agent": c
    };
    let x;
    l.method === "POST" && l.body !== void 0 && (O["Content-Type"] = "application/json", x = JSON.stringify(l.body));
    let y = null;
    try {
      const k = await a.host.request({
        url: d,
        method: l.method,
        headers: O,
        body: x,
        timeoutMs: o
      }), v = Zs(k.body, k.status);
      if (v.ok)
        return g(v.data, "rest");
      y = v.error;
    } catch (k) {
      y = {
        http_status: null,
        message: k != null && k.message ? String(k.message) : "Erro de rede ao consultar NexusMind"
      };
    }
    if (!!l.mcpFallback && (y.http_status === 401 || y.http_status === 403) && Tn(_) && l.mcpFallback)
      try {
        const k = l.mcpFallback.buildArguments ? l.mcpFallback.buildArguments() : {}, v = await a.host.request({
          url: n,
          method: "POST",
          headers: {
            Authorization: `Bearer ${_}`,
            "Content-Type": "application/json",
            Accept: "application/json, text/event-stream",
            "User-Agent": c
          },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "tools/call",
            params: {
              name: l.mcpFallback.toolName,
              arguments: k
            }
          }),
          timeoutMs: o
        }), b = ei(v.body, v.status);
        return b.ok ? g(b.data, "mcp") : p(b.error);
      } catch (k) {
        return p({
          http_status: y.http_status,
          message: k != null && k.message ? String(k.message) : y.message
        });
      }
    return p(y);
  }
  return {
    getUserProfile() {
      return u({
        method: "GET",
        path: "/user/profile",
        cacheKey: "user_profile",
        mcpFallback: { toolName: "user_get_profile" }
      });
    },
    getWalletBalance() {
      return u({
        method: "GET",
        path: "/wallet/balance",
        cacheKey: "wallet_balance"
      });
    },
    getPlatformQuotas() {
      return u({
        method: "GET",
        path: "/user/platform-quotas",
        cacheKey: "user_platform_quotas",
        isEmpty: (l) => !Array.isArray(l == null ? void 0 : l.platform_quotas) || l.platform_quotas.length === 0
      });
    },
    getDashboardSnapshotV2(l) {
      const i = ct(l);
      return u({
        method: "GET",
        path: "/usage/dashboard/snapshot-v2",
        query: l,
        cacheKey: `dashboard_snapshot_v2:${i || "default"}`
      });
    },
    getDashboardStats() {
      return u({
        method: "GET",
        path: "/usage/dashboard/stats",
        cacheKey: "dashboard_stats",
        mcpFallback: { toolName: "user_get_dashboard" }
      });
    },
    getDashboardTrend(l) {
      const i = ct(l);
      return u({
        method: "GET",
        path: "/usage/dashboard/trend",
        query: l,
        cacheKey: `dashboard_trend:${i || "default"}`,
        isEmpty: (m) => !Array.isArray(m == null ? void 0 : m.trend) || m.trend.length === 0
      });
    },
    getDashboardModels(l) {
      const i = ct(l);
      return u({
        method: "GET",
        path: "/usage/dashboard/models",
        query: l,
        cacheKey: `dashboard_models:${i || "default"}`,
        isEmpty: (m) => !Array.isArray(m == null ? void 0 : m.models) || m.models.length === 0
      });
    },
    getUsageStats(l) {
      const i = ct(l);
      return u({
        method: "GET",
        path: "/usage/stats",
        query: l,
        cacheKey: `usage_stats:${i || "default"}`,
        mcpFallback: {
          toolName: "user_get_usage_stats",
          buildArguments: () => l ? { query: l } : {}
        }
      });
    },
    listUsage(l) {
      const i = ct(l);
      return u({
        method: "GET",
        path: "/usage",
        query: l,
        cacheKey: `usage_list:${i || "default"}`,
        isEmpty: (m) => !Array.isArray(m == null ? void 0 : m.items) || m.items.length === 0,
        mcpFallback: {
          toolName: "user_list_usage",
          buildArguments: () => l ? { query: l } : {}
        }
      });
    },
    listUsageErrors(l) {
      const i = ct(l);
      return u({
        method: "GET",
        path: "/usage/errors",
        query: l,
        cacheKey: `usage_errors:${i || "default"}`,
        isEmpty: (m) => !Array.isArray(m == null ? void 0 : m.items) || m.items.length === 0
      });
    },
    listApiKeys(l) {
      const i = ct(l);
      return u({
        method: "GET",
        path: "/keys",
        query: l,
        cacheKey: `api_keys:${i || "default"}`,
        isEmpty: (m) => !Array.isArray(m == null ? void 0 : m.items) || m.items.length === 0
      });
    },
    listAvailableGroups() {
      return u({
        method: "GET",
        path: "/groups/available",
        cacheKey: "groups_available",
        isEmpty: (l) => !Array.isArray(l) || l.length === 0
      });
    },
    getUserGroupRates() {
      return u({
        method: "GET",
        path: "/groups/rates",
        cacheKey: "groups_rates",
        isEmpty: (l) => !l || typeof l != "object" || Object.keys(l).length === 0
      });
    },
    getApiKeysUsage(l) {
      const i = [...l].sort((m, d) => m - d);
      return u({
        method: "POST",
        path: "/usage/dashboard/api-keys-usage",
        body: { api_key_ids: l },
        cacheKey: `api_keys_usage:${i.join(",") || "empty"}`,
        isEmpty: (m) => !(m != null && m.stats) || Object.keys(m.stats).length === 0
      });
    },
    listAvailableChannels() {
      return u({
        method: "GET",
        path: "/channels/available",
        cacheKey: "channels_available",
        isEmpty: (l) => !Array.isArray(l) || l.length === 0
      });
    },
    getSubscriptionsSummary() {
      return u({
        method: "GET",
        path: "/subscriptions/summary",
        cacheKey: "subscriptions_summary",
        isEmpty: (l) => !Array.isArray(l == null ? void 0 : l.subscriptions) || l.subscriptions.length === 0
      });
    },
    getChannelMonitorV2Snapshot(l) {
      const i = ct(l);
      return u({
        method: "GET",
        path: "/channel-monitor-v2/snapshot",
        query: l,
        cacheKey: `channel_monitor_v2_snapshot:${i || "default"}`
      });
    }
  };
}
const ia = "buzz-agent:", bt = "não atribuído";
function rr(a) {
  if (typeof a != "string") return bt;
  const t = a.trim();
  if (!t || !t.toLowerCase().startsWith(ia))
    return bt;
  const e = t.slice(ia.length), n = e.indexOf(":");
  return (n === -1 ? e : e.slice(0, n)).trim().toLowerCase() || bt;
}
function xa(a, t) {
  if (!Array.isArray(a) || a.length === 0) return null;
  const e = [...a].sort((c, s) => c - s), n = e.length, o = Math.max(0, Math.min(n - 1, Math.ceil(t / 100 * n) - 1)), r = e[o];
  return Number.isInteger(r) ? r : Math.round(r * 1e3) / 1e3;
}
function ka(a) {
  if (typeof a == "boolean" || a == null) return 0;
  const t = Number(a);
  return !Number.isFinite(t) || t <= 0 ? 0 : Math.trunc(t);
}
function eo(a) {
  if (typeof a == "boolean" || a == null) return 0;
  const t = Number(a);
  return !Number.isFinite(t) || t <= 0 ? 0 : t;
}
function to(a) {
  if (typeof a == "boolean" || a == null) return null;
  const t = Number(a);
  return !Number.isFinite(t) || t < 0 ? null : t;
}
function Ja(a) {
  return Math.round(a * 1e6) / 1e6;
}
function ai(a) {
  if (!a || typeof a != "object") return !1;
  if (a.is_error === !0 || typeof a.error == "string" && a.error.trim().length > 0 || a.error && typeof a.error == "object" && Object.keys(a.error).length > 0)
    return !0;
  const t = String(a.status || "").trim().toLowerCase();
  if (t === "error" || t === "failed" || t === "failure") return !0;
  for (const e of [a.status_code, a.http_status])
    if (typeof e == "number" && Number.isFinite(e) && e >= 400)
      return !0;
  return !1;
}
function ao() {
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
function no(a, t) {
  a.requests += 1, ai(t) && (a.errorCount += 1), a.inputTokens += ka(t.input_tokens), a.outputTokens += ka(t.output_tokens), a.cacheCreationTokens += ka(t.cache_creation_tokens), a.cacheReadTokens += ka(t.cache_read_tokens), a.actualCost += eo(t.actual_cost), a.totalCost += eo(t.total_cost);
  const e = to(t.duration_ms);
  e !== null && a.durations.push(e);
  const n = to(t.first_token_ms);
  n !== null && a.firstTokens.push(n);
}
function oo(a) {
  const t = a.requests, e = a.errorCount, n = a.cacheCreationTokens + a.cacheReadTokens, o = a.inputTokens + a.outputTokens + n;
  return {
    requests: t,
    error_count: e,
    error_rate: t > 0 ? Ja(e / t) : 0,
    tokens: {
      input: a.inputTokens,
      output: a.outputTokens,
      cache_creation: a.cacheCreationTokens,
      cache_read: a.cacheReadTokens,
      cache: n,
      total: o
    },
    actual_cost: Ja(a.actualCost),
    total_cost: Ja(a.totalCost),
    duration_ms: {
      p50: xa(a.durations, 50),
      p95: xa(a.durations, 95)
    },
    first_token_ms: {
      p50: xa(a.firstTokens, 50),
      p95: xa(a.firstTokens, 95)
    }
  };
}
function Da(a) {
  const t = /* @__PURE__ */ new Map(), e = ao();
  let n = 0, o = 0;
  for (const s of a || []) {
    if (!s || typeof s != "object") continue;
    const u = rr(s.session_id);
    u === bt ? o += 1 : n += 1;
    let l = t.get(u);
    l || (l = ao(), t.set(u, l)), no(l, s), no(e, s);
  }
  const r = Array.from(t.entries()).map(([s, u]) => ({
    agent: s,
    ...oo(u)
  }));
  r.sort((s, u) => u.actual_cost !== s.actual_cost ? u.actual_cost - s.actual_cost : u.requests !== s.requests ? u.requests - s.requests : s.agent < u.agent ? -1 : s.agent > u.agent ? 1 : 0);
  const c = oo(e);
  return {
    agents: r,
    totals: {
      ...c,
      attributed_requests: n,
      unattributed_requests: o
    }
  };
}
const ni = "https://api.nexusmind.digital/api/v1/mcp", sr = "nm_mcp_v1:", oi = "nm_mcp_day_v1:", pt = "Sessão expirada. Clique em Conectar conta", md = "Sem medição de saúde ainda", ro = 6, ri = 5, _a = 100;
function si() {
  try {
    if (typeof localStorage < "u" && localStorage)
      return localStorage;
  } catch {
  }
  return null;
}
function Xa(a, t) {
  if (!a) return null;
  try {
    const e = a.getItem(t);
    if (!e) return null;
    const n = JSON.parse(e);
    if (n && typeof n == "object" && typeof n.fetched_at == "string" && "data" in n)
      return n;
  } catch {
  }
  return null;
}
function so(a, t, e) {
  if (a)
    try {
      a.setItem(t, JSON.stringify(e));
    } catch {
    }
}
function ii(a, t) {
  const e = String(t || "").trim(), n = e.toLowerCase();
  return a === 401 || n.includes("invalid token") || n.includes("unauthorized") || n.includes("token expired") || n.includes("expired token") || n.includes("missing token") || n.includes("invalid_token") ? pt : a === 403 ? "Sem permissão para acessar este recurso na conta NexusMind." : a && a >= 500 ? `Serviço NexusMind temporariamente indisponível (HTTP ${a}).` : e || (a ? `Falha na consulta MCP (HTTP ${a}).` : "Falha ao consultar NexusMind via MCP.");
}
function jt(a, t) {
  if (a === 401) return !0;
  const e = String(t || "").toLowerCase();
  return e.includes("invalid token") || e.includes("unauthorized") || e.includes("token expired") || e.includes("expired token") || e.includes("invalid_token");
}
function zt(a, t) {
  return typeof t == "boolean" ? t : Tn(a);
}
function li(a) {
  var r, c;
  const t = String(a || "").trim();
  if (!t)
    return { ok: !1, message: "Resposta vazia do servidor MCP" };
  let e = null;
  try {
    e = JSON.parse(t);
  } catch {
    const s = t.split(/\r?\n/).map((u) => u.trim()).filter((u) => u.startsWith("data:")).map((u) => u.slice(5).trim()).filter((u) => u.length > 0 && u !== "[DONE]");
    for (let u = s.length - 1; u >= 0; u--)
      try {
        e = JSON.parse(s[u]);
        break;
      } catch {
      }
  }
  if (!e || typeof e != "object")
    return { ok: !1, message: "Resposta MCP fora do formato JSON-RPC esperado" };
  if (e.error) {
    const s = String(((r = e.error) == null ? void 0 : r.message) || "Erro JSON-RPC no servidor MCP"), l = Number((c = e.error) == null ? void 0 : c.code) === 401 || jt(null, s);
    return {
      ok: !1,
      message: l ? pt : s,
      isUnauthorized: l
    };
  }
  const n = e.result ?? e;
  if (n && typeof n == "object" && n.isError) {
    const u = (Array.isArray(n.content) ? n.content.map((i) => (i == null ? void 0 : i.text) || "").join(" ").trim() : "") || String(n.message || "Ferramenta MCP retornou erro"), l = jt(null, u);
    return {
      ok: !1,
      message: l ? pt : u,
      isUnauthorized: l
    };
  }
  let o = null;
  if (n && typeof n == "object" && n.structuredContent !== void 0)
    o = n.structuredContent;
  else if (Array.isArray(n == null ? void 0 : n.content)) {
    const s = n.content.find((u) => typeof (u == null ? void 0 : u.text) == "string" && u.text.trim().length > 0);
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
      const s = String(o.message || o.error || `Erro código ${o.code}`), u = o.code === 401 || jt(null, s);
      return { ok: !1, message: u ? pt : s, isUnauthorized: u };
    }
    if ("result" in o && o.result && typeof o.result == "object" && "data" in o.result)
      return { ok: !0, data: o.result.data };
    if ("data" in o && o.data !== void 0 && ("code" in o || "message" in o || Object.keys(o).length <= 3))
      return { ok: !0, data: o.data };
  }
  return { ok: !0, data: o };
}
function ci(a, t) {
  const e = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a || "").trim()), n = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || "").trim());
  if (!e || !n) return [];
  const o = Date.UTC(Number(e[1]), Number(e[2]) - 1, Number(e[3])), r = Date.UTC(Number(n[1]), Number(n[2]) - 1, Number(n[3]));
  if (!Number.isFinite(o) || !Number.isFinite(r) || r < o) return [];
  const c = [], s = 864e5, u = 366;
  for (let l = o, i = 0; l <= r && i < u; l += s, i++) {
    const m = new Date(l), d = m.getUTCFullYear(), f = String(m.getUTCMonth() + 1).padStart(2, "0"), p = String(m.getUTCDate()).padStart(2, "0");
    c.push(`${d}-${f}-${p}`);
  }
  return c;
}
function ir(a = Date.now()) {
  const t = new Date(a);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}
async function di(a, t, e) {
  const n = Math.max(1, Math.floor(t || 1)), o = new Array(a.length);
  let r = 0;
  const c = Array.from({ length: Math.min(n, a.length) }, async () => {
    for (; ; ) {
      const s = r++;
      if (s >= a.length) break;
      o[s] = await e(a[s], s);
    }
  });
  return await Promise.all(c), o;
}
function ne(a, t = 0) {
  const e = Number(a);
  return Number.isFinite(e) ? e : t;
}
function ui(a) {
  const t = /* @__PURE__ */ new Map();
  for (const e of a || []) {
    const n = String((e == null ? void 0 : e.model) || "").trim() || "desconhecido";
    let o = t.get(n);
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
    }, t.set(n, o));
    const r = ne(e == null ? void 0 : e.input_tokens), c = ne(e == null ? void 0 : e.output_tokens), s = ne(e == null ? void 0 : e.cache_read_tokens), u = ne(e == null ? void 0 : e.cache_creation_tokens), l = ne(e == null ? void 0 : e.total_tokens, r + c + s + u), i = ne((e == null ? void 0 : e.total_cost) ?? (e == null ? void 0 : e.cost)), m = ne(e == null ? void 0 : e.actual_cost, i);
    o.requests += 1, o.input_tokens += r, o.output_tokens += c, o.cache_creation_tokens += u, o.cache_read_tokens += s, o.total_tokens += l, o.cost += i, o.actual_cost += m;
  }
  return Array.from(t.values()).sort((e, n) => n.actual_cost !== e.actual_cost ? n.actual_cost - e.actual_cost : n.requests !== e.requests ? n.requests - e.requests : e.model.localeCompare(n.model));
}
function mi(a, t = {}) {
  var n;
  const e = /* @__PURE__ */ new Map();
  for (const o of a || []) {
    const r = o == null ? void 0 : o.group_id, c = typeof r == "number" && Number.isFinite(r) ? r : null, u = String((o == null ? void 0 : o.group_name) || ((n = o == null ? void 0 : o.group) == null ? void 0 : n.name) || "").trim() || (c !== null && t[c] ? t[c] : "") || String((o == null ? void 0 : o.platform) || "").trim() || (c !== null ? `Grupo #${c}` : "Sem grupo"), l = c !== null ? `id:${c}` : `name:${u.toLowerCase()}`;
    let i = e.get(l);
    i || (i = {
      group_id: c,
      group_name: u,
      requests: 0,
      total_tokens: 0,
      cost: 0,
      actual_cost: 0
    }, e.set(l, i));
    const m = ne(o == null ? void 0 : o.input_tokens), d = ne(o == null ? void 0 : o.output_tokens), f = ne(o == null ? void 0 : o.cache_read_tokens), p = ne(o == null ? void 0 : o.cache_creation_tokens), g = ne(o == null ? void 0 : o.total_tokens, m + d + f + p), C = ne((o == null ? void 0 : o.total_cost) ?? (o == null ? void 0 : o.cost)), _ = ne(o == null ? void 0 : o.actual_cost, C);
    i.requests += 1, i.total_tokens += g, i.cost += C, i.actual_cost += _;
  }
  return Array.from(e.values()).sort((o, r) => r.actual_cost !== o.actual_cost ? r.actual_cost - o.actual_cost : r.requests !== o.requests ? r.requests - o.requests : o.group_name.localeCompare(r.group_name));
}
function pi(a) {
  const t = {};
  for (const e of a || []) {
    const n = Number(e == null ? void 0 : e.api_key_id);
    if (!Number.isFinite(n) || n <= 0) continue;
    t[n] || (t[n] = { requests: 0, tokens: 0, cost: 0, actual_cost: 0 });
    const o = ne(e == null ? void 0 : e.input_tokens), r = ne(e == null ? void 0 : e.output_tokens), c = ne(e == null ? void 0 : e.total_tokens, o + r), s = ne((e == null ? void 0 : e.total_cost) ?? (e == null ? void 0 : e.cost)), u = ne(e == null ? void 0 : e.actual_cost, s);
    t[n].requests += 1, t[n].tokens += c, t[n].cost += s, t[n].actual_cost += u;
  }
  return t;
}
function fi(a) {
  return `amostra das últimas ${Math.max(0, Math.floor(a))} requisições`;
}
function ta(a) {
  const t = {};
  for (const [e, n] of Object.entries(a))
    n == null || n === "" || (t[e] = n);
  return t;
}
function Et(a, t) {
  const e = (t.mcpUrl || ni).replace(/\/+$/, ""), n = t.storage !== void 0 ? t.storage : si(), o = t.timeoutMs ?? 15e3, r = t.userAgent ?? "BuzzDesktop/2.3", c = t.now ?? (() => Date.now());
  let s = 1;
  const u = async () => {
    const i = await t.getToken();
    return typeof i == "string" ? i.trim() : "";
  };
  async function l(i, m = {}, d = {}) {
    var O, x;
    const f = `mcp:${i}`, p = d.cacheKey ? `${sr}${d.cacheKey}` : null, g = p && !d.bypassCache ? Xa(n, p) : null, C = (y, h) => {
      const M = ii(y, h), k = jt(y, h);
      return !k && g ? {
        status: "stale",
        data: g.data,
        fetched_at: g.fetched_at,
        source: "cache",
        route: f,
        error: { http_status: y, message: M }
      } : {
        status: "error",
        data: null,
        fetched_at: null,
        source: "none",
        route: f,
        error: { http_status: k ? 401 : y, message: M }
      };
    };
    if (!((O = a == null ? void 0 : a.host) != null && O.request))
      return C(null, "ctx.host.request indisponível neste runtime");
    const _ = await u();
    if (!_)
      return C(401, pt);
    try {
      const y = s++, h = await a.host.request({
        url: e,
        method: "POST",
        headers: {
          Authorization: `Bearer ${_}`,
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          "User-Agent": r
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: y,
          method: "tools/call",
          params: {
            name: i,
            arguments: m
          }
        }),
        timeoutMs: o
      });
      if (h.status === 401)
        return C(401, pt);
      if (h.status < 200 || h.status >= 300) {
        let b = `HTTP ${h.status}`;
        try {
          const A = h.body ? JSON.parse(h.body) : null;
          b = ((x = A == null ? void 0 : A.error) == null ? void 0 : x.message) || (A == null ? void 0 : A.message) || (A == null ? void 0 : A.error) || b;
        } catch {
        }
        return C(h.status, String(b));
      }
      const M = li(h.body);
      if (!M.ok)
        return C(M.isUnauthorized ? 401 : h.status, M.message);
      const k = d.transform ? d.transform(M.data) : M.data, v = new Date(c()).toISOString();
      return p && so(n, p, { fetched_at: v, data: k, route: f }), d.isEmpty && d.isEmpty(k) ? {
        status: "empty",
        data: k,
        fetched_at: v,
        source: "mcp",
        route: f
      } : {
        status: "live",
        data: k,
        fetched_at: v,
        source: "mcp",
        route: f
      };
    } catch (y) {
      return C(null, y != null && y.message ? String(y.message) : "Erro de rede ao consultar MCP");
    }
  }
  return {
    mcpUrl: e,
    callTool: l,
    /** 1. user_get_profile (saldo e dados da conta) */
    getProfile: (i) => l("user_get_profile", {}, {
      cacheKey: "user_profile",
      bypassCache: i == null ? void 0 : i.bypassCache,
      transform: (m) => {
        const d = m != null && m.user && typeof m.user == "object" ? m.user : m || {};
        return {
          id: typeof d.id == "number" ? d.id : void 0,
          username: d.username || d.name || void 0,
          email: d.email || void 0,
          balance: typeof d.balance == "number" ? d.balance : void 0,
          role: d.role || void 0,
          status: d.status || void 0,
          allowed_groups: Array.isArray(d.allowed_groups) ? d.allowed_groups : void 0,
          concurrency: typeof d.concurrency == "number" ? d.concurrency : void 0
        };
      }
    }),
    /** 2. user_get_dashboard (totais de hoje e acumulados) */
    getDashboard: (i) => l("user_get_dashboard", {}, {
      cacheKey: "user_dashboard",
      bypassCache: i == null ? void 0 : i.bypassCache,
      transform: (m) => {
        const d = m && typeof m == "object" ? m : {};
        return {
          total_api_keys: ne(d.total_api_keys),
          active_api_keys: ne(d.active_api_keys),
          total_requests: ne(d.total_requests),
          total_input_tokens: ne(d.total_input_tokens),
          total_output_tokens: ne(d.total_output_tokens),
          total_cache_creation_tokens: ne(d.total_cache_creation_tokens),
          total_cache_read_tokens: ne(d.total_cache_read_tokens),
          total_cache_tokens: ne(d.total_cache_tokens),
          total_tokens: ne(d.total_tokens),
          total_cost: ne(d.total_cost),
          total_actual_cost: ne(d.total_actual_cost, ne(d.total_cost)),
          today_requests: ne(d.today_requests),
          today_input_tokens: ne(d.today_input_tokens),
          today_output_tokens: ne(d.today_output_tokens),
          today_cache_creation_tokens: ne(d.today_cache_creation_tokens),
          today_cache_read_tokens: ne(d.today_cache_read_tokens),
          today_cache_tokens: ne(d.today_cache_tokens),
          today_tokens: ne(d.today_tokens),
          today_cost: ne(d.today_cost),
          today_actual_cost: ne(d.today_actual_cost, ne(d.today_cost)),
          average_duration_ms: ne(d.average_duration_ms),
          rpm: ne(d.rpm),
          tpm: ne(d.tpm)
        };
      }
    }),
    /** 3. user_get_usage_stats (totais agregados para um intervalo start_date..end_date) */
    getUsageStats: (i = {}, m) => {
      const d = ta({
        api_key_id: i.api_key_id,
        group_id: i.group_id,
        model: i.model,
        start_date: i.start_date,
        end_date: i.end_date,
        timezone: i.timezone,
        period: i.period,
        stream: i.stream
      }), f = JSON.stringify(d);
      return l(
        "user_get_usage_stats",
        Object.keys(d).length > 0 ? { query: d } : {},
        {
          cacheKey: `usage_stats:${f}`,
          bypassCache: m == null ? void 0 : m.bypassCache,
          transform: (p) => {
            const g = p && typeof p == "object" ? p : {}, C = ne(g.total_cost ?? g.cost), _ = ne(g.total_actual_cost ?? g.actual_cost, C);
            return {
              ...g,
              total_requests: ne(g.total_requests ?? g.requests),
              total_input_tokens: ne(g.total_input_tokens ?? g.input_tokens),
              total_output_tokens: ne(g.total_output_tokens ?? g.output_tokens),
              total_cache_tokens: ne(g.total_cache_tokens ?? g.cache_tokens),
              total_tokens: ne(g.total_tokens ?? g.tokens),
              total_cost: C,
              total_actual_cost: _,
              average_duration_ms: ne(g.average_duration_ms ?? g.avg_duration_ms)
            };
          },
          isEmpty: (p) => ne(p.total_requests) === 0 && ne(p.total_tokens) === 0 && ne(p.total_actual_cost) === 0
        }
      );
    },
    /** 4. user_list_usage (página única de logs de uso) */
    listUsage: (i = {}, m) => {
      const d = Math.min(_a, Math.max(1, Number(i.page_size || 100))), f = ta({
        page: i.page ?? 1,
        page_size: d,
        api_key_id: i.api_key_id,
        group_id: i.group_id,
        model: i.model,
        start_date: i.start_date,
        end_date: i.end_date,
        timezone: i.timezone,
        period: i.period,
        stream: i.stream
      });
      return l(
        "user_list_usage",
        { query: f },
        {
          cacheKey: `usage_list:${JSON.stringify(f)}`,
          bypassCache: m == null ? void 0 : m.bypassCache,
          transform: (p) => {
            const g = Array.isArray(p) ? p : Array.isArray(p == null ? void 0 : p.items) ? p.items : Array.isArray(p == null ? void 0 : p.data) ? p.data : [], C = ne(p == null ? void 0 : p.total, g.length), _ = ne(p == null ? void 0 : p.page_size, d) || d;
            return {
              items: g,
              total: C,
              page: ne(p == null ? void 0 : p.page, Number(i.page || 1)),
              page_size: _,
              pages: (p == null ? void 0 : p.pages) !== void 0 ? ne(p.pages) : Math.max(1, Math.ceil(C / _))
            };
          },
          isEmpty: (p) => !Array.isArray(p.items) || p.items.length === 0
        }
      );
    },
    /** 5. user_list_api_keys */
    listApiKeys: (i = {}, m) => {
      const d = Math.min(_a, Math.max(1, Number(i.page_size || 100))), f = ta({
        page: i.page ?? 1,
        page_size: d,
        search: i.search,
        status: i.status,
        group_id: i.group_id
      });
      return l(
        "user_list_api_keys",
        { query: f },
        {
          cacheKey: `api_keys:${JSON.stringify(f)}`,
          bypassCache: m == null ? void 0 : m.bypassCache,
          transform: (p) => {
            const g = Array.isArray(p) ? p : Array.isArray(p == null ? void 0 : p.items) ? p.items : Array.isArray(p == null ? void 0 : p.keys) ? p.keys : Array.isArray(p == null ? void 0 : p.data) ? p.data : [], C = ne(p == null ? void 0 : p.total, g.length), _ = ne(p == null ? void 0 : p.page_size, d) || d;
            return {
              items: g,
              total: C,
              page: ne(p == null ? void 0 : p.page, Number(i.page || 1)),
              page_size: _,
              pages: (p == null ? void 0 : p.pages) !== void 0 ? ne(p.pages) : Math.max(1, Math.ceil(C / _))
            };
          },
          isEmpty: (p) => !Array.isArray(p.items) || p.items.length === 0
        }
      );
    },
    /** 6. user_list_groups */
    listGroups: (i) => l("user_list_groups", {}, {
      cacheKey: "user_groups",
      bypassCache: i == null ? void 0 : i.bypassCache,
      transform: (m) => Array.isArray(m) ? m : Array.isArray(m == null ? void 0 : m.groups) ? m.groups : Array.isArray(m == null ? void 0 : m.items) ? m.items : Array.isArray(m == null ? void 0 : m.data) ? m.data : [],
      isEmpty: (m) => !Array.isArray(m) || m.length === 0
    }),
    /** 7. user_get_platform_quotas */
    getPlatformQuotas: (i) => l("user_get_platform_quotas", {}, {
      cacheKey: "platform_quotas",
      bypassCache: i == null ? void 0 : i.bypassCache,
      transform: (m) => {
        if (Array.isArray(m)) return { platform_quotas: m, quotas: m };
        const d = m && typeof m == "object" ? m : {}, f = Array.isArray(d.platform_quotas) ? d.platform_quotas : Array.isArray(d.quotas) ? d.quotas : Array.isArray(d.items) ? d.items : [];
        return { ...d, platform_quotas: f };
      }
    }),
    /**
     * Curva diária de 7 ou 30 dias usando `user_get_usage_stats` (1 chamada por dia),
     * concorrência máxima de 6 em paralelo e cache permanente em localStorage por dia fechado.
     */
    fetchDailyUsageCurve: async (i) => {
      const m = "mcp:user_get_usage_stats(daily_curve)", d = ci(i.start_date, i.end_date);
      if (d.length === 0)
        return {
          status: "empty",
          data: {
            trend: [],
            start_date: i.start_date,
            end_date: i.end_date,
            granularity: "day"
          },
          fetched_at: new Date(c()).toISOString(),
          source: "mcp",
          route: m
        };
      const f = i.todayDateKey || ir(c()), p = Math.min(
        ro,
        Math.max(1, Number(i.concurrency ?? ro))
      ), g = [
        i.api_key_id ? `k${i.api_key_id}` : "",
        i.group_id ? `g${i.group_id}` : "",
        i.model ? `m${i.model}` : "",
        i.timezone ? `tz${i.timezone}` : ""
      ].filter(Boolean).join("|");
      let C = null, _ = !1, O = !1, x = null, y = null;
      const h = await di(d, p, async (S) => {
        var K, oe;
        const L = S < f, B = `${oi}${g ? `${g}:` : ""}${S}`;
        if (L && !i.bypassCache) {
          const F = Xa(n, B);
          if (F != null && F.data)
            return O = !0, (!y || F.fetched_at > y) && (y = F.fetched_at), { ok: !0, point: F.data };
        }
        if (C)
          return { ok: !1, error: C };
        const G = ta({
          start_date: S,
          end_date: S,
          timezone: i.timezone,
          api_key_id: i.api_key_id,
          group_id: i.group_id,
          model: i.model
        }), E = await l("user_get_usage_stats", { query: G }, {
          bypassCache: !0
        });
        if (E.status === "error") {
          if (((K = E.error) == null ? void 0 : K.http_status) === 401 ? C = E.error : !x && E.error && (x = E.error), ((oe = E.error) == null ? void 0 : oe.http_status) !== 401) {
            const F = Xa(n, B);
            if (F != null && F.data)
              return O = !0, { ok: !0, point: F.data };
          }
          return { ok: !1, error: E.error || { http_status: null, message: "Erro ao consultar dia" } };
        }
        const T = E.data || {}, R = {
          date: S,
          requests: ne(T.total_requests),
          input_tokens: ne(T.total_input_tokens),
          output_tokens: ne(T.total_output_tokens),
          cache_creation_tokens: ne(T.total_cache_creation_tokens),
          cache_read_tokens: ne(T.total_cache_read_tokens, ne(T.total_cache_tokens)),
          total_tokens: ne(T.total_tokens),
          cost: ne(T.total_cost),
          actual_cost: ne(T.total_actual_cost, ne(T.total_cost))
        }, q = E.fetched_at || new Date(c()).toISOString();
        return _ = !0, (!y || q > y) && (y = q), so(n, B, {
          fetched_at: q,
          data: R,
          route: m
        }), { ok: !0, point: R };
      });
      if (C)
        return {
          status: "error",
          data: null,
          fetched_at: null,
          source: "none",
          route: m,
          error: C
        };
      const M = [];
      let k = 0;
      for (const S of h)
        S.ok ? M.push(S.point) : k += 1;
      if (M.length === 0)
        return {
          status: "error",
          data: null,
          fetched_at: null,
          source: "none",
          route: m,
          error: x || { http_status: null, message: "Não foi possível carregar a curva de uso via MCP." }
        };
      const v = {
        trend: M,
        start_date: i.start_date,
        end_date: i.end_date,
        granularity: "day"
      }, b = M.some((S) => S.requests > 0 || S.total_tokens > 0 || S.actual_cost > 0), A = y || new Date(c()).toISOString();
      return k > 0 && !_ ? {
        status: "stale",
        data: v,
        fetched_at: A,
        source: "cache",
        route: m,
        error: x || void 0
      } : {
        status: b ? "live" : "empty",
        data: v,
        fetched_at: A,
        source: _ ? "mcp" : O ? "cache" : "mcp",
        route: m,
        ...x && k > 0 ? { error: x } : {}
      };
    },
    /**
     * Pagina `user_list_usage` até `maxPages` páginas e agrega por modelo, grupo, chave e agente.
     * Quando truncado pelo limite de páginas, expõe `notice: "amostra das últimas N requisições"`.
     */
    fetchPaginatedUsageLogs: async (i = {}, m = {}) => {
      var v, b, A, S;
      const d = "mcp:user_list_usage(paginated)", f = Math.min(_a, Math.max(1, Number(i.pageSize ?? _a))), p = Math.max(1, Number(i.maxPages ?? ri)), g = [];
      let C = 0, _ = 0, O = !1, x = null, y = !1;
      for (let L = 1; L <= p; L++) {
        const B = await l(
          "user_list_usage",
          {
            query: ta({
              page: L,
              page_size: f,
              start_date: i.start_date,
              end_date: i.end_date,
              timezone: i.timezone,
              period: i.period,
              api_key_id: i.api_key_id,
              group_id: i.group_id,
              model: i.model,
              stream: i.stream
            })
          },
          {
            cacheKey: `usage_list_p${L}_${f}_${i.start_date || ""}_${i.end_date || ""}_${i.model || ""}_${i.api_key_id || ""}_${i.group_id || ""}`,
            bypassCache: i.bypassCache,
            transform: (T) => {
              const R = Array.isArray(T) ? T : Array.isArray(T == null ? void 0 : T.items) ? T.items : Array.isArray(T == null ? void 0 : T.data) ? T.data : [], q = ne(T == null ? void 0 : T.total, R.length), K = ne(T == null ? void 0 : T.page_size, f) || f;
              return {
                items: R,
                total: q,
                page: ne(T == null ? void 0 : T.page, L),
                page_size: K,
                pages: (T == null ? void 0 : T.pages) !== void 0 ? ne(T.pages) : Math.max(1, Math.ceil(q / K))
              };
            }
          }
        );
        if (B.status === "error") {
          if (L === 1 || ((v = B.error) == null ? void 0 : v.http_status) === 401)
            return {
              status: "error",
              data: null,
              fetched_at: null,
              source: "none",
              route: d,
              error: B.error
            };
          O = !0;
          break;
        }
        B.status === "stale" && (y = !0), B.fetched_at && (x = B.fetched_at);
        const G = Array.isArray((b = B.data) == null ? void 0 : b.items) ? B.data.items : [];
        g.push(...G), _ = L, typeof ((A = B.data) == null ? void 0 : A.total) == "number" && B.data.total > C && (C = B.data.total);
        const E = typeof ((S = B.data) == null ? void 0 : S.pages) == "number" && B.data.pages > 0 ? B.data.pages : C > 0 ? Math.ceil(C / f) : null;
        if (G.length < f || E !== null && L >= E)
          break;
        L === p && (C > g.length || E !== null && E > p || G.length === f) && (O = !0);
      }
      const h = Math.max(C, g.length);
      h > g.length && (O = !0);
      const M = {
        items: g,
        total: h,
        pagesFetched: _,
        maxPages: p,
        pageSize: f,
        truncated: O,
        sampleSize: g.length,
        notice: O && g.length > 0 ? fi(g.length) : null,
        byModel: ui(g),
        byGroup: mi(g, m),
        byApiKey: pi(g),
        byAgent: Da(g)
      }, k = x || new Date(c()).toISOString();
      return g.length === 0 ? {
        status: "empty",
        data: M,
        fetched_at: k,
        source: y ? "cache" : "mcp",
        route: d
      } : {
        status: y ? "stale" : "live",
        data: M,
        fetched_at: k,
        source: y ? "cache" : "mcp",
        route: d
      };
    }
  };
}
function io(a) {
  const t = String(a || "").trim().toLowerCase();
  return t ? t.includes("openai") ? "OpenAI" : t.includes("anthropic") || t.includes("claude") ? "Claude" : t.includes("antigravity") ? "Antigravity" : t.includes("gemini") ? "Gemini" : t.includes("grok") ? "Grok" : a.replace(/^nexusmind_/, "") : "Roteador local";
}
function gi(a) {
  if (a.length === 0) return null;
  const t = [...a].sort((e, n) => e - n);
  return t[Math.floor(t.length / 2)];
}
async function yi(a, t = {}) {
  const e = t.now ?? (() => Date.now()), n = "local:router-telemetry", o = /* @__PURE__ */ new Map();
  try {
    const s = await la(a), u = Array.isArray(s == null ? void 0 : s.recent_events) ? s.recent_events : [];
    for (const l of u) {
      const i = String(l.provider || "nexusmind_router").trim() || "nexusmind_router";
      let m = o.get(i);
      m || (m = {
        id: i,
        label: io(i),
        ok: 0,
        total: 0,
        latencies: [],
        source: "local_router"
      }, o.set(i, m)), m.total += 1, Number(l.status) >= 200 && Number(l.status) < 300 && (m.ok += 1);
      const d = Number(l.latency_ms);
      Number.isFinite(d) && d > 0 && m.latencies.push(d);
    }
  } catch {
  }
  try {
    const s = t.qualityBench ?? Ut();
    for (const u of Object.values(s || {})) {
      if (!u || typeof u != "object") continue;
      const l = String(u.group || "quality_bench").trim() || "quality_bench";
      let i = o.get(l);
      i || (i = {
        id: l,
        label: io(l),
        ok: 0,
        total: 0,
        latencies: [],
        source: "quality_bench"
      }, o.set(l, i)), i.total += 1, u.online && u.toolCallOk !== !1 && (i.ok += 1), typeof u.latencyMs == "number" && Number.isFinite(u.latencyMs) && u.latencyMs > 0 && i.latencies.push(u.latencyMs);
    }
  } catch {
  }
  const r = Array.from(o.values()).filter((s) => s.total > 0).map((s) => ({
    id: s.id,
    label: s.label,
    availabilityPct: Math.round(s.ok / s.total * 1e3) / 10,
    p50Ms: gi(s.latencies),
    requests: s.total,
    source: s.source
  })).sort((s, u) => u.requests - s.requests), c = new Date(e()).toISOString();
  return r.length === 0 ? {
    status: "empty",
    data: [],
    fetched_at: c,
    source: "none",
    route: n
  } : {
    status: "live",
    data: r,
    fetched_at: c,
    source: "mcp",
    route: n
  };
}
const hi = [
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
let lo = !1;
function Lt(a, t) {
  if (!(!a || typeof a != "object" && typeof a != "function"))
    try {
      return a[t];
    } catch {
      return;
    }
}
function lr(a) {
  var r, c;
  const t = { foundNames: [] };
  if (!a || typeof a != "object") return t;
  const e = [];
  try {
    const s = typeof ((r = a.reflect) == null ? void 0 : r.get) == "function" ? a.reflect.get("icons") : null;
    s && typeof s == "object" && e.push(s);
  } catch {
  }
  try {
    const s = typeof ((c = a.reflect) == null ? void 0 : c.get) == "function" ? a.reflect.get("ui") : null;
    if (s && typeof s == "object") {
      e.push(s);
      const u = Lt(s, "icons");
      u && typeof u == "object" && e.push(u);
    }
  } catch {
  }
  const n = Lt(a, "ui");
  if (n && typeof n == "object") {
    e.push(n);
    const s = Lt(n, "icons");
    s && typeof s == "object" && e.push(s);
  }
  const o = Lt(a, "icons");
  o && typeof o == "object" && e.push(o), !n && !Lt(a, "reflect") && !o && e.push(a);
  for (const { brand: s, keys: u } of hi)
    for (const l of e) {
      let i = !1;
      for (const m of u) {
        const d = Lt(l, m);
        if (typeof d == "function") {
          t[s] = d, t.foundNames.includes(m) || t.foundNames.push(m), i = !0;
          break;
        }
      }
      if (i) break;
    }
  if (!lo && e.length > 0) {
    lo = !0;
    try {
      console.info(
        "[NEXUSMIND] Probe de ícones do host:",
        t.foundNames.length > 0 ? t.foundNames.join(", ") : "nenhum logo exposto; usando artworks oficiais locais"
      );
    } catch {
    }
  }
  return t;
}
function zn(a) {
  const t = String(a.model || "").trim().toLowerCase(), e = String(a.platform || "").trim().toLowerCase(), n = String(a.groupId || "").trim().toLowerCase(), o = String(a.groupLabel || "").trim().toLowerCase();
  if (t) {
    if (t.includes("claude") || t.startsWith("anthropic/")) return "claude";
    if (t.startsWith("gpt-") || t.includes("/gpt-") || /^o[134]($|[-_])/.test(t) || t.includes("codex") || t.startsWith("openai/") || t.includes("chatgpt"))
      return "openai";
    if (t.includes("gemma")) return "google";
    if (t.includes("gemini") || t.includes("imagen")) return "gemini";
    if (t.startsWith("google/")) return "google";
    if (t.includes("antigravity")) return "antigravity";
    if (t.includes("grok") || t.startsWith("xai/") || t.startsWith("x-ai/"))
      return "grok";
    if (t.includes("nemotron") || t.startsWith("nvidia/") || t.includes("nvidia-"))
      return "nvidia";
    if (t.includes("deepseek")) return "deepseek";
    if (t.includes("glm") || t.includes("zhipu") || t.startsWith("zai/") || t.startsWith("z-ai/"))
      return "glm";
    if (t.includes("kimi") || t.includes("moonshot")) return "kimi";
    if (t.includes("qwen") || t.includes("qwq")) return "qwen";
    if (t.includes("minimax")) return "minimax";
    if (t.includes("mistral") || t.includes("mixtral") || t.includes("codestral") || t.includes("magistral") || t.includes("pixtral"))
      return "mistral";
    if (t.includes("llama") || t.startsWith("meta-llama/") || t.startsWith("meta/"))
      return "llama";
  }
  const r = `${e} ${n} ${o}`.trim();
  return r.includes("anthropic") || r.includes("claude") ? "claude" : r.includes("openai") || r.includes("codex") ? "openai" : r.includes("gemini") || r.includes("google") ? "gemini" : r.includes("grok") || r.includes("xai") ? "grok" : r.includes("deepseek") ? "deepseek" : r.includes("glm") || r.includes("zai") || r.includes("zhipu") ? "glm" : r.includes("kimi") || r.includes("moonshot") ? "kimi" : r.includes("nvidia") || r.includes("nemotron") ? "nvidia" : r.includes("minimax") ? "minimax" : r.includes("qwen") ? "qwen" : r.includes("mistral") ? "mistral" : r.includes("llama") || r.includes("meta") ? "llama" : r.includes("antigravity") ? "antigravity" : r.includes("goose") ? "goose" : r === "pi" || r.includes("pi-") ? "pi" : "unknown";
}
const Gt = Object.freeze({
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
}), vi = Object.freeze({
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
}), Ke = "#", bi = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4CAYAAAA5ZDbSAAAACXBIWXMAABYlAAAWJQFJUiTwAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAOdEVYdFNvZnR3YXJlAEZpZ21hnrGWYwAALItJREFUeAHtXQd8VFXWv69M7zOZ9E5IIAGMRkGkGFBBUFBZsK0iNsDFgqKiawN7r7i6KLiK2BBdQUCqgaX3YkiAhPQyyfRMn1e+e18yIYSZTMkkAT///iLJzKv33Hv6OReAv/AX/sJfiBQY/ME7/O4POPgLEYMEfQt8Wl4e8eJ1eV9mx8gnNTu9LI/A6/ZW6ipsXvqozulc8+AP27bB43jwxwt6B2iisR3+vaCBgb4DRzTLO7PKjQZrhptm0MNgDPxQQOCAh+NArZaB8nrDu0PeXjEP9A6RuXu8O/6yPOv6fSULAECPQ8AfGlyg6CsCI7bLlD1z6wdCnHjY7oXUZdlzWDENWCpGIiKdFPtB2otfzQU9B6zthzn2xM2f9U/U3EcwjGflsYoXbv3PhtdBK6ejwAWIviAwN5g/3jnxkvGDEvfVGq0UDrCAogLySCYrXsXe9vn/xCuKi9EgMyC64FjxlzcNzb5l9KUHmw1Wid3rpRg44TRiIS7XKipFcz7KABcokftCgcELCwvxvxWk7qvVW+muiIsARx9vMNmIf1yW8A8QfeJyt/h7VpZ8+vWjTpyu0wsdXi8L70kSGIabnW7W0mxJL5k75VXQStwLTuHriwem37lEs7m80cziOEaEcoLd5WWG52YsbPsz2s/M3DsyY35lpQ4QBPc8HbkaZnS6qPTkmKcX/W1EHrgA0SczssHisBGQuqEej2EAt7tp+afTRlwDoqvZcu8/Mj/rEbfH65c7EJDDVDdbmDEZSctBz3CQHkWfEJhl6INh0JeD3uZgbsrN+hicMWGign9PvWKczeaSYF2MhZhH4qXN5t/BBYg+IfCRU7r1CqkQhAcWkylE/d8aPQQpPNEiMHNRYuyLBpuzS67AJwlQZ7XvBxcg+oLA2JFKwwExj6DD5LVYnc7Mjhs+8BMQRVaZGaOKgxpzlxNGIRGCfeXGI6Bv/QYRoS8IzK6orXU2trhKMDY8EkOqsrnxqvHzry5QgFYHRLdB4kAZ7Bh0I0bkrQYXoGerz9T+E6XVPwpFAhAeWLxObwVX94tHZku3vUt5eXl8IUFIgx0H3We25XvKrCA6wCL8LiL0lS8aX0xrX/5Bq3qmpLoRgzZnyM/hpGjmqtz0mTMLCuYuPnAAETlidp0toWU8HtG1HQ5V+MomUwOIDjhX6INQj2iwWJQkjnPPjuGs8JjLXlxc3OwEUXaL9hWBmRUrVmDfCsZPnpCXvK7JbEMvGhI3gQfhTaYWfHi2YvbiA2AR6AacTWZZcGWehf+RR0H3gcbau/PhG58eOiD1VdbhOnMHOIkAn2/mP/SRCkTZY9aXnhns9q/X/4a7PQcZLDzOZHS4mNsvy34ZtMrEiN/h6sE5WqvD3eUxYj4P7Kmq3wu6B45o9Qvu3JYTq3z1ZGUjdbrZAnw/FU1moNMZlcfmTUUKZFQ9Zn1JYLRqyaeLDl4Jnfs4w7Ahz1rkRrS4vPKvrh06HnRD8bF7nclsELGnhHrC8SZDdwjMEZf+4KFjbi81qrnFyfgTSTbo/x6QrJ390o1X9ANRRF/7Vul/FRXbio+dfkIiEaKXDplYJouNmXjlkMWgG6vY6/WkBmMeOAxb4kBSBiIDkrlUxcI791brDYM8FMsEcqggn/ypegP9xOghB0Db5AdRQF8TGBGHvOizdW8nqBVmmmHDUZgwEQ5SX580JmIf8YTc9FSD3dXlMXweQVUU7UFKVrgaLqdQNbx89xYhAy7zeGhk5XU53gT0zTebWhSH501dCqIkh8+H6Agncz4pOjYhJUbBmZwhnofVm2zslLxYn+MjbBPDZHen4l2MAJp9TVZ79YpWzTYcUcARt+nVe1cCLzXG4vKErETa3V46O1Z5M4gSzpvw18M/Fe32OpwH2SBepY5goIKbHqcatWD8cDWI4F2SVeJkpovpJCRwcLjRFK785bTlhmfvWkS7PVOsLg+NhfFsPAInDtYYloEoIVICB/Ii+TIjwgWXGvPh7vJr+sWrMTZkW5DFTzeY2BnD078CreeEde8khSyW7oLCfCEf6GuaNoHQgcaFOvr41FliCTHH4nJTIEyPm1YhAetP1n8OouT0iESQoxvTP9x9zZX95LLXD9QZjgl5eAOMuBgP1Bh3v/b7gT0gMluOWbB+l/GmQSmfy4XkfR4qNBpDJYlNlCmve7uwIObxogMmEIajwElRiq6+V/BJcMDBbAehgRuX/f+YPCYjXvNpdZOJIsNw4CDAic3KSJImNuw5BKKEcGcJd/zauycMvGZIenFlk5kRkwSOXAGQXQKNSgpcFF2imf95Hjhz7XAUJ2Ia/N+37z/ghBoljChiIc5+jOHzyKKMl7++CoSeDYm73rjPUWVsCegv7R+nZK/712bRurIyT5Brcpzro78VZs8ekVNS1mDywofngfDBYji2O/u1764AUUI4LJrLYX5oVFbMhPyM4hNQpWcYBrd5vMDuoYDTS4FaGBjXG1ty2I8eZL6cPGoQaCVuOC9KQ4WG2X20/G6lVISIG6Jiw4IktXTsgyMuTgz1ncYNiRMRJMEPfEXkUPHUQ+K6QfDnIKbl5ZEPjh1cUtpgpCMkLhOrlGJFpxs/BFFEOARmhycn8z+8bUJDcV0zxfOXbtOaGYkXV+uoW8bkHdk3d8qToDXVNRxWhY9cumE5DNE1hWE24RU6M/PYmNwfQCuLDvpeHqtIhnfh5YDOCFDWbD4MgoOzdb+aNaa6uEpH8XE8kigXC7kV5mXA7pnfF30HohQpQwhLyRqcrtB6nB6Ch+FdEoyH4yRUfrz9YhRv6F65Zzdolced850CgSPQ+5sOj8mMVYVjNoFktXzE3ML89FCOHZuboEXcJxAUAh7YXa3fDLoGpzHXv3bP+oZGQxwvZJFyNmiWpdO1cmfsM0uGt10zagGHsAh8cntxvcdDuUM5lsAAr7nFwbTYHEM978xyPnnNxXGgldWFNAj/XLfnuN7lKAIh6wksXtFkYp4YOWglaJ0UXb6bzmzJxLtwYwmgi9Kut2zt4v7oc6p43q2zhR56nLdVHQ9b84XEpXLi1OQrqw+kgR5IzQ2LwEXw5m6a1ofxFjhks1iZzkS+et3wuj0P3HgjaJ2dwWQU56p7/re9k7OSNRi0jUOb0XD6KGSCS5ZMG5MT7NBrB6bl6G3OgN9LSRKsbXKfAv7lL6dUfXXLuEGZ8bJPGu3OiAIE8CWpZJWM3FlWc82CogN60AMVFGE/VKPJfpINc6Ii5/qJOj2Vk6r+ufLZv0M9ql0ud3UheumOEy2Hy5veFKOkqJDA4rUGGzPl0vSgq1hvd+WQXaxgG+3V7zhxoiXA18SCwkL8jsv7HatostBEmOZQKzBGyidJndX58ahP1iBbOwylMnSETeDDjYbNaokQtJURhQwSx0g4OWgSB1Mdb9xXDbVOPMgzcH7qgvd/fCopQeNimdBWMTQzAI8l8t65fuRFXR03Nish2xnQ1sagRWA9HuBLTql6cmJ2xYkGA03gkcldZFqqNcri/q9982DbNXuk/ilcApN3LN/yCk/IK0EmGwgTcMEQduh0h7Zn4vczr3Qvv2vcJaBrU4qTR5t3FM9Uy8WhzXCoydcYW5j7RuT8BLpYxU4PnRToclIBCQ7V+FWwWt2QL9z1S5PVloyHm/vbBi/N0jmpWlYy92NkSqL36rGiunAJjAacp3zys9zs9LgWAi5HNtyZBwkAb0qU1jbTN+al7S9/6vYXQNemFD7umy3LpCKhiQnRbILDjsGVlfnGjcOHggBUTFZLNYFy/hRQwTrSaEB50GdVOcAfquyJW2fw+dhkl5em/RXMBQPNAm92Sgzx2Zq9uaAXKhcj8UVzxMAe+FAhEPB/TtLICZplwtb8CGgvVhkslERILGh67V6Uc+xTVDo/E2c2/bijdHKCSkpwvC04sBpDCzNrWO6PwE+8OCsrS0B2kWwn4BHAYnOVgDOTg1Oqvpw4NDs5Rf2FzuL0YpHZqky8Qsw7cLp25sy1e0+CXsjSjDTYgIhBpjz/5ZQVB8tHDEyOR6uPCVcuo7IQi8vLWCz2i5n3H2CW3DJmMAgQ7J7+c9F2L8uUMiEOSusqBilvXX95Ieh0zkgVpcK6WH1eFtgWHziJtFrfCubKXadfP6z0dLWeRiYgCB8sTmC4G+C/D/9g1Weg9R17vBSmO+FCbsXd892W3djDH2FyqfBgjEyII7surKvAgUalmqV1Bub2ywccPvn0LW+0Xbujls3J0iW/l43PjFXgbGgDg9XCVXzvyNxvQadVzOPx4pkucrKhDK/wPR1oU4AMr886XFrZ6CtQCxtwctJZWrU54ZklY0EvlqJ2Nx7MtP0QCc99eVlNk/Xh7AQNiQq3QZhA2mhFg4GSCwRPWt6ZecKflv3Upu3V5c2WDXAFhaTcIPcfH8PjX5s0FA1qO0XlLjbOG+ASPBhBqqtp+l+He3tL5t+y0OO0XwQfMSKWSjEMlZceR876ZVN/0Mt1xtEK+CM5SeZ/+NNHr/+8P7V/nMoNA9e+z0MGsidR9kNtoznrB6hlb50zZRQ4o2VzE+mTo5XTMhKR8yOkayNZTP/jisHfgA6reFheRoLZ5vB7ggKa3AdbPO2FZounFeZnxKufN7lgRAWwkYwXnaxRkL8fqrhhcdHJHnFmdIVoZnRwLPvZbfvqeY/9WyoQkb/FKKREJCwb2sx4aa2ezk9WbK18djoijk/LZj5at8d6tKTmI1GIzg8oiwnIHeJemXhpe+mp0elOJgNYOBKxEJTpmpHShy1YsADcXzjoUFk9lLsgEmcGAHwCJ6wuz69jP1uzCvSQM6MrRL2YGrS5IpOeWzahsrx+8sD0BJLBsLAVMFQc3mB2UBigbnO8M6thRn4+0nrR4AgeK1n9WGqckmJCFAVIo549YsjStvMRy0wMxOVJkqAZr6QOHfuUqPZ4aVUzw4ssQsSx5sRYtTFlwVeTQJSDCKGip3Ky0IojCpasW73w902CBAHvoFopCVsBQ60UoL0JqhrN2iV3DTftmTkJ+bLdRUWA3nSs5mG1SBBSqi1crLhCLEieVpDJZXCMH5CcCFeV32MbzC0nFh844NW/evdvjdCdGaEvA0AfPDUgOZacvXL9ANCH/T16MumOy5FasKKYVi5cdtnJ8tobB6ZoSQxEspqhY6TeQOVkxP5c//KMdfAj9prFqz7RSMQGKjS7GJgsdjAyLXEy+t3poeIDRZLsTk+KbuH0GofDM97l9jKRODOQ8ydeKSWPlFRP/eJ/Zc2gD9sw9Va9K+exmQb/ff/FGTukfGJYPVR+8DD9uEixEpA4EauSGues2Zg0UBw76P4r8vbBsGRIp4todkfq2z+M2j/3b+UKIS8zkKmECs5gBCviTgI8qB5ICGx93IvLrwV93GertwuauZdddc+ECZPyM9eeqtOjUQyrMgEdjAIPqSo5DQP2boPDISKCJCD4Ts2IV9H8Rz/l2d6e2VjXbIkDPQAvlLsDk+McxCOLkDjo89ZLfVGxzhF5ASTqzJfu2iomyJH1ppaIozLhQAhXVo3Z8X6cTHQvdGvLQJQBwy9UhlZBvrVmT/KzW47oQO8RN2CiYV+2JGhdzfdNGDtpcL/NZQ16AFlmyBUAkQCyC0rIJ0ho0rIYhkX93XHowxa6PZ+nvPXj/SD07M5gCHidR3OT1XKZWrxwz9Fa0DpubOdj+5LACL6cK7b25Ts3S3D+2AYjXM1Ez6/maIOCLCE3NRbHHlqExjSqcveenByZMpHMjBXKhg5NjxmeGaMYqhDw0qVioQR6DUGtwbLlzd/3z1y8s6wctPnNfef2NYF94AZk4z2TRl5dkL7tVHUzBpXjHl3NUQYbIxFh207VTb9p2cZwyk7OWp2FhenCRLMoZVhqTEGaWnxlboLmchh96ifmkzK32wsc0JkGPX2I0wH2jILIIIsgRavEbSxzaOqvG64oKqpsT/U9XwiM4CMmU/fy9M1Sgj+2zmjtFdncXUD7nklLUDZKHl2cBEJcvXcOGSJJiAWDB8eqx1+SEjs8RizKV4kFMVCFJ8x2J3BC+99NUVxBQUhEgs4ktUSIf7v/1OyHf9nx7/aPwfkHboB+m3ndmPGD0reU1RsYhpuL7Pm6mpnEGDn+8dYj+U/9uvcP0CZyOh5QUFDAG8ia00ZnpY0ZHCe7vl+scrhGLNI6vBQw21qJyeXHsN0T2ci0oxnsx7y3v2+vTjwfCYzQng9dv3DGdjGfuKLB1ELhWGT+4J4E9DUDt5f9fsBb393q+2zOVQM0iXzp0MGJ2klDU7SFKqkwE2NYgdHuAjbIZqELs0cGPkktB+9tPJD73KaDpeA8ZNH+wK3m1TPGTbr+kv6roDeLwVtn+XmzmlHUrMLUsvpkk+X30f3ib8rUKi8mcVyKen8gd6iHpnslvIBi5HEKSbXqn0szQAfZ7o/A0VLvo4VWu7mwkHzkqvQ9UKO4RGexU8T5spqh7EM9Q2QCHjA7Q6oJiCo4dxukWFyMAmzfe3LG9T8Ufdnx+84E5jwvc0cNTDhYbyGzSJk59bbb7DBs1tddVn2bd9A7H7rxtuFZSd+U1jUzqH9GJL7iCxmt/lMMyOGE0shESI45T+vNB0p15jVTWrvTBzSTuLYDR56Y+vag5Lh5LNXqhHG4KbeTouwCHm6rN9mtdRaHHvqDG2U8YeOqkvJaAUnqYkTihh3Fp00mMc8iIoU20tlsO85L9hyAURkQXXATEGmg790xbD/jdA8w2N1ePLIcqQsGKEFfBOPUMUIeoDFgr9K37NlV3bByv65pjXb0LTUdFuBZxEU4awWb3n9gv83QUmDzePy22Uf2li98xkBFASXAo74xNDRZ5VIRHP22+UUzoIWm4TWAg88n7X/U6VsgGzPyCEyvMzv0hxoNeomApxfhvObqFltzcYPRKCZ4VrFM1ryqrMFSW1uLOqMEEhNn9ld4bNrLiUrJM3q780KymbsG1tqbSyUTA+hkZ/UtzuaTxpa9J0/VrtzTYlu/+H8lDeeeEVikthMYRXr+8/r9nhqzlYFehqjJN67arINXkIRKiRi69JDpg/QlEfxdIuSjDThaNQX4IyAJR5XeahTwSN3BuqYqu5s6bXI6yw/Um06lK8S1q4816DUikQ3V7h59YtoGCUleQzF9LUXCAxdhgeMi4ZNcHjYfjoOHZvU1+paDB6saN5ZWNm/c49KXbTiqs7edEtF2P2et4Irnbl8JI7VT3BQdcagsWmgL2QFIZG5pQrEAZHAgECFFJA8pFhTACVCtN5FtlX3n9QrmEsugzgCdGUAB2S1Fec2lOuuhww36jX80GrZUNdHFK4qLbR1OiYqye44Mdr73QFNFg1FDYH8SltdHQAQVwkmphqJLClmuzeHWHdMZN+6oal55Ul+zbcmuWiPoBXRepcSTk0eIX7/mEmutzsB5WP5CcPiWmQRymxi5CNrGPMpoc5zeV9u8Znd148+VDdTBZUePdovVRgrM39/vTh7er79W+UhunHJskkqW7qFQUSAgeXxowre50xALbYHGPIyitGo9GJdkBp3h3rNkLgKDmrQw55Np3W2gt8GVAj5QycVI43ToDJbiXXWm/+6ravi1uMF1oq23B0KvErQz/MnZzqo2VlhYSFRWVpI3JyXxaqh6MesWiIxuu/Tq/kkKEgNqL8Wo3TSt0YqlysvTYuU2j0sOLyCHbyP3UqwsUS6UJKsVIopihAxghFDP5kOC86ECjsMoDLwf/I0FqGUG1vnpaIoGDshJOk4aBmrpRuhUQBq920vTqGoR9CKQ9wpO5J/XnKx7/bi57tQ326tNnQ45b5xFfalIcYVmMwsKsJMyA5FilBM1uJUnc/DJFp6HFBFeEmrPvCyZkj8kUSmwehiBh6FlMFgfK+MLtVdmxWrdFIvnaBVPQ6WwV/UFOEFZimVOGe3eJi9Du1RSQe2akpoqFY9foaeclfsqm3VaucAqwPjOdbUtzmDXmzFjhqennEnnuy86KFzvzGqpajIHbcvfE0BiisC4FFmggho+EkUoLUiMfm9r2QF90dDVhgVezRwFMC+PIGwnG40OeEmDWEg2/+9UfZ2HYRukQkHt6Yqm+jKa1mlIQt9obrEc0dns6oED3UVFRb7mNnSXl7/AwL3QDBgcf+TSoSs1QnLin0UZ9GURIfNQwudMQSiOWCCVCoEQiiMk+HnwXxbHWB6PZE83GjdkvfbdBNAhln7ONcGFg/aco/X3TXzimrzUN043mwE02VGzz/MujNgLYPjQa5QWq2R/31NaeNU3W7bBz1Bjt7My+i8EAre7Jr+4efTE24cN/N5gcUgtLjeNY72f7dEWvWH6aZW43UUBg90BPDTTZwNJ0wydEKsiaID9GvPkv30lMu3ZnOdzOowveY15aUJB5uqZkw/318r/UWuw4ZziDEN0oA+A3IsCnDSqn/tColEJfhOzpDVdI49JUUvVPOhsh1p9r25wCC0J3O70MCTL5Nw3PBt8vP347+AMtztvV3Br2LIwX/ng8IErU7SKsad1Ji65LEh4kCFgDJFGggtgPfJuaNRk0HdOuL174l//7nLf5xOysgQjMmSDL89MvTldJZycFqPM8lAMYYQrHJl53U3HCQZUiJcepyZX/O9w7vSfd58AbfL4fCMwt2KhyYBNNB/68JLM5Dmn6wxcDiEI4mtGhW3QKUOWN5k3iXnkCBRhAz0F6LfB+VD+xcfs4z/4IWr00rFykKMkysMaI/PmXJysvWlkpvZGjUiaxyNxgcnmBFa3t2NWZNSAqhmz0+Mo3pxF7e9+vhC4XQvccO/1912dn/ZJjc5EOqELDQsuZzl7JDtJi32/v/TGLcWmtR/fWuA5rbeAHgWGMahqMSVOfVg4918Xg3PLVDo7O7B7h+f2K0jQTBiVFT81LUaez8cIuR06bExOD6CjFA1Ty0Q67bP/ie/4EH2JdgXqzQmXj5h77aWrTSaLymh3h1SYhlpFJMilpBfQ257cuHX8FygfeNEcqriqCdX09rxmDYmM2vWnximPCR/9dAjouhbJN9btRL9v2JDkdI1ozJjM+KkDk2KukPHJGIvdBUxuD2Co8AgOGQIjFfNxKJz2pi1cNqzzTXsbPgWKemHCsOTHx+T/hrF0XqXeSkM7DwfBnosFNElgOJTN1K+Hqq+dsmzdFvSx7c1ZNTV6UyLuTwGDPJEkCIziem1FMc0HrWRI5OQ4VYno0U9Q76twCs7OWuXTsrK0V2ZrhxUkKm9NS40tjJeIkixwdZsdrtbkvTM+7XagiksYUyYStQrXgT9qnxr62SrUb5obWwD6hsDcAEAXpfjp6wZ8nSSX3HRKZ2RJnGRDGXjoNaLTYhVEo9W++qlS700rVqzgPra+PnOr3toy2osI2EkRQ328EhQSYlelbnVenAo1MQNRRSuRsSStvEE8rz35/Zz86GBX6Xz8iJwY2Q1Zmfl5SeqpeVrNxBSVLNPhpXCjwwmgy5YRQqGeEqP0FJVXPbtNc+k7be7OszxbvUng9pfeO++GhQVpyc+XQwUKUQMLJVgPZypB4kR6nNL1+baSUbNXFqE+Gqgdv7vsmds/gorVgy1O9zmB/7ZibGJdcdUYKNITr85OXm5ze0APgCuFzclI8iz87qBqQVGR7yaRCtdzolBIcZuoAgNyY9WTRvSLvbtCb//u97j8F/wRtuNFehrtcnbdnVdPGXtJ/691eqvI4fWGokAhsNCvy6TEqwmLybU86eUv7wCtRETXpI/cP/Fvqf2Tfmw0WPzlkbECxMtx7OfUl5ZP0b10V5XF5kphe/C9obJED0yLI+atKkp9d8MfNcBPIlw3cI4cB0G4RU87C1CWCLto0oiB1jfurbskO3nl6UYDz0lRIBTiIttOzONh6Ula+09b9uW2EdfXIQ5D8nvwRVk/NjRbvP6SBCmWpZM0chMi7vQBSZoYsTC18yhAmeyJl4mRAyNcluoXqEUjVPKot64rrN46e/LFbc8aLYfSOeWhIMimXT1FYF8es7f8hb8vu2d07h/QAxVvtrsYPLR2RCyStf3iNaTJ5VwkmvsvxfQ1B0+0XdMXQYEKWsHJ41WNFOFnEwy4kqgBSVry0ZV7UEdXoE3SZrYFJc5avfEyEX/xgRODxQKeMZQ9ItBIwklhT1JI0ATyq0xBRZEsrdNRl2cnHtww6/qJoK2PGOgD9ASBuc43L00amsa8O9uKUeCO6mYrzeV4hZCkDp0aqEgby0pQmz8rKk4d8vbKh8CZVevrY0kbF9y5o6zRJESD6ecyjFYpI4tLKu5etONQPfogTS7Od/jprCOXCMHnx09W7TpccX2iJvjWeijxgKGZJbct+k2Sm5nAcg1lsHObypAYTqLtda7IiFvT+PyMR0Bbp17Qy4gmgdtNn+NP3PzG/DEFp4/XG8VeClXTh8Si0KplstCqdXhf5D/2acycX7bVgTOr1ncPeP1b59AEcQU6IcCDYAyJ7xzy6dr/gLaVkyqXD3VQ5y44GKmlrpSmuab+sn0PTVG7aW6D0MCAlGRykjQPDxuk1mCzP+DHa+WVIm7vqHMnBokDXo3R7uXxwPuVz96JdkpFhQC9SuRoEZhbtR9OuFjten9Og0zEe/K0zkDxWiv1gyo0yM2oFAmw1Fhl7fO/HozPf2fFC+DsVesD9q/JI3L6J6sWNbU4/O6TAOPrdP9kLR03//MRoINNenGKNt+feWR1ehyLWyswyDeLjl6bkxKH0V3tEQG50CnoF39q/KiD6E/F44v7sRi7QSMRoP3az5lBKHTbZHNQUj5+f8Mr01Hr/nC3GeoWuktgRDxuELfPmTR39rVXNJ2ua451wPgZFoqsbS3jZ3JSYsiTeutc6ROL017dvEcPzl61PnDs84Gr84+X1uhpf9vGIc9WWqKa+HLDoXzQwdhHEPOJNH8zzerx+PKp6Dc2HbDsLK1+V4qy0LsAvDdeZ7bGlD5+81vo77SXvhlPseTCZIWE9CeXkd6ht7kYl4O+yvrWzCPgTDfdHkd3CMyZPwsKCviWN2aeyo5Vv1de14wUnpBkLVq1GoUES5OJy19cu0ExatF/PwBnnPad2R33efMr9x46VW/AUP/Hcy4IJ4tGJCRP1xpembF6RzHo0Mw7Lw/w5WKB5pxToOyQYlhz+xXgfUZ9vGpecrzaRQfZI8Lp8VKZSerHP75hdAr8k5/wwtIFh+oN1w5I0ZKolVLn41HVD/RGMXpTy2Djm/dXgV4icrcI/MbkEfEv3DfCXm+wZJocbibEAm2O7Q5I1pLbyuvuEj/7RfbCdWWokxknX4H/Z6TqHpvyAgwD5rMBwjCQWCwh4JcOfnfFs+DsZtvsCFVevL9JhxLTt59uqOnwEbo/9v2+kqnxSkmX3eURhyqrN9L3XTnoKGjNohCMXvTL+jfXHMjIy4gnoXZwrtkFnwF62liD2ZbMLprj20izR2Py3SEw8+jV+YeLKxopnKuCCG3VxsrFuFohOTz7y92SKUvXo4YlPjkZaH8i9oe7xhWoUuIWmALIXbhi6JwEFb5ofRnqGH8Wa0boJ1X3d7rPrd1F7l2pRFTR+Z63fblpDU3gp5kgQVzUP6TJaFGWPH0rYtXoBvjTv+2uvvnjLYIUjdSMt/ZLPJsboQboNIOXVDXL2I8eck2YkEWC0HeFCxvdksFms53PC2HVcjVlcIUNTNUS20423KD959ICqNj4bJauHPME9FmT0y7L2X+6Tk/74xBIsUmPVROb/qgcDt2D/tg7EAq9BS7vudaPQkiCow2minMvCfAf1h4tTE/UoF1HumTVNq+X6hejevyDaSNTfa+7oriYkc5fopFLRQflQj7ub+MSNDlKqnXE2uvGO2EY0bfNbdTN1ogviPyiSgFfEuw45HBIUctxCQ/fNuuL3YIbvvxtNTizyrpaIdz+RB9Nv6ISDgTFI/y29GWlPB7Z3GL99zWfr0N7JPpNOB+emjAG9cY45wY8EtRbWqr83XzOtn01uuqmr2Fgv0sWihSoU40G5oHhQ5BWzXR4N17cM18UYHzyB8i1CLTbSudzW4ncTH8+dZTh2xsL00CYbR1DQcQXu0poE/JipSTFBNhxBQUH4KqFGjLzw6FTY1Je+qYQrlrf4AcL53D7E+leu/+/dTp9IsGV8p8LZM6oY6SVGS9+Oxuc6Qp/DgbA4Lq/gDpyXMVKpDV+TuEcKunvrrwzK1blRKYX6OphoWLZaLZoyh6/5U1wZvcYzuaNf+aLW8p1lvmpsQqePw0btaI43miipl2VW/HDjIm+LXmjRuSIL/TmjhMtv/y69/KBKbHtREYlHdC5DxKVUpCeoCZ4fGLVS8Y40d3fFW0Doa1aBE7Z2v/IDbeTtPcGL9Ss/ClIFAwBonvPXroTDQo3IfxdbFpenlQiFsb7+04mFIC1J6v0wD84Qi3bVzw6LUZBsEE8XA43RSUlqp74bEJhcoePOZv3sg9/erOmUndtdrzKr4aNdoUrrW6mplycfvT7u8aNBlH0X3dnpuA3rty+593N+/P6x8dQMDR5rNro/OFArf65J9fuvOm1Tfv6pb24/EYYyvJl+IW0xwL6ee26kZkXZSYub7Q6ucbinQ9CMi1ZpSBXHym/atnRo44uro31jyOyHQG2kUVlc3JC2mVuz/RlRfv1DvtqfpDO4Cg3u6zBwNx9TR6yc30uVQTOdz4QatgfbS7ul5cSjwIbrS7ODkAZKKW1zdRNQ9K3Hpt3+xQQJf91dzW3QBn1kVbUcTFN9oN/0CW1ejZAlzsWBroxHsusSHzl25tBkNKNZbePnX9VVuLrLe5ziZwqFXveeO4L0YKuVydnctEfzXGVVDdhwVKBhHwSeB3Um1nvfD8fnB0qbB8r/av37GYpehh0fpzTXwTJ6iSNlAfDmg/AKNinoK1uG0SIaG2r0xlsp39DAbc/keXN+4tP1hmwQC0MkdyNU0ub2ogbdFPHixLU19o9/tUEC8tYFwSP1XInf7WjeFy6WkEGY9VOD0WlJCufbHOAdER7sCTmn0svb7DYHsuIU/I6b3OANt1qMNo8crHwE7SdD+ima/N8qeLnNmis+ucdn9ptzlyA+S/Wgk4CKgc6SOat2erLfQo6s1O1ikF0AHMW6gwmECKgHlFkY8FWFjBBWfWpehMz88o8n1bdmTicB2vIOyvf+3TrHwMGJsbgrcVpWMfWR/x6cwuVpJY//9Pd4+8G3eg7fT4QmMvM2Hj/DVer5cJZFrfX7/5ESO6maOTktpK6mz7eXGoAwWU6dnVBpkIu4Mf4owhqBrO3qkkHQgNHqIeW7xo3ICmODba5CEocrDdZYsrmte/i1vl9uM/mrtpxCpv7L0KpkBxQinh4xw3F0DY+DcYWkKWR3wW6gfOBwMS8wuyYsYNTN9YYrF48ADvikQRhdrnXj/nkv/8Foe0/xF6mkQ5ocfrPv0IeT7VQUAFCBwUdGN41h8tuSlBIg+472Mqq1U9+cv3YpACHtO8ap/3nksuaHd6nMmJUZMfJg9yyOQnqoYWFhRcsi+bclG9PGlNVWqPzm5mBgOzHDLWkJW3BsmtBGPsP5cZoxtkCtBdEnXrKjJZKEB7w65f+tsrLMgeDNYxv9VUbmHvH5CBftT9W7QOnLQ9687s3lu4syR2YGtuWdMCxbMbq9ta01QFHhL4kMEfcxldm7CrXW0Wk/8wMbpOLAWmx5Ftbj4e9/9DghJhxgXb5FvAJUN4YNoE5YsxZs2lk/yQNTgVh1cgB0mC2qMuf/vtrwD+r9oH7bs7P205gDy7ClSrpkYxYJZ7TP4l4ZuUR3ybSEaGvCMxFiI7Pn/osSYHL6QAdWuCn3n5aBfnjnlPXzF+1A6XehJXQnKqS5AUqCaFhpCFNrQiHRftArdhV69pRWntdokoSVKt2QFadFCN9yo9W3RntLDvuqSWXPLBya/oDX2yKg94/CnQjK7PPVvC6W668LC1B+1KT3X+ECL6RN0Ep5unM1N9v+Wr9JhCa3PUBu25wqkohEqgCHaCWisHasrJGEBmwkR//stbi8PxKtlZidJHViJHljSbm75dn7wWhEYqbxEt2llR9uvNoU9tnEWd79gWBOQXl2tFD9lbVos2W/WdmJMglPJuLeiz91f+gzSnD3eSCHZKkGWAPUsEg48kibUbW6qt+afmkjHi1o8sUH9DKqmU8XD1t2rRIWG23Unl7m8CcP1q3cPr28hroqfITIULhv0S5lGxqsb+V/OKy90CEmzrmqlXjoTco4PcURbNlOlt3ShA5zvPJ1sO5/eLO1n79gcYw/qFDm4NG36KN3iYw/cs9102GNugImvUrdxmlSEAaDdavs1///knQFjIEESA/UTPOSQU+1c2wzqLKym538H7wp53QAtA/q5KKyK6Kfr2Qm9wRE6sGvYxeZ9HNNusUGHnxd29GCCkvkorXZb77450gch8sZ78kqqQDuyqy5vFxtHq7W8nA9Ri96P2VryhI8iTdVbsk+E0TKUgGvYxeJ/AVGUmJLm+nlQUpISRJXCaX7FY+/imqBOiOg529aUi/WDmfrwx0AMqk+aNGH61moJyv+JnVx/MHpmgDbqFrg9wkXy4YBHoZvU7gpFhVPwEPB+1btLMA9XwCYqmgVD3/s+EgRB9zVxgYLy9wdFFBiJaZmEfWguiBem/XLtfXO0vGIXcq6Kgtt7IRVquWg42StKWgl0t2e5vApGLeJ/2qTI4FOUkagk/iIC1OiWnEghPap5cOBFHarfOqjJTJRkdgBYsHQzbNNk8liC6wO7/dvLHZ4fo8Raug+8WqgEYiBJlxKhgZI/74/Pc/RqxYsQLNum4XuIX1UKD30b6X8NwHb/hw5eHqxe9uP4SC5FEhLkLlM7efcNNMdqCkSKWID5YfOvn0Y7/seR1EF75GZNjkQRmx43NSh5bVN+94b9dxJA7aNxYBvYi+7NHhs2391bxGDOSY3zwpx1XWZA5oc8qFfLDuRNWt93y37XvQMzinAQvo5ZXrQ1+2ADyr7VCUgF1KWHNdXrpLhwI0acD6k/VVoOfABvm713C+BPyjBTZewItrC/AHHFSk92il4lBjwRc0/mwExh9fu2cjQRAmlg1czI3YVkWl2Qz+H+DPRmCutcPKI2XzFSKh/5wu6OfGxQKQpNXawP8D/NkIjICdXr5lSXxiDMW0Vgh2ZNVMnExM7j/V+Mzi6O/Kdl7iz0hgZgEk8s3/2SVPi1ProIcMg4SmUBd2FKRvdrqXDvvgx1dB3yqYf6Gb8BWmg4oXbl9peWuWddXfrnwY7XnY9j0f/IU/BTrmePkcDX1p+/+Fv/AX/kIY+D935gjnRm3Q5wAAAABJRU5ErkJggg==", xi = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAF80lEQVRo3t2aT0wUVxzHv2/+7NZSWFd3SW1ql6BBuHChxZSmloQYgYsnD/bghcSLJ4LhoMcejMZIYoIntQkHL00kMR4aFTBAk5pNw6VpCQfJ1qiEP5ZlYXd258379sDshmUFlmWApS95h52dN/P5zvv93m/m93uCJNY2IYQAoAMIAmgC8AOAbwHUAwi5/+1mUwDmAEwBGAPwG4AogH8BOFwPTDLXXbgAgEYAzwCkANgAHPfC3KOu3HvaLsOQyxQAoOcxr4E3AYQB9AB4716AZdIdl6nHZTTzBLhPPgzgJwDpMgJf39MuYzg7EwAg3KnpKXP4tSJ6XGYBAIZrX+8PAHy2v3eZDbjTMVRmNl+MTzxz2dHpenp5wAlBYX5KrSJM4a+i0M2Nzk0BaDcAfJedin1vQoP22eeo7OiDUd0AtTyDxK+9kHN/A07G5c41A0CrADDqitD2mR7CX4nDPw7C/KoFQvcDVJALU1gc6IQT/wegWh/wxjQAdVlv3l9+AT1YC/OLryF0ExAC0HToh2tgftm8+nu9YqDecB1BFH8fURDJt8f58VsRAsL8BNC0NTgEqEBprbOenICQUazpCCGg6zp8Pl/umOM4sG0bSqmix5umWSBCSglbKheSOXjKDDLTL2HHxl2LKWh60c5rGAZOnTqFmzdvwjBWhy0uLuLKlSuYn5/fEj4YDKKrqwttbW15AtLpNJ4+fYqHD3+GWpmF9ecvEJoJUsGZ/QupiYdQ1iKwyUwXtbz5fD6eO3eOlmVRSkkpJWdmZhiJRDYdJ4RgIBDgtWvXuLS0lBsrpWQymeTY2BhDoRA1TVtdQnUfheGnMPyEbhJC24qtOAF+v5/t7e20bZvZNjs7y5qamg3HaJrGqqoq3r59m4lEgkopkqRSiul0ms+fP2dDQwNN09xJ7NgdAbquMxgM8s6dO0wmkwXw4+PjPHnyJA3D2Gnw815A9snfunWLmUymAP7Vq1cMBoPUdd2L6O2tACEEq6qq2NfXlwdPMmc2kUhk1ea9ef3wToAQgkePHmVfX1+e2ZCkZVkcHh5mXV2dV0/eWwFCCIZCIfb393NlZSUPPpVKcWhoiMeOHfPC5r0XoGkaA4EA7927lwevlKJlWXz8+DGPHz++G/A7EzA3N8cTJ07k4FOpVAH8kydPGIlEvDYbbwQsLCywqamJ/f39BQ6byWQ4OjrKcDjspcN6KyCdTnNiYqIAniSTySQ7Ojro8/kohChPAUopSikL4EnmXjV6e3t55MiR3ZyF0gVs1RzH4fLyMh89esT6+nr6fL7yFSClZCKRYCqVouM4ef9ZlsXJyUm2trayoqLCa5PamQClFG3b5tTUFM+fP8/u7m6+e/eu4DwpJT98+MAbN24wFArRMAyvhOxMgG3bjMViPH36NE3TpN/v55kzZxiNRmnbdp5/ZJfWkZERNjY2euXgpQuQUvL169esra3NrfNCCBqGwerqaj548IDpdLpARHY2urq6WFlZudMYUbqAeDzOzs7OgggrhKCu6wwEArx06RJjsdhHTSqRSDAajfLu3btsaGjYn0hcW1u76dfYoUOH2NLSwuHh4YIXvKz/xONxXrhwoSQBO8oFkdz0g54kUqkUotEoLl68iIGBASwtLeXGCCFgGAZ8Ph/8fn9JDHuSzLJtG3Nzc7h69SouX76MN2/eIJPJFJXN8FRA9oln+5riyNZ1I6WwvLyMwcFBtLW14f79+4jFYrm0zHbzS2vzi04xdS/HcfD27Vu8ePECur56ejweRyKR2PZsTE9Po7u7G9evX0dzczPOnj2L6enpkuppAsAMgOqtsnNr7TWb15FSwrZtOI5TQiZRQNM06LoOTdOglEImk9mWQQCYNQBMFpNeJAnbtmHbtid+QRKO45Qkfo2AKQ3A7xvl7cq85bLTLwHIAyhAujVkhN1yzUErMQ1lS0wHusinuwcst7fuwVaCnbaMWyseAWAd/EL3/2KrwQabPYbKaLPHs402e4gtttt841Ywv3eLgeE9eAF0AMy7AfZ3d5n/Y6PtNv8Bp+yd9NWMHOkAAAAASUVORK5CYII=", cr = {
  // ClaudeLogoArtwork — reused unchanged from block/buzz-app (claude.png)
  claude: (a, t) => a(
    "svg",
    {
      width: t,
      height: t,
      viewBox: "0 0 32 32",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    a("image", { href: bi, width: 32, height: 32 })
  ),
  // CodexLogoArtwork — OpenAI Blossom mark (block/buzz-app, OpenAI Brand Kit)
  openai: (a, t) => a(
    "svg",
    {
      width: t,
      height: t,
      fill: "currentColor",
      viewBox: "176 176 364 364",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    a("path", { d: "M508.749 317.399C516.777 287.314 508.991 253.884 485.389 230.282C461.788 206.681 428.36 198.895 398.273 206.923C376.231 184.928 343.39 174.956 311.148 183.596C278.906 192.234 255.45 217.292 247.36 247.361C217.291 255.451 192.233 278.91 183.595 311.149C174.957 343.391 184.927 376.232 206.924 398.274C198.896 428.359 206.683 461.789 230.284 485.391C253.885 508.992 287.313 516.779 317.401 508.75C339.442 530.745 372.286 540.717 404.525 532.079C436.767 523.441 460.223 498.384 468.313 468.315C498.383 460.224 523.44 436.766 532.078 404.526C540.716 372.285 530.747 339.443 508.749 317.402V317.399ZM470.899 244.776C486.892 260.77 493.488 282.601 490.687 303.412L415.577 260.046C412.411 258.218 408.509 258.218 405.345 260.046L317.401 310.82V277.526C317.401 275.191 318.652 273.005 320.676 271.837L387.644 233.174C414.178 218.353 448.346 222.223 470.901 244.776H470.899ZM357.837 311.144L398.275 334.491V381.185L357.837 404.532L317.398 381.185V334.491L357.837 311.144ZM264.776 269.693C265.207 239.305 285.644 211.649 316.453 203.393C338.3 197.54 360.505 202.744 377.127 215.573L302.014 258.937C298.848 260.764 296.898 264.144 296.898 267.798V369.346L268.065 352.699C266.043 351.531 264.776 349.353 264.776 347.017V269.691V269.693ZM203.391 316.454C209.244 294.608 224.854 277.978 244.276 269.999V356.73C244.276 360.384 246.226 363.763 249.392 365.591L337.337 416.365L308.503 433.013C306.481 434.181 303.961 434.188 301.939 433.02L234.971 394.357C208.868 378.789 195.138 347.261 203.391 316.454ZM244.775 470.9C228.781 454.906 222.186 433.075 224.986 412.264L300.096 455.63C303.263 457.457 307.164 457.457 310.328 455.63L398.273 404.856V438.149C398.273 440.485 397.022 442.671 394.997 443.839L328.029 482.502C301.495 497.322 267.327 493.452 244.772 470.9H244.775ZM450.897 445.982C450.466 476.371 430.029 504.027 399.22 512.283C377.373 518.136 355.168 512.932 338.547 500.102L413.659 456.738C416.826 454.911 418.775 451.532 418.775 447.877V346.329L447.609 362.977C449.631 364.145 450.897 366.323 450.897 368.659V445.985V445.982ZM512.282 399.221C506.429 421.068 490.819 437.697 471.397 445.676V358.946C471.397 355.292 469.448 351.912 466.281 350.085L378.336 299.311L407.17 282.663C409.192 281.495 411.712 281.487 413.734 282.655L480.702 321.318C506.805 336.887 520.536 368.415 512.282 399.221Z" })
  ),
  // DeepSeekLogoArtwork — MIT © DeepSeek, Wikimedia Commons (block/buzz-app)
  deepseek: (a, t) => a(
    "svg",
    {
      width: t,
      height: t,
      viewBox: "0 0 30 30",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    a("path", { fill: `${Ke}4D6BFE`, d: "M27.501 8.46875C27.249 8.3457 27.1406 8.58008 26.9932 8.69922C26.9434 8.73828 26.9004 8.78906 26.8584 8.83398C26.4902 9.22852 26.0605 9.48633 25.5 9.45508C24.6787 9.41016 23.9785 9.66797 23.3594 10.2969C23.2275 9.52148 22.79 9.05859 22.125 8.76172C21.7764 8.60742 21.4238 8.45312 21.1807 8.11719C21.0098 7.87891 20.9639 7.61328 20.8779 7.35156C20.8242 7.19336 20.7695 7.03125 20.5879 7.00391C20.3906 6.97266 20.3135 7.13867 20.2363 7.27734C19.9258 7.84375 19.8066 8.46875 19.8174 9.10156C19.8447 10.5234 20.4453 11.6562 21.6367 12.4629C21.7725 12.5547 21.8076 12.6484 21.7646 12.7832C21.6836 13.0605 21.5869 13.3301 21.501 13.6074C21.4473 13.7852 21.3662 13.8242 21.1768 13.7461C20.5225 13.4727 19.957 13.0684 19.458 12.5781C18.6104 11.7578 17.8438 10.8516 16.8877 10.1426C16.6631 9.97656 16.4395 9.82227 16.207 9.67578C15.2314 8.72656 16.335 7.94727 16.5898 7.85547C16.8574 7.75977 16.6826 7.42773 15.8193 7.43164C14.957 7.43555 14.167 7.72461 13.1611 8.10938C13.0137 8.16797 12.8594 8.21094 12.7002 8.24414C11.7871 8.07227 10.8389 8.0332 9.84766 8.14453C7.98242 8.35352 6.49219 9.23633 5.39648 10.7441C4.08105 12.5547 3.77148 14.6133 4.15039 16.7617C4.54883 19.0234 5.70215 20.8984 7.47559 22.3633C9.31348 23.8809 11.4307 24.625 13.8457 24.4824C15.3125 24.3984 16.9463 24.2012 18.7881 22.6406C19.2529 22.8711 19.7402 22.9629 20.5498 23.0332C21.1729 23.0918 21.7725 23.002 22.2373 22.9062C22.9648 22.752 22.9141 22.0781 22.6514 21.9531C20.5186 20.959 20.9863 21.3633 20.5605 21.0371C21.6445 19.752 23.2783 18.418 23.917 14.0977C23.9668 13.7539 23.9238 13.5391 23.917 13.2598C23.9131 13.0918 23.9512 13.0254 24.1445 13.0059C24.6787 12.9453 25.1973 12.7988 25.6738 12.5352C27.0557 11.7793 27.6123 10.5391 27.7441 9.05078C27.7637 8.82422 27.7402 8.58789 27.501 8.46875ZM15.46 21.8613C13.3926 20.2344 12.3906 19.6992 11.9766 19.7227C11.5898 19.7441 11.6592 20.1875 11.7441 20.4766C11.833 20.7617 11.9492 20.959 12.1123 21.209C12.2246 21.375 12.3018 21.623 12 21.8066C11.334 22.2207 10.1768 21.668 10.1221 21.6406C8.77539 20.8477 7.64941 19.7988 6.85547 18.3652C6.08984 16.9844 5.64453 15.5039 5.57129 13.9238C5.55176 13.541 5.66406 13.4062 6.04297 13.3379C6.54199 13.2461 7.05762 13.2266 7.55664 13.2988C9.66602 13.6074 11.4619 14.5527 12.9668 16.0469C13.8262 16.9004 14.4766 17.918 15.1465 18.9121C15.8584 19.9688 16.625 20.9746 17.6006 21.7988C17.9443 22.0879 18.2197 22.3086 18.4824 22.4707C17.6895 22.5586 16.3652 22.5781 15.46 21.8613ZM16.4502 15.4805C16.4502 15.3105 16.5859 15.1758 16.7568 15.1758C16.7949 15.1758 16.8301 15.1836 16.8613 15.1953C16.9033 15.2109 16.9424 15.2344 16.9727 15.2695C17.0273 15.3223 17.0586 15.4004 17.0586 15.4805C17.0586 15.6504 16.9229 15.7852 16.7529 15.7852C16.582 15.7852 16.4502 15.6504 16.4502 15.4805ZM19.5273 17.0625C19.3301 17.1426 19.1328 17.2129 18.9434 17.2207C18.6494 17.2344 18.3281 17.1152 18.1533 16.9688C17.8828 16.7422 17.6895 16.6152 17.6074 16.2168C17.5732 16.0469 17.5928 15.7852 17.623 15.6348C17.6934 15.3105 17.6152 15.1035 17.3877 14.9141C17.2012 14.7598 16.9658 14.7188 16.7061 14.7188C16.6094 14.7188 16.5205 14.6758 16.4541 14.6406C16.3457 14.5859 16.2568 14.4512 16.3418 14.2852C16.3691 14.2324 16.501 14.1016 16.5322 14.0781C16.8838 13.877 17.29 13.9434 17.666 14.0938C18.0146 14.2363 18.2773 14.498 18.6562 14.8672C19.0439 15.3145 19.1133 15.4395 19.334 15.7734C19.5078 16.0371 19.667 16.3066 19.7754 16.6152C19.8408 16.8066 19.7559 16.9648 19.5273 17.0625Z" })
  ),
  // GrokLogoArtwork — Public Domain, Wikimedia Commons (block/buzz-app)
  grok: (a, t) => a(
    "svg",
    {
      width: t,
      height: t,
      viewBox: "0 0 34 34",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    a("path", { fill: "currentColor", d: "M13.2371 21.0407L24.3186 12.8506C24.8619 12.4491 25.6384 12.6057 25.8973 13.2294C27.2597 16.5185 26.651 20.4712 23.9403 23.1851C21.2297 25.8989 17.4581 26.4941 14.0108 25.1386L10.2449 26.8843C15.6463 30.5806 22.2053 29.6665 26.304 25.5601C29.5551 22.3051 30.562 17.8683 29.6205 13.8673L29.629 13.8758C28.2637 7.99809 29.9647 5.64871 33.449 0.844576C33.5314 0.730667 33.6139 0.616757 33.6964 0.5L29.1113 5.09055V5.07631L13.2343 21.0436" }),
    a("path", { fill: "currentColor", d: "M10.9503 23.0313C7.07343 19.3235 7.74185 13.5853 11.0498 10.2763C13.4959 7.82722 17.5036 6.82767 21.0021 8.2971L24.7595 6.55998C24.0826 6.07017 23.215 5.54334 22.2195 5.17313C17.7198 3.31926 12.3326 4.24192 8.67479 7.90126C5.15635 11.4239 4.0499 16.8403 5.94992 21.4622C7.36924 24.9165 5.04257 27.3598 2.69884 29.826C1.86829 30.7002 1.0349 31.5745 0.36364 32.5L10.9474 23.0341" })
  ),
  // ZaiLogoArtwork — Public Domain, Z.ai official favicon (block/buzz-app)
  glm: (a, t) => a(
    "svg",
    {
      width: t,
      height: t,
      viewBox: "0 0 30 30",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    a("path", {
      fill: `${Ke}2D2D2D`,
      stroke: `${Ke}FFF`,
      strokeWidth: "0.6317",
      strokeMiterlimit: "10",
      d: "M24.51,28.51H5.49c-2.21,0-4-1.79-4-4V5.49c0-2.21,1.79-4,4-4h19.03c2.21,0,4,1.79,4,4v19.03   C28.51,26.72,26.72,28.51,24.51,28.51z"
    }),
    a("path", { fill: `${Ke}FFF`, d: "M15.47,7.1l-1.3,1.85c-0.2,0.29-0.54,0.47-0.9,0.47h-7.1V7.09C6.16,7.1,15.47,7.1,15.47,7.1z" }),
    a("polygon", { fill: `${Ke}FFF`, points: "24.3,7.1 13.14,22.91 5.7,22.91 16.86,7.1" }),
    a("path", { fill: `${Ke}FFF`, d: "M14.53,22.91l1.31-1.86c0.2-0.29,0.54-0.47,0.9-0.47h7.09v2.33H14.53z" })
  ),
  // KimiLogoArtwork — Moonshot Kimi official favicon (block/buzz-app, kimi.png)
  kimi: (a, t) => a(
    "svg",
    {
      width: t,
      height: t,
      viewBox: "0 0 48 48",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    a("image", { href: xi, width: 48, height: 48 })
  ),
  // GooseLogoArtwork — Apache-2.0 © Block, Inc. (block/buzz-app)
  goose: (a, t) => a(
    "svg",
    {
      width: t,
      height: t,
      fill: "currentColor",
      viewBox: "0 0 45 45",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    a("path", { d: "M43.2098 39.2492L39.8118 36.4522C37.9646 34.9318 36.3923 33.1051 35.1631 31.0529C33.4647 28.2172 31.1178 25.8243 28.3164 24.071L26.9482 23.2744C26.4794 22.9485 26.1525 22.4405 26.106 21.8675C26.0762 21.4981 26.1647 21.1678 26.3712 20.8771C27.0837 19.873 30.9617 15.6995 31.6365 15.1411C32.5056 14.4228 33.4739 13.8253 34.3724 13.1412C34.5001 13.0438 34.6283 12.9469 34.7545 12.8481C34.7589 12.8437 34.7653 12.8403 34.7692 12.8363C35.0574 12.6088 35.3295 12.3671 35.5458 12.0803C36.5993 10.8604 36.5783 9.82938 36.5783 9.82938C36.5783 9.82938 36.5793 9.8284 36.5798 9.82791C36.4677 9.5534 36.0645 8.69902 35.2449 8.29825C35.9696 8.28406 36.7872 8.55564 37.1582 8.91873C37.6039 8.21947 37.8922 7.76585 38.3404 7.00347C38.4471 6.82241 38.5038 6.48771 38.2998 6.30029C38.2998 6.30029 38.2988 6.30029 38.2978 6.30029C38.2978 6.30029 38.2978 6.29931 38.2978 6.29833C38.2939 6.29442 38.289 6.29148 38.2851 6.28757C38.2812 6.28365 38.2787 6.27925 38.2743 6.27485C38.2743 6.27485 38.2734 6.27485 38.2724 6.27485C38.2724 6.27485 38.2724 6.27387 38.2724 6.27289C38.2641 6.26457 38.2548 6.25821 38.246 6.25038C38.2406 6.245 38.2362 6.23864 38.2313 6.23276C38.2254 6.22787 38.219 6.22347 38.2137 6.21808C38.2053 6.20977 38.2 6.19949 38.1911 6.19166C38.1911 6.19166 38.1897 6.19117 38.1892 6.19166C38.1892 6.19166 38.1892 6.19068 38.1892 6.1897C38.1853 6.18579 38.1804 6.18285 38.1765 6.17894C38.1726 6.17502 38.1696 6.17013 38.1657 6.16621C38.1657 6.16621 38.1642 6.16572 38.1637 6.16621C38.1637 6.16621 38.1637 6.16524 38.1637 6.16426C37.9763 5.9602 37.6416 6.01697 37.4606 6.12364C36.4692 6.70693 35.5047 7.33475 34.6351 7.88525C34.6351 7.88525 33.6046 7.86372 32.3842 8.91775C32.097 9.13452 31.8552 9.4066 31.6282 9.69433C31.6238 9.69873 31.6199 9.7046 31.6164 9.70901C31.5171 9.83476 31.4202 9.96297 31.3233 10.0912C30.6387 10.9901 30.0417 11.958 29.3234 12.8271C28.7656 13.5023 24.5915 17.3798 23.5874 18.0923C23.2967 18.2988 22.9669 18.3879 22.597 18.3575C22.0245 18.3115 21.5161 17.9842 21.1902 17.5154L20.3935 16.1472C18.6402 13.3448 16.2474 10.9989 13.4117 9.30041C11.3594 8.0712 9.5332 6.49847 8.01234 4.65172L5.2153 1.25377C5.0773 1.08642 4.81306 1.11382 4.71422 1.30662C4.39615 1.92612 3.78888 3.23411 3.32353 4.99327C3.31227 5.03487 3.32206 5.07891 3.34946 5.11218C3.92786 5.81095 5.26717 7.35089 6.8624 8.65351C6.97348 8.74403 6.88246 8.92313 6.74447 8.88496C5.36846 8.51013 4.03062 7.90825 3.02944 7.39542C2.94772 7.35383 2.84887 7.4057 2.83713 7.49672C2.68152 8.74354 2.64139 10.1127 2.80581 11.5562C2.8107 11.6032 2.84055 11.6438 2.8841 11.6629C4.02572 12.1596 5.85143 12.8804 7.76816 13.3389C7.90713 13.3722 7.90273 13.5723 7.76229 13.5992C6.26982 13.8801 4.70688 13.9427 3.43656 13.9261C3.3475 13.9251 3.28193 14.0093 3.30591 14.0949C3.56085 14.9958 3.90632 15.9118 4.3619 16.8342C4.55029 17.2487 4.75532 17.6553 4.97504 18.0532C5.01271 18.1212 5.08562 18.1618 5.16343 18.1584C6.21207 18.107 7.47946 17.9964 8.75369 17.7713C8.97095 17.7331 9.08741 18.0189 8.90391 18.1417C8.03877 18.7201 7.11588 19.2183 6.25758 19.6283C6.14259 19.6836 6.1054 19.8304 6.18125 19.9327C6.69114 20.6236 7.25191 21.2774 7.86114 21.8866C7.86114 21.8866 10.8608 24.9763 10.9425 25.2185C12.6928 23.4261 15.5701 21.4394 18.7474 19.7047C14.4921 23.1672 12.1198 25.7235 10.9258 27.1758L10.0935 28.3439C9.66091 28.9507 9.2856 29.5951 8.97193 30.2709C7.92231 32.5292 6.19201 37.0966 6.19201 37.0966C6.0594 37.4543 6.16755 37.8072 6.39753 38.0371C6.40292 38.0425 6.4083 38.0479 6.41417 38.0528C6.41955 38.0582 6.42445 38.0641 6.42983 38.0694C6.66031 38.2999 7.01263 38.4076 7.37033 38.275C7.37033 38.275 11.9368 36.5447 14.1961 35.495C14.8719 35.1814 15.5168 34.8056 16.1231 34.3735L17.4095 33.457C18.0907 32.9715 19.0234 33.0489 19.615 33.6405L22.5804 36.6058C23.1896 37.2151 23.8433 37.7758 24.5343 38.2857C24.637 38.3611 24.7833 38.3244 24.8386 38.2094C25.2492 37.3516 25.7473 36.4277 26.3252 35.5631C26.4481 35.3796 26.7343 35.4965 26.6957 35.7133C26.4701 36.988 26.3605 38.2554 26.3086 39.3035C26.3047 39.3809 26.3458 39.4543 26.4138 39.4919C26.8112 39.7121 27.2178 39.9172 27.6327 40.1051C28.5551 40.5606 29.4717 40.9066 30.3721 41.1611C30.4577 41.185 30.5419 41.1195 30.5409 41.0304C30.5237 39.7596 30.5864 38.1967 30.8677 36.7047C30.8942 36.5638 31.0943 36.5593 31.1281 36.6988C31.5861 38.616 32.3069 40.4417 32.8041 41.5829C32.8231 41.6264 32.8633 41.6558 32.9107 41.6612C34.3543 41.8256 35.7234 41.7855 36.9703 41.6298C37.0618 41.6186 37.1136 41.5197 37.0715 41.4375C36.5587 40.4364 35.9568 39.0975 35.582 37.7225C35.5443 37.584 35.7229 37.4935 35.8135 37.6046C37.1161 39.1998 38.656 40.5391 39.3548 41.1175C39.3881 41.1449 39.4326 41.1542 39.4737 41.1434C41.2333 40.6786 42.5413 40.0713 43.1604 39.7528C43.3532 39.6539 43.3806 39.3897 43.2132 39.2517L43.2098 39.2492Z" })
  ),
  // PiLogoArtwork — MIT © 2026 Earendil Inc. (block/buzz-app)
  pi: (a, t) => a(
    "svg",
    {
      width: t,
      height: t,
      viewBox: "0 0 800 800",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    a("rect", { width: 800, height: 800, rx: 120, fill: `${Ke}09090b` }),
    a("path", { fill: `${Ke}fff`, fillRule: "evenodd", d: "M165.29 165.29 H517.36 V400 H400 V517.36 H282.65 V634.72 H165.29 Z M282.65 282.65 V400 H400 V282.65 Z" }),
    a("path", { fill: `${Ke}fff`, d: "M517.36 400 H634.72 V634.72 H517.36 Z" })
  ),
  // Gemini — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, gemini.svg)
  gemini: (a, t) => a(
    "svg",
    {
      width: t,
      height: t,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    a("path", { d: "M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" })
  ),
  // Google — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, google-color.svg)
  google: (a, t) => a(
    "svg",
    {
      width: t,
      height: t,
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    a("path", { fill: `${Ke}4285F4`, d: "M23 12.245c0-.905-.075-1.565-.236-2.25h-10.54v4.083h6.186c-.124 1.014-.797 2.542-2.294 3.569l-.021.136 3.332 2.53.23.022C21.779 18.417 23 15.593 23 12.245z" }),
    a("path", { fill: `${Ke}34A853`, d: "M12.225 23c3.03 0 5.574-.978 7.433-2.665l-3.542-2.688c-.948.648-2.22 1.1-3.891 1.1a6.745 6.745 0 01-6.386-4.572l-.132.011-3.465 2.628-.045.124C4.043 20.531 7.835 23 12.225 23z" }),
    a("path", { fill: `${Ke}FBBC05`, d: "M5.84 14.175A6.65 6.65 0 015.463 12c0-.758.138-1.491.361-2.175l-.006-.147-3.508-2.67-.115.054A10.831 10.831 0 001 12c0 1.772.436 3.447 1.197 4.938l3.642-2.763z" }),
    a("path", { fill: `${Ke}EB4335`, d: "M12.225 5.253c2.108 0 3.529.892 4.34 1.638l3.167-3.031C17.787 2.088 15.255 1 12.225 1 7.834 1 4.043 3.469 2.197 7.062l3.63 2.763a6.77 6.77 0 016.398-4.572z" })
  ),
  // NVIDIA — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, nvidia.svg)
  nvidia: (a, t) => a(
    "svg",
    {
      width: t,
      height: t,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    a("path", { d: "M10.212 8.976V7.62c.127-.01.256-.017.388-.021 3.596-.117 5.957 3.184 5.957 3.184s-2.548 3.647-5.282 3.647a3.227 3.227 0 01-1.063-.175v-4.109c1.4.174 1.681.812 2.523 2.258l1.873-1.627a4.905 4.905 0 00-3.67-1.846 6.594 6.594 0 00-.729.044m0-4.476v2.025c.13-.01.259-.019.388-.024 5.002-.174 8.261 4.226 8.261 4.226s-3.743 4.69-7.643 4.69c-.338 0-.675-.031-1.007-.092v1.25c.278.038.558.057.838.057 3.629 0 6.253-1.91 8.794-4.169.421.347 2.146 1.193 2.501 1.564-2.416 2.083-8.048 3.763-11.24 3.763-.308 0-.603-.02-.894-.048V19.5H24v-15H10.21zm0 9.756v1.068c-3.356-.616-4.287-4.21-4.287-4.21a7.173 7.173 0 014.287-2.138v1.172h-.005a3.182 3.182 0 00-2.502 1.178s.615 2.276 2.507 2.931m-5.961-3.3c1.436-1.935 3.604-3.148 5.961-3.336V6.523C5.81 6.887 2 10.723 2 10.723s2.158 6.427 8.21 7.015v-1.166C5.77 16 4.25 10.958 4.25 10.958h-.002z" })
  ),
  // Mistral — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, mistral.svg)
  mistral: (a, t) => a(
    "svg",
    {
      width: t,
      height: t,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    a("path", { clipRule: "evenodd", d: "M3.428 3.4h3.429v3.428h3.429v3.429h-.002 3.431V6.828h3.427V3.4h3.43v13.714H24v3.429H13.714v-3.428h-3.428v-3.429h-3.43v3.428h3.43v3.429H0v-3.429h3.428V3.4zm10.286 13.715h3.428v-3.429h-3.427v3.429z" })
  ),
  // Meta / Llama — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, meta.svg)
  llama: (a, t) => a(
    "svg",
    {
      width: t,
      height: t,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    a("path", { d: "M6.897 4c1.915 0 3.516.932 5.43 3.376l.282-.373c.19-.246.383-.484.58-.71l.313-.35C14.588 4.788 15.792 4 17.225 4c1.273 0 2.469.557 3.491 1.516l.218.213c1.73 1.765 2.917 4.71 3.053 8.026l.011.392.002.25c0 1.501-.28 2.759-.818 3.7l-.14.23-.108.153c-.301.42-.664.758-1.086 1.009l-.265.142-.087.04a3.493 3.493 0 01-.302.118 4.117 4.117 0 01-1.33.208c-.524 0-.996-.067-1.438-.215-.614-.204-1.163-.56-1.726-1.116l-.227-.235c-.753-.812-1.534-1.976-2.493-3.586l-1.43-2.41-.544-.895-1.766 3.13-.343.592C7.597 19.156 6.227 20 4.356 20c-1.21 0-2.205-.42-2.936-1.182l-.168-.184c-.484-.573-.837-1.311-1.043-2.189l-.067-.32a8.69 8.69 0 01-.136-1.288L0 14.468c.002-.745.06-1.49.174-2.23l.1-.573c.298-1.53.828-2.958 1.536-4.157l.209-.34c1.177-1.83 2.789-3.053 4.615-3.16L6.897 4zm-.033 2.615l-.201.01c-.83.083-1.606.673-2.252 1.577l-.138.199-.01.018c-.67 1.017-1.185 2.378-1.456 3.845l-.004.022a12.591 12.591 0 00-.207 2.254l.002.188c.004.18.017.36.04.54l.043.291c.092.503.257.908.486 1.208l.117.137c.303.323.698.492 1.17.492 1.1 0 1.796-.676 3.696-3.641l2.175-3.4.454-.701-.139-.198C9.11 7.3 8.084 6.616 6.864 6.616zm10.196-.552l-.176.007c-.635.048-1.223.359-1.82.933l-.196.198c-.439.462-.887 1.064-1.367 1.807l.266.398c.18.274.362.56.55.858l.293.475 1.396 2.335.695 1.114c.583.926 1.03 1.6 1.408 2.082l.213.262c.282.326.529.54.777.673l.102.05c.227.1.457.138.718.138.176.002.35-.023.518-.073.338-.104.61-.32.813-.637l.095-.163.077-.162c.194-.459.29-1.06.29-1.785l-.006-.449c-.08-2.871-.938-5.372-2.2-6.798l-.176-.189c-.67-.683-1.444-1.074-2.27-1.074z" })
  ),
  // Qwen — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, qwen.svg)
  qwen: (a, t) => a(
    "svg",
    {
      width: t,
      height: t,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    a("path", { d: "M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z" })
  ),
  // MiniMax — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, minimax.svg)
  minimax: (a, t) => a(
    "svg",
    {
      width: t,
      height: t,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    a("path", { d: "M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z" })
  ),
  // Antigravity — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, antigravity.svg)
  antigravity: (a, t) => a(
    "svg",
    {
      width: t,
      height: t,
      fill: "currentColor",
      fillRule: "evenodd",
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      style: { display: "block", flexShrink: 0 }
    },
    a("path", { d: "M21.751 22.607c1.34 1.005 3.35.335 1.508-1.508C17.73 15.74 18.904 1 12.037 1 5.17 1 6.342 15.74.815 21.1c-2.01 2.009.167 2.511 1.507 1.506 5.192-3.517 4.857-9.714 9.715-9.714 4.857 0 4.522 6.197 9.714 9.715z" })
  )
};
function ki(a, t, e, n) {
  const o = t !== "unknown" ? vi[t] : (n || "M").trim().charAt(0).toUpperCase() || "•";
  return a(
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
const co = /* @__PURE__ */ new WeakMap();
function _i(a, t, e) {
  const n = cr[t];
  if (typeof n != "function") return null;
  if (typeof a != "function") return n(a, e);
  let o = co.get(a);
  o || (o = /* @__PURE__ */ new Map(), co.set(a, o));
  const r = `${t}:${e}`;
  if (o.has(r))
    return o.get(r);
  const c = n(a, e);
  return o.set(r, c), c;
}
function ca(a, t) {
  const e = a.createElement, n = t.brand || zn({
    model: t.model,
    platform: t.platform,
    groupId: t.groupId,
    groupLabel: t.groupLabel
  }), o = typeof t.size == "number" && Number.isFinite(t.size) ? t.size : 16, r = Math.max(14, Math.min(48, Math.round(o))), c = t.title || Gt[n] || "Modelo", s = t.hostIcons || (t.hostUI ? lr(t.hostUI) : null), u = s && (n === "claude" ? s.claude : n === "openai" ? s.openai : n === "grok" ? s.grok : n === "deepseek" ? s.deepseek : n === "glm" ? s.glm : n === "kimi" ? s.kimi : n === "goose" ? s.goose : n === "pi" ? s.pi : null), l = cr[n], i = typeof u == "function" ? e(u, { size: r }) : typeof l == "function" ? _i(e, n, r) : ki(e, n, r, String(t.model || t.groupLabel || c));
  return e(
    "span",
    {
      className: t.className ? `nm-brand-logo ${t.className}` : "nm-brand-logo",
      "data-brand": n,
      "data-host-icon": typeof u == "function" ? "true" : "false",
      "data-official-artwork": typeof l == "function" ? "true" : "false",
      title: c,
      "aria-label": c,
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
    i
  );
}
const dr = `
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
function Si(a, t, e = 16) {
  const n = a.createElement, o = {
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
  switch (t) {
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
function nt(a, t) {
  var l, i;
  const e = a.createElement, n = t["aria-label"], o = t.title || n, r = Si(a, t.kind, 16), c = (l = t.hostUI) == null ? void 0 : l.IconButton, s = (i = t.hostUI) == null ? void 0 : i.Tooltip;
  let u;
  if (typeof c == "function") {
    const m = t.destructive ? "destructive-quiet" : t.active ? "tint" : "bare";
    u = e(c, {
      "aria-label": n,
      "aria-pressed": t.active !== void 0 ? t.active ? "true" : "false" : void 0,
      icon: r,
      variant: m,
      size: "xs",
      shape: "control",
      disabled: !!(t.disabled || t.busy),
      title: o,
      onClick: t.onClick,
      ...t.dataAttrs || {}
    });
  } else
    u = e(
      "button",
      {
        type: "button",
        className: "nm-icon-action",
        "aria-label": n,
        "aria-pressed": t.active !== void 0 ? t.active ? "true" : "false" : void 0,
        "data-active": t.active ? "true" : "false",
        "data-destructive": t.destructive ? "true" : void 0,
        "data-busy": t.busy ? "true" : void 0,
        "data-icon-action": t.kind,
        title: o,
        disabled: !!(t.disabled || t.busy),
        onClick: t.onClick,
        ...t.dataAttrs || {}
      },
      r
    );
  return typeof s == "function" && o ? e(s, { content: o }, u) : u;
}
function wi(a, t, e) {
  const n = a.createElement;
  return n(
    "div",
    {
      className: "nm-icon-action-group",
      role: "group",
      "aria-label": t
    },
    ...e
  );
}
function Ci(a, t) {
  var e, n;
  if (!t) return null;
  try {
    const o = a == null ? void 0 : a.agents, r = Array.isArray((n = (e = o == null ? void 0 : o.snapshot) == null ? void 0 : e.call(o)) == null ? void 0 : n.agents) ? o.snapshot().agents : [], c = String(t.pubkey || "").trim().toLowerCase(), s = String(t.agentKey || "").trim(), u = String(t.name || "").trim().toLowerCase(), l = (s ? r.find((p) => String((p == null ? void 0 : p.key) || "") === s) : null) || (c ? r.find((p) => String((p == null ? void 0 : p.pubkey) || "").toLowerCase() === c) : null) || (u ? r.find((p) => String((p == null ? void 0 : p.name) || "").toLowerCase() === u) : null) || null;
    if (!l) return null;
    const m = (typeof (o == null ? void 0 : o.types) == "function" ? o.types() : []).find((p) => String((p == null ? void 0 : p.key) || "") === String(l.type || "")), d = Array.isArray(m == null ? void 0 : m.tabs) ? m.tabs : [], f = d.find((p) => (p == null ? void 0 : p.role) === "activity" && typeof (p == null ? void 0 : p.component) == "function") || d.find(
      (p) => typeof (p == null ? void 0 : p.component) == "function" && /activity|transcript/i.test(String((p == null ? void 0 : p.id) || (p == null ? void 0 : p.title) || ""))
    ) || null;
    return f != null && f.component ? { rawAgent: l, ActivityTabComponent: f.component } : null;
  } catch {
    return null;
  }
}
function Mi(a) {
  const t = a.react, e = t.createElement, n = typeof (t == null ? void 0 : t.Component) == "function" ? class extends t.Component {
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
    onClose: c
  }) {
    var _, O;
    t.useEffect(() => {
      if (!r) return;
      const x = (y) => {
        y.key === "Escape" && c();
      };
      return window.addEventListener("keydown", x), () => window.removeEventListener("keydown", x);
    }, [r, c]);
    const s = t.useMemo(
      () => Ci(a, r),
      [r == null ? void 0 : r.agentKey, r == null ? void 0 : r.pubkey, r == null ? void 0 : r.name, r == null ? void 0 : r.opening]
    ), u = t.useCallback(() => {
    }, []), l = t.useCallback(async () => {
    }, []), i = t.useMemo(() => {
      if (r != null && r.channelId)
        return {
          channelId: r.channelId,
          ...r.rootId ? { rootId: r.rootId } : {}
        };
    }, [r == null ? void 0 : r.channelId, r == null ? void 0 : r.rootId]), m = t.useMemo(() => {
      if (r != null && r.channelId)
        return { opening: r.opening, done: u };
    }, [r == null ? void 0 : r.channelId, r == null ? void 0 : r.opening, u]);
    if (!r) return null;
    const d = (s == null ? void 0 : s.rawAgent) || null, f = (s == null ? void 0 : s.ActivityTabComponent) || null, p = (d == null ? void 0 : d.name) || r.name || r.agentKey || "Agente", g = (_ = d == null ? void 0 : d.config) != null && _.model ? `${((O = d == null ? void 0 : d.config) == null ? void 0 : O.provider) || "goose"} / ${d.config.model}` : "", C = `${(d == null ? void 0 : d.key) || r.agentKey || ""}:${r.channelId || ""}:${r.opening}`;
    return e(
      "div",
      {
        "data-nm-activity-drawer": "true",
        onClick: (x) => {
          x.target === x.currentTarget && c();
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
          "aria-label": `Atividade de ${p}`,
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
          d != null && d.picture ? e("img", {
            src: d.picture,
            alt: p,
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
            p.slice(0, 2).toUpperCase()
          ),
          e(
            "div",
            { style: { flex: 1, minWidth: 0 } },
            e("div", { style: { fontWeight: 600, fontSize: "13px", color: "var(--nm-fg)" } }, `Atividade de ${p}`),
            g && e("div", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, g)
          ),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              onClick: c,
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
          f && d ? e(
            n,
            { resetKey: C },
            e(f, {
              key: `${d.key}:${r.channelId || ""}:${r.rootId || ""}`,
              agent: d,
              conversation: i,
              initialTranscript: m,
              close: c,
              save: l
            })
          ) : e(
            "div",
            { className: "nm-surface", style: { padding: "14px", fontSize: "12px", color: "var(--nm-muted)" } },
            `Aba nativa de atividade indisponível para ${p} neste dispositivo.`
          )
        )
      )
    );
  };
}
function Ya(a) {
  const t = String(a || "").toLowerCase();
  return t.includes(":free") || t.includes("-free") || t.endsWith("free");
}
function Aa(a) {
  return String(a || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function ur(a) {
  const t = new Date(a);
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-${String(t.getUTCDate()).padStart(2, "0")}`;
}
function Ai(a, t) {
  const e = /^(\d{4})-(\d{2})-(\d{2})$/.exec(a);
  if (!e) return a;
  const n = Date.UTC(Number(e[1]), Number(e[2]) - 1, Number(e[3]));
  return ur(n + t * 864e5);
}
const Ni = 5 * 60 * 1e3;
function Ti(a, t, e, n, o, r, c) {
  var u, l;
  if (!a) return null;
  const s = [];
  for (let i = 1; i <= o; i++) {
    const m = `${sr}usage_list_p${i}_${n}_${t}_${e}___`;
    let d = null;
    try {
      d = a.getItem(m);
    } catch {
      return null;
    }
    if (!d)
      return i === 1 ? null : s;
    try {
      const f = JSON.parse(d), p = Date.parse((f == null ? void 0 : f.fetched_at) || "");
      if (!Number.isFinite(p) || Math.abs(r - p) > c)
        return null;
      const g = Array.isArray((u = f == null ? void 0 : f.data) == null ? void 0 : u.items) ? f.data.items : [];
      s.push(...g);
      const C = typeof ((l = f == null ? void 0 : f.data) == null ? void 0 : l.pages) == "number" ? f.data.pages : null;
      if (g.length < n || C !== null && i >= C)
        break;
    } catch {
      return null;
    }
  }
  return s;
}
async function zi(a, t) {
  var n;
  const e = String(t.token || "").trim();
  if (!e || e === "connected") return {};
  if (!zt(e, t.preferMcp)) return {};
  try {
    const o = t.nowMs ?? Date.now(), r = ur(o), c = Ai(r, -29), s = t.maxPages ?? 5, u = 100, l = t.storage !== void 0 ? t.storage : typeof localStorage < "u" && localStorage ? localStorage : null, i = Ti(
      l,
      c,
      r,
      u,
      s,
      o,
      t.cacheTtlMs ?? Ni
    );
    if (i !== null)
      return i.length > 0 ? mo(i) : {};
    const d = await Et(a, {
      getToken: () => e,
      storage: l,
      now: () => o,
      userAgent: "BuzzDesktop/3.0"
    }).fetchPaginatedUsageLogs({
      start_date: c,
      end_date: r,
      maxPages: s,
      pageSize: u
    }), f = Array.isArray((n = d.data) == null ? void 0 : n.items) ? d.data.items : [];
    return f.length > 0 ? mo(f) : {};
  } catch {
    return {};
  }
}
function Ei(a) {
  const t = String(a || "").trim();
  if (!t) return "AG";
  const e = t.split(/\s+/).filter(Boolean);
  return e.length >= 2 ? `${e[0].charAt(0)}${e[1].charAt(0)}`.toUpperCase() : t.slice(0, 2).toUpperCase();
}
function uo(a) {
  return typeof a != "number" || !Number.isFinite(a) || a <= 0 ? "—" : `US$ ${a.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}
function Pi(a) {
  return typeof a != "number" || !Number.isFinite(a) || a <= 0 ? "—" : Math.trunc(a).toLocaleString("pt-BR");
}
function Li(a, t = Date.now()) {
  if (!a) return "—";
  const e = Date.parse(a);
  if (!Number.isFinite(e)) return "—";
  const n = Math.max(0, Math.floor((t - e) / 1e3));
  if (n < 60) return "agora";
  const o = Math.floor(n / 60);
  if (o < 60) return `há ${o} min`;
  const r = Math.floor(o / 60);
  if (r < 24) return `há ${r} h`;
  const c = Math.floor(r / 24);
  return c === 1 ? "há 1 dia" : `há ${c} dias`;
}
function mo(a) {
  const t = {};
  for (const e of a || []) {
    if (!e || typeof e != "object") continue;
    const n = rr(e.session_id);
    if (!n || n === bt) continue;
    const o = Aa(n);
    if (!o) continue;
    t[o] || (t[o] = { cost30dUsd: 0, requests30d: 0, lastUsedAt: null });
    const r = t[o];
    r.requests30d += 1;
    const c = e.actual_cost ?? e.total_cost, s = typeof c == "number" && Number.isFinite(c) && c > 0 ? c : 0;
    if (r.cost30dUsd += s, typeof e.created_at == "string" && e.created_at.trim()) {
      const u = Date.parse(e.created_at), l = r.lastUsedAt ? Date.parse(r.lastUsedAt) : NaN;
      Number.isFinite(u) && (!Number.isFinite(l) || u > l) && (r.lastUsedAt = e.created_at);
    }
  }
  return t;
}
function Fi(a, t) {
  if (!t || typeof t != "object")
    return { cost30dUsd: 0, requests30d: 0, lastUsedAt: null };
  const e = /* @__PURE__ */ new Set(), n = Aa(a.key), o = Aa(a.name);
  a.key && e.add(a.key), n && e.add(n), o && e.add(o);
  for (const r of [n, o])
    r && (r.startsWith("orgfy-") && e.add(r.slice(6)), r.startsWith("agent-") && e.add(r.slice(6)));
  for (const r of e) {
    const c = t[r];
    if (c) return c;
  }
  for (const [r, c] of Object.entries(t)) {
    const s = Aa(r);
    if (s && e.has(s)) return c;
  }
  return { cost30dUsd: 0, requests30d: 0, lastUsedAt: null };
}
function Sa(a) {
  var t, e;
  try {
    const n = ((e = (t = a == null ? void 0 : a.agents) == null ? void 0 : t.snapshot) == null ? void 0 : e.call(t)) || {}, o = new Set(
      Array.isArray(n.running) ? n.running.map((s) => String((s == null ? void 0 : s.key) || "")) : []
    ), r = /* @__PURE__ */ new Set(), c = [];
    for (const s of [n.agents, n.running])
      if (Array.isArray(s))
        for (const u of s) {
          const l = String((u == null ? void 0 : u.key) || "").trim();
          if (!l || r.has(l)) continue;
          r.add(l);
          const i = u != null && u.config && typeof u.config == "object" ? u.config : {}, m = String((u == null ? void 0 : u.name) || (i == null ? void 0 : i.name) || l).trim() || l, d = typeof (u == null ? void 0 : u.picture) == "string" && u.picture.trim() ? u.picture.trim() : void 0;
          c.push({
            key: l,
            pubkey: typeof (u == null ? void 0 : u.pubkey) == "string" ? u.pubkey : void 0,
            name: m,
            picture: d,
            running: o.has(l) || (u == null ? void 0 : u.status) === "running",
            provider: String((i == null ? void 0 : i.provider) || "padrão"),
            model: String((i == null ? void 0 : i.model) || "padrão"),
            harness: String((i == null ? void 0 : i.harness) || "goose"),
            config: i
          });
        }
    return c.sort((s, u) => s.running !== u.running ? s.running ? -1 : 1 : s.name.localeCompare(u.name, "pt-BR"));
  } catch {
    return [];
  }
}
function Ii(a, t) {
  const e = a.react, n = e.createElement, o = Mi(a);
  return function({
    models: c,
    disabledModels: s,
    modelTests: u,
    onNotify: l,
    vipPolicy: i,
    onToggleVipAgent: m,
    onFailoverAgent: d,
    agentUsageBySlug: f,
    renderModelMark: p,
    hostUI: g,
    nowMs: C
  }) {
    const [_, O] = e.useState(() => Sa(a)), [x, y] = e.useState(""), [h, M] = e.useState(!1), [k, v] = e.useState(null), [b, A] = e.useState({}), [S, L] = e.useState(null), [B, G] = e.useState(null), [E, T] = e.useState(!1), R = e.useCallback(() => {
      O(Sa(a));
    }, []);
    e.useEffect(() => {
      R();
      const Q = a == null ? void 0 : a.agents;
      if (typeof (Q == null ? void 0 : Q.subscribe) == "function")
        try {
          const D = Q.subscribe(() => {
            R();
          });
          return () => {
            typeof D == "function" && D();
          };
        } catch {
        }
    }, [R]), e.useEffect(() => {
      let Q = !0;
      return _t(a).then((D) => {
        if (!Q) return;
        const ke = Ct(), Se = Mt({
          catalogModels: c,
          groups: t,
          usageByModel: D.byModel,
          usageSampleSize: D.sampleSize,
          liveProbes: u,
          disabledModels: s,
          tier: "tier2_balanced",
          policy: ke
        }), U = Se.bestByTier.tier2_balanced || Se.bestByTier.geral;
        U != null && U.model && (U != null && U.group) && L({ model: U.model, group: U.group });
      }).catch(() => {
      }), () => {
        Q = !1;
      };
    }, [c, s, u]);
    const q = f ?? {}, K = e.useMemo(() => {
      const Q = new Set(s || []), D = (c || []).filter((ke) => (ke == null ? void 0 : ke.id) && !Q.has(ke.id)).map((ke) => ({
        id: String(ke.id),
        group: String(ke.primaryGroup || Array.isArray(ke.groups) && ke.groups[0] || "nexusmind_openai")
      }));
      return D.length > 0 ? D : Object.values(t || {}).map((ke) => ({ id: ke.defaultModel, group: ke.id }));
    }, [c, s]), oe = e.useMemo(() => _.map((Q) => {
      const D = Fi(Q, q), ke = D.cost30dUsd > 0 || D.requests30d > 0 || !!D.lastUsedAt;
      return { agent: Q, usage: D, hasUsage: ke };
    }).sort((Q, D) => D.usage.cost30dUsd !== Q.usage.cost30dUsd ? D.usage.cost30dUsd - Q.usage.cost30dUsd : D.usage.requests30d !== Q.usage.requests30d ? D.usage.requests30d - Q.usage.requests30d : Q.agent.running !== D.agent.running ? Q.agent.running ? -1 : 1 : Q.agent.name.localeCompare(D.agent.name, "pt-BR")), [_, q]), F = e.useMemo(() => {
      const Q = x.trim().toLowerCase();
      return oe.filter(({ agent: D }) => !(h && !Ya(D.model) || Q && !D.name.toLowerCase().includes(Q) && !D.model.toLowerCase().includes(Q) && !D.provider.toLowerCase().includes(Q)));
    }, [oe, x, h]), ee = e.useMemo(
      () => F.filter((Q) => Q.hasUsage),
      [F]
    ), P = e.useMemo(
      () => F.filter((Q) => !Q.hasUsage),
      [F]
    ), ue = ee.length > 0, ge = ue ? ee : F, he = ue ? P : [], ve = E || x.trim().length > 0, I = e.useMemo(
      () => _.filter((Q) => Ya(Q.model)).length,
      [_]
    ), H = e.useMemo(
      () => _.filter((Q) => Q.running).length,
      [_]
    ), W = e.useMemo(
      () => oe.reduce((Q, D) => Q + D.usage.cost30dUsd, 0),
      [oe]
    ), te = [
      { id: "tier/vip-iris", group: "nexusmind_router", label: "tier/vip-iris (VIP Iris, sticky retry)" },
      { id: "tier/diretoria", group: "nexusmind_router", label: "tier/diretoria (Diretoria e Conselho)" },
      { id: "tier/frontier", group: "nexusmind_router", label: "tier/frontier (Frontier / Arquitetura)" },
      { id: "tier/reasoning", group: "nexusmind_router", label: "tier/reasoning (Raciocínio / QA)" },
      { id: "tier/code", group: "nexusmind_router", label: "tier/code (Código / Dev)" },
      { id: "tier/fast", group: "nexusmind_router", label: "tier/fast (Rápido / PO / Ops)" }
    ], j = (Q) => {
      const D = String(Q || "").toLowerCase();
      return /\biris\b/.test(D) ? "tier/vip-iris" : /(\bbento\b(?!\s*arquit)|conselho|board|\bcoo\b|\bceo\b|\bcfo\b|\bcto\b|\bcro\b|\bcpo\b|\bcgo\b|lara)/.test(D) && !/arquit/.test(D) ? "tier/diretoria" : /(arquit|teo|vera|hugo|revis|\bqa\b|segur|secur)/.test(D) ? "tier/reasoning" : /(\bpo\b|or[aá]culo|scout|cron|pesquisa|\bsol\b)/.test(D) ? "tier/fast" : "tier/code";
    }, ce = (Q) => {
      const D = String(Q || "").toLowerCase();
      if (D.startsWith("tier/")) return "nexusmind_router";
      const ke = K.find((Se) => Se.id === Q);
      return ke ? ke.group : D.includes("grok") ? "nexusmind_grok" : D.includes("gemini") || D.includes("thinking") ? "nexusmind_antigravity" : D.includes("claude") ? "nexusmind_anthropic" : "nexusmind_openai";
    }, [Y, ie] = e.useState(!1), N = async () => {
      const Q = a == null ? void 0 : a.agents;
      if (typeof (Q == null ? void 0 : Q.save) != "function") {
        l({ type: "error", text: "API ctx.agents.save() indisponível neste runtime." });
        return;
      }
      ie(!0);
      let D = 0;
      try {
        const ke = Sa(a);
        for (const Se of ke) {
          const U = j(Se.name);
          if (Se.provider.toLowerCase() === "nexusmind_router" && Se.model.toLowerCase() === U) continue;
          const re = {
            ...Se.config && typeof Se.config == "object" ? Se.config : {},
            provider: "nexusmind_router",
            model: U
          };
          try {
            await Q.save(Se.key, { config: re }), D += 1;
          } catch {
          }
        }
        R(), l({
          type: "success",
          text: D > 0 ? `${D} agente(s) migrado(s) para nexusmind_router / tier/* com sucesso.` : "Todos os agentes já estão padronizados no Roteador Local (tier/*)."
        });
      } finally {
        ie(!1);
      }
    }, se = async (Q, D, ke) => {
      var z, re;
      const Se = a == null ? void 0 : a.agents;
      if (typeof (Se == null ? void 0 : Se.save) != "function") {
        l({ type: "error", text: "API ctx.agents.save() indisponível neste runtime." });
        return;
      }
      const U = ke || ce(D);
      v(Q.key);
      try {
        const w = Sa(a).find((ae) => ae.key === Q.key) || Q, X = {
          ...w.config && typeof w.config == "object" ? w.config : {},
          provider: U,
          model: D
        };
        await Se.save(Q.key, { config: X }), R(), l({
          type: "success",
          text: `${Q.name} atualizado para ${D} (${U.replace("nexusmind_", "")}).`
        });
        try {
          (re = (z = a == null ? void 0 : a.notifications) == null ? void 0 : z.notify) == null || re.call(z, {
            title: "NexusMind Gateway",
            body: `${Q.name} → ${D}`
          });
        } catch {
        }
      } catch (w) {
        l({
          type: "error",
          text: `Falha ao atualizar ${Q.name}: ${(w == null ? void 0 : w.message) || w}`
        });
      } finally {
        v(null);
      }
    }, xe = () => {
      var Q, D;
      try {
        (D = (Q = a == null ? void 0 : a.navigation) == null ? void 0 : Q.open) == null || D.call(Q, {
          version: 1,
          kind: "page",
          pluginId: "digital.cortexx.orgfy",
          pageId: "orgfy"
        });
      } catch {
      }
    }, Te = (Q) => {
      const { agent: D, usage: ke } = Q, Se = k === D.key, U = Ya(D.model), z = b[D.key] ?? D.model, re = !!(z && z !== D.model), w = !!(i && Nt(D.name, i)), X = !!(S && !w && D.model !== S.model), ae = typeof p == "function" ? p(D.model, D.provider) : ca(e, {
        model: D.model,
        groupId: D.provider,
        size: 16,
        hostUI: g
      });
      return n(
        "tr",
        { key: D.key, "data-agent-row": D.key },
        // Agente: avatar direto sem caixa/fundo/borda/border-radius + nome + estado LED
        n(
          "td",
          null,
          n(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "10px", minWidth: 0 } },
            D.picture ? n("img", {
              src: D.picture,
              alt: D.name,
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
              Ei(D.name)
            ),
            n(
              "div",
              { style: { minWidth: 0 } },
              n(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "6px" } },
                n("span", { style: { fontWeight: 600, color: "var(--text-primary, var(--nm-fg))" } }, D.name),
                w && n("span", { className: "nm-pill", "data-tone": "warn", style: { fontSize: "10px", padding: "1px 6px" } }, "VIP")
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
                  "data-agent-led": D.running ? "online" : "inactive",
                  style: {
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    backgroundColor: D.running ? "var(--nm-ok)" : "var(--nm-muted)",
                    flexShrink: 0
                  }
                }),
                D.running ? "Online" : "Inativo"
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
            ae ? n("span", { "data-agent-model-mark": "true", style: { display: "inline-flex", alignItems: "center" } }, ae) : null,
            n("span", null, D.model),
            U && n(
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
            "data-agent-spend": D.key,
            style: {
              fontSize: "12.5px",
              fontWeight: ke.cost30dUsd > 0 ? 600 : 400,
              color: ke.cost30dUsd > 0 ? "var(--text-primary, var(--nm-fg))" : "var(--text-tertiary, var(--nm-muted))",
              whiteSpace: "nowrap"
            }
          },
          uo(ke.cost30dUsd)
        ),
        // Requisições 30 d
        n(
          "td",
          {
            className: "nm-num",
            "data-agent-requests": D.key,
            style: {
              fontSize: "12.5px",
              color: ke.requests30d > 0 ? "var(--text-secondary, var(--nm-fg-secondary))" : "var(--text-tertiary, var(--nm-muted))",
              whiteSpace: "nowrap"
            }
          },
          Pi(ke.requests30d)
        ),
        // Último uso relativo
        n(
          "td",
          {
            className: "nm-num",
            "data-agent-last-used": D.key,
            style: {
              fontSize: "12px",
              color: "var(--text-secondary, var(--nm-muted))",
              whiteSpace: "nowrap"
            }
          },
          Li(ke.lastUsedAt, C)
        ),
        // Select para trocar modelo
        n(
          "td",
          null,
          n(
            "select",
            {
              className: "nm-select",
              "data-agent-model-select": D.key,
              "aria-label": `Modelo de ${D.name}`,
              value: z,
              onChange: (J) => A((le) => ({ ...le, [D.key]: J.target.value })),
              style: { fontSize: "12px", maxWidth: "200px" }
            },
            !te.some((J) => J.id === D.model) && !K.some((J) => J.id === D.model) && n("option", { key: "__current", value: D.model }, D.model),
            n(
              "optgroup",
              { key: "__tiers", label: "Roteador local (auto-fallback)" },
              te.map(
                (J) => n("option", { key: J.id, value: J.id }, J.label)
              )
            ),
            n(
              "optgroup",
              { key: "__models", label: "Modelos diretos (catálogo)" },
              K.slice(0, 80).map(
                (J) => n(
                  "option",
                  { key: J.id, value: J.id },
                  `${J.id} (${J.group.replace("nexusmind_", "")})`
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
            { className: "nm-icon-action-bar", "data-agent-actions": D.key },
            re && n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                "data-agent-save": D.key,
                onClick: () => se(D, z),
                disabled: Se,
                style: { padding: "4px 10px", fontSize: "11.5px" }
              },
              Se ? "Salvando..." : "Salvar"
            ),
            nt(e, {
              kind: "test",
              "aria-label": `Atividade de ${D.name}`,
              title: `Atividade — ver histórico de ${D.name}`,
              hostUI: g,
              onClick: () => {
                G({
                  agentKey: D.key,
                  pubkey: D.pubkey,
                  name: D.name,
                  opening: Date.now()
                });
              },
              dataAttrs: {
                "data-agent-action": "activity",
                "data-agent-key": D.key
              }
            }),
            m && i && nt(e, {
              kind: "vip",
              "aria-label": w ? `Remover proteção VIP de ${D.name}` : `Proteger ${D.name} como VIP`,
              title: w ? "VIP ativo — protegido contra troca automática" : "Proteger como agente VIP",
              active: w,
              hostUI: g,
              onClick: () => m(D.name),
              dataAttrs: {
                "data-agent-action": "vip",
                "data-agent-key": D.key
              }
            }),
            d && nt(e, {
              kind: "power",
              "aria-label": `Failover de ${D.name}`,
              title: `Failover — trocar modelo de ${D.name} respeitando isolamento VIP`,
              disabled: Se,
              busy: Se,
              hostUI: g,
              onClick: async () => {
                v(D.key);
                try {
                  await d(D.key), R();
                } finally {
                  v(null);
                }
              },
              dataAttrs: {
                "data-agent-action": "failover",
                "data-agent-key": D.key
              }
            }),
            X && nt(e, {
              kind: "qualify",
              "aria-label": `Usar modelo #1 em ${D.name}`,
              title: `Usar #1 (${S.model})`,
              disabled: Se,
              busy: Se,
              hostUI: g,
              onClick: () => se(D, S.model, S.group),
              dataAttrs: {
                "data-agent-action": "use-top1",
                "data-agent-key": D.key
              }
            })
          )
        )
      );
    }, Fe = [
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
      n("style", { "data-nm-agents-icon-actions": "true" }, dr),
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
            n("strong", { style: { color: "var(--text-primary, var(--nm-fg))" } }, `${_.length}`)
          ),
          n(
            "span",
            { className: "nm-pill", "data-tone": "ok" },
            `${H} online`
          ),
          W > 0 ? n(
            "span",
            { className: "nm-num", style: { color: "var(--text-secondary, var(--nm-fg-secondary))" } },
            "Gasto 30 d: ",
            n("strong", { style: { color: "var(--text-primary, var(--nm-fg))" } }, uo(W))
          ) : _.length > 0 && n(
            "span",
            { "data-agents-empty-usage": "true", style: { color: "var(--text-secondary, var(--nm-muted))" } },
            "Sem uso nos últimos 30 dias"
          ),
          I > 0 && n(
            "span",
            { className: "nm-pill", "data-tone": "warn" },
            `${I} usando :free`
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
            value: x,
            onChange: (Q) => y(Q.target.value),
            style: { width: "185px", fontSize: "12px" }
          }),
          I > 0 && n(
            "label",
            {
              style: {
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "11.5px",
                color: h ? "var(--nm-warn)" : "var(--nm-muted)",
                cursor: "pointer"
              }
            },
            n("input", {
              type: "checkbox",
              className: "nm-check",
              checked: h,
              onChange: (Q) => M(!!Q.target.checked)
            }),
            "Só :free"
          ),
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "primary",
              disabled: Y,
              onClick: N,
              title: "Padroniza todos os agentes no Roteador Local (nexusmind_router / tier/*)",
              style: { padding: "5px 10px", fontSize: "12px" }
            },
            Y ? "Aplicando tiers..." : "Aplicar tiers em todos"
          ),
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              onClick: R,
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
              onClick: xe,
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
              Fe.map((Q) => n("th", { key: Q }, Q))
            )
          ),
          n(
            "tbody",
            null,
            ge.length === 0 ? n(
              "tr",
              null,
              n(
                "td",
                { colSpan: Fe.length, style: { padding: "24px", textAlign: "center", color: "var(--nm-muted)" } },
                _.length === 0 ? "Nenhum agente retornado por ctx.agents.snapshot()." : "Nenhum agente corresponde ao filtro atual."
              )
            ) : ge.map(Te)
          )
        ),
        // 3. Agentes sem uso nos últimos 30 dias (recolhido por padrão)
        he.length > 0 && n(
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
              "aria-expanded": ve ? "true" : "false",
              onClick: () => T((Q) => !Q),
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
              `Sem uso nos últimos 30 dias (${he.length})`
            ),
            n(
              "span",
              { style: { color: "var(--affordance-accent-prominent, var(--nm-primary-text))", fontWeight: 600 } },
              ve ? "Ocultar" : "Mostrar"
            )
          ),
          ve && n(
            "table",
            { className: "nm-table", "data-agents-unused-table": "true" },
            n("tbody", null, he.map(Te))
          )
        )
      ),
      n(o, {
        target: B,
        onClose: () => G(null)
      })
    );
  };
}
function Oi(a) {
  const t = a.errorCause || a.reason || "", e = Ba(t, a.httpStatus), n = a.errorCause ? a.errorCause : Yo(a.errorKind, a.reason, e);
  return a.errorKind !== "unknown" && a.errorKind !== "ok" ? {
    badge: e ? `HTTP ${e} · ${a.errorKind}` : a.errorKind,
    detail: n
  } : e ? {
    badge: `HTTP ${e}`,
    detail: n
  } : /manual/i.test(t) ? {
    badge: "manual",
    detail: n
  } : {
    badge: "erro",
    detail: n
  };
}
const po = {
  enabled: !0,
  wakeOnFailover: !0,
  notifyOnFailover: !0,
  benchIntervalMin: 30,
  pollIntervalSec: 12
}, fo = {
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
}, mr = "nexusmind_quarantine_v1", pr = "nexusmind_failover_log_v1", fr = "nexusmind_autopilot_cfg_v1", $i = "/Users/heltonfraga/.buzz/.scratch/nexusmind-failover-log.json";
function wa() {
  var a, t;
  try {
    const e = (t = (a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : a.getItem) == null ? void 0 : t.call(a, fr);
    if (!e) return { ...po };
    const n = JSON.parse(e);
    return {
      enabled: (n == null ? void 0 : n.enabled) !== !1,
      wakeOnFailover: (n == null ? void 0 : n.wakeOnFailover) !== !1,
      notifyOnFailover: (n == null ? void 0 : n.notifyOnFailover) !== !1,
      benchIntervalMin: Math.max(5, Math.min(240, Number((n == null ? void 0 : n.benchIntervalMin) || 30))),
      pollIntervalSec: Math.max(5, Math.min(120, Number((n == null ? void 0 : n.pollIntervalSec) || 12)))
    };
  } catch {
    return { ...po };
  }
}
function Bi(a) {
  var t, e;
  try {
    (e = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.setItem) == null || e.call(t, fr, JSON.stringify(a));
  } catch {
  }
}
function mt(a = Date.now()) {
  var t, e;
  try {
    const n = (e = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.getItem) == null ? void 0 : e.call(t, mr);
    if (!n) return {};
    const o = JSON.parse(n);
    if (!o || typeof o != "object") return {};
    const r = {};
    for (const [c, s] of Object.entries(o)) {
      const u = Date.parse((s == null ? void 0 : s.expiresAt) || "");
      Number.isFinite(u) && u > a && (r[c] = s);
    }
    return r;
  } catch {
    return {};
  }
}
function fn(a) {
  var t, e;
  try {
    (e = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.setItem) == null || e.call(t, mr, JSON.stringify(a));
  } catch {
  }
}
function Di(a, t, e, n, o, r = Date.now()) {
  const c = qt(e, n), s = fo[c] || fo.unknown, u = mt(r), l = u[a], i = {
    model: a,
    group: t,
    reason: String(e || c).slice(0, 180),
    errorKind: c,
    quarantinedAt: new Date(r).toISOString(),
    expiresAt: new Date(r + s).toISOString(),
    hitCount: ((l == null ? void 0 : l.hitCount) || 0) + 1,
    lastAgent: o || (l == null ? void 0 : l.lastAgent)
  };
  return u[a] = i, fn(u), i;
}
function go(a) {
  if (!a)
    return fn({}), {};
  const t = mt();
  return delete t[a], fn(t), t;
}
function sa() {
  var a, t;
  try {
    const e = (t = (a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : a.getItem) == null ? void 0 : t.call(a, pr);
    if (!e) return [];
    const n = JSON.parse(e);
    return Array.isArray(n) ? n : [];
  } catch {
    return [];
  }
}
async function yo(a, t) {
  var r, c;
  const e = sa(), n = [t, ...e].slice(0, 60);
  try {
    (c = (r = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : r.setItem) == null || c.call(r, pr, JSON.stringify(n));
  } catch {
  }
  const o = a == null ? void 0 : a.host;
  if (typeof (o == null ? void 0 : o.writeFile) == "function")
    try {
      await o.writeFile(
        $i,
        JSON.stringify({ updatedAt: (/* @__PURE__ */ new Date()).toISOString(), events: n }, null, 2)
      );
    } catch {
    }
  return n;
}
function Ri(a) {
  var g, C, _, O, x;
  const t = a.vipPolicy || wt(), e = a.qualityBench || Ut(), n = a.quarantines || mt(), o = a.disabledModels || [], r = Nt(a.agentName, t), c = String(a.currentModel || "").trim().toLowerCase(), s = (y) => !!n[y], u = (y) => {
    const h = e[y];
    return !!(h && !h.online);
  };
  if (r) {
    const h = Array.from(
      /* @__PURE__ */ new Set([...t.vipFallbackChain || [], ...t.vipModels || []])
    ).filter((b) => {
      if (!b || je(b) || b.toLowerCase() === c) return !1;
      const A = Qe(b, a.groups);
      return !(Rt(b, A == null ? void 0 : A.id, t, o) === "blocked" || s(b) || u(b));
    }), M = (b) => b.sort((A, S) => {
      const L = e[A], B = e[S], G = (L != null && L.toolCallOk ? 50 : 0) + ((L == null ? void 0 : L.qualityScore) ?? 0);
      return (B != null && B.toolCallOk ? 50 : 0) + ((B == null ? void 0 : B.qualityScore) ?? 0) - G;
    }), k = h.filter((b) => !rt(b));
    if (k.length > 0) {
      M(k);
      const b = k[0], A = Qe(b, a.groups);
      return {
        ok: !0,
        isVip: !0,
        model: b,
        group: (A == null ? void 0 : A.id) || "nexusmind_anthropic",
        score: ((g = e[b]) == null ? void 0 : g.qualityScore) ?? 95,
        reason: `Failover VIP pago para ${a.agentName}: ${b} (${(A == null ? void 0 : A.id) || "vip"}).`
      };
    }
    const v = (((C = a.rankingSnapshot) == null ? void 0 : C.models) || []).filter((b) => {
      var G;
      const A = String((b == null ? void 0 : b.model) || "").trim();
      if (!A || A.toLowerCase() === c || je(A) || rt(A) || b.isDisabled || b.online === !1 || s(A) || u(A)) return !1;
      const S = b.group || ((G = Qe(A, a.groups)) == null ? void 0 : G.id);
      if (Rt(A, S, t, o) === "blocked") return !1;
      const L = e[A];
      return !!(b.evalApproved === !0 || b.toolCallOk === !0 || L && L.online && L.toolCallOk === !0);
    }).sort((b, A) => (A.score || 0) - (b.score || 0));
    if (v.length > 0) {
      const b = v[0];
      return {
        ok: !0,
        isVip: !0,
        model: b.model,
        group: b.group || ((_ = Qe(b.model, a.groups)) == null ? void 0 : _.id) || "nexusmind_openai",
        score: b.score ?? 90,
        reason: `Failover VIP (pago alternativo) para ${a.agentName}: ${b.model}.`
      };
    }
    if (h.length > 0) {
      M(h);
      const b = h[0], A = Qe(b, a.groups);
      return {
        ok: !0,
        isVip: !0,
        model: b,
        group: (A == null ? void 0 : A.id) || "nexusmind_openai",
        score: ((O = e[b]) == null ? void 0 : O.qualityScore) ?? 70,
        reason: `Failover VIP de contingência (0 pagos disponíveis) para ${a.agentName}: ${b}.`
      };
    }
    return {
      ok: !1,
      isVip: !0,
      model: null,
      group: null,
      score: null,
      reason: `Nenhum modelo VIP pago saudável disponível para ${a.agentName} (proteção anti-downgrade ativa).`
    };
  }
  const l = [], i = /* @__PURE__ */ new Set(), m = (y, h, M, k) => {
    var E;
    const v = String(y || "").trim();
    if (!v || i.has(v.toLowerCase()) || v.toLowerCase() === c || je(v)) return;
    i.add(v.toLowerCase());
    const b = h || ((E = Qe(v, a.groups)) == null ? void 0 : E.id) || "nexusmind_openai";
    if (Rt(v, b, t, o) !== "auto" || s(v) || u(v)) return;
    const S = e[v], L = !!(k === !0 || S && S.online && S.toolCallOk === !0);
    if (S && S.toolCallOk === !1) return;
    const B = L ? 40 : 0, G = S ? S.qualityScore * 0.65 + M * 0.35 : M;
    l.push({
      model: v,
      group: b,
      score: Number((G + B).toFixed(1)),
      toolCallOk: S ? S.toolCallOk : L ? !0 : null,
      evalApproved: L
    });
  };
  for (const y of ((x = a.rankingSnapshot) == null ? void 0 : x.models) || [])
    y.isDisabled || y.online === !1 || m(y.model, y.group, y.score, !!(y.evalApproved ?? y.toolCallOk));
  const d = l.some((y) => y.evalApproved);
  if (!d)
    for (const y of Object.values(a.groups))
      y != null && y.defaultModel && m(y.defaultModel, y.id, 65, !1);
  const f = d ? l.filter((y) => y.evalApproved) : l;
  f.sort((y, h) => y.evalApproved !== h.evalApproved ? y.evalApproved ? -1 : 1 : y.toolCallOk === !0 != (h.toolCallOk === !0) ? y.toolCallOk === !0 ? -1 : 1 : h.score - y.score);
  const p = f[0];
  return p ? {
    ok: !0,
    isVip: !1,
    model: p.model,
    group: p.group,
    score: p.score,
    reason: `Failover Eval-First para ${a.agentName}: ${p.model} (${p.group}, score ${p.score}${p.evalApproved ? " · Eval ✓" : ""}).`
  } : {
    ok: !1,
    isVip: !1,
    model: null,
    group: null,
    score: null,
    reason: `Nenhum modelo 'auto' aprovado no Eval e fora de quarentena disponível para ${a.agentName}.`
  };
}
async function qi(a, t, e, n, o) {
  if (!n.ok || !n.model) return n;
  const r = a == null ? void 0 : a.decisions;
  if (typeof (r == null ? void 0 : r.decide) != "function") return n;
  const c = ((o == null ? void 0 : o.models) || []).filter((s) => !s.isDisabled && s.online !== !1 && (s.evalApproved === !0 || s.toolCallOk === !0)).filter((s) => e ? s.accessMode !== "blocked" : s.accessMode === "auto" || !s.autoAssignBlocked).slice(0, 3);
  if (c.length < 2) return n;
  try {
    const s = await r.decide({
      question: `Entre estes modelos já aprovados no Eval, qual escolher para o failover do agente ${t} (${e ? "VIP/Estratégico" : "Execução"})?`,
      options: c.map((i) => `${i.model} (${i.group}, evalScore=${i.score}, lat=${i.pingLatencyMs ?? "?"}ms)`)
    }), u = String((s == null ? void 0 : s.choice) || (s == null ? void 0 : s.decision) || (s == null ? void 0 : s.option) || "").toLowerCase(), l = c.find((i) => u.includes(String(i.model || "").toLowerCase()));
    if (l && l.model !== n.model)
      return {
        ...n,
        model: l.model,
        group: l.group,
        score: l.score,
        reason: `${n.reason} [Decision API → ${l.model}]`
      };
  } catch {
  }
  return n;
}
async function Na(a, t, e) {
  var M, k, v, b, A;
  const n = a == null ? void 0 : a.agents, o = ((M = n == null ? void 0 : n.snapshot) == null ? void 0 : M.call(n)) || {}, r = [...o.running || [], ...o.agents || []], c = String(e.agentKeyOrName || "").trim().toLowerCase(), s = r.find(
    (S) => String((S == null ? void 0 : S.key) || "").toLowerCase() === c || String((S == null ? void 0 : S.name) || "").toLowerCase() === c || String((S == null ? void 0 : S.name) || "").toLowerCase().includes(c)
  ), u = (s == null ? void 0 : s.name) || e.agentKeyOrName, l = (s == null ? void 0 : s.key) || e.agentKeyOrName, i = ((k = s == null ? void 0 : s.config) == null ? void 0 : k.model) || null, m = ((v = s == null ? void 0 : s.config) == null ? void 0 : v.provider) || ((b = Qe(i || "", t)) == null ? void 0 : b.id) || "nexusmind_openai", d = e.vipPolicy || wt(), f = Nt(u, d), p = Ba(e.errorText, e.httpStatus), g = e.errorText ? qt(e.errorText, p) : "unknown", C = Yo(
    g,
    e.errorText || "Failover acionado manualmente",
    p
  );
  if (String(m).toLowerCase() === "nexusmind_router" || String(i || "").toLowerCase().startsWith("tier/")) {
    const S = {
      id: `fo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      agentKey: l,
      agentName: u,
      isVip: f,
      fromModel: i,
      toModel: i,
      toGroup: "nexusmind_router",
      reason: e.errorText || "Roteador local ativo",
      httpStatus: p,
      errorKind: g,
      errorCause: C,
      trigger: e.trigger,
      applied: !1,
      wokeAgent: !1,
      note: `${u} já está protegido pelo Roteador Local (nexusmind_router/${i}); failover tratado in-flight.`
    };
    return await yo(a, S), S;
  }
  i && e.errorText && Di(i, m, e.errorText, e.httpStatus, u);
  let _ = Ri({
    agentName: u,
    currentModel: i,
    rankingSnapshot: e.rankingSnapshot,
    vipPolicy: d,
    qualityBench: e.qualityBench,
    disabledModels: e.disabledModels,
    groups: t
  });
  _ = await qi(a, u, f, _, e.rankingSnapshot);
  let O = !1, x = !1, y = _.reason;
  if (_.ok && _.model && s && typeof (n == null ? void 0 : n.save) == "function")
    try {
      const S = {
        ...s.config && typeof s.config == "object" ? s.config : {},
        model: _.model,
        provider: _.group || "nexusmind_openai"
      };
      if (await n.save(s.key, { config: S }), O = !0, e.wakeAfter && typeof (n == null ? void 0 : n.wake) == "function")
        try {
          await n.wake(s.key), x = !0;
        } catch {
        }
      if (e.notify && typeof ((A = a == null ? void 0 : a.notifications) == null ? void 0 : A.send) == "function")
        try {
          a.notifications.send({
            title: f ? `Failover VIP · ${u}` : `Failover Automático · ${u}`,
            body: `${i || "anterior"} → ${_.model} (${g})`
          });
        } catch {
        }
    } catch (S) {
      y = `Falha ao salvar agente: ${(S == null ? void 0 : S.message) || S}`;
    }
  else s || (y = `Agente '${e.agentKeyOrName}' não encontrado no Buzz.`);
  const h = {
    id: `fo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    agentKey: l,
    agentName: u,
    isVip: f,
    fromModel: i,
    toModel: _.model,
    toGroup: _.group,
    reason: e.errorText || "Failover acionado manualmente",
    httpStatus: p,
    errorKind: g,
    errorCause: C,
    trigger: e.trigger,
    applied: O,
    wokeAgent: x,
    note: y
  };
  await yo(a, h);
  try {
    const S = globalThis;
    typeof (S == null ? void 0 : S.dispatchEvent) == "function" && typeof (S == null ? void 0 : S.CustomEvent) == "function" && S.dispatchEvent(new S.CustomEvent("nexusmind.failover.completed", { detail: h }));
  } catch {
  }
  return h;
}
function Ui(a) {
  var u, l, i, m, d;
  const t = [], e = (l = (u = a == null ? void 0 : a.relay) == null ? void 0 : u.snapshot) == null ? void 0 : l.call(u), n = (i = e == null ? void 0 : e.session) == null ? void 0 : i.agentActivity;
  if (!n || typeof n != "object") return t;
  const o = ((d = (m = a == null ? void 0 : a.agents) == null ? void 0 : m.snapshot) == null ? void 0 : d.call(m)) || {}, r = [...o.running || [], ...o.agents || []], c = /* @__PURE__ */ new Map();
  for (const f of r)
    f != null && f.pubkey && c.set(String(f.pubkey).toLowerCase(), f), f != null && f.key && c.set(String(f.key).toLowerCase(), f);
  const s = n instanceof Map ? Array.from(n.entries()) : Object.entries(n);
  for (const [f, p] of s) {
    const g = Array.isArray(p) ? p : p && typeof p == "object" ? [p] : [];
    for (const C of g) {
      const _ = String((C == null ? void 0 : C.error) || (C == null ? void 0 : C.statusText) || (C == null ? void 0 : C.message) || "");
      if (!((C == null ? void 0 : C.status) === "error" || /ran into this error|weekly limit|malformed_function_call|stream ended|resource not found \(404\)|http 429|50[234]/i.test(_)) || !_) continue;
      const x = qt(_);
      if (x === "ok" || x === "unknown") continue;
      const y = String((C == null ? void 0 : C.agentPubkey) || (C == null ? void 0 : C.pubkey) || f || "").toLowerCase(), h = c.get(y), M = (h == null ? void 0 : h.key) || f, k = (h == null ? void 0 : h.name) || (C == null ? void 0 : C.agentName) || f, v = String((C == null ? void 0 : C.turnId) || (C == null ? void 0 : C.id) || (C == null ? void 0 : C.updatedAt) || ""), b = `${M}:${x}:${v || _.slice(0, 48)}`;
      t.push({
        agentKey: M,
        agentName: k,
        errorText: _.slice(0, 220),
        errorKind: x,
        signature: b
      });
    }
  }
  return t;
}
function ji(a) {
  const t = Date.parse(a) - Date.now();
  if (!Number.isFinite(t) || t <= 0) return "expirando";
  const e = Math.ceil(t / 6e4);
  return e >= 60 ? `${Math.floor(e / 60)}h ${e % 60}m` : `${e}m`;
}
function Gi(a) {
  try {
    return new Date(a).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  } catch {
    return a;
  }
}
function gn(a) {
  const t = String(a || "").trim();
  if (!t) return !1;
  const e = t.toLowerCase();
  return e !== "padrão" && e !== "padrao" && e !== "default" && e !== "none" && e !== "null";
}
function gt(a) {
  return String(a || "").trim().toLowerCase();
}
function Ca(a) {
  const t = /* @__PURE__ */ new Set(), e = [];
  for (const n of a) {
    if (!gn(n)) continue;
    const o = n.trim(), r = o.toLowerCase();
    t.has(r) || (t.add(r), e.push(o));
  }
  return e;
}
function Ki(a, t) {
  const e = a.react, n = e.createElement;
  return function({
    models: r,
    disabledModels: c,
    vipPolicy: s,
    onUpdateVipPolicy: u,
    autopilotCfg: l,
    onUpdateAutopilotCfg: i,
    quarantines: m,
    onRefreshQuarantines: d,
    qualityBench: f,
    onUpdateQualityBench: p,
    failoverLog: g,
    onRefreshFailoverLog: C,
    rankingSnapshot: _,
    onNotify: O
  }) {
    const [x, y] = e.useState(!1), [h, M] = e.useState(null), [k, v] = e.useState(""), [b, A] = e.useState(null), [S, L] = e.useState("all"), [B, G] = e.useState(null), [E, T] = e.useState(null), [R, q] = e.useState(
      () => (s.vipFallbackChain || []).join(", ")
    ), [K, oe] = e.useState(
      () => (s.vipFallbackChain || []).join(", ")
    ), [F, ee] = e.useState(null), P = e.useCallback(async () => {
      const w = await Cs(a);
      if (!w) return;
      T(w);
      const X = w["tier/vip-iris"].map((J) => J.model), ae = w["tier/diretoria"].map((J) => J.model);
      X.length > 0 && q(X.join(", ")), ae.length > 0 && oe(ae.join(", "));
    }, []);
    e.useEffect(() => {
      P();
    }, [P]);
    const ue = e.useMemo(() => {
      var w, X;
      try {
        const ae = ((X = (w = a == null ? void 0 : a.agents) == null ? void 0 : w.snapshot) == null ? void 0 : X.call(w)) || {}, J = /* @__PURE__ */ new Set(), le = [];
        for (const be of [ae.running, ae.agents])
          if (Array.isArray(be))
            for (const ze of be)
              !(ze != null && ze.key) || J.has(ze.key) || (J.add(ze.key), le.push(ze));
        return le.sort((be, ze) => String(be.name || be.key).localeCompare(String(ze.name || ze.key)));
      } catch {
        return [];
      }
    }, [g.length, B]), ge = ue.filter((w) => Nt(w.name || w.key, s)), he = ue.filter((w) => !Nt(w.name || w.key, s)), ve = e.useMemo(() => {
      var X, ae;
      const w = /* @__PURE__ */ new Map();
      for (const J of r || []) {
        const le = String((J == null ? void 0 : J.id) || "").trim(), be = (J == null ? void 0 : J.primaryGroup) || (Array.isArray(J == null ? void 0 : J.groups) ? J.groups[0] : void 0);
        le && be && t[be] && w.set(le.toLowerCase(), be);
      }
      for (const J of ue) {
        const le = String(((X = J == null ? void 0 : J.config) == null ? void 0 : X.model) || "").trim(), be = String(((ae = J == null ? void 0 : J.config) == null ? void 0 : ae.provider) || "").trim();
        gn(le) && be && t[be] && !w.has(le.toLowerCase()) && w.set(le.toLowerCase(), be);
      }
      return w;
    }, [r, ue]), I = (w) => {
      if (An(w))
        return {
          id: "nexusmind_router",
          platformKey: "router",
          groupName: "Roteador Local",
          displayName: "NexusMind Local Router (4199)",
          defaultKey: "local-router",
          defaultModel: w,
          defaultCtx: 131072,
          defaultOut: 8192
        };
      const X = ve.get(w.toLowerCase());
      return X && t[X] ? t[X] : (w.includes("/") || w.toLowerCase().includes(":free")) && t.nexusmind_openai ? t.nexusmind_openai : Qe(w, t);
    }, H = e.useMemo(
      () => Ca(ge.map((w) => {
        var X;
        return String(((X = w == null ? void 0 : w.config) == null ? void 0 : X.model) || "");
      })),
      [ge]
    ), W = e.useMemo(
      () => Ca(ue.map((w) => {
        var X;
        return String(((X = w == null ? void 0 : w.config) == null ? void 0 : X.model) || "");
      })),
      [ue]
    ), te = e.useMemo(() => {
      const w = ((E == null ? void 0 : E["tier/vip-iris"]) || []).map((J) => J.model), X = ((E == null ? void 0 : E["tier/diretoria"]) || []).map((J) => J.model), ae = [...w, ...X];
      return Ca([
        ...H,
        ...ae.length > 0 ? ae : s.vipFallbackChain || [],
        ...s.vipModels || []
      ]);
    }, [H, E, s.vipModels, s.vipFallbackChain]), j = e.useMemo(
      () => new Set(te.map(gt)),
      [te]
    ), ce = e.useMemo(
      () => new Set(W.map(gt)),
      [W]
    ), Y = (w) => {
      if (!gn(w)) return null;
      const X = f[w.trim()];
      if (X) return X;
      const ae = w.trim().toLowerCase(), J = String(w.split("/").pop() || w).trim().toLowerCase();
      for (const [le, be] of Object.entries(f || {})) {
        const ze = le.toLowerCase();
        if (ze === ae || ze === J || String(le.split("/").pop() || le).toLowerCase() === J)
          return be;
      }
      return null;
    }, ie = Object.values(m || {}), N = Object.values(f || {}).sort((w, X) => w.online !== X.online ? w.online ? -1 : 1 : w.toolCallOk !== X.toolCallOk ? w.toolCallOk ? -1 : 1 : X.qualityScore - w.qualityScore), se = N.filter((w) => w.online && w.toolCallOk).length, xe = N.filter((w) => !w.online || !w.toolCallOk).length, Te = N.filter((w) => j.has(gt(w.model))).length, Fe = N.filter((w) => ce.has(gt(w.model))).length, Q = e.useMemo(() => N.filter((w) => S === "vip" ? j.has(gt(w.model)) : S === "in_use" ? ce.has(gt(w.model)) : S === "ok" ? w.online && w.toolCallOk : S === "issues" ? !w.online || !w.toolCallOk : !0), [N, S, j, ce]), D = async (w) => {
      y(!0), M(w);
      try {
        let X = [], ae = "";
        if (w === "vip_all")
          X = te, ae = "VIPs (agentes VIP + marcados + cadeia)";
        else if (w === "in_use")
          X = W, ae = "modelos em uso nos agentes";
        else {
          const me = ((_ == null ? void 0 : _.models) || []).filter((De) => De.accessMode === "auto" && !De.isDisabled).slice(0, 8).map((De) => De.model);
          X = me.length > 0 ? me : Object.values(t).filter((De) => De.id !== "nexusmind_anthropic").map((De) => De.defaultModel), ae = "Pool Auto (Top 8)";
        }
        if (X.length === 0) {
          O({ type: "info", text: `Nenhum modelo encontrado para testar em ${ae}.` });
          return;
        }
        const J = X.map((me) => ({
          model: me,
          group: I(me)
        }));
        L(w === "vip_all" ? "vip" : w === "in_use" ? "in_use" : "all"), v(`Testando 0/${J.length} (${ae})...`);
        const le = await La(a, J, (me, De, Ge) => {
          v(
            `${me}/${De} — ${Ge.model} (${Ge.online ? Ge.toolCallOk ? `TC OK (${Ge.qualityScore})` : `Sem TC (${Ge.qualityScore})` : Ge.errorKind})`
          );
        });
        p(le), await mn(a, le);
        const be = X.map((me) => le[me]).filter(Boolean), ze = be.filter((me) => me.online && me.toolCallOk).length, ye = be.filter((me) => !me.online || !me.toolCallOk).length;
        O({
          type: ye > 0 ? "info" : "success",
          text: `Bench ${ae}: ${ze}/${be.length} OK em Tool-Calling${ye > 0 ? `, ${ye} com falha` : ""}. Ranking e OrgFy sincronizados.`
        });
      } finally {
        y(!1), M(null), v("");
      }
    }, ke = async (w) => {
      A(w);
      try {
        const X = I(w), ae = await tr(a, w, X), J = { ...f || {}, [w]: ae };
        await pn(a, J), await mn(a, J), p(J), O({
          type: ae.online && ae.toolCallOk ? "success" : "error",
          text: ae.online && ae.toolCallOk ? `${w}: OK (Tool-Calling, ${ae.latencyMs} ms, ${ae.qualityScore}/100).` : `${w}: ${ae.errorMsg || ae.errorKind} (${ae.qualityScore}/100).`
        });
      } finally {
        A(null);
      }
    }, Se = async () => {
      await pn(a, {}), p({}), O({ type: "info", text: "Histórico do benchmark limpo." });
    }, U = async (w) => {
      G(w.key);
      try {
        const X = await Na(a, t, {
          agentKeyOrName: w.key,
          errorText: "Failover manual acionado no Cockpit NexusMind",
          trigger: "manual",
          rankingSnapshot: _,
          vipPolicy: s,
          qualityBench: f,
          disabledModels: c,
          wakeAfter: l.wakeOnFailover,
          notify: l.notifyOnFailover
        });
        d(), C(), O({
          type: X.applied ? "success" : "error",
          text: X.applied ? `${X.agentName}: ${X.fromModel || "anterior"} → ${X.toModel}` : X.note || `Não foi possível trocar ${X.agentName}.`
        });
      } finally {
        G(null);
      }
    }, z = async (w, X) => {
      const ae = ws(X, (J) => I(J).id);
      if (ae.length === 0) {
        O({ type: "error", text: `Informe ao menos 1 modelo para ${w}.` });
        return;
      }
      ee(w);
      try {
        const J = await Ms(a, w, ae);
        if (!J.ok) {
          O({ type: "error", text: J.message });
          return;
        }
        const le = {
          "tier/vip-iris": w === "tier/vip-iris" ? ae : (E == null ? void 0 : E["tier/vip-iris"]) || [],
          "tier/diretoria": w === "tier/diretoria" ? ae : (E == null ? void 0 : E["tier/diretoria"]) || [],
          manualTierGroups: Array.from(/* @__PURE__ */ new Set([...(E == null ? void 0 : E.manualTierGroups) || [], J.groupKey])),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        T(le);
        const be = Ca([
          ...le["tier/vip-iris"].map((ze) => ze.model),
          ...le["tier/diretoria"].map((ze) => ze.model)
        ]);
        be.length > 0 && u({ ...s, vipFallbackChain: be }), O({ type: "success", text: J.message });
      } finally {
        ee(null);
      }
    }, re = () => {
      const w = Wo(s, r);
      u(w), O({
        type: "success",
        text: "Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + modelos frontier travados para Iris e Conselho."
      });
    };
    return n(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: "14px" } },
      // 1. KPI Strip do Autopiloto
      n(
        "div",
        { className: "nm-kpi-grid" },
        n(
          "div",
          { className: "nm-kpi-card" },
          n(
            "div",
            { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
            n("span", { className: "nm-kpi-label" }, "Autopiloto failover"),
            n(
              "span",
              { className: "nm-pill", "data-tone": l.enabled ? "ok" : "warn" },
              l.enabled ? "Ativo" : "Pausado"
            )
          ),
          n("div", { className: "nm-kpi-val nm-num" }, l.enabled ? "Vigilância 24/7" : "Manual"),
          n(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `Verificação a cada ${l.pollIntervalSec}s, ${g.length} eventos`
          )
        ),
        n(
          "div",
          { className: "nm-kpi-card" },
          n("span", { className: "nm-kpi-label" }, "Escudo VIP (Iris e Conselho)"),
          n("div", { className: "nm-kpi-val nm-num" }, `${ge.length} VIP / ${he.length} pool`),
          n(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${te.length} modelos VIP (${H.length} em uso, ${s.vipModels.length} marcados)`
          )
        ),
        n(
          "div",
          { className: "nm-kpi-card" },
          n("span", { className: "nm-kpi-label" }, "Circuit breaker (quarentena)"),
          n(
            "div",
            { className: "nm-kpi-val nm-num", style: { color: ie.length > 0 ? "var(--nm-danger)" : "var(--nm-ok)" } },
            `${ie.length} isolado${ie.length === 1 ? "" : "s"}`
          ),
          n(
            "div",
            { style: { fontSize: "11px", color: "var(--nm-muted)" } },
            ie.length > 0 ? "Auto-expira após cooldown" : "Nenhum modelo em quarentena"
          )
        ),
        n(
          "div",
          { className: "nm-kpi-card" },
          n("span", { className: "nm-kpi-label" }, "Benchmark tool-calling"),
          n("div", { className: "nm-kpi-val nm-num" }, N.length > 0 ? `${se}/${N.length} OK` : "Não rodado"),
          n(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            k || (xe > 0 ? `${xe} modelo(s) com erro ou sem TC` : "Valida tool_calls, stream e latência")
          )
        )
      ),
      // 2. Controles do Autopiloto + Ações Rápidas (com escopos claros e contagens reais)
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
              checked: l.enabled,
              onChange: (w) => i({ ...l, enabled: !!w.target.checked })
            }),
            "Auto-Failover Inteligente"
          ),
          n(
            "label",
            { style: { display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11.5px", color: "var(--nm-fg-secondary)", cursor: "pointer" } },
            n("input", {
              type: "checkbox",
              className: "nm-check",
              checked: l.wakeOnFailover,
              onChange: (w) => i({ ...l, wakeOnFailover: !!w.target.checked })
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
              onChange: (w) => u({ ...s, autoProtectAnthropic: !!w.target.checked })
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
              onClick: re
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
              disabled: x || te.length === 0,
              onClick: () => D("vip_all"),
              title: `Testa todos os ${te.length} modelos VIP: modelos atuais dos agentes VIP + marcados como VIP + cadeia de fallback`
            },
            x && h === "vip_all" ? "Testando VIPs..." : `Testar VIPs (${te.length})`
          ),
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "soft",
              "data-bench-in-use": "true",
              disabled: x || W.length === 0,
              onClick: () => D("in_use"),
              title: `Testa todos os ${W.length} modelos distintos configurados nos agentes do Buzz agora`
            },
            x && h === "in_use" ? "Testando em uso..." : `Testar em Uso (${W.length})`
          ),
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: x,
              onClick: () => D("auto_top"),
              title: "Testa os 8 melhores candidatos do pool automático para workers"
            },
            x && h === "auto_top" ? "Testando Pool..." : "Bench Pool Auto (Top 8)"
          )
        )
      ),
      // 3. Quarentena / Circuit Breaker (se houver modelos isolados)
      ie.length > 0 && n(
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
              borderBottom: "1px solid var(--nm-border)"
            }
          },
          n("span", { style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-danger)" } }, `Circuit Breaker — ${ie.length} modelo(s) em quarentena`),
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              onClick: () => {
                go(), d(), O({ type: "info", text: "Quarentena limpa para todos os modelos." });
              },
              style: { padding: "4px 9px", fontSize: "11px" }
            },
            "Liberar Todos"
          )
        ),
        ie.map(
          (w) => n(
            "div",
            { key: w.model, className: "nm-list-row" },
            n(
              "div",
              { style: { display: "flex", flexDirection: "column", gap: "2px" } },
              n(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "8px" } },
                n("span", { className: "nm-mono", style: { fontSize: "12px", fontWeight: 600 } }, w.model),
                n("span", { className: "nm-pill", "data-tone": "danger" }, w.errorKind),
                n("span", { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } }, `expira em ${ji(w.expiresAt)}`)
              ),
              n("div", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, `${w.reason}${w.lastAgent ? ` (${w.lastAgent})` : ""}`)
            ),
            n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                onClick: () => {
                  go(w.model), d();
                },
                style: { padding: "4px 9px", fontSize: "11px" }
              },
              "Liberar"
            )
          )
        )
      ),
      // 4. Escudo VIP: Cadeia VIP + Agentes VIP vs Pool Automático (com status ao vivo do bench por agente)
      n(
        "div",
        { className: "nm-card-pad", style: { display: "flex", flexDirection: "column", gap: "10px" } },
        n(
          "div",
          { style: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" } },
          n("span", { style: { fontSize: "12.5px", fontWeight: 600 } }, "Escadas VIP no Roteador Local (fonte única: model-control-plane.json)"),
          n(
            "span",
            { style: { fontSize: "11px", color: "var(--nm-muted)" } },
            E ? "Sincronizado com group/vip-iris e group/vip-leadership" : "Carregando model-control-plane.json..."
          )
        ),
        n(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "8px" } },
          n(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
            n("span", { className: "nm-pill", "data-tone": "warn", style: { minWidth: "108px", justifyContent: "center" } }, "tier/vip-iris"),
            n("input", {
              type: "text",
              className: "nm-input nm-mono",
              value: R,
              onChange: (w) => q(w.target.value),
              placeholder: "gemini-4-hydrogen-sonar, gemini-4-hydrogen-high, claude-sonnet-4-6",
              style: { flex: "1", minWidth: "260px" }
            }),
            n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "soft",
                disabled: F === "tier/vip-iris",
                onClick: () => z("tier/vip-iris", R)
              },
              F === "tier/vip-iris" ? "Salvando..." : "Salvar Iris"
            )
          ),
          n(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
            n("span", { className: "nm-pill", "data-tone": "info", style: { minWidth: "108px", justifyContent: "center" } }, "tier/diretoria"),
            n("input", {
              type: "text",
              className: "nm-input nm-mono",
              value: K,
              onChange: (w) => oe(w.target.value),
              placeholder: "gemini-4-hydrogen-high, claude-sonnet-4-6, gemini-4-hydrogen-sonar",
              style: { flex: "1", minWidth: "260px" }
            }),
            n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "soft",
                disabled: F === "tier/diretoria",
                onClick: () => z("tier/diretoria", K)
              },
              F === "tier/diretoria" ? "Salvando..." : "Salvar Diretoria"
            )
          )
        ),
        te.length > 0 && n(
          "div",
          { style: { fontSize: "11px", color: "var(--nm-muted)", lineHeight: "1.45" } },
          n("strong", { style: { color: "var(--nm-fg-secondary)", fontWeight: 600 } }, `Modelos incluídos em "Testar VIPs (${te.length})": `),
          n("span", { className: "nm-mono" }, te.join(", "))
        ),
        ue.length > 0 && n(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "6px", paddingTop: "4px" } },
          ue.map((w) => {
            var ye;
            const X = Nt(w.name || w.key, s), ae = String(((ye = w.config) == null ? void 0 : ye.model) || "padrão"), J = ae.split("/").pop() || ae, le = Y(ae), be = le ? le.online ? le.toolCallOk ? "var(--nm-ok)" : "var(--nm-warn)" : "var(--nm-danger)" : null, ze = le ? le.online ? le.toolCallOk ? `Bench OK, Tool-Calling válido (${le.latencyMs ?? "?"} ms, ${le.qualityScore}/100)` : `Respondeu mas falhou em Tool-Calling (${le.qualityScore}/100)` : `Falha no Bench: ${le.errorMsg || le.errorKind}` : "Modelo ainda não testado no Bench";
            return n(
              "div",
              {
                key: w.key,
                className: "nm-surface",
                title: ze,
                style: {
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  padding: "4px 8px",
                  fontSize: "11px",
                  borderColor: le && (!le.online || !le.toolCallOk) ? "var(--nm-danger)" : X ? "var(--nm-warn-border)" : "var(--nm-border)"
                }
              },
              be && n("span", {
                style: {
                  width: "7px",
                  height: "7px",
                  borderRadius: "999px",
                  backgroundColor: be,
                  flexShrink: 0
                }
              }),
              n("span", { style: { fontWeight: 600 } }, w.name || w.key),
              n("span", { style: { fontSize: "10.5px", color: "var(--nm-muted)" } }, J),
              n(
                "button",
                {
                  type: "button",
                  className: "nm-pill",
                  "data-tone": X ? "warn" : "info",
                  onClick: () => u(cn(s, w.name || w.key)),
                  title: X ? "Agente VIP protegido (clique para mover ao Pool Auto)" : "Agente no Pool Auto (clique para promover a VIP)",
                  style: { cursor: "pointer" }
                },
                X ? "VIP" : "Pool"
              ),
              n(
                "button",
                {
                  type: "button",
                  className: "nm-btn",
                  "data-variant": "ghost",
                  disabled: B === w.key,
                  onClick: () => U(w),
                  title: "Forçar failover inteligente agora",
                  style: { padding: "1px 5px", fontSize: "10px" }
                },
                B === w.key ? "..." : "Trocar"
              )
            );
          })
        )
      ),
      // 5. Resultados do Benchmark de Qualidade (Tool-Calling + Stream + Filtros + Re-testar)
      N.length > 0 && n(
        "div",
        { className: "nm-card", style: { overflowX: "auto" } },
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
            n("span", { style: { fontSize: "12px", fontWeight: 600 } }, `Benchmark de Qualidade Real (${Q.length}/${N.length})`),
            n(
              "div",
              { className: "nm-segmented" },
              [
                { id: "all", label: `Todos (${N.length})` },
                { id: "vip", label: `VIPs (${Te})` },
                { id: "in_use", label: `Em uso (${Fe})` },
                { id: "ok", label: `TC OK (${se})` },
                { id: "issues", label: `Com problema (${xe})` }
              ].map(
                (w) => n(
                  "button",
                  {
                    key: w.id,
                    type: "button",
                    className: "nm-seg-btn",
                    "data-active": S === w.id ? "true" : "false",
                    onClick: () => L(w.id),
                    style: { fontSize: "10.5px", padding: "3px 7px" }
                  },
                  w.label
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
              onClick: Se,
              style: { fontSize: "11px", padding: "3px 8px" }
            },
            "Limpar histórico"
          )
        ),
        n(
          "table",
          { className: "nm-table" },
          n(
            "thead",
            null,
            n(
              "tr",
              null,
              ["Modelo", "Escopo", "Qualidade", "Tool-call", "Stream", "Latência", "Estado / erro", "Ação"].map(
                (w) => n("th", { key: w }, w)
              )
            )
          ),
          n(
            "tbody",
            null,
            Q.length === 0 ? n(
              "tr",
              null,
              n("td", { colSpan: 8, style: { padding: "18px", textAlign: "center", color: "var(--nm-muted)", fontSize: "11.5px" } }, "Nenhum modelo testado neste filtro.")
            ) : Q.slice(0, 30).map((w) => {
              const X = j.has(gt(w.model)), ae = ce.has(gt(w.model)), J = b === w.model;
              return n(
                "tr",
                { key: w.model },
                n(
                  "td",
                  { className: "nm-mono", style: { fontWeight: 500 } },
                  n("span", null, w.model),
                  n(
                    "span",
                    { style: { marginLeft: "6px", fontSize: "10px", color: "var(--nm-muted)" } },
                    w.resolvedModel ? `→ ${w.resolvedModel}` : String(w.group || "").replace("nexusmind_", "")
                  )
                ),
                n(
                  "td",
                  null,
                  n(
                    "div",
                    { style: { display: "flex", gap: "4px", flexWrap: "wrap" } },
                    X && n("span", { className: "nm-pill", "data-tone": "warn", style: { fontSize: "9.5px" } }, "VIP"),
                    ae && n("span", { className: "nm-pill", "data-tone": "info", style: { fontSize: "9.5px" } }, "Em uso"),
                    !X && !ae && n("span", { style: { fontSize: "10px", color: "var(--nm-muted)" } }, "Pool")
                  )
                ),
                n(
                  "td",
                  {
                    className: "nm-num",
                    style: {
                      fontWeight: 700,
                      color: w.qualityScore >= 75 ? "var(--nm-ok)" : w.qualityScore >= 40 ? "var(--nm-warn)" : "var(--nm-danger)"
                    }
                  },
                  `${w.qualityScore}/100`
                ),
                n(
                  "td",
                  null,
                  n("span", { className: "nm-pill", "data-tone": w.toolCallOk ? "ok" : "danger" }, w.toolCallOk ? "OK" : "Falhou")
                ),
                n(
                  "td",
                  null,
                  n("span", { className: "nm-pill", "data-tone": w.streamOk ? "ok" : "danger" }, w.streamOk ? "Íntegro" : "Corte")
                ),
                n("td", { className: "nm-num", style: { color: "var(--nm-muted)" } }, w.latencyMs !== null ? `${w.latencyMs}ms` : "—"),
                n("td", { style: { fontSize: "11px", color: w.online ? "var(--nm-muted)" : "var(--nm-danger)" } }, w.errorMsg || "Saudável"),
                n(
                  "td",
                  null,
                  n(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      disabled: J || x,
                      onClick: () => ke(w.model),
                      style: { padding: "3px 7px", fontSize: "10px" }
                    },
                    J ? "..." : "Re-testar"
                  )
                )
              );
            })
          )
        )
      ),
      // 6. Histórico de Failovers
      n(
        "div",
        { className: "nm-card", style: { overflowX: "auto" } },
        n(
          "div",
          { style: { padding: "10px 14px", borderBottom: "1px solid var(--nm-border)", fontSize: "12px", fontWeight: 600 } },
          `Telemetria de Failovers (${g.length})`
        ),
        g.length === 0 ? n(
          "div",
          { style: { padding: "20px", textAlign: "center", fontSize: "12px", color: "var(--nm-muted)" } },
          "Nenhum failover disparado ainda. O watchdog monitora erros reais (404, weekly limit, stream ended, malformed_function_call) e troca automaticamente."
        ) : n(
          "table",
          { className: "nm-table" },
          n(
            "thead",
            null,
            n("tr", null, ["Hora", "Agente", "Troca", "Erro", "Origem", "Resultado"].map((w) => n("th", { key: w }, w)))
          ),
          n(
            "tbody",
            null,
            g.slice(0, 15).map((w) => {
              const X = Oi(w);
              return n(
                "tr",
                { key: w.id },
                n("td", { className: "nm-num", style: { fontSize: "11.5px", color: "var(--nm-muted)" } }, Gi(w.timestamp)),
                n(
                  "td",
                  null,
                  n("span", { style: { fontWeight: 600 } }, w.agentName),
                  w.isVip && n("span", { className: "nm-pill", "data-tone": "warn", style: { marginLeft: "6px", fontSize: "9.5px" } }, "VIP")
                ),
                n(
                  "td",
                  { className: "nm-mono", style: { fontSize: "11px" } },
                  `${w.fromModel || "—"} → ${w.toModel || "bloqueado"}`
                ),
                n(
                  "td",
                  { title: X.detail },
                  n(
                    "div",
                    { style: { display: "flex", flexDirection: "column", gap: "3px" } },
                    n("span", { className: "nm-pill", "data-tone": X.badge === "manual" ? "info" : "danger", style: { alignSelf: "flex-start" } }, X.badge),
                    n("span", { style: { fontSize: "10.5px", color: "var(--nm-muted)", maxWidth: "280px", whiteSpace: "normal" } }, X.detail)
                  )
                ),
                n("td", { style: { fontSize: "11.5px", color: "var(--nm-muted)" } }, w.trigger),
                n(
                  "td",
                  null,
                  n(
                    "span",
                    { className: "nm-pill", "data-tone": w.applied ? "ok" : "warn" },
                    w.applied ? w.wokeAgent ? "Aplicado + Wake" : "Aplicado" : "Protegido"
                  )
                )
              );
            })
          )
        )
      )
    );
  };
}
const Wi = [
  { alias: "tier/vip-iris", groupKey: "group/vip-iris", label: "VIP Iris (CEO)", badge: "VIP (Sticky Retry 2×5s)" },
  { alias: "tier/diretoria", groupKey: "group/vip-leadership", label: "Diretoria & Conselho", badge: "VIP" },
  { alias: "tier/frontier", groupKey: "group/frontier", label: "Frontier / Arquitetura (Pool Auto)" },
  { alias: "tier/reasoning", groupKey: "group/reasoning", label: "Raciocínio / QA (Pool Auto)" },
  { alias: "tier/code", groupKey: "group/code", label: "Código / Dev (Pool Auto)" },
  { alias: "tier/fast", groupKey: "group/fast", label: "Rápido / Operações (Pool Auto)" }
], gr = [
  { id: "nexusmind_openai", shortLabel: "OpenAI", label: "OpenAI / Nvidia / Mistral (nexusmind_openai)" },
  { id: "nexusmind_anthropic", shortLabel: "Anthropic", label: "Anthropic Claude (nexusmind_anthropic)" },
  { id: "nexusmind_antigravity", shortLabel: "Antigravity", label: "Antigravity / Gemini (nexusmind_antigravity)" },
  { id: "nexusmind_grok", shortLabel: "Grok", label: "xAI Grok (nexusmind_grok)" }
];
function Vi(a) {
  const t = gr.find((e) => e.id === a);
  return t ? t.shortLabel : String(a || "OpenAI").replace(/^nexusmind_/, "");
}
function Hi(a) {
  if (!a || a < 0) return "—";
  if (a < 60) return `${Math.round(a)}s`;
  if (a < 3600) return `${Math.floor(a / 60)}m ${Math.round(a % 60)}s`;
  const t = Math.floor(a / 3600), e = Math.floor(a % 3600 / 60);
  return `${t}h ${e}m`;
}
function ho(a) {
  if (!a) return "—";
  try {
    return new Date(a).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  } catch {
    return a.slice(11, 19) || "—";
  }
}
function Qi(a) {
  const t = a.react, e = t.createElement;
  return function(o) {
    const [r, c] = t.useState(null), [s, u] = t.useState(null), [l, i] = t.useState(null), [m, d] = t.useState({}), [f, p] = t.useState(null), [g, C] = t.useState(null), [_, O] = t.useState("nexusmind_anthropic"), [x, y] = t.useState(""), [h, M] = t.useState(""), [k, v] = t.useState("0"), [b, A] = t.useState(null), S = t.useMemo(() => {
      if (Array.isArray(o.models) && o.models.length > 0) return o.models;
      try {
        const I = localStorage.getItem("nexusmind_cached_models");
        return I ? JSON.parse(I) : [];
      } catch {
        return [];
      }
    }, [o.models]), L = t.useMemo(() => {
      const I = S.filter((W) => (Array.isArray(W == null ? void 0 : W.groups) ? W.groups : W != null && W.primaryGroup ? [W.primaryGroup] : []).includes(_)).map((W) => String((W == null ? void 0 : W.id) || "").trim()).filter(Boolean), H = Array.from(new Set(I)).sort((W, te) => W.localeCompare(te));
      return H.length > 0 ? H : _ === "nexusmind_anthropic" ? ["claude-sonnet-4-6", "claude-opus-4-6", "claude-sonnet-5-5", "claude-opus-5-5", "claude-haiku-5-5"] : _ === "nexusmind_antigravity" ? ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-3.8-flash", "claude-opus-4-6-thinking"] : _ === "nexusmind_grok" ? ["grok-4.5", "grok-4", "grok-3"] : [
        "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
        "nvidia/nvidia/nemotron-3.5-bolt-e4b",
        "nvidia/mistralai/mistral-large-4-1t-a52b",
        "gpt-6.1-terra",
        "gpt-6.2-sol"
      ];
    }, [S, _]);
    t.useEffect(() => {
      L.includes(x) || y(L[0] || "");
    }, [L, x]);
    const B = t.useCallback(async () => {
      const [I, H] = await Promise.all([za(a), la(a)]);
      c(I), u(H);
    }, []);
    t.useEffect(() => {
      B();
      const I = setInterval(() => {
        B();
      }, 8e3);
      return () => clearInterval(I);
    }, [B]);
    const G = async (I, H) => {
      var W;
      i(I);
      try {
        const te = await H();
        (W = o.onNotify) == null || W.call(o, { type: te.ok ? "success" : "error", text: te.message }), await B();
      } finally {
        i(null);
      }
    }, E = async (I) => {
      var H;
      p(I);
      try {
        const W = await Uo(a, I);
        d((te) => ({ ...te, [I]: W })), (H = o.onNotify) == null || H.call(o, {
          type: W.ok ? "success" : "error",
          text: W.ok ? `${I} → ${W.actualModel || "OK"} (${W.provider || "router"}, hop ${W.hop}, ${W.latencyMs}ms)` : `${I} falhou: ${W.error || `HTTP ${W.status}`}`
        }), await B();
      } finally {
        p(null);
      }
    }, T = async (I, H) => {
      var W;
      A(I);
      try {
        const te = await jo(a, I, H);
        (W = o.onNotify) == null || W.call(o, { type: te.ok ? "success" : "error", text: te.message }), await B();
      } finally {
        A(null);
      }
    }, R = async (I, H, W, te) => {
      const j = W + te;
      if (j < 0 || j >= H.length) return;
      const ce = H.map((ie) => ({ model: ie.model, provider: ie.provider })), [Y] = ce.splice(W, 1);
      ce.splice(j, 0, Y), await T(I, ce);
    }, q = async (I, H, W) => {
      var j;
      if (H.length <= 1) {
        (j = o.onNotify) == null || j.call(o, { type: "error", text: "Mantenha pelo menos 1 modelo no tier ou clique em 'Voltar p/ Auto'." });
        return;
      }
      const te = H.filter((ce, Y) => Y !== W).map((ce) => ({ model: ce.model, provider: ce.provider }));
      await T(I, te);
    }, K = async (I, H) => {
      var ce;
      const W = h.trim() || x.trim();
      if (!W) {
        (ce = o.onNotify) == null || ce.call(o, { type: "error", text: "Selecione ou digite um modelo para adicionar." });
        return;
      }
      const te = H.filter((Y) => !(Y.model.toLowerCase() === W.toLowerCase() && Y.provider.toLowerCase() === _.toLowerCase())).map((Y) => ({ model: Y.model, provider: Y.provider })), j = { model: W, provider: _ };
      if (k === "last")
        te.push(j);
      else {
        const Y = Math.max(0, Math.min(te.length, Number(k) || 0));
        te.splice(Y, 0, j);
      }
      M(""), await T(I, te);
    }, oe = async (I) => {
      var H;
      A(I);
      try {
        const W = await hs(a, I);
        (H = o.onNotify) == null || H.call(o, { type: W.ok ? "success" : "error", text: W.message }), await B();
      } finally {
        A(null);
      }
    }, F = !!(r != null && r.online), ee = (r == null ? void 0 : r.open_circuits) || {}, P = (r == null ? void 0 : r.open_provider_circuits) || {}, ue = new Set((r == null ? void 0 : r.manualTierGroups) || []), ge = Object.keys(ee).length + Object.keys(P).length, he = Object.entries((s == null ? void 0 : s.absorbed_errors) || {}), ve = he.reduce((I, [, H]) => I + Number(H || 0), 0);
    return e(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: "14px" } },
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
            gap: "10px"
          }
        },
        e(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
          e(
            "span",
            {
              className: "nm-pill",
              "data-tone": F ? "ok" : "err",
              style: { fontSize: "11px", fontWeight: 600 }
            },
            F ? "Online" : "Offline"
          ),
          e(
            "span",
            { className: "nm-mono", style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-fg)" } },
            ds
          ),
          F && e(
            "span",
            { className: "nm-num", style: { fontSize: "11.5px", color: "var(--nm-muted)" } },
            `v${(r == null ? void 0 : r.version) || "2.0"}, PID ${(r == null ? void 0 : r.pid) || "—"}, uptime ${Hi(r == null ? void 0 : r.uptime_sec)}`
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
              disabled: l !== null,
              onClick: () => G("start", () => ms(a))
            },
            l === "start" ? "Iniciando..." : F ? "Reiniciar" : "Iniciar Roteador"
          ),
          F && e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: l !== null,
              onClick: () => G("stop", () => ps(a))
            },
            l === "stop" ? "Parando..." : "Parar"
          ),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: l !== null || !F,
              onClick: () => G("reset", () => Ro(a))
            },
            l === "reset" ? "Limpando..." : "Resetar Circuitos"
          ),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: l !== null,
              onClick: () => G("register", () => qo(a))
            },
            l === "register" ? "Registrando..." : "Registrar Goose & Pi"
          ),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: l !== null,
              onClick: () => G("discover", () => fs(a, { maxModels: 80 }))
            },
            l === "discover" ? "Testando 4 APIs..." : "Descobrir & Testar (4 APIs)"
          ),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: l !== null,
              onClick: () => G("launchagent", () => gs(a))
            },
            l === "launchagent" ? "Instalando..." : "Auto-Start macOS"
          ),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "ghost",
              onClick: () => void B()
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
            `${ve} erro(s) upstream absorvidos`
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
          e("div", { className: "nm-kpi-val nm-num" }, String(ge)),
          e(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${Object.keys(ee).length} modelo(s), ${Object.keys(P).length} provedor(es)`
          )
        )
      ),
      // 3. Circuitos Abertos
      ge > 0 && e(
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
          ...Object.entries(P).map(
            ([I, H]) => e(
              "span",
              { key: `prov-${I}`, className: "nm-pill nm-num", "data-tone": "err", title: H.reason },
              `Provedor ${I} (${Math.round(H.remaining_sec)}s)`
            )
          ),
          ...Object.entries(ee).map(
            ([I, H]) => e(
              "span",
              { key: `mod-${I}`, className: "nm-pill nm-num", "data-tone": "warn", title: H.reason },
              `${I} (${Math.round(H.remaining_sec)}s)`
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
            (I) => e(
              "span",
              {
                key: I.provider,
                className: "nm-pill nm-num",
                "data-tone": (I.approvedCount || 0) > 0 ? "ok" : I.online ? void 0 : "err",
                style: { fontSize: "10.5px" }
              },
              `${I.platform}: ${I.approvedCount ?? 0} aprov. / ${I.rawCount} cat.`
            )
          )
        ),
        e(
          "span",
          { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
          `${r.discovery_report.autoApprovedCount ?? 0} auto, ${r.discovery_report.vipApprovedCount ?? 0} VIP (${ho(r.discovery_report.updatedAt)})`
        )
      ),
      // 4. Escadas Ativas por Tier (com Editor Manual de API + Modelo + Posição)
      e(
        "div",
        {
          className: "nm-surface",
          "data-tier-ladder-editor": "true",
          style: { padding: "12px 14px", display: "flex", flexDirection: "column", gap: "10px" }
        },
        e(
          "div",
          { style: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px" } },
          e(
            "span",
            { style: { fontSize: "13px", fontWeight: 600, color: "var(--nm-fg)" } },
            "Escadas de Failover por Tier (model-control-plane.json)"
          ),
          e(
            "span",
            { style: { fontSize: "11px", color: "var(--nm-muted)" } },
            "Clique em Editar em qualquer tier para escolher API, modelo e posição (#1 ao último)"
          )
        ),
        e(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "8px" } },
          Wi.map((I) => {
            var ie;
            const H = ((ie = r == null ? void 0 : r.tierFallbackGroups) == null ? void 0 : ie[I.groupKey]) || [], W = m[I.alias], te = f === I.alias, j = g === I.groupKey, ce = ue.has(I.groupKey), Y = b === I.groupKey;
            return e(
              "div",
              {
                key: I.alias,
                style: {
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  backgroundColor: "var(--surface-inset, var(--nm-inset))",
                  border: `1px solid ${j ? "var(--nm-primary)" : "var(--border-primary, var(--nm-border))"}`
                }
              },
              // Linha principal do Tier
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
                  { style: { display: "flex", flexDirection: "column", gap: "6px", minWidth: "240px", flex: 1 } },
                  e(
                    "div",
                    { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                    e(
                      "code",
                      { className: "nm-mono", style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-fg)" } },
                      I.alias
                    ),
                    e("span", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, I.label),
                    I.badge && e(
                      "span",
                      { className: "nm-pill", "data-tone": "accent", style: { fontSize: "10px" } },
                      I.badge
                    ),
                    ce && e(
                      "span",
                      { className: "nm-pill", "data-tone": "ok", style: { fontSize: "10px" } },
                      "Ordem Manual"
                    )
                  ),
                  e(
                    "div",
                    { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
                    H.length === 0 ? e("span", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, "Aguardando Control Plane...") : H.slice(0, 8).map((N, se) => {
                      const xe = !!ee[N.model.toLowerCase()], Te = !!P[N.provider.toLowerCase()], Fe = xe || Te ? "warn" : se === 0 ? "ok" : void 0;
                      return e(
                        "span",
                        {
                          key: `${I.alias}-${N.provider}-${N.model}-${se}`,
                          className: "nm-pill nm-mono",
                          "data-tone": Fe,
                          style: {
                            fontSize: "10.5px",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            padding: j ? "2px 6px" : void 0
                          },
                          title: `API: ${N.provider}${xe ? " (circuito modelo aberto)" : Te ? " (circuito provedor aberto)" : ""}`
                        },
                        e("span", null, `#${se + 1} ${N.model}`),
                        e(
                          "span",
                          { style: { opacity: 0.72, fontSize: "9.5px" } },
                          `(${Vi(N.provider)})`
                        ),
                        j && e(
                          "span",
                          { style: { display: "inline-flex", alignItems: "center", gap: "2px", marginLeft: "3px" } },
                          e(
                            "button",
                            {
                              type: "button",
                              disabled: Y || se === 0,
                              onClick: () => void R(I.groupKey, H, se, -1),
                              title: "Subir colocação",
                              style: {
                                background: "transparent",
                                border: "none",
                                color: "inherit",
                                cursor: se === 0 ? "default" : "pointer",
                                opacity: se === 0 ? 0.3 : 0.9,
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
                              disabled: Y || se === H.length - 1,
                              onClick: () => void R(I.groupKey, H, se, 1),
                              title: "Descer colocação",
                              style: {
                                background: "transparent",
                                border: "none",
                                color: "inherit",
                                cursor: se === H.length - 1 ? "default" : "pointer",
                                opacity: se === H.length - 1 ? 0.3 : 0.9,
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
                              disabled: Y,
                              onClick: () => void q(I.groupKey, H, se),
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
                  W && e(
                    "span",
                    {
                      className: "nm-pill nm-num",
                      "data-tone": W.ok ? "ok" : "err",
                      style: { fontSize: "10.5px" }
                    },
                    W.ok ? `${W.actualModel || "OK"} (hop ${W.hop}, ${W.latencyMs}ms)` : `HTTP ${W.status || "erro"}`
                  ),
                  ce && e(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      "data-variant": "ghost",
                      disabled: Y,
                      onClick: () => void oe(I.groupKey),
                      style: { fontSize: "10.5px", padding: "4px 8px" }
                    },
                    "Voltar p/ Auto"
                  ),
                  e(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      "data-variant": j ? "primary" : void 0,
                      onClick: () => C(j ? null : I.groupKey),
                      style: { fontSize: "11px", padding: "4px 10px" }
                    },
                    j ? "Concluir" : "Editar"
                  ),
                  e(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      disabled: !F || te,
                      onClick: () => void E(I.alias),
                      style: { fontSize: "11px", padding: "4px 10px" }
                    },
                    te ? "Testando..." : "Testar"
                  )
                )
              ),
              // Painel Inline de Adição (API + Modelo + Posição) quando o Tier está em edição
              j && e(
                "div",
                {
                  style: {
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: "8px",
                    paddingTop: "8px",
                    borderTop: "1px dashed var(--border-primary, var(--nm-border))"
                  }
                },
                e(
                  "select",
                  {
                    className: "nm-select",
                    value: _,
                    onChange: (N) => O(String(N.target.value)),
                    title: "API / Provedor",
                    style: {
                      backgroundColor: "var(--bg-panel, var(--nm-surface))",
                      border: "1px solid var(--border-primary, var(--nm-border))",
                      color: "var(--text-primary, var(--nm-fg))",
                      borderRadius: "6px",
                      padding: "5px 8px",
                      fontSize: "11.5px"
                    }
                  },
                  gr.map((N) => e("option", { key: N.id, value: N.id }, N.label))
                ),
                e(
                  "select",
                  {
                    className: "nm-select",
                    value: x,
                    onChange: (N) => y(String(N.target.value)),
                    title: "Modelo do catálogo desta API",
                    style: {
                      backgroundColor: "var(--bg-panel, var(--nm-surface))",
                      border: "1px solid var(--border-primary, var(--nm-border))",
                      color: "var(--text-primary, var(--nm-fg))",
                      borderRadius: "6px",
                      padding: "5px 8px",
                      fontSize: "11.5px",
                      minWidth: "220px",
                      maxWidth: "320px"
                    }
                  },
                  L.map((N) => e("option", { key: N, value: N }, N))
                ),
                e("input", {
                  type: "text",
                  className: "nm-input",
                  placeholder: "ou digite ID exato do modelo...",
                  value: h,
                  onChange: (N) => M(String(N.target.value)),
                  style: {
                    backgroundColor: "var(--bg-panel, var(--nm-surface))",
                    border: "1px solid var(--border-primary, var(--nm-border))",
                    color: "var(--text-primary, var(--nm-fg))",
                    borderRadius: "6px",
                    padding: "5px 8px",
                    fontSize: "11.5px",
                    width: "190px"
                  }
                }),
                e(
                  "select",
                  {
                    className: "nm-select",
                    value: k,
                    onChange: (N) => v(String(N.target.value)),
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
                    ...Array.from({ length: Math.max(4, H.length) }, (N, se) => ({
                      v: String(se + 1),
                      label: `#${se + 2}`
                    })),
                    { v: "last", label: "Último" }
                  ].map((N) => e("option", { key: N.v, value: N.v }, N.label))
                ),
                e(
                  "button",
                  {
                    type: "button",
                    className: "nm-btn",
                    "data-variant": "primary",
                    disabled: Y,
                    onClick: () => void K(I.groupKey, H),
                    style: { fontSize: "11px", padding: "5px 12px" }
                  },
                  Y ? "Salvando..." : "+ Adicionar na Posição"
                )
              )
            );
          })
        )
      ),
      // 5. Telemetria Recente (Últimas Requisições)
      e(
        "div",
        {
          className: "nm-surface",
          style: { padding: "12px 14px", display: "flex", flexDirection: "column", gap: "8px" }
        },
        e(
          "div",
          { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
          e(
            "span",
            { style: { fontSize: "13px", fontWeight: 600, color: "var(--nm-fg)" } },
            "Últimas Requisições no Roteador"
          ),
          he.length > 0 && e(
            "span",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `Erros absorvidos: ${he.slice(0, 3).map(([I, H]) => `${I} (${H}×)`).join(", ")}`
          )
        ),
        ((s == null ? void 0 : s.recent_events) || []).length === 0 ? e(
          "div",
          { style: { fontSize: "12px", color: "var(--nm-muted)", padding: "12px 0" } },
          "Nenhuma requisição registrada ainda em router-telemetry.jsonl."
        ) : e(
          "div",
          { style: { overflowX: "auto" } },
          e(
            "table",
            { style: { width: "100%", borderCollapse: "collapse", fontSize: "12px" } },
            e(
              "thead",
              null,
              e(
                "tr",
                { style: { textAlign: "left", color: "var(--nm-muted)", borderBottom: "1px solid var(--border-primary, var(--nm-border))" } },
                ["Hora", "Tier", "Modelo real", "Provedor", "Hop", "Estado", "Latência"].map(
                  (I) => e("th", { key: I, style: { padding: "6px 8px", fontWeight: 500 } }, I)
                )
              )
            ),
            e(
              "tbody",
              null,
              ((s == null ? void 0 : s.recent_events) || []).slice(0, 15).map(
                (I, H) => e(
                  "tr",
                  {
                    key: `${I.ts}-${H}`,
                    style: { borderBottom: "1px solid var(--border-primary, var(--nm-border))" }
                  },
                  e("td", { className: "nm-num", style: { padding: "6px 8px", color: "var(--nm-muted)" } }, ho(I.ts)),
                  e("td", { className: "nm-mono", style: { padding: "6px 8px", color: "var(--nm-fg)" } }, I.requested_model),
                  e("td", { className: "nm-mono", style: { padding: "6px 8px", color: "var(--nm-fg-secondary)" } }, I.actual_model || "—"),
                  e("td", { style: { padding: "6px 8px", color: "var(--nm-muted)" } }, I.provider || "—"),
                  e(
                    "td",
                    { style: { padding: "6px 8px" } },
                    e(
                      "span",
                      {
                        className: "nm-pill nm-num",
                        "data-tone": I.hop > 0 ? "warn" : "ok",
                        style: { fontSize: "10.5px" }
                      },
                      I.sticky_attempt && I.sticky_attempt > 0 ? `sticky #${I.sticky_attempt}` : `hop ${I.hop}`
                    )
                  ),
                  e(
                    "td",
                    { style: { padding: "6px 8px" } },
                    e(
                      "span",
                      {
                        className: "nm-pill nm-num",
                        "data-tone": I.status === 200 ? "ok" : "err",
                        style: { fontSize: "10.5px" }
                      },
                      String(I.status)
                    )
                  ),
                  e(
                    "td",
                    { className: "nm-num", style: { padding: "6px 8px", color: "var(--nm-muted)" } },
                    `${I.latency_ms}ms`
                  )
                )
              )
            )
          )
        )
      )
    );
  };
}
const Ji = "https://nexusmind.digital/api/v1", Xi = "nexusmind_channel_monitor_v2_cache:", Yi = [
  { value: "90m", label: "90 min" },
  { value: "24h", label: "24 h" },
  { value: "7d", label: "7 dias" },
  { value: "30d", label: "30 dias" }
];
function ua(a, t) {
  const e = new URLSearchParams();
  if (a != null && a.range && e.set("range", a.range), a != null && a.platforms && a.platforms.length > 0) {
    const o = a.platforms.map((r) => r.trim()).filter(Boolean);
    o.length > 0 && e.set("platform", o.join(","));
  }
  if (a != null && a.models && a.models.length > 0) {
    const o = a.models.map((r) => r.trim()).filter(Boolean);
    o.length > 0 && e.set("model", o.join(","));
  }
  if (a != null && a.group_ids && a.group_ids.length > 0) {
    const o = a.group_ids.filter((r) => Number.isInteger(r) && r > 0);
    o.length > 0 && e.set("group_id", o.join(","));
  }
  t && e.set("group_by", t);
  const n = e.toString();
  return n ? `?${n}` : "";
}
function Zi(a) {
  var t, e;
  try {
    const n = (e = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.getItem) == null ? void 0 : e.call(t, a);
    if (!n) return null;
    const o = JSON.parse(n);
    return o && typeof o == "object" && "data" in o && typeof o.fetched_at == "string" ? o : null;
  } catch {
    return null;
  }
}
function el(a, t, e) {
  var n, o;
  try {
    (o = (n = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : n.setItem) == null || o.call(
      n,
      a,
      JSON.stringify({ data: t, fetched_at: e })
    );
  } catch {
  }
}
function tl(a) {
  if (!a || !a.trim())
    return { ok: !1, error: "Resposta vazia do gateway" };
  let t;
  try {
    t = JSON.parse(a);
  } catch {
    return { ok: !1, error: "JSON inválido retornado pelo gateway" };
  }
  if (t && typeof t == "object" && "code" in t) {
    if (t.code !== 0) {
      const e = t.message || t.reason || `Erro API (code=${t.code})`;
      return { ok: !1, error: String(e) };
    }
    return { ok: !0, data: t.data };
  }
  return { ok: !0, data: t };
}
async function ma(a, t, e, n, o, r) {
  var p;
  const c = (r != null && r.now ? r.now() : /* @__PURE__ */ new Date()).toISOString(), u = `${((r == null ? void 0 : r.baseUrl) || Ji).replace(/\/+$/, "")}/channel-monitor-v2/${e}${n}`, l = (r == null ? void 0 : r.useCache) !== !1, i = `${Xi}${e}${n}`, m = (g, C) => {
    if (l) {
      const _ = Zi(i);
      if (_ && _.data !== null && _.data !== void 0)
        return {
          status: "stale",
          data: _.data,
          fetched_at: _.fetched_at,
          http_status: C,
          error: g,
          source: "cache"
        };
    }
    return {
      status: "error",
      data: null,
      fetched_at: c,
      http_status: C,
      error: g,
      source: "none"
    };
  }, d = String(t || "").trim();
  if (!d)
    return m("Token de autenticação ausente");
  const f = a == null ? void 0 : a.host;
  if (!f || typeof f.request != "function")
    return m("ctx.host.request indisponível neste runtime");
  try {
    const g = await f.request({
      url: u,
      method: "GET",
      headers: {
        Authorization: `Bearer ${d}`,
        Accept: "application/json",
        "User-Agent": "BuzzDesktop/NexusMindQualityV2"
      },
      timeoutMs: (r == null ? void 0 : r.timeoutMs) ?? 12e3
    }), C = Number((g == null ? void 0 : g.status) || 0), _ = typeof (g == null ? void 0 : g.body) == "string" ? g.body : "";
    if (C < 200 || C >= 300) {
      let y = `HTTP ${C || "ERR"}`;
      try {
        const h = _ ? JSON.parse(_) : null, M = (h == null ? void 0 : h.message) || ((p = h == null ? void 0 : h.error) == null ? void 0 : p.message) || (h == null ? void 0 : h.reason);
        M && (y = `HTTP ${C}: ${String(M)}`);
      } catch {
      }
      return m(y, C || void 0);
    }
    const O = tl(_);
    if (!O.ok)
      return m(O.error, C);
    const x = O.data;
    return x == null || o(x) ? {
      status: "empty",
      data: x ?? null,
      fetched_at: c,
      http_status: C,
      source: "channel-monitor-v2"
    } : (l && el(i, x, c), {
      status: "live",
      data: x,
      fetched_at: c,
      http_status: C,
      source: "channel-monitor-v2"
    });
  } catch (g) {
    const C = g != null && g.message ? String(g.message) : String(g || "Falha de rede");
    return m(C);
  }
}
function al(a) {
  var c, s, u, l, i, m;
  if (!a || typeof a != "object") return !0;
  const t = Array.isArray(a.trend) && a.trend.length > 0, e = a.metrics, n = typeof (e == null ? void 0 : e.success_rate) == "number" && (e.success_rate > 0 || typeof e.error_rate == "number" && e.error_rate > 0), o = ((c = e == null ? void 0 : e.ttft) == null ? void 0 : c.p50_ms) !== null && ((s = e == null ? void 0 : e.ttft) == null ? void 0 : s.p50_ms) !== void 0 || ((u = e == null ? void 0 : e.duration) == null ? void 0 : u.p50_ms) !== null && ((l = e == null ? void 0 : e.duration) == null ? void 0 : l.p50_ms) !== void 0, r = ((i = a.health) == null ? void 0 : i.score) !== null && ((m = a.health) == null ? void 0 : m.score) !== void 0;
  return !t && !n && !o && !r;
}
async function nl(a, t, e, n) {
  const o = ua(e);
  return ma(
    a,
    t,
    "dimensions",
    o,
    (r) => (!Array.isArray(r == null ? void 0 : r.platforms) || r.platforms.length === 0) && (!Array.isArray(r == null ? void 0 : r.groups) || r.groups.length === 0) && (!Array.isArray(r == null ? void 0 : r.models) || r.models.length === 0),
    n
  );
}
async function ol(a, t, e, n) {
  const o = ua(e);
  return ma(
    a,
    t,
    "snapshot",
    o,
    al,
    n
  );
}
async function yr(a, t, e, n) {
  const o = ua(e);
  return ma(
    a,
    t,
    "models",
    o,
    (r) => !Array.isArray(r == null ? void 0 : r.items) || r.items.length === 0,
    n
  );
}
async function rl(a, t, e, n = "platform_model", o) {
  const r = ua(e, n);
  return ma(
    a,
    t,
    "matrix",
    r,
    (c) => !Array.isArray(c == null ? void 0 : c.items) || c.items.length === 0,
    o
  );
}
async function sl(a, t, e, n) {
  const o = ua(e);
  return ma(
    a,
    t,
    "errors",
    o,
    (r) => !Array.isArray(r == null ? void 0 : r.items) || r.items.length === 0,
    n
  );
}
async function hr(a, t, e, n = "platform_model", o) {
  if (Tn(t)) {
    const m = { status: "empty", data: null, fetched_at: (o != null && o.now ? o.now() : /* @__PURE__ */ new Date()).toISOString(), source: "none" };
    return { dimensions: m, snapshot: m, models: m, matrix: m, errors: m };
  }
  const [r, c, s, u, l] = await Promise.all([
    nl(a, t, e, o),
    ol(a, t, e, o),
    yr(a, t, e, o),
    rl(a, t, e, n, o),
    sl(a, t, e, o)
  ]);
  return { dimensions: r, snapshot: c, models: s, matrix: u, errors: l };
}
function Pt(a) {
  if (typeof a != "number" || !Number.isFinite(a)) return null;
  const t = a <= 1 && a >= 0 ? a * 100 : a;
  return Math.max(0, Math.min(100, t));
}
function vo(a) {
  const t = Pt(a);
  return t === null ? "—" : `${t.toFixed(1)}%`;
}
function bo(a) {
  const t = Pt(a);
  return t === null ? "—" : `${t.toFixed(2)}%`;
}
function Je(a) {
  return typeof a != "number" || !Number.isFinite(a) ? "—" : a >= 1e3 ? `${(a / 1e3).toFixed(2)}s` : `${Math.round(a)}ms`;
}
function Za(a, t = Date.now()) {
  if (!a) return "—";
  const e = Date.parse(a);
  if (!Number.isFinite(e)) return "—";
  const n = Math.max(0, Math.floor((t - e) / 1e3));
  if (n < 10) return "agora";
  if (n < 60) return `há ${n}s`;
  const o = Math.floor(n / 60);
  if (o < 60) return `há ${o}min`;
  const r = Math.floor(o / 60);
  return r < 24 ? `há ${r}h` : `há ${Math.floor(r / 24)}d`;
}
function il(a, t) {
  var c, s, u, l, i, m;
  const e = t || {}, n = /* @__PURE__ */ new Map();
  for (const [d, f] of Object.entries(e))
    f && f.model && (n.set(d.toLowerCase(), f), n.set(f.model.toLowerCase(), f));
  const o = /* @__PURE__ */ new Set(), r = [];
  for (const d of a || []) {
    if (!(d != null && d.model)) continue;
    const f = e[d.model] || n.get(d.model.toLowerCase()) || null;
    f != null && f.model && o.add(f.model.toLowerCase());
    const p = d.metrics, g = typeof (p == null ? void 0 : p.success_rate) == "number" && (p.success_rate > 0 || typeof p.error_rate == "number" && p.error_rate > 0 || p.request_count > 0);
    r.push({
      key: `${d.platform || "unknown"}::${d.model}`,
      platform: d.platform || "—",
      model: d.model,
      availabilityPct: g ? Pt(p.success_rate) : null,
      errorRatePct: g ? Pt(p.error_rate) : null,
      ttftP50Ms: typeof ((c = p == null ? void 0 : p.ttft) == null ? void 0 : c.p50_ms) == "number" ? p.ttft.p50_ms : null,
      ttftP95Ms: typeof ((s = p == null ? void 0 : p.ttft) == null ? void 0 : s.p95_ms) == "number" ? p.ttft.p95_ms : null,
      durationP50Ms: typeof ((u = p == null ? void 0 : p.duration) == null ? void 0 : u.p50_ms) == "number" ? p.duration.p50_ms : null,
      durationP95Ms: typeof ((l = p == null ? void 0 : p.duration) == null ? void 0 : l.p95_ms) == "number" ? p.duration.p95_ms : null,
      healthBand: ((i = d.health) == null ? void 0 : i.overall) || "unknown",
      healthScore: typeof ((m = d.health) == null ? void 0 : m.score) == "number" ? d.health.score : null,
      hasGatewayData: !0,
      bench: f
    });
  }
  for (const d of Object.values(e))
    d != null && d.model && (o.has(d.model.toLowerCase()) || r.push({
      key: `bench::${d.model}`,
      platform: d.group ? d.group.replace(/^nexusmind_/, "") : "local",
      model: d.model,
      availabilityPct: null,
      errorRatePct: null,
      ttftP50Ms: null,
      ttftP95Ms: null,
      durationP50Ms: null,
      durationP95Ms: null,
      healthBand: "unknown",
      healthScore: null,
      hasGatewayData: !1,
      bench: d
    }));
  return r;
}
function ll(a) {
  const t = a.platform || "unknown";
  return a.group_name ? `${t} · ${a.group_name}` : a.group_id ? `${t} #${a.group_id}` : t;
}
function cl(a) {
  const t = /* @__PURE__ */ new Set(), e = /* @__PURE__ */ new Set(), n = {};
  for (const o of (a == null ? void 0 : a.items) || []) {
    const r = ll(o), c = o.model || "(todos)";
    t.add(r), e.add(c), n[r] || (n[r] = {}), n[r][c] = o;
  }
  return {
    channels: Array.from(t).sort((o, r) => o.localeCompare(r)),
    models: Array.from(e).sort((o, r) => o.localeCompare(r)),
    cells: n
  };
}
const at = {
  ok: "#22c55e",
  warn: "#f59e0b",
  error: "#ef4444"
};
function Ft(a) {
  const t = String(a || "").toLowerCase();
  return t === "healthy" || t === "ok" ? "ok" : t === "warning" || t === "degraded" ? "warn" : t === "critical" || t === "error" ? "error" : "neutral";
}
function en(a) {
  const t = String(a || "").toLowerCase();
  return t === "healthy" || t === "ok" ? "Saudável" : t === "warning" || t === "degraded" ? "Alerta" : t === "critical" || t === "error" ? "Crítico" : "Sem amostra";
}
function dl(a) {
  return a === "live" ? "ok" : a === "stale" ? "warn" : a === "error" ? "error" : "neutral";
}
function ul(a) {
  return a === "live" ? "Ao vivo" : a === "stale" ? "Desatualizado" : a === "error" ? "Erro" : "Sem dados";
}
function aa(a) {
  return a === "ok" ? at.ok : a === "warn" ? at.warn : a === "error" ? at.error : "var(--text-secondary)";
}
const na = {
  backgroundColor: "var(--bg-panel)",
  border: "1px solid var(--border-primary)",
  borderRadius: "16px",
  padding: "12px 14px",
  fontFamily: "inherit"
}, kt = {
  fontVariantNumeric: "tabular-nums",
  fontFamily: "inherit"
};
function ml(a) {
  if (!a) return { status: "empty", fetched_at: null };
  const t = [
    a.models,
    a.snapshot,
    a.matrix,
    a.errors
  ], e = t.find((r) => r.status === "live");
  if (e)
    return { status: "live", fetched_at: e.fetched_at, http_status: e.http_status };
  const n = t.find((r) => r.status === "stale");
  if (n)
    return {
      status: "stale",
      fetched_at: n.fetched_at,
      error: n.error,
      http_status: n.http_status
    };
  const o = t.find((r) => r.status === "error");
  return o ? {
    status: "error",
    fetched_at: o.fetched_at,
    error: o.error,
    http_status: o.http_status
  } : { status: "empty", fetched_at: a.models.fetched_at || a.snapshot.fetched_at };
}
function pl(a) {
  const t = a.react, e = t.createElement;
  function n(l) {
    const i = aa(l.tone);
    return e(
      "span",
      {
        title: l.title,
        style: {
          display: "inline-flex",
          alignItems: "center",
          gap: "5px",
          padding: "2px 8px",
          borderRadius: "999px",
          fontSize: "11px",
          fontWeight: 600,
          lineHeight: "16px",
          color: i,
          backgroundColor: "var(--affordance-subtle)",
          border: `1px solid ${l.tone === "neutral" ? "var(--border-primary)" : i}`,
          whiteSpace: "nowrap",
          ...kt
        }
      },
      e("span", {
        style: {
          width: "6px",
          height: "6px",
          borderRadius: "50%",
          backgroundColor: i,
          flexShrink: 0
        }
      }),
      l.label
    );
  }
  function o(l) {
    const { aggStatus: i } = l, m = dl(i.status);
    return e(
      "div",
      {
        "data-quality-status-bar": "true",
        className: "ui-card",
        style: {
          ...na,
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
            label: ul(i.status),
            title: i.error || "Fonte: /api/v1/channel-monitor-v2"
          }),
          e(
            "span",
            {
              "data-quality-summary-meta": "true",
              title: "Fonte: /api/v1/channel-monitor-v2",
              style: {
                fontSize: "11.5px",
                color: "var(--text-secondary)",
                ...kt
              }
            },
            `${l.measuredCount} ${l.measuredCount === 1 ? "modelo medido" : "modelos medidos"}, última medição ${l.lastMeasuredIso ? Za(l.lastMeasuredIso) : "nunca"}, ${l.approvedCount} aprovados e ${l.rejectedCount} reprovados`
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
            Yi.map((d) => {
              const f = l.range === d.value;
              return e(
                "button",
                {
                  key: d.value,
                  type: "button",
                  "data-range": d.value,
                  "data-active": f ? "true" : "false",
                  onClick: () => l.onChangeRange(d.value),
                  style: {
                    fontFamily: "inherit",
                    fontSize: "11px",
                    fontWeight: f ? 600 : 500,
                    padding: "4px 8px",
                    borderRadius: "6px",
                    border: "none",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    backgroundColor: f ? "var(--affordance-selected)" : "transparent",
                    color: f ? "var(--text-primary)" : "var(--text-secondary)"
                  }
                },
                d.label
              );
            })
          ),
          l.platforms.length > 0 && e(
            "select",
            {
              "aria-label": "Filtrar plataforma",
              value: l.platform,
              onChange: (d) => l.onChangePlatform(String(d.target.value)),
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
            l.platforms.map(
              (d) => e("option", { key: d.value, value: d.value }, d.label || d.value)
            )
          ),
          e(
            "button",
            {
              type: "button",
              "data-quality-measure-now": "true",
              disabled: l.measuring || l.loading,
              onClick: l.onMeasureNow,
              style: {
                fontFamily: "inherit",
                fontSize: "11.5px",
                fontWeight: 600,
                padding: "5px 11px",
                borderRadius: "8px",
                border: "1px solid var(--affordance-accent-prominent, var(--border-primary))",
                backgroundColor: "var(--affordance-accent-prominent, var(--affordance-selected))",
                color: "var(--text-on-accent, var(--text-primary))",
                cursor: l.measuring || l.loading ? "not-allowed" : "pointer",
                opacity: l.measuring || l.loading ? 0.65 : 1,
                whiteSpace: "nowrap"
              }
            },
            l.measuring ? l.measureProgress || "Medindo..." : "Medir agora"
          ),
          e(
            "button",
            {
              type: "button",
              disabled: l.loading || l.measuring,
              onClick: l.onRefresh,
              style: {
                fontFamily: "inherit",
                fontSize: "11px",
                fontWeight: 500,
                padding: "5px 10px",
                borderRadius: "8px",
                border: "1px solid var(--border-primary)",
                backgroundColor: "var(--affordance-subtle)",
                color: "var(--text-primary)",
                cursor: l.loading || l.measuring ? "not-allowed" : "pointer"
              }
            },
            l.loading ? "Atualizando..." : "Atualizar"
          )
        )
      ),
      i.error && e(
        "div",
        {
          "data-quality-error-banner": "true",
          style: {
            fontSize: "11.5px",
            color: i.status === "stale" ? at.warn : at.error,
            backgroundColor: "var(--surface-inset)",
            border: `1px solid ${i.status === "stale" ? at.warn : at.error}`,
            borderRadius: "8px",
            padding: "7px 10px"
          }
        },
        i.status === "stale" ? `Exibindo último snapshot em cache (${Za(i.fetched_at)}) — falha ao atualizar: ${i.error}` : `Não foi possível carregar channel-monitor-v2: ${i.error}`
      )
    );
  }
  function r(l) {
    var g, C, _, O, x, y, h, M, k;
    const i = (g = l.snapshot) == null ? void 0 : g.data, m = i == null ? void 0 : i.metrics, d = i == null ? void 0 : i.health, f = !!m && typeof (m == null ? void 0 : m.success_rate) == "number" && (m.success_rate > 0 || typeof m.error_rate == "number" && m.error_rate > 0 || m.request_count > 0), p = [
      {
        label: "Disponibilidade",
        value: f ? vo(m == null ? void 0 : m.success_rate) : "—",
        sub: f ? `Erro: ${bo(m == null ? void 0 : m.error_rate)}` : "Sem amostras no período",
        tone: Ft(d == null ? void 0 : d.error_rate)
      },
      {
        label: "TTFT p50 / p95",
        value: m ? `${Je((C = m.ttft) == null ? void 0 : C.p50_ms)} / ${Je((_ = m.ttft) == null ? void 0 : _.p95_ms)}` : "—",
        sub: ((O = m == null ? void 0 : m.ttft) == null ? void 0 : O.avg_ms) !== null && ((x = m == null ? void 0 : m.ttft) == null ? void 0 : x.avg_ms) !== void 0 ? `Média: ${Je(m.ttft.avg_ms)}` : "Primeiro token",
        tone: Ft(d == null ? void 0 : d.ttft)
      },
      {
        label: "Duração p50 / p95",
        value: m ? `${Je((y = m.duration) == null ? void 0 : y.p50_ms)} / ${Je((h = m.duration) == null ? void 0 : h.p95_ms)}` : "—",
        sub: ((M = m == null ? void 0 : m.duration) == null ? void 0 : M.avg_ms) !== null && ((k = m == null ? void 0 : m.duration) == null ? void 0 : k.avg_ms) !== void 0 ? `Média: ${Je(m.duration.avg_ms)}` : "Resposta completa"
      },
      {
        label: "Saúde geral",
        value: typeof (d == null ? void 0 : d.score) == "number" ? `${Math.round(d.score)}/100` : en(d == null ? void 0 : d.overall),
        sub: i != null && i.coverage && typeof i.coverage.aggregation_lag_seconds == "number" ? `Atraso de agregação: ${i.coverage.aggregation_lag_seconds}s` : "Monitor de canais",
        tone: Ft(d == null ? void 0 : d.overall)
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
      p.map(
        (v) => e(
          "div",
          {
            key: v.label,
            className: "ui-card",
            style: {
              ...na,
              borderLeft: v.tone && v.tone !== "neutral" ? `3px solid ${aa(v.tone)}` : "1px solid var(--border-primary)",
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
            v.tone && v.tone !== "neutral" ? e("span", {
              style: {
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                backgroundColor: aa(v.tone),
                flexShrink: 0
              }
            }) : null,
            v.label
          ),
          e(
            "div",
            {
              style: {
                fontSize: "17px",
                fontWeight: 700,
                color: "var(--text-primary)",
                ...kt
              }
            },
            v.value
          ),
          e(
            "span",
            {
              style: {
                fontSize: "11px",
                color: "var(--text-secondary)",
                ...kt
              }
            },
            v.sub
          )
        )
      )
    );
  }
  function c(l) {
    return e(
      "div",
      {
        "data-quality-models-table": "true",
        className: "ui-card",
        style: {
          ...na,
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
          `Modelos (${l.rows.length})`
        ),
        e(
          "span",
          { style: { fontSize: "11px", color: "var(--text-secondary)" } },
          "Disponibilidade e latência do gateway com benchmark local de tool-calling"
        )
      ),
      l.rows.length === 0 ? e(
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
            disabled: l.measuring,
            onClick: l.onMeasureNow,
            style: {
              fontFamily: "inherit",
              fontSize: "12px",
              fontWeight: 600,
              padding: "6px 14px",
              borderRadius: "8px",
              border: "1px solid var(--affordance-accent-prominent, var(--border-primary))",
              backgroundColor: "var(--affordance-accent-prominent, var(--affordance-selected))",
              color: "var(--text-on-accent, var(--text-primary))",
              cursor: l.measuring ? "not-allowed" : "pointer"
            }
          },
          l.measuring ? l.measureProgress || "Medindo..." : "Medir agora"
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
              ...kt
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
                (i) => e(
                  "th",
                  {
                    key: i,
                    style: {
                      padding: "7px 8px",
                      fontWeight: 600,
                      fontSize: "11px",
                      whiteSpace: "nowrap"
                    }
                  },
                  i
                )
              )
            )
          ),
          e(
            "tbody",
            null,
            l.rows.map((i) => {
              const m = Ft(i.healthBand), d = i.bench, f = d ? d.toolCallOk && d.online ? "ok" : d.online ? "warn" : "error" : "neutral", p = d ? d.toolCallOk ? `OK (${d.qualityScore}/100)` : `Falha (${d.qualityScore}/100)` : "Sem bench", g = typeof (d == null ? void 0 : d.qualityScore) == "number" ? Math.max(0, Math.min(100, Math.round(d.qualityScore))) : typeof i.healthScore == "number" ? Math.max(0, Math.min(100, Math.round(i.healthScore))) : typeof i.availabilityPct == "number" ? Math.max(0, Math.min(100, Math.round(i.availabilityPct))) : null, C = g === null ? "neutral" : g >= 80 ? "ok" : g >= 50 ? "warn" : "error";
              return e(
                "tr",
                {
                  key: i.key,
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
                  i.model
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
                  i.platform || "—"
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
                      g !== null && e("div", {
                        style: {
                          width: `${Math.max(4, g)}%`,
                          height: "100%",
                          borderRadius: "999px",
                          backgroundColor: aa(C)
                        }
                      })
                    ),
                    e(
                      "span",
                      { style: { fontSize: "11.5px", fontWeight: 600, color: "var(--text-primary)" } },
                      g !== null ? `${g}` : "—"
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
                      i.availabilityPct !== null ? `${i.availabilityPct.toFixed(1)}%` : "—"
                    ),
                    i.hasGatewayData && e(n, {
                      tone: m,
                      label: i.healthScore !== null ? `${Math.round(i.healthScore)}` : en(i.healthBand)
                    })
                  )
                ),
                e(
                  "td",
                  { style: { padding: "8px", color: "var(--text-primary)", whiteSpace: "nowrap" } },
                  `${Je(i.ttftP50Ms)} / ${Je(i.ttftP95Ms)}`
                ),
                e(
                  "td",
                  { style: { padding: "8px", color: "var(--text-secondary)", whiteSpace: "nowrap" } },
                  `${Je(i.durationP50Ms)} / ${Je(i.durationP95Ms)}`
                ),
                e(
                  "td",
                  {
                    style: {
                      padding: "8px",
                      color: i.errorRatePct !== null && i.errorRatePct >= 5 ? at.error : i.errorRatePct !== null && i.errorRatePct > 0 ? at.warn : "var(--text-secondary)",
                      whiteSpace: "nowrap"
                    }
                  },
                  i.errorRatePct !== null ? `${i.errorRatePct.toFixed(2)}%` : "—"
                ),
                e(
                  "td",
                  { style: { padding: "8px", whiteSpace: "nowrap" } },
                  e(n, {
                    tone: f,
                    label: p,
                    title: d ? `${d.errorMsg || "Tool-calling verificado"} (${Za(d.testedAt)})` : "Execute o benchmark local na aba Ranking ou Autopiloto"
                  })
                )
              );
            })
          )
        )
      )
    );
  }
  function s(l) {
    var m;
    const i = cl((m = l.matrixState) == null ? void 0 : m.data);
    return e(
      "div",
      {
        "data-quality-matrix": "true",
        className: "ui-card",
        style: {
          ...na,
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
          ].map((d) => {
            const f = l.groupBy === d.id;
            return e(
              "button",
              {
                key: d.id,
                type: "button",
                onClick: () => l.onChangeGroupBy(d.id),
                style: {
                  fontFamily: "inherit",
                  fontSize: "11px",
                  fontWeight: f ? 600 : 500,
                  padding: "4px 8px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-primary)",
                  backgroundColor: f ? "var(--affordance-selected)" : "transparent",
                  color: f ? "var(--text-primary)" : "var(--text-secondary)",
                  cursor: "pointer"
                }
              },
              d.label
            );
          })
        )
      ),
      i.channels.length === 0 || i.models.length === 0 ? e(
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
              ...kt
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
              i.models.map(
                (d) => e(
                  "th",
                  {
                    key: d,
                    style: {
                      textAlign: "center",
                      padding: "6px 8px",
                      color: "var(--text-secondary)",
                      fontWeight: 600,
                      whiteSpace: "nowrap"
                    }
                  },
                  d
                )
              )
            )
          ),
          e(
            "tbody",
            null,
            i.channels.map(
              (d) => e(
                "tr",
                { key: d },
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
                  d
                ),
                i.models.map((f) => {
                  var _, O, x, y, h, M, k, v;
                  const p = (_ = i.cells[d]) == null ? void 0 : _[f];
                  if (!p)
                    return e(
                      "td",
                      {
                        key: `${d}::${f}`,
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
                  const g = Ft((O = p.health) == null ? void 0 : O.overall), C = g === "neutral" ? "var(--border-primary)" : aa(g);
                  return e(
                    "td",
                    {
                      key: `${d}::${f}`,
                      title: `${d} / ${f} — Saúde: ${en((x = p.health) == null ? void 0 : x.overall)}`,
                      style: {
                        textAlign: "center",
                        padding: "6px 8px",
                        borderRadius: "8px",
                        backgroundColor: "var(--surface-inset)",
                        border: `1px solid ${C}`,
                        whiteSpace: "nowrap"
                      }
                    },
                    e(
                      "div",
                      { style: { fontWeight: 600, color: "var(--text-primary)" } },
                      vo((y = p.metrics) == null ? void 0 : y.success_rate)
                    ),
                    e(
                      "div",
                      { style: { fontSize: "10.5px", color: "var(--text-secondary)" } },
                      `p50 ${Je(((M = (h = p.metrics) == null ? void 0 : h.ttft) == null ? void 0 : M.p50_ms) ?? ((v = (k = p.metrics) == null ? void 0 : k.duration) == null ? void 0 : v.p50_ms))}`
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
  function u(l) {
    var m, d;
    const i = ((d = (m = l.errorsState) == null ? void 0 : m.data) == null ? void 0 : d.items) || [];
    return e(
      "div",
      {
        "data-quality-errors": "true",
        className: "ui-card",
        style: {
          ...na,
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
          `Erros recentes (${i.length})`
        ),
        e(
          "span",
          { style: { fontSize: "11px", color: "var(--text-secondary)" } },
          "Taxonomia do monitor de canais"
        )
      ),
      i.length === 0 ? e(
        "div",
        { style: { fontSize: "12px", color: "var(--text-secondary)", padding: "8px 0" } },
        "Nenhum erro registrado no período."
      ) : e(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "6px" } },
        i.map(
          (f) => e(
            "div",
            {
              key: f.category,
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
                opacity: f.ignored ? 0.65 : 1,
                ...kt
              }
            },
            e(
              "div",
              { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
              e(
                "span",
                { style: { fontSize: "12px", fontWeight: 600, color: "var(--text-primary)" } },
                f.category
              ),
              f.ignored && e(n, { tone: "neutral", label: "Ignorado no score" }),
              f.details && f.details.length > 0 && e(
                "span",
                { style: { fontSize: "11px", color: "var(--text-secondary)" } },
                f.details.slice(0, 2).map(
                  (p) => [p.platform, p.model, p.status_code ? `HTTP ${p.status_code}` : null].filter(Boolean).join(" — ")
                ).filter(Boolean).join(", ")
              )
            ),
            e(
              "div",
              { style: { display: "flex", alignItems: "center", gap: "8px" } },
              f.count > 0 && e(
                "span",
                { style: { fontSize: "11px", color: "var(--text-secondary)" } },
                `${f.count}×`
              ),
              e(
                "span",
                {
                  style: {
                    fontSize: "12px",
                    fontWeight: 600,
                    color: f.ignored ? "var(--text-secondary)" : at.error
                  }
                },
                bo(f.rate)
              )
            )
          )
        )
      )
    );
  }
  return function(i) {
    const [m, d] = t.useState("24h"), [f, p] = t.useState("all"), [g, C] = t.useState("platform_model"), [_, O] = t.useState(!1), [x, y] = t.useState(!1), [h, M] = t.useState(null), [k, v] = t.useState(
      () => i.initialBundle ?? null
    ), b = t.useCallback(async () => {
      if (!(i.initialBundle && !i.token && !i.loadToken)) {
        O(!0);
        try {
          let E = String(i.token || "").trim();
          !E && typeof i.loadToken == "function" && (E = String(await i.loadToken() || "").trim());
          const T = {
            range: m,
            ...f !== "all" ? { platforms: [f] } : {}
          }, R = await hr(a, E, T, g);
          v(R);
        } finally {
          O(!1);
        }
      }
    }, [m, f, g, i.token]), A = t.useCallback(async () => {
      if (!x) {
        y(!0), M("Medindo...");
        try {
          typeof i.onMeasureNow == "function" && await i.onMeasureNow((E) => M(E)), await b();
        } finally {
          y(!1), M(null);
        }
      }
    }, [x, i.onMeasureNow, b]);
    t.useEffect(() => {
      i.initialBundle || b();
    }, [b, i.initialBundle]);
    const S = t.useMemo(() => {
      var R, q, K, oe;
      const E = ((q = (R = k == null ? void 0 : k.dimensions) == null ? void 0 : R.data) == null ? void 0 : q.platforms) || [];
      return E.length > 0 ? E.map((F) => ({ value: F.value, label: F.label || F.value })) : Array.from(
        new Set((((oe = (K = k == null ? void 0 : k.models) == null ? void 0 : K.data) == null ? void 0 : oe.items) || []).map((F) => F.platform).filter(Boolean))
      ).map((F) => ({ value: F, label: F }));
    }, [k]), L = t.useMemo(
      () => {
        var E, T;
        return il((T = (E = k == null ? void 0 : k.models) == null ? void 0 : E.data) == null ? void 0 : T.items, i.qualityBench);
      },
      [k, i.qualityBench]
    ), B = t.useMemo(() => ml(k), [k]), G = t.useMemo(() => {
      let E = 0, T = 0, R = 0, q = B.fetched_at || null;
      if (q) {
        const K = Date.parse(q);
        Number.isFinite(K) && (R = K);
      }
      for (const K of L) {
        const oe = K.bench;
        if (oe != null && oe.testedAt) {
          const F = Date.parse(oe.testedAt);
          Number.isFinite(F) && F > R && (R = F, q = oe.testedAt);
        }
        if (oe)
          oe.online && oe.toolCallOk ? E += 1 : T += 1;
        else {
          const F = Ft(K.healthBand);
          F === "ok" ? E += 1 : F === "error" && (T += 1);
        }
      }
      return {
        measuredCount: L.length,
        approvedCount: E,
        rejectedCount: T,
        lastMeasuredIso: q
      };
    }, [L, B.fetched_at]);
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
        onChangeRange: d,
        platform: f,
        platforms: S,
        onChangePlatform: p,
        loading: _,
        measuring: x,
        measureProgress: h,
        onMeasureNow: () => void A(),
        onRefresh: () => void b(),
        aggStatus: B,
        measuredCount: G.measuredCount,
        approvedCount: G.approvedCount,
        rejectedCount: G.rejectedCount,
        lastMeasuredIso: G.lastMeasuredIso
      }),
      e(r, { snapshot: (k == null ? void 0 : k.snapshot) ?? null }),
      e(c, {
        rows: L,
        modelsState: (k == null ? void 0 : k.models) ?? null,
        measuring: x,
        measureProgress: h,
        onMeasureNow: () => void A()
      }),
      e(s, {
        matrixState: (k == null ? void 0 : k.matrix) ?? null,
        groupBy: g,
        onChangeGroupBy: C
      }),
      e(u, { errorsState: (k == null ? void 0 : k.errors) ?? null })
    );
  };
}
const yn = [
  {
    id: "ranking",
    label: "Ranking",
    title: "Ranking de modelos",
    description: "Compara disponibilidade, latência, custo e qualidade dos modelos disponíveis para escolha automática."
  },
  {
    id: "router",
    label: "Roteador Local",
    title: "Roteador Local",
    description: "Gerencia os tiers locais, cobertura das APIs, circuit breakers e registros recentes de failover."
  },
  {
    id: "autopilot",
    label: "Autopiloto & VIP",
    title: "Autopiloto & VIP",
    description: "Controla a troca automática em caso de falha, proteção prioritária dos agentes VIP e quarentenas ativas."
  }
];
function fl(a, t) {
  var u;
  const e = a.createElement, n = (u = t.hostUI) == null ? void 0 : u.Tabs, o = Number(t.quarantinesCount), r = Number.isFinite(o) && o > 0 ? Math.trunc(o) : 0, c = yn.map((l) => ({
    value: l.id,
    label: l.id === "autopilot" && r > 0 ? `${l.label} (${r})` : l.label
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
      value: t.active,
      items: c,
      label: "Subseções de Roteamento",
      onValueChange: t.onChange,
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
      c.map((l) => {
        const i = t.active === l.value;
        return e(
          "button",
          {
            key: l.value,
            type: "button",
            role: "tab",
            className: "nm-seg-btn",
            "aria-selected": i ? "true" : "false",
            "data-active": i ? "true" : "false",
            onClick: () => t.onChange(l.value),
            style: { whiteSpace: "nowrap", flexShrink: 0 }
          },
          l.label
        );
      })
    )
  );
}
function gl(a) {
  const t = a.react, e = t.createElement;
  return function(o) {
    const [r, c] = t.useState(o.initialSubsection ?? "ranking"), s = yn.find((l) => l.id === r) ?? yn[0], u = r === "router" ? o.routerElement : r === "autopilot" ? o.autopilotElement : o.rankingElement;
    return e(
      "section",
      {
        className: "nm-routing-tab",
        "data-testid": "routing-tab",
        "data-active-subsection": r,
        style: { display: "flex", flexDirection: "column", gap: "14px" }
      },
      fl(t, {
        active: r,
        onChange: c,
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
      u
    );
  };
}
const xo = Object.freeze({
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
function vr(a) {
  var t;
  if (!a || typeof a != "object") return null;
  try {
    const e = typeof ((t = a.reflect) == null ? void 0 : t.get) == "function" ? a.reflect.get("ui") : null;
    if (e && typeof e == "object")
      return e;
  } catch {
  }
  return a.ui && typeof a.ui == "object" ? a.ui : null;
}
function yl(a) {
  return a ? Object.keys(a).filter((t) => typeof a[t] == "function") : [];
}
const ko = {
  live: "ao vivo",
  stale: "desatualizado",
  error: "erro"
};
function Ra(a) {
  if (a == null) return null;
  if (a instanceof Date) {
    const t = a.getTime();
    return Number.isFinite(t) ? t : null;
  }
  if (typeof a == "number")
    return Number.isFinite(a) ? a < 1e12 ? a * 1e3 : a : null;
  if (typeof a == "string" && a.trim()) {
    const t = Date.parse(a);
    return Number.isFinite(t) ? t : null;
  }
  return null;
}
function En(a, t = Date.now()) {
  const e = Ra(a);
  if (e === null) return "sem leitura";
  const n = Math.max(0, Math.floor((t - e) / 1e3));
  if (n < 5) return "agora";
  if (n < 60) return `há ${n}s`;
  const o = Math.floor(n / 60);
  if (o < 60) return `há ${o}m`;
  const r = Math.floor(o / 60);
  return r < 24 ? `há ${r}h` : `há ${Math.floor(r / 24)}d`;
}
function br(a, t) {
  var s;
  const e = a.createElement, n = t.state ?? "live", o = Ra(t.updatedAt), r = (s = t.hostUI) == null ? void 0 : s.RelativeTime;
  let c;
  return typeof r == "function" && o !== null ? c = e(r, { timestamp: o }) : c = t.label ?? En(t.updatedAt, t.nowMs), e(
    "span",
    {
      className: "nm-data-age",
      "data-state": n,
      "data-source": t.source,
      title: `${t.source} · ${ko[n]}`
    },
    e("span", { className: "nm-data-age-dot", "aria-hidden": "true" }),
    e("span", { className: "nm-data-age-state" }, ko[n]),
    e("span", { "aria-hidden": "true" }, "·"),
    e("span", null, t.source),
    e("span", { "aria-hidden": "true" }, "·"),
    e("span", { className: "nm-num" }, c)
  );
}
let tn = 0;
function _o(a) {
  tn += 1;
  const t = String(a || "").replace(/[^a-zA-Z0-9_-]/g, "");
  return t ? `nm-trend-grad-${t}-${tn}` : `nm-trend-grad-${tn}`;
}
function hl(a) {
  return a === "ok" ? "var(--nm-ok)" : a === "warn" ? "var(--nm-warn)" : a === "danger" ? "var(--nm-danger)" : a === "info" ? "var(--nm-info)" : "var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))";
}
function xr(a) {
  const t = a.createElement;
  return function(n) {
    var he, ve;
    const o = typeof a.useId == "function" ? a.useId() : "", r = typeof a.useMemo == "function" ? a.useMemo(() => _o(o), []) : _o(o), [c, s] = a.useState(null), u = (n.points || []).filter(
      (I) => I && typeof I.value == "number" && Number.isFinite(I.value)
    );
    if (u.length === 0)
      return t(
        "div",
        {
          className: "ov-chart-empty",
          ...n.wrapperAttr || {}
        },
        n.emptyLabel || "Sem série temporal disponível para o período."
      );
    const l = Math.max(160, n.width ?? 680), i = Math.max(80, n.height ?? 160), m = 6, d = 6, f = 18, p = 18, g = l - m - d, C = i - f - p, _ = n.accentColor || hl(n.tone), O = n.panelBgColor || "var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))", x = n.gridColor || "var(--ov-border, var(--nm-border, var(--border-primary)))", y = n.mutedColor || "var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))", h = n.borderStrongColor || "var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))", M = n.surfaceInsetColor || "var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))", k = u.map((I) => I.value), v = typeof n.avgValue == "number" && Number.isFinite(n.avgValue) && n.avgValue > 0 ? n.avgValue : null, b = Math.max(...k, v ?? 0, 0.01), A = u.map((I, H) => {
      const W = u.length === 1 ? m + g / 2 : m + H / (u.length - 1) * g, te = f + C - I.value / b * C;
      return { x: W, y: te, pt: I };
    }), S = A[A.length - 1], L = !!(S != null && S.pt.isPartialToday && A.length >= 2), B = L ? A.slice(0, -1) : A, G = L ? A[A.length - 2] : null, E = L ? S : null, T = B.map((I, H) => `${H === 0 ? "M" : "L"}${I.x.toFixed(1)},${I.y.toFixed(1)}`).join(" "), R = B.length > 0 ? B : A, q = (f + C).toFixed(1), K = R.length >= 2 ? `${R.map((I, H) => `${H === 0 ? "M" : "L"}${I.x.toFixed(1)},${I.y.toFixed(1)}`).join(" ")} L${R[R.length - 1].x.toFixed(1)},${q} L${R[0].x.toFixed(1)},${q} Z` : "", oe = v !== null ? f + C - v / b * C : null, F = c !== null && A[c] ? A[c] : null, ee = ((he = u[0]) == null ? void 0 : he.label) || "", P = u.length >= 3 && ((ve = u[Math.floor(u.length / 2)]) == null ? void 0 : ve.label) || "", ue = S != null && S.pt.isPartialToday ? "hoje, parcial" : (S == null ? void 0 : S.pt.label) || "", ge = u.length > 1 ? g / (u.length - 1) : g;
    return t(
      "div",
      {
        className: "ov-chart-wrap",
        style: { position: "relative", width: "100%", minWidth: 0 },
        onMouseLeave: () => s(null),
        ...n.wrapperAttr || {}
      },
      F && t(
        "div",
        {
          className: "ov-chart-tooltip",
          "data-chart-tooltip": "true",
          style: {
            position: "absolute",
            top: "6px",
            right: "8px",
            background: M,
            border: `1px solid ${h}`,
            borderRadius: "10px",
            padding: "6px 10px",
            fontSize: "12px",
            pointerEvents: "none",
            zIndex: 2,
            fontVariantNumeric: "tabular-nums"
          }
        },
        t(
          "div",
          { style: { fontWeight: 600 } },
          F.pt.tooltipTitle || (F.pt.isPartialToday ? `${F.pt.label} (hoje, parcial)` : F.pt.label)
        ),
        F.pt.tooltipValue && t("div", null, F.pt.tooltipValue),
        F.pt.tooltipSub && t(
          "div",
          { style: { color: y, fontSize: "11px" } },
          F.pt.tooltipSub
        )
      ),
      t(
        "svg",
        {
          className: "ov-chart-svg",
          style: { width: "100%", height: "auto", display: "block", overflow: "visible" },
          viewBox: `0 0 ${l} ${i}`,
          role: "img",
          "aria-label": n.ariaLabel || "Gráfico de tendência"
        },
        t(
          "defs",
          null,
          t(
            "linearGradient",
            { id: r, x1: "0", y1: "0", x2: "0", y2: "1" },
            t("stop", {
              offset: "0%",
              style: { stopColor: _, stopOpacity: 0.28 }
            }),
            t("stop", {
              offset: "100%",
              style: { stopColor: _, stopOpacity: 0 }
            })
          )
        ),
        // Linha de base
        t("line", {
          x1: m,
          y1: f + C,
          x2: l - d,
          y2: f + C,
          stroke: x,
          style: { strokeWidth: 1 }
        }),
        // Área com degradê do acento
        K && t("path", {
          d: K,
          fill: `url(#${r})`
        }),
        // Linha média tracejada opcional
        oe !== null && t(
          "g",
          { "data-avg-line": "true" },
          t("line", {
            x1: m,
            y1: oe.toFixed(1),
            x2: l - d,
            y2: oe.toFixed(1),
            stroke: y,
            style: { strokeWidth: 1, strokeDasharray: "4 4", opacity: 0.75 }
          }),
          n.avgLabel && t(
            "text",
            {
              x: (l - d - 6).toFixed(1),
              y: Math.max(12, oe - 5).toFixed(1),
              textAnchor: "end",
              style: {
                textAnchor: "end",
                fontSize: "10.5px",
                fill: y
              }
            },
            n.avgLabel
          )
        ),
        // Curva sólida (2 px)
        T && t("path", {
          d: T,
          fill: "none",
          stroke: _,
          style: {
            strokeWidth: 2,
            strokeLinecap: "round",
            strokeLinejoin: "round"
          }
        }),
        // Segmento tracejado para "hoje, parcial" + ponto final vazado
        G && E && t(
          "g",
          { "data-partial-today-segment": "true" },
          t("line", {
            x1: G.x.toFixed(1),
            y1: G.y.toFixed(1),
            x2: E.x.toFixed(1),
            y2: E.y.toFixed(1),
            stroke: _,
            style: {
              strokeWidth: 2,
              strokeDasharray: "4 4",
              strokeLinecap: "round"
            }
          }),
          t("circle", {
            cx: E.x.toFixed(1),
            cy: E.y.toFixed(1),
            r: "4",
            fill: O,
            stroke: _,
            style: { strokeWidth: 2 }
          })
        ),
        // Ponto final vazado quando série não tem segmento parcial tracejado
        !L && S && t("circle", {
          cx: S.x.toFixed(1),
          cy: S.y.toFixed(1),
          r: "4",
          fill: O,
          stroke: _,
          style: { strokeWidth: 2 }
        }),
        // Ponto destacado no hover
        F && t(
          "g",
          null,
          t("line", {
            x1: F.x.toFixed(1),
            y1: f,
            x2: F.x.toFixed(1),
            y2: f + C,
            stroke: h,
            style: { strokeWidth: 1, strokeDasharray: "2 2" }
          }),
          t("circle", {
            cx: F.x.toFixed(1),
            cy: F.y.toFixed(1),
            r: "4.5",
            fill: _,
            stroke: O,
            style: { strokeWidth: 2 }
          })
        ),
        // Colunas interativas de hover/focus por ponto
        A.map(
          (I, H) => t("rect", {
            key: I.pt.id || `${I.pt.label}-${H}`,
            x: Math.max(0, I.x - ge / 2).toFixed(1),
            y: 0,
            width: Math.max(10, ge).toFixed(1),
            height: i,
            fill: "transparent",
            style: { cursor: "crosshair" },
            onMouseEnter: () => s(H),
            onFocus: () => s(H),
            tabIndex: 0,
            "aria-label": I.pt.tooltipValue ? `${I.pt.tooltipTitle || I.pt.label}: ${I.pt.tooltipValue}` : I.pt.label
          })
        )
      ),
      t(
        "div",
        {
          className: "ov-chart-axis",
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "11px",
            color: y,
            marginTop: "4px",
            fontVariantNumeric: "tabular-nums"
          }
        },
        t("span", null, ee),
        P ? t("span", null, P) : null,
        t(
          "span",
          {
            style: S != null && S.pt.isPartialToday ? { color: "var(--ov-fg-sec, var(--nm-fg, inherit))", fontWeight: 500 } : void 0
          },
          ue
        )
      )
    );
  };
}
const vl = [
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
], bl = [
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
function Ne(a) {
  if (typeof a == "number" && Number.isFinite(a)) return a;
  if (typeof a == "string" && a.trim() !== "") {
    const t = Number(a);
    if (Number.isFinite(t)) return t;
  }
  return null;
}
function Dt(a) {
  const t = Ne(a);
  if (t === null) return "—";
  const e = Math.abs(t), n = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(e);
  return t < 0 ? `-US$ ${n}` : `US$ ${n}`;
}
function xt(a) {
  const t = Ne(a);
  return t === null ? "—" : new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(Math.round(t));
}
function hn(a) {
  const t = Ne(a);
  if (t === null) return "—";
  const e = Math.abs(t), n = t < 0 ? "-" : "";
  return e >= 1e9 ? `${n}${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(e / 1e9)}B` : e >= 1e6 ? `${n}${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(e / 1e6)}M` : e >= 1e3 ? `${n}${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(e / 1e3)}k` : xt(t);
}
function vn(a) {
  const t = Ne(a);
  return t === null || t < 0 ? "—" : t >= 1e3 ? `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  }).format(t / 1e3)} s` : `${Math.round(t)} ms`;
}
function Fa(a, t = 1) {
  const e = Ne(a);
  return e === null ? "—" : `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: t,
    maximumFractionDigits: t
  }).format(e)}%`;
}
function So(a) {
  const t = a.getUTCDate(), e = vl[a.getUTCMonth()] ?? "";
  return `${t} de ${e}`;
}
function xl(a) {
  const t = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(a || "").trim());
  if (!t) return String(a || "");
  const e = Number(t[3]), n = Number(t[2]) - 1, o = bl[n] ?? t[2];
  return `${e} ${o}`;
}
function kr(a) {
  const t = new Date(a), e = t.getUTCFullYear(), n = String(t.getUTCMonth() + 1).padStart(2, "0"), o = String(t.getUTCDate()).padStart(2, "0");
  return `${e}-${n}-${o}`;
}
function kl(a, t) {
  const e = /^(\d{4})-(\d{2})-(\d{2})/.exec(a);
  if (!e) return a;
  const n = Date.UTC(Number(e[1]), Number(e[2]) - 1, Number(e[3]));
  return kr(n + t * 864e5);
}
function It(a, t) {
  const e = (t == null ? void 0 : t.http_status) ?? null, n = String((t == null ? void 0 : t.message) || "").trim();
  return jt(e, n) || n === pt ? pt : e === 403 ? `Não foi possível carregar ${a}: sem permissão (HTTP 403).` : typeof e == "number" && e > 0 ? `Não foi possível carregar ${a}: HTTP ${e}.` : n ? `Não foi possível carregar ${a}: ${n}.` : `Não foi possível carregar ${a}.`;
}
function _r(a, t) {
  if (!Array.isArray(a) || a.length === 0) return [];
  const e = /* @__PURE__ */ new Map();
  for (const n of a) {
    const o = String((n == null ? void 0 : n.date) || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(o) || o > t) continue;
    const r = Math.max(0, Ne(n.actual_cost) ?? Ne(n.cost) ?? 0), c = Math.max(
      0,
      Ne(n.total_tokens) ?? (Ne(n.input_tokens) ?? 0) + (Ne(n.output_tokens) ?? 0)
    ), s = Math.max(0, Ne(n.requests) ?? 0), u = e.get(o);
    u ? (u.cost += r, u.tokens += c, u.requests += s) : e.set(o, {
      date: o,
      labelShort: xl(o),
      cost: r,
      tokens: c,
      requests: s,
      isPartialToday: o === t
    });
  }
  return Array.from(e.values()).sort((n, o) => n.date.localeCompare(o.date));
}
function Sr(a, t, e = 7) {
  const n = a.filter((d) => !d.isPartialToday && d.date < t).sort((d, f) => d.date.localeCompare(f.date));
  if (n.length === 0)
    return {
      avgDailyCost: null,
      avgDailyTokens: null,
      avgDailyRequests: null,
      completeDaysUsed: 0,
      hasHistory: !1
    };
  const o = n.slice(-Math.max(1, e)), r = o.length, c = o.reduce((d, f) => d + f.cost, 0), s = o.reduce((d, f) => d + f.tokens, 0), u = o.reduce((d, f) => d + f.requests, 0), l = c / r, i = s / r, m = u / r;
  return {
    avgDailyCost: l,
    avgDailyTokens: i,
    avgDailyRequests: m,
    completeDaysUsed: r,
    hasHistory: l > 0
  };
}
function wr(a, t, e = Date.now()) {
  if (a === null || !Number.isFinite(a))
    return {
      days: null,
      avgDailyCost: t,
      estimatedDateLabel: null,
      sentence: "Ainda sem histórico para estimar a duração do saldo",
      hasHistory: !1
    };
  if (t === null || !Number.isFinite(t) || t <= 0)
    return {
      days: null,
      avgDailyCost: null,
      estimatedDateLabel: null,
      sentence: "Ainda sem histórico para estimar a duração do saldo",
      hasHistory: !1
    };
  const o = Math.max(0, a) / t, r = Math.floor(o), c = Dt(t);
  if (r <= 0)
    return {
      days: 0,
      avgDailyCost: t,
      estimatedDateLabel: So(new Date(e)),
      sentence: `No ritmo dos últimos 7 dias (${c}/dia), o saldo deve se esgotar hoje.`,
      hasHistory: !0
    };
  const s = new Date(e + r * 864e5), u = So(s), l = r === 1 ? "dia" : "dias";
  return {
    days: r,
    avgDailyCost: t,
    estimatedDateLabel: u,
    sentence: `No ritmo dos últimos 7 dias (${c}/dia), dura cerca de ${xt(r)} ${l} — até ${u}.`,
    hasHistory: !0
  };
}
const _l = 2 * 60 * 60 * 1e3, Sl = 24 * 60 * 60 * 1e3;
function Kt(a, t, e = !0, n = /* @__PURE__ */ new Date()) {
  const o = n instanceof Date ? n : new Date(n);
  if (!Number.isFinite(o.getTime()))
    return { pct: null, label: "", tone: "neutral" };
  const r = ((o.getHours() * 60 + o.getMinutes()) * 60 + o.getSeconds()) * 1e3 + o.getMilliseconds();
  if (r < _l)
    return { pct: null, label: "", tone: "neutral" };
  if (a === null || t === null || !Number.isFinite(a) || !Number.isFinite(t) || t <= 0)
    return { pct: null, label: "", tone: "neutral" };
  const c = Math.min(1, r / Sl), s = t * c;
  if (s <= 0)
    return { pct: null, label: "", tone: "neutral" };
  const u = (a - s) / s * 100, l = Math.round(u), m = `${l > 0 ? "+" : l < 0 ? "−" : ""}${Math.abs(l)}% contra o mesmo horário`;
  let d = "neutral";
  return e ? d = l <= 0 ? "ok" : "warn" : d = l >= 0 ? "ok" : "warn", { pct: u, label: m, tone: d };
}
function Cr(a) {
  var i, m, d;
  const t = /* @__PURE__ */ new Map(), e = (f, p) => {
    const g = String(p || f).trim() || f, C = g.toLowerCase();
    let _ = t.get(C);
    return _ || (_ = { id: f, name: g, costUsd: 0, requests: 0, tokens: 0 }, t.set(C, _)), _;
  };
  if (Array.isArray(a.snapshotGroups) && a.snapshotGroups.length > 0)
    for (const f of a.snapshotGroups) {
      const p = String(f.group_name || (f.group_id ? `Grupo #${f.group_id}` : "Sem grupo")).trim(), g = e(String(f.group_id ?? p), p);
      g.costUsd += Math.max(0, Ne(f.actual_cost) ?? Ne(f.cost) ?? 0), g.requests += Math.max(0, Ne(f.requests) ?? 0), g.tokens += Math.max(0, Ne(f.total_tokens) ?? 0);
    }
  else if (Array.isArray(a.apiKeys) && a.apiKeys.length > 0 && ((i = a.apiKeysUsage) != null && i.stats))
    for (const f of a.apiKeys) {
      const p = String(((m = f.group) == null ? void 0 : m.name) || (f.group_id ? `Grupo #${f.group_id}` : f.name || `Chave #${f.id}`)), g = e(String(f.group_id ?? f.id), p), C = a.apiKeysUsage.stats[String(f.id)];
      C && (g.costUsd += Math.max(0, Ne(C.total_actual_cost) ?? 0));
    }
  if (Array.isArray(a.apiKeys))
    for (const f of a.apiKeys)
      (d = f.group) != null && d.name && e(String(f.group_id ?? f.group.id ?? f.group.name), f.group.name);
  if (Array.isArray(a.availableChannels))
    for (const f of a.availableChannels) {
      const p = String(f.name || f.platform || "").trim();
      p && e(String(f.id ?? p), p);
    }
  const n = Array.from(t.values()).sort((f, p) => p.costUsd !== f.costUsd ? p.costUsd - f.costUsd : f.name.localeCompare(p.name)), o = n.reduce((f, p) => f + p.costUsd, 0), r = n.map((f) => {
    const p = f.costUsd <= 0 && f.requests <= 0, g = o > 0 ? f.costUsd / o * 100 : 0;
    return {
      id: f.id,
      name: f.name,
      costUsd: f.costUsd,
      requests: f.requests,
      tokens: f.tokens,
      sharePct: g,
      unused: p,
      subtitle: p ? "sem uso" : f.requests > 0 ? `${xt(f.requests)} ${f.requests === 1 ? "requisição" : "requisições"}` : ""
    };
  }), c = /* @__PURE__ */ new Map();
  if (Array.isArray(a.snapshotModels))
    for (const f of a.snapshotModels) {
      const p = String(f.model || "").trim();
      if (!p) continue;
      const g = p.toLowerCase();
      let C = c.get(g);
      C || (C = { id: p, name: p, costUsd: 0, requests: 0, tokens: 0 }, c.set(g, C)), C.costUsd += Math.max(0, Ne(f.actual_cost) ?? Ne(f.cost) ?? 0), C.requests += Math.max(0, Ne(f.requests) ?? 0), C.tokens += Math.max(0, Ne(f.total_tokens) ?? 0);
    }
  const s = Array.from(c.values()).sort((f, p) => p.costUsd !== f.costUsd ? p.costUsd - f.costUsd : f.name.localeCompare(p.name)), u = s.reduce((f, p) => f + p.costUsd, 0), l = s.map((f) => {
    const p = f.costUsd <= 0 && f.requests <= 0, g = u > 0 ? f.costUsd / u * 100 : 0;
    return {
      id: f.id,
      name: f.name,
      costUsd: f.costUsd,
      requests: f.requests,
      tokens: f.tokens,
      sharePct: g,
      unused: p,
      subtitle: p ? "sem uso" : f.requests > 0 ? `${xt(f.requests)} ${f.requests === 1 ? "requisição" : "requisições"}` : ""
    };
  });
  return {
    groups: r,
    models: l,
    totalGroupCostUsd: o,
    totalModelCostUsd: u
  };
}
function wl(a, t) {
  const e = String(a || "").toLowerCase();
  return e === "critical" || e === "error" ? "err" : e === "warning" || e === "degraded" ? "warn" : e === "healthy" || e === "ok" ? "ok" : typeof t == "number" ? t < 95 ? "err" : t < 99 ? "warn" : "ok" : "ok";
}
function Mr(a) {
  return a === "err" ? "Crítico" : a === "warn" ? "Instável" : "Estável";
}
function Cl(a, t, e, n) {
  const o = a.toLowerCase();
  if (Array.isArray(t) && t.length > 0) {
    for (const c of t) {
      if (c.ignored) continue;
      const s = (c.details || []).find(
        (u) => u.platform && u.platform.toLowerCase() === o
      );
      if (s) {
        const u = s.status_code ? `HTTP ${s.status_code}` : "", l = c.category || "erro upstream";
        return u ? `${l} (${u})` : l;
      }
    }
    const r = t.find((c) => !c.ignored);
    if (r && e !== null && e > 0)
      return `${r.category} (${Fa(Pt(r.rate), 1)})`;
  }
  return e !== null && e >= 1 ? `Taxa de erro elevada (${Fa(e, 1)})` : n !== null && n >= 2500 ? `Latência inicial alta (TTFT p50 ${vn(n)})` : null;
}
function Ml(a) {
  var s, u, l, i, m, d, f, p, g, C, _, O, x, y, h, M, k, v;
  if (!a) return [];
  const t = ((u = (s = a.errors) == null ? void 0 : s.data) == null ? void 0 : u.items) || [], e = ((i = (l = a.matrix) == null ? void 0 : l.data) == null ? void 0 : i.items) || [], n = ((d = (m = a.models) == null ? void 0 : m.data) == null ? void 0 : d.items) || [], o = /* @__PURE__ */ new Map(), r = { ok: 0, warn: 1, err: 2 }, c = (b, A, S, L, B, G, E, T) => {
    const R = A.toLowerCase(), q = Math.max(1, L || 1), K = Pt(B), oe = Pt(G), F = wl(T, K);
    let ee = o.get(R);
    ee || (ee = {
      id: b,
      name: A,
      platform: S,
      weightSum: 0,
      successWeighted: 0,
      errorWeighted: 0,
      ttftValues: [],
      worstTone: F
    }, o.set(R, ee)), ee.weightSum += q, K !== null && (ee.successWeighted += K * q), oe !== null && (ee.errorWeighted += oe * q), typeof E == "number" && Number.isFinite(E) && ee.ttftValues.push(E), r[F] > r[ee.worstTone] && (ee.worstTone = F);
  };
  if (e.length > 0)
    for (const b of e) {
      const A = b.group_name || b.platform || "Grupo";
      c(
        String(b.group_id ?? b.platform ?? A),
        A,
        b.platform || A,
        ((f = b.metrics) == null ? void 0 : f.request_count) || 0,
        (p = b.metrics) == null ? void 0 : p.success_rate,
        (g = b.metrics) == null ? void 0 : g.error_rate,
        (_ = (C = b.metrics) == null ? void 0 : C.ttft) == null ? void 0 : _.p50_ms,
        (O = b.health) == null ? void 0 : O.overall
      );
    }
  else if (n.length > 0)
    for (const b of n) {
      const A = b.platform || "Gateway";
      c(
        A,
        A,
        A,
        ((x = b.metrics) == null ? void 0 : x.request_count) || 0,
        (y = b.metrics) == null ? void 0 : y.success_rate,
        (h = b.metrics) == null ? void 0 : h.error_rate,
        (k = (M = b.metrics) == null ? void 0 : M.ttft) == null ? void 0 : k.p50_ms,
        (v = b.health) == null ? void 0 : v.overall
      );
    }
  return Array.from(o.values()).map((b) => {
    const A = b.weightSum > 0 ? b.successWeighted / b.weightSum : null, S = b.weightSum > 0 ? b.errorWeighted / b.weightSum : null, L = b.ttftValues.length > 0 ? b.ttftValues.reduce((G, E) => G + E, 0) / b.ttftValues.length : null, B = b.worstTone !== "ok" ? Cl(b.platform, t, S, L) : null;
    return {
      id: b.id,
      name: b.name,
      tone: b.worstTone,
      statusLabel: Mr(b.worstTone),
      availabilityPct: A,
      ttftP50Ms: L,
      errorRatePct: S,
      cause: B
    };
  }).sort((b, A) => r[A.tone] !== r[b.tone] ? r[A.tone] - r[b.tone] : b.name.localeCompare(A.name));
}
function Ar(a) {
  if (!a || typeof a != "object") return a;
  const t = a.host;
  return !t || typeof t.request != "function" ? a : {
    ...a,
    host: {
      ...t,
      request: (e) => t.request(e)
    }
  };
}
function qe(a, t) {
  const e = t instanceof Error ? t.message : String(t || "Erro inesperado");
  return {
    status: "error",
    data: null,
    fetched_at: null,
    source: "none",
    route: a,
    error: { http_status: null, message: e }
  };
}
function bn(a, t) {
  return {
    status: a.status,
    data: a.data ? t(a.data) : null,
    fetched_at: a.fetched_at,
    source: a.source,
    route: a.route,
    error: a.error
  };
}
function Al(a) {
  return a.map((t) => {
    const e = t.availabilityPct, n = e === null ? "ok" : e < 95 ? "err" : e < 99 ? "warn" : "ok", o = e !== null ? Math.max(0, Math.round((100 - e) * 10) / 10) : null;
    return {
      id: t.id,
      name: t.label,
      tone: n,
      statusLabel: Mr(n),
      availabilityPct: e,
      ttftP50Ms: t.p50Ms,
      errorRatePct: o,
      cause: n !== "ok" && o !== null ? `Taxa de erro local de ${Fa(o, 1)}` : null
    };
  });
}
async function Nl(a, t, e, n, o, r) {
  var K, oe, F, ee;
  const c = Et(a, {
    mcpUrl: t.mcpUrl,
    getToken: () => r,
    storage: t.storage,
    now: () => e,
    userAgent: "BuzzDesktop/3.0"
  }), [s, u, l, i, m, d, f] = await Promise.all([
    c.getProfile().catch((P) => qe("mcp:user_get_profile", P)),
    c.getDashboard().catch((P) => qe("mcp:user_get_dashboard", P)),
    c.fetchDailyUsageCurve({
      start_date: o,
      end_date: n,
      todayDateKey: n
    }).catch((P) => qe("mcp:user_get_usage_stats", P)),
    c.listGroups().catch((P) => qe("mcp:user_list_groups", P)),
    c.listApiKeys({ page: 1, page_size: 100 }).catch((P) => qe("mcp:user_list_api_keys", P)),
    c.fetchPaginatedUsageLogs({
      start_date: o,
      end_date: n,
      maxPages: t.usageMaxPages ?? 5,
      pageSize: 100
    }).catch((P) => qe("mcp:user_list_usage", P)),
    yi(a, { now: () => e }).catch(
      (P) => qe("local:router-telemetry", P)
    )
  ]), p = Ne((K = s.data) == null ? void 0 : K.balance), g = p !== null && s.data ? bn(s, (P) => {
    var ue;
    return {
      balanceUsd: p,
      username: P.username ?? null,
      email: P.email ?? null,
      activeApiKeys: Ne(((ue = u.data) == null ? void 0 : ue.active_api_keys) ?? P.active_api_keys)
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
  }, C = _r((oe = l.data) == null ? void 0 : oe.trend, n), _ = Sr(C, n, 7), O = wr(((F = g.data) == null ? void 0 : F.balanceUsd) ?? null, _.avgDailyCost, e), x = l.status === "error" && C.length === 0 ? {
    status: "error",
    data: null,
    fetched_at: l.fetched_at,
    source: l.source,
    route: l.route,
    error: l.error
  } : {
    status: C.length === 0 && l.status === "live" ? "empty" : l.status,
    data: { points: C, average7d: _, runway: O },
    fetched_at: l.fetched_at,
    source: l.source,
    route: l.route,
    error: l.error
  }, y = C.find((P) => P.isPartialToday) ?? null, h = u.status === "error" && !y ? {
    status: "error",
    data: null,
    fetched_at: u.fetched_at,
    source: u.source,
    route: u.route,
    error: u.error
  } : (() => {
    const P = u.data, ue = Ne(P == null ? void 0 : P.today_actual_cost) ?? Ne(P == null ? void 0 : P.today_cost) ?? (y ? y.cost : null), ge = Ne(P == null ? void 0 : P.today_tokens) ?? (y ? y.tokens : null), he = Ne(P == null ? void 0 : P.today_requests) ?? (y ? y.requests : null), ve = Ne(P == null ? void 0 : P.average_duration_ms);
    return {
      status: u.status === "error" ? "stale" : u.status,
      data: {
        costUsd: ue,
        tokens: ge,
        requests: he,
        ttftMs: ve,
        costDelta: Kt(ue, _.avgDailyCost, !0, e),
        tokensDelta: Kt(ge, _.avgDailyTokens, !0, e),
        requestsDelta: Kt(he, _.avgDailyRequests, !0, e)
      },
      fetched_at: u.fetched_at ?? x.fetched_at,
      source: u.source,
      route: u.route,
      error: u.error
    };
  })(), M = {}, k = [];
  for (const P of Array.isArray(i.data) ? i.data : [])
    P && typeof P.id == "number" && P.name && (M[P.id] = String(P.name)), P && (P.name || P.platform) && k.push({
      name: String(P.name || P.platform),
      description: String(P.description || ""),
      platforms: []
    });
  const v = Array.isArray((ee = m.data) == null ? void 0 : ee.items) ? m.data.items : [], b = d.data, A = ((b == null ? void 0 : b.byGroup) || []).map((P) => ({
    group_id: P.group_id ?? 0,
    group_name: P.group_id && M[P.group_id] || P.group_name,
    requests: P.requests,
    total_tokens: P.total_tokens,
    cost: P.cost,
    actual_cost: P.actual_cost
  })), S = (b == null ? void 0 : b.byModel) || [], L = {
    ...Cr({
      snapshotGroups: A,
      snapshotModels: S,
      apiKeys: v,
      availableChannels: k
    }),
    sampleNotice: (b == null ? void 0 : b.notice) ?? null
  }, B = L.groups.length > 0 || L.models.length > 0, G = d.status === "error" && !B ? {
    status: "error",
    data: null,
    fetched_at: d.fetched_at,
    source: d.source,
    route: d.route,
    error: d.error
  } : {
    status: B ? d.status === "error" ? "stale" : d.status : "empty",
    data: L,
    fetched_at: d.fetched_at ?? i.fetched_at,
    source: d.source !== "none" ? d.source : i.source,
    route: "mcp:user_list_usage",
    error: d.error
  }, E = Array.isArray(f.data) ? f.data : [], T = Al(E), R = {
    status: T.length > 0 ? "live" : "empty",
    data: T,
    fetched_at: f.fetched_at,
    source: T.length > 0 ? "mcp" : "none",
    route: "local:router-telemetry"
  };
  let q;
  if (d.status === "error" && !b)
    q = {
      status: "error",
      data: null,
      fetched_at: d.fetched_at,
      source: d.source,
      route: d.route,
      error: d.error
    };
  else {
    const P = (b == null ? void 0 : b.byAgent) ?? Da([]), ue = P.totals.attributed_requests > 0;
    q = {
      status: ue ? d.status === "stale" ? "stale" : "live" : "empty",
      data: {
        report: P,
        hasAttributedAgents: ue,
        sampleNotice: (b == null ? void 0 : b.notice) ?? null
      },
      fetched_at: d.fetched_at,
      source: d.source,
      route: "mcp:user_list_usage",
      error: d.error
    };
  }
  return {
    generatedAt: new Date(e).toISOString(),
    todayDateKey: n,
    balance: g,
    trend: x,
    today: h,
    money: G,
    health: R,
    agents: q
  };
}
async function Tl(a, t) {
  var oe, F, ee, P, ue, ge, he, ve, I, H, W, te, j, ce;
  const e = t.nowMs ?? Date.now(), n = kr(e), o = kl(n, -29), r = String(t.token || "").trim();
  if (!t.client && zt(r, t.preferMcp))
    return Nl(a, t, e, n, o, r);
  const c = t.client ?? Wt(a, {
    getToken: () => r,
    baseUrl: t.baseUrl,
    storage: t.storage,
    now: () => new Date(e),
    userAgent: "BuzzDesktop/3.0"
  }), s = Ar(a), u = t.channelMonitorFetcher ?? hr, [
    l,
    i,
    m,
    d,
    f,
    p,
    g,
    C
  ] = await Promise.all([
    c.getUserProfile().catch((Y) => qe("/user/profile", Y)),
    c.getWalletBalance().catch((Y) => qe("/wallet/balance", Y)),
    c.getDashboardStats().catch((Y) => qe("/usage/dashboard/stats", Y)),
    c.getDashboardSnapshotV2({
      start_date: o,
      end_date: n,
      granularity: "day",
      include_trend: !0,
      include_model_stats: !0,
      include_group_stats: !0
    }).catch((Y) => qe("/usage/dashboard/snapshot-v2", Y)),
    c.listApiKeys({ page: 1, page_size: 100 }).catch((Y) => qe("/keys", Y)),
    c.listAvailableChannels().catch((Y) => qe("/groups/available", Y)),
    c.listUsage({
      start_date: o,
      end_date: n,
      page: 1,
      page_size: 200
    }).catch((Y) => qe("/usage", Y)),
    u(s, r, { range: "24h" }, "platform_group_model").catch(
      (Y) => ({ __error: Y })
    )
  ]);
  let _ = null;
  (d.status === "error" || !d.data || !Array.isArray(d.data.trend)) && (_ = await c.getDashboardTrend({
    start_date: o,
    end_date: n,
    granularity: "day"
  }).catch(() => null));
  const O = Array.isArray((oe = f.data) == null ? void 0 : oe.items) ? f.data.items : [];
  let x = null;
  if ((!((F = d.data) != null && F.groups) || d.data.groups.length === 0) && O.length > 0) {
    const Y = O.map((ie) => ie.id).filter((ie) => typeof ie == "number" && ie > 0).slice(0, 100);
    if (Y.length > 0) {
      const ie = await c.getApiKeysUsage(Y).catch(() => null);
      ie != null && ie.data && (x = ie.data);
    }
  }
  let y;
  const h = Ne((ee = l.data) == null ? void 0 : ee.balance), M = Ne((P = i.data) == null ? void 0 : P.balance_usd);
  h !== null && l.data ? y = bn(l, (Y) => ({
    balanceUsd: h,
    username: Y.username ?? null,
    email: Y.email ?? null,
    activeApiKeys: Ne(Y.active_api_keys)
  })) : M !== null && i.data ? y = bn(i, () => {
    var Y, ie, N;
    return {
      balanceUsd: M,
      username: ((Y = l.data) == null ? void 0 : Y.username) ?? null,
      email: ((ie = l.data) == null ? void 0 : ie.email) ?? null,
      activeApiKeys: Ne((N = l.data) == null ? void 0 : N.active_api_keys)
    };
  }) : l.status === "error" ? y = {
    status: "error",
    data: null,
    fetched_at: l.fetched_at,
    source: l.source,
    route: l.route,
    error: l.error
  } : i.status === "error" ? y = {
    status: "error",
    data: null,
    fetched_at: i.fetched_at,
    source: i.source,
    route: i.route,
    error: i.error
  } : y = {
    status: "empty",
    data: { balanceUsd: null, username: null, email: null, activeApiKeys: null },
    fetched_at: l.fetched_at ?? i.fetched_at,
    source: l.source,
    route: "/user/profile"
  };
  const k = (ue = d.data) != null && ue.trend && d.data.trend.length > 0 ? d.data.trend : ((ge = _ == null ? void 0 : _.data) == null ? void 0 : ge.trend) ?? null, v = (he = d.data) != null && he.trend && d.data.trend.length > 0 ? d : _ ?? d, b = _r(k, n), A = Sr(b, n, 7), S = wr(
    ((ve = y.data) == null ? void 0 : ve.balanceUsd) ?? null,
    A.avgDailyCost,
    e
  ), L = v.status === "error" && b.length === 0 ? {
    status: "error",
    data: null,
    fetched_at: v.fetched_at,
    source: v.source,
    route: v.route,
    error: v.error
  } : {
    status: b.length === 0 && v.status === "live" ? "empty" : v.status,
    data: { points: b, average7d: A, runway: S },
    fetched_at: v.fetched_at,
    source: v.source,
    route: v.route,
    error: v.error
  }, B = b.find((Y) => Y.isPartialToday) ?? null, G = m.status === "error" && !B ? {
    status: "error",
    data: null,
    fetched_at: m.fetched_at,
    source: m.source,
    route: m.route,
    error: m.error
  } : (() => {
    var Fe, Q, D, ke;
    const Y = m.data, ie = Ne(Y == null ? void 0 : Y.today_actual_cost) ?? Ne(Y == null ? void 0 : Y.today_cost) ?? (B ? B.cost : null), N = Ne(Y == null ? void 0 : Y.today_tokens) ?? (B ? B.tokens : null), se = Ne(Y == null ? void 0 : Y.today_requests) ?? (B ? B.requests : null), Te = (C && !C.__error ? Ne((ke = (D = (Q = (Fe = C.snapshot) == null ? void 0 : Fe.data) == null ? void 0 : Q.metrics) == null ? void 0 : D.ttft) == null ? void 0 : ke.p50_ms) : null) ?? Ne(Y == null ? void 0 : Y.average_duration_ms);
    return {
      status: m.status === "error" ? "stale" : m.status,
      data: {
        costUsd: ie,
        tokens: N,
        requests: se,
        ttftMs: Te,
        costDelta: Kt(ie, A.avgDailyCost, !0, e),
        tokensDelta: Kt(N, A.avgDailyTokens, !0, e),
        requestsDelta: Kt(se, A.avgDailyRequests, !0, e)
      },
      fetched_at: m.fetched_at ?? L.fetched_at,
      source: m.source,
      route: m.route,
      error: m.error
    };
  })(), E = Cr({
    snapshotGroups: (I = d.data) == null ? void 0 : I.groups,
    snapshotModels: (H = d.data) == null ? void 0 : H.models,
    apiKeys: O,
    apiKeysUsage: x,
    availableChannels: p.data ?? void 0
  }), T = E.groups.length > 0 || E.models.length > 0, R = d.status === "error" && !T ? {
    status: "error",
    data: null,
    fetched_at: d.fetched_at,
    source: d.source,
    route: d.route,
    error: d.error
  } : {
    status: T ? d.status : "empty",
    data: E,
    fetched_at: d.fetched_at ?? f.fetched_at,
    source: d.source,
    route: d.route,
    error: d.error
  };
  let q;
  if (C && C.__error)
    q = qe(
      "/channel-monitor-v2/matrix",
      C.__error
    );
  else {
    const Y = C, ie = Ml(Y), N = ((W = Y.matrix) == null ? void 0 : W.status) !== "empty" ? Y.matrix : Y.models, se = ((te = Y.matrix) == null ? void 0 : te.status) !== "empty" ? "/channel-monitor-v2/matrix" : "/channel-monitor-v2/models";
    ie.length === 0 && (N == null ? void 0 : N.status) === "error" ? q = {
      status: "error",
      data: null,
      fetched_at: N.fetched_at,
      source: "none",
      route: se,
      error: {
        http_status: N.http_status ?? null,
        message: N.error || "Falha ao carregar saúde dos grupos"
      }
    } : q = {
      status: ie.length === 0 ? "empty" : (N == null ? void 0 : N.status) === "stale" ? "stale" : "live",
      data: ie,
      fetched_at: (N == null ? void 0 : N.fetched_at) ?? ((j = Y.snapshot) == null ? void 0 : j.fetched_at) ?? null,
      source: (N == null ? void 0 : N.status) === "stale" ? "cache" : "channel-monitor-v2",
      route: se,
      error: N != null && N.error ? { http_status: N.http_status ?? null, message: N.error } : void 0
    };
  }
  let K;
  if (g.status === "error" && !g.data)
    K = {
      status: "error",
      data: null,
      fetched_at: g.fetched_at,
      source: g.source,
      route: g.route,
      error: g.error
    };
  else {
    const Y = Array.isArray((ce = g.data) == null ? void 0 : ce.items) ? g.data.items : [], ie = Da(Y), N = ie.totals.attributed_requests > 0;
    K = {
      status: N ? g.status === "stale" ? "stale" : "live" : "empty",
      data: {
        report: ie,
        hasAttributedAgents: N
      },
      fetched_at: g.fetched_at,
      source: g.source,
      route: g.route,
      error: g.error
    };
  }
  return {
    generatedAt: new Date(e).toISOString(),
    todayDateKey: n,
    balance: y,
    trend: L,
    today: G,
    money: R,
    health: q,
    agents: K
  };
}
const dt = Object.freeze({
  dark: { ok: "#4cc38a", warn: "#e0a43a", err: "#e5484d" },
  light: { ok: "#1f9d63", warn: "#b7791f", err: "#d13438" }
}), zl = `
[data-overview-tab] {
  --ov-ok: var(--green-11, ${dt.dark.ok});
  --ov-warn: var(--amber-11, ${dt.dark.warn});
  --ov-err: var(--red-11, ${dt.dark.err});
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
    --ov-ok: var(--green-11, ${dt.light.ok});
    --ov-warn: var(--amber-11, ${dt.light.warn});
    --ov-err: var(--red-11, ${dt.light.err});
  }
}

[data-theme="light"] [data-overview-tab],
[data-overview-tab][data-theme="light"] {
  --ov-ok: var(--green-11, ${dt.light.ok});
  --ov-warn: var(--amber-11, ${dt.light.warn});
  --ov-err: var(--red-11, ${dt.light.err});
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
function El(a, t, e, n) {
  const o = a.createElement, r = Ra(e), c = t == null ? void 0 : t.RelativeTime;
  return typeof c == "function" && r !== null ? o(c, { timestamp: r }) : En(e, n);
}
function wo(a, t) {
  return t === "tokens" ? a.tokens : t === "requests" ? a.requests : a.cost;
}
function Co(a, t) {
  return t === "tokens" ? hn(a) : t === "requests" ? xt(a) : Dt(a);
}
function Pl(a, t) {
  var n;
  const e = (n = a == null ? void 0 : a.trend.data) == null ? void 0 : n.average7d;
  return e ? t === "tokens" ? e.avgDailyTokens : t === "requests" ? e.avgDailyRequests : e.avgDailyCost : null;
}
function Ll(a) {
  const t = a.react, e = t.createElement, n = vr(a);
  function o(s) {
    var m, d;
    const u = ((m = s.block) == null ? void 0 : m.status) ?? "empty", l = u === "live" ? "ok" : u === "stale" ? "warn" : u === "error" ? "err" : "neutral", i = u === "live" ? "Ao vivo" : u === "stale" ? "Em cache" : u === "error" ? "Erro" : "Sem leitura";
    return e(
      "span",
      { className: "ov-meta-line", "data-block-status": u, title: s.sourceLabel },
      e(
        "span",
        { className: "ov-meta-status" },
        e("span", { className: "ov-dot", "data-tone": l, "aria-hidden": "true" }),
        e("span", null, i)
      ),
      ((d = s.block) == null ? void 0 : d.fetched_at) && e("span", { className: "ov-num" }, El(t, n, s.block.fetched_at, s.nowMs))
    );
  }
  const r = xr(t);
  function c(s) {
    const l = t.useMemo(() => s.points.length <= s.range ? s.points : s.points.slice(-s.range), [s.points, s.range]).map((m) => ({
      id: m.date,
      label: m.labelShort,
      value: wo(m, s.metric),
      isPartialToday: m.isPartialToday,
      tooltipTitle: m.isPartialToday ? `${m.labelShort} (hoje, parcial)` : m.labelShort,
      tooltipValue: Co(wo(m, s.metric), s.metric),
      tooltipSub: `${hn(m.tokens)} tokens, ${xt(m.requests)} requisições`
    })), i = s.avgValue !== null && Number.isFinite(s.avgValue) && s.avgValue > 0 ? `média 7d ${Co(s.avgValue, s.metric)}` : void 0;
    return e(r, {
      points: l,
      width: 680,
      height: 160,
      accentColor: "var(--ov-accent)",
      panelBgColor: "var(--ov-bg-panel)",
      gridColor: "var(--ov-border)",
      mutedColor: "var(--ov-fg-ter)",
      borderStrongColor: "var(--ov-border-strong)",
      surfaceInsetColor: "var(--ov-surface-inset)",
      avgValue: s.avgValue,
      avgLabel: i,
      ariaLabel: `Curva de ${s.metric} dos últimos ${s.range} dias`,
      emptyLabel: "Sem pontos de uso registrados neste período.",
      wrapperAttr: { "data-overview-chart": "true" }
    });
  }
  return function(u) {
    var he, ve, I, H, W, te;
    const [l, i] = t.useState(
      () => u.initialSnapshot ?? null
    ), [m, d] = t.useState(
      () => u.initialLoading ?? (!u.initialSnapshot && !!(u.token || u.loadToken))
    ), [f, p] = t.useState("cost"), [g, C] = t.useState(30), [_, O] = t.useState("group"), x = u.nowMs ?? Date.now(), y = t.useCallback(async () => {
      if (!(u.initialSnapshot && !u.token && !u.loadToken)) {
        d(!0);
        try {
          let j = String(u.token || "").trim();
          !j && typeof u.loadToken == "function" && (j = String(await u.loadToken() || "").trim());
          const ce = await Tl(a, { token: j, nowMs: u.nowMs });
          i(ce), typeof u.onRefresh == "function" && u.onRefresh();
        } finally {
          d(!1);
        }
      }
    }, [u.token, u.loadToken, u.initialSnapshot, u.nowMs]);
    t.useEffect(() => {
      if (u.initialSnapshot) {
        i(u.initialSnapshot), d(!!u.initialLoading);
        return;
      }
      !u.token && !u.loadToken || y();
    }, [u.initialSnapshot, u.initialLoading, u.token, y]);
    const h = m && !l, M = (l == null ? void 0 : l.balance) ?? null, k = (l == null ? void 0 : l.trend) ?? null, v = Pl(l, f), b = ((he = k == null ? void 0 : k.data) == null ? void 0 : he.runway.sentence) || "Ainda sem histórico para estimar a duração do saldo", A = e(
      "section",
      { className: "ov-card", "data-overview-block": "autonomy" },
      h ? e(
        t.Fragment,
        null,
        e("span", { className: "ov-skel", style: { width: "120px", height: "14px" } }),
        e("span", { className: "ov-skel", style: { width: "210px", height: "36px" } }),
        e("span", { className: "ov-skel", style: { width: "68%", height: "16px" } }),
        e("span", { className: "ov-skel", style: { width: "100%", height: "148px" } })
      ) : e(
        t.Fragment,
        null,
        e(
          "div",
          { className: "ov-hero-top" },
          e(
            "div",
            { className: "ov-hero-balance-wrap" },
            e("span", { className: "ov-hero-kicker" }, "Saldo disponível"),
            (M == null ? void 0 : M.status) === "error" ? e(
              "div",
              { className: "ov-block-error", "data-block-error": "balance" },
              It("o saldo", M.error)
            ) : e(
              "div",
              { className: "ov-hero-balance", "data-overview-balance": "true" },
              Dt(((ve = M == null ? void 0 : M.data) == null ? void 0 : ve.balanceUsd) ?? null)
            ),
            e(
              "p",
              { className: "ov-hero-sentence", "data-overview-runway": "true" },
              b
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
                (j) => e(
                  "button",
                  {
                    key: j.id,
                    type: "button",
                    className: "ov-seg-btn",
                    "data-metric": j.id,
                    "data-active": f === j.id ? "true" : "false",
                    onClick: () => p(j.id)
                  },
                  j.label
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
                (j) => e(
                  "button",
                  {
                    key: j.id,
                    type: "button",
                    className: "ov-seg-btn",
                    "data-range": String(j.id),
                    "data-active": g === j.id ? "true" : "false",
                    onClick: () => C(j.id)
                  },
                  j.label
                )
              )
            ),
            e(
              "button",
              {
                type: "button",
                className: "ov-refresh-btn",
                disabled: m,
                onClick: () => void y()
              },
              m ? "Atualizando..." : "Atualizar"
            )
          )
        ),
        (k == null ? void 0 : k.status) === "error" ? e(
          "div",
          { className: "ov-block-error", "data-block-error": "trend" },
          It("a curva de gasto", k.error)
        ) : e(c, {
          points: ((I = k == null ? void 0 : k.data) == null ? void 0 : I.points) || [],
          metric: f,
          range: g,
          avgValue: v
        }),
        e(
          "div",
          { className: "ov-hero-foot" },
          e(o, {
            block: k ?? M,
            sourceLabel: "NexusMind API",
            nowMs: x
          }),
          ((M == null ? void 0 : M.status) === "stale" || (k == null ? void 0 : k.status) === "stale") && e(
            "span",
            { className: "ov-stale-note" },
            "Exibindo último snapshot em cache enquanto o gateway responde."
          )
        )
      )
    ), S = (l == null ? void 0 : l.today) ?? null, L = (S == null ? void 0 : S.data) ?? null, B = e(
      "section",
      { className: "ov-today-wrap", "data-overview-block": "today" },
      e(
        "div",
        { className: "ov-today-head" },
        e("h2", { className: "ov-section-title" }, "Hoje"),
        e(o, { block: S, sourceLabel: "dashboard/stats", nowMs: x })
      ),
      h ? e(
        "div",
        { style: { padding: "14px 18px", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px" } },
        [0, 1, 2, 3].map(
          (j) => e("span", { key: j, className: "ov-skel", style: { height: "54px" } })
        )
      ) : (S == null ? void 0 : S.status) === "error" ? e(
        "div",
        { style: { padding: "14px 18px" } },
        e(
          "div",
          { className: "ov-block-error", "data-block-error": "today" },
          It("os dados de hoje", S.error)
        )
      ) : e(
        "div",
        { className: "ov-today" },
        e(
          "div",
          { className: "ov-today-cell" },
          e("span", { className: "ov-today-label" }, "Gasto até agora"),
          e("span", { className: "ov-today-val" }, Dt((L == null ? void 0 : L.costUsd) ?? null)),
          L != null && L.costDelta.label ? e(
            "span",
            {
              className: "ov-today-delta",
              "data-tone": L.costDelta.tone
            },
            L.costDelta.label
          ) : null
        ),
        e(
          "div",
          { className: "ov-today-cell" },
          e("span", { className: "ov-today-label" }, "Tokens"),
          e("span", { className: "ov-today-val" }, hn((L == null ? void 0 : L.tokens) ?? null)),
          L != null && L.tokensDelta.label ? e(
            "span",
            {
              className: "ov-today-delta",
              "data-tone": L.tokensDelta.tone
            },
            L.tokensDelta.label
          ) : null
        ),
        e(
          "div",
          { className: "ov-today-cell" },
          e("span", { className: "ov-today-label" }, "Requisições"),
          e("span", { className: "ov-today-val" }, xt((L == null ? void 0 : L.requests) ?? null)),
          L != null && L.requestsDelta.label ? e(
            "span",
            {
              className: "ov-today-delta",
              "data-tone": L.requestsDelta.tone
            },
            L.requestsDelta.label
          ) : null
        ),
        e(
          "div",
          { className: "ov-today-cell" },
          e("span", { className: "ov-today-label" }, "Até o primeiro token"),
          e("span", { className: "ov-today-val" }, vn((L == null ? void 0 : L.ttftMs) ?? null)),
          e("span", { className: "ov-today-delta", "data-tone": "neutral" }, "mediana p50")
        )
      )
    ), G = (l == null ? void 0 : l.money) ?? null, E = _ === "group" ? ((H = G == null ? void 0 : G.data) == null ? void 0 : H.groups) || [] : ((W = G == null ? void 0 : G.data) == null ? void 0 : W.models) || [], T = E.reduce((j, ce) => Math.max(j, ce.costUsd), 0), R = e(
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
            (te = G == null ? void 0 : G.data) != null && te.sampleNotice ? `Últimos 30 dias (${G.data.sampleNotice})` : "Últimos 30 dias"
          )
        ),
        e(
          "div",
          { className: "ov-seg", role: "group", "aria-label": "Agrupar gasto" },
          [
            { id: "group", label: "Grupo" },
            { id: "model", label: "Modelo" }
          ].map(
            (j) => e(
              "button",
              {
                key: j.id,
                type: "button",
                className: "ov-seg-btn",
                "data-money-mode": j.id,
                "data-active": _ === j.id ? "true" : "false",
                onClick: () => O(j.id)
              },
              j.label
            )
          )
        )
      ),
      h ? e(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "12px" } },
        [0, 1, 2, 3].map(
          (j) => e("span", { key: j, className: "ov-skel", style: { height: "28px" } })
        )
      ) : (G == null ? void 0 : G.status) === "error" ? e(
        "div",
        { className: "ov-block-error", "data-block-error": "money" },
        It("a distribuição de gasto", G.error)
      ) : E.length === 0 ? e(
        "div",
        { style: { fontSize: "12.5px", color: "var(--ov-fg-ter)", padding: "8px 0" } },
        "Nenhum gasto registrado nos últimos 30 dias."
      ) : e(
        "div",
        { className: "ov-bars" },
        E.slice(0, 8).map((j) => {
          const ce = T > 0 && j.costUsd > 0 ? Math.max(3, Math.min(100, j.costUsd / T * 100)) : 0;
          return e(
            "div",
            { key: j.id, className: "ov-bar-row", "data-money-item": j.name },
            e(
              "div",
              { className: "ov-bar-head" },
              e(
                "span",
                { className: "ov-bar-name", "data-unused": j.unused ? "true" : "false" },
                j.name
              ),
              e(
                "span",
                { className: "ov-bar-right" },
                !j.unused && e("span", { className: "ov-bar-cost" }, Dt(j.costUsd)),
                e("span", { className: "ov-bar-sub" }, j.subtitle)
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
    ), q = (l == null ? void 0 : l.health) ?? null, K = (q == null ? void 0 : q.data) || [], oe = e(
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
        e(o, { block: q, sourceLabel: "channel-monitor-v2", nowMs: x })
      ),
      h ? e(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "12px" } },
        [0, 1, 2, 3].map(
          (j) => e("span", { key: j, className: "ov-skel", style: { height: "30px" } })
        )
      ) : (q == null ? void 0 : q.status) === "error" ? e(
        "div",
        { className: "ov-block-error", "data-block-error": "health" },
        It("a saúde dos grupos", q.error)
      ) : K.length === 0 ? e(
        "div",
        { style: { fontSize: "12.5px", color: "var(--ov-fg-ter)", padding: "8px 0" } },
        "Sem medição de saúde ainda"
      ) : e(
        "div",
        { className: "ov-health-list" },
        K.map(
          (j) => e(
            "div",
            { key: j.id, className: "ov-health-row", "data-health-group": j.name },
            e(
              "div",
              { className: "ov-health-main" },
              e(
                "span",
                { className: "ov-health-name-wrap" },
                e("span", { className: "ov-dot", "data-tone": j.tone, "aria-hidden": "true" }),
                e("span", { className: "ov-health-name" }, j.name)
              ),
              e(
                "span",
                { className: "ov-health-metrics" },
                e("span", null, Fa(j.availabilityPct, 1)),
                e("span", { style: { color: "var(--ov-fg-ter)" } }, vn(j.ttftP50Ms))
              )
            ),
            j.cause && e(
              "div",
              { className: "ov-health-cause", "data-tone": j.tone },
              j.cause
            )
          )
        )
      )
    ), F = (l == null ? void 0 : l.agents) ?? null, ee = (F == null ? void 0 : F.data) ?? null, P = ((ee == null ? void 0 : ee.report.agents) || []).filter(
      (j) => j.agent !== bt
    ), ue = P.reduce((j, ce) => Math.max(j, ce.actual_cost), 0), ge = e(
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
            ee != null && ee.sampleNotice ? `Quem do Buzz está consumindo o saldo (${ee.sampleNotice})` : "Quem do Buzz está consumindo o saldo"
          )
        ),
        e(o, { block: F, sourceLabel: "usage", nowMs: x })
      ),
      h ? e("span", { className: "ov-skel", style: { height: "72px" } }) : (F == null ? void 0 : F.status) === "error" ? e(
        "div",
        { className: "ov-block-error", "data-block-error": "agents" },
        It("o gasto por agente", F.error)
      ) : !(ee != null && ee.hasAttributedAgents) || P.length === 0 ? e(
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
        P.map((j) => {
          const ce = ue > 0 && j.actual_cost > 0 ? Math.max(3, Math.min(100, j.actual_cost / ue * 100)) : 0;
          return e(
            "div",
            { key: j.agent, className: "ov-bar-row", "data-agent-row": j.agent },
            e(
              "div",
              { className: "ov-bar-head" },
              e("span", { className: "ov-bar-name" }, j.agent),
              e(
                "span",
                { className: "ov-bar-right" },
                e("span", { className: "ov-bar-cost" }, Dt(j.actual_cost)),
                e(
                  "span",
                  { className: "ov-bar-sub" },
                  `${xt(j.requests)} ${j.requests === 1 ? "requisição" : "requisições"}`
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
      e("style", { "data-overview-tab-css": "true" }, zl),
      A,
      B,
      e("div", { className: "ov-grid2" }, R, oe),
      ge
    );
  };
}
const Fl = "https://nexusmind.digital", an = `${Fl}/redeem`, Il = "overview";
function Ol(a) {
  const t = Number.isFinite(a) ? a : 0;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(t).replace(/\u00a0/g, " ");
}
function $l(a = {}) {
  const t = Number(a.activeModelsCount || 0), e = Number(a.agentsCount || 0);
  return [
    { id: "overview", label: "Visão geral" },
    { id: "usage", label: "Uso" },
    { id: "models", label: "Modelos", count: t > 0 ? t : void 0 },
    { id: "routing", label: "Roteamento" },
    { id: "quality", label: "Qualidade" },
    { id: "agents", label: "Agentes", count: e > 0 ? e : void 0 },
    ...a.devShowcaseEnabled ? [{ id: "showcase", label: "Vitrine (dev)" }] : []
  ];
}
const Bl = 150, Nr = 25, Dl = Object.freeze([25, 50, 100]);
function Rl(a, t, e) {
  const n = Number.isFinite(a) ? Math.max(0, Math.floor(a)) : 0, o = Number.isFinite(e) && e > 0 ? Math.floor(e) : Nr, r = Math.max(1, Math.ceil(n / o)), c = Number.isFinite(t) ? Math.floor(t) : 1, s = Math.min(r, Math.max(1, c)), u = n === 0 ? 0 : (s - 1) * o, l = n === 0 ? 0 : Math.min(n, u + o), i = n === 0 ? 0 : u + 1, m = l, d = n === 0 ? "Mostrando 0 de 0" : `Mostrando ${i}–${m} de ${n}`;
  return {
    page: s,
    pageSize: o,
    totalItems: n,
    totalPages: r,
    startIndex: u,
    endIndex: l,
    startDisplay: i,
    endDisplay: m,
    summaryText: d
  };
}
function ql(a, t) {
  if (t <= 7) {
    const r = [];
    for (let c = 1; c <= t; c++) r.push(c);
    return r;
  }
  const e = [1], n = Math.max(2, a - 1), o = Math.min(t - 1, a + 1);
  n > 2 && e.push("ellipsis");
  for (let r = n; r <= o; r++) e.push(r);
  return o < t - 1 && e.push("ellipsis"), e.push(t), e;
}
function Ul(a, t, e, n) {
  try {
    const o = n ?? (typeof localStorage < "u" ? localStorage : null);
    if (!o) return { ...t };
    const r = o.getItem(a);
    if (!r) return { ...t };
    const c = JSON.parse(r);
    return !c || typeof c != "object" ? { ...t } : e(c, t);
  } catch {
    return { ...t };
  }
}
function jl(a, t, e) {
  try {
    const n = e ?? (typeof localStorage < "u" ? localStorage : null);
    if (!n) return;
    n.setItem(a, JSON.stringify(t));
  } catch {
  }
}
const Gl = `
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
function Kl(a, t) {
  const e = a.createElement, n = new Set(t.selectedProviders || []), o = t.itemNoun || "modelos", r = `${t.matchedCount} de ${t.totalCount} ${o}`, c = Array.isArray(t.facets) && t.facets.length > 0, s = Array.isArray(t.providerChips) && t.providerChips.length > 0, u = Array.isArray(t.groupTabs) && t.groupTabs.length > 0;
  return e(
    "div",
    {
      className: "nm-filterbar",
      "data-filterbar": t.dataFilterBarId || "true"
    },
    // Linha 1: compacta em uma linha > 600 px (busca + botão Filtros + ordenar + resumo + limpar + ações)
    e(
      "div",
      { className: "nm-filterbar-row", "data-filterbar-row": "true" },
      e("input", {
        type: "search",
        className: "nm-filterbar-search",
        placeholder: t.searchPlaceholder || "Buscar modelo ou ID",
        "aria-label": t.searchAriaLabel || "Buscar modelo",
        "data-filter-search": "true",
        value: t.searchValue,
        onChange: (l) => {
          var i;
          return t.onSearchChange(String(((i = l == null ? void 0 : l.target) == null ? void 0 : i.value) ?? ""));
        }
      }),
      (c || u) && t.onToggleFiltersOpen && e(
        "button",
        {
          type: "button",
          className: "nm-filterbar-btn",
          "aria-expanded": t.filtersOpen ? "true" : "false",
          "data-filter-toggle-panel": "true",
          onClick: t.onToggleFiltersOpen
        },
        e("span", null, "Filtros"),
        typeof t.activeFacetCount == "number" && t.activeFacetCount > 0 ? e(
          "span",
          { className: "nm-filterbar-badge", "data-active-facets": String(t.activeFacetCount) },
          String(t.activeFacetCount)
        ) : null,
        e("span", { "aria-hidden": "true" }, t.filtersOpen ? "▴" : "▾")
      ),
      Array.isArray(t.sortOptions) && t.sortOptions.length > 0 && t.onSortChange && e(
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
            value: t.sortValue || t.sortOptions[0].value,
            onChange: (l) => {
              var i, m;
              return (m = t.onSortChange) == null ? void 0 : m.call(t, String(((i = l == null ? void 0 : l.target) == null ? void 0 : i.value) ?? ""));
            }
          },
          t.sortOptions.map(
            (l) => e(
              "option",
              { key: l.value, value: l.value, disabled: !!l.disabled },
              l.label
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
      t.hasActiveFilters && e(
        "button",
        {
          type: "button",
          className: "nm-filterbar-clear",
          "data-filter-clear": "true",
          onClick: t.onClearFilters
        },
        "Limpar filtros"
      ),
      t.trailingActions || null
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
      t.providerChips.map((l) => {
        const i = n.has(l.value);
        return e(
          "button",
          {
            key: l.value,
            type: "button",
            className: "nm-filterbar-chip",
            "aria-pressed": i ? "true" : "false",
            "data-provider-chip": l.value,
            disabled: !!l.disabled,
            title: l.title || l.label,
            onClick: () => {
              var m;
              l.disabled || (m = t.onToggleProvider) == null || m.call(t, l.value);
            }
          },
          l.brand ? ca(a, {
            brand: l.brand,
            hostIcons: t.hostIcons,
            size: 14
          }) : null,
          e("span", null, l.label),
          e("span", { className: "nm-filterbar-chip-count" }, String(l.count))
        );
      })
    ),
    // Linha 3: painel recolhível de Filtros (Grupo da conta, Estado, Designação, Qualidade, Custo)
    (u || c) && e(
      "div",
      {
        className: "nm-filterbar-facets",
        hidden: !t.filtersOpen,
        "data-filter-facets-panel": t.filtersOpen ? "open" : "closed"
      },
      u && e(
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
            t.groupTabs.map((l) => {
              const i = t.selectedGroup === l.value;
              return e(
                "button",
                {
                  key: l.value,
                  type: "button",
                  className: "nm-models-seg-btn",
                  "aria-pressed": i ? "true" : "false",
                  "data-group-tab": l.value,
                  disabled: !!l.disabled,
                  title: l.title || l.label,
                  onClick: () => {
                    var m;
                    l.disabled || (m = t.onSelectGroup) == null || m.call(t, l.value);
                  }
                },
                l.brand ? ca(a, {
                  brand: l.brand,
                  hostIcons: t.hostIcons,
                  size: 15
                }) : null,
                e("span", null, l.label),
                e("span", { className: "nm-models-seg-count" }, String(l.count))
              );
            })
          )
        )
      ),
      c && t.filtersOpen && e(
        "div",
        { className: "nm-filterbar-facets-group", "data-filter-selects": "true" },
        t.facets.map((l) => {
          const i = l.value !== l.defaultValue;
          return e(
            "label",
            {
              key: l.id,
              className: "nm-filterbar-select-wrap",
              "data-filter-facet": l.id,
              "data-active": i ? "true" : "false"
            },
            e("span", { className: "nm-filterbar-select-label" }, l.label),
            e(
              "select",
              {
                className: "nm-filterbar-select",
                "aria-label": l.ariaLabel || l.label,
                "data-filter-select": l.id,
                value: l.value,
                onChange: (m) => {
                  var d;
                  return l.onChange(String(((d = m == null ? void 0 : m.target) == null ? void 0 : d.value) ?? ""));
                }
              },
              l.options.map(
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
function Wl(a, t) {
  const e = a.createElement, { pagination: n } = t;
  if (n.totalItems === 0) return null;
  const o = ql(n.page, n.totalPages), r = t.pageSizeOptions || Dl;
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
            onChange: (c) => {
              var u;
              const s = Number((u = c == null ? void 0 : c.target) == null ? void 0 : u.value);
              (s === 25 || s === 50 || s === 100) && t.onPageSizeChange(s);
            }
          },
          r.map((c) => e("option", { key: String(c), value: String(c) }, String(c)))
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
          onClick: () => t.onPageChange(Math.max(1, n.page - 1))
        },
        "Anterior"
      ),
      o.map(
        (c, s) => c === "ellipsis" ? e("span", { key: `el-${s}`, className: "nm-pagination-ellipsis", "aria-hidden": "true" }, "…") : e(
          "button",
          {
            key: `p-${c}`,
            type: "button",
            className: "nm-pagination-btn",
            "data-pagination-page": String(c),
            "aria-current": c === n.page ? "page" : void 0,
            onClick: () => t.onPageChange(c)
          },
          String(c)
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
          onClick: () => t.onPageChange(Math.min(n.totalPages, n.page + 1))
        },
        "Próxima"
      )
    )
  );
}
const Vl = "nexusmind.models.filters.v1", Hl = 5 * 60 * 1e3, xn = Object.freeze({
  search: "",
  providers: [],
  group: "all",
  state: "active",
  designation: "all",
  quality: "all",
  cost: "all",
  sort: "most_used_30d",
  pageSize: Nr
}), Ql = /* @__PURE__ */ new Set(["active", "disabled", "all"]), Jl = /* @__PURE__ */ new Set(["all", "auto", "vip", "blocked"]), Xl = /* @__PURE__ */ new Set(["all", "approved", "rejected", "unmeasured"]), Yl = /* @__PURE__ */ new Set(["all", "free", "up_to_1", "up_to_5", "above_5"]), Zl = /* @__PURE__ */ new Set(["most_used_30d", "name", "cost", "latency", "score"]), ec = /* @__PURE__ */ new Set([25, 50, 100]);
function tc(a, t = { ...xn, providers: [] }) {
  const e = Array.isArray(a.providers) ? Array.from(
    new Set(
      a.providers.map((i) => String(i || "").trim().toLowerCase()).filter((i) => !!i && i in Gt)
    )
  ) : [...t.providers], n = Ql.has(a.state) ? a.state : t.state, o = Jl.has(a.designation) ? a.designation : t.designation, r = Xl.has(a.quality) ? a.quality : t.quality, c = Yl.has(a.cost) ? a.cost : t.cost, s = Zl.has(a.sort) ? a.sort : t.sort, u = Number(a.pageSize), l = ec.has(u) ? u : t.pageSize;
  return {
    search: typeof a.search == "string" ? a.search : t.search,
    providers: e,
    group: typeof a.group == "string" && a.group.trim() ? a.group.trim() : t.group,
    state: n,
    designation: o,
    quality: r,
    cost: c,
    sort: s,
    pageSize: l
  };
}
function ac(a) {
  return a.search.trim() !== "" || a.providers.length > 0 || a.group !== "all" || a.state !== "active" || a.designation !== "all" || a.quality !== "all" || a.cost !== "all" || a.sort !== "most_used_30d";
}
function Mo(a) {
  let t = 0;
  return a.group !== "all" && (t += 1), a.state !== "active" && (t += 1), a.designation !== "all" && (t += 1), a.quality !== "all" && (t += 1), a.cost !== "all" && (t += 1), t;
}
const Ia = /* @__PURE__ */ new Map();
function Tr(a) {
  const t = a.trim();
  return t ? `${t.slice(0, 12)}:${t.length}` : "";
}
function Ao(a, t = Date.now()) {
  const e = Tr(a);
  if (!e) return null;
  const n = Ia.get(e);
  return n ? t - n.fetchedAt > Hl ? (Ia.delete(e), null) : n : null;
}
function nc(a, t, e = Date.now()) {
  const n = Tr(a);
  n && Ia.set(n, { ...t, fetchedAt: e });
}
function fd() {
  Ia.clear();
}
const No = Object.freeze([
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
]), oc = Object.freeze([
  { value: "most_used_30d", label: "Mais usado (30 d)" },
  { value: "name", label: "Nome" },
  { value: "cost", label: "Custo" },
  { value: "latency", label: "Latência" },
  { value: "score", label: "Nota" }
]);
function rc(a) {
  const t = Number.isFinite(a) ? Math.max(0, Math.floor(a)) : 0;
  return t === 0 ? "Ainda não usado" : t === 1 ? "Usado por 1 agente" : `Usado por ${t} agentes`;
}
function sc(a) {
  return typeof a != "number" || !Number.isFinite(a) || a <= 0 ? "—" : Ol(a);
}
function ic(a) {
  return typeof a != "number" || !Number.isFinite(a) || a <= 0 ? "—" : a < 1e3 ? `${Math.round(a)} ms` : `${(a / 1e3).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })} s`;
}
function lc(a, t) {
  const e = Math.max(0, Math.floor(a));
  return t ? {
    text: e === 1 ? "1 modelo desativado exibido ao final da lista." : `${e} modelos desativados exibidos ao final da lista.`,
    actionLabel: "Ocultar desativados"
  } : {
    text: e === 1 ? "1 modelo desativado está oculto." : `${e} modelos desativados estão ocultos.`,
    actionLabel: "Mostrar desativados"
  };
}
function nn(a) {
  var e, n;
  const t = {};
  try {
    const o = ((n = (e = a == null ? void 0 : a.agents) == null ? void 0 : e.snapshot) == null ? void 0 : n.call(e)) || {}, r = /* @__PURE__ */ new Set();
    for (const c of [o.agents, o.running])
      if (Array.isArray(c))
        for (const s of c) {
          const u = String((s == null ? void 0 : s.key) || "");
          if (!u || r.has(u)) continue;
          r.add(u);
          const l = s != null && s.config && typeof s.config == "object" ? s.config : {}, i = String((l == null ? void 0 : l.model) || "").trim();
          i && (t[i] = (t[i] ?? 0) + 1);
        }
  } catch {
  }
  return t;
}
function cc(a, t) {
  var o;
  const e = String((a == null ? void 0 : a.id) || "").trim().toLowerCase();
  if (e.includes(":free") || e.endsWith("-free") || e.endsWith("/free"))
    return 0;
  const n = [a.costPerMillion, a.price_per_m, (o = a.pricing) == null ? void 0 : o.per_million];
  for (const r of n) {
    const c = typeof r == "string" ? Number(r) : r;
    if (typeof c == "number" && Number.isFinite(c) && c >= 0)
      return c;
  }
  if (a.pricing && (a.pricing.prompt !== void 0 || a.pricing.completion !== void 0)) {
    const r = Number(a.pricing.prompt ?? 0), c = Number(a.pricing.completion ?? 0);
    if (Number.isFinite(r) && Number.isFinite(c) && r >= 0 && c >= 0) {
      if (r === 0 && c === 0) return 0;
      const s = c > 0 ? r * 0.7 + c * 0.3 : r;
      return s < 0.01 ? s * 1e6 : s;
    }
  }
  if (t && typeof t == "object") {
    const r = Number(t.costPerMillion ?? t.cost_per_m);
    if (Number.isFinite(r) && r >= 0) return r;
    const c = Number(t.actual_cost ?? t.cost), s = Number(t.total_tokens ?? t.tokens);
    if (Number.isFinite(c) && Number.isFinite(s) && s > 0 && c >= 0)
      return c / s * 1e6;
  }
  return null;
}
function dc(a) {
  return a === null || !Number.isFinite(a) ? "unknown" : a <= 0 ? "free" : a <= 1 ? "up_to_1" : a <= 5 ? "up_to_5" : "above_5";
}
function uc(a, t) {
  const e = typeof (a == null ? void 0 : a.score) == "number" && Number.isFinite(a.score) ? a.score : typeof (t == null ? void 0 : t.qualityScore) == "number" && Number.isFinite(t.qualityScore) ? t.qualityScore : null;
  return (a == null ? void 0 : a.status) === "approved" || (t == null ? void 0 : t.toolCallOk) === !0 ? { bucket: "approved", score: e } : (a == null ? void 0 : a.status) === "rejected" || (t == null ? void 0 : t.toolCallOk) === !1 || t && t.online === !1 ? { bucket: "rejected", score: e } : { bucket: "unmeasured", score: e };
}
function mc(a) {
  var c, s, u, l, i, m, d, f, p;
  if (a.isDisabled)
    return { state: "disabled", label: "Desativado", tone: "disabled" };
  if (((c = a.testRes) == null ? void 0 : c.status) === "testing" || ((s = a.qualRes) == null ? void 0 : s.status) === "testing")
    return { state: "testing", label: "Testando...", tone: "info" };
  if (((u = a.testRes) == null ? void 0 : u.status) === "error")
    return {
      state: "error",
      label: "Falha no teste",
      tone: "danger",
      detail: a.testRes.errorMsg || "Falha no teste de conectividade"
    };
  if (((l = a.qualRes) == null ? void 0 : l.status) === "rejected")
    return {
      state: "error",
      label: "Falha no teste",
      tone: "danger",
      detail: a.qualRes.error || "Reprovado na qualificação de Tier"
    };
  const t = String(((i = a.monitor) == null ? void 0 : i.health) || "").trim().toLowerCase(), e = typeof ((m = a.monitor) == null ? void 0 : m.errorRate) == "number" ? a.monitor.errorRate : 0, n = (d = a.quarantine) != null && d.expiresAt ? Date.parse(a.quarantine.expiresAt) : NaN, o = !!(a.quarantine && (!Number.isFinite(n) || n > Date.now())), r = !!(a.qualityBench && (!a.qualityBench.online || a.qualityBench.toolCallOk === !1));
  return o || t === "degraded" || t === "warning" || t === "critical" || e >= 0.05 || r ? { state: "unstable", label: "Instável", tone: "warn", detail: o ? ((f = a.quarantine) == null ? void 0 : f.reason) || "Modelo em quarentena temporária" : e >= 0.05 ? `Taxa de erro de ${Math.round(e * 100)}% nas últimas 24 h` : r ? ((p = a.qualityBench) == null ? void 0 : p.errorMsg) || "Instabilidade detectada no benchmark" : "Canal degradado nas últimas 24 h" } : { state: "active", label: "Ativo", tone: "ok" };
}
function kn(a, t) {
  const e = t[a], n = String((e == null ? void 0 : e.groupName) || (e == null ? void 0 : e.platformLabel) || a.replace(/^nexusmind_/, "") || "Geral").trim();
  return n.replace(/^saldo\s+/i, "").replace(/[-\s]+saldo$/i, "").trim() || (e == null ? void 0 : e.platformLabel) || n || "Geral";
}
function To(a, t, e) {
  switch (e) {
    case "name":
      return a.id.localeCompare(t.id);
    case "cost": {
      const n = a.costPerMillionUsd === null ? Number.POSITIVE_INFINITY : a.costPerMillionUsd, o = t.costPerMillionUsd === null ? Number.POSITIVE_INFINITY : t.costPerMillionUsd;
      return n !== o ? n - o : a.id.localeCompare(t.id);
    }
    case "latency": {
      const n = a.latencyP50Ms === null ? Number.POSITIVE_INFINITY : a.latencyP50Ms, o = t.latencyP50Ms === null ? Number.POSITIVE_INFINITY : t.latencyP50Ms;
      return n !== o ? n - o : a.id.localeCompare(t.id);
    }
    case "score": {
      const n = a.qualityScore === null ? Number.NEGATIVE_INFINITY : a.qualityScore, o = t.qualityScore === null ? Number.NEGATIVE_INFINITY : t.qualityScore;
      return o !== n ? o - n : a.id.localeCompare(t.id);
    }
    case "most_used_30d":
    default: {
      const n = a.spend30dUsd ?? 0, o = t.spend30dUsd ?? 0;
      return o !== n ? o - n : t.agentCount !== a.agentCount ? t.agentCount - a.agentCount : a.id.localeCompare(t.id);
    }
  }
}
function pc(a) {
  const t = new Set(a.disabledModels || []), e = a.spendByModel || {}, n = a.monitorByModel || {}, o = a.agentCountsByModel || {}, r = a.usageByModelCache || {}, c = a.modelTests || {}, s = a.modelQualifications || {}, u = a.qualityBench || {}, l = a.quarantines || {}, i = String(a.searchQuery || "").trim().toLowerCase(), m = Array.isArray(a.selectedProviders) ? a.selectedProviders : [], d = new Set(m), f = a.stateFilter ?? (a.showDisabled ? "all" : "active"), p = a.designationFilter ?? "all", g = a.qualityFilter ?? "all", C = a.costFilter ?? "all", _ = a.sortBy ?? "most_used_30d", O = [], x = {};
  for (const T of a.models || []) {
    const R = String((T == null ? void 0 : T.id) || "").trim();
    if (!R) continue;
    const q = a.getModelGroups(T, a.activeGroupsMap), K = t.has(R), oe = (a.selectedGroup !== "all" && q.includes(a.selectedGroup) ? a.selectedGroup : null) || (T.primaryGroup && a.activeGroupsMap[T.primaryGroup] ? T.primaryGroup : null) || q[0] || "nexusmind_openai", F = kn(oe, a.activeGroupsMap), ee = a.activeGroupsMap[oe], P = zn({
      model: R,
      platform: ee == null ? void 0 : ee.platformKey,
      groupId: oe,
      groupLabel: F
    });
    x[P] = (x[P] ?? 0) + 1;
    const ue = Number(o[R] ?? 0), ge = r[R], he = typeof e[R] == "number" ? e[R] : typeof (ge == null ? void 0 : ge.actual_cost) == "number" ? ge.actual_cost : typeof (ge == null ? void 0 : ge.cost) == "number" ? ge.cost : null, ve = typeof he == "number" && Number.isFinite(he) && he > 0 ? he : null, I = cc(T, ge), H = dc(I), W = c[R], te = s[R], j = n[R], ce = u[R], Y = typeof (j == null ? void 0 : j.p50Ms) == "number" && j.p50Ms > 0 ? j.p50Ms : typeof (W == null ? void 0 : W.latency) == "number" && W.latency > 0 ? W.latency : typeof (ce == null ? void 0 : ce.latencyMs) == "number" && ce.latencyMs > 0 ? ce.latencyMs : typeof (ge == null ? void 0 : ge.avgLatencyMs) == "number" && ge.avgLatencyMs > 0 ? ge.avgLatencyMs : null, ie = uc(te, ce), N = mc({
      isDisabled: K,
      testRes: W,
      qualRes: te,
      monitor: j,
      qualityBench: ce,
      quarantine: l[R]
    }), se = a.vipPolicy ? Rt(R, oe, a.vipPolicy, a.disabledModels) : K ? "blocked" : "auto";
    O.push({
      id: R,
      item: T,
      brand: P,
      isDisabled: K,
      groupId: oe,
      groups: q,
      groupLabel: F,
      agentCount: ue,
      usageSubtext: rc(ue),
      spend30dUsd: ve,
      costPerMillionUsd: I,
      costBucket: H,
      latencyP50Ms: Y,
      qualityBucket: ie.bucket,
      qualityScore: ie.score,
      status: N,
      accessMode: se,
      testRes: W,
      qualRes: te
    });
  }
  const y = (T) => !i || T.id.toLowerCase().includes(i) || T.groupLabel.toLowerCase().includes(i) || (Gt[T.brand] || "").toLowerCase().includes(i), h = (T) => d.size === 0 || d.has(T.brand), M = (T) => a.selectedGroup === "all" || T.groups.includes(a.selectedGroup), k = (T) => f === "all" || (f === "active" ? !T.isDisabled : T.isDisabled), v = (T) => p === "all" || T.accessMode === p, b = (T) => g === "all" || T.qualityBucket === g, A = (T) => C === "all" || T.costBucket === C, S = {
    providers: {},
    groups: { all: 0 },
    state: { active: 0, disabled: 0, all: 0 },
    designation: { all: 0, auto: 0, vip: 0, blocked: 0 },
    quality: { all: 0, approved: 0, rejected: 0, unmeasured: 0 },
    cost: { all: 0, free: 0, up_to_1: 0, up_to_5: 0, above_5: 0 }
  };
  for (const T of a.activeGroups)
    S.groups[T.id] = 0;
  const L = [], B = [];
  for (const T of O) {
    const R = y(T), q = h(T), K = M(T), oe = k(T), F = v(T), ee = b(T), P = A(T);
    if (R && K && oe && F && ee && P && (S.providers[T.brand] = (S.providers[T.brand] ?? 0) + 1), R && q && oe && F && ee && P) {
      S.groups.all += 1;
      for (const ue of T.groups)
        S.groups[ue] = (S.groups[ue] ?? 0) + 1;
    }
    R && q && K && F && ee && P && (S.state.all += 1, T.isDisabled ? S.state.disabled += 1 : S.state.active += 1), R && q && K && oe && ee && P && (S.designation.all += 1, S.designation[T.accessMode] += 1), R && q && K && oe && F && P && (S.quality.all += 1, S.quality[T.qualityBucket] += 1), R && q && K && oe && F && ee && (S.cost.all += 1, T.costBucket !== "unknown" && (S.cost[T.costBucket] += 1)), R && q && K && F && ee && P && (T.isDisabled ? B.push(T) : L.push(T));
  }
  L.sort((T, R) => To(T, R, _)), B.sort(
    (T, R) => _ === "most_used_30d" ? T.id.localeCompare(R.id) : To(T, R, _)
  );
  let G;
  f === "disabled" ? G = [...B] : f === "all" ? G = [...L, ...B] : G = [...L];
  const E = Object.keys(x).sort((T, R) => {
    const q = S.providers[T] ?? 0, K = S.providers[R] ?? 0;
    if (K !== q) return K - q;
    const oe = x[T] ?? 0, F = x[R] ?? 0;
    return F !== oe ? F - oe : (Gt[T] || T).localeCompare(Gt[R] || R);
  });
  return {
    visibleRows: G,
    activeRows: L,
    disabledRows: B,
    activeCount: L.length,
    disabledCount: B.length,
    totalInScope: L.length + B.length,
    totalCatalogCount: O.length,
    groupCounts: S.groups,
    facetCounts: S,
    availableProviders: E
  };
}
function fc(a = /* @__PURE__ */ new Date()) {
  const t = new Date(a.getTime()), e = new Date(a.getTime());
  e.setDate(e.getDate() - 29);
  const n = (o) => `${o.getFullYear()}-${String(o.getMonth() + 1).padStart(2, "0")}-${String(o.getDate()).padStart(2, "0")}`;
  return { start_date: n(e), end_date: n(t) };
}
const gc = `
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
` + Gl + dr;
function yc(a, t) {
  if (a.confirmAction !== t.confirmAction || a.hostUI !== t.hostUI || a.hostIcons !== t.hostIcons) return !1;
  const e = a.row, n = t.row;
  return e.id === n.id && e.brand === n.brand && e.isDisabled === n.isDisabled && e.groupLabel === n.groupLabel && e.agentCount === n.agentCount && e.spend30dUsd === n.spend30dUsd && e.latencyP50Ms === n.latencyP50Ms && e.status.state === n.status.state && e.status.label === n.status.label && e.status.tone === n.status.tone && e.status.detail === n.status.detail && e.accessMode === n.accessMode && e.testRes === n.testRes && e.qualRes === n.qualRes;
}
function hc(a) {
  const t = a.react, e = t.createElement;
  function n(c) {
    var p, g, C, _, O, x, y, h, M, k;
    const { row: s, confirmAction: u, hostIcons: l, hostUI: i } = c, m = sc(s.spend30dUsd), d = ic(s.latencyP50Ms), f = s.status.tone === "ok" ? "ok" : s.status.tone === "warn" ? "warn" : s.status.tone === "danger" ? "danger" : void 0;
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
        ca(t, {
          brand: s.brand,
          model: s.id,
          platform: s.groupLabel,
          hostIcons: l,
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
      e("span", { className: "nm-models-col-latency nm-models-cell-muted" }, d),
      // Coluna 5: Estado (LED + rótulo)
      e(
        "span",
        {
          className: "nm-models-col-status nm-models-status",
          title: s.status.detail || s.status.label
        },
        e("i", { className: "nm-led", "data-tone": f, "aria-hidden": "true" }),
        e("span", null, s.status.label)
      ),
      // Coluna 6: Ações diretas em ícone
      e(
        "div",
        { className: "nm-models-row-actions" },
        u ? e(
          "div",
          { className: "nm-models-row-confirm", "data-row-confirm": s.id },
          e("span", null, u === "block" ? "Bloquear?" : "Desativar?"),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-row-confirm-cancel": "true",
              onClick: c.onCancelConfirm
            },
            "Cancelar"
          ),
          e(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "danger",
              "data-row-confirm-accept": u,
              onClick: () => c.onAcceptConfirm(s.id, u)
            },
            "Confirmar"
          )
        ) : e(
          t.Fragment,
          null,
          nt(t, {
            kind: "test",
            "aria-label": ((p = s.testRes) == null ? void 0 : p.status) === "testing" ? "Testando modelo" : "Testar modelo",
            title: ((g = s.testRes) == null ? void 0 : g.status) === "ok" && typeof s.testRes.latency == "number" ? `Testado (${s.testRes.latency} ms)` : ((C = s.testRes) == null ? void 0 : C.status) === "error" ? s.testRes.errorMsg || "Falha no teste" : "Testar modelo",
            active: ((_ = s.testRes) == null ? void 0 : _.status) === "ok",
            busy: ((O = s.testRes) == null ? void 0 : O.status) === "testing",
            hostUI: i,
            dataAttrs: { "data-row-action": "test", "data-model-id": s.id },
            onClick: () => c.onTest(s.id)
          }),
          nt(t, {
            kind: "qualify",
            "aria-label": ((x = s.qualRes) == null ? void 0 : x.status) === "testing" ? "Qualificando modelo" : "Qualificar modelo",
            title: ((y = s.qualRes) == null ? void 0 : y.status) === "approved" ? `Qualificado (${s.qualRes.score ?? 100} pts)` : ((h = s.qualRes) == null ? void 0 : h.status) === "rejected" ? s.qualRes.error || "Não qualificado" : "Qualificar para Tiers",
            active: ((M = s.qualRes) == null ? void 0 : M.status) === "approved",
            busy: ((k = s.qualRes) == null ? void 0 : k.status) === "testing",
            hostUI: i,
            dataAttrs: { "data-row-action": "qualify", "data-model-id": s.id },
            onClick: () => c.onQualify(s.id)
          }),
          wi(t, `Modo de acesso de ${s.id}`, [
            nt(t, {
              kind: "auto",
              "aria-label": "Modo Automático",
              title: "Modo Automático",
              active: s.accessMode === "auto",
              hostUI: i,
              dataAttrs: { "data-row-mode": "auto", "data-model-id": s.id },
              onClick: () => c.onSetAccessMode(s.id, "auto")
            }),
            nt(t, {
              kind: "vip",
              "aria-label": "Modo VIP",
              title: "Modo VIP",
              active: s.accessMode === "vip",
              hostUI: i,
              dataAttrs: { "data-row-mode": "vip", "data-model-id": s.id },
              onClick: () => c.onSetAccessMode(s.id, "vip")
            }),
            nt(t, {
              kind: "block",
              "aria-label": "Bloquear modelo",
              title: "Bloquear modelo",
              active: s.accessMode === "blocked",
              destructive: !0,
              hostUI: i,
              dataAttrs: { "data-row-mode": "blocked", "data-model-id": s.id },
              onClick: () => {
                s.accessMode !== "blocked" && c.onRequestConfirm(s.id, "block");
              }
            })
          ]),
          nt(t, {
            kind: "power",
            "aria-label": s.isDisabled ? "Ativar modelo" : "Desativar modelo",
            title: s.isDisabled ? "Ativar modelo" : "Desativar modelo",
            active: !s.isDisabled,
            destructive: !s.isDisabled,
            hostUI: i,
            dataAttrs: { "data-row-action": "toggle", "data-model-id": s.id },
            onClick: () => {
              s.isDisabled ? c.onToggleEnable(s.id) : c.onRequestConfirm(s.id, "toggle");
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
        e("span", null, d),
        e(
          "span",
          { className: "nm-models-status" },
          e("i", { className: "nm-led", "data-tone": f, "aria-hidden": "true" }),
          e("span", null, s.status.label)
        )
      )
    );
  }
  const o = typeof t.memo == "function", r = o ? t.memo(n, yc) : n;
  return function(s) {
    const u = s.storageKey || Vl, l = s.persistFilters !== !1, [i, m] = t.useState(() => {
      const N = {
        ...xn,
        providers: [],
        state: s.initialShowDisabled ? "all" : "active"
      }, se = l ? Ul(u, N, tc) : N;
      return typeof s.initialShowDisabled == "boolean" && (se.state = s.initialShowDisabled ? "all" : "active"), se;
    }), [d, f] = t.useState(i.search), [p, g] = t.useState(1), [C, _] = t.useState(
      () => typeof s.initialFiltersOpen == "boolean" ? s.initialFiltersOpen : Mo(i) > 0
    ), [O, x] = t.useState(!!s.initialBulkMenuOpen), [y, h] = t.useState(null), [M, k] = t.useState(
      s.initialPendingConfirmAction ?? null
    ), v = t.useMemo(() => lr(a), []);
    t.useEffect(() => {
      if (d === i.search) return;
      const N = setTimeout(() => {
        m((se) => se.search === d ? se : { ...se, search: d }), g(1);
      }, Bl);
      return () => clearTimeout(N);
    }, [d, i.search]), t.useEffect(() => {
      l && jl(u, i);
    }, [l, u, i]);
    const b = !s.initialSpendByModel && s.token ? Ao(s.token) : null, [A, S] = t.useState(
      () => s.initialSpendByModel || (b == null ? void 0 : b.spendByModel) || {}
    ), [L, B] = t.useState(
      () => s.initialMonitorByModel || (b == null ? void 0 : b.monitorByModel) || {}
    ), [G, E] = t.useState(
      () => (b == null ? void 0 : b.telemetryNote) ?? null
    ), [T, R] = t.useState(
      () => s.initialAgentCountsByModel || nn(a)
    );
    t.useEffect(() => {
      if (s.initialAgentCountsByModel) return;
      R(nn(a));
      const N = a == null ? void 0 : a.agents;
      if (typeof (N == null ? void 0 : N.subscribe) == "function")
        try {
          const se = N.subscribe(() => {
            R(nn(a));
          });
          return () => {
            typeof se == "function" && se();
          };
        } catch {
        }
    }, [s.initialAgentCountsByModel]), t.useEffect(() => {
      if (s.initialSpendByModel && s.initialMonitorByModel) return;
      let N = !1;
      return (async () => {
        var U, z, re, w, X, ae;
        let xe = String(s.token || "").trim();
        if (!xe && typeof s.loadToken == "function")
          try {
            xe = String(await s.loadToken() || "").trim();
          } catch {
          }
        if (!xe || N) return;
        const Te = Ao(xe);
        if (Te) {
          S(Te.spendByModel), B(Te.monitorByModel), E(Te.telemetryNote);
          return;
        }
        const { start_date: Fe, end_date: Q } = fc();
        let D = {}, ke = {}, Se = null;
        if (zt(xe)) {
          const J = Et(a, { getToken: () => xe }), [le, be] = await Promise.all([
            J.fetchPaginatedUsageLogs({ start_date: Fe, end_date: Q, pageSize: 100, maxPages: 5 }).catch(() => null),
            la(a).catch(() => null)
          ]);
          if (N) return;
          if (le != null && le.data && Array.isArray(le.data.byModel)) {
            for (const ye of le.data.byModel) {
              if (!(ye != null && ye.model)) continue;
              const me = typeof ye.actual_cost == "number" ? ye.actual_cost : ye.cost;
              typeof me == "number" && Number.isFinite(me) && (D[ye.model] = me);
            }
            le.data.notice ? Se = `Gasto de 30 dias (${le.data.notice})` : le.status === "stale" && (Se = "Gasto de 30 dias em cache local");
          }
          const ze = be == null ? void 0 : be.by_model;
          if (ze && typeof ze == "object")
            for (const [ye, me] of Object.entries(ze)) {
              const De = typeof (me == null ? void 0 : me.p50_latency_ms) == "number" ? me.p50_latency_ms : null, Ge = typeof (me == null ? void 0 : me.total) == "number" ? me.total : 0, qa = typeof (me == null ? void 0 : me.ok) == "number" ? me.ok : Ge, Vt = Ge > 0 ? Math.max(0, (Ge - qa) / Ge) : null;
              ke[ye] = {
                p50Ms: De,
                health: Vt !== null && Vt >= 0.05 ? "degraded" : "healthy",
                errorRate: Vt
              };
            }
        } else {
          const J = Wt(a, { getToken: () => xe }), le = Ar(a), [be, ze] = await Promise.all([
            J.getDashboardModels({ start_date: Fe, end_date: Q }).catch(() => null),
            yr(le, xe, { range: "24h" }).catch(() => null)
          ]);
          if (N) return;
          if (be != null && be.data && Array.isArray(be.data.models)) {
            for (const ye of be.data.models) {
              if (!(ye != null && ye.model)) continue;
              const me = typeof ye.actual_cost == "number" ? ye.actual_cost : ye.cost;
              typeof me == "number" && Number.isFinite(me) && (D[ye.model] = me);
            }
            be.status === "stale" && (Se = "Gasto de 30 dias em cache (API indisponível no momento)");
          }
          if (ze != null && ze.data && Array.isArray(ze.data.items))
            for (const ye of ze.data.items) {
              const me = String((ye == null ? void 0 : ye.model) || "").trim();
              if (!me) continue;
              const De = typeof ((z = (U = ye == null ? void 0 : ye.metrics) == null ? void 0 : U.ttft) == null ? void 0 : z.p50_ms) == "number" ? ye.metrics.ttft.p50_ms : typeof ((w = (re = ye == null ? void 0 : ye.metrics) == null ? void 0 : re.duration) == null ? void 0 : w.p50_ms) == "number" ? ye.metrics.duration.p50_ms : null;
              ke[me] = {
                p50Ms: De,
                health: ((X = ye == null ? void 0 : ye.health) == null ? void 0 : X.overall) ?? null,
                errorRate: typeof ((ae = ye == null ? void 0 : ye.metrics) == null ? void 0 : ae.error_rate) == "number" ? ye.metrics.error_rate : null
              };
            }
        }
        nc(xe, {
          spendByModel: D,
          monitorByModel: ke,
          telemetryNote: Se
        }), S(D), B(ke), E(Se);
      })(), () => {
        N = !0;
      };
    }, [s.token]);
    const q = t.useMemo(
      () => pc({
        models: s.models,
        disabledModels: s.disabledModels,
        activeGroups: s.activeGroups,
        activeGroupsMap: s.activeGroupsMap,
        getModelGroups: s.getModelGroups,
        selectedGroup: i.group,
        searchQuery: i.search,
        showDisabled: i.state === "all",
        selectedProviders: i.providers,
        stateFilter: i.state,
        designationFilter: i.designation,
        qualityFilter: i.quality,
        costFilter: i.cost,
        sortBy: i.sort,
        spendByModel: A,
        monitorByModel: L,
        agentCountsByModel: T,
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
        i,
        A,
        L,
        T,
        s.usageByModelCache,
        s.modelTests,
        s.modelQualifications,
        s.qualityBench,
        s.quarantines,
        s.vipPolicy
      ]
    ), K = t.useMemo(
      () => Rl(q.visibleRows.length, p, i.pageSize),
      [q.visibleRows.length, p, i.pageSize]
    ), oe = t.useMemo(
      () => q.visibleRows.slice(K.startIndex, K.endIndex),
      [q.visibleRows, K.startIndex, K.endIndex]
    ), F = t.useRef(s);
    F.current = s;
    const ee = t.useMemo(
      () => ({
        onTest: (N) => void F.current.onTestSingleModel(N),
        onQualify: (N) => void F.current.onQualifySingleModel(N),
        onSetAccessMode: (N, se) => {
          h(null), F.current.onSetModelAccessMode(N, se);
        },
        onRequestConfirm: (N, se) => {
          x(!1), h({ modelId: N, action: se });
        },
        onCancelConfirm: () => h(null),
        onAcceptConfirm: (N, se) => {
          h(null), se === "block" ? F.current.onSetModelAccessMode(N, "blocked") : F.current.onToggleModel(N);
        },
        onToggleEnable: (N) => {
          x(!1), F.current.onToggleModel(N);
        }
      }),
      []
    ), P = (N, se) => {
      m((xe) => ({ ...xe, [N]: se })), g(1);
    }, ue = (N) => {
      const se = N;
      m((xe) => {
        const Fe = xe.providers.includes(se) ? xe.providers.filter((Q) => Q !== se) : [...xe.providers, se];
        return { ...xe, providers: Fe };
      }), g(1);
    }, ge = () => {
      f(""), m((N) => ({
        ...xn,
        providers: [],
        pageSize: N.pageSize
      })), g(1);
    }, he = (N) => {
      const se = [...q.activeRows, ...q.disabledRows].map((Te) => Te.id), xe = q.activeRows.map((Te) => Te.id);
      switch (x(!1), k(null), N) {
        case "enable_filtered":
          s.onEnableFilteredBulk(se);
          break;
        case "disable_filtered":
          s.onDisableFilteredBulk(xe.length > 0 ? xe : se);
          break;
        case "disable_free":
          s.onDisableFreeBulk();
          break;
        case "test_visible":
          s.onBatchTestVisible(xe);
          break;
        case "qualify_visible":
          s.onBatchQualifyVisible(xe);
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
    }, ve = (N) => {
      if (x(!1), N.destructive) {
        k(N.id);
        return;
      }
      he(N.id);
    }, I = q.availableProviders.map((N) => ({
      value: N,
      label: Gt[N] || N,
      brand: N,
      count: q.facetCounts.providers[N] ?? 0
    })), H = [
      { value: "all", label: "Todos", count: q.facetCounts.groups.all ?? 0 },
      ...s.activeGroups.map((N) => ({
        value: N.id,
        label: kn(N.id, s.activeGroupsMap),
        brand: zn({
          platform: N.platformKey,
          groupId: N.id,
          groupLabel: N.groupName
        }),
        count: q.facetCounts.groups[N.id] ?? 0,
        disabled: !N.enabled,
        title: !N.enabled && N.disabledReason ? N.disabledReason : kn(N.id, s.activeGroupsMap)
      }))
    ], W = [
      {
        id: "state",
        label: "Estado",
        value: i.state,
        defaultValue: "active",
        onChange: (N) => P("state", N),
        options: [
          { value: "active", label: "Ativos", count: q.facetCounts.state.active },
          { value: "disabled", label: "Desativados", count: q.facetCounts.state.disabled },
          { value: "all", label: "Todos", count: q.facetCounts.state.all }
        ]
      },
      {
        id: "designation",
        label: "Designação",
        value: i.designation,
        defaultValue: "all",
        onChange: (N) => P("designation", N),
        options: [
          { value: "all", label: "Todas", count: q.facetCounts.designation.all },
          { value: "auto", label: "Auto", count: q.facetCounts.designation.auto },
          { value: "vip", label: "VIP", count: q.facetCounts.designation.vip },
          { value: "blocked", label: "Bloqueado", count: q.facetCounts.designation.blocked }
        ]
      },
      {
        id: "quality",
        label: "Qualidade",
        value: i.quality,
        defaultValue: "all",
        onChange: (N) => P("quality", N),
        options: [
          { value: "all", label: "Todas", count: q.facetCounts.quality.all },
          { value: "approved", label: "Aprovado tool-calling", count: q.facetCounts.quality.approved },
          { value: "rejected", label: "Reprovado", count: q.facetCounts.quality.rejected },
          { value: "unmeasured", label: "Sem medição", count: q.facetCounts.quality.unmeasured }
        ]
      },
      {
        id: "cost",
        label: "Custo",
        value: i.cost,
        defaultValue: "all",
        onChange: (N) => P("cost", N),
        options: [
          { value: "all", label: "Todos", count: q.facetCounts.cost.all },
          { value: "free", label: "Grátis", count: q.facetCounts.cost.free },
          { value: "up_to_1", label: "Até US$ 1/M", count: q.facetCounts.cost.up_to_1 },
          { value: "up_to_5", label: "Até US$ 5/M", count: q.facetCounts.cost.up_to_5 },
          { value: "above_5", label: "Acima de US$ 5/M", count: q.facetCounts.cost.above_5 }
        ]
      }
    ], te = d.trim() !== "" || ac(i), j = e(
      t.Fragment,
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
            "aria-expanded": O ? "true" : "false",
            "data-models-bulk-trigger": "true",
            onClick: () => {
              h(null), x((N) => !N);
            }
          },
          "Ações ▾"
        ),
        O && e(
          "div",
          {
            className: "nm-models-popover",
            role: "menu",
            "aria-label": "Ações em massa",
            "data-models-bulk-menu": "true"
          },
          No.map(
            (N, se) => e(
              t.Fragment,
              { key: N.id },
              se === 3 || se === 6 ? e("div", { className: "nm-models-menu-sep" }) : null,
              e(
                "button",
                {
                  type: "button",
                  role: "menuitem",
                  className: "nm-models-menu-item",
                  "data-action-id": N.id,
                  "data-destructive": N.destructive ? "true" : void 0,
                  onClick: () => ve(N)
                },
                N.label
              )
            )
          )
        )
      )
    ), ce = M && No.find((N) => N.id === M) || null, Y = q.disabledCount > 0 && i.state !== "disabled", ie = lc(
      q.disabledCount,
      i.state === "all"
    );
    return e(
      "div",
      { className: "nm-models-wrap", "data-models-tab-v3": "true" },
      e("style", { "data-models-tab-css": "true" }, gc),
      // 1. Barra de filtros compacta e reutilizável (FilterBar)
      Kl(t, {
        dataFilterBarId: "models",
        searchValue: d,
        onSearchChange: (N) => f(N),
        searchPlaceholder: "Buscar modelo ou ID",
        searchAriaLabel: "Buscar modelo",
        providerChips: I,
        selectedProviders: i.providers,
        onToggleProvider: ue,
        groupTabs: H,
        selectedGroup: i.group,
        onSelectGroup: (N) => P("group", N),
        facets: W,
        filtersOpen: C,
        onToggleFiltersOpen: () => _((N) => !N),
        activeFacetCount: Mo(i),
        sortValue: i.sort,
        sortOptions: oc,
        onSortChange: (N) => P("sort", N),
        matchedCount: q.visibleRows.length,
        totalCount: q.totalCatalogCount,
        itemNoun: "modelos",
        hasActiveFilters: te,
        onClearFilters: ge,
        trailingActions: j,
        hostIcons: v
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
              onClick: () => he(ce.id)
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
          (N) => e(
            "div",
            { key: `skel-${N}`, className: "nm-models-skel-row" },
            e("span", { className: "nm-skeleton", style: { height: "16px", width: "70%" } }),
            e("span", { className: "nm-skeleton", style: { height: "14px", width: "80%" } }),
            e("span", { className: "nm-skeleton", style: { height: "14px", width: "75%" } }),
            e("span", { className: "nm-skeleton", style: { height: "14px", width: "65%" } }),
            e("span", { className: "nm-skeleton", style: { height: "14px", width: "70%" } }),
            e("span", { className: "nm-skeleton", style: { height: "20px", width: "20px" } })
          )
        ) : oe.length === 0 ? e(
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
            te && e(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-empty-clear-filters": "true",
                onClick: ge
              },
              "Limpar filtros"
            ),
            q.disabledCount > 0 && i.state === "active" && e(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-empty-show-disabled": "true",
                onClick: () => P("state", "all")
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
                  var N;
                  return void ((N = s.onPullModels) == null ? void 0 : N.call(s));
                }
              },
              "Atualizar catálogo"
            )
          )
        ) : oe.map((N) => {
          const se = {
            row: N,
            confirmAction: y && y.modelId === N.id ? y.action : null,
            hostIcons: v,
            hostUI: s.hostUI,
            onTest: ee.onTest,
            onQualify: ee.onQualify,
            onSetAccessMode: ee.onSetAccessMode,
            onRequestConfirm: ee.onRequestConfirm,
            onCancelConfirm: ee.onCancelConfirm,
            onAcceptConfirm: ee.onAcceptConfirm,
            onToggleEnable: ee.onToggleEnable
          };
          return o ? e(r, { key: N.id, ...se }) : n(se);
        }),
        // Barra de paginação client-side ("Mostrando 1–25 de 32" + 25/50/100 + páginas)
        Wl(t, {
          pagination: K,
          onPageChange: (N) => g(N),
          onPageSizeChange: (N) => P("pageSize", N)
        }),
        // Rodapé de desativados ocultos / exibidos ao final
        Y && e(
          "div",
          { className: "nm-models-footer", "data-models-disabled-footer": "true" },
          e("span", { className: "nm-num" }, ie.text),
          e(
            "button",
            {
              type: "button",
              className: "nm-models-linkbtn",
              "data-models-toggle-disabled": "true",
              onClick: () => P("state", i.state === "all" ? "active" : "all")
            },
            ie.actionLabel
          )
        )
      ),
      G && e("div", { className: "nm-models-source-note" }, G)
    );
  };
}
function vc(a = {}) {
  const t = String(a.monitorHealth || "").trim().toLowerCase(), e = a.routerHealth, n = a.profileStatus, o = a.dashboardStatus, r = Number(a.modelsCount || 0);
  return t === "critical" || t === "down" || t === "outage" ? { state: "down", label: "Fora do ar", tone: "danger", title: "Monitor de canais em estado crítico" } : e && e.ok === !1 && n !== "live" && o !== "live" ? { state: "down", label: "Fora do ar", tone: "danger", title: "Roteador local indisponível" } : n === "error" && o === "error" || a.hasError && n !== "live" && o !== "live" && r === 0 ? { state: "down", label: "Fora do ar", tone: "danger", title: "Gateway sem resposta" } : t === "warning" || t === "degraded" || e && typeof e.openCircuits == "number" && e.openCircuits > 0 || n === "stale" || o === "stale" || n === "error" || o === "error" || a.hasError ? { state: "degraded", label: "Instável", tone: "warn", title: "Alguns canais ou dados estão degradados" } : t === "healthy" || t === "ok" || (e == null ? void 0 : e.ok) === !0 || n === "live" || o === "live" || r > 0 ? { state: "ok", label: "Gateway no ar", tone: "ok", title: "Gateway operacional" } : { state: "checking", label: "Verificando", tone: "neutral", title: "Consultando estado do gateway" };
}
function bc(a, t) {
  const e = a.createElement;
  return e(
    "span",
    {
      className: "nm-health-pill",
      "data-health": t.state,
      "data-tone": t.tone,
      title: t.title || t.label
    },
    e("i", { className: "nm-led", "data-tone": t.tone, "aria-hidden": "true" }),
    e("span", null, t.label)
  );
}
function xc(a, t) {
  var d, f;
  const e = a.createElement, n = (d = t.hostUI) == null ? void 0 : d.PanelHeader, o = (f = t.hostUI) == null ? void 0 : f.Tabs, r = t.tabVariant ?? "segmented", c = typeof o == "function" && t.tabsStyle !== "v3", s = t.tabs.map((p) => ({
    value: p.id,
    label: p.count !== void 0 && p.count !== null && p.count !== "" ? `${p.label} (${p.count})` : p.label,
    disabled: p.disabled
  })), u = c ? e(o, {
    value: t.activeTab,
    items: s,
    label: t.navLabel ?? t.title,
    onValueChange: t.onTabChange,
    variant: r
  }) : e(
    "nav",
    {
      className: "nm-tabs",
      role: "tablist",
      "aria-label": t.navLabel ?? t.title,
      "data-variant": r
    },
    t.tabs.map((p) => {
      const g = t.activeTab === p.id, C = p.count !== void 0 && p.count !== null && p.count !== "";
      return e(
        "button",
        {
          key: p.id,
          type: "button",
          role: "tab",
          "aria-selected": g ? "true" : "false",
          className: "nm-tab",
          "data-active": g ? "true" : "false",
          disabled: !!p.disabled,
          onClick: () => t.onTabChange(p.id)
        },
        p.label,
        C ? e("span", { className: "nm-tab-count nm-num" }, String(p.count)) : null
      );
    })
  ), l = e(
    "span",
    { className: "nm-brand" },
    t.icon ? e("span", { className: "nm-brand-mark", "aria-hidden": "true" }, t.icon) : null,
    e("span", { className: "nm-shell-title" }, t.title),
    t.statusBadge ?? null
  ), i = typeof n == "function" ? e(n, {
    title: l,
    actions: t.actions,
    variant: t.headerVariant ?? "default"
  }) : e(
    "header",
    { className: "nm-shell-header nm-top", "data-shell-mode": "fallback" },
    e(
      "div",
      { className: "nm-brand" },
      t.icon ? e("span", { className: "nm-brand-mark", "aria-hidden": "true" }, t.icon) : null,
      e("h1", { className: "nm-shell-title" }, t.title),
      t.statusBadge ?? null
    ),
    t.actions ? e("div", { className: "nm-shell-actions" }, t.actions) : null
  ), m = c ? e("div", { className: "nm-shell-nav-wrap" }, u) : u;
  return e(
    "div",
    {
      className: "nm-shell",
      "data-host-ui-header": typeof n == "function" ? "true" : "false",
      "data-host-ui-tabs": c ? "true" : "false"
    },
    i,
    m,
    t.banner ?? null,
    e("div", { className: "nm-shell-body" }, t.children)
  );
}
function kc(a, t) {
  const e = a.createElement;
  return e(
    "div",
    {
      className: "nm-status-border",
      "data-status": t.status,
      "data-pulse": t.pulse ? "true" : "false",
      role: t.ariaLabel ? "region" : void 0,
      "aria-label": t.ariaLabel,
      style: t.padding ? { padding: t.padding } : void 0
    },
    t.children
  );
}
function At(a, t) {
  const e = a.createElement, n = t.kind ?? "custom", o = t.tone ?? "neutral";
  return e(
    "span",
    {
      className: "nm-metric-chip",
      "data-kind": n,
      "data-tone": o,
      title: t.title ?? `${t.label}: ${t.value}`
    },
    e("span", { className: "nm-metric-chip-label" }, t.label),
    e("span", { className: "nm-metric-chip-val" }, t.value)
  );
}
function Pn(a = "accent") {
  switch (a) {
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
function _c(a, t) {
  const e = a.createElement, n = Math.max(40, t.width ?? 112), o = Math.max(16, t.height ?? 28), r = 2, c = (t.values || []).filter((O) => typeof O == "number" && Number.isFinite(O)), s = Pn(t.tone);
  if (c.length === 0)
    return e(
      "svg",
      {
        className: "nm-sparkline",
        viewBox: `0 0 ${n} ${o}`,
        width: n,
        height: o,
        role: "img",
        "aria-label": t.ariaLabel ?? "Sem dados"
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
  const u = Math.min(...c), i = Math.max(...c) - u || 1, m = n - r * 2, d = o - r * 2, f = c.map((O, x) => {
    const y = c.length === 1 ? n / 2 : r + x / (c.length - 1) * m, h = r + (1 - (O - u) / i) * d;
    return [Number(y.toFixed(2)), Number(h.toFixed(2))];
  }), p = f.map(([O, x], y) => `${y === 0 ? "M" : "L"}${O} ${x}`).join(" "), g = f[f.length - 1], C = f[0], _ = f.length > 1 ? `${p} L${g[0]} ${o - r} L${C[0]} ${o - r} Z` : "";
  return e(
    "svg",
    {
      className: "nm-sparkline",
      viewBox: `0 0 ${n} ${o}`,
      width: n,
      height: o,
      role: "img",
      "aria-label": t.ariaLabel ?? "Tendência"
    },
    _ && e("path", {
      d: _,
      fill: s,
      fillOpacity: 0.14
    }),
    f.length > 1 && e("path", {
      d: p,
      fill: "none",
      stroke: s,
      strokeWidth: 1.75,
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }),
    e("circle", {
      cx: g[0],
      cy: g[1],
      r: 2.3,
      fill: s
    })
  );
}
let Sc = 0;
function wc(a, t) {
  const e = a.createElement, n = Math.max(120, t.width ?? 360), o = Math.max(64, t.height ?? 110), r = 6, c = 8, s = (t.points || []).filter(
    (M) => M && typeof M.value == "number" && Number.isFinite(M.value)
  ), u = Pn(t.tone), l = t.formatValue ?? ((M) => String(M));
  if (s.length === 0)
    return e(
      "div",
      { className: "nm-area-chart", "data-empty": "true" },
      e("div", { className: "nm-kpi-sub" }, "Sem pontos para exibir.")
    );
  const i = s.map((M) => M.value), m = Math.min(...i), d = Math.max(...i), f = d - m || 1, p = n - r * 2, g = o - c * 2, C = s.map((M, k) => {
    const v = s.length === 1 ? n / 2 : r + k / (s.length - 1) * p, b = c + (1 - (M.value - m) / f) * g;
    return [Number(v.toFixed(2)), Number(b.toFixed(2)), M];
  }), _ = C.map(([M, k], v) => `${v === 0 ? "M" : "L"}${M} ${k}`).join(" "), O = C[0], x = C[C.length - 1], y = C.length > 1 ? `${_} L${x[0]} ${o - c} L${O[0]} ${o - c} Z` : "", h = `nm-area-grad-${++Sc}`;
  return e(
    "div",
    { className: "nm-area-chart" },
    e(
      "svg",
      {
        className: "nm-area-chart-svg",
        viewBox: `0 0 ${n} ${o}`,
        role: "img",
        "aria-label": t.ariaLabel ?? "Gráfico de área"
      },
      e(
        "defs",
        null,
        e(
          "linearGradient",
          { id: h, x1: "0", y1: "0", x2: "0", y2: "1" },
          e("stop", { offset: "0%", style: { stopColor: u, stopOpacity: 0.24 } }),
          e("stop", { offset: "100%", style: { stopColor: u, stopOpacity: 0 } })
        )
      ),
      // Linhas de grade sutis (topo, meio, base)
      [0, 0.5, 1].map(
        (M, k) => e("line", {
          key: k,
          x1: r,
          y1: Number((c + M * g).toFixed(2)),
          x2: n - r,
          y2: Number((c + M * g).toFixed(2)),
          stroke: "var(--nm-border)",
          style: { strokeWidth: 1 }
        })
      ),
      y && e("path", {
        d: y,
        fill: `url(#${h})`
      }),
      C.length > 1 && e("path", {
        d: _,
        fill: "none",
        stroke: u,
        style: {
          strokeWidth: 2,
          strokeLinecap: "round",
          strokeLinejoin: "round"
        }
      }),
      C.map(
        ([M, k, v], b) => e("circle", {
          key: `${v.label}-${b}`,
          cx: M,
          cy: k,
          r: b === C.length - 1 ? 3.5 : 2,
          fill: b === C.length - 1 ? "var(--nm-card-bg, var(--bg-panel, Canvas))" : u,
          stroke: b === C.length - 1 ? u : void 0,
          style: b === C.length - 1 ? { strokeWidth: 2 } : void 0
        })
      )
    ),
    e(
      "div",
      { className: "nm-area-chart-axis" },
      e("span", null, s[0].label),
      e("span", null, `mín ${l(m)} · máx ${l(d)}`),
      e("span", null, s[s.length - 1].label)
    )
  );
}
function _n(a, t) {
  const e = a.createElement, n = t.items || [];
  if (n.length === 0)
    return e(
      "div",
      { className: "nm-bar-list", "data-empty": "true" },
      e("div", { className: "nm-kpi-sub" }, "Sem itens para listar.")
    );
  const o = Math.max(
    t.maxValue ?? 0,
    ...n.map((r) => Number.isFinite(r.value) ? r.value : 0),
    1
  );
  return e(
    "div",
    {
      className: "nm-bar-list",
      role: "list",
      "aria-label": t.ariaLabel ?? "Lista de barras"
    },
    n.map((r, c) => {
      const s = Math.max(0, Math.min(100, Math.max(0, r.value) / o * 100)), u = Pn(r.tone);
      return e(
        "div",
        {
          key: r.id ?? `${r.label}-${c}`,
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
            fill: u
          })
        )
      );
    })
  );
}
function on(a, t) {
  const e = a.createElement, n = t.status ? "ui-card nm-kpi-tile nm-status-border" : "ui-card nm-kpi-tile";
  return e(
    "div",
    {
      className: n,
      "data-status": t.status
    },
    e(
      "div",
      { className: "nm-kpi-head" },
      e("span", { className: "nm-kpi-label" }, t.label),
      t.delta && e(
        "span",
        {
          className: "nm-kpi-delta",
          "data-tone": t.deltaTone ?? "neutral"
        },
        t.delta
      )
    ),
    e(
      "div",
      { className: "nm-kpi-val-row" },
      e("div", { className: "nm-kpi-val" }, t.value),
      t.sparkline ? _c(a, t.sparkline) : null
    ),
    t.subtitle ? e("div", { className: "nm-kpi-sub" }, t.subtitle) : null,
    t.dataAge ? br(a, { ...t.dataAge, hostUI: t.hostUI }) : null
  );
}
function Xe(a, t) {
  var r;
  const e = a.createElement, n = (r = t.hostUI) == null ? void 0 : r.EmptyState;
  if (typeof n == "function")
    return e(n, {
      icon: t.icon,
      title: t.title,
      description: t.description,
      action: t.action,
      level: t.level ?? 3
    });
  const o = t.level === 4 ? "h4" : "h3";
  return e(
    "div",
    { className: "nm-empty-state", role: "status" },
    t.icon ? e("div", { className: "nm-empty-icon", "aria-hidden": "true" }, t.icon) : null,
    e(o, { className: "nm-empty-title" }, t.title),
    t.description ? e("p", { className: "nm-empty-desc" }, t.description) : null,
    t.action ? e("div", null, t.action) : null
  );
}
function zr(a, t = {}) {
  const e = a.createElement, n = Math.max(1, Math.floor(t.count ?? 1)), o = t.width ?? "100%", r = t.height ?? 14, c = t.radius ?? 8, s = (u) => e("span", {
    key: u,
    className: "nm-skeleton",
    "aria-hidden": "true",
    style: {
      width: typeof o == "number" ? `${o}px` : o,
      height: typeof r == "number" ? `${r}px` : r,
      borderRadius: typeof c == "number" ? `${c}px` : c
    }
  });
  return n === 1 ? e(
    "span",
    {
      className: "nm-skeleton",
      role: "status",
      "aria-label": t.ariaLabel ?? "Carregando",
      style: {
        width: typeof o == "number" ? `${o}px` : o,
        height: typeof r == "number" ? `${r}px` : r,
        borderRadius: typeof c == "number" ? `${c}px` : c
      }
    }
  ) : e(
    "div",
    {
      role: "status",
      "aria-label": t.ariaLabel ?? "Carregando",
      style: {
        display: "flex",
        flexDirection: "column",
        gap: `${t.gap ?? 8}px`,
        width: "100%"
      }
    },
    Array.from({ length: n }, (u, l) => s(l))
  );
}
const Cc = "nexusmind_dev_showcase";
function Mc(a) {
  var e, n, o, r;
  const t = a ?? (typeof window < "u" ? window : null);
  if (!t) return !1;
  try {
    const c = String(((e = t.location) == null ? void 0 : e.search) || ""), s = String(((n = t.location) == null ? void 0 : n.hash) || "");
    if (/(?:^|[?&])dev(?:=1|=true|&|$)/i.test(c) || /(?:[?&]|#.*(?:[?&]|\/))dev(?:=1|=true|&|$)/i.test(s)) return !0;
  } catch {
  }
  try {
    if (((r = (o = t.localStorage) == null ? void 0 : o.getItem) == null ? void 0 : r.call(o, Cc)) === "1") return !0;
  } catch {
  }
  return !1;
}
const Ac = Object.freeze([180, 210, 195, 160, 172, 154, 148]), Nc = Object.freeze([
  { label: "Ex. T-5", value: 42 },
  { label: "Ex. T-4", value: 58 },
  { label: "Ex. T-3", value: 51 },
  { label: "Ex. T-2", value: 74 },
  { label: "Ex. T-1", value: 68 },
  { label: "Ex. T0", value: 82 }
]), Tc = Object.freeze([
  { id: "ex-1", label: "Modelo Exemplo A (ilustrativo)", value: 86, valueLabel: "86% (exemplo)", tone: "ok" },
  { id: "ex-2", label: "Modelo Exemplo B (ilustrativo)", value: 64, valueLabel: "64% (exemplo)", tone: "accent" },
  { id: "ex-3", label: "Modelo Exemplo C (ilustrativo)", value: 38, valueLabel: "38% (exemplo)", tone: "warn" }
]);
function zc(a) {
  const t = a.createElement;
  return function(n) {
    const [o, r] = a.useState("live"), [c, s] = a.useState("ok"), [u, l] = a.useState(!1), i = n.nowMs ?? Date.now(), m = o === "live" ? 12e3 : o === "stale" ? 9 * 6e4 : 45 * 6e4, d = i - m, f = yl(n.hostUI ?? null);
    return t(
      "div",
      { className: "nm-shell-body", "data-dev-showcase": "true" },
      // Banner explícito de dados de exemplo
      t(
        "div",
        { className: "nm-showcase-banner", role: "note" },
        t(
          "div",
          null,
          t("strong", null, "Vitrine Dev (Design System Nativo Buzz 1.0.14) — "),
          t(
            "span",
            null,
            "Todos os valores abaixo são dados de exemplo ilustrativos para validação visual; nenhuma métrica real de conta ou gateway é exibida aqui."
          )
        ),
        t(
          "div",
          { style: { display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" } },
          ["live", "stale", "error"].map(
            (p) => t(
              "button",
              {
                key: p,
                type: "button",
                className: "nm-btn",
                "data-variant": o === p ? "primary" : void 0,
                onClick: () => r(p)
              },
              `DataAge: ${p}`
            )
          ),
          t(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": u ? "soft" : void 0,
              onClick: () => l((p) => !p)
            },
            u ? "Mostrar conteúdo" : "Simular Skeleton"
          )
        )
      ),
      // 1. KpiTiles + Sparkline + DataAge (Exemplo)
      u ? t(
        "div",
        { className: "nm-kpi-grid" },
        [0, 1, 2].map(
          (p) => t(
            "div",
            { key: p, className: "ui-card-pad" },
            zr(a, { count: 3, height: 14, gap: 10 })
          )
        )
      ) : t(
        "div",
        { className: "nm-kpi-grid" },
        on(a, {
          label: "EXEMPLO · LATÊNCIA P50",
          value: "148 ms",
          delta: "-12% (ex.)",
          deltaTone: "ok",
          subtitle: "Dado ilustrativo de demonstração",
          sparkline: { values: Ac, tone: "ok", ariaLabel: "Sparkline de exemplo" },
          dataAge: { source: "exemplo", updatedAt: d, state: o, nowMs: i },
          status: "ok",
          hostUI: n.hostUI
        }),
        on(a, {
          label: "EXEMPLO · TAXA DE SUCESSO",
          value: "98.4%",
          delta: "estável (ex.)",
          deltaTone: "info",
          subtitle: "Dado ilustrativo de demonstração",
          sparkline: { values: [96, 97, 98, 97.5, 98.4], tone: "info", ariaLabel: "Sparkline de exemplo" },
          dataAge: { source: "exemplo", updatedAt: d, state: o, nowMs: i },
          status: "degraded",
          hostUI: n.hostUI
        }),
        on(a, {
          label: "EXEMPLO · CUSTO ESTIMADO",
          value: "$0.0042",
          delta: "amostra",
          deltaTone: "warn",
          subtitle: "Dado ilustrativo de demonstração",
          sparkline: { values: [50, 48, 45, 44, 42], tone: "accent", ariaLabel: "Sparkline de exemplo" },
          dataAge: { source: "exemplo", updatedAt: d, state: o, nowMs: i },
          status: "failover",
          hostUI: n.hostUI
        })
      ),
      // 2. MetricChips + StatusBorder (Hermes LED)
      t(
        "div",
        { className: "nm-showcase-grid" },
        kc(a, {
          status: c,
          pulse: c === "failover",
          padding: "14px 16px",
          ariaLabel: "Exemplo StatusBorder",
          children: t(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: "10px" } },
            t(
              "div",
              { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" } },
              t("span", { className: "nm-kpi-label" }, `EXEMPLO · STATUSBORDER (${c})`),
              t(
                "div",
                { style: { display: "flex", gap: "4px", flexWrap: "wrap" } },
                ["ok", "degraded", "failover", "idle"].map(
                  (p) => t(
                    "button",
                    {
                      key: p,
                      type: "button",
                      className: "nm-seg-btn",
                      "data-active": c === p ? "true" : "false",
                      onClick: () => s(p)
                    },
                    p
                  )
                )
              )
            ),
            t(
              "div",
              { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
              At(a, { kind: "latency", label: "Latência (ex.)", value: "148ms", tone: "ok" }),
              At(a, { kind: "success", label: "Sucesso (ex.)", value: "98.4%", tone: "info" }),
              At(a, { kind: "cost", label: "Custo (ex.)", value: "$0.004", tone: "warn" }),
              At(a, { kind: "custom", label: "Fallback (ex.)", value: "1 hop", tone: "danger" })
            ),
            br(a, {
              source: "vitrine-exemplo",
              updatedAt: d,
              state: o,
              nowMs: i,
              hostUI: n.hostUI
            })
          )
        }),
        // 3. AreaChart SVG puro
        t(
          "div",
          { className: "ui-card-pad", style: { display: "flex", flexDirection: "column", gap: "10px" } },
          t("span", { className: "nm-kpi-label" }, "EXEMPLO · AREACHART (SVG PURO)"),
          wc(a, {
            points: Nc,
            tone: "accent",
            formatValue: (p) => `${p} (ex.)`,
            ariaLabel: "Gráfico de área de exemplo"
          })
        ),
        // 4. BarList SVG puro
        t(
          "div",
          { className: "ui-card-pad", style: { display: "flex", flexDirection: "column", gap: "10px" } },
          t("span", { className: "nm-kpi-label" }, "EXEMPLO · BARLIST (SVG PURO)"),
          _n(a, {
            items: Tc,
            maxValue: 100,
            ariaLabel: "Lista de barras de exemplo"
          })
        )
      ),
      // 5. EmptyState + Inventário real de ctx.ui
      t(
        "div",
        { className: "nm-showcase-grid" },
        Xe(a, {
          title: "Exemplo de EmptyState",
          description: "Quando ctx.ui.EmptyState existir no host, delega automaticamente; senão usa este fallback nativo.",
          action: t(
            "button",
            { type: "button", className: "nm-btn", "data-variant": "soft", onClick: () => s("ok") },
            "Ação de exemplo"
          ),
          hostUI: n.hostUI
        }),
        t(
          "div",
          { className: "ui-card-pad", style: { display: "flex", flexDirection: "column", gap: "8px", fontSize: "12px" } },
          t("span", { className: "nm-kpi-label" }, "AUDITORIA RUNTIME · CTX.UI"),
          t(
            "div",
            { className: "nm-kpi-sub" },
            `Pacote @buzz/author: ${xo.packageVersion} · ctx.ui em runtime: ${f.length > 0 ? f.join(", ") : "ausente (usando fallback nativo)"}`
          ),
          t(
            "div",
            { className: "nm-kpi-sub" },
            `Design System no pacote (${xo.existsInBuzzAuthorDesignSystem.length}): PanelHeader, Tabs, EmptyState, Button, InlineChip, Tooltip...`
          )
        )
      )
    );
  };
}
const Ec = `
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
`, zo = [
  { id: "today", label: "Hoje" },
  { id: "7d", label: "7 d" },
  { id: "30d", label: "30 d" }
];
function Eo(a) {
  return a < 10 ? `0${a}` : String(a);
}
function Po(a) {
  return `${a.getFullYear()}-${Eo(a.getMonth() + 1)}-${Eo(a.getDate())}`;
}
function Pc() {
  try {
    const a = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (a && typeof a == "string") return a;
  } catch {
  }
  return "UTC";
}
function Er(a, t = /* @__PURE__ */ new Date(), e = Pc()) {
  const n = new Date(t.getTime()), o = new Date(t.getTime());
  let r = "day";
  return a === "today" ? r = "hour" : a === "7d" ? (o.setDate(o.getDate() - 6), r = "day") : (o.setDate(o.getDate() - 29), r = "day"), {
    period: a,
    start_date: Po(o),
    end_date: Po(n),
    granularity: r,
    timezone: e
  };
}
function vt(a) {
  return typeof a != "number" || !Number.isFinite(a) ? "—" : Math.round(a).toLocaleString("pt-BR");
}
function yt(a) {
  if (typeof a != "number" || !Number.isFinite(a)) return "—";
  const t = Math.abs(a), e = a < 0 ? "-" : "";
  return t >= 1e9 ? `${e}${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(t / 1e9)}B` : t >= 1e6 ? `${e}${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(t / 1e6)}M` : t >= 1e3 ? `${e}${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(t / 1e3)}k` : vt(a);
}
function ut(a) {
  if (typeof a != "number" || !Number.isFinite(a)) return "—";
  const t = Math.abs(a), e = t > 0 && t < 0.01 ? 4 : 2, n = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: e,
    maximumFractionDigits: e
  }).format(t);
  return a < 0 ? `-US$ ${n}` : `US$ ${n}`;
}
function Lo(a) {
  return typeof a != "number" || !Number.isFinite(a) || a < 0 ? "—" : a >= 1e3 ? `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(a / 1e3)} s` : `${Math.round(a)} ms`;
}
function Lc(a) {
  if (!a) return "—";
  const t = Date.parse(a);
  if (!Number.isFinite(t)) return "—";
  try {
    return new Date(t).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return a.slice(0, 16).replace("T", " ");
  }
}
const Fo = [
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
function Io(a) {
  const t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a || "").trim());
  return t ? { year: Number(t[1]), month: Number(t[2]), day: Number(t[3]) } : null;
}
function Oo(a, t) {
  const e = Io(a), n = Io(t);
  if (!e || !n)
    return a && t && a === t ? a : `${a} a ${t}`;
  const o = Fo[e.month - 1] || String(e.month), r = Fo[n.month - 1] || String(n.month);
  return e.year === n.year && e.month === n.month && e.day === n.day ? `${e.day} de ${o}` : e.year === n.year && e.month === n.month ? `${e.day} a ${n.day} de ${r}` : e.year === n.year ? `${e.day} de ${o} a ${n.day} de ${r}` : `${e.day} de ${o} de ${e.year} a ${n.day} de ${r} de ${n.year}`;
}
function We(a) {
  var t, e, n, o;
  return !a || a.status !== "error" ? null : jt((t = a.error) == null ? void 0 : t.http_status, (e = a.error) == null ? void 0 : e.message) ? pt : (n = a.error) != null && n.http_status ? `erro: ${a.error.http_status}` : `erro: ${((o = a.error) == null ? void 0 : o.message) || "indisponível"}`;
}
function oa(a) {
  return a ? a.status === "live" || a.status === "empty" ? "live" : a.status === "stale" ? "stale" : "error" : "stale";
}
function Fc(a) {
  if (!Array.isArray(a) || a.length === 0) return [];
  const t = /* @__PURE__ */ new Map();
  for (const e of a) {
    const n = typeof (e == null ? void 0 : e.status_code) == "number" && Number.isFinite(e.status_code) ? e.status_code : 0;
    let o = t.get(n);
    o || (o = {
      status_code: n,
      count: 0,
      categories: {},
      latest_at: null,
      sample_message: null
    }, t.set(n, o)), o.count += 1;
    const r = ((e == null ? void 0 : e.category) || (e == null ? void 0 : e.error_type) || (e == null ? void 0 : e.error_phase) || "outro").trim() || "outro";
    o.categories[r] = (o.categories[r] || 0) + 1, e != null && e.created_at && (!o.latest_at || e.created_at > o.latest_at) && (o.latest_at = e.created_at), !o.sample_message && (e != null && e.message) && e.message.trim() && (o.sample_message = e.message.trim());
  }
  return Array.from(t.values()).sort((e, n) => n.count - e.count || n.status_code - e.status_code);
}
function Ic(a, t) {
  if (!Array.isArray(a) || a.length === 0) return [];
  const e = t && typeof t == "object" ? t : null;
  return a.map((n) => {
    var l;
    const o = e ? e[String(n.id)] : void 0, r = o && typeof o.today_actual_cost == "number" && Number.isFinite(o.today_actual_cost) ? o.today_actual_cost : null, c = o && typeof o.total_actual_cost == "number" && Number.isFinite(o.total_actual_cost) ? o.total_actual_cost : null, s = typeof n.quota == "number" && Number.isFinite(n.quota) ? n.quota : null, u = typeof n.quota_used == "number" && Number.isFinite(n.quota_used) ? n.quota_used : null;
    return {
      id: n.id,
      name: n.name || `Chave #${n.id}`,
      status: n.status || "unknown",
      group_name: ((l = n.group) == null ? void 0 : l.name) || null,
      today_cost: r,
      total_cost: c,
      quota: s,
      quota_used: u,
      last_used_at: n.last_used_at || null
    };
  }).sort((n, o) => {
    const r = n.total_cost ?? -1, c = o.total_cost ?? -1;
    if (c !== r) return c - r;
    const s = n.today_cost ?? -1, u = o.today_cost ?? -1;
    return u !== s ? u - s : n.name.localeCompare(o.name);
  });
}
function Oc(a) {
  var n, o, r;
  if (!a) return [];
  const t = (n = a.snapshot.data) == null ? void 0 : n.trend;
  if (Array.isArray(t) && t.length > 0) return t;
  const e = (r = (o = a.trendFallback) == null ? void 0 : o.data) == null ? void 0 : r.trend;
  return Array.isArray(e) && e.length > 0 ? e : [];
}
function $c(a) {
  var e;
  const t = (e = a == null ? void 0 : a.snapshot.data) == null ? void 0 : e.models;
  return !Array.isArray(t) || t.length === 0 ? [] : [...t].sort((n, o) => (o.actual_cost || 0) - (n.actual_cost || 0) || (o.requests || 0) - (n.requests || 0));
}
function Bc(a, t) {
  if (!a) return "";
  if (t === "hour") {
    const n = a.match(/(\d{2}:\d{2})/);
    return n ? n[1] : a.slice(-5);
  }
  const e = a.match(/(\d{4})-(\d{2})-(\d{2})/);
  return e ? `${e[3]}/${e[2]}` : a;
}
function $o(a) {
  return a >= 500 ? "danger" : a === 429 || a >= 400 ? "warn" : "info";
}
function Dc(a) {
  const t = a.toLowerCase();
  return t === "active" ? "ok" : t === "inactive" || t === "disabled" ? "warn" : t === "revoked" || t === "expired" ? "danger" : "neutral";
}
function ra(a, t) {
  var s;
  const e = t.state === "live" ? "ok" : t.state === "stale" ? "warn" : "danger", n = t.label || (t.state === "live" ? "Ao vivo" : t.state === "stale" ? "Em cache" : "Erro"), o = Ra(t.updatedAt), r = (s = t.hostUI) == null ? void 0 : s.RelativeTime, c = t.updatedAt && typeof r == "function" && o !== null ? a.createElement(r, { timestamp: o }) : t.updatedAt ? En(t.updatedAt) : null;
  return a.createElement(
    "span",
    { className: "ut-meta", "data-state": t.state, title: t.source },
    a.createElement(
      "span",
      { className: "ut-meta-status" },
      a.createElement("span", { className: "ut-dot", "data-tone": e, "aria-hidden": "true" }),
      a.createElement("span", null, n)
    ),
    c ? a.createElement("span", { className: "nm-num" }, c) : null
  );
}
async function Rc(a, t, e) {
  var p, g;
  const n = Er(t, e == null ? void 0 : e.now, e == null ? void 0 : e.timezone), o = (e == null ? void 0 : e.granularity) || n.granularity, r = {
    start_date: n.start_date,
    end_date: n.end_date,
    timezone: n.timezone
  }, [c, s, u, l, i] = await Promise.all([
    a.getUsageStats(r),
    a.getDashboardSnapshotV2({
      ...r,
      granularity: o,
      include_trend: !0,
      include_model_stats: !0,
      include_group_stats: !1
    }),
    a.listApiKeys({ page: 1, page_size: 100 }),
    a.listUsageErrors({ ...r, page: 1, page_size: 100 }),
    a.listUsage({ ...r, page: 1, page_size: 100 })
  ]);
  let m = null;
  s.status !== "error" && (!Array.isArray((p = s.data) == null ? void 0 : p.trend) || s.data.trend.length === 0) && (m = await a.getDashboardTrend({
    ...r,
    granularity: o
  }));
  let d;
  const f = Array.isArray((g = u.data) == null ? void 0 : g.items) ? u.data.items.map((C) => C.id).filter((C) => typeof C == "number" && Number.isFinite(C)) : [];
  return f.length > 0 ? d = await a.getApiKeysUsage(f) : d = {
    status: u.status === "error" ? "error" : "empty",
    data: u.status === "error" ? null : { stats: {} },
    fetched_at: u.fetched_at,
    source: u.source,
    route: "/usage/dashboard/api-keys-usage",
    error: u.error
  }, {
    period: t,
    granularity: o,
    range: n,
    stats: c,
    snapshot: s,
    trendFallback: m,
    apiKeys: u,
    apiKeysUsage: d,
    errors: l,
    logs: i,
    logsNotice: null
  };
}
async function qc(a, t, e) {
  var M, k, v, b, A, S, L, B;
  const n = (e == null ? void 0 : e.now) || /* @__PURE__ */ new Date(), o = Er(t, n, e == null ? void 0 : e.timezone), r = (e == null ? void 0 : e.granularity) || o.granularity, c = (e == null ? void 0 : e.mcpClient) || Et(a, {
    getToken: (e == null ? void 0 : e.getToken) || (() => null),
    now: () => n.getTime()
  }), s = {
    start_date: o.start_date,
    end_date: o.end_date,
    timezone: o.timezone
  }, u = ir(n.getTime()), [l, i, m, d] = await Promise.all([
    c.getUsageStats(s),
    c.fetchDailyUsageCurve({
      start_date: o.start_date,
      end_date: o.end_date,
      timezone: o.timezone,
      concurrency: (e == null ? void 0 : e.maxConcurrency) ?? 6,
      todayDateKey: u
    }),
    c.fetchPaginatedUsageLogs({
      ...s,
      pageSize: 100,
      maxPages: (e == null ? void 0 : e.maxLogPages) ?? 5
    }),
    c.listApiKeys({ page: 1, page_size: 100 })
  ]), f = ((M = i.data) == null ? void 0 : M.trend) || [], p = ((k = m.data) == null ? void 0 : k.byModel) || [], g = i.status === "error" && m.status === "error" ? "error" : i.status === "stale" || m.status === "stale" ? "stale" : f.length > 0 || p.length > 0 ? "live" : "empty", C = {
    status: g,
    data: g === "error" ? null : {
      generated_at: i.fetched_at || m.fetched_at || n.toISOString(),
      start_date: o.start_date,
      end_date: o.end_date,
      granularity: r,
      trend: f,
      models: p
    },
    fetched_at: i.fetched_at || m.fetched_at || l.fetched_at,
    source: i.source !== "none" ? i.source : m.source,
    route: "mcp:user_get_usage_stats+user_list_usage",
    error: g === "error" ? i.error || m.error : void 0
  }, _ = {}, O = ((v = m.data) == null ? void 0 : v.byApiKey) || {};
  for (const [G, E] of Object.entries(O))
    _[G] = {
      api_key_id: Number(G),
      today_actual_cost: E.actual_cost,
      total_actual_cost: E.actual_cost
    };
  const x = {
    status: d.status === "error" ? "error" : Object.keys(_).length > 0 ? m.status === "stale" ? "stale" : "live" : "empty",
    data: d.status === "error" ? null : { stats: _ },
    fetched_at: m.fetched_at || d.fetched_at,
    source: m.source,
    route: "mcp:user_list_usage",
    error: d.status === "error" ? d.error : void 0
  }, y = {
    status: "empty",
    data: { items: [], total: 0, page: 1, page_size: 100, pages: 0 },
    fetched_at: l.fetched_at,
    source: l.source,
    route: "mcp:unavailable"
  }, h = m.status === "error" ? {
    status: "error",
    data: null,
    fetched_at: m.fetched_at,
    source: m.source,
    route: m.route,
    error: m.error
  } : {
    status: m.status,
    data: {
      items: ((b = m.data) == null ? void 0 : b.items) || [],
      total: ((A = m.data) == null ? void 0 : A.total) || 0,
      page: 1,
      page_size: ((S = m.data) == null ? void 0 : S.pageSize) || 100,
      pages: ((L = m.data) == null ? void 0 : L.pagesFetched) || 1
    },
    fetched_at: m.fetched_at,
    source: m.source,
    route: m.route,
    error: m.error
  };
  return {
    period: t,
    granularity: r,
    range: o,
    stats: l,
    snapshot: C,
    trendFallback: null,
    apiKeys: d,
    apiKeysUsage: x,
    errors: y,
    logs: h,
    logsNotice: ((B = m.data) == null ? void 0 : B.notice) ?? null
  };
}
function Uc(a) {
  const t = a == null ? void 0 : a.react, e = xr(t);
  return function(o) {
    var ie, N, se, xe, Te, Fe, Q, D, ke, Se;
    const { token: r, loadToken: c, hostUI: s = null, apiClient: u } = o, [l, i] = t.useState("7d"), [m, d] = t.useState(null), [f, p] = t.useState("actual_cost"), [g, C] = t.useState(null), [_, O] = t.useState(!1), x = m || (l === "today" ? "hour" : "day"), y = t.useCallback(async () => r && r.trim() ? r.trim() : c ? c() : null, [r, c]), h = t.useRef(null);
    h.current ? u && h.current !== u && (h.current = u) : h.current = u || Wt(a, {
      getToken: y
    });
    const M = t.useCallback(
      async (U, z) => {
        O(!0);
        try {
          if (!u) {
            const w = await y();
            if (zt(w)) {
              const X = await qc(a, U, {
                granularity: z,
                getToken: () => w
              });
              C(X);
              return;
            }
          }
          if (!h.current) return;
          const re = await Rc(h.current, U, {
            granularity: z
          });
          C(re);
        } finally {
          O(!1);
        }
      },
      [u, y]
    );
    t.useEffect(() => {
      M(l, x);
    }, [l, x, M]);
    const k = (U) => {
      i(U === "today" || U === "30d" ? U : "7d"), d(null);
    }, v = (g == null ? void 0 : g.stats) || null, b = (g == null ? void 0 : g.snapshot) || null, A = (v == null ? void 0 : v.data) || null, S = Oc(g), L = $c(g), B = Ic((ie = g == null ? void 0 : g.apiKeys.data) == null ? void 0 : ie.items, (N = g == null ? void 0 : g.apiKeysUsage.data) == null ? void 0 : N.stats), G = Fc((se = g == null ? void 0 : g.errors.data) == null ? void 0 : se.items), E = t.useMemo(
      () => {
        var U;
        return Da(((U = g == null ? void 0 : g.logs.data) == null ? void 0 : U.items) || []);
      },
      [(xe = g == null ? void 0 : g.logs.data) == null ? void 0 : xe.items]
    ), T = We(v) || We(b), R = T ? "error" : oa(v || b), q = (v == null ? void 0 : v.fetched_at) || (b == null ? void 0 : b.fetched_at) || null, K = s != null && s.Tabs ? t.createElement(s.Tabs, {
      items: zo.map((U) => ({ id: U.id, label: U.label })),
      value: l,
      onChange: k,
      variant: "segmented"
    }) : t.createElement(
      "div",
      { className: "nm-segmented", role: "tablist", "aria-label": "Período de uso" },
      ...zo.map(
        (U) => t.createElement(
          "button",
          {
            key: U.id,
            type: "button",
            role: "tab",
            "aria-selected": l === U.id,
            className: "nm-seg-btn",
            "data-active": l === U.id ? "true" : "false",
            onClick: () => k(U.id)
          },
          U.label
        )
      )
    ), oe = t.createElement(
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
      t.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        t.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          t.createElement("h3", { className: "nm-shell-title" }, "Uso"),
          T ? t.createElement("span", { className: "nm-pill", "data-tone": "danger" }, T) : null
        ),
        ra(t, {
          source: "Sub2API",
          updatedAt: q,
          state: R,
          label: T || void 0,
          hostUI: s
        })
      ),
      t.createElement(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
        K,
        t.createElement(
          "button",
          {
            type: "button",
            className: "nm-btn",
            disabled: _,
            onClick: () => M(l, x)
          },
          _ ? "Atualizando…" : "Atualizar"
        )
      )
    ), F = A && typeof A.total_cache_tokens == "number" ? A.total_cache_tokens : A && (typeof A.total_cache_creation_tokens == "number" || typeof A.total_cache_read_tokens == "number") ? (A.total_cache_creation_tokens || 0) + (A.total_cache_read_tokens || 0) : null, ee = _ && !g ? zr(t, { count: 4, height: 76 }) : t.createElement(
      "section",
      { className: "ut-summary", "data-section": "usage-kpis" },
      t.createElement(
        "div",
        { className: "ut-summary-hero" },
        t.createElement(
          "div",
          null,
          t.createElement("div", { className: "ut-summary-kicker" }, "Custo cobrado no período"),
          t.createElement("div", { className: "ut-summary-cost" }, ut(A == null ? void 0 : A.total_actual_cost)),
          t.createElement(
            "div",
            { className: "ut-summary-sub" },
            A && typeof A.total_cost == "number" ? `Preço de tabela: ${ut(A.total_cost)}` : g ? `Janela ${Oo(g.range.start_date, g.range.end_date)}` : "Sem leitura no período"
          )
        ),
        g ? t.createElement(
          "span",
          { className: "ut-strip-sub" },
          Oo(g.range.start_date, g.range.end_date)
        ) : null
      ),
      t.createElement(
        "div",
        { className: "ut-summary-strip" },
        t.createElement(
          "div",
          { className: "ut-strip-cell" },
          t.createElement("span", { className: "ut-strip-label" }, "Requisições"),
          t.createElement("span", { className: "ut-strip-val" }, vt(A == null ? void 0 : A.total_requests)),
          t.createElement(
            "span",
            { className: "ut-strip-sub" },
            (v == null ? void 0 : v.status) === "stale" ? "Cache local" : "Chamadas contabilizadas"
          )
        ),
        t.createElement(
          "div",
          { className: "ut-strip-cell" },
          t.createElement("span", { className: "ut-strip-label" }, "Tokens"),
          t.createElement("span", { className: "ut-strip-val" }, yt(A == null ? void 0 : A.total_tokens)),
          t.createElement(
            "span",
            { className: "ut-strip-sub" },
            A ? `Entrada ${yt(A.total_input_tokens)}, saída ${yt(A.total_output_tokens)}, cache ${yt(F)}` : "Entrada, saída e cache"
          )
        ),
        t.createElement(
          "div",
          { className: "ut-strip-cell" },
          t.createElement("span", { className: "ut-strip-label" }, "Duração média"),
          t.createElement("span", { className: "ut-strip-val" }, Lo(A == null ? void 0 : A.average_duration_ms)),
          t.createElement(
            "span",
            { className: "ut-strip-sub" },
            (v == null ? void 0 : v.status) === "stale" ? "Cache local" : "Tempo médio por resposta"
          )
        )
      )
    ), P = We(b) || We(g == null ? void 0 : g.trendFallback), ue = (U) => f === "requests" ? vt(U) : f === "total_tokens" ? yt(U) : ut(U), ge = S.map((U) => {
      const z = Bc(U.date, x), re = f === "requests" ? U.requests : f === "total_tokens" ? U.total_tokens : U.actual_cost;
      return {
        id: U.date,
        label: z,
        value: re,
        tooltipTitle: z,
        tooltipValue: ue(re),
        tooltipSub: `${yt(U.total_tokens)} tokens, ${vt(U.requests)} requisições`
      };
    }), he = t.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-trend" },
      t.createElement(
        "div",
        { className: "ut-section-head" },
        t.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          t.createElement("h4", { className: "ut-section-title" }, "Tendência"),
          t.createElement(
            "span",
            { className: "nm-pill" },
            x === "hour" ? "por hora" : "por dia"
          ),
          P ? t.createElement("span", { className: "nm-pill", "data-tone": "danger" }, P) : null
        ),
        t.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
          t.createElement(
            "div",
            { className: "nm-segmented" },
            ...[
              { id: "actual_cost", label: "Custo" },
              { id: "requests", label: "Requisições" },
              { id: "total_tokens", label: "Tokens" }
            ].map(
              (U) => t.createElement(
                "button",
                {
                  key: U.id,
                  type: "button",
                  className: "nm-seg-btn",
                  "data-active": f === U.id ? "true" : "false",
                  onClick: () => p(U.id)
                },
                U.label
              )
            )
          ),
          t.createElement(
            "div",
            { className: "nm-segmented" },
            ...[
              { id: "hour", label: "Hora" },
              { id: "day", label: "Dia" }
            ].map(
              (U) => t.createElement(
                "button",
                {
                  key: U.id,
                  type: "button",
                  className: "nm-seg-btn",
                  "data-active": x === U.id ? "true" : "false",
                  onClick: () => d(U.id)
                },
                U.label
              )
            )
          )
        )
      ),
      P ? Xe(t, {
        title: `Falha ao carregar tendência (${P})`,
        description: ((Te = b == null ? void 0 : b.error) == null ? void 0 : Te.message) || "A API não respondeu para o período selecionado.",
        hostUI: s
      }) : ge.length > 0 ? t.createElement(e, {
        points: ge,
        width: 680,
        height: 160,
        tone: f === "actual_cost" ? "accent" : f === "requests" ? "info" : "ok",
        accentColor: f === "actual_cost" ? "var(--affordance-accent-prominent, var(--nm-primary, AccentColor))" : void 0,
        panelBgColor: "var(--nm-card-bg, var(--bg-panel, Canvas))",
        gridColor: "var(--nm-border, var(--border-primary))",
        mutedColor: "var(--nm-muted, var(--text-tertiary))",
        borderStrongColor: "var(--nm-border-strong, var(--border-prominent))",
        surfaceInsetColor: "var(--nm-surface-inset, var(--surface-inset, Canvas))",
        ariaLabel: "Gráfico de tendência de uso"
      }) : Xe(t, {
        title: "Sem série temporal no período",
        description: "Nenhum ponto de consumo retornado pelo gateway para esta janela.",
        hostUI: s
      })
    ), ve = t.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-models" },
      t.createElement(
        "div",
        { className: "ut-section-head" },
        t.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          t.createElement("h4", { className: "ut-section-title" }, "Ranking de modelos"),
          g != null && g.logsNotice ? t.createElement("span", { className: "nm-pill" }, g.logsNotice) : null
        ),
        ra(t, {
          source: "snapshot-v2",
          updatedAt: (b == null ? void 0 : b.fetched_at) || null,
          state: oa(b),
          label: We(b) || void 0,
          hostUI: s
        })
      ),
      We(b) ? Xe(t, {
        title: `Ranking indisponível (${We(b)})`,
        description: (Fe = b == null ? void 0 : b.error) == null ? void 0 : Fe.message,
        hostUI: s
      }) : L.length === 0 ? Xe(t, {
        title: "Sem consumo por modelo",
        description: "Nenhuma requisição registrada no período selecionado.",
        hostUI: s
      }) : t.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "12px" } },
        _n(t, {
          items: L.slice(0, 12).map((U) => ({
            id: U.model,
            label: U.model,
            value: U.actual_cost > 0 ? U.actual_cost : U.requests,
            valueLabel: `${ut(U.actual_cost)} (${vt(U.requests)} requisições)`,
            tone: "accent"
          })),
          ariaLabel: "Ranking de modelos por custo cobrado"
        }),
        t.createElement(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "6px" } },
          ...L.slice(0, 6).map(
            (U) => At(t, {
              kind: "cost",
              label: U.model,
              value: `${yt(U.total_tokens)} tokens`,
              tone: "info"
            })
          )
        )
      )
    ), I = We(g == null ? void 0 : g.apiKeys) || We(g == null ? void 0 : g.apiKeysUsage), H = t.createElement(
      "section",
      { className: "ui-card", "data-section": "usage-api-keys" },
      t.createElement(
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
        t.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          t.createElement("h4", { className: "ut-section-title" }, "Chaves de API"),
          I ? t.createElement("span", { className: "nm-pill", "data-tone": "danger" }, I) : null
        ),
        ra(t, {
          source: "api-keys-usage",
          updatedAt: (g == null ? void 0 : g.apiKeysUsage.fetched_at) || (g == null ? void 0 : g.apiKeys.fetched_at) || null,
          state: I ? "error" : oa(g == null ? void 0 : g.apiKeys),
          label: I || void 0,
          hostUI: s
        })
      ),
      We(g == null ? void 0 : g.apiKeys) ? t.createElement(
        "div",
        { style: { padding: "0 16px 16px" } },
        Xe(t, {
          title: `Chaves indisponíveis (${We(g == null ? void 0 : g.apiKeys)})`,
          description: (Q = g == null ? void 0 : g.apiKeys.error) == null ? void 0 : Q.message,
          hostUI: s
        })
      ) : B.length === 0 ? t.createElement(
        "div",
        { style: { padding: "0 16px 16px" } },
        Xe(t, {
          title: "Nenhuma chave de API encontrada",
          description: "Crie ou vincule uma chave na conta NexusMind para acompanhar o consumo por chave.",
          hostUI: s
        })
      ) : t.createElement(
        "div",
        { style: { width: "100%", overflowX: "auto" } },
        t.createElement(
          "table",
          { className: "nm-table" },
          t.createElement(
            "thead",
            null,
            t.createElement(
              "tr",
              null,
              t.createElement("th", null, "Chave"),
              t.createElement("th", null, "Status"),
              t.createElement("th", null, "Hoje"),
              t.createElement("th", null, "Acumulado"),
              t.createElement("th", null, "Cota"),
              t.createElement("th", null, "Último uso")
            )
          ),
          t.createElement(
            "tbody",
            null,
            ...B.map((U) => {
              const z = U.quota !== null && U.quota > 0 ? `${ut(U.quota_used)} / ${ut(U.quota)}` : U.quota === 0 ? "ilimitada" : "—";
              return t.createElement(
                "tr",
                { key: U.id },
                t.createElement(
                  "td",
                  null,
                  t.createElement("div", { style: { fontWeight: 600 } }, U.name),
                  U.group_name ? t.createElement(
                    "div",
                    { style: { fontSize: "11.5px", color: "var(--nm-muted)" } },
                    U.group_name
                  ) : null
                ),
                t.createElement(
                  "td",
                  null,
                  t.createElement(
                    "span",
                    { className: "nm-pill", "data-tone": Dc(U.status) },
                    U.status
                  )
                ),
                t.createElement("td", { className: "nm-num" }, ut(U.today_cost)),
                t.createElement("td", { className: "nm-num" }, ut(U.total_cost)),
                t.createElement("td", { className: "nm-num" }, z),
                t.createElement("td", { className: "nm-num" }, Lc(U.last_used_at))
              );
            })
          )
        )
      )
    ), W = We(g == null ? void 0 : g.errors), te = t.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-errors" },
      t.createElement(
        "div",
        { className: "ut-section-head" },
        t.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          t.createElement("h4", { className: "ut-section-title" }, "Erros por status HTTP"),
          W ? t.createElement("span", { className: "nm-pill", "data-tone": "danger" }, W) : null
        ),
        ra(t, {
          source: "/usage/errors",
          updatedAt: (g == null ? void 0 : g.errors.fetched_at) || null,
          state: oa(g == null ? void 0 : g.errors),
          label: W || void 0,
          hostUI: s
        })
      ),
      W ? Xe(t, {
        title: `Falha ao consultar erros (${W})`,
        description: ((D = g == null ? void 0 : g.errors.error) == null ? void 0 : D.http_status) === 403 ? "Visualização de erros por usuário desabilitada no servidor ou sem permissão." : (ke = g == null ? void 0 : g.errors.error) == null ? void 0 : ke.message,
        hostUI: s
      }) : G.length === 0 ? Xe(t, {
        title: "Nenhum erro no período",
        description: "Nenhuma requisição com falha retornada por /usage/errors nesta janela.",
        hostUI: s
      }) : t.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "8px" } },
        ...G.map((U) => {
          const z = Object.entries(U.categories).sort((re, w) => w[1] - re[1]).map(([re, w]) => `${re} (${w})`).join(", ");
          return t.createElement(
            "div",
            {
              key: U.status_code,
              className: "nm-list-row",
              style: { padding: "8px 0" }
            },
            t.createElement(
              "div",
              { style: { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 } },
              t.createElement(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                t.createElement(
                  "span",
                  { className: "nm-pill", "data-tone": $o(U.status_code) },
                  `HTTP ${U.status_code}`
                ),
                t.createElement(
                  "span",
                  { style: { fontSize: "12px", color: "var(--nm-fg-secondary)" } },
                  z
                )
              ),
              U.sample_message ? t.createElement(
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
                U.sample_message
              ) : null
            ),
            At(t, {
              kind: "custom",
              label: "ocorrências",
              value: vt(U.count),
              tone: $o(U.status_code)
            })
          );
        })
      )
    ), j = We(g == null ? void 0 : g.logs), ce = E.totals.attributed_requests > 0, Y = t.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-by-agent" },
      t.createElement(
        "div",
        { className: "ut-section-head" },
        t.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          t.createElement("h4", { className: "ut-section-title" }, "Por agente"),
          t.createElement("span", { className: "nm-pill nm-mono" }, `${ia}<slug>`),
          g != null && g.logsNotice ? t.createElement("span", { className: "nm-pill" }, g.logsNotice) : null,
          j ? t.createElement("span", { className: "nm-pill", "data-tone": "danger" }, j) : null
        ),
        ra(t, {
          source: "/usage",
          updatedAt: (g == null ? void 0 : g.logs.fetched_at) || null,
          state: oa(g == null ? void 0 : g.logs),
          label: j || void 0,
          hostUI: s
        })
      ),
      j ? Xe(t, {
        title: `Logs de uso indisponíveis (${j})`,
        description: (Se = g == null ? void 0 : g.logs.error) == null ? void 0 : Se.message,
        hostUI: s
      }) : ce ? t.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "12px" } },
        _n(t, {
          items: E.agents.map((U) => {
            const z = U.agent !== bt;
            return {
              id: U.agent,
              label: U.agent,
              value: U.actual_cost > 0 ? U.actual_cost : U.requests,
              valueLabel: `${ut(U.actual_cost)} (${vt(U.requests)} requisições)`,
              tone: z ? "accent" : "info"
            };
          }),
          ariaLabel: "Consumo agrupado por agente"
        }),
        t.createElement(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "6px" } },
          ...E.agents.map((U) => {
            const z = U.agent !== bt;
            return At(t, {
              kind: "cost",
              label: U.agent,
              value: `${yt(U.tokens.total)} tokens, p50 ${Lo(U.duration_ms.p50)}`,
              tone: z ? "ok" : "neutral"
            });
          })
        )
      ) : Xe(t, {
        title: "Agentes ainda não se identificam nas requisições",
        description: E.totals.unattributed_requests > 0 ? `${vt(E.totals.unattributed_requests)} requisições no período chegaram sem session_id "${ia}<slug>". Assim que os agentes enviarem o cabeçalho de sessão, o custo por agente aparece aqui.` : `Nenhuma requisição identificada com session_id "${ia}<slug>" neste período.`,
        hostUI: s
      })
    );
    return t.createElement(
      "div",
      {
        className: "nm-shell-body",
        "data-usage-tab": "true",
        "data-usage-period": l
      },
      t.createElement("style", { "data-usage-tab-css": "true" }, Ec),
      oe,
      ee,
      he,
      t.createElement("div", { className: "ut-grid2" }, ve, te),
      H,
      Y
    );
  };
}
const Ma = Object.freeze({
  ok: "#3dd68c",
  warn: "#fbbf24",
  danger: "#f87171",
  info: "#60a5fa"
}), Bo = `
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
  --nm-ok: var(--green-11, ${Ma.ok});
  --nm-ok-soft: var(--green-3, color-mix(in srgb, var(--nm-ok) 14%, transparent));
  --nm-ok-border: var(--green-7, color-mix(in srgb, var(--nm-ok) 38%, transparent));
  --nm-warn: var(--amber-11, ${Ma.warn});
  --nm-warn-soft: var(--amber-3, color-mix(in srgb, var(--nm-warn) 14%, transparent));
  --nm-warn-border: var(--amber-7, color-mix(in srgb, var(--nm-warn) 38%, transparent));
  --nm-danger: var(--red-11, ${Ma.danger});
  --nm-danger-soft: var(--red-3, color-mix(in srgb, var(--nm-danger) 14%, transparent));
  --nm-danger-border: var(--red-7, color-mix(in srgb, var(--nm-danger) 42%, transparent));
  --nm-info: var(--blue-11, ${Ma.info});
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
  box-sizing: border-box;
  -webkit-font-smoothing: antialiased;
}

[data-nexusmind-root="true"] *,
[data-nexusmind-root="true"] *::before,
[data-nexusmind-root="true"] *::after {
  box-sizing: border-box;
}

[data-nexusmind-root="true"] button,
[data-nexusmind-root="true"] input,
[data-nexusmind-root="true"] select,
[data-nexusmind-root="true"] textarea {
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
  padding: 5px 11px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--nm-muted);
  font-size: 12px;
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
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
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
  border-radius: 8px;
  background: var(--nm-inset);
  border: 1px solid var(--nm-border);
  color: var(--nm-fg);
  font-size: 12px;
  padding: 5px 10px;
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
function jc() {
  try {
    const a = new URL(Nn), t = a.hostname.startsWith("api.") ? a.hostname : `api.${a.hostname}`;
    return `${a.protocol}//${t}`;
  } catch {
    return "https://api.nexusmind.digital";
  }
}
const Tt = jc(), Ue = `${Tt}/v1`, Pr = `${Tt}/v1beta`;
function Bt(a) {
  return `${a}_API_KEY`;
}
const Gc = Object.freeze({
  openai: {
    platformKey: "openai",
    label: "OpenAI",
    logoKey: "openai",
    accentToken: "var(--accent-9)",
    accentSoftToken: "var(--accent-3)",
    accentBorderToken: "var(--accent-7)",
    engine: "openai",
    baseUrl: Ue,
    piApi: "openai-compatible",
    piBaseUrl: Ue,
    apiKeyEnv: Bt("OPENAI"),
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
    baseUrl: Tt,
    piApi: "anthropic-messages",
    piBaseUrl: Tt,
    apiKeyEnv: Bt("ANTHROPIC"),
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
    baseUrl: Ue,
    nativeBaseUrl: Pr,
    piApi: "openai-compatible",
    piBaseUrl: Ue,
    apiKeyEnv: Bt("GEMINI"),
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
    baseUrl: Ue,
    piApi: "openai-compatible",
    piBaseUrl: Ue,
    apiKeyEnv: Bt("ANTIGRAVITY"),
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
    baseUrl: Ue,
    piApi: "openai-compatible",
    piBaseUrl: Ue,
    apiKeyEnv: Bt("GROK"),
    defaultModel: "grok-4.5",
    defaultCtx: 131072,
    defaultOut: 8192,
    isGeneric: !1
  }
}), Kc = Object.freeze({
  openai: "nexusmind_openai",
  anthropic: "nexusmind_anthropic",
  gemini: "nexusmind_gemini",
  antigravity: "nexusmind_antigravity",
  grok: "nexusmind_grok"
});
function Oa(a, t) {
  const e = String(a || "").trim().toLowerCase();
  if (e === "claude") return "anthropic";
  if (e === "xai") return "grok";
  if (e === "google" || e === "google-ai" || e === "vertex-gemini") return "gemini";
  if (e) return e;
  const n = String(t || "").trim().toLowerCase();
  return n.includes("antigravity") ? "antigravity" : n.includes("gemini") ? "gemini" : n.includes("claude") || n.includes("anthropic") ? "anthropic" : n.includes("grok") || n.includes("xai") ? "grok" : n.includes("openai") || n.includes("gpt") ? "openai" : "custom";
}
function Lr(a) {
  return String(a || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "group";
}
function Fr(a, t) {
  const e = Oa(a, t), n = Gc[e];
  if (n) return n;
  const o = e === "custom" ? String(t || "").trim() || "Grupo" : e.charAt(0).toUpperCase() + e.slice(1), r = Lr(e === "custom" ? t || "custom" : e).toUpperCase();
  return {
    platformKey: e,
    label: o,
    logoKey: "generic",
    accentToken: "var(--accent-9)",
    accentSoftToken: "var(--accent-3)",
    accentBorderToken: "var(--accent-7)",
    engine: "openai",
    baseUrl: Ue,
    piApi: "openai-compatible",
    piBaseUrl: Ue,
    apiKeyEnv: Bt(`NEXUSMIND_${r}`),
    defaultModel: "",
    defaultCtx: 131072,
    defaultOut: 8192,
    isGeneric: !0
  };
}
function Wc(a, t) {
  const e = Oa(a.platform, a.name), n = Kc[e];
  if (n && !t.has(n))
    return t.add(n), n;
  const o = Lr(a.name || e), r = o.startsWith("nexusmind_") ? o : `nexusmind_${o}`;
  if (!t.has(r))
    return t.add(r), r;
  const c = `${r}_${a.id}`;
  return t.add(c), c;
}
function gd(a) {
  return typeof a != "number" || !Number.isFinite(a) || a <= 0 ? "1x" : `${Number(a.toFixed(2))}x`;
}
function Vc(a) {
  const t = Array.isArray(a.keys) ? a.keys : [], e = a.rates && typeof a.rates == "object" ? a.rates : {}, n = a.localKeys && typeof a.localKeys == "object" ? a.localKeys : {}, o = /* @__PURE__ */ new Map();
  for (const i of Array.isArray(a.groups) ? a.groups : [])
    i && typeof i.id == "number" && o.set(i.id, i);
  for (const i of t)
    i != null && i.group && typeof i.group.id == "number" && !o.has(i.group.id) && o.set(i.group.id, i.group);
  const r = /* @__PURE__ */ new Map();
  for (const i of t)
    !i || typeof i.group_id != "number" || !(String(i.status || "active").toLowerCase() === "active") || r.has(i.group_id) || r.set(i.group_id, i);
  const c = {
    openai: 1,
    anthropic: 2,
    antigravity: 3,
    grok: 4,
    gemini: 5
  }, s = Array.from(o.values()).sort((i, m) => {
    const d = c[Oa(i.platform, i.name)] ?? 99, f = c[Oa(m.platform, m.name)] ?? 99;
    return d !== f ? d - f : String(i.name || "").localeCompare(String(m.name || ""));
  }), u = /* @__PURE__ */ new Set(), l = [];
  for (const i of s) {
    const m = Wc(i, u), d = Fr(i.platform, i.name), f = r.get(i.id) || null, p = typeof n[m] == "string" ? n[m].trim() : "", C = (typeof (f == null ? void 0 : f.key) == "string" ? f.key.trim() : "") || p, _ = !!(f || p), O = String(i.status || "active").toLowerCase(), x = O === "active", y = x && _;
    let h = null;
    x ? _ || (h = "Sem chave ativa vinculada a este grupo") : h = `Grupo inativo na conta (${O})`;
    const M = e[String(i.id)], k = typeof M == "number" && Number.isFinite(M) && M > 0 ? M : typeof i.rate_multiplier == "number" && Number.isFinite(i.rate_multiplier) && i.rate_multiplier > 0 ? i.rate_multiplier : 1, v = String(i.name || d.label).trim() || d.label, b = v.toLowerCase().startsWith("nexusmind") ? v : `NexusMind ${v}`;
    l.push({
      id: m,
      groupId: i.id,
      platformKey: d.platformKey,
      platformLabel: d.label,
      groupName: v,
      displayName: b,
      description: String(i.description || "").trim() || `Grupo ${v} (${d.label}) via NexusMind Gateway`,
      logoKey: d.logoKey,
      accentToken: d.accentToken,
      accentSoftToken: d.accentSoftToken,
      accentBorderToken: d.accentBorderToken,
      rateMultiplier: k,
      subscriptionType: String(i.subscription_type || "standard"),
      isExclusive: !!i.is_exclusive,
      status: O,
      hasActiveKey: _,
      enabled: y,
      disabledReason: h,
      activeKeyId: (f == null ? void 0 : f.id) ?? null,
      activeKeyName: (f == null ? void 0 : f.name) ?? null,
      defaultKey: C,
      defaultModel: d.defaultModel,
      defaultCtx: d.defaultCtx,
      defaultOut: d.defaultOut,
      engine: d.engine,
      baseUrl: d.baseUrl,
      nativeBaseUrl: d.nativeBaseUrl,
      piApi: d.piApi,
      piBaseUrl: d.piBaseUrl,
      apiKeyEnv: d.apiKeyEnv,
      isGenericPlatform: d.isGeneric,
      isOfflineFallback: !1
    });
  }
  return l;
}
function Ir(a = {}) {
  return [
    { id: "nexusmind_openai", platform: "openai", name: "Saldo OpenAI" },
    { id: "nexusmind_anthropic", platform: "anthropic", name: "Saldo Claude" },
    { id: "nexusmind_antigravity", platform: "antigravity", name: "Antigravity-Saldo" },
    { id: "nexusmind_grok", platform: "grok", name: "Grok" },
    { id: "nexusmind_gemini", platform: "gemini", name: "Gemini-Saldo" }
  ].map((e) => {
    const n = Fr(e.platform, e.name), o = typeof a[e.id] == "string" ? a[e.id].trim() : "", r = !!o;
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
function Or(a) {
  const t = {};
  for (const e of a)
    e != null && e.id && (t[e.id] = e);
  return t;
}
async function Do(a, t) {
  var p;
  const e = await t.getToken(), n = zt(e, t.preferMcp);
  let o, r, c = null;
  if (n) {
    const g = Et(a, {
      mcpUrl: t.mcpUrl,
      getToken: () => e,
      storage: t.storage,
      timeoutMs: t.timeoutMs,
      now: t.now ? () => t.now().getTime() : void 0
    }), [C, _] = await Promise.all([
      g.listGroups(),
      g.listApiKeys({ page: 1, page_size: 100 })
    ]);
    o = C, r = _;
  } else {
    const g = Wt(a, {
      baseUrl: t.baseUrl,
      getToken: () => e,
      storage: t.storage,
      timeoutMs: t.timeoutMs,
      now: t.now
    }), [C, _, O] = await Promise.all([
      g.listAvailableGroups(),
      g.listApiKeys({ page: 1, page_size: 100 }),
      g.getUserGroupRates()
    ]);
    o = C, r = _, c = O;
  }
  const s = Array.isArray(o.data) ? o.data : [], u = Array.isArray((p = r.data) == null ? void 0 : p.items) ? r.data.items : [], l = c != null && c.data && typeof c.data == "object" ? c.data : null;
  if ((o.status === "error" || o.status === "empty") && s.length === 0 && u.length === 0)
    return {
      status: o.status === "error" ? "error" : "empty",
      data: null,
      fetched_at: o.fetched_at || r.fetched_at || null,
      source: o.source,
      route: n ? "mcp:user_list_groups" : "/groups/available",
      error: o.error || r.error
    };
  const m = Vc({
    groups: s,
    keys: u,
    rates: l,
    localKeys: t.localKeys
  }), d = o.status === "stale" || r.status === "stale";
  return {
    status: m.length === 0 ? "empty" : d ? "stale" : "live",
    data: m,
    fetched_at: o.fetched_at || r.fetched_at || (t.now ? t.now() : /* @__PURE__ */ new Date()).toISOString(),
    source: o.source !== "none" ? o.source : r.source,
    route: n ? "mcp:user_list_groups" : "/groups/available",
    ...o.error || r.error ? { error: o.error || r.error } : {}
  };
}
function Hc(a) {
  const t = {};
  for (const e of a)
    e != null && e.id && (t[e.id] = {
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
  return t;
}
const Sn = 40;
function Qc(a) {
  var m;
  const t = Math.max(1, a.limit ?? Sn), e = a.usageByModel || {}, n = a.liveProbes || {}, o = Ct(), r = a.groups && Object.keys(a.groups).length > 0 ? a.groups : Ye(), c = {};
  for (const [d, f] of Object.entries(n))
    ((f == null ? void 0 : f.status) === "ok" || (f == null ? void 0 : f.status) === "error") && (c[d] = { status: f.status, latency: f.latency, errorMsg: f.errorMsg });
  const s = Mt({
    catalogModels: a.catalogModels || [],
    groups: r,
    usageByModel: e,
    usageSampleSize: a.usageSampleSize || 0,
    liveProbes: c,
    tier: "geral",
    avoidFree: !o.forceFree,
    policy: o
  }), u = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map();
  for (const d of s.models || [])
    d != null && d.model && (u.set(d.model, typeof d.score == "number" ? d.score : 0), l.set(d.model, typeof d.calls == "number" ? d.calls : 0));
  const i = {};
  for (const [d, f] of Object.entries(a.groupModelsMap)) {
    const p = Array.from(new Set((f || []).filter(Boolean))), g = (m = r[d]) == null ? void 0 : m.defaultModel, C = p.map((_) => {
      var b;
      const O = _.toLowerCase(), x = c[_], y = l.get(_) ?? Number(((b = e[_]) == null ? void 0 : b.calls) || 0), h = Mn(_, "tier2_balanced"), M = u.get(_) ?? h.capability + h.tierMatch, k = O.includes(":free") || O.includes("-free") || O.endsWith("free");
      let v = M;
      return g && _ === g && (v += 80), (x == null ? void 0 : x.status) === "ok" ? v += 200 : (x == null ? void 0 : x.status) === "error" && (v -= 150), y > 0 && (v += Math.min(60, Math.log10(y + 1) * 20)), k && !o.forceFree && (v -= 40), { mid: _, priority: v, calls: y };
    });
    C.sort((_, O) => O.priority !== _.priority ? O.priority - _.priority : O.calls !== _.calls ? O.calls - _.calls : _.mid.localeCompare(O.mid)), i[d] = C.slice(0, t).map((_) => _.mid);
  }
  return i;
}
const $r = [
  "~/.buzz/.nexusmind_auth_session.json",
  "/Users/heltonfraga/.buzz/.nexusmind_auth_session.json"
];
async function Br(a) {
  var t;
  if (!((t = a == null ? void 0 : a.host) != null && t.readFile)) return null;
  for (const e of $r)
    try {
      const n = await a.host.readFile(e), o = typeof n == "string" ? n : new TextDecoder().decode(n), r = JSON.parse(o);
      if (r && typeof r == "object")
        return { path: e, data: r };
    } catch {
    }
  return null;
}
async function rn(a, t) {
  var n, o;
  try {
    typeof localStorage < "u" && (localStorage.removeItem("nexusmind_mcp_token"), localStorage.removeItem("nexusmind_auth_session"));
  } catch {
  }
  const e = JSON.stringify(t, null, 2);
  if ((n = a == null ? void 0 : a.host) != null && n.spawn)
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
      if (await (await a.host.spawn("python", { args: [r] })).exited === 0) return !0;
    } catch {
    }
  for (const r of $r)
    try {
      if ((o = a == null ? void 0 : a.host) != null && o.writeFile)
        return await a.host.writeFile(r, e), !0;
    } catch {
    }
  return !1;
}
async function Ot(a) {
  var n;
  const t = await Br(a);
  if (!(t != null && t.data)) return null;
  const e = t.data.access_token || t.data.token || ((n = t.data.token_data) == null ? void 0 : n.access_token);
  return typeof e == "string" && e.trim().length > 0 ? e.trim() : null;
}
const yd = `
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
`, $t = {
  // Official Brand Logos
  openai: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...a },
    a.h("path", {
      d: "M22.28 12.06a5.53 5.53 0 0 0-.47-2.92 5.58 5.58 0 0 0-3.32-2.88 5.6 5.6 0 0 0-1.63-.24 5.57 5.57 0 0 0-4.04 1.76l-.42.48-1.78-1.03a5.57 5.57 0 0 0-5.74.52 5.57 5.57 0 0 0-2.3 4.88 5.54 5.54 0 0 0 .46 2.92 5.57 5.57 0 0 0 3.32 2.88c.52.16 1.07.24 1.63.24a5.58 5.58 0 0 0 4.04-1.76l.42-.48 1.78 1.03a5.57 5.57 0 0 0 5.74-.52 5.58 5.58 0 0 0 2.3-4.89zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"
    })
  ),
  claude: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...a },
    a.h("path", {
      d: "M13.5 2h-3l-.8 7.2L3.5 6 2 8.6l6.6 3.4L2 15.4 3.5 18l6.2-3.2.8 7.2h3l.8-7.2 6.2 3.2 1.5-2.6-6.6-3.4 6.6-3.4-1.5-2.6-6.2 3.2-.8-7.2z"
    })
  ),
  gemini: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...a },
    a.h("path", {
      d: "M12 2C12 7.52 7.52 12 2 12c5.48 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z"
    })
  ),
  grok: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...a },
    a.h("path", {
      d: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
    })
  ),
  generic: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 18, height: 18, ...a },
    a.h("polygon", { points: "12 2 2 7 12 12 22 7 12 2" }),
    a.h("polyline", { points: "2 17 12 22 22 17" }),
    a.h("polyline", { points: "2 12 12 17 22 12" })
  ),
  // Minimalist Functional Icons (Buzz UI Standard)
  dashboard: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...a },
    a.h("rect", { x: 3, y: 3, width: 7, height: 7, rx: 1 }),
    a.h("rect", { x: 14, y: 3, width: 7, height: 7, rx: 1 }),
    a.h("rect", { x: 14, y: 14, width: 7, height: 7, rx: 1 }),
    a.h("rect", { x: 3, y: 14, width: 7, height: 7, rx: 1 })
  ),
  sync: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...a },
    a.h("path", { d: "M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" })
  ),
  pull: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...a },
    a.h("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }),
    a.h("polyline", { points: "7 10 12 15 17 10" }),
    a.h("line", { x1: 12, y1: 15, x2: 12, y2: 3 })
  ),
  search: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...a },
    a.h("circle", { cx: 11, cy: 11, r: 8 }),
    a.h("line", { x1: 21, y1: 21, x2: 16.65, y2: 16.65 })
  ),
  check: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...a },
    a.h("polyline", { points: "20 6 9 17 4 12" })
  ),
  cross: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...a },
    a.h("line", { x1: 18, y1: 6, x2: 6, y2: 18 }),
    a.h("line", { x1: 6, y1: 6, x2: 18, y2: 18 })
  ),
  chevronLeft: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...a },
    a.h("polyline", { points: "15 18 9 12 15 6" })
  ),
  chevronRight: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...a },
    a.h("polyline", { points: "9 18 15 12 9 6" })
  ),
  external: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...a },
    a.h("path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" }),
    a.h("polyline", { points: "15 3 21 3 21 9" }),
    a.h("line", { x1: 10, y1: 14, x2: 21, y2: 3 })
  ),
  copy: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...a },
    a.h("rect", { x: 9, y: 9, width: 13, height: 13, rx: 2, ry: 2 }),
    a.h("path", { d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" })
  ),
  plug: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...a },
    a.h("path", { d: "M12 2v6m0 8v6M5 9h14M7 9v4a5 5 0 0 0 10 0V9" })
  ),
  shield: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...a },
    a.h("path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" })
  ),
  pulse: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...a },
    a.h("polyline", { points: "22 12 18 12 15 21 9 3 6 12 2 12" })
  ),
  wallet: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...a },
    a.h("rect", { x: 2, y: 4, width: 20, height: 16, rx: 2 }),
    a.h("line", { x1: 2, y1: 10, x2: 22, y2: 10 })
  ),
  sparkles: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...a },
    a.h("path", { d: "m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" })
  ),
  user: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 15, height: 15, ...a },
    a.h("path", { d: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" }),
    a.h("circle", { cx: 12, cy: 7, r: 4 })
  ),
  filter: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...a },
    a.h("polygon", { points: "22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" })
  ),
  power: (a = {}) => a.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...a },
    a.h("path", { d: "M18.36 6.64a9 9 0 1 1-12.73 0" }),
    a.h("line", { x1: 12, y1: 2, x2: 12, y2: 12 })
  )
}, hd = ["react", "pages", "settingsCards", "host", "agents", "decisions", "navigation", "notifications", "shortcuts", "relay"], Jc = "data:image/svg+xml;base64," + btoa(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V6l14 12V6"/><circle cx="5" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>'
), Ln = {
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
}, Dr = [
  "/Users/heltonfraga/.buzz/.pi/auth.json",
  "~/.buzz/.pi/auth.json",
  "/Users/heltonfraga/.buzz/.pi/agent/auth.json",
  "~/.buzz/.pi/agent/auth.json"
];
let ot = null;
async function St(a, t) {
  var e, n, o;
  if (!t) return "";
  if (typeof ((e = a == null ? void 0 : a.host) == null ? void 0 : e.readFile) == "function")
    for (const r of Dr)
      try {
        const c = await a.host.readFile(r);
        if (!c) continue;
        const s = typeof c == "string" ? c : new TextDecoder().decode(c), u = JSON.parse(s), l = u == null ? void 0 : u[t], i = l && typeof l.key == "string" ? l.key : "";
        if (i) return i;
      } catch {
      }
  if (typeof ((n = a == null ? void 0 : a.host) == null ? void 0 : n.spawn) == "function")
    try {
      const r = Date.now();
      if (!ot || r - ot.ts > 6e4) {
        const u = [
          "import os, json",
          "for p in [os.path.expanduser('~/.buzz/.pi/auth.json'), os.path.expanduser('~/.buzz/.pi/agent/auth.json')]:",
          "  if os.path.exists(p):",
          "    try:",
          "      print(open(p, 'r', encoding='utf-8').read())",
          "      break",
          "    except Exception: pass"
        ].join(`
`);
        let l = "";
        await (await a.host.spawn("python", {
          args: [u],
          onStdout: (d) => {
            l += d;
          }
        })).exited;
        const m = l.trim() ? JSON.parse(l.trim()) : null;
        m && typeof m == "object" && (ot = { ts: r, data: m });
      }
      const c = (o = ot == null ? void 0 : ot.data) == null ? void 0 : o[t], s = c && typeof c.key == "string" ? c.key : "";
      if (s) return s;
    } catch {
    }
  return "";
}
let da = Ir();
function Xc() {
  return da;
}
function Ye() {
  return Or(da);
}
function Yc(a) {
  if (!(!Array.isArray(a) || a.length === 0)) {
    da = a;
    for (const t of a) {
      const e = Ln[t.id];
      e && t.defaultKey && (e.defaultKey = t.defaultKey);
    }
  }
}
async function Ta(a) {
  var e, n;
  const t = {};
  if (typeof ((e = a == null ? void 0 : a.host) == null ? void 0 : e.readFile) == "function")
    for (const o of Dr)
      try {
        const r = await a.host.readFile(o);
        if (!r) continue;
        const c = typeof r == "string" ? r : new TextDecoder().decode(r), s = JSON.parse(c);
        if (s && typeof s == "object")
          for (const [u, l] of Object.entries(s)) {
            const i = l && typeof l.key == "string" ? l.key : "";
            i && !t[u] && (t[u] = i);
          }
      } catch {
      }
  if (Object.keys(t).length === 0 && typeof ((n = a == null ? void 0 : a.host) == null ? void 0 : n.spawn) == "function")
    try {
      if (await St(a, "nexusmind_openai"), ot != null && ot.data)
        for (const [o, r] of Object.entries(ot.data)) {
          const c = r && typeof r.key == "string" ? r.key : "";
          c && !t[o] && (t[o] = c);
        }
    } catch {
    }
  return t;
}
async function Zc(a) {
  const t = await Ta(a).catch(() => ({}));
  for (const e of Object.values(Ln))
    try {
      e.defaultKey = t[e.id] || await St(a, e.id);
    } catch {
    }
  da = da.map((e) => {
    const n = t[e.id] || e.defaultKey;
    return n && n !== e.defaultKey ? { ...e, defaultKey: n, hasActiveKey: !0, enabled: !0, disabledReason: null } : e;
  });
}
const ed = /* @__PURE__ */ new Set([
  "claude-fable-5-2",
  "claude-haiku-4-5-20251001",
  "claude-haiku-5-5",
  "claude-mythos-5-2",
  "claude-opus-4-5-20251101",
  "claude-opus-5",
  "claude-sonnet-4-5-20250929",
  "claude-sonnet-5"
]), td = /* @__PURE__ */ new Set([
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
function ht(a, t) {
  if (!a) return [];
  if (Array.isArray(a.groups) && a.groups.length > 0) return a.groups;
  const e = typeof a == "string" ? a : a.id || "", n = e.toLowerCase();
  if (!n) return [];
  const o = t || Ye(), r = [];
  if (n.includes("grok") && r.push("nexusmind_grok"), n.includes("gemini")) {
    const c = Object.values(o).find(
      (s) => (s == null ? void 0 : s.platformKey) === "gemini" || (s == null ? void 0 : s.id) === "nexusmind_gemini"
    );
    c && !r.includes(c.id) && r.push(c.id), r.includes("nexusmind_antigravity") || r.push("nexusmind_antigravity");
  }
  return (n.includes("antigravity") || n.includes("tab_flash") || n.includes("gpt-oss") || n.includes("imagen")) && (r.includes("nexusmind_antigravity") || r.push("nexusmind_antigravity")), n.includes("claude") && (td.has(e) || n.includes("thinking") || n.includes("-high") || n.includes("-low") || n.includes("-medium") ? r.includes("nexusmind_antigravity") || r.push("nexusmind_antigravity") : ed.has(e) || n.includes("2025") || n.includes("mythos") ? r.includes("nexusmind_anthropic") || r.push("nexusmind_anthropic") : (r.includes("nexusmind_anthropic") || r.push("nexusmind_anthropic"), r.includes("nexusmind_antigravity") || r.push("nexusmind_antigravity"))), (n.includes("mistral") || n.includes("stepfun") || n.includes("nvidia") || n.includes("gemma") || n.includes("nemotron") || n.includes("glimmer") || n.includes("poolside") || n.includes("luna") || n.includes("gpt-6") || n.includes("ising") || n.includes("riva") || n.includes("muse") || n.includes("laguna")) && (r.includes("nexusmind_openai") || r.push("nexusmind_openai")), r.length === 0 && r.push("nexusmind_openai"), r;
}
const vd = [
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
    url: Pr,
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
function bd(a) {
  var C, _, O;
  const t = a.react, e = t.createElement;
  Zc(a);
  function n({ isSettingsCard: x = !1 }) {
    const [y, h] = t.useState(() => {
      try {
        return localStorage.removeItem("nexusmind_mcp_token"), localStorage.getItem("nexusmind_connected") === "false" ? "" : "connected";
      } catch {
        return "connected";
      }
    }), [M, k] = t.useState(() => {
      try {
        return localStorage.getItem("nexusmind_connected") !== "false";
      } catch {
        return !0;
      }
    }), [v, b] = t.useState(
      () => Zn("/user/profile", "user_profile")
    ), [A, S] = t.useState(
      () => Zn("/usage/dashboard/stats", "dashboard_stats")
    ), L = v.data;
    A.data;
    const [B, G] = t.useState(!1), [E, T] = t.useState(""), [R, q] = t.useState(""), [K, oe] = t.useState(() => {
      try {
        const $ = localStorage.getItem("nexusmind_cached_models");
        return $ ? JSON.parse($) : [];
      } catch {
        return [];
      }
    }), [F, ee] = t.useState(() => {
      try {
        const $ = localStorage.getItem("nexusmind_disabled_models");
        return $ ? JSON.parse($) : [];
      } catch {
        return [];
      }
    }), [P, ue] = t.useState({}), [ge, he] = t.useState({}), [ve, I] = t.useState(Il), [H, W] = t.useState(null), te = t.useMemo(() => vr(a), [a]), j = t.useMemo(() => Mc(), []), [ce, Y] = t.useState(!1), [ie, N] = t.useState(() => wt()), [se, xe] = t.useState(() => wa()), [Te, Fe] = t.useState(() => mt()), [Q, D] = t.useState(() => Ut()), [ke, Se] = t.useState(() => sa()), [U, z] = t.useState({}), [re, w] = t.useState(0), [X, ae] = t.useState({});
    t.useRef(/* @__PURE__ */ new Set());
    const J = t.useMemo(
      () => Ll(a),
      []
    ), le = t.useMemo(
      () => gl(a),
      []
    ), [be, ze] = t.useState(() => ({
      status: "empty",
      data: Xc(),
      fetched_at: null,
      source: "none",
      route: "/groups/available"
    })), ye = t.useMemo(
      () => Array.isArray(be.data) && be.data.length > 0 ? be.data : Ir(),
      [be.data]
    ), me = t.useMemo(() => Or(ye), [ye]), De = t.useMemo(() => ye.some(($) => $.isOfflineFallback), [ye]), Ge = t.useMemo(
      () => Ys(a, me),
      [me]
    ), qa = t.useMemo(
      () => Qi(a),
      []
    ), Vt = t.useMemo(
      () => Ii(a, me),
      [me]
    ), Rr = t.useMemo(
      () => Ki(a, me),
      [me]
    ), qr = t.useMemo(
      () => zc(t),
      []
    ), Ur = t.useMemo(
      () => pl(a),
      []
    ), jr = t.useMemo(
      () => Uc(a),
      []
    ), Gr = t.useMemo(
      () => hc(a),
      []
    );
    t.useEffect(() => {
      M && za(a).then(($) => {
        if ($ && typeof $ == "object") {
          const Z = Object.keys($.open_circuits || {}).length + Object.keys($.open_provider_circuits || {}).length;
          W({
            ok: !!$.online,
            status: $.online ? "online" : "offline",
            openCircuits: Z
          });
        }
      }).catch(() => {
      });
    }, [M]), t.useEffect(() => {
      _t(a).then(($) => {
        z($.byModel), w($.sampleSize);
      }).catch(() => {
      });
    }, [K.length]), t.useEffect(() => {
      if (!M || ve !== "agents") return;
      let $ = !1;
      return (async () => {
        const Z = y && y !== "connected" ? y : await Ot(a).catch(() => null) || "";
        if (!Z || $) return;
        const V = await zi(a, { token: Z });
        !$ && V && typeof V == "object" && ae(V);
      })().catch(() => {
      }), () => {
        $ = !0;
      };
    }, [M, y, ve]);
    const Ht = t.useMemo(() => Mt({
      catalogModels: K,
      groups: me,
      usageByModel: U,
      usageSampleSize: re,
      liveProbes: P,
      disabledModels: F,
      tier: "geral",
      policy: Ct(),
      vipPolicy: ie,
      qualityBench: Q,
      quarantines: Te
    }), [K, me, U, re, P, F, ie, Q, Te]), pa = ($) => {
      N($), va(a, $, F);
    };
    t.useEffect(() => {
      va(a, ie, F);
    }, [F]);
    const Fn = ($, Z) => {
      const V = ln(ie, $, Z);
      if (pa(V), Z !== "blocked" && F.includes($)) {
        const pe = F.filter((fe) => fe !== $);
        ee(pe);
        try {
          localStorage.setItem("nexusmind_disabled_models", JSON.stringify(pe));
        } catch {
        }
      }
      Me({
        type: "info",
        text: Z === "vip" ? `${$} travado como VIP (exclusivo Iris e Conselho).` : Z === "blocked" ? `${$} bloqueado para roteamento automático.` : `${$} liberado no pool Auto dos agentes.`
      });
    }, In = () => {
      const $ = Wo(ie, K);
      pa($), Me({
        type: "success",
        text: "Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + frontier reservados para Iris e Conselho."
      });
    }, Kr = ($) => {
      const Z = cn(ie, $);
      pa(Z);
    }, Wr = async ($, Z, V = "manual") => {
      const pe = await Na(a, me, {
        agentKeyOrName: $,
        errorText: Z,
        trigger: V,
        rankingSnapshot: Ht,
        vipPolicy: ie,
        qualityBench: Q,
        disabledModels: F,
        wakeAfter: se.wakeOnFailover,
        notify: se.notifyOnFailover
      });
      Fe(mt()), Se(sa()), Me({
        type: pe.applied ? "success" : "error",
        text: pe.applied ? `Failover: ${pe.agentName} (${pe.fromModel || "anterior"} → ${pe.toModel})` : pe.note || `Não foi possível trocar ${pe.agentName}.`
      });
    };
    t.useEffect(() => {
      const $ = (Z) => {
        const V = Z == null ? void 0 : Z.detail;
        Fe(mt()), Se(sa()), V != null && V.applied && (V != null && V.agentName) && Me({
          type: "success",
          text: `Autopiloto: ${V.agentName} (${V.fromModel || "anterior"} → ${V.toModel})`
        });
      };
      try {
        typeof window < "u" && window.addEventListener && window.addEventListener("nexusmind.failover.completed", $);
      } catch {
      }
      return () => {
        try {
          typeof window < "u" && window.removeEventListener && window.removeEventListener("nexusmind.failover.completed", $);
        } catch {
        }
      };
    }, []);
    const Vr = t.useMemo(() => {
      var $, Z;
      try {
        const V = ((Z = ($ = a == null ? void 0 : a.agents) == null ? void 0 : $.snapshot) == null ? void 0 : Z.call($)) || {}, pe = /* @__PURE__ */ new Set();
        for (const fe of [V.agents, V.running])
          if (Array.isArray(fe))
            for (const de of fe) de != null && de.key && pe.add(String(de.key));
        return pe.size;
      } catch {
        return 0;
      }
    }, [ve, K.length]), [et, ad] = t.useState("all"), [Qt, nd] = t.useState("all"), [On, od] = t.useState(!1), [$n, rd] = t.useState(!1), [Ua, sd] = t.useState(""), [Jt, id] = t.useState(15), [fa, Hr] = t.useState(1), [ja, Bn] = t.useState(!1), [ga, Dn] = t.useState(!1), [ya, Me] = t.useState(null), [ld, Qr] = t.useState(() => {
      try {
        return localStorage.getItem("nexusmind_last_sync_time") || "";
      } catch {
        return "";
      }
    }), [cd, dd] = t.useState(null), Xt = async ($) => {
      var fe, de, Ae, Oe;
      let Z = $.trim();
      if (!Z || Z === "connected") return;
      const V = await Ta(a).catch(() => ({})), pe = async (we) => {
        if (zt(we)) {
          const $e = Et(a, {
            getToken: () => we,
            userAgent: "BuzzDesktop/2.3"
          }), [st, Zt, Wa] = await Promise.all([
            $e.getProfile(),
            $e.getDashboard(),
            Do(a, {
              getToken: () => we,
              localKeys: V,
              preferMcp: !0
            })
          ]);
          return { profRes: st, dashRes: Zt, groupsRes: Wa };
        }
        const Ee = Wt(a, {
          getToken: () => we,
          userAgent: "BuzzDesktop/2.3"
        }), [Ie, Ce, Pe] = await Promise.all([
          Ee.getUserProfile(),
          Ee.getDashboardStats(),
          Do(a, {
            getToken: () => we,
            localKeys: V
          })
        ]);
        return { profRes: Ie, dashRes: Ce, groupsRes: Pe };
      };
      try {
        let { profRes: we, dashRes: Ee, groupsRes: Ie } = await pe(Z);
        if (((fe = we.error) == null ? void 0 : fe.http_status) === 401 || ((de = Ee.error) == null ? void 0 : de.http_status) === 401 || ((Ae = Ie.error) == null ? void 0 : Ae.http_status) === 401) {
          const Pe = await p(!0).catch(() => null);
          if (Pe && Pe !== Z) {
            Z = Pe, h(Pe);
            const $e = await pe(Z);
            we = $e.profRes, Ee = $e.dashRes, Ie = $e.groupsRes;
          }
        }
        if (b(we), S(Ee), ze(Ie), Array.isArray(Ie.data) && Ie.data.length > 0 && Yc(Ie.data), Ee.status === "live" && Ee.data)
          try {
            (Oe = a.host) != null && Oe.writeFile && a.host.writeFile(
              "~/.buzz/.scratch/nm_dashboard_live.json",
              JSON.stringify(
                {
                  fetched_at: Ee.fetched_at || (/* @__PURE__ */ new Date()).toISOString(),
                  ...Ee.data
                },
                null,
                2
              )
            );
          } catch {
          }
      } catch (we) {
        const Ee = we != null && we.message ? String(we.message) : "falha inesperada ao consultar telemetria";
        b(
          (Ie) => Ie.data && Ie.fetched_at ? { ...Ie, status: "stale", error: { http_status: null, message: Ee } } : { status: "error", data: null, fetched_at: null, source: "none", route: "/user/profile", error: { http_status: null, message: Ee } }
        ), S(
          (Ie) => Ie.data && Ie.fetched_at ? { ...Ie, status: "stale", error: { http_status: null, message: Ee } } : { status: "error", data: null, fetched_at: null, source: "none", route: "/usage/dashboard/stats", error: { http_status: null, message: Ee } }
        );
      }
    };
    t.useEffect(() => {
      M && (K.length === 0 && ha(), y && y !== "connected" ? Xt(y) : Ot(a).then(($) => {
        $ && (h($), Xt($));
      }).catch(() => {
      }));
    }, [M]);
    const Jr = async () => {
      G(!0), Me({
        type: "info",
        text: "Iniciando processo de autorização PKCE seguro..."
      });
      try {
        a.host && a.host.spawn && (await a.host.spawn("python", {
          args: [`
import os, sys, subprocess
script_path = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/mcp_auth.py")
subprocess.run([sys.executable, script_path])
`],
          onStdout: (V) => {
            const pe = V.split(`
`);
            for (const fe of pe)
              if (fe.trim())
                try {
                  const de = JSON.parse(fe.trim());
                  de.type === "auth_url_ready" && de.auth_url ? (T(de.auth_url), Me({
                    type: "info",
                    text: "Navegador aberto! Complete o login no NexusMind para conectar."
                  })) : de.type === "authorized" && de.token && (h(de.token), rn(a, {
                    status: "authorized",
                    access_token: de.token,
                    token: de.token,
                    source: "oauth_pkce",
                    updated_at: Math.floor(Date.now() / 1e3)
                  }), localStorage.setItem("nexusmind_connected", "true"), k(!0), G(!1), Me({
                    type: "success",
                    text: "Autenticação NexusMind concluída com sucesso! Cockpit conectado."
                  }), Xt(de.token));
                } catch {
                }
          }
        })).exited.then(async (V) => {
          var pe;
          if (G(!1), V === 0)
            try {
              if (a.host.readFile) {
                const fe = await a.host.readFile("/Users/heltonfraga/.buzz/.nexusmind_auth_session.json"), de = typeof fe == "string" ? fe : new TextDecoder().decode(fe), Ae = JSON.parse(de), Oe = Ae.access_token || Ae.token || ((pe = Ae.token_data) == null ? void 0 : pe.access_token);
                if (Oe) {
                  h(Oe);
                  try {
                    localStorage.removeItem("nexusmind_mcp_token");
                  } catch {
                  }
                  localStorage.setItem("nexusmind_connected", "true"), k(!0), Xt(Oe);
                }
              }
            } catch {
            }
        });
      } catch ($) {
        G(!1), Me({
          type: "error",
          text: `Falha ao iniciar autenticação: ${$.message}`
        });
      }
    }, Xr = async () => {
      const $ = E || "https://nexusmind.digital/oauth/mcp/authorize";
      if (/^https?:\/\//i.test($))
        try {
          a.host && a.host.spawn && await a.host.spawn("open", { args: [$] });
        } catch {
          window.open($, "_blank");
        }
    }, Yr = async () => {
      const $ = E || "https://nexusmind.digital/oauth/mcp/authorize";
      try {
        await navigator.clipboard.writeText($), Me({
          type: "success",
          text: "Link copiado para a área de transferência!"
        });
      } catch {
        Me({
          type: "info",
          text: `Copie manualmente: ${$}`
        });
      }
    }, Zr = async () => {
      const $ = R.trim();
      if (!$) {
        Me({
          type: "error",
          text: "Por favor, insira sua API Key ou Token NexusMind."
        });
        return;
      }
      h($), await rn(a, {
        status: "authorized",
        access_token: $,
        token: $,
        source: "manual_key",
        updated_at: Math.floor(Date.now() / 1e3)
      }), localStorage.setItem("nexusmind_connected", "true"), k(!0), Xt($), Me({
        type: "success",
        text: "Chave vinculada com sucesso e salva em sessão privada (0600)! Cockpit conectado."
      }), K.length === 0 && ha();
    }, es = () => {
      h(""), k(!1);
      try {
        localStorage.setItem("nexusmind_connected", "false"), localStorage.removeItem("nexusmind_mcp_token");
      } catch {
      }
      Me({
        type: "info",
        text: "Desconectado do NexusMind Gateway."
      });
    }, ha = async () => {
      Bn(!0);
      const $ = await Ta(a).catch(() => ({})), Z = [];
      for (const V of ye) {
        const pe = V.defaultKey || $[V.id] || await St(a, V.id);
        pe && Z.push({
          gid: V.id,
          key: pe,
          baseUrl: `${Ue}/models`
        });
      }
      Me({
        type: "info",
        text: `Consultando catálogo de modelos em tempo real nos ${Z.length} grupos ativos da conta...`
      });
      try {
        const V = /* @__PURE__ */ new Map(), pe = Z.map(async ({ gid: de, key: Ae, baseUrl: Oe }) => {
          try {
            const we = await a.host.request({
              url: Oe,
              method: "GET",
              headers: {
                Authorization: `Bearer ${Ae}`,
                "User-Agent": "BuzzDesktop/2.3"
              },
              timeoutMs: 14e3
            });
            if (we.status === 200) {
              const Ie = JSON.parse(we.body).data || [];
              for (const Ce of Ie) {
                const Pe = Ce.id;
                if (Pe)
                  if (!V.has(Pe))
                    V.set(Pe, {
                      ...Ce,
                      groups: [de],
                      primaryGroup: de
                    });
                  else {
                    const $e = V.get(Pe);
                    $e.groups.includes(de) || $e.groups.push(de);
                  }
              }
            }
          } catch (we) {
            console.warn(`Erro ao puxar grupo ${de}:`, we);
          }
        });
        await Promise.all(pe);
        const fe = Array.from(V.values()).sort(
          (de, Ae) => (de.id || "").localeCompare(Ae.id || "")
        );
        if (fe.length > 0)
          oe(fe), localStorage.setItem("nexusmind_cached_models", JSON.stringify(fe)), Me({
            type: "success",
            text: `${fe.length} modelos recuperados dos ${Z.length} grupos ativos da conta com sucesso!`
          });
        else
          throw new Error("Nenhum modelo foi retornado pelos provedores ativos.");
      } catch (V) {
        Me({
          type: "error",
          text: `Erro ao buscar modelos do NexusMind: ${V.message}`
        });
      } finally {
        Bn(!1);
      }
    }, Rn = ($) => {
      var pe, fe;
      if (et !== "all" && et in me && $.includes(et))
        return et;
      const Z = $.find((de) => {
        var Ae;
        return (Ae = me[de]) == null ? void 0 : Ae.enabled;
      });
      if (Z) return Z;
      const V = $.find((de) => de in me);
      return V || ((pe = ye.find((de) => de.enabled)) == null ? void 0 : pe.id) || ((fe = ye[0]) == null ? void 0 : fe.id) || "nexusmind_openai";
    }, Ga = async ($) => {
      var Ie;
      if (An($)) {
        ue((Pe) => ({
          ...Pe,
          [$]: { status: "testing" }
        }));
        const Ce = await Uo(a, $);
        Ce.ok ? ue((Pe) => ({
          ...Pe,
          [$]: { status: "ok", latency: Ce.latencyMs }
        })) : ue((Pe) => ({
          ...Pe,
          [$]: {
            status: "error",
            errorMsg: Ce.error || `HTTP ${Ce.status || "ERR"}`,
            latency: Ce.latencyMs
          }
        }));
        return;
      }
      const Z = K.find((Ce) => Ce.id === $), V = ht(Z || $, me), pe = Rn(V), fe = me[pe], de = (fe == null ? void 0 : fe.defaultKey) || await St(a, pe), Ae = (fe == null ? void 0 : fe.platformKey) === "anthropic" || pe === "nexusmind_anthropic", Oe = Ae ? `${Tt}/v1/messages` : `${Ue}/chat/completions`, we = Ae ? {
        "x-api-key": de,
        Authorization: `Bearer ${de}`,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
        "User-Agent": "BuzzDesktop/2.3"
      } : {
        Authorization: `Bearer ${de}`,
        "Content-Type": "application/json",
        "User-Agent": "BuzzDesktop/2.3"
      };
      ue((Ce) => ({
        ...Ce,
        [$]: { status: "testing" }
      }));
      const Ee = Date.now();
      try {
        const Ce = await a.host.request({
          url: Oe,
          method: "POST",
          headers: we,
          body: JSON.stringify({
            model: $,
            messages: [{ role: "user", content: "oi" }],
            max_tokens: Ae ? 16 : 5
          }),
          timeoutMs: 14e3
        }), Pe = Date.now() - Ee;
        if (Ce.status === 200)
          ue(($e) => ({
            ...$e,
            [$]: { status: "ok", latency: Pe }
          }));
        else {
          let $e = `Status ${Ce.status}`;
          try {
            const st = JSON.parse(Ce.body), Zt = ((Ie = st.error) == null ? void 0 : Ie.message) || st.message;
            Zt && ($e = `HTTP ${Ce.status}: ${Zt}`);
          } catch {
          }
          ue((st) => ({
            ...st,
            [$]: { status: "error", errorMsg: $e, latency: Pe }
          }));
        }
      } catch (Ce) {
        const Pe = Date.now() - Ee;
        ue(($e) => ({
          ...$e,
          [$]: { status: "error", errorMsg: Ce.message, latency: Pe }
        }));
      }
    }, qn = async ($) => {
      const Z = K.find((de) => de.id === $), V = ht(Z || $, me), pe = Rn(V);
      he((de) => ({
        ...de,
        [$]: { status: "testing" }
      }));
      const fe = await vs(a, $, pe);
      if (fe.ok && fe.evalApproved) {
        he((Ae) => ({
          ...Ae,
          [$]: {
            status: "approved",
            score: fe.evalScore,
            latencyMs: fe.latencyMs,
            qualifiedTiers: fe.qualifiedTiers,
            error: null
          }
        })), ue((Ae) => ({
          ...Ae,
          [$]: { status: "ok", latency: fe.latencyMs ?? void 0 }
        }));
        const de = fe.qualifiedTiers.length > 0 ? ` Entrou nos Tiers: ${fe.qualifiedTiers.join(", ")}.` : " Aprovado no catálogo de Tiers (pronto para uso no Roteador Local).";
        Me({
          type: "success",
          text: `${$} qualificado com ${fe.evalScore} pts (${fe.latencyMs ?? "-"}ms).${de}`
        });
      } else {
        const de = fe.error || (fe.online ? fe.toolCallOk ? `score ${fe.evalScore} < 70` : "falhou em tool-calling/schema" : "offline");
        he((Ae) => ({
          ...Ae,
          [$]: {
            status: "rejected",
            score: fe.evalScore,
            latencyMs: fe.latencyMs,
            qualifiedTiers: [],
            error: de
          }
        })), fe.online || ue((Ae) => ({
          ...Ae,
          [$]: { status: "error", errorMsg: de, latency: fe.latencyMs ?? void 0 }
        })), Me({
          type: "error",
          text: `${$} não qualificado para Tier: ${de}.`
        });
      }
    }, ts = async ($) => {
      const Z = Array.isArray($) ? $.filter((V) => V && !F.includes(V)) : jn.filter((V) => !F.includes(V.id)).map((V) => V.id);
      if (Z.length !== 0) {
        Me({
          type: "info",
          text: `Rodando teste de qualificação de Tier (Tool-Calling + Schema) em ${Z.length} modelo(s) visíveis...`
        });
        for (const V of Z)
          await qn(V);
        Me({
          type: "success",
          text: `Qualificação concluída para os ${Z.length} modelos visíveis. Escadas de Tier atualizadas.`
        });
      }
    }, as = async ($) => {
      const Z = Array.isArray($) ? $.filter((V) => V && !F.includes(V)) : jn.filter((V) => !F.includes(V.id)).map((V) => V.id);
      if (Z.length !== 0) {
        Me({
          type: "info",
          text: `Executando healthcheck em lote para ${Z.length} modelos visíveis...`
        });
        for (const V of Z)
          await Ga(V);
        Me({
          type: "success",
          text: "Healthcheck concluído para os modelos visíveis."
        });
      }
    }, ns = () => {
      const $ = Object.entries(P).filter(([V, pe]) => pe.status === "error").map(([V]) => V);
      if ($.length === 0) {
        Me({
          type: "info",
          text: "Nenhum modelo com erro identificado nos testes recentes."
        });
        return;
      }
      const Z = Array.from(/* @__PURE__ */ new Set([...F, ...$]));
      ee(Z), localStorage.setItem("nexusmind_disabled_models", JSON.stringify(Z)), Me({
        type: "success",
        text: `${$.length} modelo(s) indisponível(is) foram desativados do catálogo local.`
      });
    }, os = ($) => {
      let Z;
      F.includes($) ? Z = F.filter((V) => V !== $) : Z = [...F, $], ee(Z), localStorage.setItem("nexusmind_disabled_models", JSON.stringify(Z));
    }, rs = ($) => {
      const Z = new Set(
        Array.isArray($) ? $.filter(Boolean) : Yt.map((pe) => pe.id)
      );
      if (Z.size === 0) return;
      const V = F.filter((pe) => !Z.has(pe));
      ee(V), localStorage.setItem("nexusmind_disabled_models", JSON.stringify(V)), Me({ type: "success", text: `${Z.size} modelo(s) filtrado(s) ativados em massa.` });
    }, ss = ($) => {
      const Z = (Array.isArray($) ? $ : Yt.map((pe) => pe.id)).filter(Boolean);
      if (Z.length === 0) return;
      const V = Array.from(/* @__PURE__ */ new Set([...F, ...Z]));
      ee(V), localStorage.setItem("nexusmind_disabled_models", JSON.stringify(V)), Me({ type: "info", text: `${Z.length} modelo(s) filtrado(s) desativados em massa.` });
    }, is = () => {
      const $ = K.map((V) => V.id).filter((V) => {
        const pe = String(V || "").toLowerCase();
        return pe.includes(":free") || pe.includes("-free") || pe.endsWith("free");
      });
      if ($.length === 0) return;
      const Z = Array.from(/* @__PURE__ */ new Set([...F, ...$]));
      ee(Z), localStorage.setItem("nexusmind_disabled_models", JSON.stringify(Z)), Me({ type: "info", text: `${$.length} modelo(s) :free desativados em massa.` });
    }, Un = async () => {
      var $, Z, V, pe;
      Dn(!0), Me({
        type: "info",
        text: "Sincronizando grupos dinâmicos e modelos validados com Goose e Pi..."
      });
      try {
        const fe = await Ta(a).catch(() => ({})), de = Object.values(Hc(ye)), Ae = {};
        for (const _e of ye)
          Ae[_e.id] = _e.defaultKey || fe[_e.id] || await St(a, _e.id);
        Ae.nexusmind_openai && !de.some((_e) => _e.id === "nexusmind_responses") && (de.push({
          id: "nexusmind_responses",
          groupName: "NexusMind Responses",
          engine: "openai",
          api_key_env: "OPENAI_API_KEY",
          base_url: `${Tt}/responses`,
          display_name: "NexusMind Responses",
          description: "OpenAI Responses API e WebSocket streaming via NexusMind",
          default_ctx: 131072,
          default_out: 8192,
          default_model: "gpt-5",
          pi_api: "openai-compatible",
          pi_baseUrl: `${Tt}/responses`,
          platform: "openai",
          rate_multiplier: 1,
          enabled: !0
        }), Ae.nexusmind_responses = Ae.nexusmind_openai);
        const Oe = /* @__PURE__ */ new Set(), we = /* @__PURE__ */ new Set();
        if (typeof (($ = a == null ? void 0 : a.host) == null ? void 0 : $.readFile) == "function")
          for (const _e of [
            "~/.buzz/.scratch/model-control-plane.json",
            "/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"
          ])
            try {
              const Le = await a.host.readFile(_e);
              if (!Le) continue;
              const Re = typeof Le == "string" ? Le : new TextDecoder().decode(Le), ft = JSON.parse(Re);
              if (Array.isArray(ft == null ? void 0 : ft.models)) {
                for (const it of ft.models) {
                  const ea = String((it == null ? void 0 : it.model) || "").trim().toLowerCase();
                  ea && (it.policyState === "blocked" || it.online === !1 ? we.add(ea) : it.evalApproved && it.online && Oe.add(ea));
                }
                break;
              }
            } catch {
            }
        const Ee = new Set(Oe), Ie = new Set(we);
        for (const [_e, Le] of Object.entries(Q || {})) {
          const Re = String(_e || "").trim().toLowerCase();
          Re && (Le != null && Le.online && (Le != null && Le.toolCallOk) ? Ee.add(Re) : Le && (!Le.online || Le.toolCallOk === !1) && Ie.add(Re));
        }
        for (const [_e, Le] of Object.entries(P || {})) {
          const Re = String(_e || "").trim().toLowerCase();
          Re && ((Le == null ? void 0 : Le.status) === "ok" ? Ee.add(Re) : (Le == null ? void 0 : Le.status) === "error" && Ie.add(Re));
        }
        const Ce = {};
        for (const _e of de)
          Ce[_e.id] = [];
        const Pe = /* @__PURE__ */ new Set();
        for (const _e of K) _e != null && _e.id && Pe.add(String(_e.id));
        for (const _e of Object.keys(Q || {})) Pe.add(_e);
        for (const _e of Object.keys(P || {})) Pe.add(_e);
        for (const _e of Oe) {
          const Le = ((Z = K.find((Re) => String((Re == null ? void 0 : Re.id) || "").toLowerCase() === _e)) == null ? void 0 : Z.id) || _e;
          Pe.add(Le);
        }
        for (const _e of Pe) {
          if (!_e || F.includes(_e) || je(_e)) continue;
          const Le = _e.toLowerCase();
          if (Ie.has(Le)) continue;
          const Re = K.find((lt) => (lt == null ? void 0 : lt.id) === _e) || { id: _e }, ft = ht(Re, me), it = ft[0];
          if (Rt(_e, it, ie, F) === "blocked") continue;
          const ea = ft.some((lt) => {
            var Vn;
            return ((Vn = me[lt]) == null ? void 0 : Vn.platformKey) === "gemini";
          });
          if (!(Ee.size > 0 && !Ee.has(Le) && !ea))
            for (const lt of ft)
              Ce[lt] && !Ce[lt].includes(_e) && Ce[lt].push(_e);
        }
        for (const _e of de)
          (!Ce[_e.id] || Ce[_e.id].length === 0) && (Ce[_e.id] = [_e.default_model]);
        let $e = { byModel: {}, sampleSize: 0 };
        try {
          $e = await _t(a);
        } catch {
        }
        const st = Qc({
          groupModelsMap: Ce,
          groups: me,
          catalogModels: K,
          usageByModel: $e.byModel,
          usageSampleSize: $e.sampleSize,
          liveProbes: P,
          limit: Sn
        }), Wa = `
import os, sys, json
payload = json.loads(${JSON.stringify(JSON.stringify({
          effectiveKeys: Ae,
          providers: de,
          groupModels: Ce,
          gooseModels: st
        }))})
scripts_dir = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts")
if os.path.isdir(scripts_dir) and scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)
import sync_providers
res = sync_providers.sync_from_payload(payload, update_keychain=True)
print("SYNC_SUCCESS", json.dumps(res))
`;
        a.host && a.host.spawn && (await (await a.host.spawn("python", {
          args: [Wa]
        })).exited, await qo(a).catch(() => {
        }));
        const Gn = (/* @__PURE__ */ new Date()).toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit"
        });
        Qr(Gn), localStorage.setItem("nexusmind_last_sync_time", Gn);
        const Kn = K.filter((_e) => !F.includes(_e.id)).length, Wn = Object.values(st).reduce((_e, Le) => _e + Le.length, 0);
        Me({
          type: "success",
          text: `Sincronização concluída (${de.length} provedores)! Goose: ${Wn} modelos (top ${Sn} por provedor). Pi: ${Kn} ativos (${F.length} desativados expurgados).`
        });
        try {
          (pe = (V = a == null ? void 0 : a.notifications) == null ? void 0 : V.notify) == null || pe.call(V, {
            title: "NexusMind Gateway",
            body: `Sincronizado (${de.length} provedores): ${Wn} modelos no Goose e ${Kn} ativos no Pi.`
          });
        } catch {
        }
      } catch (fe) {
        Me({
          type: "error",
          text: `Erro ao sincronizar com Buzz: ${fe.message}`
        });
      } finally {
        Dn(!1);
      }
    };
    t.useMemo(() => {
      const $ = { all: K.length };
      for (const Z of ye)
        $[Z.id] = 0;
      for (const Z of K) {
        const V = ht(Z, me);
        for (const pe of V)
          $[pe] = ($[pe] ?? 0) + 1;
      }
      return $;
    }, [K, ye, me]), t.useMemo(() => {
      const $ = K.filter((de) => !(et !== "all" && !ht(de).includes(et)));
      let Z = 0, V = 0, pe = 0, fe = 0;
      for (const de of $) {
        const Ae = de.id || "";
        F.includes(Ae) ? V++ : Z++;
        const Oe = P[Ae];
        (Oe == null ? void 0 : Oe.status) === "ok" ? pe++ : (Oe == null ? void 0 : Oe.status) === "error" && fe++;
      }
      return { all: $.length, active: Z, disabled: V, online: pe, error: fe };
    }, [K, et, F, P]);
    const Yt = t.useMemo(() => K.filter(($) => {
      var de;
      const Z = $.id || "", V = Z.toLowerCase();
      if (et !== "all" && !ht($).includes(et))
        return !1;
      const pe = F.includes(Z), fe = (de = P[Z]) == null ? void 0 : de.status;
      return !(Qt === "active" && pe || Qt === "disabled" && !pe || Qt === "online" && fe !== "ok" || Qt === "error" && fe !== "error" || On && !V.includes(":free") && !V.includes("free") || $n && !V.includes("reasoning") && !V.includes("think") && !V.includes("r1") && !V.includes("luna") || Ua.trim() && !V.includes(Ua.trim().toLowerCase()));
    }), [K, et, Qt, F, P, On, $n, Ua]), Ka = Jt === 0 ? 1 : Math.max(1, Math.ceil(Yt.length / (Jt || 15)));
    t.useEffect(() => {
      fa > Ka && Hr(Ka);
    }, [Ka, fa]);
    const jn = Jt === 0 ? Yt : Yt.slice((fa - 1) * Jt, fa * Jt);
    if (x) {
      const $ = () => {
        var Z, V;
        try {
          if ((Z = a.navigation) != null && Z.open) {
            a.navigation.open({
              version: 1,
              kind: "page",
              pluginId: "digital.nexusmind.buzz",
              pageId: "nexusmind"
            });
            return;
          }
          if ((V = a.navigation) != null && V.navigate) {
            a.navigation.navigate("nexusmind");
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
        e("style", { "data-nexusmind-theme": "true" }, Bo),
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
            e("div", { className: "nm-brand-icon", style: { width: "32px", height: "32px" } }, $t.dashboard({ h: e, width: 16, height: 16 })),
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
                `${(L == null ? void 0 : L.username) || (L == null ? void 0 : L.email) || "Conta NexusMind"} · ${L && typeof L.balance == "number" ? `$${L.balance.toFixed(2)}${v.status === "stale" ? ` (${Yn(v)})` : ""}` : Yn(v)} · ${K.length} modelos`
              )
            )
          ),
          e(
            "button",
            { type: "button", className: "nm-btn", onClick: $ },
            "Abrir Cockpit ↗"
          )
        ),
        e(
          "div",
          { style: { display: "flex", gap: "8px", flexWrap: "wrap" } },
          e(
            "button",
            { type: "button", className: "nm-btn", onClick: ha, disabled: ja },
            ja ? "Puxando..." : "Puxar Modelos"
          ),
          e(
            "button",
            { type: "button", className: "nm-btn", "data-variant": "primary", onClick: Un, disabled: ga },
            ga ? "Sincronizando..." : "Sincronizar no Buzz"
          )
        )
      );
    }
    const ls = () => e(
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
        $t.plug({ h: e, width: 22, height: 22 })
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
          onClick: Jr,
          disabled: B,
          style: { width: "100%", padding: "10px 18px", fontSize: "13px", marginBottom: "10px" }
        },
        $t.plug({ h: e, width: 15, height: 15 }),
        B ? "Aguardando no Navegador..." : "Conectar via OAuth / MCP"
      ),
      e(
        "div",
        { style: { display: "flex", gap: "8px", width: "100%", marginBottom: "20px" } },
        e(
          "button",
          {
            onClick: Xr,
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
          $t.external({ h: e, width: 13, height: 13 }),
          "Abrir no Navegador"
        ),
        e(
          "button",
          {
            onClick: Yr,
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
          $t.copy({ h: e, width: 13, height: 13 }),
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
            value: R,
            onChange: ($) => q($.target.value),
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
              onClick: Zr,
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
      e("style", { "data-nexusmind-theme": "true" }, Bo),
      M ? e(
        "div",
        { className: "nm-container" },
        // 1. CASCA V3 DO NEXUSMIND (T160: marca + saúde + ações + 6 abas em uma linha)
        (() => {
          const $ = K.filter((we) => !F.includes(we.id)).length, Z = $l({
            activeModelsCount: $,
            agentsCount: Vr,
            devShowcaseEnabled: j
          }), V = vc({
            routerHealth: H,
            profileStatus: v.status,
            dashboardStatus: A.status,
            modelsCount: K.length
          }), pe = async () => {
            try {
              if (a.host && a.host.spawn) {
                await a.host.spawn("open", { args: [an] });
                return;
              }
            } catch {
            }
            try {
              typeof window < "u" && window.open && window.open(an, "_blank");
            } catch {
            }
          }, fe = (L == null ? void 0 : L.username) || (L == null ? void 0 : L.email) || "Conta NexusMind", de = e(
            "div",
            { className: "nm-shell-actions" },
            e(
              "span",
              { className: "nm-account", title: fe },
              fe,
              e(
                "button",
                {
                  type: "button",
                  className: "nm-btn",
                  "data-variant": "ghost",
                  onClick: es,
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
                onClick: pe,
                title: `Abrir recarga (${an})`
              },
              "Recarregar saldo"
            ),
            e(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                onClick: Un,
                disabled: ga
              },
              $t.sync({ h: e, width: 13, height: 13 }),
              ga ? "Sincronizando..." : "Sincronizar modelos"
            )
          ), Ae = ya ? e(
            "div",
            {
              className: "nm-status-banner",
              role: "status",
              "data-tone": ya.type === "success" ? "ok" : ya.type === "error" ? "danger" : "info"
            },
            e("span", null, ya.text),
            e(
              "button",
              {
                type: "button",
                className: "nm-status-banner-close",
                onClick: () => Me(null),
                "aria-label": "Fechar mensagem"
              },
              "✕"
            )
          ) : null, Oe = ve === "overview" ? e(J, {
            token: y !== "connected" ? y : "",
            loadToken: () => Ot(a)
          }) : ve === "showcase" && j ? e(qr, { hostUI: te }) : ve === "routing" ? e(le, {
            hostUI: te,
            quarantinesCount: Object.keys(Te).length,
            rankingElement: e(Ge, {
              models: K,
              disabledModels: F,
              modelTests: P,
              onTestSingleModel: Ga,
              onNotify: Me,
              vipPolicy: ie,
              onSetModelAccessMode: Fn,
              onQuickProtectVips: In,
              qualityBench: Q,
              onUpdateQualityBench: D,
              quarantines: Te
            }),
            routerElement: e(qa, {
              models: K,
              onNotify: Me
            }),
            autopilotElement: e(Rr, {
              models: K,
              disabledModels: F,
              vipPolicy: ie,
              onUpdateVipPolicy: pa,
              autopilotCfg: se,
              onUpdateAutopilotCfg: (we) => {
                xe(we), Bi(we);
              },
              quarantines: Te,
              onRefreshQuarantines: () => Fe(mt()),
              qualityBench: Q,
              onUpdateQualityBench: D,
              failoverLog: ke,
              onRefreshFailoverLog: () => Se(sa()),
              rankingSnapshot: Ht,
              onNotify: Me
            })
          }) : ve === "usage" ? e(jr, {
            token: y !== "connected" ? y : "",
            loadToken: () => Ot(a),
            hostUI: te,
            onNotify: (we) => Me({ type: "info", text: we })
          }) : ve === "quality" ? e(Ur, {
            token: y !== "connected" ? y : "",
            loadToken: () => Ot(a),
            qualityBench: Q,
            onNotify: Me,
            onMeasureNow: async (we) => {
              const Ee = ((Ht == null ? void 0 : Ht.models) || []).filter((Ce) => !Ce.isDisabled).slice(0, 8).map((Ce) => ({
                model: Ce.model,
                group: me[Ce.group] || ye[0]
              }));
              if (Ee.length === 0) return;
              we(`Medindo 0/${Ee.length}...`);
              const Ie = await La(
                a,
                Ee,
                (Ce, Pe) => we(`Medindo ${Ce}/${Pe}...`)
              );
              D(Ie), Me({
                type: "success",
                text: `Medição concluída para ${Ee.length} modelos.`
              });
            }
          }) : ve === "agents" ? e(Vt, {
            models: K,
            disabledModels: F,
            modelTests: P,
            onNotify: Me,
            vipPolicy: ie,
            onToggleVipAgent: Kr,
            onFailoverAgent: (we) => Wr(we, "Failover manual pela aba Agentes", "manual"),
            agentUsageBySlug: X,
            hostUI: te,
            renderModelMark: (we, Ee) => ca(t, {
              model: we,
              groupId: Ee,
              size: 16,
              hostUI: te
            })
          }) : e(Gr, {
            models: K,
            disabledModels: F,
            activeGroups: ye,
            activeGroupsMap: me,
            isOfflineGroups: De,
            getModelGroups: ht,
            modelTests: P,
            modelQualifications: ge,
            qualityBench: Q,
            quarantines: Te,
            vipPolicy: ie,
            usageByModelCache: U,
            loadingCatalog: ja,
            token: y !== "connected" ? y : "",
            loadToken: () => Ot(a),
            hostUI: te,
            onToggleModel: os,
            onTestSingleModel: Ga,
            onQualifySingleModel: qn,
            onSetModelAccessMode: Fn,
            onEnableFilteredBulk: rs,
            onDisableFilteredBulk: ss,
            onDisableFreeBulk: is,
            onBatchTestVisible: as,
            onBatchQualifyVisible: ts,
            onQuickProtectVips: In,
            onBatchDisableUnavailable: ns,
            onPullModels: ha
          });
          return xc(t, {
            title: "NexusMind",
            icon: "N",
            statusBadge: bc(t, V),
            tabs: Z,
            activeTab: ve,
            onTabChange: (we) => I(we),
            tabVariant: "navigation",
            tabsStyle: "v3",
            navLabel: "Navegação do NexusMind",
            actions: de,
            banner: Ae,
            hostUI: te,
            children: Oe
          });
        })()
      ) : e("div", { className: "nm-container" }, ls())
    );
  }
  a.pages.register({
    id: "nexusmind",
    title: "NexusMind Gateway",
    layout: "workspace",
    primary: !0,
    placement: "topbar",
    icon: Jc,
    component: function() {
      return e(n, { isSettingsCard: !1 });
    }
  }), a.settingsCards && a.settingsCards.register({
    id: "nexusmind-settings",
    title: "NexusMind Gateway",
    group: "AI Models & Gateways",
    component: function() {
      return e(n, { isSettingsCard: !0 });
    }
  });
  const o = /* @__PURE__ */ new Set(), r = /* @__PURE__ */ new Set(), c = async (x, y, h, M) => {
    const k = String(x || "").trim().toLowerCase();
    if (!(!k || r.has(k))) {
      r.add(k);
      try {
        const v = wa(), b = wt(), A = Ut();
        let S = [], L = [];
        try {
          const T = localStorage.getItem("nexusmind_cached_models");
          T && (S = JSON.parse(T));
          const R = localStorage.getItem("nexusmind_disabled_models");
          R && (L = JSON.parse(R));
        } catch {
        }
        const B = await _t(a).catch(() => ({ byModel: {}, sampleSize: 0 })), G = Ye(), E = Mt({
          catalogModels: S,
          groups: G,
          usageByModel: B.byModel,
          usageSampleSize: B.sampleSize,
          disabledModels: L,
          tier: "geral",
          policy: Ct(),
          vipPolicy: b,
          qualityBench: A,
          quarantines: mt()
        });
        await Na(a, G, {
          agentKeyOrName: x,
          errorText: y,
          httpStatus: M,
          trigger: h,
          rankingSnapshot: E,
          vipPolicy: b,
          qualityBench: A,
          disabledModels: L,
          wakeAfter: v.wakeOnFailover,
          notify: v.notifyOnFailover
        });
      } catch (v) {
        console.warn("[NEXUSMIND] Falha no failover em background:", v);
      } finally {
        r.delete(k);
      }
    }
  }, s = (x) => {
    const y = (x == null ? void 0 : x.detail) || x || {}, h = y.agentKey || y.agente || y.agentName || y.agent_pubkey;
    if (!h) return;
    const M = Number(y.httpStatus ?? y.status ?? y.statusCode), k = Number.isFinite(M) && M >= 100 && M <= 599 ? M : void 0;
    c(
      String(h),
      String(y.error || y.reason || "orgfy.failover.requested"),
      "orgfy_event",
      k
    );
  };
  try {
    typeof window < "u" && window.addEventListener && window.addEventListener("orgfy.failover.requested", s);
    const x = (a == null ? void 0 : a.events) || (a == null ? void 0 : a.bus);
    typeof (x == null ? void 0 : x.on) == "function" && x.on("orgfy.failover.requested", s);
  } catch {
  }
  let u = null;
  (() => {
    u && clearInterval(u);
    const x = wa(), y = Math.max(5, x.pollIntervalSec || 12) * 1e3;
    u = setInterval(() => {
      if (!wa().enabled) return;
      const M = Ui(a);
      for (const k of M)
        o.has(k.signature) || (o.add(k.signature), c(k.agentKey, k.errorText, "watchdog"));
    }, y), typeof (u == null ? void 0 : u.unref) == "function" && u.unref();
  })(), typeof (a == null ? void 0 : a.on) == "function" && a.on("dispose", () => {
    u && (clearInterval(u), u = null);
    try {
      typeof window < "u" && window.removeEventListener && window.removeEventListener("orgfy.failover.requested", s);
      const x = (a == null ? void 0 : a.events) || (a == null ? void 0 : a.bus);
      typeof (x == null ? void 0 : x.off) == "function" && x.off("orgfy.failover.requested", s);
    } catch {
    }
  });
  const i = async (x, y, h = 1e4) => {
    var A;
    if (!((A = a == null ? void 0 : a.host) != null && A.request))
      throw new Error("ctx.host.request indisponível neste runtime do Buzz");
    const M = performance.now(), k = await a.host.request({
      url: x,
      method: "GET",
      headers: {
        Authorization: `Bearer ${y}`,
        Accept: "application/json",
        "User-Agent": "BuzzDesktop/NexusMindPlugin"
      },
      timeoutMs: h
    }), v = Math.round(performance.now() - M);
    let b = null;
    try {
      b = k.body ? JSON.parse(k.body) : null;
    } catch {
      b = null;
    }
    return { status: k.status, body: k.body, json: b, latencyMs: v };
  }, m = () => Br(a), d = (x, y) => rn(a, x), f = async (x) => {
    var M, k;
    const y = x == null ? void 0 : x.client_id, h = ((M = x == null ? void 0 : x.token_data) == null ? void 0 : M.refresh_token) || (x == null ? void 0 : x.refresh_token);
    if (!y || !h || !((k = a == null ? void 0 : a.host) != null && k.request))
      return null;
    try {
      const v = new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: h,
        client_id: y
      }).toString(), b = await a.host.request({
        url: "https://nexusmind.digital/api/v1/mcp/oauth/token",
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
          "User-Agent": "BuzzDesktop/NexusMindPlugin"
        },
        body: v,
        timeoutMs: 15e3
      });
      if (b.status >= 200 && b.status < 300 && b.body) {
        const A = JSON.parse(b.body), S = A.access_token, L = A.refresh_token || h, B = A.expires_in || 600;
        return x.access_token = S, x.token_data || (x.token_data = {}), x.token_data.access_token = S, x.token_data.refresh_token = L, x.token_data.expires_in = B, x.token_data.updated_at = Math.floor(Date.now() / 1e3), x.status = "authorized", await d(x, S), S;
      }
    } catch (v) {
      console.warn("[NEXUSMIND] Falha ao renovar token OAuth:", v);
    }
    return null;
  }, p = async (x = !1) => {
    var M, k, v;
    let y = null;
    const h = await m();
    if (h && (y = h.data), y) {
      const b = Math.floor(Date.now() / 1e3), A = ((M = y.token_data) == null ? void 0 : M.updated_at) || y.started_at || 0, S = ((k = y.token_data) == null ? void 0 : k.expires_in) || y.expires_in || 600, L = b - A >= S - 60;
      if (x || L) {
        const G = await f(y);
        if (G) return G;
      }
      const B = y.access_token || y.token || ((v = y.token_data) == null ? void 0 : v.access_token);
      if (typeof B == "string" && B.trim().length > 0)
        return B.trim();
    }
    try {
      localStorage.removeItem("nexusmind_mcp_token");
    } catch {
    }
    return null;
  }, g = async () => {
    let x = await p(!1);
    if (!x)
      return {
        status: "unavailable",
        source: "unavailable",
        balanceUsd: null,
        currency: "USD",
        accountHolder: null,
        reason: "Nenhum token OAuth/MCP da conta encontrado em localStorage ou ~/.buzz/.nexusmind_auth_session.json"
      };
    const y = async (M) => {
      var A, S, L;
      const k = performance.now(), v = zt(M) ? await Et(a, {
        getToken: () => M,
        storage: null,
        userAgent: "BuzzDesktop/NexusMindPlugin"
      }).getProfile() : await Wt(a, {
        getToken: () => M,
        storage: null,
        userAgent: "BuzzDesktop/NexusMindPlugin"
      }).getUserProfile(), b = Math.round(performance.now() - k);
      if (v.status === "live" && v.data) {
        const B = v.data, G = typeof B.balance == "number" ? B.balance : null;
        return {
          status: G !== null ? "active" : "partial",
          source: v.source === "mcp" ? "live_mcp" : "live_api",
          httpStatus: 200,
          latencyMs: b,
          balanceUsd: G,
          currency: "USD",
          accountHolder: B.username || B.email || null,
          role: B.role || null
        };
      }
      return {
        status: ((A = v.error) == null ? void 0 : A.http_status) === 401 ? "unauthorized" : "error",
        httpStatus: ((S = v.error) == null ? void 0 : S.http_status) ?? null,
        error: ((L = v.error) == null ? void 0 : L.message) || "Erro ao consultar perfil"
      };
    };
    let h = await y(x);
    if (!h || h.httpStatus === 401) {
      const M = await p(!0);
      M && M !== x && (x = M, h = await y(x));
    }
    return h && (h.status === "active" || h.status === "partial") ? h : {
      status: "unavailable",
      source: "live_api_error",
      httpStatus: (h == null ? void 0 : h.httpStatus) ?? null,
      balanceUsd: null,
      currency: "USD",
      accountHolder: null,
      error: (h == null ? void 0 : h.error) || "Sessão expirada ou sem permissão de leitura de saldo"
    };
  };
  if ((C = a.decisions) != null && C.registerProvider)
    try {
      const x = a.decisions.registerProvider(
        Fs(a, Ye())
      );
      a.on && typeof x == "function" && a.on("dispose", () => {
        try {
          x();
        } catch {
        }
      }), console.log("[NEXUSMIND] DecisionProvider 'nexusmind-fast' registrado em ctx.decisions.");
    } catch (x) {
      console.warn("[NEXUSMIND] Falha ao registrar DecisionProvider:", x);
    }
  if ((_ = a.agents) != null && _.addInstructions)
    try {
      a.agents.addInstructions({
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
    } catch (x) {
      console.warn("[NEXUSMIND] Falha ao registrar addInstructions:", x);
    }
  if ((O = a.agents) != null && O.addTool)
    try {
      a.agents.addTool({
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
        call: async (x, y, h) => {
          const M = (h == null ? void 0 : h.group) || "all", k = Ye(), v = Object.entries(k).filter(
            ([E, T]) => M === "all" || E === M || T.platformKey === M
          ), b = {}, A = /* @__PURE__ */ new Map();
          await Promise.all(
            v.map(async ([E, T]) => {
              var K, oe, F, ee;
              const R = performance.now(), q = T.defaultKey || await St(a, T.id || E);
              if (!q) {
                b[E] = {
                  status: "disabled",
                  reason: T.disabledReason || "Sem chave ativa configurada"
                };
                return;
              }
              try {
                const P = await i(`${Ue}/models`, q, 1e4);
                if (P.status < 200 || P.status >= 300) {
                  const ge = ((oe = (K = P.json) == null ? void 0 : K.error) == null ? void 0 : oe.message) || ((F = P.json) == null ? void 0 : F.message) || `HTTP ${P.status}`;
                  b[E] = {
                    status: "error",
                    httpStatus: P.status,
                    error: ge,
                    latencyMs: P.latencyMs
                  };
                  return;
                }
                const ue = Array.isArray((ee = P.json) == null ? void 0 : ee.data) ? P.json.data : [];
                b[E] = {
                  status: "operational",
                  httpStatus: P.status,
                  latencyMs: P.latencyMs,
                  totalModels: ue.length
                };
                for (const ge of ue) {
                  const he = ge == null ? void 0 : ge.id;
                  if (!he) continue;
                  const ve = A.get(he);
                  ve ? (ve.groups.includes(E) || ve.groups.push(E), ve.latencyMs = Math.min(ve.latencyMs, P.latencyMs)) : A.set(he, {
                    id: he,
                    displayName: ge.display_name || he,
                    group: E,
                    groups: [E],
                    platform: T.platformKey,
                    baseUrl: Ue,
                    status: "active",
                    latencyMs: P.latencyMs,
                    createdAt: ge.created_at ?? ge.created ?? null
                  });
                }
              } catch (P) {
                const ue = Math.round(performance.now() - R);
                b[E] = {
                  status: "error",
                  httpStatus: null,
                  error: (P == null ? void 0 : P.message) || String(P),
                  latencyMs: ue
                };
              }
            })
          );
          const S = Array.from(A.values()).sort((E, T) => E.id.localeCompare(T.id)), L = Object.values(b), B = L.some((E) => E.status === "error"), G = L.length === 0 || L.every((E) => E.status === "error");
          return JSON.stringify({
            gateway: "https://api.nexusmind.digital",
            transport: "ctx.host.request",
            protocol: "OpenAI-compatible /v1",
            fetchedAt: (/* @__PURE__ */ new Date()).toISOString(),
            status: G ? "error" : B ? "degraded" : "operational",
            filter: M,
            totalGroups: v.length,
            groups: b,
            totalModels: S.length,
            models: S
          }, null, 2);
        }
      }), a.agents.addTool({
        name: "nexusmind_status",
        description: "Retorna a telemetria ao vivo do gateway NexusMind via ctx.host.request nos grupos ativos da conta e consulta real de saldo/quota na API do usuário (sem valores hardcoded).",
        inputSchema: {
          type: "object",
          properties: {}
        },
        call: async (x, y) => {
          const h = Ye(), M = {};
          let k = 0, v = 0;
          const [, b] = await Promise.all([
            Promise.all(
              Object.entries(h).map(async ([B, G]) => {
                var R, q, K, oe;
                const E = performance.now(), T = G.defaultKey || await St(a, G.id || B);
                if (!T) {
                  M[B] = {
                    groupName: G.groupName,
                    platform: G.platformKey,
                    status: "disabled",
                    reason: G.disabledReason || "Sem chave ativa configurada"
                  };
                  return;
                }
                try {
                  const F = await i(`${Ue}/models`, T, 1e4);
                  if (F.status >= 200 && F.status < 300) {
                    const ee = Array.isArray((R = F.json) == null ? void 0 : R.data) ? F.json.data.length : 0;
                    M[B] = {
                      groupName: G.groupName,
                      platform: G.platformKey,
                      status: "operational",
                      httpStatus: F.status,
                      latencyMs: F.latencyMs,
                      activeModels: ee,
                      defaultModel: G.defaultModel
                    }, k += F.latencyMs, v++;
                  } else {
                    const ee = ((K = (q = F.json) == null ? void 0 : q.error) == null ? void 0 : K.message) || ((oe = F.json) == null ? void 0 : oe.message) || `HTTP ${F.status}`;
                    M[B] = {
                      groupName: G.groupName,
                      platform: G.platformKey,
                      status: "error",
                      httpStatus: F.status,
                      error: ee,
                      latencyMs: F.latencyMs
                    };
                  }
                } catch (F) {
                  const ee = Math.round(performance.now() - E);
                  M[B] = {
                    groupName: G.groupName,
                    platform: G.platformKey,
                    status: "offline",
                    httpStatus: null,
                    error: (F == null ? void 0 : F.message) || String(F),
                    latencyMs: ee
                  };
                }
              })
            ),
            g()
          ]), A = v > 0, S = v > 0 ? Math.round(k / v) : null, L = v === Object.keys(h).length ? "operational" : v > 0 ? "degraded" : "outage";
          return JSON.stringify({
            gateway: "https://api.nexusmind.digital",
            transport: "ctx.host.request",
            online: A,
            status: L,
            protocol: "OpenAI-compatible /v1",
            measuredAt: (/* @__PURE__ */ new Date()).toISOString(),
            averageLatencyMs: S,
            activeGroupsCount: `${v}/${Object.keys(h).length}`,
            groups: M,
            syncedWithHarness: !0,
            quota: b
          }, null, 2);
        }
      }), a.agents.addTool({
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
        call: async (x, y, h) => {
          const M = await Pa(a, Ye(), {
            tier: h == null ? void 0 : h.tier,
            exclude_models: Array.isArray(h == null ? void 0 : h.exclude_models) ? h.exclude_models : void 0,
            prefer_free: !!(h != null && h.prefer_free),
            avoid_free: (h == null ? void 0 : h.avoid_free) !== !1,
            max_probes: typeof (h == null ? void 0 : h.max_probes) == "number" ? h.max_probes : void 0
          });
          return JSON.stringify(M, null, 2);
        }
      }), a.agents.addTool({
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
        call: async (x, y, h) => {
          const M = await Ts(a, Ye(), {
            agente: String((h == null ? void 0 : h.agente) || ""),
            tier: h == null ? void 0 : h.tier,
            exclude_models: Array.isArray(h == null ? void 0 : h.exclude_models) ? h.exclude_models : void 0,
            prefer_free: !!(h != null && h.prefer_free)
          });
          return JSON.stringify(M, null, 2);
        }
      }), a.agents.addTool({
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
        call: async (x, y, h) => {
          const M = (h == null ? void 0 : h.tier) || "geral", k = (h == null ? void 0 : h.avoid_free) !== !1, v = Math.max(1, Math.min(50, Number((h == null ? void 0 : h.limit) || 15))), b = await _t(a), A = {}, S = Ye();
          if (h != null && h.live_probe) {
            const E = await Pa(a, S, {
              tier: M === "geral" ? "tier2_balanced" : M,
              avoid_free: k,
              max_probes: 6
            });
            for (const T of E.ranking)
              A[T.model] = {
                status: T.online ? "ok" : "error",
                latency: T.latencyMs ?? void 0,
                errorMsg: T.error
              };
          }
          let L = [];
          try {
            const E = localStorage.getItem("nexusmind_cached_models");
            E && (L = JSON.parse(E));
          } catch {
          }
          const B = Ct(), G = Mt({
            catalogModels: L,
            groups: S,
            usageByModel: b.byModel,
            usageSampleSize: b.sampleSize,
            liveProbes: A,
            tier: M,
            avoidFree: B.forceFree ? !1 : k,
            policy: B
          });
          return await Xo(a, G), JSON.stringify(
            {
              ...G,
              models: G.models.slice(0, v)
            },
            null,
            2
          );
        }
      }), a.agents.addTool({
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
        call: async (x, y, h) => {
          const M = await _t(a);
          let k = [];
          try {
            const B = localStorage.getItem("nexusmind_cached_models");
            B && (k = JSON.parse(B));
          } catch {
          }
          const v = wt(), b = Ut(), A = Ye(), S = Mt({
            catalogModels: k,
            groups: A,
            usageByModel: M.byModel,
            usageSampleSize: M.sampleSize,
            tier: "geral",
            policy: Ct(),
            vipPolicy: v,
            qualityBench: b,
            quarantines: mt()
          }), L = await Na(a, A, {
            agentKeyOrName: String((h == null ? void 0 : h.agente) || ""),
            errorText: h != null && h.erro ? String(h.erro) : void 0,
            trigger: "tool",
            rankingSnapshot: S,
            vipPolicy: v,
            qualityBench: b,
            wakeAfter: (h == null ? void 0 : h.wake) !== !1,
            notify: !0
          });
          return JSON.stringify(L, null, 2);
        }
      }), a.agents.addTool({
        name: "nexusmind_quality_bench",
        description: "Roda sonda real de qualidade (Tool-Calling Fidelity + integridade de resposta + latência) nos modelos informados ou nos principais do catálogo, salvando o resultado em ~/.buzz/.scratch/nexusmind-quality-bench.json.",
        inputSchema: {
          type: "object",
          properties: {
            modelos: { type: "array", items: { type: "string" }, description: "Lista opcional de modelos a testar" }
          }
        },
        call: async (x, y, h) => {
          const M = Ye(), k = Object.values(M), v = M.nexusmind_openai || k[0] || Ln.nexusmind_openai, A = (Array.isArray(h == null ? void 0 : h.modelos) && h.modelos.length > 0 ? h.modelos.map(String) : k.filter((L) => L.enabled !== !1).map((L) => L.defaultModel)).slice(0, 8).map((L) => ({
            model: L,
            group: M[ht(L)[0]] || v
          })), S = await La(a, A);
          return JSON.stringify({ tested: A.length, results: S }, null, 2);
        }
      }), a.agents.addTool({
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
        call: async (x, y, h) => {
          let M = wt();
          return (h == null ? void 0 : h.action) === "set_model_mode" && (h != null && h.model) && (h != null && h.mode) ? (M = ln(M, String(h.model), h.mode), await va(a, M)) : (h == null ? void 0 : h.action) === "toggle_vip_agent" && (h != null && h.agent) && (M = cn(M, String(h.agent)), await va(a, M)), JSON.stringify(M, null, 2);
        }
      }), a.agents.addTool({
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
        call: async (x, y, h) => {
          const M = String((h == null ? void 0 : h.action) || "status");
          if (M === "reset_circuits")
            return JSON.stringify(await Ro(a), null, 2);
          if (M === "metrics")
            return JSON.stringify(await la(a), null, 2);
          const [k, v] = await Promise.all([za(a), la(a)]);
          return JSON.stringify({ health: k, metrics: v }, null, 2);
        }
      }), console.log("[NEXUSMIND] 9 agentTools + DecisionProvider registrados com sucesso no harness do Buzz.");
    } catch (x) {
      console.warn("[NEXUSMIND] Falha ao registrar agentTools:", x);
    }
}
export {
  ed as ANTHROPIC_ONLY_CLAUDE,
  td as ANTIGRAVITY_ONLY_CLAUDE,
  Gt as BRAND_DISPLAY_NAMES,
  Ln as CANONICAL_GROUPS,
  Xi as CHANNEL_MONITOR_CACHE_PREFIX,
  Ji as CHANNEL_MONITOR_DEFAULT_BASE_URL,
  Yi as CHANNEL_MONITOR_RANGES,
  dn as DECISION_CONTEXT_MAX_CHARS,
  xn as DEFAULT_MODELS_FILTER_STATE,
  Nr as DEFAULT_PAGE_SIZE,
  Il as DEFAULT_WORKSPACE_SECTION,
  Gl as FILTER_BAR_CSS,
  Bl as FILTER_SEARCH_DEBOUNCE_MS,
  Tt as GATEWAY_ANTHROPIC_BASE_URL,
  Pr as GATEWAY_GEMINI_NATIVE_BASE_URL,
  Ue as GATEWAY_OPENAI_BASE_URL,
  Sn as GOOSE_MAX_MODELS_PER_GROUP,
  yd as GOOSE_SECRETS_MERGE_PY,
  xo as HOST_UI_AUDIT,
  dr as ICON_ACTION_CSS,
  js as LOCAL_ROUTER_BASE_URL,
  md as MCP_EMPTY_HEALTH_MESSAGE,
  pt as MCP_SESSION_EXPIRED_MESSAGE,
  Vl as MODELS_FILTERS_STORAGE_KEY,
  Hl as MODELS_METRICS_CACHE_TTL_MS,
  oc as MODELS_SORT_OPTIONS,
  No as MODELS_TAB_BULK_ACTIONS,
  gc as MODELS_TAB_CSS,
  Nn as NEXUSMIND_API_BASE_URL,
  Dr as NEXUSMIND_AUTH_JSON_PATHS,
  ar as NEXUSMIND_CACHE_PREFIX,
  ni as NEXUSMIND_MCP_API_URL,
  ud as NEXUSMIND_MCP_ENDPOINT,
  an as NEXUSMIND_RECHARGE_URL,
  Bo as NEXUSMIND_THEME_CSS,
  cr as OFFICIAL_ARTWORK,
  vd as OFFICIAL_ENDPOINTS,
  dt as OVERVIEW_SEMANTIC_COLORS,
  zl as OVERVIEW_TAB_CSS,
  Dl as PAGE_SIZE_OPTIONS,
  Gc as PLATFORM_PRESENTATION_MAP,
  yn as ROUTING_SUBSECTIONS,
  Ma as SEMANTIC_HEX_ALLOWLIST,
  $r as SESSION_FILE_PATHS,
  ia as SESSION_ID_PREFIX,
  bt as UNATTRIBUTED_AGENT,
  zo as USAGE_PERIOD_OPTIONS,
  bs as VIP_TIER_GROUP_MAP,
  Or as accountGroupsToMap,
  Cr as aggregateMoneyDistribution,
  Da as aggregateUsageByAgent,
  pi as aggregateUsageLogsByApiKey,
  mi as aggregateUsageLogsByGroup,
  ui as aggregateUsageLogsByModel,
  bd as apply,
  Ts as applyBestModelToAgent,
  Wo as applyQuickVipPreset,
  Ss as applyVipLaddersToControlPlane,
  Vc as buildAccountGroupsFromApi,
  cl as buildChannelModelMatrixGrid,
  ua as buildChannelMonitorQuery,
  Hc as buildDynamicSyncProviders,
  Ml as buildGroupHealthRows,
  Mt as buildModelRankingSnapshot,
  $l as buildV3ShellTabs,
  ql as buildVisiblePageNumbers,
  qt as classifyGatewayError,
  dc as classifyModelCostBucket,
  fd as clearModelsMetricsCache,
  Sr as computeAverageDailySpend,
  wr as computeBalanceRunway,
  Rl as computePagination,
  xa as computePercentile,
  Kt as computeTodayDeltaVsAverage,
  Mo as countActiveSecondaryFacets,
  nn as countAgentsByModelFromSnapshot,
  zc as createDevShowcaseTabComponent,
  Zn as createInitialResourceState,
  hc as createModelsTabComponent,
  Ii as createNexusMindAgentsTabComponent,
  Wt as createNexusMindApiClient,
  Fs as createNexusMindDecisionProvider,
  Et as createNexusMindMcpClient,
  Ll as createOverviewTabComponent,
  pl as createQualityTabComponent,
  gl as createRoutingTabComponent,
  xr as createTrendAreaChartComponent,
  Uc as createUsageTabComponent,
  vc as deriveGatewayHealth,
  Wc as deriveProviderIdForGroup,
  lr as detectHostBrandIcons,
  ci as enumerateDateRange,
  Na as executeAgentFailover,
  rr as extractAgentFromSessionId,
  Ba as extractHttpStatusFromText,
  $c as extractModelStats,
  Oc as extractTrendPoints,
  _s as extractVipLaddersFromControlPlane,
  hr as fetchChannelMonitorBundle,
  nl as fetchChannelMonitorDimensions,
  sl as fetchChannelMonitorErrors,
  rl as fetchChannelMonitorMatrix,
  yr as fetchChannelMonitorModels,
  ol as fetchChannelMonitorSnapshot,
  Rc as fetchUsageTabBundle,
  qc as fetchUsageTabBundleViaMcp,
  vo as formatAvailabilityPct,
  It as formatBlockErrorMessage,
  hn as formatCompactTokensPtBr,
  Dt as formatCurrencyPtBr,
  Qa as formatDataAge,
  So as formatDayMonthLongPtBr,
  bo as formatErrorRatePct,
  Oi as formatFailoverErrorDisplay,
  lc as formatHiddenDisabledNotice,
  xt as formatIntegerPtBr,
  Je as formatLatencyMs,
  vn as formatLatencyPtBr,
  ll as formatMatrixChannelLabel,
  ic as formatModelLatencyP50PtBr,
  sc as formatModelSpend30dPtBr,
  rc as formatModelUsageSubtext,
  Fa as formatPercentPtBr,
  gd as formatRateMultiplier,
  Za as formatRelativeAge,
  Yn as formatResourceStatusLabel,
  Yo as formatTelemetryErrorCause,
  fi as formatTruncationNotice,
  ut as formatUsageCostUsd,
  Lc as formatUsageDateTimeShort,
  Lo as formatUsageDurationMs,
  We as formatUsageErrorTag,
  vt as formatUsageNumber,
  Oo as formatUsagePeriodLabelPtBr,
  yt as formatUsageTokens,
  Ol as formatUsdPtBr,
  Xc as getActiveAccountGroups,
  Ye as getActiveGroupsMap,
  _i as getCachedOfficialBrandSvg,
  Rt as getModelAccessMode,
  ht as getModelGroups,
  Ao as getModelsMetricsCacheEntry,
  Ir as getOfflineFallbackGroups,
  Fr as getPlatformPresentation,
  ir as getTodayDateKey,
  Fc as groupUsageErrorsByStatus,
  ac as hasActiveModelsFilters,
  Zc as hydrateCanonicalGroupKeys,
  Qe as inferCanonicalGroupForModel,
  hd as inject,
  Mc as isDevShowcaseEnabled,
  An as isLocalRouterTierModel,
  Tn as isMcpToken,
  jt as isMcpUnauthorizedError,
  ai as isUsageLogError,
  Nt as isVipAgent,
  Do as loadAccountGroups,
  zi as loadAgentUsage30dFromMcp,
  _t as loadGatewayUsageByModel,
  yi as loadLocalGroupHealth,
  Tl as loadOverviewData,
  Ot as loadPersistedAccountToken,
  Ul as loadPersistedFilters,
  mt as loadQuarantines,
  Cs as loadVipLaddersFromControlPlane,
  wt as loadVipPolicy,
  oa as mapResourceStateToDataAge,
  Ic as mergeApiKeysWithUsage,
  il as mergeModelsWithQualityBench,
  _o as nextTrendGradientId,
  ii as normalizeMcpErrorMessage,
  Oa as normalizePlatformKey,
  _r as normalizeTrendPoints,
  li as parseMcpToolResponse,
  ws as parseVipLadderInput,
  Xo as persistModelRankingSnapshot,
  Ri as pickFailoverCandidate,
  pc as prepareModelsList,
  Di as quarantineModel,
  Pt as rateToPercent,
  Ta as readAllLocalGroupKeys,
  Br as readPrivateSessionFile,
  go as releaseQuarantine,
  xc as renderAppShell,
  wc as renderAreaChart,
  _n as renderBarList,
  ca as renderBrandIcon,
  br as renderDataAge,
  Xe as renderEmptyState,
  Kl as renderFilterBar,
  bc as renderGatewayHealthPill,
  nt as renderIconAction,
  wi as renderIconActionGroup,
  on as renderKpiTile,
  At as renderMetricChip,
  Wl as renderPaginationBar,
  fl as renderRoutingSubnav,
  zr as renderSkeleton,
  _c as renderSparkline,
  kc as renderStatusBorder,
  zn as resolveBrandFromModelOrPlatform,
  St as resolveGroupKey,
  vr as resolveHostUI,
  Pc as resolveLocalTimezone,
  cc as resolveModelCostPerMillionUsd,
  uc as resolveModelQualityInfo,
  mc as resolveModelRowStatus,
  Gs as resolveQualityProbeEndpoint,
  kn as resolveShortGroupLabel,
  Er as resolveUsagePeriodRange,
  La as runBatchQualityBench,
  tr as runModelQualityProbe,
  di as runWithConcurrencyLimit,
  tc as sanitizeModelsFilterState,
  jl as savePersistedFilters,
  Ms as saveVipLadderToControlPlane,
  va as saveVipPolicy,
  Ui as scanLiveAgentErrors,
  Mn as scoreModelForTier,
  Pa as selectBestModelByTier,
  Qc as selectTopGooseModelsByGroup,
  Yc as setActiveAccountGroups,
  ln as setModelAccessMode,
  nc as setModelsMetricsCacheEntry,
  zt as shouldUseMcp,
  As as sliceDecisionContext,
  Lr as slugifyGroupSegment,
  cn as toggleVipAgent,
  Zs as unwrapApiEnvelope,
  Ar as wrapHostContextForChannelMonitor,
  rn as writePrivateSessionData
};
