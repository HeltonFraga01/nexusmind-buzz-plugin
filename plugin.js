const vs = "127.0.0.1";
const bs = `http://${vs}:4199`, xs = "~/.buzz/.scratch/router-telemetry.jsonl";
function tt(e) {
  if (!e) return null;
  try {
    return JSON.parse(e);
  } catch {
    return null;
  }
}
async function Qe(e, t) {
  var l;
  if (!((l = e == null ? void 0 : e.host) != null && l.spawn))
    throw new Error("ctx.host.spawn indisponível neste runtime.");
  const a = [
    "import os, sys, subprocess",
    "script = os.path.expanduser('~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/local_router.py')",
    `cmd = [sys.executable, script] + ${JSON.stringify(t)}`,
    "res = subprocess.run(cmd, capture_output=True, text=True)",
    "print(res.stdout or res.stderr)",
    "sys.exit(res.returncode)"
  ].join(`
`);
  let n = "";
  const o = await e.host.spawn("python", {
    args: [a],
    onStdout: (s) => {
      n += s;
    }
  });
  return { code: Number(await o.exited), stdout: n.trim() };
}
async function Ia(e) {
  try {
    const { stdout: t } = await Qe(e, ["--health-json"]), a = tt(t), n = a == null ? void 0 : a.body;
    return a != null && a.ok && (a == null ? void 0 : a.status) === 200 && (n != null && n.ok) ? {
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
      error: (a == null ? void 0 : a.error) || "Roteador local offline na porta 4199"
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
async function ca(e) {
  var t;
  try {
    const { stdout: a } = await Qe(e, ["--metrics-json"]), n = tt(a), o = n == null ? void 0 : n.body;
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
  if (typeof ((t = e == null ? void 0 : e.host) == null ? void 0 : t.readFile) == "function")
    for (const a of [
      xs,
      "/Users/heltonfraga/.buzz/.scratch/router-telemetry.jsonl"
    ])
      try {
        const n = await e.host.readFile(a);
        if (!n) continue;
        const r = (typeof n == "string" ? n : new TextDecoder().decode(n)).split(`
`).filter((g) => g.trim().length > 0).slice(-300), l = [];
        for (const g of r) {
          const f = tt(g);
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
            const h = `${b.model} HTTP ${b.status}`;
            p[h] = (p[h] || 0) + 1;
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
async function Xo(e) {
  try {
    const { stdout: t } = await Qe(e, ["--reset-circuits"]), a = tt(t), n = a == null ? void 0 : a.body;
    return a != null && a.ok && (a == null ? void 0 : a.status) === 200 && (n != null && n.ok) ? {
      ok: !0,
      message: `Circuitos limpos: ${n.models_cleared ?? 0} modelo(s) e ${n.providers_cleared ?? 0} provedor(es).`
    } : { ok: !1, message: (a == null ? void 0 : a.error) || "Falha ao limpar circuitos." };
  } catch (t) {
    return { ok: !1, message: (t == null ? void 0 : t.message) || "Roteador local não respondeu." };
  }
}
async function ks(e) {
  try {
    const { code: t } = await Qe(e, ["--start-daemon"]);
    if (t !== 0)
      return { ok: !1, message: `Falha ao iniciar roteador (exit ${t}).` };
    await new Promise((n) => setTimeout(n, 900));
    const a = await Ia(e);
    return a.online ? {
      ok: !0,
      message: `Roteador Local v${a.version || "2.0"} ativo na porta 4199 (PID ${a.pid || "-"}).`
    } : {
      ok: !1,
      message: "Processo disparado, mas /health ainda não respondeu. Verifique ~/.buzz/.scratch/local-router.log."
    };
  } catch (t) {
    return { ok: !1, message: `Erro ao iniciar roteador: ${(t == null ? void 0 : t.message) || String(t)}` };
  }
}
async function _s(e) {
  try {
    const { code: t } = await Qe(e, ["--stop-daemon"]);
    return t === 0 ? { ok: !0, message: "Roteador local parado." } : { ok: !1, message: `Falha ao parar roteador (exit ${t}).` };
  } catch (t) {
    return { ok: !1, message: `Erro ao parar roteador: ${(t == null ? void 0 : t.message) || String(t)}` };
  }
}
async function Yo(e) {
  try {
    const { code: t, stdout: a } = await Qe(e, ["--register-provider"]);
    return t === 0 ? { ok: !0, message: "Provedor nexusmind_router registrado no Goose e no Pi." } : { ok: !1, message: `Falha ao registrar provedor (exit ${t}): ${a.slice(0, 140)}` };
  } catch (t) {
    return { ok: !1, message: `Erro ao registrar provedor: ${(t == null ? void 0 : t.message) || String(t)}` };
  }
}
async function Ss(e, t = {}) {
  try {
    const a = ["--discover-and-eval", "--max-models", String(t.maxModels ?? 80)];
    t.force && a.push("--force");
    const { code: n, stdout: o } = await Qe(e, a), r = tt(o);
    return n === 0 && (r != null && r.ok) ? {
      ok: !0,
      report: r,
      message: `Descoberta 4 APIs concluída: ${r.totalCatalog4Apis ?? 0} modelos no catálogo, ${r.activeCandidates ?? 0} ativos, ${r.approvedCount ?? 0} aprovados (${r.autoApprovedCount ?? 0} Auto · ${r.vipApprovedCount ?? 0} VIP).`
    } : { ok: !1, message: `Falha na descoberta/eval (exit ${n}): ${o.slice(0, 140)}` };
  } catch (a) {
    return { ok: !1, message: `Erro ao descobrir/testar modelos: ${(a == null ? void 0 : a.message) || String(a)}` };
  }
}
async function ws(e) {
  try {
    const { code: t, stdout: a } = await Qe(e, ["--install-launchagent"]), n = tt(a);
    return t === 0 && (n != null && n.ok) ? {
      ok: !0,
      message: n.loaded ? `LaunchAgent instalado e ativo (${n.label}). Sobrevive a reinícios do Mac.` : `Plist gravado em ${n.plist_path}. Execute launchctl bootstrap se necessário.`
    } : { ok: !1, message: `Falha ao instalar LaunchAgent (exit ${t}).` };
  } catch (t) {
    return { ok: !1, message: `Erro ao instalar LaunchAgent: ${(t == null ? void 0 : t.message) || String(t)}` };
  }
}
async function Zo(e, t) {
  const a = Date.now();
  try {
    const { stdout: n } = await Qe(e, ["--probe-tier", t]), o = tt(n), r = (o == null ? void 0 : o.headers) || {};
    return {
      tier: t,
      ok: !!(o != null && o.ok && (o == null ? void 0 : o.status) === 200),
      status: Number((o == null ? void 0 : o.status) || 0),
      actualModel: r["x-nexusmind-actual-model"] || null,
      provider: r["x-nexusmind-provider"] || null,
      hop: Number(r["x-nexusmind-fallback-hop"] || 0),
      latencyMs: Number((o == null ? void 0 : o.latency_ms) || Date.now() - a),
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
      latencyMs: Date.now() - a,
      error: (n == null ? void 0 : n.message) || "Falha de comunicação com roteador local"
    };
  }
}
async function Cs(e, t) {
  const a = Date.now(), { stdout: n } = await Qe(e, ["--probe-quality-tier", t]), o = tt(n);
  return !o || typeof o != "object" ? {
    ok: !1,
    status: 0,
    body: null,
    headers: {},
    latencyMs: Date.now() - a,
    error: n ? n.slice(0, 180) : "Resposta inválida do roteador local"
  } : {
    ok: !!(o.ok && Number(o.status) >= 200 && Number(o.status) < 300),
    status: Number(o.status || 0),
    body: o.body,
    headers: o.headers || {},
    latencyMs: Number(o.latency_ms || Date.now() - a),
    error: o.error ? String(o.error) : void 0
  };
}
async function er(e, t, a) {
  try {
    const { code: n, stdout: o } = await Qe(e, [
      "--set-tier-ladder",
      t,
      JSON.stringify(a)
    ]), r = tt(o);
    return n === 0 && (r != null && r.ok) ? {
      ok: !0,
      message: `Escada manual salva para ${t} (${a.length} modelo${a.length === 1 ? "" : "s"}). Roteador atualizado ao vivo.`
    } : { ok: !1, message: (r == null ? void 0 : r.error) || `Falha ao salvar escada (exit ${n}): ${o.slice(0, 140)}` };
  } catch (n) {
    return { ok: !1, message: `Erro ao salvar escada manual: ${(n == null ? void 0 : n.message) || String(n)}` };
  }
}
async function Ms(e, t) {
  try {
    const { code: a, stdout: n } = await Qe(e, ["--clear-tier-ladder", t]), o = tt(n);
    return a === 0 && (o != null && o.ok) ? {
      ok: !0,
      message: `Tier ${t} restaurado para ordenação automática.`
    } : { ok: !1, message: (o == null ? void 0 : o.error) || `Falha ao restaurar tier (exit ${a}).` };
  } catch (a) {
    return { ok: !1, message: `Erro ao restaurar tier: ${(a == null ? void 0 : a.message) || String(a)}` };
  }
}
async function As(e, t, a) {
  try {
    const { code: n, stdout: o } = await Qe(e, ["--qualify-model", t, a]), r = tt(o);
    return n === 0 && (r != null && r.ok) ? {
      ok: !0,
      model: String(r.model || t),
      provider: String(r.provider || a),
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
      provider: a,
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
      provider: a,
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
const Ns = {
  "tier/vip-iris": "group/vip-iris",
  "tier/diretoria": "group/vip-leadership"
}, tr = [
  "~/.buzz/.scratch/model-control-plane.json",
  "/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"
], ar = "nexusmind_vip_policy_v1", Ts = "/Users/heltonfraga/.buzz/.scratch/nexusmind-routing-policy.json", zn = [
  "gpt-6.1-terra",
  "claude-sonnet-4-6",
  "claude-sonnet-5-5",
  "claude-opus-4-6",
  "claude-opus-4-6-thinking",
  "claude-opus-5-5"
], ja = [
  "OrgFy Iris",
  "OrgFy Bento",
  "Conselho *"
], Ln = [
  "claude-sonnet-4-6",
  "claude-sonnet-5-5",
  "claude-opus-4-6",
  "gpt-6.1-terra"
], fn = {
  version: 1,
  vipModels: [...zn],
  blockedModels: [],
  vipAgentPatterns: [...ja],
  vipFallbackChain: [...Ln],
  autoProtectAnthropic: !0,
  explicitAutoOverrides: []
};
function He(e) {
  return String(e || "").trim().toLowerCase();
}
function Re(e) {
  const t = /* @__PURE__ */ new Set(), a = [];
  for (const n of e) {
    const o = String(n || "").trim();
    if (!o) continue;
    const r = o.toLowerCase();
    t.has(r) || (t.add(r), a.push(o));
  }
  return a;
}
function Es(e, t) {
  const a = He(e);
  return a ? t === "nexusmind_anthropic" ? !0 : a === "gpt-6.1-terra" || a.startsWith("claude-opus") || a.startsWith("claude-sonnet-5") || a === "claude-sonnet-4-6" || a.startsWith("gpt-6") || a.startsWith("gpt-5") : !1;
}
function Mt() {
  var e, t, a, n;
  try {
    const o = (t = (e = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : e.getItem) == null ? void 0 : t.call(e, ar);
    if (!o) {
      const l = [];
      try {
        const s = (n = (a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : a.getItem) == null ? void 0 : n.call(a, "nexusmind_routing_policy");
        if (s) {
          const d = JSON.parse(s);
          Array.isArray(d == null ? void 0 : d.autoAssignBlocked) && l.push(...d.autoAssignBlocked.map(String));
        }
      } catch {
      }
      return {
        ...fn,
        blockedModels: Re(l)
      };
    }
    const r = JSON.parse(o);
    return {
      version: 1,
      vipModels: Array.isArray(r == null ? void 0 : r.vipModels) ? Re(r.vipModels) : [...zn],
      blockedModels: Array.isArray(r == null ? void 0 : r.blockedModels) ? Re(r.blockedModels) : [],
      vipAgentPatterns: Array.isArray(r == null ? void 0 : r.vipAgentPatterns) && r.vipAgentPatterns.length > 0 ? Re([...r.vipAgentPatterns, "OrgFy Bento"]) : [...ja],
      vipFallbackChain: Array.isArray(r == null ? void 0 : r.vipFallbackChain) && r.vipFallbackChain.length > 0 ? Re(r.vipFallbackChain) : [...Ln],
      autoProtectAnthropic: (r == null ? void 0 : r.autoProtectAnthropic) !== !1,
      explicitAutoOverrides: Array.isArray(r == null ? void 0 : r.explicitAutoOverrides) ? Re(r.explicitAutoOverrides) : []
    };
  } catch {
    return { ...fn };
  }
}
async function ka(e, t, a) {
  var i, c, m, u;
  const n = {
    version: 1,
    vipModels: Re(t.vipModels || []),
    blockedModels: Re(t.blockedModels || []),
    vipAgentPatterns: Re(t.vipAgentPatterns || ja),
    vipFallbackChain: Re(t.vipFallbackChain || Ln),
    autoProtectAnthropic: t.autoProtectAnthropic !== !1,
    explicitAutoOverrides: Re(t.explicitAutoOverrides || [])
  };
  let o = Array.isArray(a) ? Re(a) : [];
  if (!Array.isArray(a))
    try {
      const p = (c = (i = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : i.getItem) == null ? void 0 : c.call(i, "nexusmind_disabled_models");
      if (p) {
        const g = JSON.parse(p);
        Array.isArray(g) && (o = Re(g.map(String)));
      }
    } catch {
    }
  try {
    (u = (m = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : m.setItem) == null || u.call(m, ar, JSON.stringify(n));
  } catch {
  }
  const r = {
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    vipModels: n.vipModels,
    blockedModels: Re([...n.blockedModels, ...o]),
    disabledModels: o,
    vipPolicy: n
  }, l = JSON.stringify(r, null, 2) + `
`, s = e == null ? void 0 : e.host;
  let d = !1;
  if (typeof (s == null ? void 0 : s.writeFile) == "function")
    try {
      await s.writeFile(Ts, l), d = !0;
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
function zt(e, t = fn) {
  const a = He(e);
  if (!a) return !1;
  for (const n of t.vipAgentPatterns || ja) {
    const o = He(n);
    if (o) {
      if (o.endsWith("*")) {
        const r = o.slice(0, -1).trim();
        if (r && (a.startsWith(r) || a.includes(r))) return !0;
      } else if (a === o || a.includes(o))
        return !0;
    }
  }
  return !1;
}
function qt(e, t, a, n) {
  const o = He(e);
  return !o || (n || []).some((r) => He(r) === o) || (a.blockedModels || []).some((r) => He(r) === o) ? "blocked" : (a.explicitAutoOverrides || []).some((r) => He(r) === o) ? "auto" : (a.vipModels || []).some((r) => He(r) === o) || a.autoProtectAnthropic && t === "nexusmind_anthropic" ? "vip" : "auto";
}
function gn(e, t, a) {
  const n = He(t), o = (d) => (d || []).filter((i) => He(i) !== n), r = o(e.vipModels), l = o(e.blockedModels), s = o(e.explicitAutoOverrides);
  return a === "vip" ? r.push(t) : a === "blocked" ? l.push(t) : s.push(t), {
    ...e,
    vipModels: Re(r),
    blockedModels: Re(l),
    explicitAutoOverrides: Re(s)
  };
}
function nr(e, t) {
  let a = {
    ...e,
    autoProtectAnthropic: !0,
    vipModels: Re([...e.vipModels, ...zn])
  };
  for (const n of t || [])
    Es(n.id, n.primaryGroup) && (a = gn(a, n.id, "vip"));
  return a;
}
function yn(e, t) {
  const a = String(t || "").trim();
  if (!a) return e;
  const n = He(a);
  return (e.vipAgentPatterns || []).some((r) => He(r) === n) ? {
    ...e,
    vipAgentPatterns: e.vipAgentPatterns.filter((r) => He(r) !== n)
  } : {
    ...e,
    vipAgentPatterns: Re([...e.vipAgentPatterns, a])
  };
}
function Oa(e) {
  if (!Array.isArray(e)) return [];
  const t = /* @__PURE__ */ new Set(), a = [];
  for (const n of e) {
    if (!n || typeof n != "object") continue;
    const o = String(n.model || "").trim(), r = String(n.provider || "").trim() || "nexusmind_openai";
    if (!o) continue;
    const l = `${o.toLowerCase()}::${r.toLowerCase()}`;
    t.has(l) || (t.add(l), a.push({
      model: o,
      provider: r,
      ...typeof n.score == "number" ? { score: n.score } : {},
      ...typeof n.manual == "boolean" ? { manual: n.manual } : {}
    }));
  }
  return a;
}
function zs(e) {
  const t = (e && typeof e == "object" ? e.tierFallbackGroups : null) || {};
  return {
    "tier/vip-iris": Oa(t["group/vip-iris"]),
    "tier/diretoria": Oa(t["group/vip-leadership"]),
    manualTierGroups: Array.isArray(e == null ? void 0 : e.manualTierGroups) ? e.manualTierGroups.map(String) : [],
    updatedAt: typeof (e == null ? void 0 : e.updatedAt) == "string" ? e.updatedAt : void 0
  };
}
function Ls(e, t, a) {
  const n = e && typeof e == "object" ? { ...e } : {}, o = n.tierFallbackGroups && typeof n.tierFallbackGroups == "object" ? { ...n.tierFallbackGroups } : {}, r = Oa(a).map((s) => ({
    ...s,
    manual: !0
  }));
  o[t] = r;
  const l = new Set(
    Array.isArray(n.manualTierGroups) ? n.manualTierGroups.map(String) : []
  );
  return l.add(t), {
    ...n,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    manualTierGroups: Array.from(l),
    tierFallbackGroups: o
  };
}
function Ps(e, t) {
  const a = String(e || "").split(/[,\n]+/).map((r) => r.trim()).filter(Boolean), n = /* @__PURE__ */ new Set(), o = [];
  for (const r of a) {
    let l = r, s = "";
    const d = r.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (d)
      l = d[1].trim(), s = d[2].trim();
    else if (r.includes("@") && !r.startsWith("@")) {
      const [c, m] = r.split("@", 2);
      l = c.trim(), s = m.trim();
    }
    if (!l) continue;
    s || (s = String(t(l) || "nexusmind_openai").trim()), s.startsWith("nexusmind_") || (s = `nexusmind_${s}`);
    const i = l.toLowerCase();
    n.has(i) || (n.add(i), o.push({ model: l, provider: s, manual: !0 }));
  }
  return o;
}
async function or(e) {
  const t = e == null ? void 0 : e.host;
  if (typeof (t == null ? void 0 : t.readFile) == "function")
    for (const a of tr)
      try {
        const n = await t.readFile(a);
        if (!n) continue;
        const o = typeof n == "string" ? n : new TextDecoder().decode(n), r = JSON.parse(o);
        if (r && typeof r == "object") return r;
      } catch {
      }
  if (typeof (t == null ? void 0 : t.spawn) == "function")
    try {
      const a = [
        "import os",
        "p = os.path.expanduser('~/.buzz/.scratch/model-control-plane.json')",
        "print(open(p, 'r', encoding='utf-8').read()) if os.path.exists(p) else print('')"
      ].join(`
`);
      let n = "";
      await (await t.spawn("python", {
        args: [a],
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
async function Fs(e) {
  const t = await or(e);
  return t ? zs(t) : null;
}
async function Is(e, t, a) {
  const n = Ns[t], o = Oa(a).map((l) => ({
    model: l.model,
    provider: l.provider
  }));
  if (o.length === 0)
    return { ok: !1, message: `Informe ao menos 1 modelo para ${t}.`, groupKey: n };
  const r = e == null ? void 0 : e.host;
  if (typeof (r == null ? void 0 : r.spawn) == "function") {
    const l = await er(e, n, o);
    return { ok: l.ok, message: l.message, groupKey: n };
  }
  if (typeof (r == null ? void 0 : r.writeFile) == "function")
    try {
      const l = await or(e) || {}, s = Ls(l, n, o);
      return await r.writeFile(tr[1], JSON.stringify(s, null, 2) + `
`), {
        ok: !0,
        message: `Escada ${t} (${n}) gravada em model-control-plane.json (${o.length} modelos).`,
        groupKey: n
      };
    } catch (l) {
      return { ok: !1, message: `Erro ao gravar model-control-plane.json: ${(l == null ? void 0 : l.message) || l}`, groupKey: n };
    }
  return { ok: !1, message: "Host indisponível para gravar model-control-plane.json.", groupKey: n };
}
const hn = 48e3;
function Os(e, t = hn) {
  const a = String(e ?? ""), n = Math.max(256, Math.floor(Number(t) || hn));
  if (a.length <= n) return a;
  const o = (u) => `

[... ${u} caracteres centrais omitidos para respeitar o limite de ${n} chars ...]

`, r = o(a.length), l = Math.max(64, n - r.length), s = Math.floor(l * 0.4), d = l - s, i = Math.max(0, a.length - s - d), c = o(i), m = a.slice(0, s) + c + a.slice(a.length - d);
  return m.length <= n ? m : m.slice(0, n);
}
function it(e) {
  const t = String(e || "").trim().toLowerCase();
  return t.includes(":free") || t.includes("-free") || t.includes("/free") || t.endsWith("free") || t.startsWith("pol/") || t.startsWith("pollinations/");
}
function je(e) {
  const t = String(e || "").trim().toLowerCase();
  return t ? t === "haiku" || t === "flash" || t === "nex-n2-pro" || t === "grok-4.5" || t === "grok-4.5-latest" || t.startsWith("pol/") || t.startsWith("pollinations/") || t.includes("pol/community/") || t.includes("pollinations/community/") || t.includes("gemini-3.8-flash-medium") || t.includes("gemini-4-hydrogen-medium") || t.includes("mistral-large-4-1t-a52b") || t.includes("gemini-3-pro-low") || t.includes("gemini-3-pro-high") || t.includes("claude-sonnet-5-5") || t.includes("claude-opus-5-5") || t.includes("minimax-m3.1-flash") || t.startsWith("auto/") || t.includes("tab_flash") || t.includes("tab_jump") || t.includes("autocomplete") || t.includes("fim-") || t.includes("embedding") || t.includes("rerank") || t.includes("whisper") || t.includes("tts") || t.includes("imagen") || t.includes("-image") || t.includes("dall-e") || t.includes("moderation") || t.includes("safety-guard") || t.endsWith(":batch") : !0;
}
function Pn(e, t) {
  const a = String(e || "").toLowerCase();
  let n = 55, o = 50;
  return /(opus|gpt-5|gpt-6|claude-sonnet-5|claude-opus-5|gemini-3\.?5?-pro|gemini-2\.5-pro|grok-4\.5)/.test(a) ? n = 92 : /(claude-sonnet-4-6|sonnet|deepseek-r1|deepseek-v3|qwen3-coder|mistral-large|grok-4|codestral)/.test(a) ? n = 84 : /(gemini-3\.8-flash|gemini-2\.5-flash|haiku|flash|devstral|nemotron|kimi)/.test(a) ? n = 74 : /(mini|lite|nano|8b|7b|3b)/.test(a) && (n = 58), t === "decision" || t === "tier1_fast" ? /(flash|haiku|mini|fast|lite|gemma|devstral)/.test(a) ? o = 95 : /(sonnet|mistral-large)/.test(a) ? o = 70 : /(opus|thinking|r1)/.test(a) && (o = 35) : t === "tier2_balanced" ? /(claude-sonnet-4-6|sonnet|mistral-large|gemini-3\.8-flash-medium|grok-4|qwen3-coder)/.test(a) ? o = 95 : /(pro|opus|flash)/.test(a) && (o = 75) : t === "tier3_frontier" ? /(opus|gpt-5|gpt-6|claude-sonnet-5|gemini-3\.?5?-pro|grok-4\.5)/.test(a) ? o = 98 : /(sonnet-4-6|thinking|reasoning|mistral-large)/.test(a) ? o = 82 : /(nano|tiny|mini|lite)/.test(a) && (o = 25) : t === "reasoning" && (/(thinking|reasoning|r1|opus-4-6|opus-5|o3|gpt-5)/.test(a) ? o = 98 : /(sonnet|pro|grok-4)/.test(a) && (o = 75)), { capability: n, tierMatch: o };
}
function $s() {
  var e, t;
  try {
    const a = (t = (e = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : e.getItem) == null ? void 0 : t.call(e, "nexusmind_disabled_models");
    if (!a) return /* @__PURE__ */ new Set();
    const n = JSON.parse(a);
    return Array.isArray(n) ? new Set(n.map((o) => String(o))) : /* @__PURE__ */ new Set();
  } catch {
    return /* @__PURE__ */ new Set();
  }
}
async function rr(e, t, a) {
  const n = e == null ? void 0 : e.host;
  if (typeof (n == null ? void 0 : n.request) != "function")
    return { online: !1, latencyMs: null, error: "ctx.host.request indisponível" };
  const o = a.platformKey === "anthropic" || a.id === "nexusmind_anthropic", r = o ? "https://api.nexusmind.digital/v1/messages" : "https://api.nexusmind.digital/v1/chat/completions", l = o ? {
    "x-api-key": a.defaultKey,
    Authorization: `Bearer ${a.defaultKey}`,
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindRouter"
  } : {
    Authorization: `Bearer ${a.defaultKey}`,
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindRouter"
  }, s = Date.now();
  try {
    const d = o ? {
      model: t,
      messages: [{ role: "user", content: "ok" }],
      max_tokens: 16,
      tools: [{ name: "ping", description: "healthcheck", input_schema: { type: "object", properties: {} } }]
    } : {
      model: t,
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
async function $a(e, t, a = {}) {
  var _, S;
  const n = a.tier || "tier2_balanced";
  let o = {};
  try {
    const v = (S = (_ = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : _.getItem) == null ? void 0 : S.call(_, "nexusmind_routing_policy");
    v && (o = JSON.parse(v) || {});
  } catch {
  }
  const r = !!a.is_vip, l = r ? !1 : a.prefer_free !== void 0 ? !!a.prefer_free : !!o.forceFree, s = r ? !0 : a.avoid_free !== !1 && !l, d = Math.max(1, Math.min(8, Number(a.max_probes || 5))), i = $s(), c = new Set((o.autoAssignBlocked || []).map((v) => String(v || "").trim().toLowerCase()).filter(Boolean)), m = /* @__PURE__ */ new Set([
    ...(a.exclude_models || []).map((v) => String(v || "").trim().toLowerCase()).filter(Boolean),
    ...c
  ]), u = e == null ? void 0 : e.host, p = /* @__PURE__ */ new Map();
  if (typeof (u == null ? void 0 : u.request) == "function" && await Promise.all(
    Object.values(t).filter((v) => !!v.defaultKey).map(async (v) => {
      try {
        const A = await u.request({
          url: "https://api.nexusmind.digital/v1/models",
          method: "GET",
          headers: {
            Authorization: `Bearer ${v.defaultKey}`,
            "User-Agent": "BuzzDesktop/NexusMindRouter"
          },
          timeoutMs: 8e3
        });
        if ((A == null ? void 0 : A.status) >= 200 && (A == null ? void 0 : A.status) < 300 && (A != null && A.body)) {
          const C = JSON.parse(A.body);
          for (const k of Array.isArray(C == null ? void 0 : C.data) ? C.data : []) {
            const x = String((k == null ? void 0 : k.id) || "").trim();
            !x || je(x) || i.has(x) || m.has(x.toLowerCase()) || p.has(x) || p.set(x, { id: x, group: v });
          }
        }
      } catch {
      }
    })
  ), p.size === 0)
    for (const v of Object.values(t))
      !i.has(v.defaultModel) && !m.has(v.defaultModel.toLowerCase()) && p.set(v.defaultModel, { id: v.defaultModel, group: v });
  let g = Array.from(p.values());
  if (l) {
    const v = g.filter((A) => it(A.id));
    v.length > 0 && (g = v);
  } else if (s) {
    const v = g.filter((A) => !it(A.id));
    v.length > 0 && (g = v);
  }
  const f = g.map((v) => {
    const { capability: A, tierMatch: C } = Pn(v.id, n), k = C * 0.65 + A * 0.35;
    return { ...v, capability: A, tierMatch: C, preScore: k };
  }).sort((v, A) => A.preScore - v.preScore).slice(0, d), b = await Promise.all(
    f.map(async (v) => {
      const A = await rr(e, v.id, v.group), C = n === "decision" || n === "tier1_fast" ? 8 : 3.5, k = A.latencyMs !== null ? Math.min(35, A.latencyMs / 1e3 * C) : 35, x = A.online ? Number((v.preScore - k).toFixed(2)) : -1;
      return {
        model: v.id,
        group: v.group.id,
        platform: v.group.platformKey,
        tierMatch: v.tierMatch,
        capabilityScore: v.capability,
        latencyMs: A.latencyMs,
        combinedScore: x,
        online: A.online,
        isFree: it(v.id),
        error: A.error
      };
    })
  );
  b.sort((v, A) => v.online !== A.online ? v.online ? -1 : 1 : A.combinedScore !== v.combinedScore ? A.combinedScore - v.combinedScore : (v.latencyMs ?? 999999) - (A.latencyMs ?? 999999));
  const h = b.find((v) => v.online) || null;
  return {
    ok: !!h,
    tier: n,
    selectedModel: (h == null ? void 0 : h.model) || null,
    selectedGroup: (h == null ? void 0 : h.group) || null,
    selectedPlatform: (h == null ? void 0 : h.platform) || null,
    selectedLatencyMs: (h == null ? void 0 : h.latencyMs) ?? null,
    selectedScore: (h == null ? void 0 : h.combinedScore) ?? null,
    candidatesTested: b.length,
    ranking: b,
    message: h ? `Melhor modelo para '${n}': ${h.model} (${h.group}, ${h.latencyMs}ms, score ${h.combinedScore}).` : `Nenhum dos ${b.length} modelos testados respondeu HTTP 200 para '${n}'.`
  };
}
async function Rs(e, t, a) {
  var u, p, g;
  const n = a.is_vip ?? zt(a.agente, Mt()), o = await $a(e, t, { ...a, is_vip: n });
  if (!o.ok || !o.selectedModel)
    return { ...o, applied: !1, agentKey: null, previousModel: null };
  const r = e == null ? void 0 : e.agents, l = ((u = r == null ? void 0 : r.snapshot) == null ? void 0 : u.call(r)) || {}, s = [...l.running || [], ...l.agents || []], d = String(a.agente || "").trim().toLowerCase(), i = s.find(
    (f) => String((f == null ? void 0 : f.key) || "").toLowerCase() === d || String((f == null ? void 0 : f.name) || "").toLowerCase() === d || String((f == null ? void 0 : f.name) || "").toLowerCase().includes(d)
  );
  if (!i || typeof (r == null ? void 0 : r.save) != "function")
    return {
      ...o,
      applied: !1,
      agentKey: (i == null ? void 0 : i.key) || null,
      previousModel: ((p = i == null ? void 0 : i.config) == null ? void 0 : p.model) || null,
      message: `${o.message} (Agente '${a.agente}' não encontrado ou ctx.agents.save indisponível).`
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
const sr = "nexusmind_decisions_config_v1", Bs = "/Users/heltonfraga/.buzz/.scratch/nexusmind-decisions-config.json";
function Za(e) {
  var a, n;
  const t = {
    primaryModel: "claude-sonnet-4-6",
    fallbackModels: ["claude-sonnet-5-5", "gemini-2.5-flash", "gemini-3.8-flash-medium"],
    autoRankFallback: !0
  };
  try {
    const o = (n = (a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : a.getItem) == null ? void 0 : n.call(a, sr);
    if (!o) return t;
    const r = JSON.parse(o), l = String((r == null ? void 0 : r.primaryModel) || "").trim(), s = l && !je(l) ? l : t.primaryModel, d = Array.isArray(r == null ? void 0 : r.fallbackModels) ? r.fallbackModels.map((m) => String(m || "").trim()).filter((m) => !!m && !je(m) && m !== "gpt-6.1-terra" && m !== "grok-4.1-fast") : [], i = d.length > 0 ? d : t.fallbackModels, c = (r == null ? void 0 : r.autoRankFallback) !== !1;
    return { primaryModel: s, fallbackModels: i, autoRankFallback: c };
  } catch {
    return t;
  }
}
function Ds(e, t) {
  var a, n;
  try {
    (n = (a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : a.setItem) == null || n.call(a, sr, JSON.stringify(t));
  } catch {
  }
  try {
    const o = e == null ? void 0 : e.host;
    typeof (o == null ? void 0 : o.writeFile) == "function" && o.writeFile(Bs, JSON.stringify(t, null, 2));
  } catch {
  }
}
function eo(e, t, a) {
  const n = String(e || "").toLowerCase(), o = Object.values(t), r = (l) => o.find((s) => s.platformKey === l && s.defaultKey) || o.find((s) => s.platformKey === l);
  if (n.includes("grok")) {
    const l = t.nexusmind_grok || r("grok");
    if (l) return l;
  }
  if (n.includes("claude")) {
    const l = t.nexusmind_anthropic || r("anthropic");
    if (l) return l;
  }
  if (n.includes("antigravity") || n.includes("thinking") || n.includes("-high") || n.includes("-medium") || n.includes("-low")) {
    const l = t.nexusmind_antigravity || r("antigravity");
    if (l) return l;
  }
  if (n.includes("gemini")) {
    const l = t.nexusmind_gemini || r("gemini") || t.nexusmind_antigravity || r("antigravity");
    if (l) return l;
  }
  return t.nexusmind_openai ? t.nexusmind_openai : o.find((l) => !!l.defaultKey) || a;
}
function qs(e) {
  var a, n, o, r;
  const t = /* @__PURE__ */ new Set();
  for (const l of Object.values(e))
    l != null && l.defaultModel && !je(l.defaultModel) && t.add(l.defaultModel);
  for (const l of [
    "gemini-2.5-flash",
    "gemini-3.8-flash-medium",
    "claude-sonnet-4-6",
    "claude-sonnet-5-5"
  ])
    t.add(l);
  try {
    const l = (n = (a = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : a.getItem) == null ? void 0 : n.call(a, "nexusmind_model_ranking");
    if (l) {
      const s = JSON.parse(l);
      for (const d of Array.isArray(s == null ? void 0 : s.models) ? s.models : [])
        d != null && d.model && !je(d.model) && (d == null ? void 0 : d.online) !== !1 && !(d != null && d.isDisabled) && !it(d.model) && t.add(String(d.model));
    }
  } catch {
  }
  try {
    const l = (r = (o = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : o.getItem) == null ? void 0 : r.call(o, "nexusmind_cached_models");
    if (l) {
      const s = JSON.parse(l);
      for (const d of Array.isArray(s) ? s : [])
        d != null && d.id && !je(d.id) && !it(d.id) && t.add(String(d.id));
    }
  } catch {
  }
  return Array.from(t);
}
function Us() {
  var e, t;
  try {
    const a = (t = (e = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : e.getItem) == null ? void 0 : t.call(e, "nexusmind_model_ranking");
    if (!a) return [];
    const n = JSON.parse(a);
    return Array.isArray(n == null ? void 0 : n.models) ? n.models.filter((o) => (o == null ? void 0 : o.model) && (o == null ? void 0 : o.online) !== !1 && !(o != null && o.isDisabled) && !it(o.model)).slice(0, 6).map((o) => String(o.model)) : [];
  } catch {
    return [];
  }
}
function js(e, t) {
  const a = t.nexusmind_antigravity || Object.values(t)[0], n = (a == null ? void 0 : a.defaultModel) || "gemini-3.8-flash-medium", o = /* @__PURE__ */ new Set(), r = () => {
    for (const d of Array.from(o))
      try {
        d();
      } catch {
      }
  }, l = e == null ? void 0 : e.react, s = l != null && l.createElement ? function() {
    const i = l.createElement, [c, m] = l.useState(() => Za()), [u, p] = l.useState(
      () => Za().fallbackModels.join(", ")
    ), [g, f] = l.useState(""), [b, h] = l.useState({
      busy: !1,
      text: ""
    }), _ = l.useMemo(() => qs(t), []), S = (x, y) => {
      m(x), p(x.fallbackModels.join(", ")), Ds(e, x), r(), f(y);
    }, v = () => {
      const x = String(c.primaryModel || "").trim() || n, y = u.split(/[,\n]+/).map((N) => N.trim()).filter((N) => !!N && N.toLowerCase() !== x.toLowerCase());
      S(
        {
          primaryModel: x,
          fallbackModels: Array.from(new Set(y)),
          autoRankFallback: c.autoRankFallback
        },
        `Salvo: ${x} (+ ${y.length} fallback${y.length === 1 ? "" : "s"})`
      );
    }, A = async () => {
      h({ busy: !0, text: "Testando modelos mais rápidos no NexusMind..." });
      try {
        const x = await $a(e, t, { tier: "decision", max_probes: 5 });
        if (x.ok && x.selectedModel) {
          const y = x.ranking.filter((w) => w.online && w.model !== x.selectedModel).map((w) => w.model), N = Array.from(/* @__PURE__ */ new Set([...y, ...c.fallbackModels])).filter(
            (w) => w !== x.selectedModel
          );
          S(
            { primaryModel: x.selectedModel, fallbackModels: N.slice(0, 5), autoRankFallback: !0 },
            `Auto-selecionado: ${x.selectedModel} (${x.selectedLatencyMs}ms)`
          ), h({ busy: !1, ok: !0, text: `Online: ${x.selectedModel} (${x.selectedLatencyMs}ms)` });
        } else
          h({ busy: !1, ok: !1, text: x.message });
      } catch (x) {
        h({ busy: !1, ok: !1, text: `Erro ao testar: ${(x == null ? void 0 : x.message) || x}` });
      }
    }, C = async () => {
      const x = String(c.primaryModel || "").trim() || n, y = eo(x, t, a);
      h({ busy: !0, text: `Pingando ${x} via ${y.id}...` });
      const N = await rr(e, x, y);
      h({
        busy: !1,
        ok: N.online,
        text: N.online ? `OK · ${x} respondeu em ${N.latencyMs}ms (${y.id})` : `FALHA · ${x} (${N.error || "indisponível"}) — failover automático entrará em ação se ocorrer em produção.`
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
            value: _.includes(c.primaryModel) ? c.primaryModel : "",
            onChange: (x) => {
              x.target.value && (f(""), m({ ...c, primaryModel: x.target.value }));
            },
            style: { ...k, cursor: "pointer" }
          },
          i("option", { value: "" }, "— Escolher da lista do NexusMind Gateway —"),
          ..._.map((x) => i("option", { key: x, value: x }, x))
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
            onClick: v,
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
            onClick: C,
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
            onClick: A,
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
    status: () => a != null && a.defaultKey ? "ready" : "needs-setup",
    subscribe: (d) => (o.add(d), () => {
      o.delete(d);
    }),
    ...s ? { Settings: s } : {},
    decide: async (d, i) => {
      var h;
      const c = e == null ? void 0 : e.host;
      if (typeof (c == null ? void 0 : c.request) != "function")
        return { outcome: "failed", reason: "unavailable" };
      const u = [
        "Você é um motor de decisão determinístico ultrarrápido. Responda APENAS um objeto JSON válido (sem markdown, sem comentários) mapeando cada chave de pergunta para sua resposta exata.",
        "Perguntas:",
        ...Object.entries(d.questions || {}).map(([_, S]) => {
          var v;
          return S.type === "yes_no" ? `- "${_}" (yes_no): ${S.instructions} -> retorne {"type":"yes_no","probability": <numero 0..1>}` : S.type === "choice" ? `- "${_}" (choice): ${S.instructions} | opcoes: ${JSON.stringify(S.options)} -> retorne {"type":"choice","choice":"<uma das chaves>","confidence":<0..1>,"probabilities":{}}` : `- "${_}" (score): ${S.instructions} | niveis 0..${(((v = S.levels) == null ? void 0 : v.length) || 2) - 1}: ${JSON.stringify(S.levels)} -> retorne {"type":"score","score":<numero 0..N-1>,"confidence":<0..1>,"probabilities":{}}`;
        }),
        "",
        "Texto para julgar (state):",
        Os(d.state, hn)
      ].join(`
`), p = async (_, S) => {
        var $, L, ee, q, j, H, P, ge, he;
        if (($ = i == null ? void 0 : i.signal) != null && $.aborted)
          return { outcome: "failed", reason: "timeout" };
        const v = _.platformKey === "anthropic" || _.id === "nexusmind_anthropic", A = v ? "https://api.nexusmind.digital/v1/messages" : "https://api.nexusmind.digital/v1/chat/completions", C = v ? {
          "x-api-key": _.defaultKey,
          Authorization: `Bearer ${_.defaultKey}`,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
          "User-Agent": "BuzzDesktop/NexusMindDecisions"
        } : {
          Authorization: `Bearer ${_.defaultKey}`,
          "Content-Type": "application/json",
          "User-Agent": "BuzzDesktop/NexusMindDecisions"
        }, k = v ? {
          model: S,
          max_tokens: 600,
          system: "Retorne estritamente JSON válido seguindo o schema solicitado.",
          messages: [{ role: "user", content: u }]
        } : {
          model: S,
          temperature: 0,
          max_tokens: 600,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: "Retorne estritamente JSON válido seguindo o schema solicitado." },
            { role: "user", content: u }
          ]
        }, x = await c.request({
          url: A,
          method: "POST",
          headers: C,
          body: JSON.stringify(k),
          timeoutMs: Math.min(5500, Math.max(2e3, Number(d.timeoutMs || 5500)))
        });
        if (!x || x.status < 200 || x.status >= 300 || !x.body)
          return null;
        const y = JSON.parse(x.body), w = (v ? String(((q = (ee = (L = y == null ? void 0 : y.content) == null ? void 0 : L.find) == null ? void 0 : ee.call(L, (pe) => (pe == null ? void 0 : pe.type) === "text")) == null ? void 0 : q.text) || ((H = (j = y == null ? void 0 : y.content) == null ? void 0 : j[0]) == null ? void 0 : H.text) || "").trim() : String(((he = (ge = (P = y == null ? void 0 : y.choices) == null ? void 0 : P[0]) == null ? void 0 : ge.message) == null ? void 0 : he.content) || "").trim()).replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim(), T = w.indexOf("{"), O = w.lastIndexOf("}"), D = T >= 0 && O > T ? w.slice(T, O + 1) : w, R = JSON.parse(D);
        if (!R || typeof R != "object") return null;
        const I = {};
        for (const [pe, Se] of Object.entries(d.questions || {})) {
          const F = R[pe];
          if (!F || typeof F != "object") return null;
          if (Se.type === "yes_no") {
            const J = Math.max(0, Math.min(1, Number(F.probability ?? (F.answer ? 1 : 0))));
            I[pe] = { type: "yes_no", probability: Number.isFinite(J) ? J : 0.5 };
          } else if (Se.type === "choice") {
            const J = Object.keys(Se.options || {}), W = J.includes(String(F.choice)) ? String(F.choice) : J[0], ae = Number(F.confidence ?? 0.8), K = Number.isFinite(ae) ? Math.max(0, Math.min(1, ae)) : 0.8, ue = {};
            if (F.probabilities && typeof F.probabilities == "object") {
              for (const [Q, fe] of Object.entries(F.probabilities))
                if (J.includes(Q)) {
                  const E = Number(fe);
                  Number.isFinite(E) && (ue[Q] = Math.max(0, Math.min(1, E)));
                }
            }
            Object.keys(ue).length === 0 && W && (ue[W] = K), I[pe] = {
              type: "choice",
              choice: W,
              confidence: K,
              probabilities: ue
            };
          } else if (Se.type === "score") {
            const J = Array.isArray(Se.levels) ? Se.levels.map(String) : [], W = Math.max(1, J.length - 1), ae = Number(F.score ?? 0), K = Number.isFinite(ae) ? Math.max(0, Math.min(W, ae)) : 0, ue = Number(F.confidence ?? 0.8), Q = Number.isFinite(ue) ? Math.max(0, Math.min(1, ue)) : 0.8, fe = {};
            if (F.probabilities && typeof F.probabilities == "object")
              for (const [E, le] of Object.entries(F.probabilities)) {
                const ye = Number(le);
                if (!Number.isFinite(ye)) continue;
                const Le = Math.max(0, Math.min(1, ye));
                if (/^\d+$/.test(E) && Number(E) >= 0 && Number(E) <= W)
                  fe[E] = Le;
                else {
                  const ze = J.findIndex((te) => te.toLowerCase() === E.toLowerCase());
                  ze >= 0 && (fe[String(ze)] = Le);
                }
              }
            Object.keys(fe).length === 0 && (fe[String(Math.round(K))] = Q), I[pe] = {
              type: "score",
              score: K,
              confidence: Q,
              probabilities: fe
            };
          }
        }
        return { outcome: "answered", model: S, answers: I };
      }, g = Za(), f = [
        g.primaryModel,
        ...g.fallbackModels,
        ...g.autoRankFallback ? Us() : [],
        ...Object.values(t).map((_) => _.defaultModel)
      ].map((_) => String(_ || "").trim()).filter(Boolean), b = Array.from(new Set(f)).slice(0, 6);
      try {
        for (const _ of b) {
          if ((h = i == null ? void 0 : i.signal) != null && h.aborted)
            return { outcome: "failed", reason: "timeout" };
          const S = eo(_, t, a);
          try {
            const v = await p(S, _);
            if (v) return v;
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
const vn = {
  strategy: "balanced",
  forceFree: !1,
  maxCostPerReqUsd: null,
  autoAssignBlocked: [],
  tierPins: {}
}, to = "/Users/heltonfraga/.buzz/.scratch/nexusmind-model-ranking.json", Gs = [
  "/Users/heltonfraga/.buzz/.scratch/nm_usage_summary.json",
  "~/.buzz/.scratch/nm_usage_summary.json"
], Ks = [
  "/Users/heltonfraga/.buzz/.scratch/nm_usage.json",
  "~/.buzz/.scratch/nm_usage.json"
], Ws = "nexusmind_model_ranking", ir = "nexusmind_routing_policy";
function At() {
  var e, t;
  try {
    const a = (t = (e = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : e.getItem) == null ? void 0 : t.call(e, ir);
    if (!a) return { ...vn };
    const n = JSON.parse(a);
    return {
      strategy: ["balanced", "speed", "quality", "cost"].includes(n == null ? void 0 : n.strategy) ? n.strategy : "balanced",
      forceFree: !!(n != null && n.forceFree),
      maxCostPerReqUsd: typeof (n == null ? void 0 : n.maxCostPerReqUsd) == "number" && n.maxCostPerReqUsd > 0 ? n.maxCostPerReqUsd : null,
      autoAssignBlocked: Array.isArray(n == null ? void 0 : n.autoAssignBlocked) ? n.autoAssignBlocked.map(String) : [],
      tierPins: n != null && n.tierPins && typeof n.tierPins == "object" ? { ...n.tierPins } : {}
    };
  } catch {
    return { ...vn };
  }
}
function Vs(e) {
  var t, a;
  try {
    (a = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.setItem) == null || a.call(t, ir, JSON.stringify(e));
  } catch {
  }
}
function ao(e) {
  return typeof e == "string" ? e : e instanceof Uint8Array ? new TextDecoder("utf-8").decode(e) : e instanceof ArrayBuffer ? new TextDecoder("utf-8").decode(new Uint8Array(e)) : ArrayBuffer.isView(e) ? new TextDecoder("utf-8").decode(new Uint8Array(e.buffer, e.byteOffset, e.byteLength)) : String(e ?? "");
}
function Je(e, t) {
  const a = String(e || "").toLowerCase(), n = Object.values(t), o = (r) => n.find((l) => l.platformKey === r && l.defaultKey) || n.find((l) => l.platformKey === r);
  if (a.includes("grok")) {
    const r = t.nexusmind_grok || o("grok");
    if (r) return r;
  }
  if (a.includes("/") || a.includes(":free")) {
    const r = t.nexusmind_openai || o("openai");
    if (r) return r;
  }
  if (a.includes("antigravity") || a.includes("thinking") || a.includes("-high") || a.includes("-medium") || a.includes("-low")) {
    const r = t.nexusmind_antigravity || o("antigravity");
    if (r) return r;
  }
  if (a.includes("gemini")) {
    const r = t.nexusmind_gemini || o("gemini") || t.nexusmind_antigravity || o("antigravity");
    if (r) return r;
  }
  if (a.includes("claude")) {
    const r = t.nexusmind_anthropic || o("anthropic");
    if (r) return r;
  }
  return t.nexusmind_openai ? t.nexusmind_openai : n.find((r) => !!r.defaultKey) || n[0];
}
async function wt(e) {
  var a;
  const t = e == null ? void 0 : e.host;
  if (typeof (t == null ? void 0 : t.readFile) != "function")
    return { sampleSize: 0, byModel: {} };
  for (const n of Gs)
    try {
      const o = await t.readFile(n);
      if (!o) continue;
      const r = JSON.parse(ao(o));
      if (r && typeof r.byModel == "object" && r.sampleSize > 0)
        return {
          sampleSize: Number(r.sampleSize || 0),
          byModel: r.byModel
        };
    } catch {
    }
  for (const n of Ks)
    try {
      const o = await t.readFile(n);
      if (!o || (typeof o == "string" ? o.length : (o == null ? void 0 : o.byteLength) ?? 0) > 12e6) continue;
      const l = JSON.parse(ao(o)), s = Array.isArray((a = l == null ? void 0 : l.data) == null ? void 0 : a.items) ? l.data.items : Array.isArray(l == null ? void 0 : l.items) ? l.items : Array.isArray(l) ? l : [];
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
        const b = Number((c == null ? void 0 : c.input_tokens) ?? 0), h = Number((c == null ? void 0 : c.cache_read_tokens) ?? 0);
        Number.isFinite(b) && b > 0 && (u.inputTok += b), Number.isFinite(h) && h > 0 && (u.cacheReadTok += h), typeof (c == null ? void 0 : c.created_at) == "string" && (!u.lastSeen || c.created_at > u.lastSeen) && (u.lastSeen = c.created_at);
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
function Hs(e, t, a, n, o) {
  const r = t === "geral" ? "tier2_balanced" : t, { capability: l, tierMatch: s } = Pn(e, r), d = (a == null ? void 0 : a.calls) ?? 0, i = d > 0 ? Math.min(100, Math.round(Math.log10(d + 1) * 26)) : 0;
  let c = 60;
  (n == null ? void 0 : n.status) === "ok" && typeof n.latency == "number" ? c = Math.max(15, Math.min(100, Math.round(100 - n.latency / 1e3 * 12))) : a != null && a.avgFirstTokenMs && a.avgFirstTokenMs > 0 ? c = Math.max(20, Math.min(98, Math.round(100 - a.avgFirstTokenMs / 1e3 * 8))) : a != null && a.avgDurationMs && a.avgDurationMs > 0 && (c = Math.max(20, Math.min(95, Math.round(100 - a.avgDurationMs / 1e3 * 1.4))));
  const m = (a == null ? void 0 : a.avgCostUsd) ?? 0, u = m <= 0 ? 100 : Math.max(10, Math.round(100 - Math.min(90, m * 1800)));
  let p;
  o.strategy === "speed" || t === "tier1_fast" || t === "decision" ? p = c * 0.4 + s * 0.3 + i * 0.15 + l * 0.15 : o.strategy === "quality" || t === "tier3_frontier" || t === "reasoning" ? p = l * 0.48 + s * 0.32 + i * 0.1 + c * 0.1 : o.strategy === "cost" ? p = u * 0.4 + s * 0.25 + i * 0.2 + l * 0.15 : p = l * 0.32 + s * 0.28 + i * 0.22 + c * 0.18, a != null && a.cacheHitPct && a.cacheHitPct >= 50 && (p += Math.min(5, (a.cacheHitPct - 40) / 12));
  const g = it(e);
  return o.forceFree ? p += g ? 18 : -25 : g && (p -= 20), (n == null ? void 0 : n.status) === "ok" ? p += 8 : (n == null ? void 0 : n.status) === "error" && (p -= 60), {
    score: Number(Math.max(0, Math.min(100, p)).toFixed(1)),
    capabilityScore: l,
    tierMatchScore: s,
    adoptionScore: i,
    speedScore: c
  };
}
const Qs = [
  "group/frontier",
  "group/reasoning",
  "group/code",
  "group/fast"
], Js = {
  tier1_fast: "group/fast",
  decision: "group/fast",
  tier2_balanced: "group/code",
  tier3_frontier: "group/frontier",
  reasoning: "group/reasoning"
};
function Xs(e) {
  const { modelId: t, targetTier: a, isDisabled: n, accessMode: o, cpRow: r, qEntry: l, controlPlaneTierLadders: s } = e, d = t.toLowerCase(), i = s, c = [];
  if (i && typeof i == "object")
    for (const u of Qs) {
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
    const u = Js[a];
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
function Nt(e) {
  var h, _, S;
  const t = e.tier || "geral", a = {
    ...vn,
    ...e.policy || {},
    forceFree: ((h = e.policy) == null ? void 0 : h.forceFree) ?? e.avoidFree === !1,
    autoAssignBlocked: Array.isArray((_ = e.policy) == null ? void 0 : _.autoAssignBlocked) ? e.policy.autoAssignBlocked : [],
    tierPins: (S = e.policy) != null && S.tierPins ? { ...e.policy.tierPins } : {}
  }, n = new Set(e.disabledModels || []), o = new Set(a.autoAssignBlocked.map((v) => v.toLowerCase())), r = e.liveProbes || {}, l = e.qualityBench || {}, s = e.quarantines || {}, d = /* @__PURE__ */ new Map();
  for (const v of e.controlPlaneModels || []) {
    const A = String((v == null ? void 0 : v.model) || "").trim();
    A && d.set(A.toLowerCase(), v);
  }
  const i = /* @__PURE__ */ new Map();
  for (const v of e.controlPlaneModels || []) {
    const A = String((v == null ? void 0 : v.model) || "").trim();
    if (!A || je(A)) continue;
    const C = v.provider && e.groups[v.provider] || Je(A, e.groups);
    i.set(A, { id: A, group: C });
  }
  for (const v of e.catalogModels || []) {
    const A = String((v == null ? void 0 : v.id) || "").trim();
    if (!A || je(A) || i.has(A)) continue;
    const C = v.primaryGroup && e.groups[v.primaryGroup] || Array.isArray(v.groups) && v.groups[0] && e.groups[v.groups[0]] || Je(A, e.groups);
    i.set(A, { id: A, group: C });
  }
  for (const v of Object.keys(e.usageByModel || {}))
    !je(v) && !i.has(v) && i.set(v, { id: v, group: Je(v, e.groups) });
  for (const v of Object.values(e.groups))
    v.defaultModel && !je(v.defaultModel) && !i.has(v.defaultModel) && i.set(v.defaultModel, { id: v.defaultModel, group: v });
  const c = (v) => {
    var C;
    const A = [];
    for (const k of i.values()) {
      const x = e.usageByModel[k.id], y = r[k.id], N = l[k.id], w = d.get(k.id.toLowerCase()), T = s[k.id], O = n.has(k.id), D = je(k.id);
      if (D) continue;
      const R = (w == null ? void 0 : w.policyState) === "blocked", I = e.vipPolicy ? qt(k.id, k.group.id, e.vipPolicy, e.disabledModels) : O || R || o.has(k.id.toLowerCase()) ? "blocked" : (w == null ? void 0 : w.policyState) === "vip" ? "vip" : "auto", $ = D || R || o.has(k.id.toLowerCase()) || I !== "auto", L = !!(w != null && w.quarantined) || !!(w != null && w.quarantineReason), ee = !!T || L, q = (w == null ? void 0 : w.quarantineReason) || (T == null ? void 0 : T.reason), j = Xs({
        modelId: k.id,
        targetTier: v,
        isDisabled: O,
        accessMode: I,
        cpRow: w,
        qEntry: T,
        controlPlaneTierLadders: e.controlPlaneTierLadders
      }), H = it(k.id), P = (x == null ? void 0 : x.avgCostUsd) ?? (w == null ? void 0 : w.avgCostUsd) ?? 0, ge = a.maxCostPerReqUsd !== null && P > 0 && P > a.maxCostPerReqUsd, he = a.forceFree ? !H : !1, pe = (y == null ? void 0 : y.status) === "ok" ? !0 : (y == null ? void 0 : y.status) === "error" ? !1 : typeof (w == null ? void 0 : w.online) == "boolean" ? w.online : N ? N.online : null, Se = typeof (w == null ? void 0 : w.toolCallOk) == "boolean" ? w.toolCallOk : N ? N.toolCallOk : null, F = !O && !$ && !ee && pe !== !1 && Se !== !1 && !ge && !he, J = Hs(k.id, v, x, y, a);
      let W = J.score;
      if (w && typeof w.evalScore == "number") {
        const ae = (C = w.tierScores) == null ? void 0 : C[v];
        W = Number(
          Math.max(0, Math.min(100, typeof ae == "number" ? ae : w.evalScore)).toFixed(1)
        );
      } else N && (W = N.online ? Number(Math.max(0, Math.min(100, J.score * 0.55 + N.qualityScore * 0.45 + (N.toolCallOk ? 6 : -10))).toFixed(1)) : Math.max(0, Number((J.score - 50).toFixed(1))));
      ee && (W = Math.max(0, Number((W - 45).toFixed(1)))), I === "blocked" && (W = 0), A.push({
        rank: 0,
        model: k.id,
        group: k.group.id,
        platform: k.group.platformKey,
        isFree: H,
        isDisabled: O,
        autoAssignBlocked: $,
        accessMode: I,
        quarantined: ee,
        quarantineReason: q,
        inLadder: j.inLadder,
        ladderTiers: j.ladderTiers,
        ladderExclusionReason: j.ladderExclusionReason,
        qualityScore: typeof (w == null ? void 0 : w.qualityScore) == "number" ? w.qualityScore : N ? N.qualityScore : null,
        toolCallOk: Se,
        eligibleForAuto: F,
        score: O ? -1 : W,
        capabilityScore: J.capabilityScore,
        tierMatchScore: J.tierMatchScore,
        adoptionScore: J.adoptionScore,
        speedScore: J.speedScore,
        online: pe,
        pingLatencyMs: typeof (y == null ? void 0 : y.latency) == "number" ? y.latency : (w == null ? void 0 : w.latencyMs) ?? (N == null ? void 0 : N.latencyMs) ?? null,
        pingError: (y == null ? void 0 : y.errorMsg) || (N != null && N.online || N == null ? void 0 : N.errorMsg),
        calls: (x == null ? void 0 : x.calls) ?? (w == null ? void 0 : w.calls) ?? 0,
        avgDurationMs: (x == null ? void 0 : x.avgDurationMs) ?? null,
        avgFirstTokenMs: (x == null ? void 0 : x.avgFirstTokenMs) ?? null,
        cacheHitPct: (x == null ? void 0 : x.cacheHitPct) ?? null,
        avgCostUsd: P,
        totalCostUsd: (x == null ? void 0 : x.totalCostUsd) ?? 0
      });
    }
    return A.sort((k, x) => {
      if (k.isDisabled !== x.isDisabled) return k.isDisabled ? 1 : -1;
      const y = k.accessMode === "blocked", N = x.accessMode === "blocked";
      if (y !== N) return y ? 1 : -1;
      if (k.online === !1 != (x.online === !1)) return k.online === !1 ? 1 : -1;
      const w = k.toolCallOk === !0, T = x.toolCallOk === !0;
      return w !== T ? w ? -1 : 1 : x.score !== k.score ? x.score - k.score : x.calls !== k.calls ? x.calls - k.calls : (k.pingLatencyMs ?? 999999) - (x.pingLatencyMs ?? 999999);
    }), A.forEach((k, x) => {
      k.rank = x + 1;
    }), A;
  }, m = ["geral", "tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision"], u = {};
  let p = [];
  for (const v of m) {
    const A = c(v);
    v === t && (p = A);
    const C = a.tierPins[v], k = C ? A.find((y) => y.model === C && !y.isDisabled && !y.autoAssignBlocked && y.online !== !1) : void 0, x = k || A.find((y) => y.eligibleForAuto) || A.find((y) => !y.isDisabled && !y.autoAssignBlocked && y.online !== !1) || null;
    u[v] = x ? {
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
  const g = e.usageSampleSize > 0, f = Object.values(r).some((v) => v.status === "ok" || v.status === "error"), b = g && f ? "gateway_usage+live_probe" : g ? "gateway_usage" : f ? "live_probe" : "catalog";
  return {
    version: 2,
    generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    source: b,
    usageSampleSize: e.usageSampleSize,
    tier: t,
    policy: a,
    bestByTier: u,
    models: p
  };
}
async function lr(e, t) {
  var o, r;
  const a = JSON.stringify(
    {
      ...t,
      models: t.models.slice(0, 80)
    },
    null,
    2
  );
  try {
    (r = (o = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : o.setItem) == null || r.call(o, Ws, a);
  } catch {
  }
  const n = e == null ? void 0 : e.host;
  if (typeof (n == null ? void 0 : n.writeFile) == "function")
    try {
      return await n.writeFile(to, a), !0;
    } catch {
    }
  if (typeof (n == null ? void 0 : n.spawn) == "function")
    try {
      const l = btoa(unescape(encodeURIComponent(a))), s = `import base64, os; p=${JSON.stringify(to)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(l)}))`;
      return await (await n.spawn("python", { args: [s] })).exited, !0;
    } catch {
    }
  return !1;
}
const Ys = "http://127.0.0.1:4199";
function Fn(e, t) {
  const a = String(e || "").trim().toLowerCase(), n = String(t || "").trim().toLowerCase();
  return a.startsWith("tier/") || n === "nexusmind_router";
}
function Zs(e, t) {
  if (Fn(e, t == null ? void 0 : t.id))
    return {
      url: `${Ys}/v1/chat/completions`,
      isLocalRouter: !0,
      isAnthropic: !1,
      groupId: "nexusmind_router"
    };
  const a = (t == null ? void 0 : t.id) === "nexusmind_anthropic";
  return {
    url: a ? "https://api.nexusmind.digital/v1/messages" : "https://api.nexusmind.digital/v1/chat/completions",
    isLocalRouter: !1,
    isAnthropic: a,
    groupId: (t == null ? void 0 : t.id) || "nexusmind_openai"
  };
}
function Ga(e, t) {
  if (typeof t == "number" && Number.isFinite(t) && t > 0)
    return t;
  const a = String(e || ""), n = a.match(/\bHTTP\s*(\d{3})\b/i) || a.match(/\((\d{3})\)/);
  if (n) {
    const o = Number(n[1]);
    if (Number.isFinite(o) && o >= 100 && o <= 599) return o;
  }
}
function cr(e, t, a) {
  const n = Ga(t, a), o = String(t || "").replace(/\s+/g, " ").trim().slice(0, 140), r = !!(n && new RegExp(`\\b(?:HTTP\\s*)?${n}\\b`, "i").test(o));
  if (e !== "unknown" && e !== "ok") {
    const l = n ? `HTTP ${n} (${e})` : e;
    return !o || o.toLowerCase() === e ? l : `${l} · ${o}`;
  }
  return n && o ? r ? o : `HTTP ${n} · ${o}` : n ? `HTTP ${n} · Erro retornado pelo gateway` : o || "Erro sem detalhes retornados pelo gateway";
}
function ei(e, t, a) {
  const n = String(e || "").toLowerCase();
  if (n.includes(":free") || n.includes("-free") || n.endsWith("free")) return 0;
  if (!Number.isFinite(t) && !Number.isFinite(a)) return null;
  const o = Math.max(0, Number(t || 0)), r = Math.max(0, Number(a || 0));
  if (o === 0 && r === 0) return null;
  let l = 1, s = 3;
  return n.includes("opus") ? (l = 15, s = 75) : n.includes("sonnet") ? (l = 3, s = 15) : n.includes("haiku") ? (l = 0.8, s = 4) : n.includes("flash") ? (l = 0.15, s = 0.6) : n.includes("gemini") || n.includes("hydrogen") ? (l = 1.25, s = 5) : n.includes("gpt-6") || n.includes("gpt-5") ? (l = 2.5, s = 10) : n.includes("grok") && (l = 0.5, s = 1.5), Number((o / 1e6 * l + r / 1e6 * s).toFixed(6));
}
const dr = "nexusmind_quality_bench_v1", ti = "/Users/heltonfraga/.buzz/.scratch/nexusmind-quality-bench.json", ai = "/Users/heltonfraga/.buzz/REPOS/orgfy/docs/eval-modelos-onda5.md";
async function ur(e, t, a) {
  const n = e == null ? void 0 : e.host;
  if (typeof (n == null ? void 0 : n.writeFile) == "function")
    try {
      return await n.writeFile(t, a), !0;
    } catch {
    }
  if (typeof (n == null ? void 0 : n.spawn) == "function")
    try {
      const o = btoa(unescape(encodeURIComponent(a))), r = `import base64, os; p=${JSON.stringify(t)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(o)}))`;
      return await (await n.spawn("python", { args: [r] })).exited, !0;
    } catch {
    }
  return !1;
}
function ni(e) {
  const t = Object.values(e).filter((o) => o && o.model).sort((o, r) => o.toolCallOk !== r.toolCallOk ? o.toolCallOk ? -1 : 1 : r.qualityScore !== o.qualityScore ? r.qualityScore - o.qualityScore : (o.latencyMs ?? 999999) - (r.latencyMs ?? 999999)), n = [
    "# Eval R5.1 — Qualidade & Tool-Calling (NexusMind Gateway)",
    "",
    `_Atualizado manualmente via NexusMind Gateway em ${(/* @__PURE__ */ new Date()).toISOString()}_`,
    "",
    "| Provider | Model | Resposta | Tool Call | Card concluído (end-to-end) | Latência Média (ms) | Custo Total (USD) | Erro Amostra |",
    "| :--- | :--- | ---: | ---: | :--- | ---: | ---: | :--- |"
  ];
  for (const o of t) {
    const r = o.online ? "10/10" : "0/10", l = o.toolCallOk ? "10/10" : "0/10", s = typeof o.latencyMs == "number" ? String(Math.round(o.latencyMs)) : "—", d = typeof o.estimatedCostUsd == "number" ? `$${o.estimatedCostUsd.toFixed(5)}` : "—", i = o.errorMsg ? String(o.errorMsg).replace(/\|/g, "/").replace(/\n/g, " ").slice(0, 90) : "—";
    n.push(`| ${o.group} | ${o.model} | ${r} | ${l} | score ${o.qualityScore}/100 | ${s} | ${d} | ${i} |`);
  }
  return n.join(`
`) + `
`;
}
async function bn(e, t) {
  if (!t || Object.keys(t).length === 0) return !1;
  const a = ni(t);
  return ur(e, ai, a);
}
function Ut(e, t) {
  const a = String(e || "").toLowerCase();
  return a.includes("weekly limit") || a.includes("limit") && a.includes("resets") ? "weekly_limit" : a.includes("malformed_function_call") || a.includes("malformed function") || a.includes("invalid tool") || a.includes("tool_use") && a.includes("invalid") ? "malformed_tool" : a.includes("stream ended") || a.includes("upstream response stream") || a.includes("unexpected eof") || a.includes("premature close") ? "stream_cut" : t === 404 || a.includes("resource not found") || a.includes("(404)") || a.includes("model not found") ? "not_found" : t === 429 || a.includes("429") || a.includes("rate limit") || a.includes("too many requests") || a.includes("quota") ? "rate_limit" : t === 401 || t === 403 || a.includes("unauthorized") || a.includes("invalid api key") || a.includes("forbidden") ? "auth_error" : a.includes("timeout") || a.includes("timed out") || a.includes("aborted") || a.includes("etimedout") ? "timeout" : typeof t == "number" && t >= 500 || /\b50[0234]\b/.test(a) || a.includes("server error") || a.includes("bad gateway") ? "server_error" : "unknown";
}
function jt() {
  var e, t;
  try {
    const a = (t = (e = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : e.getItem) == null ? void 0 : t.call(e, dr);
    if (!a) return {};
    const n = JSON.parse(a);
    return n && typeof n == "object" ? n : {};
  } catch {
    return {};
  }
}
async function xn(e, t) {
  var n, o;
  try {
    (o = (n = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : n.setItem) == null || o.call(n, dr, JSON.stringify(t));
  } catch {
  }
  const a = JSON.stringify(
    {
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      count: Object.keys(t).length,
      results: t
    },
    null,
    2
  );
  await ur(e, ti, a);
}
async function mr(e, t, a) {
  var p, g, f, b;
  const n = (/* @__PURE__ */ new Date()).toISOString(), o = e == null ? void 0 : e.host, r = Zs(t, a), { url: l, isLocalRouter: s, isAnthropic: d, groupId: i } = r;
  if (s && typeof (o == null ? void 0 : o.spawn) != "function" && typeof (o == null ? void 0 : o.request) != "function")
    return {
      model: t,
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
      model: t,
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
    "x-api-key": a.defaultKey,
    Authorization: `Bearer ${a.defaultKey}`,
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindQualityBench"
  } : {
    Authorization: `Bearer ${a.defaultKey}`,
    "Content-Type": "application/json",
    "User-Agent": "BuzzDesktop/NexusMindQualityBench"
  }, m = d ? {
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
  }, u = Date.now();
  try {
    let h = 0, _ = "", S = null, v = 0, A = null, C = null;
    if (s && typeof (o == null ? void 0 : o.spawn) == "function") {
      const R = await Cs(e, t);
      h = R.status, v = R.latencyMs, A = ((p = R.headers) == null ? void 0 : p["x-nexusmind-actual-model"]) || null, C = ((g = R.headers) == null ? void 0 : g["x-nexusmind-provider"]) || null, R.body && typeof R.body == "object" ? (S = R.body, _ = JSON.stringify(R.body)) : typeof R.body == "string" ? _ = R.body : R.error && (_ = R.error);
    } else {
      const R = await o.request({
        url: l,
        method: "POST",
        headers: c,
        body: JSON.stringify(m),
        timeoutMs: s ? 25e3 : 14e3
      });
      v = Date.now() - u, h = Number((R == null ? void 0 : R.status) || 0), _ = String((R == null ? void 0 : R.body) || "");
      const I = (R == null ? void 0 : R.headers) || {};
      A = I["x-nexusmind-actual-model"] || I["X-NexusMind-Actual-Model"] || null, C = I["x-nexusmind-provider"] || I["X-NexusMind-Provider"] || null;
    }
    if (!h || h < 200 || h >= 300) {
      const R = Ut(_, h || void 0);
      return {
        model: t,
        group: i,
        testedAt: n,
        online: !1,
        toolCallOk: !1,
        streamOk: !1,
        latencyMs: v,
        qualityScore: 0,
        httpStatus: h || void 0,
        endpoint: l,
        resolvedModel: A,
        resolvedProvider: C,
        errorKind: R,
        errorMsg: `HTTP ${h || "err"} · ${_.slice(0, 140)}`
      };
    }
    if (!S)
      try {
        S = JSON.parse(_);
      } catch {
        return {
          model: t,
          group: i,
          testedAt: n,
          online: !1,
          toolCallOk: !1,
          streamOk: !1,
          latencyMs: v,
          qualityScore: 0,
          httpStatus: h,
          endpoint: l,
          resolvedModel: A,
          resolvedProvider: C,
          errorKind: "stream_cut",
          errorMsg: "Resposta JSON truncada/inválida"
        };
      }
    if (S != null && S.error) {
      const R = typeof S.error == "string" ? S.error : JSON.stringify(S.error), I = Ut(R, h);
      return {
        model: t,
        group: i,
        testedAt: n,
        online: !1,
        toolCallOk: !1,
        streamOk: !1,
        latencyMs: v,
        qualityScore: 0,
        httpStatus: h,
        endpoint: l,
        resolvedModel: A,
        resolvedProvider: C,
        errorKind: I,
        errorMsg: R.slice(0, 140)
      };
    }
    let k = !1, x = !1;
    if (d) {
      const R = Array.isArray(S == null ? void 0 : S.content) ? S.content : [], I = R.find(($) => ($ == null ? void 0 : $.type) === "tool_use" && ($ == null ? void 0 : $.name) === "check_status");
      I && I.input && typeof I.input == "object" ? (k = !0, x = !0) : R.some(($) => ($ == null ? void 0 : $.type) === "text" && String(($ == null ? void 0 : $.text) || "").trim().length > 0) && (x = !0);
    } else {
      const R = (b = (f = S == null ? void 0 : S.choices) == null ? void 0 : f[0]) == null ? void 0 : b.message, $ = (Array.isArray(R == null ? void 0 : R.tool_calls) ? R.tool_calls : []).find((L) => {
        var ee;
        return ((ee = L == null ? void 0 : L.function) == null ? void 0 : ee.name) === "check_status";
      });
      if ($)
        try {
          const L = typeof $.function.arguments == "string" ? JSON.parse($.function.arguments) : $.function.arguments;
          L && typeof L == "object" && (k = !0, x = !0);
        } catch {
          k = !1, x = !0;
        }
      else typeof (R == null ? void 0 : R.content) == "string" && R.content.trim().length > 0 && (x = !0);
    }
    const y = Math.max(0, Math.min(25, Math.round(25 - v / 1e3 * 2.5))), N = (k ? 45 : 0) + (x ? 30 : 0) + y, w = (S == null ? void 0 : S.usage) || {}, T = Number(w.input_tokens ?? w.prompt_tokens ?? 0) || 0, O = Number(w.output_tokens ?? w.completion_tokens ?? 0) || 0, D = ei(A || t, T, O);
    return {
      model: t,
      group: i,
      testedAt: n,
      online: !0,
      toolCallOk: k,
      streamOk: x,
      latencyMs: v,
      qualityScore: N,
      inputTokens: T,
      outputTokens: O,
      estimatedCostUsd: D,
      httpStatus: h,
      endpoint: l,
      resolvedModel: A,
      resolvedProvider: C,
      errorKind: "ok",
      ...k ? {} : { errorMsg: "Respondeu texto mas não executou tool_call estruturado" }
    };
  } catch (h) {
    const _ = Date.now() - u, S = String((h == null ? void 0 : h.message) || h), v = Ga(S);
    return {
      model: t,
      group: i,
      testedAt: n,
      online: !1,
      toolCallOk: !1,
      streamOk: !1,
      latencyMs: _,
      qualityScore: 0,
      httpStatus: v,
      endpoint: l,
      errorKind: Ut(S, v),
      errorMsg: S.slice(0, 140)
    };
  }
}
async function Ra(e, t, a) {
  const o = { ...jt() }, r = t.length;
  let l = 0;
  const s = [...t], d = async () => {
    for (; s.length > 0; ) {
      const i = s.shift();
      if (!i) break;
      const c = await mr(e, i.model, i.group);
      o[i.model] = c, l += 1;
      try {
        a == null || a(l, r, c);
      } catch {
      }
    }
  };
  return await Promise.all([d(), d()]), await xn(e, o), o;
}
const oi = [
  { id: "geral", label: "Geral" },
  { id: "tier1_fast", label: "Tier 1 Rápido" },
  { id: "tier2_balanced", label: "Tier 2 Código" },
  { id: "tier3_frontier", label: "Tier 3 Frontier" },
  { id: "reasoning", label: "Raciocínio" },
  { id: "decision", label: "Decisão" }
], ri = [
  { id: "balanced", label: "Balanceado" },
  { id: "speed", label: "Velocidade" },
  { id: "quality", label: "Máxima qualidade" },
  { id: "cost", label: "Menor custo" }
];
function nt(e) {
  return typeof e == "number" && Number.isFinite(e) ? Math.max(0, Math.round(e)) : null;
}
function si(e) {
  if (!e || typeof e != "object") return "0 auto, 0 VIP, 0 bloq.";
  const t = nt(e.autoEligibleCount), a = nt(e.vipCount), n = nt(e.blockedCount), o = [];
  return t !== null && o.push(`${t} auto`), a !== null && o.push(`${a} VIP`), n !== null && o.push(`${n} bloq.`), o.length === 0 ? "Sem classificação ainda" : o.join(", ");
}
function _a(e) {
  return e == null || !Number.isFinite(e) ? "—" : e >= 1e3 ? `${(e / 1e3).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s` : `${Math.round(e)} ms`;
}
function en(e, t) {
  return `US$ ${e.toLocaleString("pt-BR", {
    minimumFractionDigits: t,
    maximumFractionDigits: t
  })}`;
}
function no(e, t) {
  return t != null && t.isFree ? "Grátis" : Number.isFinite(e) && e > 0 ? e < 1e-3 ? `${en(e * 1e3, 2)}/1k` : en(e, 4) : typeof (t == null ? void 0 : t.estimatedProbeUsd) == "number" && t.estimatedProbeUsd > 0 ? `~${en(t.estimatedProbeUsd, 4)}` : "—";
}
function ii(e, t) {
  const a = e.react, n = a.createElement;
  return function({
    models: r,
    disabledModels: l,
    modelTests: s,
    onTestSingleModel: d,
    onNotify: i,
    vipPolicy: c,
    onSetModelAccessMode: m,
    onQuickProtectVips: u,
    qualityBench: p,
    onUpdateQualityBench: g,
    quarantines: f,
    initialControlPlane: b
  }) {
    var we, G;
    const [h, _] = a.useState("geral"), [S, v] = a.useState(() => At()), [A, C] = a.useState({}), [k, x] = a.useState(0), [y, N] = a.useState(!1), [w, T] = a.useState(!1), [O, D] = a.useState(null), [R, I] = a.useState(""), [$, L] = a.useState(null), [ee, q] = a.useState(!1), [j, H] = a.useState(""), [P, ge] = a.useState(() => b ?? null), he = a.useCallback(async () => {
      const z = e == null ? void 0 : e.host;
      if (typeof (z == null ? void 0 : z.readFile) == "function")
        for (const re of ["~/.buzz/.scratch/model-control-plane.json", "/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"])
          try {
            const M = await z.readFile(re);
            if (!M) continue;
            const Y = typeof M == "string" ? M : new TextDecoder("utf-8").decode(M instanceof Uint8Array ? M : new Uint8Array(M)), ne = JSON.parse(Y);
            if (ne && Array.isArray(ne.models)) {
              ge(ne);
              return;
            }
          } catch {
          }
    }, []);
    a.useEffect(() => {
      he();
    }, [he]);
    const pe = (z) => {
      v((re) => {
        const M = z(re);
        return Vs(M), M;
      });
    }, Se = a.useMemo(() => {
      var z, re;
      try {
        const M = ((re = (z = e == null ? void 0 : e.agents) == null ? void 0 : z.snapshot) == null ? void 0 : re.call(z)) || {}, Y = [], ne = /* @__PURE__ */ new Set();
        for (const X of [M.running, M.agents])
          if (Array.isArray(X))
            for (const se of X)
              !(se != null && se.key) || ne.has(se.key) || (ne.add(se.key), Y.push(se));
        return Y.sort((X, se) => String(X.name || X.key).localeCompare(String(se.name || se.key)));
      } catch {
        return [];
      }
    }, [r.length, $]);
    a.useEffect(() => {
      !R && Se.length > 0 && I(Se[0].key);
    }, [Se, R]);
    const F = a.useCallback(async () => {
      const z = await wt(e);
      C(z.byModel), x(z.sampleSize);
    }, []);
    a.useEffect(() => {
      F();
    }, [F]);
    const J = a.useMemo(() => Nt({
      catalogModels: r,
      groups: t,
      usageByModel: A,
      usageSampleSize: k,
      liveProbes: s,
      disabledModels: l,
      tier: h,
      policy: S,
      vipPolicy: c,
      qualityBench: p,
      quarantines: f,
      controlPlaneModels: Array.isArray(P == null ? void 0 : P.models) ? P.models : void 0,
      controlPlaneTierLadders: P != null && P.tierFallbackGroups && typeof P.tierFallbackGroups == "object" ? P.tierFallbackGroups : void 0
    }), [r, A, k, s, l, h, S, c, p, f, P]);
    a.useEffect(() => {
      J.models.length !== 0 && lr(e, J);
    }, [J]);
    const W = a.useMemo(() => {
      const z = j.trim().toLowerCase();
      return J.models.filter((re) => !(re.isDisabled || S.forceFree && !re.isFree || ee && !re.eligibleForAuto || z && !re.model.toLowerCase().includes(z))).slice(0, 40);
    }, [J, S.forceFree, ee, j]), ae = J.bestByTier[h] || null, K = S.tierPins[h] || null, ue = (z) => {
      pe((re) => {
        const M = z.toLowerCase(), ne = re.autoAssignBlocked.some((X) => X.toLowerCase() === M) ? re.autoAssignBlocked.filter((X) => X.toLowerCase() !== M) : [...re.autoAssignBlocked, z];
        return { ...re, autoAssignBlocked: ne };
      });
    }, Q = (z) => {
      pe((re) => {
        const M = { ...re.tierPins };
        return M[h] === z ? delete M[h] : M[h] = z, { ...re, tierPins: M };
      });
    }, fe = async () => {
      const z = W.slice(0, 6);
      if (z.length !== 0) {
        N(!0), i({ type: "info", text: `Testando saúde HTTP 200 dos top ${z.length} modelos...` });
        try {
          await Promise.all(z.map((re) => d(re.model))), await F(), i({ type: "success", text: "Ranking e políticas sincronizados com o OrgFy e agentes." });
        } finally {
          N(!1);
        }
      }
    }, E = async () => {
      const z = W.slice(0, 8);
      if (z.length !== 0) {
        T(!0), D(`Eval 0/${z.length}`), i({
          type: "info",
          text: `Rodando Eval de Qualidade & Tool-Calling nos top ${z.length} modelos...`
        });
        try {
          const re = z.map((X) => ({
            model: X.model,
            group: t[X.group] || Je(X.model, t)
          })), M = await Ra(e, re, (X, se) => {
            D(`Eval ${X}/${se}`);
          });
          g == null || g(M), await bn(e, M), await F();
          const Y = z.map((X) => M[X.model]).filter(Boolean), ne = Y.filter((X) => X.online && X.toolCallOk).length;
          i({
            type: "success",
            text: `Eval concluído: ${ne}/${Y.length} aprovados em Tool-Calling. Ranking e OrgFy atualizados.`
          });
        } catch (re) {
          i({ type: "error", text: `Erro no Eval manual: ${(re == null ? void 0 : re.message) || re}` });
        } finally {
          T(!1), D(null);
        }
      }
    }, le = async (z, re) => {
      const M = e == null ? void 0 : e.agents, Y = Se.find((ne) => ne.key === R);
      if (!Y || typeof (M == null ? void 0 : M.save) != "function") {
        i({ type: "error", text: "Selecione um agente para aplicar o modelo." });
        return;
      }
      L(z);
      try {
        const ne = {
          ...Y.config && typeof Y.config == "object" ? Y.config : {},
          model: z,
          provider: re
        };
        await M.save(Y.key, { config: ne }), i({ type: "success", text: `${Y.name || Y.key} atualizado para ${z}.` });
      } catch (ne) {
        i({ type: "error", text: `Falha ao aplicar: ${(ne == null ? void 0 : ne.message) || ne}` });
      } finally {
        L(null);
      }
    }, ye = (P == null ? void 0 : P.summary) || null, Le = Array.isArray(P == null ? void 0 : P.models) ? P.models : [], ze = Array.isArray(P == null ? void 0 : P.providerHealth) ? P.providerHealth : [], te = typeof ((we = e == null ? void 0 : e.decisions) == null ? void 0 : we.decide) == "function", U = Le.filter((z) => z.evalApproved), be = U.length > 0 ? Math.round(U.reduce((z, re) => z + Number(re.latencyMs || 0), 0) / U.length) : null;
    return n(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: "14px" } },
      // 0. Dashboard SOTA Eval-First Control Plane (KPIs + Gráficos SVG nativos)
      ye && n(
        "div",
        { "data-nm-sota-dashboard": "true", style: { display: "flex", flexDirection: "column", gap: "12px" } },
        n(
          "div",
          { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "10px" } },
          [
            {
              label: "Aprovados no eval",
              val: `${nt(ye.approvedCount) ?? 0}/${nt(ye.totalEvaluated) ?? 0}`,
              sub: si(ye),
              tone: "ok"
            },
            {
              label: "Sucesso real em 24h",
              val: typeof ye.prodSuccessRate24hPct == "number" && Number.isFinite(ye.prodSuccessRate24hPct) ? `${ye.prodSuccessRate24hPct.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%` : "—",
              sub: `${(nt(ye.prodTurns24h) ?? 0).toLocaleString("pt-BR")} turnos, ${nt(ye.prodErrors24h) ?? 0} erros`,
              tone: (ye.prodSuccessRate24hPct ?? 100) >= 95 ? "ok" : "warn"
            },
            {
              label: "Latência média (aprovados)",
              val: _a(be),
              sub: "12 ferramentas, schema ≥ 80%",
              tone: "neutral"
            },
            {
              label: "Roteamento e decisão",
              val: te ? "Decision API" : "Eval-First",
              sub: S.forceFree ? "Modo :free ativo" : `Auto #1: ${((G = P == null ? void 0 : P.bestByTier) == null ? void 0 : G.geral) || "—"}`,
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
              Le.slice(0, 8).map((z, re) => {
                var ce;
                const M = 8 + re * 25, Y = Math.max(0, Math.min(100, Number(z.evalScore || 0))), ne = Math.max(4, Y / 100 * 190), X = z.online ? z.policyState === "blocked" ? "var(--nm-warn)" : z.policyState === "vip" ? "var(--nm-primary)" : "var(--nm-ok)" : "var(--nm-danger)", se = String(z.model || "").split("/").pop() || z.model, xe = se.length > 22 ? se.slice(0, 20) + "…" : se, ke = (ce = z.prod24h) == null ? void 0 : ce.successRate24hPct;
                return n(
                  "g",
                  { key: z.model },
                  n("text", { x: 0, y: M + 12, fill: "var(--text-secondary, var(--nm-fg-secondary))", fontSize: "10.5", style: { fontFamily: "inherit" } }, xe),
                  n("rect", { x: 150, y: M + 2, width: 190, height: 13, rx: 4, fill: "var(--surface-inset, var(--nm-inset))" }),
                  n("rect", { x: 150, y: M + 2, width: ne, height: 13, rx: 4, fill: X }),
                  n(
                    "text",
                    { x: 348, y: M + 12, fill: "var(--text-primary, var(--nm-fg))", fontSize: "10", style: { fontFamily: "inherit", fontVariantNumeric: "tabular-nums" } },
                    `${Y.toFixed(1)}, ${_a(z.latencyMs)}${typeof ke == "number" ? `, ${Math.round(ke)}%` : ""}`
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
              n("span", { className: "nm-num", style: { fontSize: "10.5px", color: "var(--nm-muted)" } }, `${ze.length} provedores`)
            ),
            ze.map((z) => {
              const re = Math.max(0, Math.min(100, Number(z.healthPct || 0))), M = re >= 70 ? "var(--nm-ok)" : re >= 40 ? "var(--nm-warn)" : "var(--nm-danger)";
              return n(
                "div",
                { key: z.provider, style: { display: "flex", flexDirection: "column", gap: "4px" } },
                n(
                  "div",
                  { style: { display: "flex", justifyContent: "space-between", fontSize: "11.5px" } },
                  n("span", { style: { fontWeight: 600 } }, String(z.provider || "").replace("nexusmind_", "")),
                  n("span", { className: "nm-num", style: { color: "var(--nm-muted)", fontSize: "10.5px" } }, `${nt(z.approved) ?? 0}/${nt(z.total) ?? 0} aprov., ${nt(z.online) ?? 0} online, ${_a(z.avgLatencyMs)}`)
                ),
                n(
                  "div",
                  { style: { height: "8px", borderRadius: "999px", backgroundColor: "var(--surface-inset, var(--nm-inset))", overflow: "hidden" } },
                  n("div", { style: { width: `${Math.max(4, re)}%`, height: "100%", borderRadius: "999px", backgroundColor: M } })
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
            oi.map((z) => {
              const re = h === z.id;
              return n(
                "button",
                {
                  key: z.id,
                  type: "button",
                  className: "nm-seg-btn",
                  "data-active": re ? "true" : "false",
                  onClick: () => _(z.id)
                },
                z.label
              );
            })
          ),
          n(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
            u && n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "soft",
                onClick: u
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
                onClick: E,
                disabled: w || y || W.length === 0,
                title: "Testa Tool-Calling, integridade e latência dos top 8 modelos e atualiza o Ranking + OrgFy"
              },
              w ? O || "Rodando Eval..." : "Rodar Eval (Top 8)"
            ),
            n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                onClick: fe,
                disabled: y || w
              },
              y ? "Testando..." : "Testar Top 6"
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
                  value: S.strategy,
                  onChange: (z) => pe((re) => ({ ...re, strategy: z.target.value })),
                  style: {
                    backgroundColor: "var(--surface-inset, var(--nm-inset))",
                    color: "var(--text-primary, var(--nm-fg))",
                    border: "1px solid var(--border-primary, var(--nm-border))",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "11.5px"
                  }
                },
                ri.map((z) => n("option", { key: z.id, value: z.id }, z.label))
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
                  value: S.maxCostPerReqUsd === null ? "" : String(S.maxCostPerReqUsd),
                  onChange: (z) => {
                    const re = z.target.value ? Number(z.target.value) : null;
                    pe((M) => ({ ...M, maxCostPerReqUsd: re }));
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
                  border: `1px solid ${S.forceFree ? "var(--nm-primary-border)" : "var(--nm-border)"}`,
                  backgroundColor: S.forceFree ? "var(--nm-primary-soft)" : "transparent",
                  color: S.forceFree ? "var(--nm-primary-text)" : "var(--nm-fg-secondary)",
                  fontWeight: S.forceFree ? "600" : "500"
                }
              },
              n("input", {
                type: "checkbox",
                className: "nm-check",
                checked: S.forceFree,
                onChange: (z) => pe((re) => ({ ...re, forceFree: !!z.target.checked }))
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
                checked: ee,
                onChange: (z) => q(!!z.target.checked)
              }),
              "Só elegíveis (Auto)"
            )
          ),
          n("input", {
            type: "text",
            className: "nm-input",
            placeholder: "Filtrar modelo...",
            value: j,
            onChange: (z) => H(z.target.value),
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
            borderColor: ae ? "var(--nm-primary-border)" : "var(--nm-border)"
          }
        },
        n(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
          n(
            "span",
            { className: "nm-pill", "data-tone": "accent" },
            ae != null && ae.pinned ? "Fixado" : "Auto #1"
          ),
          n(
            "span",
            { className: "nm-mono", style: { fontSize: "13px", fontWeight: "700", color: "var(--nm-fg)" } },
            ae ? ae.model : "Nenhum elegível"
          ),
          ae && n(
            "span",
            { className: "nm-num", style: { fontSize: "11.5px", color: "var(--nm-muted)" } },
            `score ${ae.score}, ${ae.calls.toLocaleString("pt-BR")} reqs, ${no(ae.avgCostUsd)}`
          ),
          n(
            "span",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `(${k.toLocaleString("pt-BR")} chamadas, ${S.autoAssignBlocked.length} bloqueados p/ auto)`
          )
        ),
        Se.length > 0 && n(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px" } },
          n(
            "select",
            {
              className: "nm-select",
              value: R,
              onChange: (z) => I(z.target.value),
              style: { fontSize: "11.5px" }
            },
            Se.map(
              (z) => {
                var re;
                return n("option", { key: z.key, value: z.key }, `${z.name || z.key} (${((re = z.config) == null ? void 0 : re.model) || "padrão"})`);
              }
            )
          ),
          ae && n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "soft",
              onClick: () => le(ae.model, ae.group),
              disabled: $ !== null,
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
              var se;
              const M = K === z.model, Y = z.quarantined ? "danger" : z.online === !0 ? "ok" : z.online === !1 ? "danger" : "idle", ne = z.quarantined ? "Quarentena" : z.online === !0 ? "Online" : z.online === !1 ? "Erro" : "Sem teste", X = z.quarantined ? "var(--nm-danger)" : z.online === !0 ? "var(--nm-ok)" : z.online === !1 ? "var(--nm-danger)" : "var(--text-secondary, var(--nm-muted))";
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
                  M && n(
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
                      (xe) => n(
                        "button",
                        {
                          key: xe.id,
                          type: "button",
                          className: "nm-mode-btn",
                          "data-active": z.accessMode === xe.id ? xe.id : void 0,
                          onClick: () => m(z.model, xe.id),
                          title: xe.id === "auto" ? "Liberado para pool automático dos agentes" : xe.id === "vip" ? "Reservado apenas para Iris e Conselho" : "Bloqueado para roteamento automático"
                        },
                        xe.label
                      )
                    )
                  ) : n(
                    "button",
                    {
                      onClick: () => ue(z.model),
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
                  { className: "nm-num", style: { padding: "8px 12px", fontSize: "11.5px", color: X, whiteSpace: "nowrap" } },
                  n(
                    "span",
                    { style: { display: "inline-flex", alignItems: "center", gap: "6px" } },
                    n("span", { className: "nm-led", "data-tone": Y === "idle" ? void 0 : Y }),
                    ne
                  )
                ),
                n("td", { className: "nm-num", style: { padding: "8px 12px", color: "var(--text-secondary, var(--nm-fg-secondary))" } }, z.calls > 0 ? z.calls.toLocaleString("pt-BR") : "—"),
                n("td", { className: "nm-num", style: { padding: "8px 12px", color: "var(--text-secondary, var(--nm-muted))" } }, _a(z.avgFirstTokenMs ?? z.avgDurationMs ?? z.pingLatencyMs)),
                n("td", { className: "nm-num", style: { padding: "8px 12px", color: "var(--text-secondary, var(--nm-muted))" } }, no(z.avgCostUsd, { isFree: z.isFree, estimatedProbeUsd: ((se = p == null ? void 0 : p[z.model]) == null ? void 0 : se.estimatedCostUsd) ?? null })),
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
                        "data-variant": M ? "soft" : "ghost",
                        onClick: () => Q(z.model),
                        title: M ? "Desafixar deste tier" : `Fixar como padrão para ${h}`,
                        style: { padding: "3px 8px", fontSize: "11px" }
                      },
                      M ? "Desafixar" : "Fixar"
                    ),
                    n(
                      "button",
                      {
                        type: "button",
                        className: "nm-btn",
                        "data-variant": "ghost",
                        onClick: () => d(z.model),
                        style: { padding: "3px 8px", fontSize: "11px" }
                      },
                      "Testar"
                    ),
                    Se.length > 0 && z.accessMode !== "blocked" && n(
                      "button",
                      {
                        type: "button",
                        className: "nm-btn",
                        "data-variant": "soft",
                        onClick: () => le(z.model, z.group),
                        disabled: $ === z.model,
                        style: { padding: "3px 8px", fontSize: "11px", fontWeight: "600" }
                      },
                      $ === z.model ? "..." : "Aplicar"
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
const In = "https://nexusmind.digital/api/v1", Ad = `${In}/mcp`, pr = "nm_api_cache_v2:";
function On(e) {
  if (!e) return !1;
  const t = e.trim();
  return t.startsWith("mcp_at_") || t.startsWith("mcp_");
}
function dt(e) {
  if (!e) return "";
  const t = [];
  for (const [a, n] of Object.entries(e))
    if (!(n == null || n === ""))
      if (Array.isArray(n)) {
        const o = n.filter((r) => r != null && String(r) !== "");
        if (o.length === 0) continue;
        t.push(`${encodeURIComponent(a)}=${encodeURIComponent(o.map(String).join(","))}`);
      } else
        t.push(`${encodeURIComponent(a)}=${encodeURIComponent(String(n))}`);
  return t.length > 0 ? `?${t.join("&")}` : "";
}
function li(e, t) {
  let a;
  try {
    a = e ? JSON.parse(e) : null;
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
    const n = a && typeof a.message == "string" && a.message || (a == null ? void 0 : a.error) && typeof a.error.message == "string" && a.error.message || `HTTP ${t}`;
    return {
      ok: !1,
      error: {
        http_status: t,
        message: n,
        code: typeof (a == null ? void 0 : a.code) == "number" ? a.code : void 0
      }
    };
  }
  if (a && typeof a == "object" && "code" in a) {
    const n = Number(a.code);
    if (Number.isFinite(n) && n !== 0)
      return {
        ok: !1,
        error: {
          http_status: t,
          code: n,
          message: typeof a.message == "string" && a.message ? a.message : `Erro da API (code ${n})`
        }
      };
    if ("data" in a)
      return { ok: !0, data: a.data };
  }
  return { ok: !0, data: a };
}
function ci(e, t) {
  var r, l, s, d, i, c, m;
  if (t < 200 || t >= 300)
    return {
      ok: !1,
      error: { http_status: t, message: `MCP HTTP ${t}` }
    };
  let a = e.trim();
  if (a.startsWith("event:") || a.startsWith("data:")) {
    const u = a.split(/\r?\n/).filter((p) => p.startsWith("data:")).map((p) => p.slice(5).trim()).filter(Boolean);
    u.length > 0 && (a = u[u.length - 1]);
  }
  let n;
  try {
    n = JSON.parse(a);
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
    const u = ((d = (s = (l = n.result) == null ? void 0 : l.content) == null ? void 0 : s[0]) == null ? void 0 : d.text) || "MCP tool retornou isError";
    return {
      ok: !1,
      error: { http_status: t, message: String(u) }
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
            http_status: t,
            code: Number(u.code),
            message: u.message || `MCP erro code ${u.code}`
          }
        } : "data" in u ? { ok: !0, data: u.data } : { ok: !0, data: u };
    } catch {
      return {
        ok: !1,
        error: { http_status: t, message: "Conteúdo interno MCP inválido" }
      };
    }
  if (n != null && n.result && typeof n.result == "object" && "structuredContent" in n.result) {
    const u = n.result.structuredContent;
    return u && typeof u == "object" && "data" in u ? { ok: !0, data: u.data } : { ok: !0, data: u };
  }
  return {
    ok: !1,
    error: { http_status: t, message: "Resposta MCP sem payload" }
  };
}
function tn(e, t = Date.now()) {
  if (!e) return "sem data";
  const a = Date.parse(e);
  if (!Number.isFinite(a)) return "sem data";
  const n = Math.max(0, Math.floor((t - a) / 1e3));
  if (n < 45) return "agora";
  const o = Math.floor(n / 60);
  if (o < 60) return `há ${o} min`;
  const r = Math.floor(o / 60);
  return r < 24 ? `há ${r} h` : `há ${Math.floor(r / 24)} d`;
}
function oo(e, t = Date.now()) {
  var a, n, o;
  if (e.status === "live") {
    const r = tn(e.fetched_at, t), l = e.source === "mcp" ? "MCP" : "ao vivo";
    return r === "agora" ? `${l} · agora` : `${l} · ${r}`;
  }
  if (e.status === "stale") {
    const r = tn(e.fetched_at, t), l = (a = e.error) != null && a.http_status ? ` · HTTP ${e.error.http_status}` : "";
    return r === "agora" ? `desatualizado${l}` : `desatualizado ${r}${l}`;
  }
  if (e.status === "empty") {
    const r = tn(e.fetched_at, t);
    return r === "agora" ? "sem registros · agora" : `sem registros · ${r}`;
  }
  return (n = e.error) != null && n.http_status ? `erro HTTP ${e.error.http_status}` : (o = e.error) != null && o.message ? `erro: ${e.error.message}` : "indisponível";
}
function ro(e, t, a) {
  const n = fr(a);
  if (t && n) {
    const o = gr(n, t);
    if (o)
      return {
        status: "stale",
        data: o.data,
        fetched_at: o.fetched_at,
        source: "cache",
        route: e
      };
  }
  return {
    status: "empty",
    data: null,
    fetched_at: null,
    source: "none",
    route: e
  };
}
function fr(e) {
  if (e !== void 0) return e;
  try {
    if (typeof localStorage < "u") return localStorage;
  } catch {
  }
  return null;
}
function gr(e, t) {
  if (!e) return null;
  try {
    const a = e.getItem(`${pr}${t}`);
    if (!a) return null;
    const n = JSON.parse(a);
    if (n && typeof n == "object" && typeof n.fetched_at == "string" && "data" in n)
      return n;
  } catch {
  }
  return null;
}
function di(e, t, a) {
  if (e)
    try {
      e.setItem(`${pr}${t}`, JSON.stringify(a));
    } catch {
    }
}
function Vt(e, t) {
  const a = (t.baseUrl || In).replace(/\/+$/, ""), n = t.mcpUrl || `${a}/mcp`, o = t.timeoutMs ?? 1e4, r = t.now || (() => /* @__PURE__ */ new Date()), l = t.userAgent || "BuzzDesktop/NexusMindPlugin-v2", s = fr(t.storage);
  async function d(i) {
    var C;
    const c = dt(i.query), m = `${i.path}${c}`, u = `${a}${m}`, p = gr(s, i.cacheKey), g = (k) => p ? {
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
      return di(s, i.cacheKey, { data: k, fetched_at: y, source: x }), {
        status: k == null || (i.isEmpty ? i.isEmpty(k) : !1) ? "empty" : "live",
        data: k,
        fetched_at: y,
        source: x,
        route: m
      };
    };
    if (!((C = e == null ? void 0 : e.host) != null && C.request))
      return g({ http_status: null, message: "ctx.host.request indisponível" });
    const b = await t.getToken(), h = typeof b == "string" ? b.trim() : "";
    if (!h)
      return g({ http_status: 401, message: "Token de autenticação ausente" });
    const _ = {
      Authorization: `Bearer ${h}`,
      Accept: "application/json",
      "User-Agent": l
    };
    let S;
    i.method === "POST" && i.body !== void 0 && (_["Content-Type"] = "application/json", S = JSON.stringify(i.body));
    let v = null;
    try {
      const k = await e.host.request({
        url: u,
        method: i.method,
        headers: _,
        body: S,
        timeoutMs: o
      }), x = li(k.body, k.status);
      if (x.ok)
        return f(x.data, "rest");
      v = x.error;
    } catch (k) {
      v = {
        http_status: null,
        message: k != null && k.message ? String(k.message) : "Erro de rede ao consultar NexusMind"
      };
    }
    if (!!i.mcpFallback && (v.http_status === 401 || v.http_status === 403) && On(h) && i.mcpFallback)
      try {
        const k = i.mcpFallback.buildArguments ? i.mcpFallback.buildArguments() : {}, x = await e.host.request({
          url: n,
          method: "POST",
          headers: {
            Authorization: `Bearer ${h}`,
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
        }), y = ci(x.body, x.status);
        return y.ok ? f(y.data, "mcp") : g(y.error);
      } catch (k) {
        return g({
          http_status: v.http_status,
          message: k != null && k.message ? String(k.message) : v.message
        });
      }
    return g(v);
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
      const c = dt(i);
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
      const c = dt(i);
      return d({
        method: "GET",
        path: "/usage/dashboard/trend",
        query: i,
        cacheKey: `dashboard_trend:${c || "default"}`,
        isEmpty: (m) => !Array.isArray(m == null ? void 0 : m.trend) || m.trend.length === 0
      });
    },
    getDashboardModels(i) {
      const c = dt(i);
      return d({
        method: "GET",
        path: "/usage/dashboard/models",
        query: i,
        cacheKey: `dashboard_models:${c || "default"}`,
        isEmpty: (m) => !Array.isArray(m == null ? void 0 : m.models) || m.models.length === 0
      });
    },
    getUsageStats(i) {
      const c = dt(i);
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
      const c = dt(i);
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
      const c = dt(i);
      return d({
        method: "GET",
        path: "/usage/errors",
        query: i,
        cacheKey: `usage_errors:${c || "default"}`,
        isEmpty: (m) => !Array.isArray(m == null ? void 0 : m.items) || m.items.length === 0
      });
    },
    listApiKeys(i) {
      const c = dt(i);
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
      const c = dt(i);
      return d({
        method: "GET",
        path: "/channel-monitor-v2/snapshot",
        query: i,
        cacheKey: `channel_monitor_v2_snapshot:${c || "default"}`
      });
    }
  };
}
const la = "buzz-agent:", kt = "não atribuído";
function yr(e) {
  if (typeof e != "string") return kt;
  const t = e.trim();
  if (!t || !t.toLowerCase().startsWith(la))
    return kt;
  const a = t.slice(la.length), n = a.indexOf(":");
  return (n === -1 ? a : a.slice(0, n)).trim().toLowerCase() || kt;
}
function Sa(e, t) {
  if (!Array.isArray(e) || e.length === 0) return null;
  const a = [...e].sort((l, s) => l - s), n = a.length, o = Math.max(0, Math.min(n - 1, Math.ceil(t / 100 * n) - 1)), r = a[o];
  return Number.isInteger(r) ? r : Math.round(r * 1e3) / 1e3;
}
function wa(e) {
  if (typeof e == "boolean" || e == null) return 0;
  const t = Number(e);
  return !Number.isFinite(t) || t <= 0 ? 0 : Math.trunc(t);
}
function so(e) {
  if (typeof e == "boolean" || e == null) return 0;
  const t = Number(e);
  return !Number.isFinite(t) || t <= 0 ? 0 : t;
}
function io(e) {
  if (typeof e == "boolean" || e == null) return null;
  const t = Number(e);
  return !Number.isFinite(t) || t < 0 ? null : t;
}
function an(e) {
  return Math.round(e * 1e6) / 1e6;
}
function ui(e) {
  if (!e || typeof e != "object") return !1;
  if (e.is_error === !0 || typeof e.error == "string" && e.error.trim().length > 0 || e.error && typeof e.error == "object" && Object.keys(e.error).length > 0)
    return !0;
  const t = String(e.status || "").trim().toLowerCase();
  if (t === "error" || t === "failed" || t === "failure") return !0;
  for (const a of [e.status_code, e.http_status])
    if (typeof a == "number" && Number.isFinite(a) && a >= 400)
      return !0;
  return !1;
}
function lo() {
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
function co(e, t) {
  e.requests += 1, ui(t) && (e.errorCount += 1), e.inputTokens += wa(t.input_tokens), e.outputTokens += wa(t.output_tokens), e.cacheCreationTokens += wa(t.cache_creation_tokens), e.cacheReadTokens += wa(t.cache_read_tokens), e.actualCost += so(t.actual_cost), e.totalCost += so(t.total_cost);
  const a = io(t.duration_ms);
  a !== null && e.durations.push(a);
  const n = io(t.first_token_ms);
  n !== null && e.firstTokens.push(n);
}
function uo(e) {
  const t = e.requests, a = e.errorCount, n = e.cacheCreationTokens + e.cacheReadTokens, o = e.inputTokens + e.outputTokens + n;
  return {
    requests: t,
    error_count: a,
    error_rate: t > 0 ? an(a / t) : 0,
    tokens: {
      input: e.inputTokens,
      output: e.outputTokens,
      cache_creation: e.cacheCreationTokens,
      cache_read: e.cacheReadTokens,
      cache: n,
      total: o
    },
    actual_cost: an(e.actualCost),
    total_cost: an(e.totalCost),
    duration_ms: {
      p50: Sa(e.durations, 50),
      p95: Sa(e.durations, 95)
    },
    first_token_ms: {
      p50: Sa(e.firstTokens, 50),
      p95: Sa(e.firstTokens, 95)
    }
  };
}
function Ka(e) {
  const t = /* @__PURE__ */ new Map(), a = lo();
  let n = 0, o = 0;
  for (const s of e || []) {
    if (!s || typeof s != "object") continue;
    const d = yr(s.session_id);
    d === kt ? o += 1 : n += 1;
    let i = t.get(d);
    i || (i = lo(), t.set(d, i)), co(i, s), co(a, s);
  }
  const r = Array.from(t.entries()).map(([s, d]) => ({
    agent: s,
    ...uo(d)
  }));
  r.sort((s, d) => d.actual_cost !== s.actual_cost ? d.actual_cost - s.actual_cost : d.requests !== s.requests ? d.requests - s.requests : s.agent < d.agent ? -1 : s.agent > d.agent ? 1 : 0);
  const l = uo(a);
  return {
    agents: r,
    totals: {
      ...l,
      attributed_requests: n,
      unattributed_requests: o
    }
  };
}
const mi = "https://nexusmind.digital/api/v1/mcp/oauth/token", pi = 90, fi = 600, Tt = "Sessão expirada. Clique em Conectar conta", gi = "Conta NexusMind", hr = [
  "~/.buzz/.nexusmind_auth_session.json",
  "/Users/heltonfraga/.buzz/.nexusmind_auth_session.json"
];
function Ca(e) {
  if (!e || typeof e != "object") return null;
  const t = e.account && typeof e.account == "object" ? e.account : e, a = typeof t.id == "number" && Number.isFinite(t.id) ? t.id : void 0, n = typeof t.username == "string" && t.username.trim().length > 0 ? t.username.trim() : void 0, o = typeof t.email == "string" && t.email.trim().length > 0 ? t.email.trim() : void 0, r = typeof t.updated_at == "number" && Number.isFinite(t.updated_at) ? t.updated_at : void 0;
  return a === void 0 && !n && !o ? null : {
    ...a !== void 0 ? { id: a } : {},
    ...n ? { username: n } : {},
    ...o ? { email: o } : {},
    ...r !== void 0 ? { updated_at: r } : {}
  };
}
function mo(e, t) {
  const a = [
    e == null ? void 0 : e.username,
    e == null ? void 0 : e.email,
    t == null ? void 0 : t.username,
    t == null ? void 0 : t.email
  ];
  for (const n of a)
    if (typeof n == "string" && n.trim().length > 0)
      return n.trim();
  return gi;
}
async function po(e) {
  var t;
  if (!((t = e == null ? void 0 : e.host) != null && t.readFile)) return null;
  for (const a of hr)
    try {
      const n = await e.host.readFile(a);
      if (!n) continue;
      const o = typeof n == "string" ? n : new TextDecoder().decode(n), r = JSON.parse(o);
      if (r && typeof r == "object")
        return { path: a, data: r };
    } catch {
    }
  return null;
}
async function nn(e, t) {
  var n, o;
  try {
    typeof localStorage < "u" && (localStorage.removeItem("nexusmind_mcp_token"), localStorage.removeItem("nexusmind_auth_session"));
  } catch {
  }
  const a = JSON.stringify(t, null, 2);
  if ((n = e == null ? void 0 : e.host) != null && n.spawn)
    try {
      const r = `
import os, json
path = os.path.expanduser("~/.buzz/.nexusmind_auth_session.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
content = ${JSON.stringify(a)}
fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as f:
    f.write(content)
os.chmod(path, 0o600)
`;
      if (await (await e.host.spawn("python", { args: [r] })).exited === 0) return !0;
    } catch {
    }
  for (const r of hr)
    try {
      if ((o = e == null ? void 0 : e.host) != null && o.writeFile)
        return await e.host.writeFile(r, a), !0;
    } catch {
    }
  return !1;
}
function yi(e) {
  var a;
  const t = (e == null ? void 0 : e.access_token) || (e == null ? void 0 : e.token) || ((a = e == null ? void 0 : e.token_data) == null ? void 0 : a.access_token);
  return typeof t == "string" ? t.trim() : "";
}
function Ma(e) {
  var a;
  const t = ((a = e == null ? void 0 : e.token_data) == null ? void 0 : a.refresh_token) || (e == null ? void 0 : e.refresh_token);
  return typeof t == "string" ? t.trim() : "";
}
function hi(e) {
  var a;
  const t = (e == null ? void 0 : e.client_id) || ((a = e == null ? void 0 : e.token_data) == null ? void 0 : a.client_id);
  return typeof t == "string" ? t.trim() : "";
}
function on(e) {
  var a;
  const t = [
    (a = e == null ? void 0 : e.token_data) == null ? void 0 : a.updated_at,
    e == null ? void 0 : e.updated_at,
    e == null ? void 0 : e.started_at
  ];
  for (const n of t) {
    const o = Number(n);
    if (Number.isFinite(o) && o > 0) return o;
  }
  return 0;
}
function fo(e) {
  var n;
  const t = ((n = e == null ? void 0 : e.token_data) == null ? void 0 : n.expires_in) ?? (e == null ? void 0 : e.expires_in), a = Number(t);
  return Number.isFinite(a) && a > 0 ? a : fi;
}
function vi(e, t) {
  if (e !== 400 && e !== 401) return !1;
  const a = String(t || "").trim();
  if (!a) return !1;
  try {
    const n = JSON.parse(a), o = String((n == null ? void 0 : n.error) || (n == null ? void 0 : n.code) || "").toLowerCase(), r = String((n == null ? void 0 : n.error_description) || (n == null ? void 0 : n.message) || "").toLowerCase();
    if (o === "invalid_grant" || r.includes("invalid_grant"))
      return !0;
  } catch {
  }
  return a.toLowerCase().includes("invalid_grant");
}
function go(e, t = {}) {
  const a = t.tokenUrl || mi, n = t.proactiveMarginSec ?? pi, o = t.timeoutMs ?? 15e3, r = t.userAgent ?? "BuzzDesktop/NexusMindPlugin", l = t.now ?? (() => Date.now());
  let s = null, d = null, i = !1, c = null;
  const m = /* @__PURE__ */ new Set();
  async function u() {
    const C = await po(e), k = (C == null ? void 0 : C.data) ?? null;
    if (k && d) {
      const x = on(k), y = on(d), N = Ma(k), w = Ma(d);
      return (x > y || N && N !== w && !m.has(N)) && (d = k), d;
    }
    return k ? (d = k, k) : d;
  }
  function p(C) {
    if (!i || !C) return;
    const k = Ma(C);
    k && k !== c && !m.has(k) && (i = !1, c = null);
  }
  async function g(C, k, x) {
    var w, T;
    const y = Ca(C);
    if (!((w = e == null ? void 0 : e.host) != null && w.request))
      return {
        token: null,
        expired: !1,
        error: "ctx.host.request indisponível para renovar sessão",
        transientError: !0,
        httpStatus: null,
        refreshed: !1,
        account: y
      };
    const N = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: k,
      client_id: x
    }).toString();
    try {
      const O = await e.host.request({
        url: a,
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
          "User-Agent": r
        },
        body: N,
        timeoutMs: o
      });
      if (O.status >= 200 && O.status < 300 && O.body) {
        let D = null;
        try {
          D = JSON.parse(O.body);
        } catch {
          return {
            token: null,
            expired: !1,
            error: "Resposta inválida ao renovar token OAuth",
            transientError: !0,
            httpStatus: O.status,
            refreshed: !1,
            account: y
          };
        }
        const R = typeof (D == null ? void 0 : D.access_token) == "string" ? D.access_token.trim() : "";
        if (!R)
          return {
            token: null,
            expired: !1,
            error: "Servidor OAuth não retornou access_token",
            transientError: !0,
            httpStatus: O.status,
            refreshed: !1,
            account: y
          };
        const I = typeof (D == null ? void 0 : D.refresh_token) == "string" && D.refresh_token.trim().length > 0 ? D.refresh_token.trim() : k, $ = typeof (D == null ? void 0 : D.expires_in) == "number" && D.expires_in > 0 ? D.expires_in : fo(C), L = Math.floor(l() / 1e3);
        I !== k && m.add(k);
        const ee = {
          ...C,
          status: "authorized",
          client_id: x,
          access_token: R,
          token: R,
          updated_at: L,
          token_data: {
            ...C.token_data && typeof C.token_data == "object" ? C.token_data : {},
            access_token: R,
            refresh_token: I,
            expires_in: $,
            token_type: (D == null ? void 0 : D.token_type) || ((T = C == null ? void 0 : C.token_data) == null ? void 0 : T.token_type) || "Bearer",
            updated_at: L
          },
          ...y ? { account: y } : {}
        };
        return await nn(e, ee), d = ee, i = !1, c = null, {
          token: R,
          expired: !1,
          error: null,
          transientError: !1,
          httpStatus: O.status,
          refreshed: !0,
          account: y
        };
      }
      return vi(O.status, O.body) ? (m.add(k), i = !0, c = k, {
        token: null,
        expired: !0,
        error: Tt,
        transientError: !1,
        httpStatus: O.status,
        refreshed: !1,
        account: y
      }) : {
        token: null,
        expired: !1,
        error: `Falha temporária ao renovar sessão (HTTP ${O.status})`,
        transientError: !0,
        httpStatus: O.status,
        refreshed: !1,
        account: y
      };
    } catch (O) {
      return {
        token: null,
        expired: !1,
        error: O != null && O.message ? String(O.message) : "Erro de rede ao renovar sessão",
        transientError: !0,
        httpStatus: null,
        refreshed: !1,
        account: y
      };
    }
  }
  async function f(C = {}) {
    if (s)
      return s;
    const k = await u();
    p(k);
    const x = Ca(k);
    if (i)
      return {
        token: null,
        expired: !0,
        error: Tt,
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
    const y = yi(k), N = Ma(k), w = hi(k), T = on(k), O = fo(k), D = Math.floor(l() / 1e3), R = O - (D - T), I = typeof C.failedToken == "string" ? C.failedToken.trim() : "";
    if (C.force && I && y && y !== I && R >= n)
      return {
        token: y,
        expired: !1,
        error: null,
        transientError: !1,
        httpStatus: null,
        refreshed: !0,
        account: x
      };
    const $ = !!(N && w), L = $ && R < n;
    if (!!!(C.force || L))
      return {
        token: y || null,
        expired: !1,
        error: null,
        transientError: !1,
        httpStatus: null,
        refreshed: !1,
        account: x
      };
    if (!$)
      return {
        token: C.force ? null : y || null,
        expired: !1,
        error: null,
        transientError: !1,
        httpStatus: null,
        refreshed: !1,
        account: x
      };
    if (m.has(N))
      return {
        token: null,
        expired: i,
        error: i ? Tt : "Refresh token já utilizado",
        transientError: !i,
        httpStatus: i ? 401 : null,
        refreshed: !1,
        account: x
      };
    if (s)
      return s;
    const q = g(k, N, w).finally(() => {
      s === q && (s = null);
    });
    return s = q, q;
  }
  async function b(C = {}) {
    return (await f(C)).token;
  }
  async function h(C) {
    if (!C || typeof C != "object") return !1;
    const k = typeof C.id == "number" && Number.isFinite(C.id) ? C.id : void 0, x = typeof C.username == "string" && C.username.trim().length > 0 ? C.username.trim() : void 0, y = typeof C.email == "string" && C.email.trim().length > 0 ? C.email.trim() : void 0;
    if (k === void 0 && !x && !y) return !1;
    if (s)
      try {
        await s;
      } catch {
      }
    const N = await u();
    if (!N || typeof N != "object") return !1;
    const w = Ca(N), T = {
      ...(w == null ? void 0 : w.id) !== void 0 ? { id: w.id } : {},
      ...w != null && w.username ? { username: w.username } : {},
      ...w != null && w.email ? { email: w.email } : {},
      ...k !== void 0 ? { id: k } : {},
      ...x ? { username: x } : {},
      ...y ? { email: y } : {},
      updated_at: Math.floor(l() / 1e3)
    };
    if (w && w.id === T.id && w.username === T.username && w.email === T.email)
      return !0;
    const O = {
      ...N,
      account: T
    }, D = await nn(e, O);
    return D && (d = O), D;
  }
  async function _() {
    const C = await u();
    return Ca(C);
  }
  async function S(C) {
    var T;
    if (s)
      try {
        await s;
      } catch {
      }
    const k = ((T = await po(e)) == null ? void 0 : T.data) || {}, x = Math.floor(l() / 1e3), y = {
      ...k.token_data && typeof k.token_data == "object" ? k.token_data : {},
      access_token: C.access_token,
      ...C.refresh_token ? { refresh_token: C.refresh_token } : {},
      ...C.expires_in ? { expires_in: C.expires_in } : {},
      updated_at: x
    }, N = {
      ...k,
      status: "authorized",
      access_token: C.access_token,
      token: C.access_token,
      ...C.client_id ? { client_id: C.client_id } : {},
      ...C.source ? { source: C.source } : {},
      updated_at: x,
      token_data: y
    };
    i = !1, c = null, m.clear();
    const w = await nn(e, N);
    return d = N, w;
  }
  function v() {
    s = null, d = null, i = !1, c = null, m.clear();
  }
  function A() {
    return {
      expired: i,
      error: i ? Tt : null,
      inFlight: !!s
    };
  }
  return {
    getAccessToken: b,
    getAccessTokenResult: f,
    saveAccountIdentity: h,
    getSavedAccount: _,
    syncAuthorizedSession: S,
    reset: v,
    getState: A
  };
}
const Ba = /* @__PURE__ */ new WeakMap();
function pt(e, t) {
  if (e && (typeof e == "object" || typeof e == "function")) {
    let a = Ba.get(e);
    return a || (a = go(e, t), Ba.set(e, a)), a;
  }
  return go(e, t);
}
function bi(e) {
  if (e && (typeof e == "object" || typeof e == "function")) {
    const t = Ba.get(e);
    t && t.reset(), Ba.delete(e);
  }
}
async function ta(e) {
  return pt(e).getAccessToken();
}
const xi = "https://api.nexusmind.digital/api/v1/mcp", vr = "nm_mcp_v1:", ki = "nm_mcp_day_v1:", Xe = "Sessão expirada. Clique em Conectar conta", Nd = "Sem medição de saúde ainda", yo = 6, _i = 5, Aa = 100;
function Si() {
  try {
    if (typeof localStorage < "u" && localStorage)
      return localStorage;
  } catch {
  }
  return null;
}
function rn(e, t) {
  if (!e) return null;
  try {
    const a = e.getItem(t);
    if (!a) return null;
    const n = JSON.parse(a);
    if (n && typeof n == "object" && typeof n.fetched_at == "string" && "data" in n)
      return n;
  } catch {
  }
  return null;
}
function ho(e, t, a) {
  if (e)
    try {
      e.setItem(t, JSON.stringify(a));
    } catch {
    }
}
function wi(e, t) {
  const a = String(t || "").trim(), n = a.toLowerCase();
  return e === 401 || n.includes("invalid token") || n.includes("unauthorized") || n.includes("token expired") || n.includes("expired token") || n.includes("missing token") || n.includes("invalid_token") ? Xe : e === 403 ? "Sem permissão para acessar este recurso na conta NexusMind." : e && e >= 500 ? `Serviço NexusMind temporariamente indisponível (HTTP ${e}).` : a || (e ? `Falha na consulta MCP (HTTP ${e}).` : "Falha ao consultar NexusMind via MCP.");
}
function Gt(e, t) {
  if (e === 401) return !0;
  const a = String(t || "").toLowerCase();
  return a.includes("invalid token") || a.includes("unauthorized") || a.includes("token expired") || a.includes("expired token") || a.includes("invalid_token");
}
function gt(e, t) {
  return typeof t == "boolean" ? t : On(e);
}
function vo(e) {
  var r, l;
  const t = String(e || "").trim();
  if (!t)
    return { ok: !1, message: "Resposta vazia do servidor MCP" };
  let a = null;
  try {
    a = JSON.parse(t);
  } catch {
    const s = t.split(/\r?\n/).map((d) => d.trim()).filter((d) => d.startsWith("data:")).map((d) => d.slice(5).trim()).filter((d) => d.length > 0 && d !== "[DONE]");
    for (let d = s.length - 1; d >= 0; d--)
      try {
        a = JSON.parse(s[d]);
        break;
      } catch {
      }
  }
  if (!a || typeof a != "object")
    return { ok: !1, message: "Resposta MCP fora do formato JSON-RPC esperado" };
  if (a.error) {
    const s = String(((r = a.error) == null ? void 0 : r.message) || "Erro JSON-RPC no servidor MCP"), i = Number((l = a.error) == null ? void 0 : l.code) === 401 || Gt(null, s);
    return {
      ok: !1,
      message: i ? Xe : s,
      isUnauthorized: i
    };
  }
  const n = a.result ?? a;
  if (n && typeof n == "object" && n.isError) {
    const d = (Array.isArray(n.content) ? n.content.map((c) => (c == null ? void 0 : c.text) || "").join(" ").trim() : "") || String(n.message || "Ferramenta MCP retornou erro"), i = Gt(null, d);
    return {
      ok: !1,
      message: i ? Xe : d,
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
      const s = String(o.message || o.error || `Erro código ${o.code}`), d = o.code === 401 || Gt(null, s);
      return { ok: !1, message: d ? Xe : s, isUnauthorized: d };
    }
    if ("result" in o && o.result && typeof o.result == "object" && "data" in o.result)
      return { ok: !0, data: o.result.data };
    if ("data" in o && o.data !== void 0 && ("code" in o || "message" in o || Object.keys(o).length <= 3))
      return { ok: !0, data: o.data };
  }
  return { ok: !0, data: o };
}
function Ci(e, t) {
  const a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(e || "").trim()), n = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || "").trim());
  if (!a || !n) return [];
  const o = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3])), r = Date.UTC(Number(n[1]), Number(n[2]) - 1, Number(n[3]));
  if (!Number.isFinite(o) || !Number.isFinite(r) || r < o) return [];
  const l = [], s = 864e5, d = 366;
  for (let i = o, c = 0; i <= r && c < d; i += s, c++) {
    const m = new Date(i), u = m.getUTCFullYear(), p = String(m.getUTCMonth() + 1).padStart(2, "0"), g = String(m.getUTCDate()).padStart(2, "0");
    l.push(`${u}-${p}-${g}`);
  }
  return l;
}
function br(e = Date.now()) {
  const t = new Date(e);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}
async function Mi(e, t, a) {
  const n = Math.max(1, Math.floor(t || 1)), o = new Array(e.length);
  let r = 0;
  const l = Array.from({ length: Math.min(n, e.length) }, async () => {
    for (; ; ) {
      const s = r++;
      if (s >= e.length) break;
      o[s] = await a(e[s], s);
    }
  });
  return await Promise.all(l), o;
}
function oe(e, t = 0) {
  const a = Number(e);
  return Number.isFinite(a) ? a : t;
}
function Ai(e) {
  const t = /* @__PURE__ */ new Map();
  for (const a of e || []) {
    const n = String((a == null ? void 0 : a.model) || "").trim() || "desconhecido";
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
    const r = oe(a == null ? void 0 : a.input_tokens), l = oe(a == null ? void 0 : a.output_tokens), s = oe(a == null ? void 0 : a.cache_read_tokens), d = oe(a == null ? void 0 : a.cache_creation_tokens), i = oe(a == null ? void 0 : a.total_tokens, r + l + s + d), c = oe((a == null ? void 0 : a.total_cost) ?? (a == null ? void 0 : a.cost)), m = oe(a == null ? void 0 : a.actual_cost, c);
    o.requests += 1, o.input_tokens += r, o.output_tokens += l, o.cache_creation_tokens += d, o.cache_read_tokens += s, o.total_tokens += i, o.cost += c, o.actual_cost += m;
  }
  return Array.from(t.values()).sort((a, n) => n.actual_cost !== a.actual_cost ? n.actual_cost - a.actual_cost : n.requests !== a.requests ? n.requests - a.requests : a.model.localeCompare(n.model));
}
function Ni(e, t = {}) {
  var n;
  const a = /* @__PURE__ */ new Map();
  for (const o of e || []) {
    const r = o == null ? void 0 : o.group_id, l = typeof r == "number" && Number.isFinite(r) ? r : null, d = String((o == null ? void 0 : o.group_name) || ((n = o == null ? void 0 : o.group) == null ? void 0 : n.name) || "").trim() || (l !== null && t[l] ? t[l] : "") || String((o == null ? void 0 : o.platform) || "").trim() || (l !== null ? `Grupo #${l}` : "Sem grupo"), i = l !== null ? `id:${l}` : `name:${d.toLowerCase()}`;
    let c = a.get(i);
    c || (c = {
      group_id: l,
      group_name: d,
      requests: 0,
      total_tokens: 0,
      cost: 0,
      actual_cost: 0
    }, a.set(i, c));
    const m = oe(o == null ? void 0 : o.input_tokens), u = oe(o == null ? void 0 : o.output_tokens), p = oe(o == null ? void 0 : o.cache_read_tokens), g = oe(o == null ? void 0 : o.cache_creation_tokens), f = oe(o == null ? void 0 : o.total_tokens, m + u + p + g), b = oe((o == null ? void 0 : o.total_cost) ?? (o == null ? void 0 : o.cost)), h = oe(o == null ? void 0 : o.actual_cost, b);
    c.requests += 1, c.total_tokens += f, c.cost += b, c.actual_cost += h;
  }
  return Array.from(a.values()).sort((o, r) => r.actual_cost !== o.actual_cost ? r.actual_cost - o.actual_cost : r.requests !== o.requests ? r.requests - o.requests : o.group_name.localeCompare(r.group_name));
}
function Ti(e) {
  const t = {};
  for (const a of e || []) {
    const n = Number(a == null ? void 0 : a.api_key_id);
    if (!Number.isFinite(n) || n <= 0) continue;
    t[n] || (t[n] = { requests: 0, tokens: 0, cost: 0, actual_cost: 0 });
    const o = oe(a == null ? void 0 : a.input_tokens), r = oe(a == null ? void 0 : a.output_tokens), l = oe(a == null ? void 0 : a.total_tokens, o + r), s = oe((a == null ? void 0 : a.total_cost) ?? (a == null ? void 0 : a.cost)), d = oe(a == null ? void 0 : a.actual_cost, s);
    t[n].requests += 1, t[n].tokens += l, t[n].cost += s, t[n].actual_cost += d;
  }
  return t;
}
function Ei(e) {
  return `amostra das últimas ${Math.max(0, Math.floor(e))} requisições`;
}
function aa(e) {
  const t = {};
  for (const [a, n] of Object.entries(e))
    n == null || n === "" || (t[a] = n);
  return t;
}
function Pt(e, t) {
  const a = (t.mcpUrl || xi).replace(/\/+$/, ""), n = t.storage !== void 0 ? t.storage : Si(), o = t.timeoutMs ?? 15e3, r = t.userAgent ?? "BuzzDesktop/2.3", l = t.now ?? (() => Date.now()), s = t.sessionManager ?? pt(e);
  let d = 1;
  const i = async () => {
    var u;
    const m = await t.getToken();
    if (typeof m == "string" && m.trim().length > 0)
      return m.trim();
    if ((u = e == null ? void 0 : e.host) != null && u.readFile) {
      const p = await s.getAccessToken().catch(() => null);
      if (typeof p == "string" && p.trim().length > 0)
        return p.trim();
    }
    return "";
  };
  async function c(m, u = {}, p = {}) {
    var v, A;
    const g = `mcp:${m}`, f = p.cacheKey ? `${vr}${p.cacheKey}` : null, b = f && !p.bypassCache ? rn(n, f) : null, h = (C, k) => {
      const x = wi(C, k), y = Gt(C, k);
      return !y && b ? {
        status: "stale",
        data: b.data,
        fetched_at: b.fetched_at,
        source: "cache",
        route: g,
        error: { http_status: C, message: x }
      } : {
        status: "error",
        data: null,
        fetched_at: null,
        source: "none",
        route: g,
        error: { http_status: y ? 401 : C, message: x }
      };
    };
    if (!((v = e == null ? void 0 : e.host) != null && v.request))
      return h(null, "ctx.host.request indisponível neste runtime");
    const _ = async (C) => {
      const k = d++;
      return e.host.request({
        url: a,
        method: "POST",
        headers: {
          Authorization: `Bearer ${C}`,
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
    let S = await i();
    if (!S)
      return h(401, Xe);
    try {
      let C = !1, k = await _(S);
      if (((T) => {
        if (T.status === 401) return !0;
        if (T.status >= 200 && T.status < 300) {
          const O = vo(T.body);
          if (!O.ok && O.isUnauthorized) return !0;
        }
        return !1;
      })(k) && !C)
        if (C = !0, t.refreshToken) {
          const T = await t.refreshToken(S).catch(() => null);
          if (typeof T == "string" && T.trim().length > 0 && T.trim() !== S)
            S = T.trim(), k = await _(S);
          else
            return h(401, Xe);
        } else {
          const T = await s.getAccessTokenResult({ force: !0, failedToken: S }).catch(() => null);
          if (T != null && T.expired)
            return h(401, Xe);
          if (T != null && T.transientError)
            return h(
              T.httpStatus,
              T.error || "Falha temporária ao renovar sessão"
            );
          if (T != null && T.token && T.token !== S)
            S = T.token, k = await _(S);
          else
            return h(401, Xe);
        }
      if (k.status === 401)
        return h(401, Xe);
      if (k.status < 200 || k.status >= 300) {
        let T = `HTTP ${k.status}`;
        try {
          const O = k.body ? JSON.parse(k.body) : null;
          T = ((A = O == null ? void 0 : O.error) == null ? void 0 : A.message) || (O == null ? void 0 : O.message) || (O == null ? void 0 : O.error) || T;
        } catch {
        }
        return h(k.status, String(T));
      }
      const y = vo(k.body);
      if (!y.ok)
        return h(y.isUnauthorized ? 401 : k.status, y.message);
      const N = p.transform ? p.transform(y.data) : y.data, w = new Date(l()).toISOString();
      return f && ho(n, f, { fetched_at: w, data: N, route: g }), p.isEmpty && p.isEmpty(N) ? {
        status: "empty",
        data: N,
        fetched_at: w,
        source: "mcp",
        route: g
      } : {
        status: "live",
        data: N,
        fetched_at: w,
        source: "mcp",
        route: g
      };
    } catch (C) {
      return h(null, C != null && C.message ? String(C.message) : "Erro de rede ao consultar MCP");
    }
  }
  return {
    mcpUrl: a,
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
          total_api_keys: oe(p.total_api_keys),
          active_api_keys: oe(p.active_api_keys),
          total_requests: oe(p.total_requests),
          total_input_tokens: oe(p.total_input_tokens),
          total_output_tokens: oe(p.total_output_tokens),
          total_cache_creation_tokens: oe(p.total_cache_creation_tokens),
          total_cache_read_tokens: oe(p.total_cache_read_tokens),
          total_cache_tokens: oe(p.total_cache_tokens),
          total_tokens: oe(p.total_tokens),
          total_cost: oe(p.total_cost),
          total_actual_cost: oe(p.total_actual_cost, oe(p.total_cost)),
          today_requests: oe(p.today_requests),
          today_input_tokens: oe(p.today_input_tokens),
          today_output_tokens: oe(p.today_output_tokens),
          today_cache_creation_tokens: oe(p.today_cache_creation_tokens),
          today_cache_read_tokens: oe(p.today_cache_read_tokens),
          today_cache_tokens: oe(p.today_cache_tokens),
          today_tokens: oe(p.today_tokens),
          today_cost: oe(p.today_cost),
          today_actual_cost: oe(p.today_actual_cost, oe(p.today_cost)),
          average_duration_ms: oe(p.average_duration_ms),
          rpm: oe(p.rpm),
          tpm: oe(p.tpm)
        };
      }
    }),
    /** 3. user_get_usage_stats (totais agregados para um intervalo start_date..end_date) */
    getUsageStats: (m = {}, u) => {
      const p = aa({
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
            const b = f && typeof f == "object" ? f : {}, h = oe(b.total_cost ?? b.cost), _ = oe(b.total_actual_cost ?? b.actual_cost, h);
            return {
              ...b,
              total_requests: oe(b.total_requests ?? b.requests),
              total_input_tokens: oe(b.total_input_tokens ?? b.input_tokens),
              total_output_tokens: oe(b.total_output_tokens ?? b.output_tokens),
              total_cache_tokens: oe(b.total_cache_tokens ?? b.cache_tokens),
              total_tokens: oe(b.total_tokens ?? b.tokens),
              total_cost: h,
              total_actual_cost: _,
              average_duration_ms: oe(b.average_duration_ms ?? b.avg_duration_ms)
            };
          },
          isEmpty: (f) => oe(f.total_requests) === 0 && oe(f.total_tokens) === 0 && oe(f.total_actual_cost) === 0
        }
      );
    },
    /** 4. user_list_usage (página única de logs de uso) */
    listUsage: (m = {}, u) => {
      const p = Math.min(Aa, Math.max(1, Number(m.page_size || 100))), g = aa({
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
            const b = Array.isArray(f) ? f : Array.isArray(f == null ? void 0 : f.items) ? f.items : Array.isArray(f == null ? void 0 : f.data) ? f.data : [], h = oe(f == null ? void 0 : f.total, b.length), _ = oe(f == null ? void 0 : f.page_size, p) || p;
            return {
              items: b,
              total: h,
              page: oe(f == null ? void 0 : f.page, Number(m.page || 1)),
              page_size: _,
              pages: (f == null ? void 0 : f.pages) !== void 0 ? oe(f.pages) : Math.max(1, Math.ceil(h / _))
            };
          },
          isEmpty: (f) => !Array.isArray(f.items) || f.items.length === 0
        }
      );
    },
    /** 5. user_list_api_keys */
    listApiKeys: (m = {}, u) => {
      const p = Math.min(Aa, Math.max(1, Number(m.page_size || 100))), g = aa({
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
            const b = Array.isArray(f) ? f : Array.isArray(f == null ? void 0 : f.items) ? f.items : Array.isArray(f == null ? void 0 : f.keys) ? f.keys : Array.isArray(f == null ? void 0 : f.data) ? f.data : [], h = oe(f == null ? void 0 : f.total, b.length), _ = oe(f == null ? void 0 : f.page_size, p) || p;
            return {
              items: b,
              total: h,
              page: oe(f == null ? void 0 : f.page, Number(m.page || 1)),
              page_size: _,
              pages: (f == null ? void 0 : f.pages) !== void 0 ? oe(f.pages) : Math.max(1, Math.ceil(h / _))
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
      const u = "mcp:user_get_usage_stats(daily_curve)", p = Ci(m.start_date, m.end_date);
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
      const g = m.todayDateKey || br(l()), f = Math.min(
        yo,
        Math.max(1, Number(m.concurrency ?? yo))
      ), b = [
        m.api_key_id ? `k${m.api_key_id}` : "",
        m.group_id ? `g${m.group_id}` : "",
        m.model ? `m${m.model}` : "",
        m.timezone ? `tz${m.timezone}` : ""
      ].filter(Boolean).join("|");
      let h = null, _ = !1, S = !1, v = null, A = null;
      const C = await Mi(p, f, async (T) => {
        var q, j;
        const O = T < g, D = `${ki}${b ? `${b}:` : ""}${T}`;
        if (O && !m.bypassCache) {
          const H = rn(n, D);
          if (H != null && H.data)
            return S = !0, (!A || H.fetched_at > A) && (A = H.fetched_at), { ok: !0, point: H.data };
        }
        if (h)
          return { ok: !1, error: h };
        const R = aa({
          start_date: T,
          end_date: T,
          timezone: m.timezone,
          api_key_id: m.api_key_id,
          group_id: m.group_id,
          model: m.model
        }), I = await c("user_get_usage_stats", { query: R }, {
          bypassCache: !0
        });
        if (I.status === "error") {
          if (((q = I.error) == null ? void 0 : q.http_status) === 401 ? h = I.error : !v && I.error && (v = I.error), ((j = I.error) == null ? void 0 : j.http_status) !== 401) {
            const H = rn(n, D);
            if (H != null && H.data)
              return S = !0, { ok: !0, point: H.data };
          }
          return { ok: !1, error: I.error || { http_status: null, message: "Erro ao consultar dia" } };
        }
        const $ = I.data || {}, L = {
          date: T,
          requests: oe($.total_requests),
          input_tokens: oe($.total_input_tokens),
          output_tokens: oe($.total_output_tokens),
          cache_creation_tokens: oe($.total_cache_creation_tokens),
          cache_read_tokens: oe($.total_cache_read_tokens, oe($.total_cache_tokens)),
          total_tokens: oe($.total_tokens),
          cost: oe($.total_cost),
          actual_cost: oe($.total_actual_cost, oe($.total_cost))
        }, ee = I.fetched_at || new Date(l()).toISOString();
        return _ = !0, (!A || ee > A) && (A = ee), ho(n, D, {
          fetched_at: ee,
          data: L,
          route: u
        }), { ok: !0, point: L };
      });
      if (h)
        return {
          status: "error",
          data: null,
          fetched_at: null,
          source: "none",
          route: u,
          error: h
        };
      const k = [];
      let x = 0;
      for (const T of C)
        T.ok ? k.push(T.point) : x += 1;
      if (k.length === 0)
        return {
          status: "error",
          data: null,
          fetched_at: null,
          source: "none",
          route: u,
          error: v || { http_status: null, message: "Não foi possível carregar a curva de uso via MCP." }
        };
      const y = {
        trend: k,
        start_date: m.start_date,
        end_date: m.end_date,
        granularity: "day"
      }, N = k.some((T) => T.requests > 0 || T.total_tokens > 0 || T.actual_cost > 0), w = A || new Date(l()).toISOString();
      return x > 0 && !_ ? {
        status: "stale",
        data: y,
        fetched_at: w,
        source: "cache",
        route: u,
        error: v || void 0
      } : {
        status: N ? "live" : "empty",
        data: y,
        fetched_at: w,
        source: _ ? "mcp" : S ? "cache" : "mcp",
        route: u,
        ...v && x > 0 ? { error: v } : {}
      };
    },
    /**
     * Pagina `user_list_usage` até `maxPages` páginas e agrega por modelo, grupo, chave e agente.
     * Quando truncado pelo limite de páginas, expõe `notice: "amostra das últimas N requisições"`.
     */
    fetchPaginatedUsageLogs: async (m = {}, u = {}) => {
      var y, N, w, T;
      const p = "mcp:user_list_usage(paginated)", g = Math.min(Aa, Math.max(1, Number(m.pageSize ?? Aa))), f = Math.max(1, Number(m.maxPages ?? _i)), b = [];
      let h = 0, _ = 0, S = !1, v = null, A = !1;
      for (let O = 1; O <= f; O++) {
        const D = await c(
          "user_list_usage",
          {
            query: aa({
              page: O,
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
            cacheKey: `usage_list_p${O}_${g}_${m.start_date || ""}_${m.end_date || ""}_${m.model || ""}_${m.api_key_id || ""}_${m.group_id || ""}`,
            bypassCache: m.bypassCache,
            transform: ($) => {
              const L = Array.isArray($) ? $ : Array.isArray($ == null ? void 0 : $.items) ? $.items : Array.isArray($ == null ? void 0 : $.data) ? $.data : [], ee = oe($ == null ? void 0 : $.total, L.length), q = oe($ == null ? void 0 : $.page_size, g) || g;
              return {
                items: L,
                total: ee,
                page: oe($ == null ? void 0 : $.page, O),
                page_size: q,
                pages: ($ == null ? void 0 : $.pages) !== void 0 ? oe($.pages) : Math.max(1, Math.ceil(ee / q))
              };
            }
          }
        );
        if (D.status === "error") {
          if (O === 1 || ((y = D.error) == null ? void 0 : y.http_status) === 401)
            return {
              status: "error",
              data: null,
              fetched_at: null,
              source: "none",
              route: p,
              error: D.error
            };
          S = !0;
          break;
        }
        D.status === "stale" && (A = !0), D.fetched_at && (v = D.fetched_at);
        const R = Array.isArray((N = D.data) == null ? void 0 : N.items) ? D.data.items : [];
        b.push(...R), _ = O, typeof ((w = D.data) == null ? void 0 : w.total) == "number" && D.data.total > h && (h = D.data.total);
        const I = typeof ((T = D.data) == null ? void 0 : T.pages) == "number" && D.data.pages > 0 ? D.data.pages : h > 0 ? Math.ceil(h / g) : null;
        if (R.length < g || I !== null && O >= I)
          break;
        O === f && (h > b.length || I !== null && I > f || R.length === g) && (S = !0);
      }
      const C = Math.max(h, b.length);
      C > b.length && (S = !0);
      const k = {
        items: b,
        total: C,
        pagesFetched: _,
        maxPages: f,
        pageSize: g,
        truncated: S,
        sampleSize: b.length,
        notice: S && b.length > 0 ? Ei(b.length) : null,
        byModel: Ai(b),
        byGroup: Ni(b, u),
        byApiKey: Ti(b),
        byAgent: Ka(b)
      }, x = v || new Date(l()).toISOString();
      return b.length === 0 ? {
        status: "empty",
        data: k,
        fetched_at: x,
        source: A ? "cache" : "mcp",
        route: p
      } : {
        status: A ? "stale" : "live",
        data: k,
        fetched_at: x,
        source: A ? "cache" : "mcp",
        route: p
      };
    }
  };
}
function bo(e) {
  const t = String(e || "").trim().toLowerCase();
  return t ? t.includes("openai") ? "OpenAI" : t.includes("anthropic") || t.includes("claude") ? "Claude" : t.includes("antigravity") ? "Antigravity" : t.includes("gemini") ? "Gemini" : t.includes("grok") ? "Grok" : e.replace(/^nexusmind_/, "") : "Roteador local";
}
function zi(e) {
  if (e.length === 0) return null;
  const t = [...e].sort((a, n) => a - n);
  return t[Math.floor(t.length / 2)];
}
async function Li(e, t = {}) {
  const a = t.now ?? (() => Date.now()), n = "local:router-telemetry", o = /* @__PURE__ */ new Map();
  try {
    const s = await ca(e), d = Array.isArray(s == null ? void 0 : s.recent_events) ? s.recent_events : [];
    for (const i of d) {
      const c = String(i.provider || "nexusmind_router").trim() || "nexusmind_router";
      let m = o.get(c);
      m || (m = {
        id: c,
        label: bo(c),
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
    const s = t.qualityBench ?? jt();
    for (const d of Object.values(s || {})) {
      if (!d || typeof d != "object") continue;
      const i = String(d.group || "quality_bench").trim() || "quality_bench";
      let c = o.get(i);
      c || (c = {
        id: i,
        label: bo(i),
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
    p50Ms: zi(s.latencies),
    requests: s.total,
    source: s.source
  })).sort((s, d) => d.requests - s.requests), l = new Date(a()).toISOString();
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
const Pi = [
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
let xo = !1;
function It(e, t) {
  if (!(!e || typeof e != "object" && typeof e != "function"))
    try {
      return e[t];
    } catch {
      return;
    }
}
function xr(e) {
  var r, l;
  const t = { foundNames: [] };
  if (!e || typeof e != "object") return t;
  const a = [];
  try {
    const s = typeof ((r = e.reflect) == null ? void 0 : r.get) == "function" ? e.reflect.get("icons") : null;
    s && typeof s == "object" && a.push(s);
  } catch {
  }
  try {
    const s = typeof ((l = e.reflect) == null ? void 0 : l.get) == "function" ? e.reflect.get("ui") : null;
    if (s && typeof s == "object") {
      a.push(s);
      const d = It(s, "icons");
      d && typeof d == "object" && a.push(d);
    }
  } catch {
  }
  const n = It(e, "ui");
  if (n && typeof n == "object") {
    a.push(n);
    const s = It(n, "icons");
    s && typeof s == "object" && a.push(s);
  }
  const o = It(e, "icons");
  o && typeof o == "object" && a.push(o), !n && !It(e, "reflect") && !o && a.push(e);
  for (const { brand: s, keys: d } of Pi)
    for (const i of a) {
      let c = !1;
      for (const m of d) {
        const u = It(i, m);
        if (typeof u == "function") {
          t[s] = u, t.foundNames.includes(m) || t.foundNames.push(m), c = !0;
          break;
        }
      }
      if (c) break;
    }
  if (!xo && a.length > 0) {
    xo = !0;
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
function $n(e) {
  const t = String(e.model || "").trim().toLowerCase(), a = String(e.platform || "").trim().toLowerCase(), n = String(e.groupId || "").trim().toLowerCase(), o = String(e.groupLabel || "").trim().toLowerCase();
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
  const r = `${a} ${n} ${o}`.trim();
  return r.includes("anthropic") || r.includes("claude") ? "claude" : r.includes("openai") || r.includes("codex") ? "openai" : r.includes("gemini") || r.includes("google") ? "gemini" : r.includes("grok") || r.includes("xai") ? "grok" : r.includes("deepseek") ? "deepseek" : r.includes("glm") || r.includes("zai") || r.includes("zhipu") ? "glm" : r.includes("kimi") || r.includes("moonshot") ? "kimi" : r.includes("nvidia") || r.includes("nemotron") ? "nvidia" : r.includes("minimax") ? "minimax" : r.includes("qwen") ? "qwen" : r.includes("mistral") ? "mistral" : r.includes("llama") || r.includes("meta") ? "llama" : r.includes("antigravity") ? "antigravity" : r.includes("goose") ? "goose" : r === "pi" || r.includes("pi-") ? "pi" : "unknown";
}
const Kt = Object.freeze({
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
}), Fi = Object.freeze({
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
}), We = "#", Ii = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4CAYAAAA5ZDbSAAAACXBIWXMAABYlAAAWJQFJUiTwAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAOdEVYdFNvZnR3YXJlAEZpZ21hnrGWYwAALItJREFUeAHtXQd8VFXWv69M7zOZ9E5IIAGMRkGkGFBBUFBZsK0iNsDFgqKiawN7r7i6KLiK2BBdQUCqgaX3YkiAhPQyyfRMn1e+e18yIYSZTMkkAT///iLJzKv33Hv6OReAv/AX/sJfiBQY/ME7/O4POPgLEYMEfQt8Wl4e8eJ1eV9mx8gnNTu9LI/A6/ZW6ipsXvqozulc8+AP27bB43jwxwt6B2iisR3+vaCBgb4DRzTLO7PKjQZrhptm0MNgDPxQQOCAh+NArZaB8nrDu0PeXjEP9A6RuXu8O/6yPOv6fSULAECPQ8AfGlyg6CsCI7bLlD1z6wdCnHjY7oXUZdlzWDENWCpGIiKdFPtB2otfzQU9B6zthzn2xM2f9U/U3EcwjGflsYoXbv3PhtdBK6ejwAWIviAwN5g/3jnxkvGDEvfVGq0UDrCAogLySCYrXsXe9vn/xCuKi9EgMyC64FjxlzcNzb5l9KUHmw1Wid3rpRg44TRiIS7XKipFcz7KABcokftCgcELCwvxvxWk7qvVW+muiIsARx9vMNmIf1yW8A8QfeJyt/h7VpZ8+vWjTpyu0wsdXi8L70kSGIabnW7W0mxJL5k75VXQStwLTuHriwem37lEs7m80cziOEaEcoLd5WWG52YsbPsz2s/M3DsyY35lpQ4QBPc8HbkaZnS6qPTkmKcX/W1EHrgA0SczssHisBGQuqEej2EAt7tp+afTRlwDoqvZcu8/Mj/rEbfH65c7EJDDVDdbmDEZSctBz3CQHkWfEJhl6INh0JeD3uZgbsrN+hicMWGign9PvWKczeaSYF2MhZhH4qXN5t/BBYg+IfCRU7r1CqkQhAcWkylE/d8aPQQpPNEiMHNRYuyLBpuzS67AJwlQZ7XvBxcg+oLA2JFKwwExj6DD5LVYnc7Mjhs+8BMQRVaZGaOKgxpzlxNGIRGCfeXGI6Bv/QYRoS8IzK6orXU2trhKMDY8EkOqsrnxqvHzry5QgFYHRLdB4kAZ7Bh0I0bkrQYXoGerz9T+E6XVPwpFAhAeWLxObwVX94tHZku3vUt5eXl8IUFIgx0H3We25XvKrCA6wCL8LiL0lS8aX0xrX/5Bq3qmpLoRgzZnyM/hpGjmqtz0mTMLCuYuPnAAETlidp0toWU8HtG1HQ5V+MomUwOIDjhX6INQj2iwWJQkjnPPjuGs8JjLXlxc3OwEUXaL9hWBmRUrVmDfCsZPnpCXvK7JbEMvGhI3gQfhTaYWfHi2YvbiA2AR6AacTWZZcGWehf+RR0H3gcbau/PhG58eOiD1VdbhOnMHOIkAn2/mP/SRCkTZY9aXnhns9q/X/4a7PQcZLDzOZHS4mNsvy34ZtMrEiN/h6sE5WqvD3eUxYj4P7Kmq3wu6B45o9Qvu3JYTq3z1ZGUjdbrZAnw/FU1moNMZlcfmTUUKZFQ9Zn1JYLRqyaeLDl4Jnfs4w7Ahz1rkRrS4vPKvrh06HnRD8bF7nclsELGnhHrC8SZDdwjMEZf+4KFjbi81qrnFyfgTSTbo/x6QrJ390o1X9ANRRF/7Vul/FRXbio+dfkIiEaKXDplYJouNmXjlkMWgG6vY6/WkBmMeOAxb4kBSBiIDkrlUxcI791brDYM8FMsEcqggn/ypegP9xOghB0Db5AdRQF8TGBGHvOizdW8nqBVmmmHDUZgwEQ5SX580JmIf8YTc9FSD3dXlMXweQVUU7UFKVrgaLqdQNbx89xYhAy7zeGhk5XU53gT0zTebWhSH501dCqIkh8+H6Agncz4pOjYhJUbBmZwhnofVm2zslLxYn+MjbBPDZHen4l2MAJp9TVZ79YpWzTYcUcARt+nVe1cCLzXG4vKErETa3V46O1Z5M4gSzpvw18M/Fe32OpwH2SBepY5goIKbHqcatWD8cDWI4F2SVeJkpovpJCRwcLjRFK785bTlhmfvWkS7PVOsLg+NhfFsPAInDtYYloEoIVICB/Ii+TIjwgWXGvPh7vJr+sWrMTZkW5DFTzeY2BnD078CreeEde8khSyW7oLCfCEf6GuaNoHQgcaFOvr41FliCTHH4nJTIEyPm1YhAetP1n8OouT0iESQoxvTP9x9zZX95LLXD9QZjgl5eAOMuBgP1Bh3v/b7gT0gMluOWbB+l/GmQSmfy4XkfR4qNBpDJYlNlCmve7uwIObxogMmEIajwElRiq6+V/BJcMDBbAehgRuX/f+YPCYjXvNpdZOJIsNw4CDAic3KSJImNuw5BKKEcGcJd/zauycMvGZIenFlk5kRkwSOXAGQXQKNSgpcFF2imf95Hjhz7XAUJ2Ia/N+37z/ghBoljChiIc5+jOHzyKKMl7++CoSeDYm73rjPUWVsCegv7R+nZK/712bRurIyT5Brcpzro78VZs8ekVNS1mDywofngfDBYji2O/u1764AUUI4LJrLYX5oVFbMhPyM4hNQpWcYBrd5vMDuoYDTS4FaGBjXG1ty2I8eZL6cPGoQaCVuOC9KQ4WG2X20/G6lVISIG6Jiw4IktXTsgyMuTgz1ncYNiRMRJMEPfEXkUPHUQ+K6QfDnIKbl5ZEPjh1cUtpgpCMkLhOrlGJFpxs/BFFEOARmhycn8z+8bUJDcV0zxfOXbtOaGYkXV+uoW8bkHdk3d8qToDXVNRxWhY9cumE5DNE1hWE24RU6M/PYmNwfQCuLDvpeHqtIhnfh5YDOCFDWbD4MgoOzdb+aNaa6uEpH8XE8kigXC7kV5mXA7pnfF30HohQpQwhLyRqcrtB6nB6Ch+FdEoyH4yRUfrz9YhRv6F65Zzdolced850CgSPQ+5sOj8mMVYVjNoFktXzE3ML89FCOHZuboEXcJxAUAh7YXa3fDLoGpzHXv3bP+oZGQxwvZJFyNmiWpdO1cmfsM0uGt10zagGHsAh8cntxvcdDuUM5lsAAr7nFwbTYHEM978xyPnnNxXGgldWFNAj/XLfnuN7lKAIh6wksXtFkYp4YOWglaJ0UXb6bzmzJxLtwYwmgi9Kut2zt4v7oc6p43q2zhR56nLdVHQ9b84XEpXLi1OQrqw+kgR5IzQ2LwEXw5m6a1ofxFjhks1iZzkS+et3wuj0P3HgjaJ2dwWQU56p7/re9k7OSNRi0jUOb0XD6KGSCS5ZMG5MT7NBrB6bl6G3OgN9LSRKsbXKfAv7lL6dUfXXLuEGZ8bJPGu3OiAIE8CWpZJWM3FlWc82CogN60AMVFGE/VKPJfpINc6Ii5/qJOj2Vk6r+ufLZv0M9ql0ud3UheumOEy2Hy5veFKOkqJDA4rUGGzPl0vSgq1hvd+WQXaxgG+3V7zhxoiXA18SCwkL8jsv7HatostBEmOZQKzBGyidJndX58ahP1iBbOwylMnSETeDDjYbNaokQtJURhQwSx0g4OWgSB1Mdb9xXDbVOPMgzcH7qgvd/fCopQeNimdBWMTQzAI8l8t65fuRFXR03Nish2xnQ1sagRWA9HuBLTql6cmJ2xYkGA03gkcldZFqqNcri/q9982DbNXuk/ilcApN3LN/yCk/IK0EmGwgTcMEQduh0h7Zn4vczr3Qvv2vcJaBrU4qTR5t3FM9Uy8WhzXCoydcYW5j7RuT8BLpYxU4PnRToclIBCQ7V+FWwWt2QL9z1S5PVloyHm/vbBi/N0jmpWlYy92NkSqL36rGiunAJjAacp3zys9zs9LgWAi5HNtyZBwkAb0qU1jbTN+al7S9/6vYXQNemFD7umy3LpCKhiQnRbILDjsGVlfnGjcOHggBUTFZLNYFy/hRQwTrSaEB50GdVOcAfquyJW2fw+dhkl5em/RXMBQPNAm92Sgzx2Zq9uaAXKhcj8UVzxMAe+FAhEPB/TtLICZplwtb8CGgvVhkslERILGh67V6Uc+xTVDo/E2c2/bijdHKCSkpwvC04sBpDCzNrWO6PwE+8OCsrS0B2kWwn4BHAYnOVgDOTg1Oqvpw4NDs5Rf2FzuL0YpHZqky8Qsw7cLp25sy1e0+CXsjSjDTYgIhBpjz/5ZQVB8tHDEyOR6uPCVcuo7IQi8vLWCz2i5n3H2CW3DJmMAgQ7J7+c9F2L8uUMiEOSusqBilvXX95Ieh0zkgVpcK6WH1eFtgWHziJtFrfCubKXadfP6z0dLWeRiYgCB8sTmC4G+C/D/9g1Weg9R17vBSmO+FCbsXd892W3djDH2FyqfBgjEyII7surKvAgUalmqV1Bub2ywccPvn0LW+0Xbujls3J0iW/l43PjFXgbGgDg9XCVXzvyNxvQadVzOPx4pkucrKhDK/wPR1oU4AMr886XFrZ6CtQCxtwctJZWrU54ZklY0EvlqJ2Nx7MtP0QCc99eVlNk/Xh7AQNiQq3QZhA2mhFg4GSCwRPWt6ZecKflv3Upu3V5c2WDXAFhaTcIPcfH8PjX5s0FA1qO0XlLjbOG+ASPBhBqqtp+l+He3tL5t+y0OO0XwQfMSKWSjEMlZceR876ZVN/0Mt1xtEK+CM5SeZ/+NNHr/+8P7V/nMoNA9e+z0MGsidR9kNtoznrB6hlb50zZRQ4o2VzE+mTo5XTMhKR8yOkayNZTP/jisHfgA6reFheRoLZ5vB7ggKa3AdbPO2FZounFeZnxKufN7lgRAWwkYwXnaxRkL8fqrhhcdHJHnFmdIVoZnRwLPvZbfvqeY/9WyoQkb/FKKREJCwb2sx4aa2ezk9WbK18djoijk/LZj5at8d6tKTmI1GIzg8oiwnIHeJemXhpe+mp0elOJgNYOBKxEJTpmpHShy1YsADcXzjoUFk9lLsgEmcGAHwCJ6wuz69jP1uzCvSQM6MrRL2YGrS5IpOeWzahsrx+8sD0BJLBsLAVMFQc3mB2UBigbnO8M6thRn4+0nrR4AgeK1n9WGqckmJCFAVIo549YsjStvMRy0wMxOVJkqAZr6QOHfuUqPZ4aVUzw4ssQsSx5sRYtTFlwVeTQJSDCKGip3Ky0IojCpasW73w902CBAHvoFopCVsBQ60UoL0JqhrN2iV3DTftmTkJ+bLdRUWA3nSs5mG1SBBSqi1crLhCLEieVpDJZXCMH5CcCFeV32MbzC0nFh844NW/evdvjdCdGaEvA0AfPDUgOZacvXL9ANCH/T16MumOy5FasKKYVi5cdtnJ8tobB6ZoSQxEspqhY6TeQOVkxP5c//KMdfAj9prFqz7RSMQGKjS7GJgsdjAyLXEy+t3poeIDRZLsTk+KbuH0GofDM97l9jKRODOQ8ydeKSWPlFRP/eJ/Zc2gD9sw9Va9K+exmQb/ff/FGTukfGJYPVR+8DD9uEixEpA4EauSGues2Zg0UBw76P4r8vbBsGRIp4todkfq2z+M2j/3b+UKIS8zkKmECs5gBCviTgI8qB5ICGx93IvLrwV93GertwuauZdddc+ECZPyM9eeqtOjUQyrMgEdjAIPqSo5DQP2boPDISKCJCD4Ts2IV9H8Rz/l2d6e2VjXbIkDPQAvlLsDk+McxCOLkDjo89ZLfVGxzhF5ASTqzJfu2iomyJH1ppaIozLhQAhXVo3Z8X6cTHQvdGvLQJQBwy9UhlZBvrVmT/KzW47oQO8RN2CiYV+2JGhdzfdNGDtpcL/NZQ16AFlmyBUAkQCyC0rIJ0ho0rIYhkX93XHowxa6PZ+nvPXj/SD07M5gCHidR3OT1XKZWrxwz9Fa0DpubOdj+5LACL6cK7b25Ts3S3D+2AYjXM1Ez6/maIOCLCE3NRbHHlqExjSqcveenByZMpHMjBXKhg5NjxmeGaMYqhDw0qVioQR6DUGtwbLlzd/3z1y8s6wctPnNfef2NYF94AZk4z2TRl5dkL7tVHUzBpXjHl3NUQYbIxFh207VTb9p2cZwyk7OWp2FhenCRLMoZVhqTEGaWnxlboLmchh96ifmkzK32wsc0JkGPX2I0wH2jILIIIsgRavEbSxzaOqvG64oKqpsT/U9XwiM4CMmU/fy9M1Sgj+2zmjtFdncXUD7nklLUDZKHl2cBEJcvXcOGSJJiAWDB8eqx1+SEjs8RizKV4kFMVCFJ8x2J3BC+99NUVxBQUhEgs4ktUSIf7v/1OyHf9nx7/aPwfkHboB+m3ndmPGD0reU1RsYhpuL7Pm6mpnEGDn+8dYj+U/9uvcP0CZyOh5QUFDAG8ia00ZnpY0ZHCe7vl+scrhGLNI6vBQw21qJyeXHsN0T2ci0oxnsx7y3v2+vTjwfCYzQng9dv3DGdjGfuKLB1ELhWGT+4J4E9DUDt5f9fsBb393q+2zOVQM0iXzp0MGJ2klDU7SFKqkwE2NYgdHuAjbIZqELs0cGPkktB+9tPJD73KaDpeA8ZNH+wK3m1TPGTbr+kv6roDeLwVtn+XmzmlHUrMLUsvpkk+X30f3ib8rUKi8mcVyKen8gd6iHpnslvIBi5HEKSbXqn0szQAfZ7o/A0VLvo4VWu7mwkHzkqvQ9UKO4RGexU8T5spqh7EM9Q2QCHjA7Q6oJiCo4dxukWFyMAmzfe3LG9T8Ufdnx+84E5jwvc0cNTDhYbyGzSJk59bbb7DBs1tddVn2bd9A7H7rxtuFZSd+U1jUzqH9GJL7iCxmt/lMMyOGE0shESI45T+vNB0p15jVTWrvTBzSTuLYDR56Y+vag5Lh5LNXqhHG4KbeTouwCHm6rN9mtdRaHHvqDG2U8YeOqkvJaAUnqYkTihh3Fp00mMc8iIoU20tlsO85L9hyAURkQXXATEGmg790xbD/jdA8w2N1ePLIcqQsGKEFfBOPUMUIeoDFgr9K37NlV3bByv65pjXb0LTUdFuBZxEU4awWb3n9gv83QUmDzePy22Uf2li98xkBFASXAo74xNDRZ5VIRHP22+UUzoIWm4TWAg88n7X/U6VsgGzPyCEyvMzv0hxoNeomApxfhvObqFltzcYPRKCZ4VrFM1ryqrMFSW1uLOqMEEhNn9ld4bNrLiUrJM3q780KymbsG1tqbSyUTA+hkZ/UtzuaTxpa9J0/VrtzTYlu/+H8lDeeeEVikthMYRXr+8/r9nhqzlYFehqjJN67arINXkIRKiRi69JDpg/QlEfxdIuSjDThaNQX4IyAJR5XeahTwSN3BuqYqu5s6bXI6yw/Um06lK8S1q4816DUikQ3V7h59YtoGCUleQzF9LUXCAxdhgeMi4ZNcHjYfjoOHZvU1+paDB6saN5ZWNm/c49KXbTiqs7edEtF2P2et4Irnbl8JI7VT3BQdcagsWmgL2QFIZG5pQrEAZHAgECFFJA8pFhTACVCtN5FtlX3n9QrmEsugzgCdGUAB2S1Fec2lOuuhww36jX80GrZUNdHFK4qLbR1OiYqye44Mdr73QFNFg1FDYH8SltdHQAQVwkmphqJLClmuzeHWHdMZN+6oal55Ul+zbcmuWiPoBXRepcSTk0eIX7/mEmutzsB5WP5CcPiWmQRymxi5CNrGPMpoc5zeV9u8Znd148+VDdTBZUePdovVRgrM39/vTh7er79W+UhunHJskkqW7qFQUSAgeXxowre50xALbYHGPIyitGo9GJdkBp3h3rNkLgKDmrQw55Np3W2gt8GVAj5QycVI43ToDJbiXXWm/+6ravi1uMF1oq23B0KvErQz/MnZzqo2VlhYSFRWVpI3JyXxaqh6MesWiIxuu/Tq/kkKEgNqL8Wo3TSt0YqlysvTYuU2j0sOLyCHbyP3UqwsUS6UJKsVIopihAxghFDP5kOC86ECjsMoDLwf/I0FqGUG1vnpaIoGDshJOk4aBmrpRuhUQBq920vTqGoR9CKQ9wpO5J/XnKx7/bi57tQ326tNnQ45b5xFfalIcYVmMwsKsJMyA5FilBM1uJUnc/DJFp6HFBFeEmrPvCyZkj8kUSmwehiBh6FlMFgfK+MLtVdmxWrdFIvnaBVPQ6WwV/UFOEFZimVOGe3eJi9Du1RSQe2akpoqFY9foaeclfsqm3VaucAqwPjOdbUtzmDXmzFjhqennEnnuy86KFzvzGqpajIHbcvfE0BiisC4FFmggho+EkUoLUiMfm9r2QF90dDVhgVezRwFMC+PIGwnG40OeEmDWEg2/+9UfZ2HYRukQkHt6Yqm+jKa1mlIQt9obrEc0dns6oED3UVFRb7mNnSXl7/AwL3QDBgcf+TSoSs1QnLin0UZ9GURIfNQwudMQSiOWCCVCoEQiiMk+HnwXxbHWB6PZE83GjdkvfbdBNAhln7ONcGFg/aco/X3TXzimrzUN043mwE02VGzz/MujNgLYPjQa5QWq2R/31NaeNU3W7bBz1Bjt7My+i8EAre7Jr+4efTE24cN/N5gcUgtLjeNY72f7dEWvWH6aZW43UUBg90BPDTTZwNJ0wydEKsiaID9GvPkv30lMu3ZnOdzOowveY15aUJB5uqZkw/318r/UWuw4ZziDEN0oA+A3IsCnDSqn/tColEJfhOzpDVdI49JUUvVPOhsh1p9r25wCC0J3O70MCTL5Nw3PBt8vP347+AMtztvV3Br2LIwX/ng8IErU7SKsad1Ji65LEh4kCFgDJFGggtgPfJuaNRk0HdOuL174l//7nLf5xOysgQjMmSDL89MvTldJZycFqPM8lAMYYQrHJl53U3HCQZUiJcepyZX/O9w7vSfd58AbfL4fCMwt2KhyYBNNB/68JLM5Dmn6wxcDiEI4mtGhW3QKUOWN5k3iXnkCBRhAz0F6LfB+VD+xcfs4z/4IWr00rFykKMkysMaI/PmXJysvWlkpvZGjUiaxyNxgcnmBFa3t2NWZNSAqhmz0+Mo3pxF7e9+vhC4XQvccO/1912dn/ZJjc5EOqELDQsuZzl7JDtJi32/v/TGLcWmtR/fWuA5rbeAHgWGMahqMSVOfVg4918Xg3PLVDo7O7B7h+f2K0jQTBiVFT81LUaez8cIuR06bExOD6CjFA1Ty0Q67bP/ie/4EH2JdgXqzQmXj5h77aWrTSaLymh3h1SYhlpFJMilpBfQ257cuHX8FygfeNEcqriqCdX09rxmDYmM2vWnximPCR/9dAjouhbJN9btRL9v2JDkdI1ozJjM+KkDk2KukPHJGIvdBUxuD2Co8AgOGQIjFfNxKJz2pi1cNqzzTXsbPgWKemHCsOTHx+T/hrF0XqXeSkM7DwfBnosFNElgOJTN1K+Hqq+dsmzdFvSx7c1ZNTV6UyLuTwGDPJEkCIziem1FMc0HrWRI5OQ4VYno0U9Q76twCs7OWuXTsrK0V2ZrhxUkKm9NS40tjJeIkixwdZsdrtbkvTM+7XagiksYUyYStQrXgT9qnxr62SrUb5obWwD6hsDcAEAXpfjp6wZ8nSSX3HRKZ2RJnGRDGXjoNaLTYhVEo9W++qlS700rVqzgPra+PnOr3toy2osI2EkRQ328EhQSYlelbnVenAo1MQNRRSuRsSStvEE8rz35/Zz86GBX6Xz8iJwY2Q1Zmfl5SeqpeVrNxBSVLNPhpXCjwwmgy5YRQqGeEqP0FJVXPbtNc+k7be7OszxbvUng9pfeO++GhQVpyc+XQwUKUQMLJVgPZypB4kR6nNL1+baSUbNXFqE+Gqgdv7vsmds/gorVgy1O9zmB/7ZibGJdcdUYKNITr85OXm5ze0APgCuFzclI8iz87qBqQVGR7yaRCtdzolBIcZuoAgNyY9WTRvSLvbtCb//u97j8F/wRtuNFehrtcnbdnVdPGXtJ/691eqvI4fWGokAhsNCvy6TEqwmLybU86eUv7wCtRETXpI/cP/Fvqf2Tfmw0WPzlkbECxMtx7OfUl5ZP0b10V5XF5kphe/C9obJED0yLI+atKkp9d8MfNcBPIlw3cI4cB0G4RU87C1CWCLto0oiB1jfurbskO3nl6UYDz0lRIBTiIttOzONh6Ula+09b9uW2EdfXIQ5D8nvwRVk/NjRbvP6SBCmWpZM0chMi7vQBSZoYsTC18yhAmeyJl4mRAyNcluoXqEUjVPKot64rrN46e/LFbc8aLYfSOeWhIMimXT1FYF8es7f8hb8vu2d07h/QAxVvtrsYPLR2RCyStf3iNaTJ5VwkmvsvxfQ1B0+0XdMXQYEKWsHJ41WNFOFnEwy4kqgBSVry0ZV7UEdXoE3SZrYFJc5avfEyEX/xgRODxQKeMZQ9ItBIwklhT1JI0ATyq0xBRZEsrdNRl2cnHtww6/qJoK2PGOgD9ASBuc43L00amsa8O9uKUeCO6mYrzeV4hZCkDp0aqEgby0pQmz8rKk4d8vbKh8CZVevrY0kbF9y5o6zRJESD6ecyjFYpI4tLKu5etONQPfogTS7Od/jprCOXCMHnx09W7TpccX2iJvjWeijxgKGZJbct+k2Sm5nAcg1lsHObypAYTqLtda7IiFvT+PyMR0Bbp17Qy4gmgdtNn+NP3PzG/DEFp4/XG8VeClXTh8Si0KplstCqdXhf5D/2acycX7bVgTOr1ncPeP1b59AEcQU6IcCDYAyJ7xzy6dr/gLaVkyqXD3VQ5y44GKmlrpSmuab+sn0PTVG7aW6D0MCAlGRykjQPDxuk1mCzP+DHa+WVIm7vqHMnBokDXo3R7uXxwPuVz96JdkpFhQC9SuRoEZhbtR9OuFjten9Og0zEe/K0zkDxWiv1gyo0yM2oFAmw1Fhl7fO/HozPf2fFC+DsVesD9q/JI3L6J6sWNbU4/O6TAOPrdP9kLR03//MRoINNenGKNt+feWR1ehyLWyswyDeLjl6bkxKH0V3tEQG50CnoF39q/KiD6E/F44v7sRi7QSMRoP3az5lBKHTbZHNQUj5+f8Mr01Hr/nC3GeoWuktgRDxuELfPmTR39rVXNJ2ua451wPgZFoqsbS3jZ3JSYsiTeutc6ROL017dvEcPzl61PnDs84Gr84+X1uhpf9vGIc9WWqKa+HLDoXzQwdhHEPOJNH8zzerx+PKp6Dc2HbDsLK1+V4qy0LsAvDdeZ7bGlD5+81vo77SXvhlPseTCZIWE9CeXkd6ht7kYl4O+yvrWzCPgTDfdHkd3CMyZPwsKCviWN2aeyo5Vv1de14wUnpBkLVq1GoUES5OJy19cu0ExatF/PwBnnPad2R33efMr9x46VW/AUP/Hcy4IJ4tGJCRP1xpembF6RzHo0Mw7Lw/w5WKB5pxToOyQYlhz+xXgfUZ9vGpecrzaRQfZI8Lp8VKZSerHP75hdAr8k5/wwtIFh+oN1w5I0ZKolVLn41HVD/RGMXpTy2Djm/dXgV4icrcI/MbkEfEv3DfCXm+wZJocbibEAm2O7Q5I1pLbyuvuEj/7RfbCdWWokxknX4H/Z6TqHpvyAgwD5rMBwjCQWCwh4JcOfnfFs+DsZtvsCFVevL9JhxLTt59uqOnwEbo/9v2+kqnxSkmX3eURhyqrN9L3XTnoKGjNohCMXvTL+jfXHMjIy4gnoXZwrtkFnwF62liD2ZbMLprj20izR2Py3SEw8+jV+YeLKxopnKuCCG3VxsrFuFohOTz7y92SKUvXo4YlPjkZaH8i9oe7xhWoUuIWmALIXbhi6JwEFb5ofRnqGH8Wa0boJ1X3d7rPrd1F7l2pRFTR+Z63fblpDU3gp5kgQVzUP6TJaFGWPH0rYtXoBvjTv+2uvvnjLYIUjdSMt/ZLPJsboQboNIOXVDXL2I8eck2YkEWC0HeFCxvdksFms53PC2HVcjVlcIUNTNUS20423KD959ICqNj4bJauHPME9FmT0y7L2X+6Tk/74xBIsUmPVROb/qgcDt2D/tg7EAq9BS7vudaPQkiCow2minMvCfAf1h4tTE/UoF1HumTVNq+X6hejevyDaSNTfa+7oriYkc5fopFLRQflQj7ub+MSNDlKqnXE2uvGO2EY0bfNbdTN1ogviPyiSgFfEuw45HBIUctxCQ/fNuuL3YIbvvxtNTizyrpaIdz+RB9Nv6ISDgTFI/y29GWlPB7Z3GL99zWfr0N7JPpNOB+emjAG9cY45wY8EtRbWqr83XzOtn01uuqmr2Fgv0sWihSoU40G5oHhQ5BWzXR4N17cM18UYHzyB8i1CLTbSudzW4ncTH8+dZTh2xsL00CYbR1DQcQXu0poE/JipSTFBNhxBQUH4KqFGjLzw6FTY1Je+qYQrlrf4AcL53D7E+leu/+/dTp9IsGV8p8LZM6oY6SVGS9+Oxuc6Qp/DgbA4Lq/gDpyXMVKpDV+TuEcKunvrrwzK1blRKYX6OphoWLZaLZoyh6/5U1wZvcYzuaNf+aLW8p1lvmpsQqePw0btaI43miipl2VW/HDjIm+LXmjRuSIL/TmjhMtv/y69/KBKbHtREYlHdC5DxKVUpCeoCZ4fGLVS8Y40d3fFW0Doa1aBE7Z2v/IDbeTtPcGL9Ss/ClIFAwBonvPXroTDQo3IfxdbFpenlQiFsb7+04mFIC1J6v0wD84Qi3bVzw6LUZBsEE8XA43RSUlqp74bEJhcoePOZv3sg9/erOmUndtdrzKr4aNdoUrrW6mplycfvT7u8aNBlH0X3dnpuA3rty+593N+/P6x8dQMDR5rNro/OFArf65J9fuvOm1Tfv6pb24/EYYyvJl+IW0xwL6ee26kZkXZSYub7Q6ucbinQ9CMi1ZpSBXHym/atnRo44uro31jyOyHQG2kUVlc3JC2mVuz/RlRfv1DvtqfpDO4Cg3u6zBwNx9TR6yc30uVQTOdz4QatgfbS7ul5cSjwIbrS7ODkAZKKW1zdRNQ9K3Hpt3+xQQJf91dzW3QBn1kVbUcTFN9oN/0CW1ejZAlzsWBroxHsusSHzl25tBkNKNZbePnX9VVuLrLe5ziZwqFXveeO4L0YKuVydnctEfzXGVVDdhwVKBhHwSeB3Um1nvfD8fnB0qbB8r/av37GYpehh0fpzTXwTJ6iSNlAfDmg/AKNinoK1uG0SIaG2r0xlsp39DAbc/keXN+4tP1hmwQC0MkdyNU0ub2ogbdFPHixLU19o9/tUEC8tYFwSP1XInf7WjeFy6WkEGY9VOD0WlJCufbHOAdER7sCTmn0svb7DYHsuIU/I6b3OANt1qMNo8crHwE7SdD+ima/N8qeLnNmis+ucdn9ptzlyA+S/Wgk4CKgc6SOat2erLfQo6s1O1ikF0AHMW6gwmECKgHlFkY8FWFjBBWfWpehMz88o8n1bdmTicB2vIOyvf+3TrHwMGJsbgrcVpWMfWR/x6cwuVpJY//9Pd4+8G3eg7fT4QmMvM2Hj/DVer5cJZFrfX7/5ESO6maOTktpK6mz7eXGoAwWU6dnVBpkIu4Mf4owhqBrO3qkkHQgNHqIeW7xo3ICmODba5CEocrDdZYsrmte/i1vl9uM/mrtpxCpv7L0KpkBxQinh4xw3F0DY+DcYWkKWR3wW6gfOBwMS8wuyYsYNTN9YYrF48ADvikQRhdrnXj/nkv/8Foe0/xF6mkQ5ocfrPv0IeT7VQUAFCBwUdGN41h8tuSlBIg+472Mqq1U9+cv3YpACHtO8ap/3nksuaHd6nMmJUZMfJg9yyOQnqoYWFhRcsi+bclG9PGlNVWqPzm5mBgOzHDLWkJW3BsmtBGPsP5cZoxtkCtBdEnXrKjJZKEB7w65f+tsrLMgeDNYxv9VUbmHvH5CBftT9W7QOnLQ9687s3lu4syR2YGtuWdMCxbMbq9ta01QFHhL4kMEfcxldm7CrXW0Wk/8wMbpOLAWmx5Ftbj4e9/9DghJhxgXb5FvAJUN4YNoE5YsxZs2lk/yQNTgVh1cgB0mC2qMuf/vtrwD+r9oH7bs7P205gDy7ClSrpkYxYJZ7TP4l4ZuUR3ybSEaGvCMxFiI7Pn/osSYHL6QAdWuCn3n5aBfnjnlPXzF+1A6XehJXQnKqS5AUqCaFhpCFNrQiHRftArdhV69pRWntdokoSVKt2QFadFCN9yo9W3RntLDvuqSWXPLBya/oDX2yKg94/CnQjK7PPVvC6W668LC1B+1KT3X+ECL6RN0Ep5unM1N9v+Wr9JhCa3PUBu25wqkohEqgCHaCWisHasrJGEBmwkR//stbi8PxKtlZidJHViJHljSbm75dn7wWhEYqbxEt2llR9uvNoU9tnEWd79gWBOQXl2tFD9lbVos2W/WdmJMglPJuLeiz91f+gzSnD3eSCHZKkGWAPUsEg48kibUbW6qt+afmkjHi1o8sUH9DKqmU8XD1t2rRIWG23Unl7m8CcP1q3cPr28hroqfITIULhv0S5lGxqsb+V/OKy90CEmzrmqlXjoTco4PcURbNlOlt3ShA5zvPJ1sO5/eLO1n79gcYw/qFDm4NG36KN3iYw/cs9102GNugImvUrdxmlSEAaDdavs1///knQFjIEESA/UTPOSQU+1c2wzqLKym538H7wp53QAtA/q5KKyK6Kfr2Qm9wRE6sGvYxeZ9HNNusUGHnxd29GCCkvkorXZb77450gch8sZ78kqqQDuyqy5vFxtHq7W8nA9Ri96P2VryhI8iTdVbsk+E0TKUgGvYxeJ/AVGUmJLm+nlQUpISRJXCaX7FY+/imqBOiOg529aUi/WDmfrwx0AMqk+aNGH61moJyv+JnVx/MHpmgDbqFrg9wkXy4YBHoZvU7gpFhVPwEPB+1btLMA9XwCYqmgVD3/s+EgRB9zVxgYLy9wdFFBiJaZmEfWguiBem/XLtfXO0vGIXcq6Kgtt7IRVquWg42StKWgl0t2e5vApGLeJ/2qTI4FOUkagk/iIC1OiWnEghPap5cOBFHarfOqjJTJRkdgBYsHQzbNNk8liC6wO7/dvLHZ4fo8Raug+8WqgEYiBJlxKhgZI/74/Pc/RqxYsQLNum4XuIX1UKD30b6X8NwHb/hw5eHqxe9uP4SC5FEhLkLlM7efcNNMdqCkSKWID5YfOvn0Y7/seR1EF75GZNjkQRmx43NSh5bVN+94b9dxJA7aNxYBvYi+7NHhs2391bxGDOSY3zwpx1XWZA5oc8qFfLDuRNWt93y37XvQMzinAQvo5ZXrQ1+2ADyr7VCUgF1KWHNdXrpLhwI0acD6k/VVoOfABvm713C+BPyjBTZewItrC/AHHFSk92il4lBjwRc0/mwExh9fu2cjQRAmlg1czI3YVkWl2Qz+H+DPRmCutcPKI2XzFSKh/5wu6OfGxQKQpNXawP8D/NkIjICdXr5lSXxiDMW0Vgh2ZNVMnExM7j/V+Mzi6O/Kdl7iz0hgZgEk8s3/2SVPi1ProIcMg4SmUBd2FKRvdrqXDvvgx1dB3yqYf6Gb8BWmg4oXbl9peWuWddXfrnwY7XnY9j0f/IU/BTrmePkcDX1p+/+Fv/AX/kIY+D935gjnRm3Q5wAAAABJRU5ErkJggg==", Oi = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAF80lEQVRo3t2aT0wUVxzHv2/+7NZSWFd3SW1ql6BBuHChxZSmloQYgYsnD/bghcSLJ4LhoMcejMZIYoIntQkHL00kMR4aFTBAk5pNw6VpCQfJ1qiEP5ZlYXd258379sDshmUFlmWApS95h52dN/P5zvv93m/m93uCJNY2IYQAoAMIAmgC8AOAbwHUAwi5/+1mUwDmAEwBGAPwG4AogH8BOFwPTDLXXbgAgEYAzwCkANgAHPfC3KOu3HvaLsOQyxQAoOcxr4E3AYQB9AB4716AZdIdl6nHZTTzBLhPPgzgJwDpMgJf39MuYzg7EwAg3KnpKXP4tSJ6XGYBAIZrX+8PAHy2v3eZDbjTMVRmNl+MTzxz2dHpenp5wAlBYX5KrSJM4a+i0M2Nzk0BaDcAfJedin1vQoP22eeo7OiDUd0AtTyDxK+9kHN/A07G5c41A0CrADDqitD2mR7CX4nDPw7C/KoFQvcDVJALU1gc6IQT/wegWh/wxjQAdVlv3l9+AT1YC/OLryF0ExAC0HToh2tgftm8+nu9YqDecB1BFH8fURDJt8f58VsRAsL8BNC0NTgEqEBprbOenICQUazpCCGg6zp8Pl/umOM4sG0bSqmix5umWSBCSglbKheSOXjKDDLTL2HHxl2LKWh60c5rGAZOnTqFmzdvwjBWhy0uLuLKlSuYn5/fEj4YDKKrqwttbW15AtLpNJ4+fYqHD3+GWpmF9ecvEJoJUsGZ/QupiYdQ1iKwyUwXtbz5fD6eO3eOlmVRSkkpJWdmZhiJRDYdJ4RgIBDgtWvXuLS0lBsrpWQymeTY2BhDoRA1TVtdQnUfheGnMPyEbhJC24qtOAF+v5/t7e20bZvZNjs7y5qamg3HaJrGqqoq3r59m4lEgkopkqRSiul0ms+fP2dDQwNN09xJ7NgdAbquMxgM8s6dO0wmkwXw4+PjPHnyJA3D2Gnw815A9snfunWLmUymAP7Vq1cMBoPUdd2L6O2tACEEq6qq2NfXlwdPMmc2kUhk1ea9ef3wToAQgkePHmVfX1+e2ZCkZVkcHh5mXV2dV0/eWwFCCIZCIfb393NlZSUPPpVKcWhoiMeOHfPC5r0XoGkaA4EA7927lwevlKJlWXz8+DGPHz++G/A7EzA3N8cTJ07k4FOpVAH8kydPGIlEvDYbbwQsLCywqamJ/f39BQ6byWQ4OjrKcDjspcN6KyCdTnNiYqIAniSTySQ7Ojro8/kohChPAUopSikL4EnmXjV6e3t55MiR3ZyF0gVs1RzH4fLyMh89esT6+nr6fL7yFSClZCKRYCqVouM4ef9ZlsXJyUm2trayoqLCa5PamQClFG3b5tTUFM+fP8/u7m6+e/eu4DwpJT98+MAbN24wFArRMAyvhOxMgG3bjMViPH36NE3TpN/v55kzZxiNRmnbdp5/ZJfWkZERNjY2euXgpQuQUvL169esra3NrfNCCBqGwerqaj548IDpdLpARHY2urq6WFlZudMYUbqAeDzOzs7OgggrhKCu6wwEArx06RJjsdhHTSqRSDAajfLu3btsaGjYn0hcW1u76dfYoUOH2NLSwuHh4YIXvKz/xONxXrhwoSQBO8oFkdz0g54kUqkUotEoLl68iIGBASwtLeXGCCFgGAZ8Ph/8fn9JDHuSzLJtG3Nzc7h69SouX76MN2/eIJPJFJXN8FRA9oln+5riyNZ1I6WwvLyMwcFBtLW14f79+4jFYrm0zHbzS2vzi04xdS/HcfD27Vu8ePECur56ejweRyKR2PZsTE9Po7u7G9evX0dzczPOnj2L6enpkuppAsAMgOqtsnNr7TWb15FSwrZtOI5TQiZRQNM06LoOTdOglEImk9mWQQCYNQBMFpNeJAnbtmHbtid+QRKO45Qkfo2AKQ3A7xvl7cq85bLTLwHIAyhAujVkhN1yzUErMQ1lS0wHusinuwcst7fuwVaCnbaMWyseAWAd/EL3/2KrwQabPYbKaLPHs402e4gtttt841Ywv3eLgeE9eAF0AMy7AfZ3d5n/Y6PtNv8Bp+yd9NWMHOkAAAAASUVORK5CYII=", kr = {
  // ClaudeLogoArtwork — reused unchanged from block/buzz-app (claude.png)
  claude: (e, t) => e(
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
    e("image", { href: Ii, width: 32, height: 32 })
  ),
  // CodexLogoArtwork — OpenAI Blossom mark (block/buzz-app, OpenAI Brand Kit)
  openai: (e, t) => e(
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
    e("path", { d: "M508.749 317.399C516.777 287.314 508.991 253.884 485.389 230.282C461.788 206.681 428.36 198.895 398.273 206.923C376.231 184.928 343.39 174.956 311.148 183.596C278.906 192.234 255.45 217.292 247.36 247.361C217.291 255.451 192.233 278.91 183.595 311.149C174.957 343.391 184.927 376.232 206.924 398.274C198.896 428.359 206.683 461.789 230.284 485.391C253.885 508.992 287.313 516.779 317.401 508.75C339.442 530.745 372.286 540.717 404.525 532.079C436.767 523.441 460.223 498.384 468.313 468.315C498.383 460.224 523.44 436.766 532.078 404.526C540.716 372.285 530.747 339.443 508.749 317.402V317.399ZM470.899 244.776C486.892 260.77 493.488 282.601 490.687 303.412L415.577 260.046C412.411 258.218 408.509 258.218 405.345 260.046L317.401 310.82V277.526C317.401 275.191 318.652 273.005 320.676 271.837L387.644 233.174C414.178 218.353 448.346 222.223 470.901 244.776H470.899ZM357.837 311.144L398.275 334.491V381.185L357.837 404.532L317.398 381.185V334.491L357.837 311.144ZM264.776 269.693C265.207 239.305 285.644 211.649 316.453 203.393C338.3 197.54 360.505 202.744 377.127 215.573L302.014 258.937C298.848 260.764 296.898 264.144 296.898 267.798V369.346L268.065 352.699C266.043 351.531 264.776 349.353 264.776 347.017V269.691V269.693ZM203.391 316.454C209.244 294.608 224.854 277.978 244.276 269.999V356.73C244.276 360.384 246.226 363.763 249.392 365.591L337.337 416.365L308.503 433.013C306.481 434.181 303.961 434.188 301.939 433.02L234.971 394.357C208.868 378.789 195.138 347.261 203.391 316.454ZM244.775 470.9C228.781 454.906 222.186 433.075 224.986 412.264L300.096 455.63C303.263 457.457 307.164 457.457 310.328 455.63L398.273 404.856V438.149C398.273 440.485 397.022 442.671 394.997 443.839L328.029 482.502C301.495 497.322 267.327 493.452 244.772 470.9H244.775ZM450.897 445.982C450.466 476.371 430.029 504.027 399.22 512.283C377.373 518.136 355.168 512.932 338.547 500.102L413.659 456.738C416.826 454.911 418.775 451.532 418.775 447.877V346.329L447.609 362.977C449.631 364.145 450.897 366.323 450.897 368.659V445.985V445.982ZM512.282 399.221C506.429 421.068 490.819 437.697 471.397 445.676V358.946C471.397 355.292 469.448 351.912 466.281 350.085L378.336 299.311L407.17 282.663C409.192 281.495 411.712 281.487 413.734 282.655L480.702 321.318C506.805 336.887 520.536 368.415 512.282 399.221Z" })
  ),
  // DeepSeekLogoArtwork — MIT © DeepSeek, Wikimedia Commons (block/buzz-app)
  deepseek: (e, t) => e(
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
    e("path", { fill: `${We}4D6BFE`, d: "M27.501 8.46875C27.249 8.3457 27.1406 8.58008 26.9932 8.69922C26.9434 8.73828 26.9004 8.78906 26.8584 8.83398C26.4902 9.22852 26.0605 9.48633 25.5 9.45508C24.6787 9.41016 23.9785 9.66797 23.3594 10.2969C23.2275 9.52148 22.79 9.05859 22.125 8.76172C21.7764 8.60742 21.4238 8.45312 21.1807 8.11719C21.0098 7.87891 20.9639 7.61328 20.8779 7.35156C20.8242 7.19336 20.7695 7.03125 20.5879 7.00391C20.3906 6.97266 20.3135 7.13867 20.2363 7.27734C19.9258 7.84375 19.8066 8.46875 19.8174 9.10156C19.8447 10.5234 20.4453 11.6562 21.6367 12.4629C21.7725 12.5547 21.8076 12.6484 21.7646 12.7832C21.6836 13.0605 21.5869 13.3301 21.501 13.6074C21.4473 13.7852 21.3662 13.8242 21.1768 13.7461C20.5225 13.4727 19.957 13.0684 19.458 12.5781C18.6104 11.7578 17.8438 10.8516 16.8877 10.1426C16.6631 9.97656 16.4395 9.82227 16.207 9.67578C15.2314 8.72656 16.335 7.94727 16.5898 7.85547C16.8574 7.75977 16.6826 7.42773 15.8193 7.43164C14.957 7.43555 14.167 7.72461 13.1611 8.10938C13.0137 8.16797 12.8594 8.21094 12.7002 8.24414C11.7871 8.07227 10.8389 8.0332 9.84766 8.14453C7.98242 8.35352 6.49219 9.23633 5.39648 10.7441C4.08105 12.5547 3.77148 14.6133 4.15039 16.7617C4.54883 19.0234 5.70215 20.8984 7.47559 22.3633C9.31348 23.8809 11.4307 24.625 13.8457 24.4824C15.3125 24.3984 16.9463 24.2012 18.7881 22.6406C19.2529 22.8711 19.7402 22.9629 20.5498 23.0332C21.1729 23.0918 21.7725 23.002 22.2373 22.9062C22.9648 22.752 22.9141 22.0781 22.6514 21.9531C20.5186 20.959 20.9863 21.3633 20.5605 21.0371C21.6445 19.752 23.2783 18.418 23.917 14.0977C23.9668 13.7539 23.9238 13.5391 23.917 13.2598C23.9131 13.0918 23.9512 13.0254 24.1445 13.0059C24.6787 12.9453 25.1973 12.7988 25.6738 12.5352C27.0557 11.7793 27.6123 10.5391 27.7441 9.05078C27.7637 8.82422 27.7402 8.58789 27.501 8.46875ZM15.46 21.8613C13.3926 20.2344 12.3906 19.6992 11.9766 19.7227C11.5898 19.7441 11.6592 20.1875 11.7441 20.4766C11.833 20.7617 11.9492 20.959 12.1123 21.209C12.2246 21.375 12.3018 21.623 12 21.8066C11.334 22.2207 10.1768 21.668 10.1221 21.6406C8.77539 20.8477 7.64941 19.7988 6.85547 18.3652C6.08984 16.9844 5.64453 15.5039 5.57129 13.9238C5.55176 13.541 5.66406 13.4062 6.04297 13.3379C6.54199 13.2461 7.05762 13.2266 7.55664 13.2988C9.66602 13.6074 11.4619 14.5527 12.9668 16.0469C13.8262 16.9004 14.4766 17.918 15.1465 18.9121C15.8584 19.9688 16.625 20.9746 17.6006 21.7988C17.9443 22.0879 18.2197 22.3086 18.4824 22.4707C17.6895 22.5586 16.3652 22.5781 15.46 21.8613ZM16.4502 15.4805C16.4502 15.3105 16.5859 15.1758 16.7568 15.1758C16.7949 15.1758 16.8301 15.1836 16.8613 15.1953C16.9033 15.2109 16.9424 15.2344 16.9727 15.2695C17.0273 15.3223 17.0586 15.4004 17.0586 15.4805C17.0586 15.6504 16.9229 15.7852 16.7529 15.7852C16.582 15.7852 16.4502 15.6504 16.4502 15.4805ZM19.5273 17.0625C19.3301 17.1426 19.1328 17.2129 18.9434 17.2207C18.6494 17.2344 18.3281 17.1152 18.1533 16.9688C17.8828 16.7422 17.6895 16.6152 17.6074 16.2168C17.5732 16.0469 17.5928 15.7852 17.623 15.6348C17.6934 15.3105 17.6152 15.1035 17.3877 14.9141C17.2012 14.7598 16.9658 14.7188 16.7061 14.7188C16.6094 14.7188 16.5205 14.6758 16.4541 14.6406C16.3457 14.5859 16.2568 14.4512 16.3418 14.2852C16.3691 14.2324 16.501 14.1016 16.5322 14.0781C16.8838 13.877 17.29 13.9434 17.666 14.0938C18.0146 14.2363 18.2773 14.498 18.6562 14.8672C19.0439 15.3145 19.1133 15.4395 19.334 15.7734C19.5078 16.0371 19.667 16.3066 19.7754 16.6152C19.8408 16.8066 19.7559 16.9648 19.5273 17.0625Z" })
  ),
  // GrokLogoArtwork — Public Domain, Wikimedia Commons (block/buzz-app)
  grok: (e, t) => e(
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
    e("path", { fill: "currentColor", d: "M13.2371 21.0407L24.3186 12.8506C24.8619 12.4491 25.6384 12.6057 25.8973 13.2294C27.2597 16.5185 26.651 20.4712 23.9403 23.1851C21.2297 25.8989 17.4581 26.4941 14.0108 25.1386L10.2449 26.8843C15.6463 30.5806 22.2053 29.6665 26.304 25.5601C29.5551 22.3051 30.562 17.8683 29.6205 13.8673L29.629 13.8758C28.2637 7.99809 29.9647 5.64871 33.449 0.844576C33.5314 0.730667 33.6139 0.616757 33.6964 0.5L29.1113 5.09055V5.07631L13.2343 21.0436" }),
    e("path", { fill: "currentColor", d: "M10.9503 23.0313C7.07343 19.3235 7.74185 13.5853 11.0498 10.2763C13.4959 7.82722 17.5036 6.82767 21.0021 8.2971L24.7595 6.55998C24.0826 6.07017 23.215 5.54334 22.2195 5.17313C17.7198 3.31926 12.3326 4.24192 8.67479 7.90126C5.15635 11.4239 4.0499 16.8403 5.94992 21.4622C7.36924 24.9165 5.04257 27.3598 2.69884 29.826C1.86829 30.7002 1.0349 31.5745 0.36364 32.5L10.9474 23.0341" })
  ),
  // ZaiLogoArtwork — Public Domain, Z.ai official favicon (block/buzz-app)
  glm: (e, t) => e(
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
    e("path", {
      fill: `${We}2D2D2D`,
      stroke: `${We}FFF`,
      strokeWidth: "0.6317",
      strokeMiterlimit: "10",
      d: "M24.51,28.51H5.49c-2.21,0-4-1.79-4-4V5.49c0-2.21,1.79-4,4-4h19.03c2.21,0,4,1.79,4,4v19.03   C28.51,26.72,26.72,28.51,24.51,28.51z"
    }),
    e("path", { fill: `${We}FFF`, d: "M15.47,7.1l-1.3,1.85c-0.2,0.29-0.54,0.47-0.9,0.47h-7.1V7.09C6.16,7.1,15.47,7.1,15.47,7.1z" }),
    e("polygon", { fill: `${We}FFF`, points: "24.3,7.1 13.14,22.91 5.7,22.91 16.86,7.1" }),
    e("path", { fill: `${We}FFF`, d: "M14.53,22.91l1.31-1.86c0.2-0.29,0.54-0.47,0.9-0.47h7.09v2.33H14.53z" })
  ),
  // KimiLogoArtwork — Moonshot Kimi official favicon (block/buzz-app, kimi.png)
  kimi: (e, t) => e(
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
    e("image", { href: Oi, width: 48, height: 48 })
  ),
  // GooseLogoArtwork — Apache-2.0 © Block, Inc. (block/buzz-app)
  goose: (e, t) => e(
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
    e("path", { d: "M43.2098 39.2492L39.8118 36.4522C37.9646 34.9318 36.3923 33.1051 35.1631 31.0529C33.4647 28.2172 31.1178 25.8243 28.3164 24.071L26.9482 23.2744C26.4794 22.9485 26.1525 22.4405 26.106 21.8675C26.0762 21.4981 26.1647 21.1678 26.3712 20.8771C27.0837 19.873 30.9617 15.6995 31.6365 15.1411C32.5056 14.4228 33.4739 13.8253 34.3724 13.1412C34.5001 13.0438 34.6283 12.9469 34.7545 12.8481C34.7589 12.8437 34.7653 12.8403 34.7692 12.8363C35.0574 12.6088 35.3295 12.3671 35.5458 12.0803C36.5993 10.8604 36.5783 9.82938 36.5783 9.82938C36.5783 9.82938 36.5793 9.8284 36.5798 9.82791C36.4677 9.5534 36.0645 8.69902 35.2449 8.29825C35.9696 8.28406 36.7872 8.55564 37.1582 8.91873C37.6039 8.21947 37.8922 7.76585 38.3404 7.00347C38.4471 6.82241 38.5038 6.48771 38.2998 6.30029C38.2998 6.30029 38.2988 6.30029 38.2978 6.30029C38.2978 6.30029 38.2978 6.29931 38.2978 6.29833C38.2939 6.29442 38.289 6.29148 38.2851 6.28757C38.2812 6.28365 38.2787 6.27925 38.2743 6.27485C38.2743 6.27485 38.2734 6.27485 38.2724 6.27485C38.2724 6.27485 38.2724 6.27387 38.2724 6.27289C38.2641 6.26457 38.2548 6.25821 38.246 6.25038C38.2406 6.245 38.2362 6.23864 38.2313 6.23276C38.2254 6.22787 38.219 6.22347 38.2137 6.21808C38.2053 6.20977 38.2 6.19949 38.1911 6.19166C38.1911 6.19166 38.1897 6.19117 38.1892 6.19166C38.1892 6.19166 38.1892 6.19068 38.1892 6.1897C38.1853 6.18579 38.1804 6.18285 38.1765 6.17894C38.1726 6.17502 38.1696 6.17013 38.1657 6.16621C38.1657 6.16621 38.1642 6.16572 38.1637 6.16621C38.1637 6.16621 38.1637 6.16524 38.1637 6.16426C37.9763 5.9602 37.6416 6.01697 37.4606 6.12364C36.4692 6.70693 35.5047 7.33475 34.6351 7.88525C34.6351 7.88525 33.6046 7.86372 32.3842 8.91775C32.097 9.13452 31.8552 9.4066 31.6282 9.69433C31.6238 9.69873 31.6199 9.7046 31.6164 9.70901C31.5171 9.83476 31.4202 9.96297 31.3233 10.0912C30.6387 10.9901 30.0417 11.958 29.3234 12.8271C28.7656 13.5023 24.5915 17.3798 23.5874 18.0923C23.2967 18.2988 22.9669 18.3879 22.597 18.3575C22.0245 18.3115 21.5161 17.9842 21.1902 17.5154L20.3935 16.1472C18.6402 13.3448 16.2474 10.9989 13.4117 9.30041C11.3594 8.0712 9.5332 6.49847 8.01234 4.65172L5.2153 1.25377C5.0773 1.08642 4.81306 1.11382 4.71422 1.30662C4.39615 1.92612 3.78888 3.23411 3.32353 4.99327C3.31227 5.03487 3.32206 5.07891 3.34946 5.11218C3.92786 5.81095 5.26717 7.35089 6.8624 8.65351C6.97348 8.74403 6.88246 8.92313 6.74447 8.88496C5.36846 8.51013 4.03062 7.90825 3.02944 7.39542C2.94772 7.35383 2.84887 7.4057 2.83713 7.49672C2.68152 8.74354 2.64139 10.1127 2.80581 11.5562C2.8107 11.6032 2.84055 11.6438 2.8841 11.6629C4.02572 12.1596 5.85143 12.8804 7.76816 13.3389C7.90713 13.3722 7.90273 13.5723 7.76229 13.5992C6.26982 13.8801 4.70688 13.9427 3.43656 13.9261C3.3475 13.9251 3.28193 14.0093 3.30591 14.0949C3.56085 14.9958 3.90632 15.9118 4.3619 16.8342C4.55029 17.2487 4.75532 17.6553 4.97504 18.0532C5.01271 18.1212 5.08562 18.1618 5.16343 18.1584C6.21207 18.107 7.47946 17.9964 8.75369 17.7713C8.97095 17.7331 9.08741 18.0189 8.90391 18.1417C8.03877 18.7201 7.11588 19.2183 6.25758 19.6283C6.14259 19.6836 6.1054 19.8304 6.18125 19.9327C6.69114 20.6236 7.25191 21.2774 7.86114 21.8866C7.86114 21.8866 10.8608 24.9763 10.9425 25.2185C12.6928 23.4261 15.5701 21.4394 18.7474 19.7047C14.4921 23.1672 12.1198 25.7235 10.9258 27.1758L10.0935 28.3439C9.66091 28.9507 9.2856 29.5951 8.97193 30.2709C7.92231 32.5292 6.19201 37.0966 6.19201 37.0966C6.0594 37.4543 6.16755 37.8072 6.39753 38.0371C6.40292 38.0425 6.4083 38.0479 6.41417 38.0528C6.41955 38.0582 6.42445 38.0641 6.42983 38.0694C6.66031 38.2999 7.01263 38.4076 7.37033 38.275C7.37033 38.275 11.9368 36.5447 14.1961 35.495C14.8719 35.1814 15.5168 34.8056 16.1231 34.3735L17.4095 33.457C18.0907 32.9715 19.0234 33.0489 19.615 33.6405L22.5804 36.6058C23.1896 37.2151 23.8433 37.7758 24.5343 38.2857C24.637 38.3611 24.7833 38.3244 24.8386 38.2094C25.2492 37.3516 25.7473 36.4277 26.3252 35.5631C26.4481 35.3796 26.7343 35.4965 26.6957 35.7133C26.4701 36.988 26.3605 38.2554 26.3086 39.3035C26.3047 39.3809 26.3458 39.4543 26.4138 39.4919C26.8112 39.7121 27.2178 39.9172 27.6327 40.1051C28.5551 40.5606 29.4717 40.9066 30.3721 41.1611C30.4577 41.185 30.5419 41.1195 30.5409 41.0304C30.5237 39.7596 30.5864 38.1967 30.8677 36.7047C30.8942 36.5638 31.0943 36.5593 31.1281 36.6988C31.5861 38.616 32.3069 40.4417 32.8041 41.5829C32.8231 41.6264 32.8633 41.6558 32.9107 41.6612C34.3543 41.8256 35.7234 41.7855 36.9703 41.6298C37.0618 41.6186 37.1136 41.5197 37.0715 41.4375C36.5587 40.4364 35.9568 39.0975 35.582 37.7225C35.5443 37.584 35.7229 37.4935 35.8135 37.6046C37.1161 39.1998 38.656 40.5391 39.3548 41.1175C39.3881 41.1449 39.4326 41.1542 39.4737 41.1434C41.2333 40.6786 42.5413 40.0713 43.1604 39.7528C43.3532 39.6539 43.3806 39.3897 43.2132 39.2517L43.2098 39.2492Z" })
  ),
  // PiLogoArtwork — MIT © 2026 Earendil Inc. (block/buzz-app)
  pi: (e, t) => e(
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
    e("rect", { width: 800, height: 800, rx: 120, fill: `${We}09090b` }),
    e("path", { fill: `${We}fff`, fillRule: "evenodd", d: "M165.29 165.29 H517.36 V400 H400 V517.36 H282.65 V634.72 H165.29 Z M282.65 282.65 V400 H400 V282.65 Z" }),
    e("path", { fill: `${We}fff`, d: "M517.36 400 H634.72 V634.72 H517.36 Z" })
  ),
  // Gemini — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, gemini.svg)
  gemini: (e, t) => e(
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
    e("path", { d: "M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" })
  ),
  // Google — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, google-color.svg)
  google: (e, t) => e(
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
    e("path", { fill: `${We}4285F4`, d: "M23 12.245c0-.905-.075-1.565-.236-2.25h-10.54v4.083h6.186c-.124 1.014-.797 2.542-2.294 3.569l-.021.136 3.332 2.53.23.022C21.779 18.417 23 15.593 23 12.245z" }),
    e("path", { fill: `${We}34A853`, d: "M12.225 23c3.03 0 5.574-.978 7.433-2.665l-3.542-2.688c-.948.648-2.22 1.1-3.891 1.1a6.745 6.745 0 01-6.386-4.572l-.132.011-3.465 2.628-.045.124C4.043 20.531 7.835 23 12.225 23z" }),
    e("path", { fill: `${We}FBBC05`, d: "M5.84 14.175A6.65 6.65 0 015.463 12c0-.758.138-1.491.361-2.175l-.006-.147-3.508-2.67-.115.054A10.831 10.831 0 001 12c0 1.772.436 3.447 1.197 4.938l3.642-2.763z" }),
    e("path", { fill: `${We}EB4335`, d: "M12.225 5.253c2.108 0 3.529.892 4.34 1.638l3.167-3.031C17.787 2.088 15.255 1 12.225 1 7.834 1 4.043 3.469 2.197 7.062l3.63 2.763a6.77 6.77 0 016.398-4.572z" })
  ),
  // NVIDIA — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, nvidia.svg)
  nvidia: (e, t) => e(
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
    e("path", { d: "M10.212 8.976V7.62c.127-.01.256-.017.388-.021 3.596-.117 5.957 3.184 5.957 3.184s-2.548 3.647-5.282 3.647a3.227 3.227 0 01-1.063-.175v-4.109c1.4.174 1.681.812 2.523 2.258l1.873-1.627a4.905 4.905 0 00-3.67-1.846 6.594 6.594 0 00-.729.044m0-4.476v2.025c.13-.01.259-.019.388-.024 5.002-.174 8.261 4.226 8.261 4.226s-3.743 4.69-7.643 4.69c-.338 0-.675-.031-1.007-.092v1.25c.278.038.558.057.838.057 3.629 0 6.253-1.91 8.794-4.169.421.347 2.146 1.193 2.501 1.564-2.416 2.083-8.048 3.763-11.24 3.763-.308 0-.603-.02-.894-.048V19.5H24v-15H10.21zm0 9.756v1.068c-3.356-.616-4.287-4.21-4.287-4.21a7.173 7.173 0 014.287-2.138v1.172h-.005a3.182 3.182 0 00-2.502 1.178s.615 2.276 2.507 2.931m-5.961-3.3c1.436-1.935 3.604-3.148 5.961-3.336V6.523C5.81 6.887 2 10.723 2 10.723s2.158 6.427 8.21 7.015v-1.166C5.77 16 4.25 10.958 4.25 10.958h-.002z" })
  ),
  // Mistral — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, mistral.svg)
  mistral: (e, t) => e(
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
    e("path", { clipRule: "evenodd", d: "M3.428 3.4h3.429v3.428h3.429v3.429h-.002 3.431V6.828h3.427V3.4h3.43v13.714H24v3.429H13.714v-3.428h-3.428v-3.429h-3.43v3.428h3.43v3.429H0v-3.429h3.428V3.4zm10.286 13.715h3.428v-3.429h-3.427v3.429z" })
  ),
  // Meta / Llama — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, meta.svg)
  llama: (e, t) => e(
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
    e("path", { d: "M6.897 4c1.915 0 3.516.932 5.43 3.376l.282-.373c.19-.246.383-.484.58-.71l.313-.35C14.588 4.788 15.792 4 17.225 4c1.273 0 2.469.557 3.491 1.516l.218.213c1.73 1.765 2.917 4.71 3.053 8.026l.011.392.002.25c0 1.501-.28 2.759-.818 3.7l-.14.23-.108.153c-.301.42-.664.758-1.086 1.009l-.265.142-.087.04a3.493 3.493 0 01-.302.118 4.117 4.117 0 01-1.33.208c-.524 0-.996-.067-1.438-.215-.614-.204-1.163-.56-1.726-1.116l-.227-.235c-.753-.812-1.534-1.976-2.493-3.586l-1.43-2.41-.544-.895-1.766 3.13-.343.592C7.597 19.156 6.227 20 4.356 20c-1.21 0-2.205-.42-2.936-1.182l-.168-.184c-.484-.573-.837-1.311-1.043-2.189l-.067-.32a8.69 8.69 0 01-.136-1.288L0 14.468c.002-.745.06-1.49.174-2.23l.1-.573c.298-1.53.828-2.958 1.536-4.157l.209-.34c1.177-1.83 2.789-3.053 4.615-3.16L6.897 4zm-.033 2.615l-.201.01c-.83.083-1.606.673-2.252 1.577l-.138.199-.01.018c-.67 1.017-1.185 2.378-1.456 3.845l-.004.022a12.591 12.591 0 00-.207 2.254l.002.188c.004.18.017.36.04.54l.043.291c.092.503.257.908.486 1.208l.117.137c.303.323.698.492 1.17.492 1.1 0 1.796-.676 3.696-3.641l2.175-3.4.454-.701-.139-.198C9.11 7.3 8.084 6.616 6.864 6.616zm10.196-.552l-.176.007c-.635.048-1.223.359-1.82.933l-.196.198c-.439.462-.887 1.064-1.367 1.807l.266.398c.18.274.362.56.55.858l.293.475 1.396 2.335.695 1.114c.583.926 1.03 1.6 1.408 2.082l.213.262c.282.326.529.54.777.673l.102.05c.227.1.457.138.718.138.176.002.35-.023.518-.073.338-.104.61-.32.813-.637l.095-.163.077-.162c.194-.459.29-1.06.29-1.785l-.006-.449c-.08-2.871-.938-5.372-2.2-6.798l-.176-.189c-.67-.683-1.444-1.074-2.27-1.074z" })
  ),
  // Qwen — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, qwen.svg)
  qwen: (e, t) => e(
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
    e("path", { d: "M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z" })
  ),
  // MiniMax — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, minimax.svg)
  minimax: (e, t) => e(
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
    e("path", { d: "M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z" })
  ),
  // Antigravity — MIT © LobeHub (@lobehub/icons-static-svg@1.107.0, antigravity.svg)
  antigravity: (e, t) => e(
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
    e("path", { d: "M21.751 22.607c1.34 1.005 3.35.335 1.508-1.508C17.73 15.74 18.904 1 12.037 1 5.17 1 6.342 15.74.815 21.1c-2.01 2.009.167 2.511 1.507 1.506 5.192-3.517 4.857-9.714 9.715-9.714 4.857 0 4.522 6.197 9.714 9.715z" })
  )
};
function $i(e, t, a, n) {
  const o = t !== "unknown" ? Fi[t] : (n || "M").trim().charAt(0).toUpperCase() || "•";
  return e(
    "span",
    {
      className: "nm-brand-monogram",
      "data-monogram": "true",
      "aria-hidden": "true",
      style: {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: `${a}px`,
        height: `${a}px`,
        fontSize: `${Math.max(10, Math.round(a * 0.68))}px`,
        fontWeight: 600,
        lineHeight: 1,
        color: "var(--nm-muted, currentColor)",
        userSelect: "none"
      }
    },
    o
  );
}
const ko = /* @__PURE__ */ new WeakMap();
function Ri(e, t, a) {
  const n = kr[t];
  if (typeof n != "function") return null;
  if (typeof e != "function") return n(e, a);
  let o = ko.get(e);
  o || (o = /* @__PURE__ */ new Map(), ko.set(e, o));
  const r = `${t}:${a}`;
  if (o.has(r))
    return o.get(r);
  const l = n(e, a);
  return o.set(r, l), l;
}
function da(e, t) {
  const a = e.createElement, n = t.brand || $n({
    model: t.model,
    platform: t.platform,
    groupId: t.groupId,
    groupLabel: t.groupLabel
  }), o = typeof t.size == "number" && Number.isFinite(t.size) ? t.size : 16, r = Math.max(14, Math.min(48, Math.round(o))), l = t.title || Kt[n] || "Modelo", s = t.hostIcons || (t.hostUI ? xr(t.hostUI) : null), d = s && (n === "claude" ? s.claude : n === "openai" ? s.openai : n === "grok" ? s.grok : n === "deepseek" ? s.deepseek : n === "glm" ? s.glm : n === "kimi" ? s.kimi : n === "goose" ? s.goose : n === "pi" ? s.pi : null), i = kr[n], c = typeof d == "function" ? a(d, { size: r }) : typeof i == "function" ? Ri(a, n, r) : $i(a, n, r, String(t.model || t.groupLabel || l));
  return a(
    "span",
    {
      className: t.className ? `nm-brand-logo ${t.className}` : "nm-brand-logo",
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
const _r = `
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
function Bi(e, t, a = 16) {
  const n = e.createElement, o = {
    viewBox: "0 0 24 24",
    width: a,
    height: a,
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
function rt(e, t) {
  var i, c;
  const a = e.createElement, n = t["aria-label"], o = t.title || n, r = Bi(e, t.kind, 16), l = (i = t.hostUI) == null ? void 0 : i.IconButton, s = (c = t.hostUI) == null ? void 0 : c.Tooltip;
  let d;
  if (typeof l == "function") {
    const m = t.destructive ? "destructive-quiet" : t.active ? "tint" : "bare";
    d = a(l, {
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
    d = a(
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
  return typeof s == "function" && o ? a(s, { content: o }, d) : d;
}
function Di(e, t, a) {
  const n = e.createElement;
  return n(
    "div",
    {
      className: "nm-icon-action-group",
      role: "group",
      "aria-label": t
    },
    ...a
  );
}
function qi(e, t) {
  var a, n;
  if (!t) return null;
  try {
    const o = e == null ? void 0 : e.agents, r = Array.isArray((n = (a = o == null ? void 0 : o.snapshot) == null ? void 0 : a.call(o)) == null ? void 0 : n.agents) ? o.snapshot().agents : [], l = String(t.pubkey || "").trim().toLowerCase(), s = String(t.agentKey || "").trim(), d = String(t.name || "").trim().toLowerCase(), i = (s ? r.find((g) => String((g == null ? void 0 : g.key) || "") === s) : null) || (l ? r.find((g) => String((g == null ? void 0 : g.pubkey) || "").toLowerCase() === l) : null) || (d ? r.find((g) => String((g == null ? void 0 : g.name) || "").toLowerCase() === d) : null) || null;
    if (!i) return null;
    const m = (typeof (o == null ? void 0 : o.types) == "function" ? o.types() : []).find((g) => String((g == null ? void 0 : g.key) || "") === String(i.type || "")), u = Array.isArray(m == null ? void 0 : m.tabs) ? m.tabs : [], p = u.find((g) => (g == null ? void 0 : g.role) === "activity" && typeof (g == null ? void 0 : g.component) == "function") || u.find(
      (g) => typeof (g == null ? void 0 : g.component) == "function" && /activity|transcript/i.test(String((g == null ? void 0 : g.id) || (g == null ? void 0 : g.title) || ""))
    ) || null;
    return p != null && p.component ? { rawAgent: i, ActivityTabComponent: p.component } : null;
  } catch {
    return null;
  }
}
function Ui(e) {
  const t = e.react, a = t.createElement, n = typeof (t == null ? void 0 : t.Component) == "function" ? class extends t.Component {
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
      return this.state.error ? a(
        "div",
        { style: { padding: "16px", display: "flex", flexDirection: "column", gap: "8px", fontSize: "12px" } },
        a("div", { style: { fontWeight: 600, color: "var(--nm-danger)" } }, "Não foi possível renderizar o Transcript nativo aqui."),
        a("div", { className: "nm-mono", style: { fontSize: "11px", color: "var(--nm-muted)" } }, this.state.error)
      ) : this.props.children;
    }
  } : ({ children: o }) => o ?? null;
  return function({
    target: r,
    onClose: l
  }) {
    var h, _;
    t.useEffect(() => {
      if (!r) return;
      const S = (v) => {
        v.key === "Escape" && l();
      };
      return window.addEventListener("keydown", S), () => window.removeEventListener("keydown", S);
    }, [r, l]);
    const s = t.useMemo(
      () => qi(e, r),
      [r == null ? void 0 : r.agentKey, r == null ? void 0 : r.pubkey, r == null ? void 0 : r.name, r == null ? void 0 : r.opening]
    ), d = t.useCallback(() => {
    }, []), i = t.useCallback(async () => {
    }, []), c = t.useMemo(() => {
      if (r != null && r.channelId)
        return {
          channelId: r.channelId,
          ...r.rootId ? { rootId: r.rootId } : {}
        };
    }, [r == null ? void 0 : r.channelId, r == null ? void 0 : r.rootId]), m = t.useMemo(() => {
      if (r != null && r.channelId)
        return { opening: r.opening, done: d };
    }, [r == null ? void 0 : r.channelId, r == null ? void 0 : r.opening, d]);
    if (!r) return null;
    const u = (s == null ? void 0 : s.rawAgent) || null, p = (s == null ? void 0 : s.ActivityTabComponent) || null, g = (u == null ? void 0 : u.name) || r.name || r.agentKey || "Agente", f = (h = u == null ? void 0 : u.config) != null && h.model ? `${((_ = u == null ? void 0 : u.config) == null ? void 0 : _.provider) || "goose"} / ${u.config.model}` : "", b = `${(u == null ? void 0 : u.key) || r.agentKey || ""}:${r.channelId || ""}:${r.opening}`;
    return a(
      "div",
      {
        "data-nm-activity-drawer": "true",
        onClick: (S) => {
          S.target === S.currentTarget && l();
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
      a(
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
        a(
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
        a(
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
          u != null && u.picture ? a("img", {
            src: u.picture,
            alt: g,
            style: {
              width: "28px",
              height: "28px",
              objectFit: "contain",
              display: "block",
              flexShrink: 0
            }
          }) : a(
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
          a(
            "div",
            { style: { flex: 1, minWidth: 0 } },
            a("div", { style: { fontWeight: 600, fontSize: "13px", color: "var(--nm-fg)" } }, `Atividade de ${g}`),
            f && a("div", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, f)
          ),
          a(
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
        a(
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
          p && u ? a(
            n,
            { resetKey: b },
            a(p, {
              key: `${u.key}:${r.channelId || ""}:${r.rootId || ""}`,
              agent: u,
              conversation: c,
              initialTranscript: m,
              close: l,
              save: i
            })
          ) : a(
            "div",
            { className: "nm-surface", style: { padding: "14px", fontSize: "12px", color: "var(--nm-muted)" } },
            `Aba nativa de atividade indisponível para ${g} neste dispositivo.`
          )
        )
      )
    );
  };
}
function sn(e) {
  const t = String(e || "").toLowerCase();
  return t.includes(":free") || t.includes("-free") || t.endsWith("free");
}
function La(e) {
  return String(e || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function Sr(e) {
  const t = new Date(e);
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-${String(t.getUTCDate()).padStart(2, "0")}`;
}
function ji(e, t) {
  const a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(e);
  if (!a) return e;
  const n = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
  return Sr(n + t * 864e5);
}
const Gi = 5 * 60 * 1e3;
function Ki(e, t, a, n, o, r, l) {
  var d, i;
  if (!e) return null;
  const s = [];
  for (let c = 1; c <= o; c++) {
    const m = `${vr}usage_list_p${c}_${n}_${t}_${a}___`;
    let u = null;
    try {
      u = e.getItem(m);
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
async function Wi(e, t) {
  var n;
  const a = String(t.token || "").trim();
  if (!a || a === "connected") return {};
  if (!gt(a, t.preferMcp)) return {};
  try {
    const o = t.nowMs ?? Date.now(), r = Sr(o), l = ji(r, -29), s = t.maxPages ?? 5, d = 100, i = t.storage !== void 0 ? t.storage : typeof localStorage < "u" && localStorage ? localStorage : null, c = Ki(
      i,
      l,
      r,
      d,
      s,
      o,
      t.cacheTtlMs ?? Gi
    );
    if (c !== null)
      return c.length > 0 ? So(c) : {};
    const u = await Pt(e, {
      getToken: () => a,
      storage: i,
      now: () => o,
      userAgent: "BuzzDesktop/3.0"
    }).fetchPaginatedUsageLogs({
      start_date: l,
      end_date: r,
      maxPages: s,
      pageSize: d
    }), p = Array.isArray((n = u.data) == null ? void 0 : n.items) ? u.data.items : [];
    return p.length > 0 ? So(p) : {};
  } catch {
    return {};
  }
}
function Vi(e) {
  const t = String(e || "").trim();
  if (!t) return "AG";
  const a = t.split(/\s+/).filter(Boolean);
  return a.length >= 2 ? `${a[0].charAt(0)}${a[1].charAt(0)}`.toUpperCase() : t.slice(0, 2).toUpperCase();
}
function _o(e) {
  return typeof e != "number" || !Number.isFinite(e) || e <= 0 ? "—" : `US$ ${e.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}
function Hi(e) {
  return typeof e != "number" || !Number.isFinite(e) || e <= 0 ? "—" : Math.trunc(e).toLocaleString("pt-BR");
}
function Qi(e, t = Date.now()) {
  if (!e) return "—";
  const a = Date.parse(e);
  if (!Number.isFinite(a)) return "—";
  const n = Math.max(0, Math.floor((t - a) / 1e3));
  if (n < 60) return "agora";
  const o = Math.floor(n / 60);
  if (o < 60) return `há ${o} min`;
  const r = Math.floor(o / 60);
  if (r < 24) return `há ${r} h`;
  const l = Math.floor(r / 24);
  return l === 1 ? "há 1 dia" : `há ${l} dias`;
}
function So(e) {
  const t = {};
  for (const a of e || []) {
    if (!a || typeof a != "object") continue;
    const n = yr(a.session_id);
    if (!n || n === kt) continue;
    const o = La(n);
    if (!o) continue;
    t[o] || (t[o] = { cost30dUsd: 0, requests30d: 0, lastUsedAt: null });
    const r = t[o];
    r.requests30d += 1;
    const l = a.actual_cost ?? a.total_cost, s = typeof l == "number" && Number.isFinite(l) && l > 0 ? l : 0;
    if (r.cost30dUsd += s, typeof a.created_at == "string" && a.created_at.trim()) {
      const d = Date.parse(a.created_at), i = r.lastUsedAt ? Date.parse(r.lastUsedAt) : NaN;
      Number.isFinite(d) && (!Number.isFinite(i) || d > i) && (r.lastUsedAt = a.created_at);
    }
  }
  return t;
}
function Ji(e, t) {
  if (!t || typeof t != "object")
    return { cost30dUsd: 0, requests30d: 0, lastUsedAt: null };
  const a = /* @__PURE__ */ new Set(), n = La(e.key), o = La(e.name);
  e.key && a.add(e.key), n && a.add(n), o && a.add(o);
  for (const r of [n, o])
    r && (r.startsWith("orgfy-") && a.add(r.slice(6)), r.startsWith("agent-") && a.add(r.slice(6)));
  for (const r of a) {
    const l = t[r];
    if (l) return l;
  }
  for (const [r, l] of Object.entries(t)) {
    const s = La(r);
    if (s && a.has(s)) return l;
  }
  return { cost30dUsd: 0, requests30d: 0, lastUsedAt: null };
}
function Na(e) {
  var t, a;
  try {
    const n = ((a = (t = e == null ? void 0 : e.agents) == null ? void 0 : t.snapshot) == null ? void 0 : a.call(t)) || {}, o = new Set(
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
function Xi(e, t) {
  const a = e.react, n = a.createElement, o = Ui(e);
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
    const [h, _] = a.useState(() => Na(e)), [S, v] = a.useState(""), [A, C] = a.useState(!1), [k, x] = a.useState(null), [y, N] = a.useState({}), [w, T] = a.useState(null), [O, D] = a.useState(null), [R, I] = a.useState(!1), $ = a.useCallback(() => {
      _(Na(e));
    }, []);
    a.useEffect(() => {
      $();
      const te = e == null ? void 0 : e.agents;
      if (typeof (te == null ? void 0 : te.subscribe) == "function")
        try {
          const U = te.subscribe(() => {
            $();
          });
          return () => {
            typeof U == "function" && U();
          };
        } catch {
        }
    }, [$]), a.useEffect(() => {
      let te = !0;
      return wt(e).then((U) => {
        if (!te) return;
        const be = At(), we = Nt({
          catalogModels: l,
          groups: t,
          usageByModel: U.byModel,
          usageSampleSize: U.sampleSize,
          liveProbes: d,
          disabledModels: s,
          tier: "tier2_balanced",
          policy: be
        }), G = we.bestByTier.tier2_balanced || we.bestByTier.geral;
        G != null && G.model && (G != null && G.group) && T({ model: G.model, group: G.group });
      }).catch(() => {
      }), () => {
        te = !1;
      };
    }, [l, s, d]);
    const L = p ?? {}, ee = a.useMemo(() => {
      const te = new Set(s || []), U = (l || []).filter((be) => (be == null ? void 0 : be.id) && !te.has(be.id)).map((be) => ({
        id: String(be.id),
        group: String(be.primaryGroup || Array.isArray(be.groups) && be.groups[0] || "nexusmind_openai")
      }));
      return U.length > 0 ? U : Object.values(t || {}).map((be) => ({ id: be.defaultModel, group: be.id }));
    }, [l, s]), q = a.useMemo(() => h.map((te) => {
      const U = Ji(te, L), be = U.cost30dUsd > 0 || U.requests30d > 0 || !!U.lastUsedAt;
      return { agent: te, usage: U, hasUsage: be };
    }).sort((te, U) => U.usage.cost30dUsd !== te.usage.cost30dUsd ? U.usage.cost30dUsd - te.usage.cost30dUsd : U.usage.requests30d !== te.usage.requests30d ? U.usage.requests30d - te.usage.requests30d : te.agent.running !== U.agent.running ? te.agent.running ? -1 : 1 : te.agent.name.localeCompare(U.agent.name, "pt-BR")), [h, L]), j = a.useMemo(() => {
      const te = S.trim().toLowerCase();
      return q.filter(({ agent: U }) => !(A && !sn(U.model) || te && !U.name.toLowerCase().includes(te) && !U.model.toLowerCase().includes(te) && !U.provider.toLowerCase().includes(te)));
    }, [q, S, A]), H = a.useMemo(
      () => j.filter((te) => te.hasUsage),
      [j]
    ), P = a.useMemo(
      () => j.filter((te) => !te.hasUsage),
      [j]
    ), ge = H.length > 0, he = ge ? H : j, pe = ge ? P : [], Se = R || S.trim().length > 0, F = a.useMemo(
      () => h.filter((te) => sn(te.model)).length,
      [h]
    ), J = a.useMemo(
      () => h.filter((te) => te.running).length,
      [h]
    ), W = a.useMemo(
      () => q.reduce((te, U) => te + U.usage.cost30dUsd, 0),
      [q]
    ), ae = [
      { id: "tier/vip-iris", group: "nexusmind_router", label: "tier/vip-iris (VIP Iris, sticky retry)" },
      { id: "tier/diretoria", group: "nexusmind_router", label: "tier/diretoria (Diretoria e Conselho)" },
      { id: "tier/frontier", group: "nexusmind_router", label: "tier/frontier (Frontier / Arquitetura)" },
      { id: "tier/reasoning", group: "nexusmind_router", label: "tier/reasoning (Raciocínio / QA)" },
      { id: "tier/code", group: "nexusmind_router", label: "tier/code (Código / Dev)" },
      { id: "tier/fast", group: "nexusmind_router", label: "tier/fast (Rápido / PO / Ops)" }
    ], K = (te) => {
      const U = String(te || "").toLowerCase();
      return /\biris\b/.test(U) ? "tier/vip-iris" : /(\bbento\b(?!\s*arquit)|conselho|board|\bcoo\b|\bceo\b|\bcfo\b|\bcto\b|\bcro\b|\bcpo\b|\bcgo\b|lara)/.test(U) && !/arquit/.test(U) ? "tier/diretoria" : /(arquit|teo|vera|hugo|revis|\bqa\b|segur|secur)/.test(U) ? "tier/reasoning" : /(\bpo\b|or[aá]culo|scout|cron|pesquisa|\bsol\b)/.test(U) ? "tier/fast" : "tier/code";
    }, ue = (te) => {
      const U = String(te || "").toLowerCase();
      if (U.startsWith("tier/")) return "nexusmind_router";
      const be = ee.find((we) => we.id === te);
      return be ? be.group : U.includes("grok") ? "nexusmind_grok" : U.includes("gemini") || U.includes("thinking") ? "nexusmind_antigravity" : U.includes("claude") ? "nexusmind_anthropic" : "nexusmind_openai";
    }, [Q, fe] = a.useState(!1), E = async () => {
      const te = e == null ? void 0 : e.agents;
      if (typeof (te == null ? void 0 : te.save) != "function") {
        i({ type: "error", text: "API ctx.agents.save() indisponível neste runtime." });
        return;
      }
      fe(!0);
      let U = 0;
      try {
        const be = Na(e);
        for (const we of be) {
          const G = K(we.name);
          if (we.provider.toLowerCase() === "nexusmind_router" && we.model.toLowerCase() === G) continue;
          const re = {
            ...we.config && typeof we.config == "object" ? we.config : {},
            provider: "nexusmind_router",
            model: G
          };
          try {
            await te.save(we.key, { config: re }), U += 1;
          } catch {
          }
        }
        $(), i({
          type: "success",
          text: U > 0 ? `${U} agente(s) migrado(s) para nexusmind_router / tier/* com sucesso.` : "Todos os agentes já estão padronizados no Roteador Local (tier/*)."
        });
      } finally {
        fe(!1);
      }
    }, le = async (te, U, be) => {
      var z, re;
      const we = e == null ? void 0 : e.agents;
      if (typeof (we == null ? void 0 : we.save) != "function") {
        i({ type: "error", text: "API ctx.agents.save() indisponível neste runtime." });
        return;
      }
      const G = be || ue(U);
      x(te.key);
      try {
        const M = Na(e).find((ne) => ne.key === te.key) || te, Y = {
          ...M.config && typeof M.config == "object" ? M.config : {},
          provider: G,
          model: U
        };
        await we.save(te.key, { config: Y }), $(), i({
          type: "success",
          text: `${te.name} atualizado para ${U} (${G.replace("nexusmind_", "")}).`
        });
        try {
          (re = (z = e == null ? void 0 : e.notifications) == null ? void 0 : z.notify) == null || re.call(z, {
            title: "NexusMind Gateway",
            body: `${te.name} → ${U}`
          });
        } catch {
        }
      } catch (M) {
        i({
          type: "error",
          text: `Falha ao atualizar ${te.name}: ${(M == null ? void 0 : M.message) || M}`
        });
      } finally {
        x(null);
      }
    }, ye = () => {
      var te, U;
      try {
        (U = (te = e == null ? void 0 : e.navigation) == null ? void 0 : te.open) == null || U.call(te, {
          version: 1,
          kind: "page",
          pluginId: "digital.cortexx.orgfy",
          pageId: "orgfy"
        });
      } catch {
      }
    }, Le = (te) => {
      const { agent: U, usage: be } = te, we = k === U.key, G = sn(U.model), z = y[U.key] ?? U.model, re = !!(z && z !== U.model), M = !!(c && zt(U.name, c)), Y = !!(w && !M && U.model !== w.model), ne = typeof g == "function" ? g(U.model, U.provider) : da(a, {
        model: U.model,
        groupId: U.provider,
        size: 16,
        hostUI: f
      });
      return n(
        "tr",
        { key: U.key, "data-agent-row": U.key },
        // Agente: avatar direto sem caixa/fundo/borda/border-radius + nome + estado LED
        n(
          "td",
          null,
          n(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "10px", minWidth: 0 } },
            U.picture ? n("img", {
              src: U.picture,
              alt: U.name,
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
              Vi(U.name)
            ),
            n(
              "div",
              { style: { minWidth: 0 } },
              n(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "6px" } },
                n("span", { style: { fontWeight: 600, color: "var(--text-primary, var(--nm-fg))" } }, U.name),
                M && n("span", { className: "nm-pill", "data-tone": "warn", style: { fontSize: "10px", padding: "1px 6px" } }, "VIP")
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
                  "data-agent-led": U.running ? "online" : "inactive",
                  style: {
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    backgroundColor: U.running ? "var(--nm-ok)" : "var(--nm-muted)",
                    flexShrink: 0
                  }
                }),
                U.running ? "Online" : "Inativo"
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
            ne ? n("span", { "data-agent-model-mark": "true", style: { display: "inline-flex", alignItems: "center" } }, ne) : null,
            n("span", null, U.model),
            G && n(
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
            "data-agent-spend": U.key,
            style: {
              fontSize: "12.5px",
              fontWeight: be.cost30dUsd > 0 ? 600 : 400,
              color: be.cost30dUsd > 0 ? "var(--text-primary, var(--nm-fg))" : "var(--text-tertiary, var(--nm-muted))",
              whiteSpace: "nowrap"
            }
          },
          _o(be.cost30dUsd)
        ),
        // Requisições 30 d
        n(
          "td",
          {
            className: "nm-num",
            "data-agent-requests": U.key,
            style: {
              fontSize: "12.5px",
              color: be.requests30d > 0 ? "var(--text-secondary, var(--nm-fg-secondary))" : "var(--text-tertiary, var(--nm-muted))",
              whiteSpace: "nowrap"
            }
          },
          Hi(be.requests30d)
        ),
        // Último uso relativo
        n(
          "td",
          {
            className: "nm-num",
            "data-agent-last-used": U.key,
            style: {
              fontSize: "12px",
              color: "var(--text-secondary, var(--nm-muted))",
              whiteSpace: "nowrap"
            }
          },
          Qi(be.lastUsedAt, b)
        ),
        // Select para trocar modelo
        n(
          "td",
          null,
          n(
            "select",
            {
              className: "nm-select",
              "data-agent-model-select": U.key,
              "aria-label": `Modelo de ${U.name}`,
              value: z,
              onChange: (X) => N((se) => ({ ...se, [U.key]: X.target.value })),
              style: { fontSize: "12px", maxWidth: "200px" }
            },
            !ae.some((X) => X.id === U.model) && !ee.some((X) => X.id === U.model) && n("option", { key: "__current", value: U.model }, U.model),
            n(
              "optgroup",
              { key: "__tiers", label: "Roteador local (auto-fallback)" },
              ae.map(
                (X) => n("option", { key: X.id, value: X.id }, X.label)
              )
            ),
            n(
              "optgroup",
              { key: "__models", label: "Modelos diretos (catálogo)" },
              ee.slice(0, 80).map(
                (X) => n(
                  "option",
                  { key: X.id, value: X.id },
                  `${X.id} (${X.group.replace("nexusmind_", "")})`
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
            { className: "nm-icon-action-bar", "data-agent-actions": U.key },
            re && n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                "data-agent-save": U.key,
                onClick: () => le(U, z),
                disabled: we,
                style: { padding: "4px 10px", fontSize: "11.5px" }
              },
              we ? "Salvando..." : "Salvar"
            ),
            rt(a, {
              kind: "test",
              "aria-label": `Atividade de ${U.name}`,
              title: `Atividade — ver histórico de ${U.name}`,
              hostUI: f,
              onClick: () => {
                D({
                  agentKey: U.key,
                  pubkey: U.pubkey,
                  name: U.name,
                  opening: Date.now()
                });
              },
              dataAttrs: {
                "data-agent-action": "activity",
                "data-agent-key": U.key
              }
            }),
            m && c && rt(a, {
              kind: "vip",
              "aria-label": M ? `Remover proteção VIP de ${U.name}` : `Proteger ${U.name} como VIP`,
              title: M ? "VIP ativo — protegido contra troca automática" : "Proteger como agente VIP",
              active: M,
              hostUI: f,
              onClick: () => m(U.name),
              dataAttrs: {
                "data-agent-action": "vip",
                "data-agent-key": U.key
              }
            }),
            u && rt(a, {
              kind: "power",
              "aria-label": `Failover de ${U.name}`,
              title: `Failover — trocar modelo de ${U.name} respeitando isolamento VIP`,
              disabled: we,
              busy: we,
              hostUI: f,
              onClick: async () => {
                x(U.key);
                try {
                  await u(U.key), $();
                } finally {
                  x(null);
                }
              },
              dataAttrs: {
                "data-agent-action": "failover",
                "data-agent-key": U.key
              }
            }),
            Y && rt(a, {
              kind: "qualify",
              "aria-label": `Usar modelo #1 em ${U.name}`,
              title: `Usar #1 (${w.model})`,
              disabled: we,
              busy: we,
              hostUI: f,
              onClick: () => le(U, w.model, w.group),
              dataAttrs: {
                "data-agent-action": "use-top1",
                "data-agent-key": U.key
              }
            })
          )
        )
      );
    }, ze = [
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
      n("style", { "data-nm-agents-icon-actions": "true" }, _r),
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
            n("strong", { style: { color: "var(--text-primary, var(--nm-fg))" } }, `${h.length}`)
          ),
          n(
            "span",
            { className: "nm-pill", "data-tone": "ok" },
            `${J} online`
          ),
          W > 0 ? n(
            "span",
            { className: "nm-num", style: { color: "var(--text-secondary, var(--nm-fg-secondary))" } },
            "Gasto 30 d: ",
            n("strong", { style: { color: "var(--text-primary, var(--nm-fg))" } }, _o(W))
          ) : h.length > 0 && n(
            "span",
            { "data-agents-empty-usage": "true", style: { color: "var(--text-secondary, var(--nm-muted))" } },
            "Sem uso nos últimos 30 dias"
          ),
          F > 0 && n(
            "span",
            { className: "nm-pill", "data-tone": "warn" },
            `${F} usando :free`
          ),
          w && n(
            "span",
            { className: "nm-pill", "data-tone": "accent" },
            `#1 ${w.model}`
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
            value: S,
            onChange: (te) => v(te.target.value),
            style: { width: "185px", fontSize: "12px" }
          }),
          F > 0 && n(
            "label",
            {
              style: {
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "11.5px",
                color: A ? "var(--nm-warn)" : "var(--nm-muted)",
                cursor: "pointer"
              }
            },
            n("input", {
              type: "checkbox",
              className: "nm-check",
              checked: A,
              onChange: (te) => C(!!te.target.checked)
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
              onClick: E,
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
              onClick: $,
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
              onClick: ye,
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
              ze.map((te) => n("th", { key: te }, te))
            )
          ),
          n(
            "tbody",
            null,
            he.length === 0 ? n(
              "tr",
              null,
              n(
                "td",
                { colSpan: ze.length, style: { padding: "24px", textAlign: "center", color: "var(--nm-muted)" } },
                h.length === 0 ? "Nenhum agente retornado por ctx.agents.snapshot()." : "Nenhum agente corresponde ao filtro atual."
              )
            ) : he.map(Le)
          )
        ),
        // 3. Agentes sem uso nos últimos 30 dias (recolhido por padrão)
        pe.length > 0 && n(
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
              "aria-expanded": Se ? "true" : "false",
              onClick: () => I((te) => !te),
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
              `Sem uso nos últimos 30 dias (${pe.length})`
            ),
            n(
              "span",
              { style: { color: "var(--affordance-accent-prominent, var(--nm-primary-text))", fontWeight: 600 } },
              Se ? "Ocultar" : "Mostrar"
            )
          ),
          Se && n(
            "table",
            { className: "nm-table", "data-agents-unused-table": "true" },
            n("tbody", null, pe.map(Le))
          )
        )
      ),
      n(o, {
        target: O,
        onClose: () => D(null)
      })
    );
  };
}
function Yi(e) {
  const t = e.errorCause || e.reason || "", a = Ga(t, e.httpStatus), n = e.errorCause ? e.errorCause : cr(e.errorKind, e.reason, a);
  return e.errorKind !== "unknown" && e.errorKind !== "ok" ? {
    badge: a ? `HTTP ${a} · ${e.errorKind}` : e.errorKind,
    detail: n
  } : a ? {
    badge: `HTTP ${a}`,
    detail: n
  } : /manual/i.test(t) ? {
    badge: "manual",
    detail: n
  } : {
    badge: "erro",
    detail: n
  };
}
const wo = {
  enabled: !0,
  wakeOnFailover: !0,
  notifyOnFailover: !0,
  benchIntervalMin: 30,
  pollIntervalSec: 12
}, Co = {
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
}, wr = "nexusmind_quarantine_v1", Cr = "nexusmind_failover_log_v1", Mr = "nexusmind_autopilot_cfg_v1", Zi = "/Users/heltonfraga/.buzz/.scratch/nexusmind-failover-log.json";
function Ta() {
  var e, t;
  try {
    const a = (t = (e = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : e.getItem) == null ? void 0 : t.call(e, Mr);
    if (!a) return { ...wo };
    const n = JSON.parse(a);
    return {
      enabled: (n == null ? void 0 : n.enabled) !== !1,
      wakeOnFailover: (n == null ? void 0 : n.wakeOnFailover) !== !1,
      notifyOnFailover: (n == null ? void 0 : n.notifyOnFailover) !== !1,
      benchIntervalMin: Math.max(5, Math.min(240, Number((n == null ? void 0 : n.benchIntervalMin) || 30))),
      pollIntervalSec: Math.max(5, Math.min(120, Number((n == null ? void 0 : n.pollIntervalSec) || 12)))
    };
  } catch {
    return { ...wo };
  }
}
function el(e) {
  var t, a;
  try {
    (a = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.setItem) == null || a.call(t, Mr, JSON.stringify(e));
  } catch {
  }
}
function ft(e = Date.now()) {
  var t, a;
  try {
    const n = (a = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.getItem) == null ? void 0 : a.call(t, wr);
    if (!n) return {};
    const o = JSON.parse(n);
    if (!o || typeof o != "object") return {};
    const r = {};
    for (const [l, s] of Object.entries(o)) {
      const d = Date.parse((s == null ? void 0 : s.expiresAt) || "");
      Number.isFinite(d) && d > e && (r[l] = s);
    }
    return r;
  } catch {
    return {};
  }
}
function kn(e) {
  var t, a;
  try {
    (a = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.setItem) == null || a.call(t, wr, JSON.stringify(e));
  } catch {
  }
}
function tl(e, t, a, n, o, r = Date.now()) {
  const l = Ut(a, n), s = Co[l] || Co.unknown, d = ft(r), i = d[e], c = {
    model: e,
    group: t,
    reason: String(a || l).slice(0, 180),
    errorKind: l,
    quarantinedAt: new Date(r).toISOString(),
    expiresAt: new Date(r + s).toISOString(),
    hitCount: ((i == null ? void 0 : i.hitCount) || 0) + 1,
    lastAgent: o || (i == null ? void 0 : i.lastAgent)
  };
  return d[e] = c, kn(d), c;
}
function Mo(e) {
  if (!e)
    return kn({}), {};
  const t = ft();
  return delete t[e], kn(t), t;
}
function ia() {
  var e, t;
  try {
    const a = (t = (e = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : e.getItem) == null ? void 0 : t.call(e, Cr);
    if (!a) return [];
    const n = JSON.parse(a);
    return Array.isArray(n) ? n : [];
  } catch {
    return [];
  }
}
async function Ao(e, t) {
  var r, l;
  const a = ia(), n = [t, ...a].slice(0, 60);
  try {
    (l = (r = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : r.setItem) == null || l.call(r, Cr, JSON.stringify(n));
  } catch {
  }
  const o = e == null ? void 0 : e.host;
  if (typeof (o == null ? void 0 : o.writeFile) == "function")
    try {
      await o.writeFile(
        Zi,
        JSON.stringify({ updatedAt: (/* @__PURE__ */ new Date()).toISOString(), events: n }, null, 2)
      );
    } catch {
    }
  return n;
}
function al(e) {
  var f, b, h, _, S;
  const t = e.vipPolicy || Mt(), a = e.qualityBench || jt(), n = e.quarantines || ft(), o = e.disabledModels || [], r = zt(e.agentName, t), l = String(e.currentModel || "").trim().toLowerCase(), s = (v) => !!n[v], d = (v) => {
    const A = a[v];
    return !!(A && !A.online);
  };
  if (r) {
    const A = Array.from(
      /* @__PURE__ */ new Set([...t.vipFallbackChain || [], ...t.vipModels || []])
    ).filter((y) => {
      if (!y || je(y) || y.toLowerCase() === l) return !1;
      const N = Je(y, e.groups);
      return !(qt(y, N == null ? void 0 : N.id, t, o) === "blocked" || s(y) || d(y));
    }), C = (y) => y.sort((N, w) => {
      const T = a[N], O = a[w], D = (T != null && T.toolCallOk ? 50 : 0) + ((T == null ? void 0 : T.qualityScore) ?? 0);
      return (O != null && O.toolCallOk ? 50 : 0) + ((O == null ? void 0 : O.qualityScore) ?? 0) - D;
    }), k = A.filter((y) => !it(y));
    if (k.length > 0) {
      C(k);
      const y = k[0], N = Je(y, e.groups);
      return {
        ok: !0,
        isVip: !0,
        model: y,
        group: (N == null ? void 0 : N.id) || "nexusmind_anthropic",
        score: ((f = a[y]) == null ? void 0 : f.qualityScore) ?? 95,
        reason: `Failover VIP pago para ${e.agentName}: ${y} (${(N == null ? void 0 : N.id) || "vip"}).`
      };
    }
    const x = (((b = e.rankingSnapshot) == null ? void 0 : b.models) || []).filter((y) => {
      var D;
      const N = String((y == null ? void 0 : y.model) || "").trim();
      if (!N || N.toLowerCase() === l || je(N) || it(N) || y.isDisabled || y.online === !1 || s(N) || d(N)) return !1;
      const w = y.group || ((D = Je(N, e.groups)) == null ? void 0 : D.id);
      if (qt(N, w, t, o) === "blocked") return !1;
      const T = a[N];
      return !!(y.evalApproved === !0 || y.toolCallOk === !0 || T && T.online && T.toolCallOk === !0);
    }).sort((y, N) => (N.score || 0) - (y.score || 0));
    if (x.length > 0) {
      const y = x[0];
      return {
        ok: !0,
        isVip: !0,
        model: y.model,
        group: y.group || ((h = Je(y.model, e.groups)) == null ? void 0 : h.id) || "nexusmind_openai",
        score: y.score ?? 90,
        reason: `Failover VIP (pago alternativo) para ${e.agentName}: ${y.model}.`
      };
    }
    if (A.length > 0) {
      C(A);
      const y = A[0], N = Je(y, e.groups);
      return {
        ok: !0,
        isVip: !0,
        model: y,
        group: (N == null ? void 0 : N.id) || "nexusmind_openai",
        score: ((_ = a[y]) == null ? void 0 : _.qualityScore) ?? 70,
        reason: `Failover VIP de contingência (0 pagos disponíveis) para ${e.agentName}: ${y}.`
      };
    }
    return {
      ok: !1,
      isVip: !0,
      model: null,
      group: null,
      score: null,
      reason: `Nenhum modelo VIP pago saudável disponível para ${e.agentName} (proteção anti-downgrade ativa).`
    };
  }
  const i = [], c = /* @__PURE__ */ new Set(), m = (v, A, C, k) => {
    var R;
    const x = String(v || "").trim();
    if (!x || c.has(x.toLowerCase()) || x.toLowerCase() === l || je(x)) return;
    c.add(x.toLowerCase());
    const y = A || ((R = Je(x, e.groups)) == null ? void 0 : R.id) || "nexusmind_openai";
    if (qt(x, y, t, o) !== "auto" || s(x) || d(x)) return;
    const w = a[x], T = !!(k === !0 || w && w.online && w.toolCallOk === !0);
    if (w && w.toolCallOk === !1) return;
    const O = T ? 40 : 0, D = w ? w.qualityScore * 0.65 + C * 0.35 : C;
    i.push({
      model: x,
      group: y,
      score: Number((D + O).toFixed(1)),
      toolCallOk: w ? w.toolCallOk : T ? !0 : null,
      evalApproved: T
    });
  };
  for (const v of ((S = e.rankingSnapshot) == null ? void 0 : S.models) || [])
    v.isDisabled || v.online === !1 || m(v.model, v.group, v.score, !!(v.evalApproved ?? v.toolCallOk));
  const u = i.some((v) => v.evalApproved);
  if (!u)
    for (const v of Object.values(e.groups))
      v != null && v.defaultModel && m(v.defaultModel, v.id, 65, !1);
  const p = u ? i.filter((v) => v.evalApproved) : i;
  p.sort((v, A) => v.evalApproved !== A.evalApproved ? v.evalApproved ? -1 : 1 : v.toolCallOk === !0 != (A.toolCallOk === !0) ? v.toolCallOk === !0 ? -1 : 1 : A.score - v.score);
  const g = p[0];
  return g ? {
    ok: !0,
    isVip: !1,
    model: g.model,
    group: g.group,
    score: g.score,
    reason: `Failover Eval-First para ${e.agentName}: ${g.model} (${g.group}, score ${g.score}${g.evalApproved ? " · Eval ✓" : ""}).`
  } : {
    ok: !1,
    isVip: !1,
    model: null,
    group: null,
    score: null,
    reason: `Nenhum modelo 'auto' aprovado no Eval e fora de quarentena disponível para ${e.agentName}.`
  };
}
async function nl(e, t, a, n, o) {
  if (!n.ok || !n.model) return n;
  const r = e == null ? void 0 : e.decisions;
  if (typeof (r == null ? void 0 : r.decide) != "function") return n;
  const l = ((o == null ? void 0 : o.models) || []).filter((s) => !s.isDisabled && s.online !== !1 && (s.evalApproved === !0 || s.toolCallOk === !0)).filter((s) => a ? s.accessMode !== "blocked" : s.accessMode === "auto" || !s.autoAssignBlocked).slice(0, 3);
  if (l.length < 2) return n;
  try {
    const s = await r.decide({
      question: `Entre estes modelos já aprovados no Eval, qual escolher para o failover do agente ${t} (${a ? "VIP/Estratégico" : "Execução"})?`,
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
async function Pa(e, t, a) {
  var C, k, x, y, N;
  const n = e == null ? void 0 : e.agents, o = ((C = n == null ? void 0 : n.snapshot) == null ? void 0 : C.call(n)) || {}, r = [...o.running || [], ...o.agents || []], l = String(a.agentKeyOrName || "").trim().toLowerCase(), s = r.find(
    (w) => String((w == null ? void 0 : w.key) || "").toLowerCase() === l || String((w == null ? void 0 : w.name) || "").toLowerCase() === l || String((w == null ? void 0 : w.name) || "").toLowerCase().includes(l)
  ), d = (s == null ? void 0 : s.name) || a.agentKeyOrName, i = (s == null ? void 0 : s.key) || a.agentKeyOrName, c = ((k = s == null ? void 0 : s.config) == null ? void 0 : k.model) || null, m = ((x = s == null ? void 0 : s.config) == null ? void 0 : x.provider) || ((y = Je(c || "", t)) == null ? void 0 : y.id) || "nexusmind_openai", u = a.vipPolicy || Mt(), p = zt(d, u), g = Ga(a.errorText, a.httpStatus), f = a.errorText ? Ut(a.errorText, g) : "unknown", b = cr(
    f,
    a.errorText || "Failover acionado manualmente",
    g
  );
  if (String(m).toLowerCase() === "nexusmind_router" || String(c || "").toLowerCase().startsWith("tier/")) {
    const w = {
      id: `fo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      agentKey: i,
      agentName: d,
      isVip: p,
      fromModel: c,
      toModel: c,
      toGroup: "nexusmind_router",
      reason: a.errorText || "Roteador local ativo",
      httpStatus: g,
      errorKind: f,
      errorCause: b,
      trigger: a.trigger,
      applied: !1,
      wokeAgent: !1,
      note: `${d} já está protegido pelo Roteador Local (nexusmind_router/${c}); failover tratado in-flight.`
    };
    return await Ao(e, w), w;
  }
  c && a.errorText && tl(c, m, a.errorText, a.httpStatus, d);
  let h = al({
    agentName: d,
    currentModel: c,
    rankingSnapshot: a.rankingSnapshot,
    vipPolicy: u,
    qualityBench: a.qualityBench,
    disabledModels: a.disabledModels,
    groups: t
  });
  h = await nl(e, d, p, h, a.rankingSnapshot);
  let _ = !1, S = !1, v = h.reason;
  if (h.ok && h.model && s && typeof (n == null ? void 0 : n.save) == "function")
    try {
      const w = {
        ...s.config && typeof s.config == "object" ? s.config : {},
        model: h.model,
        provider: h.group || "nexusmind_openai"
      };
      if (await n.save(s.key, { config: w }), _ = !0, a.wakeAfter && typeof (n == null ? void 0 : n.wake) == "function")
        try {
          await n.wake(s.key), S = !0;
        } catch {
        }
      if (a.notify && typeof ((N = e == null ? void 0 : e.notifications) == null ? void 0 : N.send) == "function")
        try {
          e.notifications.send({
            title: p ? `Failover VIP · ${d}` : `Failover Automático · ${d}`,
            body: `${c || "anterior"} → ${h.model} (${f})`
          });
        } catch {
        }
    } catch (w) {
      v = `Falha ao salvar agente: ${(w == null ? void 0 : w.message) || w}`;
    }
  else s || (v = `Agente '${a.agentKeyOrName}' não encontrado no Buzz.`);
  const A = {
    id: `fo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    agentKey: i,
    agentName: d,
    isVip: p,
    fromModel: c,
    toModel: h.model,
    toGroup: h.group,
    reason: a.errorText || "Failover acionado manualmente",
    httpStatus: g,
    errorKind: f,
    errorCause: b,
    trigger: a.trigger,
    applied: _,
    wokeAgent: S,
    note: v
  };
  await Ao(e, A);
  try {
    const w = globalThis;
    typeof (w == null ? void 0 : w.dispatchEvent) == "function" && typeof (w == null ? void 0 : w.CustomEvent) == "function" && w.dispatchEvent(new w.CustomEvent("nexusmind.failover.completed", { detail: A }));
  } catch {
  }
  return A;
}
function ol(e) {
  var d, i, c, m, u;
  const t = [], a = (i = (d = e == null ? void 0 : e.relay) == null ? void 0 : d.snapshot) == null ? void 0 : i.call(d), n = (c = a == null ? void 0 : a.session) == null ? void 0 : c.agentActivity;
  if (!n || typeof n != "object") return t;
  const o = ((u = (m = e == null ? void 0 : e.agents) == null ? void 0 : m.snapshot) == null ? void 0 : u.call(m)) || {}, r = [...o.running || [], ...o.agents || []], l = /* @__PURE__ */ new Map();
  for (const p of r)
    p != null && p.pubkey && l.set(String(p.pubkey).toLowerCase(), p), p != null && p.key && l.set(String(p.key).toLowerCase(), p);
  const s = n instanceof Map ? Array.from(n.entries()) : Object.entries(n);
  for (const [p, g] of s) {
    const f = Array.isArray(g) ? g : g && typeof g == "object" ? [g] : [];
    for (const b of f) {
      const h = String((b == null ? void 0 : b.error) || (b == null ? void 0 : b.statusText) || (b == null ? void 0 : b.message) || "");
      if (!((b == null ? void 0 : b.status) === "error" || /ran into this error|weekly limit|malformed_function_call|stream ended|resource not found \(404\)|http 429|50[234]/i.test(h)) || !h) continue;
      const S = Ut(h);
      if (S === "ok" || S === "unknown") continue;
      const v = String((b == null ? void 0 : b.agentPubkey) || (b == null ? void 0 : b.pubkey) || p || "").toLowerCase(), A = l.get(v), C = (A == null ? void 0 : A.key) || p, k = (A == null ? void 0 : A.name) || (b == null ? void 0 : b.agentName) || p, x = String((b == null ? void 0 : b.turnId) || (b == null ? void 0 : b.id) || (b == null ? void 0 : b.updatedAt) || ""), y = `${C}:${S}:${x || h.slice(0, 48)}`;
      t.push({
        agentKey: C,
        agentName: k,
        errorText: h.slice(0, 220),
        errorKind: S,
        signature: y
      });
    }
  }
  return t;
}
function rl(e) {
  const t = Date.parse(e) - Date.now();
  if (!Number.isFinite(t) || t <= 0) return "expirando";
  const a = Math.ceil(t / 6e4);
  return a >= 60 ? `${Math.floor(a / 60)}h ${a % 60}m` : `${a}m`;
}
function sl(e) {
  try {
    return new Date(e).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  } catch {
    return e;
  }
}
function _n(e) {
  const t = String(e || "").trim();
  if (!t) return !1;
  const a = t.toLowerCase();
  return a !== "padrão" && a !== "padrao" && a !== "default" && a !== "none" && a !== "null";
}
function ht(e) {
  return String(e || "").trim().toLowerCase();
}
function Ea(e) {
  const t = /* @__PURE__ */ new Set(), a = [];
  for (const n of e) {
    if (!_n(n)) continue;
    const o = n.trim(), r = o.toLowerCase();
    t.has(r) || (t.add(r), a.push(o));
  }
  return a;
}
function il(e, t) {
  const a = e.react, n = a.createElement;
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
    rankingSnapshot: h,
    onNotify: _
  }) {
    const [S, v] = a.useState(!1), [A, C] = a.useState(null), [k, x] = a.useState(""), [y, N] = a.useState(null), [w, T] = a.useState("all"), [O, D] = a.useState(null), [R, I] = a.useState(null), [$, L] = a.useState(
      () => (s.vipFallbackChain || []).join(", ")
    ), [ee, q] = a.useState(
      () => (s.vipFallbackChain || []).join(", ")
    ), [j, H] = a.useState(null), P = a.useCallback(async () => {
      const M = await Fs(e);
      if (!M) return;
      I(M);
      const Y = M["tier/vip-iris"].map((X) => X.model), ne = M["tier/diretoria"].map((X) => X.model);
      Y.length > 0 && L(Y.join(", ")), ne.length > 0 && q(ne.join(", "));
    }, []);
    a.useEffect(() => {
      P();
    }, [P]);
    const ge = a.useMemo(() => {
      var M, Y;
      try {
        const ne = ((Y = (M = e == null ? void 0 : e.agents) == null ? void 0 : M.snapshot) == null ? void 0 : Y.call(M)) || {}, X = /* @__PURE__ */ new Set(), se = [];
        for (const xe of [ne.running, ne.agents])
          if (Array.isArray(xe))
            for (const ke of xe)
              !(ke != null && ke.key) || X.has(ke.key) || (X.add(ke.key), se.push(ke));
        return se.sort((xe, ke) => String(xe.name || xe.key).localeCompare(String(ke.name || ke.key)));
      } catch {
        return [];
      }
    }, [f.length, O]), he = ge.filter((M) => zt(M.name || M.key, s)), pe = ge.filter((M) => !zt(M.name || M.key, s)), Se = a.useMemo(() => {
      var Y, ne;
      const M = /* @__PURE__ */ new Map();
      for (const X of r || []) {
        const se = String((X == null ? void 0 : X.id) || "").trim(), xe = (X == null ? void 0 : X.primaryGroup) || (Array.isArray(X == null ? void 0 : X.groups) ? X.groups[0] : void 0);
        se && xe && t[xe] && M.set(se.toLowerCase(), xe);
      }
      for (const X of ge) {
        const se = String(((Y = X == null ? void 0 : X.config) == null ? void 0 : Y.model) || "").trim(), xe = String(((ne = X == null ? void 0 : X.config) == null ? void 0 : ne.provider) || "").trim();
        _n(se) && xe && t[xe] && !M.has(se.toLowerCase()) && M.set(se.toLowerCase(), xe);
      }
      return M;
    }, [r, ge]), F = (M) => {
      if (Fn(M))
        return {
          id: "nexusmind_router",
          platformKey: "router",
          groupName: "Roteador Local",
          displayName: "NexusMind Local Router (4199)",
          defaultKey: "local-router",
          defaultModel: M,
          defaultCtx: 131072,
          defaultOut: 8192
        };
      const Y = Se.get(M.toLowerCase());
      return Y && t[Y] ? t[Y] : (M.includes("/") || M.toLowerCase().includes(":free")) && t.nexusmind_openai ? t.nexusmind_openai : Je(M, t);
    }, J = a.useMemo(
      () => Ea(he.map((M) => {
        var Y;
        return String(((Y = M == null ? void 0 : M.config) == null ? void 0 : Y.model) || "");
      })),
      [he]
    ), W = a.useMemo(
      () => Ea(ge.map((M) => {
        var Y;
        return String(((Y = M == null ? void 0 : M.config) == null ? void 0 : Y.model) || "");
      })),
      [ge]
    ), ae = a.useMemo(() => {
      const M = ((R == null ? void 0 : R["tier/vip-iris"]) || []).map((X) => X.model), Y = ((R == null ? void 0 : R["tier/diretoria"]) || []).map((X) => X.model), ne = [...M, ...Y];
      return Ea([
        ...J,
        ...ne.length > 0 ? ne : s.vipFallbackChain || [],
        ...s.vipModels || []
      ]);
    }, [J, R, s.vipModels, s.vipFallbackChain]), K = a.useMemo(
      () => new Set(ae.map(ht)),
      [ae]
    ), ue = a.useMemo(
      () => new Set(W.map(ht)),
      [W]
    ), Q = (M) => {
      if (!_n(M)) return null;
      const Y = p[M.trim()];
      if (Y) return Y;
      const ne = M.trim().toLowerCase(), X = String(M.split("/").pop() || M).trim().toLowerCase();
      for (const [se, xe] of Object.entries(p || {})) {
        const ke = se.toLowerCase();
        if (ke === ne || ke === X || String(se.split("/").pop() || se).toLowerCase() === X)
          return xe;
      }
      return null;
    }, fe = Object.values(m || {}), E = Object.values(p || {}).sort((M, Y) => M.online !== Y.online ? M.online ? -1 : 1 : M.toolCallOk !== Y.toolCallOk ? M.toolCallOk ? -1 : 1 : Y.qualityScore - M.qualityScore), le = E.filter((M) => M.online && M.toolCallOk).length, ye = E.filter((M) => !M.online || !M.toolCallOk).length, Le = E.filter((M) => K.has(ht(M.model))).length, ze = E.filter((M) => ue.has(ht(M.model))).length, te = a.useMemo(() => E.filter((M) => w === "vip" ? K.has(ht(M.model)) : w === "in_use" ? ue.has(ht(M.model)) : w === "ok" ? M.online && M.toolCallOk : w === "issues" ? !M.online || !M.toolCallOk : !0), [E, w, K, ue]), U = async (M) => {
      v(!0), C(M);
      try {
        let Y = [], ne = "";
        if (M === "vip_all")
          Y = ae, ne = "VIPs (agentes VIP + marcados + cadeia)";
        else if (M === "in_use")
          Y = W, ne = "modelos em uso nos agentes";
        else {
          const Ce = ((h == null ? void 0 : h.models) || []).filter((Be) => Be.accessMode === "auto" && !Be.isDisabled).slice(0, 8).map((Be) => Be.model);
          Y = Ce.length > 0 ? Ce : Object.values(t).filter((Be) => Be.id !== "nexusmind_anthropic").map((Be) => Be.defaultModel), ne = "Pool Auto (Top 8)";
        }
        if (Y.length === 0) {
          _({ type: "info", text: `Nenhum modelo encontrado para testar em ${ne}.` });
          return;
        }
        const X = Y.map((Ce) => ({
          model: Ce,
          group: F(Ce)
        }));
        T(M === "vip_all" ? "vip" : M === "in_use" ? "in_use" : "all"), x(`Testando 0/${X.length} (${ne})...`);
        const se = await Ra(e, X, (Ce, Be, Ke) => {
          x(
            `${Ce}/${Be} — ${Ke.model} (${Ke.online ? Ke.toolCallOk ? `TC OK (${Ke.qualityScore})` : `Sem TC (${Ke.qualityScore})` : Ke.errorKind})`
          );
        });
        g(se), await bn(e, se);
        const xe = Y.map((Ce) => se[Ce]).filter(Boolean), ke = xe.filter((Ce) => Ce.online && Ce.toolCallOk).length, ce = xe.filter((Ce) => !Ce.online || !Ce.toolCallOk).length;
        _({
          type: ce > 0 ? "info" : "success",
          text: `Bench ${ne}: ${ke}/${xe.length} OK em Tool-Calling${ce > 0 ? `, ${ce} com falha` : ""}. Ranking e OrgFy sincronizados.`
        });
      } finally {
        v(!1), C(null), x("");
      }
    }, be = async (M) => {
      N(M);
      try {
        const Y = F(M), ne = await mr(e, M, Y), X = { ...p || {}, [M]: ne };
        await xn(e, X), await bn(e, X), g(X), _({
          type: ne.online && ne.toolCallOk ? "success" : "error",
          text: ne.online && ne.toolCallOk ? `${M}: OK (Tool-Calling, ${ne.latencyMs} ms, ${ne.qualityScore}/100).` : `${M}: ${ne.errorMsg || ne.errorKind} (${ne.qualityScore}/100).`
        });
      } finally {
        N(null);
      }
    }, we = async () => {
      await xn(e, {}), g({}), _({ type: "info", text: "Histórico do benchmark limpo." });
    }, G = async (M) => {
      D(M.key);
      try {
        const Y = await Pa(e, t, {
          agentKeyOrName: M.key,
          errorText: "Failover manual acionado no Cockpit NexusMind",
          trigger: "manual",
          rankingSnapshot: h,
          vipPolicy: s,
          qualityBench: p,
          disabledModels: l,
          wakeAfter: i.wakeOnFailover,
          notify: i.notifyOnFailover
        });
        u(), b(), _({
          type: Y.applied ? "success" : "error",
          text: Y.applied ? `${Y.agentName}: ${Y.fromModel || "anterior"} → ${Y.toModel}` : Y.note || `Não foi possível trocar ${Y.agentName}.`
        });
      } finally {
        D(null);
      }
    }, z = async (M, Y) => {
      const ne = Ps(Y, (X) => F(X).id);
      if (ne.length === 0) {
        _({ type: "error", text: `Informe ao menos 1 modelo para ${M}.` });
        return;
      }
      H(M);
      try {
        const X = await Is(e, M, ne);
        if (!X.ok) {
          _({ type: "error", text: X.message });
          return;
        }
        const se = {
          "tier/vip-iris": M === "tier/vip-iris" ? ne : (R == null ? void 0 : R["tier/vip-iris"]) || [],
          "tier/diretoria": M === "tier/diretoria" ? ne : (R == null ? void 0 : R["tier/diretoria"]) || [],
          manualTierGroups: Array.from(/* @__PURE__ */ new Set([...(R == null ? void 0 : R.manualTierGroups) || [], X.groupKey])),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        I(se);
        const xe = Ea([
          ...se["tier/vip-iris"].map((ke) => ke.model),
          ...se["tier/diretoria"].map((ke) => ke.model)
        ]);
        xe.length > 0 && d({ ...s, vipFallbackChain: xe }), _({ type: "success", text: X.message });
      } finally {
        H(null);
      }
    }, re = () => {
      const M = nr(s, r);
      d(M), _({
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
          n("div", { className: "nm-kpi-val nm-num" }, `${he.length} VIP / ${pe.length} pool`),
          n(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${ae.length} modelos VIP (${J.length} em uso, ${s.vipModels.length} marcados)`
          )
        ),
        n(
          "div",
          { className: "nm-kpi-card" },
          n("span", { className: "nm-kpi-label" }, "Circuit breaker (quarentena)"),
          n(
            "div",
            { className: "nm-kpi-val nm-num", style: { color: fe.length > 0 ? "var(--nm-danger)" : "var(--nm-ok)" } },
            `${fe.length} isolado${fe.length === 1 ? "" : "s"}`
          ),
          n(
            "div",
            { style: { fontSize: "11px", color: "var(--nm-muted)" } },
            fe.length > 0 ? "Auto-expira após cooldown" : "Nenhum modelo em quarentena"
          )
        ),
        n(
          "div",
          { className: "nm-kpi-card" },
          n("span", { className: "nm-kpi-label" }, "Benchmark tool-calling"),
          n("div", { className: "nm-kpi-val nm-num" }, E.length > 0 ? `${le}/${E.length} OK` : "Não rodado"),
          n(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            k || (ye > 0 ? `${ye} modelo(s) com erro ou sem TC` : "Valida tool_calls, stream e latência")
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
              checked: i.enabled,
              onChange: (M) => c({ ...i, enabled: !!M.target.checked })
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
              onChange: (M) => c({ ...i, wakeOnFailover: !!M.target.checked })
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
              onChange: (M) => d({ ...s, autoProtectAnthropic: !!M.target.checked })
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
              disabled: S || ae.length === 0,
              onClick: () => U("vip_all"),
              title: `Testa todos os ${ae.length} modelos VIP: modelos atuais dos agentes VIP + marcados como VIP + cadeia de fallback`
            },
            S && A === "vip_all" ? "Testando VIPs..." : `Testar VIPs (${ae.length})`
          ),
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "soft",
              "data-bench-in-use": "true",
              disabled: S || W.length === 0,
              onClick: () => U("in_use"),
              title: `Testa todos os ${W.length} modelos distintos configurados nos agentes do Buzz agora`
            },
            S && A === "in_use" ? "Testando em uso..." : `Testar em Uso (${W.length})`
          ),
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: S,
              onClick: () => U("auto_top"),
              title: "Testa os 8 melhores candidatos do pool automático para workers"
            },
            S && A === "auto_top" ? "Testando Pool..." : "Bench Pool Auto (Top 8)"
          )
        )
      ),
      // 3. Quarentena / Circuit Breaker (se houver modelos isolados)
      fe.length > 0 && n(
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
          n("span", { style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-danger)" } }, `Circuit Breaker — ${fe.length} modelo(s) em quarentena`),
          n(
            "button",
            {
              type: "button",
              className: "nm-btn",
              onClick: () => {
                Mo(), u(), _({ type: "info", text: "Quarentena limpa para todos os modelos." });
              },
              style: { padding: "4px 9px", fontSize: "11px" }
            },
            "Liberar Todos"
          )
        ),
        fe.map(
          (M) => n(
            "div",
            { key: M.model, className: "nm-list-row" },
            n(
              "div",
              { style: { display: "flex", flexDirection: "column", gap: "2px" } },
              n(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "8px" } },
                n("span", { className: "nm-mono", style: { fontSize: "12px", fontWeight: 600 } }, M.model),
                n("span", { className: "nm-pill", "data-tone": "danger" }, M.errorKind),
                n("span", { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } }, `expira em ${rl(M.expiresAt)}`)
              ),
              n("div", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, `${M.reason}${M.lastAgent ? ` (${M.lastAgent})` : ""}`)
            ),
            n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                onClick: () => {
                  Mo(M.model), u();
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
            R ? "Sincronizado com group/vip-iris e group/vip-leadership" : "Carregando model-control-plane.json..."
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
              value: $,
              onChange: (M) => L(M.target.value),
              placeholder: "gemini-4-hydrogen-sonar, gemini-4-hydrogen-high, claude-sonnet-4-6",
              style: { flex: "1", minWidth: "260px" }
            }),
            n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "soft",
                disabled: j === "tier/vip-iris",
                onClick: () => z("tier/vip-iris", $)
              },
              j === "tier/vip-iris" ? "Salvando..." : "Salvar Iris"
            )
          ),
          n(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
            n("span", { className: "nm-pill", "data-tone": "info", style: { minWidth: "108px", justifyContent: "center" } }, "tier/diretoria"),
            n("input", {
              type: "text",
              className: "nm-input nm-mono",
              value: ee,
              onChange: (M) => q(M.target.value),
              placeholder: "gemini-4-hydrogen-high, claude-sonnet-4-6, gemini-4-hydrogen-sonar",
              style: { flex: "1", minWidth: "260px" }
            }),
            n(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "soft",
                disabled: j === "tier/diretoria",
                onClick: () => z("tier/diretoria", ee)
              },
              j === "tier/diretoria" ? "Salvando..." : "Salvar Diretoria"
            )
          )
        ),
        ae.length > 0 && n(
          "div",
          { style: { fontSize: "11px", color: "var(--nm-muted)", lineHeight: "1.45" } },
          n("strong", { style: { color: "var(--nm-fg-secondary)", fontWeight: 600 } }, `Modelos incluídos em "Testar VIPs (${ae.length})": `),
          n("span", { className: "nm-mono" }, ae.join(", "))
        ),
        ge.length > 0 && n(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "6px", paddingTop: "4px" } },
          ge.map((M) => {
            var ce;
            const Y = zt(M.name || M.key, s), ne = String(((ce = M.config) == null ? void 0 : ce.model) || "padrão"), X = ne.split("/").pop() || ne, se = Q(ne), xe = se ? se.online ? se.toolCallOk ? "var(--nm-ok)" : "var(--nm-warn)" : "var(--nm-danger)" : null, ke = se ? se.online ? se.toolCallOk ? `Bench OK, Tool-Calling válido (${se.latencyMs ?? "?"} ms, ${se.qualityScore}/100)` : `Respondeu mas falhou em Tool-Calling (${se.qualityScore}/100)` : `Falha no Bench: ${se.errorMsg || se.errorKind}` : "Modelo ainda não testado no Bench";
            return n(
              "div",
              {
                key: M.key,
                className: "nm-surface",
                title: ke,
                style: {
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  padding: "4px 8px",
                  fontSize: "11px",
                  borderColor: se && (!se.online || !se.toolCallOk) ? "var(--nm-danger)" : Y ? "var(--nm-warn-border)" : "var(--nm-border)"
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
              n("span", { style: { fontWeight: 600 } }, M.name || M.key),
              n("span", { style: { fontSize: "10.5px", color: "var(--nm-muted)" } }, X),
              n(
                "button",
                {
                  type: "button",
                  className: "nm-pill",
                  "data-tone": Y ? "warn" : "info",
                  onClick: () => d(yn(s, M.name || M.key)),
                  title: Y ? "Agente VIP protegido (clique para mover ao Pool Auto)" : "Agente no Pool Auto (clique para promover a VIP)",
                  style: { cursor: "pointer" }
                },
                Y ? "VIP" : "Pool"
              ),
              n(
                "button",
                {
                  type: "button",
                  className: "nm-btn",
                  "data-variant": "ghost",
                  disabled: O === M.key,
                  onClick: () => G(M),
                  title: "Forçar failover inteligente agora",
                  style: { padding: "1px 5px", fontSize: "10px" }
                },
                O === M.key ? "..." : "Trocar"
              )
            );
          })
        )
      ),
      // 5. Resultados do Benchmark de Qualidade (Tool-Calling + Stream + Filtros + Re-testar)
      E.length > 0 && n(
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
            n("span", { style: { fontSize: "12px", fontWeight: 600 } }, `Benchmark de Qualidade Real (${te.length}/${E.length})`),
            n(
              "div",
              { className: "nm-segmented" },
              [
                { id: "all", label: `Todos (${E.length})` },
                { id: "vip", label: `VIPs (${Le})` },
                { id: "in_use", label: `Em uso (${ze})` },
                { id: "ok", label: `TC OK (${le})` },
                { id: "issues", label: `Com problema (${ye})` }
              ].map(
                (M) => n(
                  "button",
                  {
                    key: M.id,
                    type: "button",
                    className: "nm-seg-btn",
                    "data-active": w === M.id ? "true" : "false",
                    onClick: () => T(M.id),
                    style: { fontSize: "10.5px", padding: "3px 7px" }
                  },
                  M.label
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
              onClick: we,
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
                (M) => n("th", { key: M }, M)
              )
            )
          ),
          n(
            "tbody",
            null,
            te.length === 0 ? n(
              "tr",
              null,
              n("td", { colSpan: 8, style: { padding: "18px", textAlign: "center", color: "var(--nm-muted)", fontSize: "11.5px" } }, "Nenhum modelo testado neste filtro.")
            ) : te.slice(0, 30).map((M) => {
              const Y = K.has(ht(M.model)), ne = ue.has(ht(M.model)), X = y === M.model;
              return n(
                "tr",
                { key: M.model },
                n(
                  "td",
                  { className: "nm-mono", style: { fontWeight: 500 } },
                  n("span", null, M.model),
                  n(
                    "span",
                    { style: { marginLeft: "6px", fontSize: "10px", color: "var(--nm-muted)" } },
                    M.resolvedModel ? `→ ${M.resolvedModel}` : String(M.group || "").replace("nexusmind_", "")
                  )
                ),
                n(
                  "td",
                  null,
                  n(
                    "div",
                    { style: { display: "flex", gap: "4px", flexWrap: "wrap" } },
                    Y && n("span", { className: "nm-pill", "data-tone": "warn", style: { fontSize: "9.5px" } }, "VIP"),
                    ne && n("span", { className: "nm-pill", "data-tone": "info", style: { fontSize: "9.5px" } }, "Em uso"),
                    !Y && !ne && n("span", { style: { fontSize: "10px", color: "var(--nm-muted)" } }, "Pool")
                  )
                ),
                n(
                  "td",
                  {
                    className: "nm-num",
                    style: {
                      fontWeight: 700,
                      color: M.qualityScore >= 75 ? "var(--nm-ok)" : M.qualityScore >= 40 ? "var(--nm-warn)" : "var(--nm-danger)"
                    }
                  },
                  `${M.qualityScore}/100`
                ),
                n(
                  "td",
                  null,
                  n("span", { className: "nm-pill", "data-tone": M.toolCallOk ? "ok" : "danger" }, M.toolCallOk ? "OK" : "Falhou")
                ),
                n(
                  "td",
                  null,
                  n("span", { className: "nm-pill", "data-tone": M.streamOk ? "ok" : "danger" }, M.streamOk ? "Íntegro" : "Corte")
                ),
                n("td", { className: "nm-num", style: { color: "var(--nm-muted)" } }, M.latencyMs !== null ? `${M.latencyMs}ms` : "—"),
                n("td", { style: { fontSize: "11px", color: M.online ? "var(--nm-muted)" : "var(--nm-danger)" } }, M.errorMsg || "Saudável"),
                n(
                  "td",
                  null,
                  n(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      disabled: X || S,
                      onClick: () => be(M.model),
                      style: { padding: "3px 7px", fontSize: "10px" }
                    },
                    X ? "..." : "Re-testar"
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
          `Telemetria de Failovers (${f.length})`
        ),
        f.length === 0 ? n(
          "div",
          { style: { padding: "20px", textAlign: "center", fontSize: "12px", color: "var(--nm-muted)" } },
          "Nenhum failover disparado ainda. O watchdog monitora erros reais (404, weekly limit, stream ended, malformed_function_call) e troca automaticamente."
        ) : n(
          "table",
          { className: "nm-table" },
          n(
            "thead",
            null,
            n("tr", null, ["Hora", "Agente", "Troca", "Erro", "Origem", "Resultado"].map((M) => n("th", { key: M }, M)))
          ),
          n(
            "tbody",
            null,
            f.slice(0, 15).map((M) => {
              const Y = Yi(M);
              return n(
                "tr",
                { key: M.id },
                n("td", { className: "nm-num", style: { fontSize: "11.5px", color: "var(--nm-muted)" } }, sl(M.timestamp)),
                n(
                  "td",
                  null,
                  n("span", { style: { fontWeight: 600 } }, M.agentName),
                  M.isVip && n("span", { className: "nm-pill", "data-tone": "warn", style: { marginLeft: "6px", fontSize: "9.5px" } }, "VIP")
                ),
                n(
                  "td",
                  { className: "nm-mono", style: { fontSize: "11px" } },
                  `${M.fromModel || "—"} → ${M.toModel || "bloqueado"}`
                ),
                n(
                  "td",
                  { title: Y.detail },
                  n(
                    "div",
                    { style: { display: "flex", flexDirection: "column", gap: "3px" } },
                    n("span", { className: "nm-pill", "data-tone": Y.badge === "manual" ? "info" : "danger", style: { alignSelf: "flex-start" } }, Y.badge),
                    n("span", { style: { fontSize: "10.5px", color: "var(--nm-muted)", maxWidth: "280px", whiteSpace: "normal" } }, Y.detail)
                  )
                ),
                n("td", { style: { fontSize: "11.5px", color: "var(--nm-muted)" } }, M.trigger),
                n(
                  "td",
                  null,
                  n(
                    "span",
                    { className: "nm-pill", "data-tone": M.applied ? "ok" : "warn" },
                    M.applied ? M.wokeAgent ? "Aplicado + Wake" : "Aplicado" : "Protegido"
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
const ll = [
  { alias: "tier/vip-iris", groupKey: "group/vip-iris", label: "VIP Iris (CEO)", badge: "VIP (Sticky Retry 2×5s)" },
  { alias: "tier/diretoria", groupKey: "group/vip-leadership", label: "Diretoria & Conselho", badge: "VIP" },
  { alias: "tier/frontier", groupKey: "group/frontier", label: "Frontier / Arquitetura (Pool Auto)" },
  { alias: "tier/reasoning", groupKey: "group/reasoning", label: "Raciocínio / QA (Pool Auto)" },
  { alias: "tier/code", groupKey: "group/code", label: "Código / Dev (Pool Auto)" },
  { alias: "tier/fast", groupKey: "group/fast", label: "Rápido / Operações (Pool Auto)" }
], Ar = [
  { id: "nexusmind_openai", shortLabel: "OpenAI", label: "OpenAI / Nvidia / Mistral (nexusmind_openai)" },
  { id: "nexusmind_anthropic", shortLabel: "Anthropic", label: "Anthropic Claude (nexusmind_anthropic)" },
  { id: "nexusmind_antigravity", shortLabel: "Antigravity", label: "Antigravity / Gemini (nexusmind_antigravity)" },
  { id: "nexusmind_grok", shortLabel: "Grok", label: "xAI Grok (nexusmind_grok)" }
];
function cl(e) {
  const t = Ar.find((a) => a.id === e);
  return t ? t.shortLabel : String(e || "OpenAI").replace(/^nexusmind_/, "");
}
function dl(e) {
  if (!e || e < 0) return "—";
  if (e < 60) return `${Math.round(e)}s`;
  if (e < 3600) return `${Math.floor(e / 60)}m ${Math.round(e % 60)}s`;
  const t = Math.floor(e / 3600), a = Math.floor(e % 3600 / 60);
  return `${t}h ${a}m`;
}
function No(e) {
  if (!e) return "—";
  try {
    return new Date(e).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  } catch {
    return e.slice(11, 19) || "—";
  }
}
function ul(e) {
  const t = e.react, a = t.createElement;
  return function(o) {
    const [r, l] = t.useState(null), [s, d] = t.useState(null), [i, c] = t.useState(null), [m, u] = t.useState({}), [p, g] = t.useState(null), [f, b] = t.useState(null), [h, _] = t.useState("nexusmind_anthropic"), [S, v] = t.useState(""), [A, C] = t.useState(""), [k, x] = t.useState("0"), [y, N] = t.useState(null), w = t.useMemo(() => {
      if (Array.isArray(o.models) && o.models.length > 0) return o.models;
      try {
        const F = localStorage.getItem("nexusmind_cached_models");
        return F ? JSON.parse(F) : [];
      } catch {
        return [];
      }
    }, [o.models]), T = t.useMemo(() => {
      const F = w.filter((W) => (Array.isArray(W == null ? void 0 : W.groups) ? W.groups : W != null && W.primaryGroup ? [W.primaryGroup] : []).includes(h)).map((W) => String((W == null ? void 0 : W.id) || "").trim()).filter(Boolean), J = Array.from(new Set(F)).sort((W, ae) => W.localeCompare(ae));
      return J.length > 0 ? J : h === "nexusmind_anthropic" ? ["claude-sonnet-4-6", "claude-opus-4-6", "claude-sonnet-5-5", "claude-opus-5-5", "claude-haiku-5-5"] : h === "nexusmind_antigravity" ? ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-3.8-flash", "claude-opus-4-6-thinking"] : h === "nexusmind_grok" ? ["grok-4.5", "grok-4", "grok-3"] : [
        "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
        "nvidia/nvidia/nemotron-3.5-bolt-e4b",
        "nvidia/mistralai/mistral-large-4-1t-a52b",
        "gpt-6.1-terra",
        "gpt-6.2-sol"
      ];
    }, [w, h]);
    t.useEffect(() => {
      T.includes(S) || v(T[0] || "");
    }, [T, S]);
    const O = t.useCallback(async () => {
      const [F, J] = await Promise.all([Ia(e), ca(e)]);
      l(F), d(J);
    }, []);
    t.useEffect(() => {
      O();
      const F = setInterval(() => {
        O();
      }, 8e3);
      return () => clearInterval(F);
    }, [O]);
    const D = async (F, J) => {
      var W;
      c(F);
      try {
        const ae = await J();
        (W = o.onNotify) == null || W.call(o, { type: ae.ok ? "success" : "error", text: ae.message }), await O();
      } finally {
        c(null);
      }
    }, R = async (F) => {
      var J;
      g(F);
      try {
        const W = await Zo(e, F);
        u((ae) => ({ ...ae, [F]: W })), (J = o.onNotify) == null || J.call(o, {
          type: W.ok ? "success" : "error",
          text: W.ok ? `${F} → ${W.actualModel || "OK"} (${W.provider || "router"}, hop ${W.hop}, ${W.latencyMs}ms)` : `${F} falhou: ${W.error || `HTTP ${W.status}`}`
        }), await O();
      } finally {
        g(null);
      }
    }, I = async (F, J) => {
      var W;
      N(F);
      try {
        const ae = await er(e, F, J);
        (W = o.onNotify) == null || W.call(o, { type: ae.ok ? "success" : "error", text: ae.message }), await O();
      } finally {
        N(null);
      }
    }, $ = async (F, J, W, ae) => {
      const K = W + ae;
      if (K < 0 || K >= J.length) return;
      const ue = J.map((fe) => ({ model: fe.model, provider: fe.provider })), [Q] = ue.splice(W, 1);
      ue.splice(K, 0, Q), await I(F, ue);
    }, L = async (F, J, W) => {
      var K;
      if (J.length <= 1) {
        (K = o.onNotify) == null || K.call(o, { type: "error", text: "Mantenha pelo menos 1 modelo no tier ou clique em 'Voltar p/ Auto'." });
        return;
      }
      const ae = J.filter((ue, Q) => Q !== W).map((ue) => ({ model: ue.model, provider: ue.provider }));
      await I(F, ae);
    }, ee = async (F, J) => {
      var ue;
      const W = A.trim() || S.trim();
      if (!W) {
        (ue = o.onNotify) == null || ue.call(o, { type: "error", text: "Selecione ou digite um modelo para adicionar." });
        return;
      }
      const ae = J.filter((Q) => !(Q.model.toLowerCase() === W.toLowerCase() && Q.provider.toLowerCase() === h.toLowerCase())).map((Q) => ({ model: Q.model, provider: Q.provider })), K = { model: W, provider: h };
      if (k === "last")
        ae.push(K);
      else {
        const Q = Math.max(0, Math.min(ae.length, Number(k) || 0));
        ae.splice(Q, 0, K);
      }
      C(""), await I(F, ae);
    }, q = async (F) => {
      var J;
      N(F);
      try {
        const W = await Ms(e, F);
        (J = o.onNotify) == null || J.call(o, { type: W.ok ? "success" : "error", text: W.message }), await O();
      } finally {
        N(null);
      }
    }, j = !!(r != null && r.online), H = (r == null ? void 0 : r.open_circuits) || {}, P = (r == null ? void 0 : r.open_provider_circuits) || {}, ge = new Set((r == null ? void 0 : r.manualTierGroups) || []), he = Object.keys(H).length + Object.keys(P).length, pe = Object.entries((s == null ? void 0 : s.absorbed_errors) || {}), Se = pe.reduce((F, [, J]) => F + Number(J || 0), 0);
    return a(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: "14px" } },
      // 1. Barra de Controle do Daemon Local
      a(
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
        a(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
          a(
            "span",
            {
              className: "nm-pill",
              "data-tone": j ? "ok" : "err",
              style: { fontSize: "11px", fontWeight: 600 }
            },
            j ? "Online" : "Offline"
          ),
          a(
            "span",
            { className: "nm-mono", style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-fg)" } },
            bs
          ),
          j && a(
            "span",
            { className: "nm-num", style: { fontSize: "11.5px", color: "var(--nm-muted)" } },
            `v${(r == null ? void 0 : r.version) || "2.0"}, PID ${(r == null ? void 0 : r.pid) || "—"}, uptime ${dl(r == null ? void 0 : r.uptime_sec)}`
          )
        ),
        a(
          "div",
          { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
          a(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "primary",
              disabled: i !== null,
              onClick: () => D("start", () => ks(e))
            },
            i === "start" ? "Iniciando..." : j ? "Reiniciar" : "Iniciar Roteador"
          ),
          j && a(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: i !== null,
              onClick: () => D("stop", () => _s(e))
            },
            i === "stop" ? "Parando..." : "Parar"
          ),
          a(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: i !== null || !j,
              onClick: () => D("reset", () => Xo(e))
            },
            i === "reset" ? "Limpando..." : "Resetar Circuitos"
          ),
          a(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: i !== null,
              onClick: () => D("register", () => Yo(e))
            },
            i === "register" ? "Registrando..." : "Registrar Goose & Pi"
          ),
          a(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: i !== null,
              onClick: () => D("discover", () => Ss(e, { maxModels: 80 }))
            },
            i === "discover" ? "Testando 4 APIs..." : "Descobrir & Testar (4 APIs)"
          ),
          a(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: i !== null,
              onClick: () => D("launchagent", () => ws(e))
            },
            i === "launchagent" ? "Instalando..." : "Auto-Start macOS"
          ),
          a(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "ghost",
              onClick: () => void O()
            },
            "Atualizar"
          )
        )
      ),
      // 2. KPI Strip (4 cards)
      a(
        "div",
        { className: "nm-kpi-grid" },
        a(
          "div",
          { className: "nm-kpi-card" },
          a("span", { className: "nm-kpi-label" }, "Taxa de sucesso"),
          a("div", { className: "nm-kpi-val nm-num" }, `${((s == null ? void 0 : s.success_rate_pct) ?? 100).toFixed(1)}%`),
          a(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${(s == null ? void 0 : s.ok_count) ?? 0}/${(s == null ? void 0 : s.window_size) ?? 0} HTTP 200, ${(s == null ? void 0 : s.failed_count) ?? 0} falhas`
          )
        ),
        a(
          "div",
          { className: "nm-kpi-card" },
          a("span", { className: "nm-kpi-label" }, "Recuperações em voo"),
          a("div", { className: "nm-kpi-val nm-num" }, String((s == null ? void 0 : s.hops_recovered) ?? 0)),
          a(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${Se} erro(s) upstream absorvidos`
          )
        ),
        a(
          "div",
          { className: "nm-kpi-card" },
          a("span", { className: "nm-kpi-label" }, "Latência mediana (p50)"),
          a(
            "div",
            { className: "nm-kpi-val nm-num" },
            s != null && s.p50_latency_ms ? `${(s.p50_latency_ms / 1e3).toFixed(2)}s` : "—"
          ),
          a(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            "Circuit breaker de latência ativo (60s/120s)"
          )
        ),
        a(
          "div",
          { className: "nm-kpi-card" },
          a("span", { className: "nm-kpi-label" }, "Circuitos abertos"),
          a("div", { className: "nm-kpi-val nm-num" }, String(he)),
          a(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${Object.keys(H).length} modelo(s), ${Object.keys(P).length} provedor(es)`
          )
        )
      ),
      // 3. Circuitos Abertos
      he > 0 && a(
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
        a(
          "div",
          { style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-warn)" } },
          "Circuit breakers ativos (cooldown 180s)"
        ),
        a(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "8px" } },
          ...Object.entries(P).map(
            ([F, J]) => a(
              "span",
              { key: `prov-${F}`, className: "nm-pill nm-num", "data-tone": "err", title: J.reason },
              `Provedor ${F} (${Math.round(J.remaining_sec)}s)`
            )
          ),
          ...Object.entries(H).map(
            ([F, J]) => a(
              "span",
              { key: `mod-${F}`, className: "nm-pill nm-num", "data-tone": "warn", title: J.reason },
              `${F} (${Math.round(J.remaining_sec)}s)`
            )
          )
        )
      ),
      // 3.5 Cobertura das 4 APIs
      (r == null ? void 0 : r.discovery_report) && a(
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
        a(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          a("span", { style: { fontWeight: 600, color: "var(--nm-fg)" } }, "Cobertura 4 APIs:"),
          ...(r.discovery_report.apis || []).map(
            (F) => a(
              "span",
              {
                key: F.provider,
                className: "nm-pill nm-num",
                "data-tone": (F.approvedCount || 0) > 0 ? "ok" : F.online ? void 0 : "err",
                style: { fontSize: "10.5px" }
              },
              `${F.platform}: ${F.approvedCount ?? 0} aprov. / ${F.rawCount} cat.`
            )
          )
        ),
        a(
          "span",
          { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
          `${r.discovery_report.autoApprovedCount ?? 0} auto, ${r.discovery_report.vipApprovedCount ?? 0} VIP (${No(r.discovery_report.updatedAt)})`
        )
      ),
      // 4. Escadas Ativas por Tier (com Editor Manual de API + Modelo + Posição)
      a(
        "div",
        {
          className: "nm-surface",
          "data-tier-ladder-editor": "true",
          style: { padding: "12px 14px", display: "flex", flexDirection: "column", gap: "10px" }
        },
        a(
          "div",
          { style: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px" } },
          a(
            "span",
            { style: { fontSize: "13px", fontWeight: 600, color: "var(--nm-fg)" } },
            "Escadas de Failover por Tier (model-control-plane.json)"
          ),
          a(
            "span",
            { style: { fontSize: "11px", color: "var(--nm-muted)" } },
            "Clique em Editar em qualquer tier para escolher API, modelo e posição (#1 ao último)"
          )
        ),
        a(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "8px" } },
          ll.map((F) => {
            var fe;
            const J = ((fe = r == null ? void 0 : r.tierFallbackGroups) == null ? void 0 : fe[F.groupKey]) || [], W = m[F.alias], ae = p === F.alias, K = f === F.groupKey, ue = ge.has(F.groupKey), Q = y === F.groupKey;
            return a(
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
                  border: `1px solid ${K ? "var(--nm-primary)" : "var(--border-primary, var(--nm-border))"}`
                }
              },
              // Linha principal do Tier
              a(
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
                a(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: "6px", minWidth: "240px", flex: 1 } },
                  a(
                    "div",
                    { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                    a(
                      "code",
                      { className: "nm-mono", style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-fg)" } },
                      F.alias
                    ),
                    a("span", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, F.label),
                    F.badge && a(
                      "span",
                      { className: "nm-pill", "data-tone": "accent", style: { fontSize: "10px" } },
                      F.badge
                    ),
                    ue && a(
                      "span",
                      { className: "nm-pill", "data-tone": "ok", style: { fontSize: "10px" } },
                      "Ordem Manual"
                    )
                  ),
                  a(
                    "div",
                    { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
                    J.length === 0 ? a("span", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, "Aguardando Control Plane...") : J.slice(0, 8).map((E, le) => {
                      const ye = !!H[E.model.toLowerCase()], Le = !!P[E.provider.toLowerCase()], ze = ye || Le ? "warn" : le === 0 ? "ok" : void 0;
                      return a(
                        "span",
                        {
                          key: `${F.alias}-${E.provider}-${E.model}-${le}`,
                          className: "nm-pill nm-mono",
                          "data-tone": ze,
                          style: {
                            fontSize: "10.5px",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            padding: K ? "2px 6px" : void 0
                          },
                          title: `API: ${E.provider}${ye ? " (circuito modelo aberto)" : Le ? " (circuito provedor aberto)" : ""}`
                        },
                        a("span", null, `#${le + 1} ${E.model}`),
                        a(
                          "span",
                          { style: { opacity: 0.72, fontSize: "9.5px" } },
                          `(${cl(E.provider)})`
                        ),
                        K && a(
                          "span",
                          { style: { display: "inline-flex", alignItems: "center", gap: "2px", marginLeft: "3px" } },
                          a(
                            "button",
                            {
                              type: "button",
                              disabled: Q || le === 0,
                              onClick: () => void $(F.groupKey, J, le, -1),
                              title: "Subir colocação",
                              style: {
                                background: "transparent",
                                border: "none",
                                color: "inherit",
                                cursor: le === 0 ? "default" : "pointer",
                                opacity: le === 0 ? 0.3 : 0.9,
                                padding: "0 2px",
                                fontSize: "10px"
                              }
                            },
                            "◀"
                          ),
                          a(
                            "button",
                            {
                              type: "button",
                              disabled: Q || le === J.length - 1,
                              onClick: () => void $(F.groupKey, J, le, 1),
                              title: "Descer colocação",
                              style: {
                                background: "transparent",
                                border: "none",
                                color: "inherit",
                                cursor: le === J.length - 1 ? "default" : "pointer",
                                opacity: le === J.length - 1 ? 0.3 : 0.9,
                                padding: "0 2px",
                                fontSize: "10px"
                              }
                            },
                            "▶"
                          ),
                          a(
                            "button",
                            {
                              type: "button",
                              disabled: Q,
                              onClick: () => void L(F.groupKey, J, le),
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
                a(
                  "div",
                  { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
                  W && a(
                    "span",
                    {
                      className: "nm-pill nm-num",
                      "data-tone": W.ok ? "ok" : "err",
                      style: { fontSize: "10.5px" }
                    },
                    W.ok ? `${W.actualModel || "OK"} (hop ${W.hop}, ${W.latencyMs}ms)` : `HTTP ${W.status || "erro"}`
                  ),
                  ue && a(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      "data-variant": "ghost",
                      disabled: Q,
                      onClick: () => void q(F.groupKey),
                      style: { fontSize: "10.5px", padding: "4px 8px" }
                    },
                    "Voltar p/ Auto"
                  ),
                  a(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      "data-variant": K ? "primary" : void 0,
                      onClick: () => b(K ? null : F.groupKey),
                      style: { fontSize: "11px", padding: "4px 10px" }
                    },
                    K ? "Concluir" : "Editar"
                  ),
                  a(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      disabled: !j || ae,
                      onClick: () => void R(F.alias),
                      style: { fontSize: "11px", padding: "4px 10px" }
                    },
                    ae ? "Testando..." : "Testar"
                  )
                )
              ),
              // Painel Inline de Adição (API + Modelo + Posição) quando o Tier está em edição
              K && a(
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
                a(
                  "select",
                  {
                    className: "nm-select",
                    value: h,
                    onChange: (E) => _(String(E.target.value)),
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
                  Ar.map((E) => a("option", { key: E.id, value: E.id }, E.label))
                ),
                a(
                  "select",
                  {
                    className: "nm-select",
                    value: S,
                    onChange: (E) => v(String(E.target.value)),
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
                  T.map((E) => a("option", { key: E, value: E }, E))
                ),
                a("input", {
                  type: "text",
                  className: "nm-input",
                  placeholder: "ou digite ID exato do modelo...",
                  value: A,
                  onChange: (E) => C(String(E.target.value)),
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
                a(
                  "select",
                  {
                    className: "nm-select",
                    value: k,
                    onChange: (E) => x(String(E.target.value)),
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
                    ...Array.from({ length: Math.max(4, J.length) }, (E, le) => ({
                      v: String(le + 1),
                      label: `#${le + 2}`
                    })),
                    { v: "last", label: "Último" }
                  ].map((E) => a("option", { key: E.v, value: E.v }, E.label))
                ),
                a(
                  "button",
                  {
                    type: "button",
                    className: "nm-btn",
                    "data-variant": "primary",
                    disabled: Q,
                    onClick: () => void ee(F.groupKey, J),
                    style: { fontSize: "11px", padding: "5px 12px" }
                  },
                  Q ? "Salvando..." : "+ Adicionar na Posição"
                )
              )
            );
          })
        )
      ),
      // 5. Telemetria Recente (Últimas Requisições)
      a(
        "div",
        {
          className: "nm-surface",
          style: { padding: "12px 14px", display: "flex", flexDirection: "column", gap: "8px" }
        },
        a(
          "div",
          { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
          a(
            "span",
            { style: { fontSize: "13px", fontWeight: 600, color: "var(--nm-fg)" } },
            "Últimas Requisições no Roteador"
          ),
          pe.length > 0 && a(
            "span",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `Erros absorvidos: ${pe.slice(0, 3).map(([F, J]) => `${F} (${J}×)`).join(", ")}`
          )
        ),
        ((s == null ? void 0 : s.recent_events) || []).length === 0 ? a(
          "div",
          { style: { fontSize: "12px", color: "var(--nm-muted)", padding: "12px 0" } },
          "Nenhuma requisição registrada ainda em router-telemetry.jsonl."
        ) : a(
          "div",
          { style: { overflowX: "auto" } },
          a(
            "table",
            { style: { width: "100%", borderCollapse: "collapse", fontSize: "12px" } },
            a(
              "thead",
              null,
              a(
                "tr",
                { style: { textAlign: "left", color: "var(--nm-muted)", borderBottom: "1px solid var(--border-primary, var(--nm-border))" } },
                ["Hora", "Tier", "Modelo real", "Provedor", "Hop", "Estado", "Latência"].map(
                  (F) => a("th", { key: F, style: { padding: "6px 8px", fontWeight: 500 } }, F)
                )
              )
            ),
            a(
              "tbody",
              null,
              ((s == null ? void 0 : s.recent_events) || []).slice(0, 15).map(
                (F, J) => a(
                  "tr",
                  {
                    key: `${F.ts}-${J}`,
                    style: { borderBottom: "1px solid var(--border-primary, var(--nm-border))" }
                  },
                  a("td", { className: "nm-num", style: { padding: "6px 8px", color: "var(--nm-muted)" } }, No(F.ts)),
                  a("td", { className: "nm-mono", style: { padding: "6px 8px", color: "var(--nm-fg)" } }, F.requested_model),
                  a("td", { className: "nm-mono", style: { padding: "6px 8px", color: "var(--nm-fg-secondary)" } }, F.actual_model || "—"),
                  a("td", { style: { padding: "6px 8px", color: "var(--nm-muted)" } }, F.provider || "—"),
                  a(
                    "td",
                    { style: { padding: "6px 8px" } },
                    a(
                      "span",
                      {
                        className: "nm-pill nm-num",
                        "data-tone": F.hop > 0 ? "warn" : "ok",
                        style: { fontSize: "10.5px" }
                      },
                      F.sticky_attempt && F.sticky_attempt > 0 ? `sticky #${F.sticky_attempt}` : `hop ${F.hop}`
                    )
                  ),
                  a(
                    "td",
                    { style: { padding: "6px 8px" } },
                    a(
                      "span",
                      {
                        className: "nm-pill nm-num",
                        "data-tone": F.status === 200 ? "ok" : "err",
                        style: { fontSize: "10.5px" }
                      },
                      String(F.status)
                    )
                  ),
                  a(
                    "td",
                    { className: "nm-num", style: { padding: "6px 8px", color: "var(--nm-muted)" } },
                    `${F.latency_ms}ms`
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
const ml = "https://nexusmind.digital/api/v1", pl = "nexusmind_channel_monitor_v2_cache:", fl = [
  { value: "90m", label: "90 min" },
  { value: "24h", label: "24 h" },
  { value: "7d", label: "7 dias" },
  { value: "30d", label: "30 dias" }
];
function ma(e, t) {
  const a = new URLSearchParams();
  if (e != null && e.range && a.set("range", e.range), e != null && e.platforms && e.platforms.length > 0) {
    const o = e.platforms.map((r) => r.trim()).filter(Boolean);
    o.length > 0 && a.set("platform", o.join(","));
  }
  if (e != null && e.models && e.models.length > 0) {
    const o = e.models.map((r) => r.trim()).filter(Boolean);
    o.length > 0 && a.set("model", o.join(","));
  }
  if (e != null && e.group_ids && e.group_ids.length > 0) {
    const o = e.group_ids.filter((r) => Number.isInteger(r) && r > 0);
    o.length > 0 && a.set("group_id", o.join(","));
  }
  t && a.set("group_by", t);
  const n = a.toString();
  return n ? `?${n}` : "";
}
function gl(e) {
  var t, a;
  try {
    const n = (a = (t = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : t.getItem) == null ? void 0 : a.call(t, e);
    if (!n) return null;
    const o = JSON.parse(n);
    return o && typeof o == "object" && "data" in o && typeof o.fetched_at == "string" ? o : null;
  } catch {
    return null;
  }
}
function yl(e, t, a) {
  var n, o;
  try {
    (o = (n = globalThis == null ? void 0 : globalThis.localStorage) == null ? void 0 : n.setItem) == null || o.call(
      n,
      e,
      JSON.stringify({ data: t, fetched_at: a })
    );
  } catch {
  }
}
function hl(e) {
  if (!e || !e.trim())
    return { ok: !1, error: "Resposta vazia do gateway" };
  let t;
  try {
    t = JSON.parse(e);
  } catch {
    return { ok: !1, error: "JSON inválido retornado pelo gateway" };
  }
  if (t && typeof t == "object" && "code" in t) {
    if (t.code !== 0) {
      const a = t.message || t.reason || `Erro API (code=${t.code})`;
      return { ok: !1, error: String(a) };
    }
    return { ok: !0, data: t.data };
  }
  return { ok: !0, data: t };
}
async function pa(e, t, a, n, o, r) {
  var g;
  const l = (r != null && r.now ? r.now() : /* @__PURE__ */ new Date()).toISOString(), d = `${((r == null ? void 0 : r.baseUrl) || ml).replace(/\/+$/, "")}/channel-monitor-v2/${a}${n}`, i = (r == null ? void 0 : r.useCache) !== !1, c = `${pl}${a}${n}`, m = (f, b) => {
    if (i) {
      const h = gl(c);
      if (h && h.data !== null && h.data !== void 0)
        return {
          status: "stale",
          data: h.data,
          fetched_at: h.fetched_at,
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
  }, u = String(t || "").trim();
  if (!u)
    return m("Token de autenticação ausente");
  const p = e == null ? void 0 : e.host;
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
    }), b = Number((f == null ? void 0 : f.status) || 0), h = typeof (f == null ? void 0 : f.body) == "string" ? f.body : "";
    if (b < 200 || b >= 300) {
      let v = `HTTP ${b || "ERR"}`;
      try {
        const A = h ? JSON.parse(h) : null, C = (A == null ? void 0 : A.message) || ((g = A == null ? void 0 : A.error) == null ? void 0 : g.message) || (A == null ? void 0 : A.reason);
        C && (v = `HTTP ${b}: ${String(C)}`);
      } catch {
      }
      return m(v, b || void 0);
    }
    const _ = hl(h);
    if (!_.ok)
      return m(_.error, b);
    const S = _.data;
    return S == null || o(S) ? {
      status: "empty",
      data: S ?? null,
      fetched_at: l,
      http_status: b,
      source: "channel-monitor-v2"
    } : (i && yl(c, S, l), {
      status: "live",
      data: S,
      fetched_at: l,
      http_status: b,
      source: "channel-monitor-v2"
    });
  } catch (f) {
    const b = f != null && f.message ? String(f.message) : String(f || "Falha de rede");
    return m(b);
  }
}
function vl(e) {
  var l, s, d, i, c, m;
  if (!e || typeof e != "object") return !0;
  const t = Array.isArray(e.trend) && e.trend.length > 0, a = e.metrics, n = typeof (a == null ? void 0 : a.success_rate) == "number" && (a.success_rate > 0 || typeof a.error_rate == "number" && a.error_rate > 0), o = ((l = a == null ? void 0 : a.ttft) == null ? void 0 : l.p50_ms) !== null && ((s = a == null ? void 0 : a.ttft) == null ? void 0 : s.p50_ms) !== void 0 || ((d = a == null ? void 0 : a.duration) == null ? void 0 : d.p50_ms) !== null && ((i = a == null ? void 0 : a.duration) == null ? void 0 : i.p50_ms) !== void 0, r = ((c = e.health) == null ? void 0 : c.score) !== null && ((m = e.health) == null ? void 0 : m.score) !== void 0;
  return !t && !n && !o && !r;
}
async function bl(e, t, a, n) {
  const o = ma(a);
  return pa(
    e,
    t,
    "dimensions",
    o,
    (r) => (!Array.isArray(r == null ? void 0 : r.platforms) || r.platforms.length === 0) && (!Array.isArray(r == null ? void 0 : r.groups) || r.groups.length === 0) && (!Array.isArray(r == null ? void 0 : r.models) || r.models.length === 0),
    n
  );
}
async function xl(e, t, a, n) {
  const o = ma(a);
  return pa(
    e,
    t,
    "snapshot",
    o,
    vl,
    n
  );
}
async function Nr(e, t, a, n) {
  const o = ma(a);
  return pa(
    e,
    t,
    "models",
    o,
    (r) => !Array.isArray(r == null ? void 0 : r.items) || r.items.length === 0,
    n
  );
}
async function kl(e, t, a, n = "platform_model", o) {
  const r = ma(a, n);
  return pa(
    e,
    t,
    "matrix",
    r,
    (l) => !Array.isArray(l == null ? void 0 : l.items) || l.items.length === 0,
    o
  );
}
async function _l(e, t, a, n) {
  const o = ma(a);
  return pa(
    e,
    t,
    "errors",
    o,
    (r) => !Array.isArray(r == null ? void 0 : r.items) || r.items.length === 0,
    n
  );
}
async function Tr(e, t, a, n = "platform_model", o) {
  if (On(t)) {
    const m = { status: "empty", data: null, fetched_at: (o != null && o.now ? o.now() : /* @__PURE__ */ new Date()).toISOString(), source: "none" };
    return { dimensions: m, snapshot: m, models: m, matrix: m, errors: m };
  }
  const [r, l, s, d, i] = await Promise.all([
    bl(e, t, a, o),
    xl(e, t, a, o),
    Nr(e, t, a, o),
    kl(e, t, a, n, o),
    _l(e, t, a, o)
  ]);
  return { dimensions: r, snapshot: l, models: s, matrix: d, errors: i };
}
function Ft(e) {
  if (typeof e != "number" || !Number.isFinite(e)) return null;
  const t = e <= 1 && e >= 0 ? e * 100 : e;
  return Math.max(0, Math.min(100, t));
}
function To(e) {
  const t = Ft(e);
  return t === null ? "—" : `${t.toFixed(1)}%`;
}
function Eo(e) {
  const t = Ft(e);
  return t === null ? "—" : `${t.toFixed(2)}%`;
}
function Ye(e) {
  return typeof e != "number" || !Number.isFinite(e) ? "—" : e >= 1e3 ? `${(e / 1e3).toFixed(2)}s` : `${Math.round(e)}ms`;
}
function ln(e, t = Date.now()) {
  if (!e) return "—";
  const a = Date.parse(e);
  if (!Number.isFinite(a)) return "—";
  const n = Math.max(0, Math.floor((t - a) / 1e3));
  if (n < 10) return "agora";
  if (n < 60) return `há ${n}s`;
  const o = Math.floor(n / 60);
  if (o < 60) return `há ${o}min`;
  const r = Math.floor(o / 60);
  return r < 24 ? `há ${r}h` : `há ${Math.floor(r / 24)}d`;
}
function Sl(e, t) {
  var l, s, d, i, c, m;
  const a = t || {}, n = /* @__PURE__ */ new Map();
  for (const [u, p] of Object.entries(a))
    p && p.model && (n.set(u.toLowerCase(), p), n.set(p.model.toLowerCase(), p));
  const o = /* @__PURE__ */ new Set(), r = [];
  for (const u of e || []) {
    if (!(u != null && u.model)) continue;
    const p = a[u.model] || n.get(u.model.toLowerCase()) || null;
    p != null && p.model && o.add(p.model.toLowerCase());
    const g = u.metrics, f = typeof (g == null ? void 0 : g.success_rate) == "number" && (g.success_rate > 0 || typeof g.error_rate == "number" && g.error_rate > 0 || g.request_count > 0);
    r.push({
      key: `${u.platform || "unknown"}::${u.model}`,
      platform: u.platform || "—",
      model: u.model,
      availabilityPct: f ? Ft(g.success_rate) : null,
      errorRatePct: f ? Ft(g.error_rate) : null,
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
  for (const u of Object.values(a))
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
function wl(e) {
  const t = e.platform || "unknown";
  return e.group_name ? `${t} · ${e.group_name}` : e.group_id ? `${t} #${e.group_id}` : t;
}
function Cl(e) {
  const t = /* @__PURE__ */ new Set(), a = /* @__PURE__ */ new Set(), n = {};
  for (const o of (e == null ? void 0 : e.items) || []) {
    const r = wl(o), l = o.model || "(todos)";
    t.add(r), a.add(l), n[r] || (n[r] = {}), n[r][l] = o;
  }
  return {
    channels: Array.from(t).sort((o, r) => o.localeCompare(r)),
    models: Array.from(a).sort((o, r) => o.localeCompare(r)),
    cells: n
  };
}
const ot = {
  ok: "#22c55e",
  warn: "#f59e0b",
  error: "#ef4444"
};
function Ot(e) {
  const t = String(e || "").toLowerCase();
  return t === "healthy" || t === "ok" ? "ok" : t === "warning" || t === "degraded" ? "warn" : t === "critical" || t === "error" ? "error" : "neutral";
}
function cn(e) {
  const t = String(e || "").toLowerCase();
  return t === "healthy" || t === "ok" ? "Saudável" : t === "warning" || t === "degraded" ? "Alerta" : t === "critical" || t === "error" ? "Crítico" : "Sem amostra";
}
function Ml(e) {
  return e === "live" ? "ok" : e === "stale" ? "warn" : e === "error" ? "error" : "neutral";
}
function Al(e) {
  return e === "live" ? "Ao vivo" : e === "stale" ? "Desatualizado" : e === "error" ? "Erro" : "Sem dados";
}
function na(e) {
  return e === "ok" ? ot.ok : e === "warn" ? ot.warn : e === "error" ? ot.error : "var(--text-secondary)";
}
const oa = {
  backgroundColor: "var(--bg-panel)",
  border: "1px solid var(--border-primary)",
  borderRadius: "16px",
  padding: "12px 14px",
  fontFamily: "inherit"
}, St = {
  fontVariantNumeric: "tabular-nums",
  fontFamily: "inherit"
};
function Nl(e) {
  if (!e) return { status: "empty", fetched_at: null };
  const t = [
    e.models,
    e.snapshot,
    e.matrix,
    e.errors
  ], a = t.find((r) => r.status === "live");
  if (a)
    return { status: "live", fetched_at: a.fetched_at, http_status: a.http_status };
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
  } : { status: "empty", fetched_at: e.models.fetched_at || e.snapshot.fetched_at };
}
function Tl(e) {
  const t = e.react, a = t.createElement;
  function n(i) {
    const c = na(i.tone);
    return a(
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
          ...St
        }
      },
      a("span", {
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
    const { aggStatus: c } = i, m = Ml(c.status);
    return a(
      "div",
      {
        "data-quality-status-bar": "true",
        className: "ui-card",
        style: {
          ...oa,
          display: "flex",
          flexDirection: "column",
          gap: "10px"
        }
      },
      a(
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
        a(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          a(
            "span",
            { style: { fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" } },
            "Qualidade do gateway"
          ),
          a(n, {
            tone: m,
            label: Al(c.status),
            title: c.error || "Fonte: /api/v1/channel-monitor-v2"
          }),
          a(
            "span",
            {
              "data-quality-summary-meta": "true",
              title: "Fonte: /api/v1/channel-monitor-v2",
              style: {
                fontSize: "11.5px",
                color: "var(--text-secondary)",
                ...St
              }
            },
            `${i.measuredCount} ${i.measuredCount === 1 ? "modelo medido" : "modelos medidos"}, última medição ${i.lastMeasuredIso ? ln(i.lastMeasuredIso) : "nunca"}, ${i.approvedCount} aprovados e ${i.rejectedCount} reprovados`
          )
        ),
        a(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
          a(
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
            fl.map((u) => {
              const p = i.range === u.value;
              return a(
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
          i.platforms.length > 0 && a(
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
            a("option", { value: "all" }, "Todas plataformas"),
            i.platforms.map(
              (u) => a("option", { key: u.value, value: u.value }, u.label || u.value)
            )
          ),
          a(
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
          a(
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
      c.error && a(
        "div",
        {
          "data-quality-error-banner": "true",
          style: {
            fontSize: "11.5px",
            color: c.status === "stale" ? ot.warn : ot.error,
            backgroundColor: "var(--surface-inset)",
            border: `1px solid ${c.status === "stale" ? ot.warn : ot.error}`,
            borderRadius: "8px",
            padding: "7px 10px"
          }
        },
        c.status === "stale" ? `Exibindo último snapshot em cache (${ln(c.fetched_at)}) — falha ao atualizar: ${c.error}` : `Não foi possível carregar channel-monitor-v2: ${c.error}`
      )
    );
  }
  function r(i) {
    var f, b, h, _, S, v, A, C, k;
    const c = (f = i.snapshot) == null ? void 0 : f.data, m = c == null ? void 0 : c.metrics, u = c == null ? void 0 : c.health, p = !!m && typeof (m == null ? void 0 : m.success_rate) == "number" && (m.success_rate > 0 || typeof m.error_rate == "number" && m.error_rate > 0 || m.request_count > 0), g = [
      {
        label: "Disponibilidade",
        value: p ? To(m == null ? void 0 : m.success_rate) : "—",
        sub: p ? `Erro: ${Eo(m == null ? void 0 : m.error_rate)}` : "Sem amostras no período",
        tone: Ot(u == null ? void 0 : u.error_rate)
      },
      {
        label: "TTFT p50 / p95",
        value: m ? `${Ye((b = m.ttft) == null ? void 0 : b.p50_ms)} / ${Ye((h = m.ttft) == null ? void 0 : h.p95_ms)}` : "—",
        sub: ((_ = m == null ? void 0 : m.ttft) == null ? void 0 : _.avg_ms) !== null && ((S = m == null ? void 0 : m.ttft) == null ? void 0 : S.avg_ms) !== void 0 ? `Média: ${Ye(m.ttft.avg_ms)}` : "Primeiro token",
        tone: Ot(u == null ? void 0 : u.ttft)
      },
      {
        label: "Duração p50 / p95",
        value: m ? `${Ye((v = m.duration) == null ? void 0 : v.p50_ms)} / ${Ye((A = m.duration) == null ? void 0 : A.p95_ms)}` : "—",
        sub: ((C = m == null ? void 0 : m.duration) == null ? void 0 : C.avg_ms) !== null && ((k = m == null ? void 0 : m.duration) == null ? void 0 : k.avg_ms) !== void 0 ? `Média: ${Ye(m.duration.avg_ms)}` : "Resposta completa"
      },
      {
        label: "Saúde geral",
        value: typeof (u == null ? void 0 : u.score) == "number" ? `${Math.round(u.score)}/100` : cn(u == null ? void 0 : u.overall),
        sub: c != null && c.coverage && typeof c.coverage.aggregation_lag_seconds == "number" ? `Atraso de agregação: ${c.coverage.aggregation_lag_seconds}s` : "Monitor de canais",
        tone: Ot(u == null ? void 0 : u.overall)
      }
    ];
    return a(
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
        (x) => a(
          "div",
          {
            key: x.label,
            className: "ui-card",
            style: {
              ...oa,
              borderLeft: x.tone && x.tone !== "neutral" ? `3px solid ${na(x.tone)}` : "1px solid var(--border-primary)",
              display: "flex",
              flexDirection: "column",
              gap: "4px"
            }
          },
          a(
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
            x.tone && x.tone !== "neutral" ? a("span", {
              style: {
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                backgroundColor: na(x.tone),
                flexShrink: 0
              }
            }) : null,
            x.label
          ),
          a(
            "div",
            {
              style: {
                fontSize: "17px",
                fontWeight: 700,
                color: "var(--text-primary)",
                ...St
              }
            },
            x.value
          ),
          a(
            "span",
            {
              style: {
                fontSize: "11px",
                color: "var(--text-secondary)",
                ...St
              }
            },
            x.sub
          )
        )
      )
    );
  }
  function l(i) {
    return a(
      "div",
      {
        "data-quality-models-table": "true",
        className: "ui-card",
        style: {
          ...oa,
          display: "flex",
          flexDirection: "column",
          gap: "10px"
        }
      },
      a(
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
        a(
          "span",
          { style: { fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" } },
          `Modelos (${i.rows.length})`
        ),
        a(
          "span",
          { style: { fontSize: "11px", color: "var(--text-secondary)" } },
          "Disponibilidade e latência do gateway com benchmark local de tool-calling"
        )
      ),
      i.rows.length === 0 ? a(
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
        a(
          "span",
          { style: { fontSize: "13px", fontWeight: 500, color: "var(--text-primary)" } },
          "Nenhuma medição ainda. Medir agora leva ~1 min."
        ),
        a(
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
      ) : a(
        "div",
        { style: { overflowX: "auto" } },
        a(
          "table",
          {
            style: {
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "12px",
              ...St
            }
          },
          a(
            "thead",
            null,
            a(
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
                (c) => a(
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
          a(
            "tbody",
            null,
            i.rows.map((c) => {
              const m = Ot(c.healthBand), u = c.bench, p = u ? u.toolCallOk && u.online ? "ok" : u.online ? "warn" : "error" : "neutral", g = u ? u.toolCallOk ? `OK (${u.qualityScore}/100)` : `Falha (${u.qualityScore}/100)` : "Sem bench", f = typeof (u == null ? void 0 : u.qualityScore) == "number" ? Math.max(0, Math.min(100, Math.round(u.qualityScore))) : typeof c.healthScore == "number" ? Math.max(0, Math.min(100, Math.round(c.healthScore))) : typeof c.availabilityPct == "number" ? Math.max(0, Math.min(100, Math.round(c.availabilityPct))) : null, b = f === null ? "neutral" : f >= 80 ? "ok" : f >= 50 ? "warn" : "error";
              return a(
                "tr",
                {
                  key: c.key,
                  style: {
                    borderBottom: "1px solid var(--border-primary)"
                  }
                },
                a(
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
                a(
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
                a(
                  "td",
                  { style: { padding: "8px", whiteSpace: "nowrap", minWidth: "116px" } },
                  a(
                    "div",
                    { style: { display: "flex", alignItems: "center", gap: "8px" } },
                    a(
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
                      f !== null && a("div", {
                        style: {
                          width: `${Math.max(4, f)}%`,
                          height: "100%",
                          borderRadius: "999px",
                          backgroundColor: na(b)
                        }
                      })
                    ),
                    a(
                      "span",
                      { style: { fontSize: "11.5px", fontWeight: 600, color: "var(--text-primary)" } },
                      f !== null ? `${f}` : "—"
                    )
                  )
                ),
                a(
                  "td",
                  { style: { padding: "8px", whiteSpace: "nowrap" } },
                  a(
                    "div",
                    { style: { display: "inline-flex", alignItems: "center", gap: "6px" } },
                    a(
                      "span",
                      { style: { fontWeight: 600, color: "var(--text-primary)" } },
                      c.availabilityPct !== null ? `${c.availabilityPct.toFixed(1)}%` : "—"
                    ),
                    c.hasGatewayData && a(n, {
                      tone: m,
                      label: c.healthScore !== null ? `${Math.round(c.healthScore)}` : cn(c.healthBand)
                    })
                  )
                ),
                a(
                  "td",
                  { style: { padding: "8px", color: "var(--text-primary)", whiteSpace: "nowrap" } },
                  `${Ye(c.ttftP50Ms)} / ${Ye(c.ttftP95Ms)}`
                ),
                a(
                  "td",
                  { style: { padding: "8px", color: "var(--text-secondary)", whiteSpace: "nowrap" } },
                  `${Ye(c.durationP50Ms)} / ${Ye(c.durationP95Ms)}`
                ),
                a(
                  "td",
                  {
                    style: {
                      padding: "8px",
                      color: c.errorRatePct !== null && c.errorRatePct >= 5 ? ot.error : c.errorRatePct !== null && c.errorRatePct > 0 ? ot.warn : "var(--text-secondary)",
                      whiteSpace: "nowrap"
                    }
                  },
                  c.errorRatePct !== null ? `${c.errorRatePct.toFixed(2)}%` : "—"
                ),
                a(
                  "td",
                  { style: { padding: "8px", whiteSpace: "nowrap" } },
                  a(n, {
                    tone: p,
                    label: g,
                    title: u ? `${u.errorMsg || "Tool-calling verificado"} (${ln(u.testedAt)})` : "Execute o benchmark local na aba Ranking ou Autopiloto"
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
    const c = Cl((m = i.matrixState) == null ? void 0 : m.data);
    return a(
      "div",
      {
        "data-quality-matrix": "true",
        className: "ui-card",
        style: {
          ...oa,
          display: "flex",
          flexDirection: "column",
          gap: "10px"
        }
      },
      a(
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
        a(
          "span",
          { style: { fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" } },
          "Matriz Canal × Modelo"
        ),
        a(
          "div",
          { style: { display: "inline-flex", gap: "4px" } },
          [
            { id: "platform_model", label: "Plataforma × Modelo" },
            { id: "platform_group_model", label: "Canal/Grupo × Modelo" }
          ].map((u) => {
            const p = i.groupBy === u.id;
            return a(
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
      c.channels.length === 0 || c.models.length === 0 ? a(
        "div",
        { style: { fontSize: "12px", color: "var(--text-secondary)", padding: "10px 0" } },
        "Sem combinações canal × modelo registradas neste período."
      ) : a(
        "div",
        { style: { overflowX: "auto" } },
        a(
          "table",
          {
            style: {
              width: "100%",
              borderCollapse: "separate",
              borderSpacing: "4px",
              fontSize: "11.5px",
              ...St
            }
          },
          a(
            "thead",
            null,
            a(
              "tr",
              null,
              a(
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
                (u) => a(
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
          a(
            "tbody",
            null,
            c.channels.map(
              (u) => a(
                "tr",
                { key: u },
                a(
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
                  var h, _, S, v, A, C, k, x;
                  const g = (h = c.cells[u]) == null ? void 0 : h[p];
                  if (!g)
                    return a(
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
                  const f = Ot((_ = g.health) == null ? void 0 : _.overall), b = f === "neutral" ? "var(--border-primary)" : na(f);
                  return a(
                    "td",
                    {
                      key: `${u}::${p}`,
                      title: `${u} / ${p} — Saúde: ${cn((S = g.health) == null ? void 0 : S.overall)}`,
                      style: {
                        textAlign: "center",
                        padding: "6px 8px",
                        borderRadius: "8px",
                        backgroundColor: "var(--surface-inset)",
                        border: `1px solid ${b}`,
                        whiteSpace: "nowrap"
                      }
                    },
                    a(
                      "div",
                      { style: { fontWeight: 600, color: "var(--text-primary)" } },
                      To((v = g.metrics) == null ? void 0 : v.success_rate)
                    ),
                    a(
                      "div",
                      { style: { fontSize: "10.5px", color: "var(--text-secondary)" } },
                      `p50 ${Ye(((C = (A = g.metrics) == null ? void 0 : A.ttft) == null ? void 0 : C.p50_ms) ?? ((x = (k = g.metrics) == null ? void 0 : k.duration) == null ? void 0 : x.p50_ms))}`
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
    return a(
      "div",
      {
        "data-quality-errors": "true",
        className: "ui-card",
        style: {
          ...oa,
          display: "flex",
          flexDirection: "column",
          gap: "8px"
        }
      },
      a(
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
        a(
          "span",
          { style: { fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" } },
          `Erros recentes (${c.length})`
        ),
        a(
          "span",
          { style: { fontSize: "11px", color: "var(--text-secondary)" } },
          "Taxonomia do monitor de canais"
        )
      ),
      c.length === 0 ? a(
        "div",
        { style: { fontSize: "12px", color: "var(--text-secondary)", padding: "8px 0" } },
        "Nenhum erro registrado no período."
      ) : a(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "6px" } },
        c.map(
          (p) => a(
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
                ...St
              }
            },
            a(
              "div",
              { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
              a(
                "span",
                { style: { fontSize: "12px", fontWeight: 600, color: "var(--text-primary)" } },
                p.category
              ),
              p.ignored && a(n, { tone: "neutral", label: "Ignorado no score" }),
              p.details && p.details.length > 0 && a(
                "span",
                { style: { fontSize: "11px", color: "var(--text-secondary)" } },
                p.details.slice(0, 2).map(
                  (g) => [g.platform, g.model, g.status_code ? `HTTP ${g.status_code}` : null].filter(Boolean).join(" — ")
                ).filter(Boolean).join(", ")
              )
            ),
            a(
              "div",
              { style: { display: "flex", alignItems: "center", gap: "8px" } },
              p.count > 0 && a(
                "span",
                { style: { fontSize: "11px", color: "var(--text-secondary)" } },
                `${p.count}×`
              ),
              a(
                "span",
                {
                  style: {
                    fontSize: "12px",
                    fontWeight: 600,
                    color: p.ignored ? "var(--text-secondary)" : ot.error
                  }
                },
                Eo(p.rate)
              )
            )
          )
        )
      )
    );
  }
  return function(c) {
    const [m, u] = t.useState("24h"), [p, g] = t.useState("all"), [f, b] = t.useState("platform_model"), [h, _] = t.useState(!1), [S, v] = t.useState(!1), [A, C] = t.useState(null), [k, x] = t.useState(
      () => c.initialBundle ?? null
    ), y = t.useCallback(async () => {
      if (!(c.initialBundle && !c.token && !c.loadToken)) {
        _(!0);
        try {
          let R = String(c.token || "").trim();
          !R && typeof c.loadToken == "function" && (R = String(await c.loadToken() || "").trim());
          const I = {
            range: m,
            ...p !== "all" ? { platforms: [p] } : {}
          }, $ = await Tr(e, R, I, f);
          x($);
        } finally {
          _(!1);
        }
      }
    }, [m, p, f, c.token]), N = t.useCallback(async () => {
      if (!S) {
        v(!0), C("Medindo...");
        try {
          typeof c.onMeasureNow == "function" && await c.onMeasureNow((R) => C(R)), await y();
        } finally {
          v(!1), C(null);
        }
      }
    }, [S, c.onMeasureNow, y]);
    t.useEffect(() => {
      c.initialBundle || y();
    }, [y, c.initialBundle]);
    const w = t.useMemo(() => {
      var $, L, ee, q;
      const R = ((L = ($ = k == null ? void 0 : k.dimensions) == null ? void 0 : $.data) == null ? void 0 : L.platforms) || [];
      return R.length > 0 ? R.map((j) => ({ value: j.value, label: j.label || j.value })) : Array.from(
        new Set((((q = (ee = k == null ? void 0 : k.models) == null ? void 0 : ee.data) == null ? void 0 : q.items) || []).map((j) => j.platform).filter(Boolean))
      ).map((j) => ({ value: j, label: j }));
    }, [k]), T = t.useMemo(
      () => {
        var R, I;
        return Sl((I = (R = k == null ? void 0 : k.models) == null ? void 0 : R.data) == null ? void 0 : I.items, c.qualityBench);
      },
      [k, c.qualityBench]
    ), O = t.useMemo(() => Nl(k), [k]), D = t.useMemo(() => {
      let R = 0, I = 0, $ = 0, L = O.fetched_at || null;
      if (L) {
        const ee = Date.parse(L);
        Number.isFinite(ee) && ($ = ee);
      }
      for (const ee of T) {
        const q = ee.bench;
        if (q != null && q.testedAt) {
          const j = Date.parse(q.testedAt);
          Number.isFinite(j) && j > $ && ($ = j, L = q.testedAt);
        }
        if (q)
          q.online && q.toolCallOk ? R += 1 : I += 1;
        else {
          const j = Ot(ee.healthBand);
          j === "ok" ? R += 1 : j === "error" && (I += 1);
        }
      }
      return {
        measuredCount: T.length,
        approvedCount: R,
        rejectedCount: I,
        lastMeasuredIso: L
      };
    }, [T, O.fetched_at]);
    return a(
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
      a(o, {
        range: m,
        onChangeRange: u,
        platform: p,
        platforms: w,
        onChangePlatform: g,
        loading: h,
        measuring: S,
        measureProgress: A,
        onMeasureNow: () => void N(),
        onRefresh: () => void y(),
        aggStatus: O,
        measuredCount: D.measuredCount,
        approvedCount: D.approvedCount,
        rejectedCount: D.rejectedCount,
        lastMeasuredIso: D.lastMeasuredIso
      }),
      a(r, { snapshot: (k == null ? void 0 : k.snapshot) ?? null }),
      a(l, {
        rows: T,
        modelsState: (k == null ? void 0 : k.models) ?? null,
        measuring: S,
        measureProgress: A,
        onMeasureNow: () => void N()
      }),
      a(s, {
        matrixState: (k == null ? void 0 : k.matrix) ?? null,
        groupBy: f,
        onChangeGroupBy: b
      }),
      a(d, { errorsState: (k == null ? void 0 : k.errors) ?? null })
    );
  };
}
const Sn = [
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
function El(e, t) {
  var d;
  const a = e.createElement, n = (d = t.hostUI) == null ? void 0 : d.Tabs, o = Number(t.quarantinesCount), r = Number.isFinite(o) && o > 0 ? Math.trunc(o) : 0, l = Sn.map((i) => ({
    value: i.id,
    label: i.id === "autopilot" && r > 0 ? `${i.label} (${r})` : i.label
  })), s = {
    display: "flex",
    alignItems: "center",
    flexWrap: "nowrap",
    overflowX: "auto",
    maxWidth: "100%"
  };
  return typeof n == "function" ? a(
    "div",
    {
      className: "nm-routing-subnav",
      "data-testid": "routing-subnav",
      "data-host-ui-segmented": "true",
      style: s
    },
    a(n, {
      value: t.active,
      items: l,
      label: "Subseções de Roteamento",
      onValueChange: t.onChange,
      variant: "segmented"
    })
  ) : a(
    "div",
    {
      className: "nm-routing-subnav",
      "data-testid": "routing-subnav",
      "data-host-ui-segmented": "false",
      style: s
    },
    a(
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
        const c = t.active === i.value;
        return a(
          "button",
          {
            key: i.value,
            type: "button",
            role: "tab",
            className: "nm-seg-btn",
            "aria-selected": c ? "true" : "false",
            "data-active": c ? "true" : "false",
            onClick: () => t.onChange(i.value),
            style: { whiteSpace: "nowrap", flexShrink: 0 }
          },
          i.label
        );
      })
    )
  );
}
function zl(e) {
  const t = e.react, a = t.createElement;
  return function(o) {
    const [r, l] = t.useState(o.initialSubsection ?? "ranking"), s = Sn.find((i) => i.id === r) ?? Sn[0], d = r === "router" ? o.routerElement : r === "autopilot" ? o.autopilotElement : o.rankingElement;
    return a(
      "section",
      {
        className: "nm-routing-tab",
        "data-testid": "routing-tab",
        "data-active-subsection": r,
        style: { display: "flex", flexDirection: "column", gap: "14px" }
      },
      El(t, {
        active: r,
        onChange: l,
        quarantinesCount: o.quarantinesCount,
        hostUI: o.hostUI
      }),
      a(
        "header",
        {
          className: "nm-routing-sub-header",
          "data-testid": "routing-subsection-header",
          style: { display: "flex", flexDirection: "column", gap: "2px" }
        },
        a(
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
        a(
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
const zo = Object.freeze({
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
function Er(e) {
  var t;
  if (!e || typeof e != "object") return null;
  try {
    const a = typeof ((t = e.reflect) == null ? void 0 : t.get) == "function" ? e.reflect.get("ui") : null;
    if (a && typeof a == "object")
      return a;
  } catch {
  }
  return e.ui && typeof e.ui == "object" ? e.ui : null;
}
function Ll(e) {
  return e ? Object.keys(e).filter((t) => typeof e[t] == "function") : [];
}
const Lo = {
  live: "ao vivo",
  stale: "desatualizado",
  error: "erro"
};
function Wa(e) {
  if (e == null) return null;
  if (e instanceof Date) {
    const t = e.getTime();
    return Number.isFinite(t) ? t : null;
  }
  if (typeof e == "number")
    return Number.isFinite(e) ? e < 1e12 ? e * 1e3 : e : null;
  if (typeof e == "string" && e.trim()) {
    const t = Date.parse(e);
    return Number.isFinite(t) ? t : null;
  }
  return null;
}
function Rn(e, t = Date.now()) {
  const a = Wa(e);
  if (a === null) return "sem leitura";
  const n = Math.max(0, Math.floor((t - a) / 1e3));
  if (n < 5) return "agora";
  if (n < 60) return `há ${n}s`;
  const o = Math.floor(n / 60);
  if (o < 60) return `há ${o}m`;
  const r = Math.floor(o / 60);
  return r < 24 ? `há ${r}h` : `há ${Math.floor(r / 24)}d`;
}
function zr(e, t) {
  var s;
  const a = e.createElement, n = t.state ?? "live", o = Wa(t.updatedAt), r = (s = t.hostUI) == null ? void 0 : s.RelativeTime;
  let l;
  return typeof r == "function" && o !== null ? l = a(r, { timestamp: o }) : l = t.label ?? Rn(t.updatedAt, t.nowMs), a(
    "span",
    {
      className: "nm-data-age",
      "data-state": n,
      "data-source": t.source,
      title: `${t.source} · ${Lo[n]}`
    },
    a("span", { className: "nm-data-age-dot", "aria-hidden": "true" }),
    a("span", { className: "nm-data-age-state" }, Lo[n]),
    a("span", { "aria-hidden": "true" }, "·"),
    a("span", null, t.source),
    a("span", { "aria-hidden": "true" }, "·"),
    a("span", { className: "nm-num" }, l)
  );
}
let dn = 0;
function Po(e) {
  dn += 1;
  const t = String(e || "").replace(/[^a-zA-Z0-9_-]/g, "");
  return t ? `nm-trend-grad-${t}-${dn}` : `nm-trend-grad-${dn}`;
}
function Pl(e) {
  return e === "ok" ? "var(--nm-ok)" : e === "warn" ? "var(--nm-warn)" : e === "danger" ? "var(--nm-danger)" : e === "info" ? "var(--nm-info)" : "var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))";
}
function Lr(e) {
  const t = e.createElement;
  return function(n) {
    var pe, Se;
    const o = typeof e.useId == "function" ? e.useId() : "", r = typeof e.useMemo == "function" ? e.useMemo(() => Po(o), []) : Po(o), [l, s] = e.useState(null), d = (n.points || []).filter(
      (F) => F && typeof F.value == "number" && Number.isFinite(F.value)
    );
    if (d.length === 0)
      return t(
        "div",
        {
          className: "ov-chart-empty",
          ...n.wrapperAttr || {}
        },
        n.emptyLabel || "Sem série temporal disponível para o período."
      );
    const i = Math.max(160, n.width ?? 680), c = Math.max(80, n.height ?? 160), m = 6, u = 6, p = 18, g = 18, f = i - m - u, b = c - p - g, h = n.accentColor || Pl(n.tone), _ = n.panelBgColor || "var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))", S = n.gridColor || "var(--ov-border, var(--nm-border, var(--border-primary)))", v = n.mutedColor || "var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))", A = n.borderStrongColor || "var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))", C = n.surfaceInsetColor || "var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))", k = d.map((F) => F.value), x = typeof n.avgValue == "number" && Number.isFinite(n.avgValue) && n.avgValue > 0 ? n.avgValue : null, y = Math.max(...k, x ?? 0, 0.01), N = d.map((F, J) => {
      const W = d.length === 1 ? m + f / 2 : m + J / (d.length - 1) * f, ae = p + b - F.value / y * b;
      return { x: W, y: ae, pt: F };
    }), w = N[N.length - 1], T = !!(w != null && w.pt.isPartialToday && N.length >= 2), O = T ? N.slice(0, -1) : N, D = T ? N[N.length - 2] : null, R = T ? w : null, I = O.map((F, J) => `${J === 0 ? "M" : "L"}${F.x.toFixed(1)},${F.y.toFixed(1)}`).join(" "), $ = O.length > 0 ? O : N, L = (p + b).toFixed(1), ee = $.length >= 2 ? `${$.map((F, J) => `${J === 0 ? "M" : "L"}${F.x.toFixed(1)},${F.y.toFixed(1)}`).join(" ")} L${$[$.length - 1].x.toFixed(1)},${L} L${$[0].x.toFixed(1)},${L} Z` : "", q = x !== null ? p + b - x / y * b : null, j = l !== null && N[l] ? N[l] : null, H = ((pe = d[0]) == null ? void 0 : pe.label) || "", P = d.length >= 3 && ((Se = d[Math.floor(d.length / 2)]) == null ? void 0 : Se.label) || "", ge = w != null && w.pt.isPartialToday ? "hoje, parcial" : (w == null ? void 0 : w.pt.label) || "", he = d.length > 1 ? f / (d.length - 1) : f;
    return t(
      "div",
      {
        className: "ov-chart-wrap",
        style: { position: "relative", width: "100%", minWidth: 0 },
        onMouseLeave: () => s(null),
        ...n.wrapperAttr || {}
      },
      j && t(
        "div",
        {
          className: "ov-chart-tooltip",
          "data-chart-tooltip": "true",
          style: {
            position: "absolute",
            top: "6px",
            right: "8px",
            background: C,
            border: `1px solid ${A}`,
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
          j.pt.tooltipTitle || (j.pt.isPartialToday ? `${j.pt.label} (hoje, parcial)` : j.pt.label)
        ),
        j.pt.tooltipValue && t("div", null, j.pt.tooltipValue),
        j.pt.tooltipSub && t(
          "div",
          { style: { color: v, fontSize: "11px" } },
          j.pt.tooltipSub
        )
      ),
      t(
        "svg",
        {
          className: "ov-chart-svg",
          style: { width: "100%", height: "auto", display: "block", overflow: "visible" },
          viewBox: `0 0 ${i} ${c}`,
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
              style: { stopColor: h, stopOpacity: 0.28 }
            }),
            t("stop", {
              offset: "100%",
              style: { stopColor: h, stopOpacity: 0 }
            })
          )
        ),
        // Linha de base
        t("line", {
          x1: m,
          y1: p + b,
          x2: i - u,
          y2: p + b,
          stroke: S,
          style: { strokeWidth: 1 }
        }),
        // Área com degradê do acento
        ee && t("path", {
          d: ee,
          fill: `url(#${r})`
        }),
        // Linha média tracejada opcional
        q !== null && t(
          "g",
          { "data-avg-line": "true" },
          t("line", {
            x1: m,
            y1: q.toFixed(1),
            x2: i - u,
            y2: q.toFixed(1),
            stroke: v,
            style: { strokeWidth: 1, strokeDasharray: "4 4", opacity: 0.75 }
          }),
          n.avgLabel && t(
            "text",
            {
              x: (i - u - 6).toFixed(1),
              y: Math.max(12, q - 5).toFixed(1),
              textAnchor: "end",
              style: {
                textAnchor: "end",
                fontSize: "10.5px",
                fill: v
              }
            },
            n.avgLabel
          )
        ),
        // Curva sólida (2 px)
        I && t("path", {
          d: I,
          fill: "none",
          stroke: h,
          style: {
            strokeWidth: 2,
            strokeLinecap: "round",
            strokeLinejoin: "round"
          }
        }),
        // Segmento tracejado para "hoje, parcial" + ponto final vazado
        D && R && t(
          "g",
          { "data-partial-today-segment": "true" },
          t("line", {
            x1: D.x.toFixed(1),
            y1: D.y.toFixed(1),
            x2: R.x.toFixed(1),
            y2: R.y.toFixed(1),
            stroke: h,
            style: {
              strokeWidth: 2,
              strokeDasharray: "4 4",
              strokeLinecap: "round"
            }
          }),
          t("circle", {
            cx: R.x.toFixed(1),
            cy: R.y.toFixed(1),
            r: "4",
            fill: _,
            stroke: h,
            style: { strokeWidth: 2 }
          })
        ),
        // Ponto final vazado quando série não tem segmento parcial tracejado
        !T && w && t("circle", {
          cx: w.x.toFixed(1),
          cy: w.y.toFixed(1),
          r: "4",
          fill: _,
          stroke: h,
          style: { strokeWidth: 2 }
        }),
        // Ponto destacado no hover
        j && t(
          "g",
          null,
          t("line", {
            x1: j.x.toFixed(1),
            y1: p,
            x2: j.x.toFixed(1),
            y2: p + b,
            stroke: A,
            style: { strokeWidth: 1, strokeDasharray: "2 2" }
          }),
          t("circle", {
            cx: j.x.toFixed(1),
            cy: j.y.toFixed(1),
            r: "4.5",
            fill: h,
            stroke: _,
            style: { strokeWidth: 2 }
          })
        ),
        // Colunas interativas de hover/focus por ponto
        N.map(
          (F, J) => t("rect", {
            key: F.pt.id || `${F.pt.label}-${J}`,
            x: Math.max(0, F.x - he / 2).toFixed(1),
            y: 0,
            width: Math.max(10, he).toFixed(1),
            height: c,
            fill: "transparent",
            style: { cursor: "crosshair" },
            onMouseEnter: () => s(J),
            onFocus: () => s(J),
            tabIndex: 0,
            "aria-label": F.pt.tooltipValue ? `${F.pt.tooltipTitle || F.pt.label}: ${F.pt.tooltipValue}` : F.pt.label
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
            color: v,
            marginTop: "4px",
            fontVariantNumeric: "tabular-nums"
          }
        },
        t("span", null, H),
        P ? t("span", null, P) : null,
        t(
          "span",
          {
            style: w != null && w.pt.isPartialToday ? { color: "var(--ov-fg-sec, var(--nm-fg, inherit))", fontWeight: 500 } : void 0
          },
          ge
        )
      )
    );
  };
}
const Fl = [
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
], Il = [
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
function Ne(e) {
  if (typeof e == "number" && Number.isFinite(e)) return e;
  if (typeof e == "string" && e.trim() !== "") {
    const t = Number(e);
    if (Number.isFinite(t)) return t;
  }
  return null;
}
function Dt(e) {
  const t = Ne(e);
  if (t === null) return "—";
  const a = Math.abs(t), n = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(a);
  return t < 0 ? `-US$ ${n}` : `US$ ${n}`;
}
function _t(e) {
  const t = Ne(e);
  return t === null ? "—" : new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(Math.round(t));
}
function wn(e) {
  const t = Ne(e);
  if (t === null) return "—";
  const a = Math.abs(t), n = t < 0 ? "-" : "";
  return a >= 1e9 ? `${n}${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(a / 1e9)}B` : a >= 1e6 ? `${n}${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(a / 1e6)}M` : a >= 1e3 ? `${n}${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(a / 1e3)}k` : _t(t);
}
function Cn(e) {
  const t = Ne(e);
  return t === null || t < 0 ? "—" : t >= 1e3 ? `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  }).format(t / 1e3)} s` : `${Math.round(t)} ms`;
}
function Da(e, t = 1) {
  const a = Ne(e);
  return a === null ? "—" : `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: t,
    maximumFractionDigits: t
  }).format(a)}%`;
}
function Fo(e) {
  const t = e.getUTCDate(), a = Fl[e.getUTCMonth()] ?? "";
  return `${t} de ${a}`;
}
function Ol(e) {
  const t = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(e || "").trim());
  if (!t) return String(e || "");
  const a = Number(t[3]), n = Number(t[2]) - 1, o = Il[n] ?? t[2];
  return `${a} ${o}`;
}
function Pr(e) {
  const t = new Date(e), a = t.getUTCFullYear(), n = String(t.getUTCMonth() + 1).padStart(2, "0"), o = String(t.getUTCDate()).padStart(2, "0");
  return `${a}-${n}-${o}`;
}
function $l(e, t) {
  const a = /^(\d{4})-(\d{2})-(\d{2})/.exec(e);
  if (!a) return e;
  const n = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
  return Pr(n + t * 864e5);
}
function $t(e, t) {
  const a = (t == null ? void 0 : t.http_status) ?? null, n = String((t == null ? void 0 : t.message) || "").trim();
  return Gt(a, n) || n === Xe ? Xe : a === 403 ? `Não foi possível carregar ${e}: sem permissão (HTTP 403).` : typeof a == "number" && a > 0 ? `Não foi possível carregar ${e}: HTTP ${a}.` : n ? `Não foi possível carregar ${e}: ${n}.` : `Não foi possível carregar ${e}.`;
}
function Fr(e, t) {
  if (!Array.isArray(e) || e.length === 0) return [];
  const a = /* @__PURE__ */ new Map();
  for (const n of e) {
    const o = String((n == null ? void 0 : n.date) || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(o) || o > t) continue;
    const r = Math.max(0, Ne(n.actual_cost) ?? Ne(n.cost) ?? 0), l = Math.max(
      0,
      Ne(n.total_tokens) ?? (Ne(n.input_tokens) ?? 0) + (Ne(n.output_tokens) ?? 0)
    ), s = Math.max(0, Ne(n.requests) ?? 0), d = a.get(o);
    d ? (d.cost += r, d.tokens += l, d.requests += s) : a.set(o, {
      date: o,
      labelShort: Ol(o),
      cost: r,
      tokens: l,
      requests: s,
      isPartialToday: o === t
    });
  }
  return Array.from(a.values()).sort((n, o) => n.date.localeCompare(o.date));
}
function Ir(e, t, a = 7) {
  const n = e.filter((u) => !u.isPartialToday && u.date < t).sort((u, p) => u.date.localeCompare(p.date));
  if (n.length === 0)
    return {
      avgDailyCost: null,
      avgDailyTokens: null,
      avgDailyRequests: null,
      completeDaysUsed: 0,
      hasHistory: !1
    };
  const o = n.slice(-Math.max(1, a)), r = o.length, l = o.reduce((u, p) => u + p.cost, 0), s = o.reduce((u, p) => u + p.tokens, 0), d = o.reduce((u, p) => u + p.requests, 0), i = l / r, c = s / r, m = d / r;
  return {
    avgDailyCost: i,
    avgDailyTokens: c,
    avgDailyRequests: m,
    completeDaysUsed: r,
    hasHistory: i > 0
  };
}
function Or(e, t, a = Date.now()) {
  if (e === null || !Number.isFinite(e))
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
  const o = Math.max(0, e) / t, r = Math.floor(o), l = Dt(t);
  if (r <= 0)
    return {
      days: 0,
      avgDailyCost: t,
      estimatedDateLabel: Fo(new Date(a)),
      sentence: `No ritmo dos últimos 7 dias (${l}/dia), o saldo deve se esgotar hoje.`,
      hasHistory: !0
    };
  const s = new Date(a + r * 864e5), d = Fo(s), i = r === 1 ? "dia" : "dias";
  return {
    days: r,
    avgDailyCost: t,
    estimatedDateLabel: d,
    sentence: `No ritmo dos últimos 7 dias (${l}/dia), dura cerca de ${_t(r)} ${i} — até ${d}.`,
    hasHistory: !0
  };
}
const Rl = 2 * 60 * 60 * 1e3, Bl = 24 * 60 * 60 * 1e3;
function Wt(e, t, a = !0, n = /* @__PURE__ */ new Date()) {
  const o = n instanceof Date ? n : new Date(n);
  if (!Number.isFinite(o.getTime()))
    return { pct: null, label: "", tone: "neutral" };
  const r = ((o.getHours() * 60 + o.getMinutes()) * 60 + o.getSeconds()) * 1e3 + o.getMilliseconds();
  if (r < Rl)
    return { pct: null, label: "", tone: "neutral" };
  if (e === null || t === null || !Number.isFinite(e) || !Number.isFinite(t) || t <= 0)
    return { pct: null, label: "", tone: "neutral" };
  const l = Math.min(1, r / Bl), s = t * l;
  if (s <= 0)
    return { pct: null, label: "", tone: "neutral" };
  const d = (e - s) / s * 100, i = Math.round(d), m = `${i > 0 ? "+" : i < 0 ? "−" : ""}${Math.abs(i)}% contra o mesmo horário`;
  let u = "neutral";
  return a ? u = i <= 0 ? "ok" : "warn" : u = i >= 0 ? "ok" : "warn", { pct: d, label: m, tone: u };
}
function $r(e) {
  var c, m, u;
  const t = /* @__PURE__ */ new Map(), a = (p, g) => {
    const f = String(g || p).trim() || p, b = f.toLowerCase();
    let h = t.get(b);
    return h || (h = { id: p, name: f, costUsd: 0, requests: 0, tokens: 0 }, t.set(b, h)), h;
  };
  if (Array.isArray(e.snapshotGroups) && e.snapshotGroups.length > 0)
    for (const p of e.snapshotGroups) {
      const g = String(p.group_name || (p.group_id ? `Grupo #${p.group_id}` : "Sem grupo")).trim(), f = a(String(p.group_id ?? g), g);
      f.costUsd += Math.max(0, Ne(p.actual_cost) ?? Ne(p.cost) ?? 0), f.requests += Math.max(0, Ne(p.requests) ?? 0), f.tokens += Math.max(0, Ne(p.total_tokens) ?? 0);
    }
  else if (Array.isArray(e.apiKeys) && e.apiKeys.length > 0 && ((c = e.apiKeysUsage) != null && c.stats))
    for (const p of e.apiKeys) {
      const g = String(((m = p.group) == null ? void 0 : m.name) || (p.group_id ? `Grupo #${p.group_id}` : p.name || `Chave #${p.id}`)), f = a(String(p.group_id ?? p.id), g), b = e.apiKeysUsage.stats[String(p.id)];
      b && (f.costUsd += Math.max(0, Ne(b.total_actual_cost) ?? 0));
    }
  if (Array.isArray(e.apiKeys))
    for (const p of e.apiKeys)
      (u = p.group) != null && u.name && a(String(p.group_id ?? p.group.id ?? p.group.name), p.group.name);
  if (Array.isArray(e.availableChannels))
    for (const p of e.availableChannels) {
      const g = String(p.name || p.platform || "").trim();
      g && a(String(p.id ?? g), g);
    }
  const n = Array.from(t.values()).sort((p, g) => g.costUsd !== p.costUsd ? g.costUsd - p.costUsd : p.name.localeCompare(g.name)), o = n.reduce((p, g) => p + g.costUsd, 0), r = n.map((p) => {
    const g = p.costUsd <= 0 && p.requests <= 0, f = o > 0 ? p.costUsd / o * 100 : 0;
    return {
      id: p.id,
      name: p.name,
      costUsd: p.costUsd,
      requests: p.requests,
      tokens: p.tokens,
      sharePct: f,
      unused: g,
      subtitle: g ? "sem uso" : p.requests > 0 ? `${_t(p.requests)} ${p.requests === 1 ? "requisição" : "requisições"}` : ""
    };
  }), l = /* @__PURE__ */ new Map();
  if (Array.isArray(e.snapshotModels))
    for (const p of e.snapshotModels) {
      const g = String(p.model || "").trim();
      if (!g) continue;
      const f = g.toLowerCase();
      let b = l.get(f);
      b || (b = { id: g, name: g, costUsd: 0, requests: 0, tokens: 0 }, l.set(f, b)), b.costUsd += Math.max(0, Ne(p.actual_cost) ?? Ne(p.cost) ?? 0), b.requests += Math.max(0, Ne(p.requests) ?? 0), b.tokens += Math.max(0, Ne(p.total_tokens) ?? 0);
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
      subtitle: g ? "sem uso" : p.requests > 0 ? `${_t(p.requests)} ${p.requests === 1 ? "requisição" : "requisições"}` : ""
    };
  });
  return {
    groups: r,
    models: i,
    totalGroupCostUsd: o,
    totalModelCostUsd: d
  };
}
function Dl(e, t) {
  const a = String(e || "").toLowerCase();
  return a === "critical" || a === "error" ? "err" : a === "warning" || a === "degraded" ? "warn" : a === "healthy" || a === "ok" ? "ok" : typeof t == "number" ? t < 95 ? "err" : t < 99 ? "warn" : "ok" : "ok";
}
function Rr(e) {
  return e === "err" ? "Crítico" : e === "warn" ? "Instável" : "Estável";
}
function ql(e, t, a, n) {
  const o = e.toLowerCase();
  if (Array.isArray(t) && t.length > 0) {
    for (const l of t) {
      if (l.ignored) continue;
      const s = (l.details || []).find(
        (d) => d.platform && d.platform.toLowerCase() === o
      );
      if (s) {
        const d = s.status_code ? `HTTP ${s.status_code}` : "", i = l.category || "erro upstream";
        return d ? `${i} (${d})` : i;
      }
    }
    const r = t.find((l) => !l.ignored);
    if (r && a !== null && a > 0)
      return `${r.category} (${Da(Ft(r.rate), 1)})`;
  }
  return a !== null && a >= 1 ? `Taxa de erro elevada (${Da(a, 1)})` : n !== null && n >= 2500 ? `Latência inicial alta (TTFT p50 ${Cn(n)})` : null;
}
function Ul(e) {
  var s, d, i, c, m, u, p, g, f, b, h, _, S, v, A, C, k, x;
  if (!e) return [];
  const t = ((d = (s = e.errors) == null ? void 0 : s.data) == null ? void 0 : d.items) || [], a = ((c = (i = e.matrix) == null ? void 0 : i.data) == null ? void 0 : c.items) || [], n = ((u = (m = e.models) == null ? void 0 : m.data) == null ? void 0 : u.items) || [], o = /* @__PURE__ */ new Map(), r = { ok: 0, warn: 1, err: 2 }, l = (y, N, w, T, O, D, R, I) => {
    const $ = N.toLowerCase(), L = Math.max(1, T || 1), ee = Ft(O), q = Ft(D), j = Dl(I, ee);
    let H = o.get($);
    H || (H = {
      id: y,
      name: N,
      platform: w,
      weightSum: 0,
      successWeighted: 0,
      errorWeighted: 0,
      ttftValues: [],
      worstTone: j
    }, o.set($, H)), H.weightSum += L, ee !== null && (H.successWeighted += ee * L), q !== null && (H.errorWeighted += q * L), typeof R == "number" && Number.isFinite(R) && H.ttftValues.push(R), r[j] > r[H.worstTone] && (H.worstTone = j);
  };
  if (a.length > 0)
    for (const y of a) {
      const N = y.group_name || y.platform || "Grupo";
      l(
        String(y.group_id ?? y.platform ?? N),
        N,
        y.platform || N,
        ((p = y.metrics) == null ? void 0 : p.request_count) || 0,
        (g = y.metrics) == null ? void 0 : g.success_rate,
        (f = y.metrics) == null ? void 0 : f.error_rate,
        (h = (b = y.metrics) == null ? void 0 : b.ttft) == null ? void 0 : h.p50_ms,
        (_ = y.health) == null ? void 0 : _.overall
      );
    }
  else if (n.length > 0)
    for (const y of n) {
      const N = y.platform || "Gateway";
      l(
        N,
        N,
        N,
        ((S = y.metrics) == null ? void 0 : S.request_count) || 0,
        (v = y.metrics) == null ? void 0 : v.success_rate,
        (A = y.metrics) == null ? void 0 : A.error_rate,
        (k = (C = y.metrics) == null ? void 0 : C.ttft) == null ? void 0 : k.p50_ms,
        (x = y.health) == null ? void 0 : x.overall
      );
    }
  return Array.from(o.values()).map((y) => {
    const N = y.weightSum > 0 ? y.successWeighted / y.weightSum : null, w = y.weightSum > 0 ? y.errorWeighted / y.weightSum : null, T = y.ttftValues.length > 0 ? y.ttftValues.reduce((D, R) => D + R, 0) / y.ttftValues.length : null, O = y.worstTone !== "ok" ? ql(y.platform, t, w, T) : null;
    return {
      id: y.id,
      name: y.name,
      tone: y.worstTone,
      statusLabel: Rr(y.worstTone),
      availabilityPct: N,
      ttftP50Ms: T,
      errorRatePct: w,
      cause: O
    };
  }).sort((y, N) => r[N.tone] !== r[y.tone] ? r[N.tone] - r[y.tone] : y.name.localeCompare(N.name));
}
function Br(e) {
  if (!e || typeof e != "object") return e;
  const t = e.host;
  return !t || typeof t.request != "function" ? e : {
    ...e,
    host: {
      ...t,
      request: (a) => t.request(a)
    }
  };
}
function qe(e, t) {
  const a = t instanceof Error ? t.message : String(t || "Erro inesperado");
  return {
    status: "error",
    data: null,
    fetched_at: null,
    source: "none",
    route: e,
    error: { http_status: null, message: a }
  };
}
function Mn(e, t) {
  return {
    status: e.status,
    data: e.data ? t(e.data) : null,
    fetched_at: e.fetched_at,
    source: e.source,
    route: e.route,
    error: e.error
  };
}
function jl(e) {
  return e.map((t) => {
    const a = t.availabilityPct, n = a === null ? "ok" : a < 95 ? "err" : a < 99 ? "warn" : "ok", o = a !== null ? Math.max(0, Math.round((100 - a) * 10) / 10) : null;
    return {
      id: t.id,
      name: t.label,
      tone: n,
      statusLabel: Rr(n),
      availabilityPct: a,
      ttftP50Ms: t.p50Ms,
      errorRatePct: o,
      cause: n !== "ok" && o !== null ? `Taxa de erro local de ${Da(o, 1)}` : null
    };
  });
}
async function Gl(e, t, a, n, o, r) {
  var ee, q, j, H;
  const l = Pt(e, {
    mcpUrl: t.mcpUrl,
    getToken: () => r,
    storage: t.storage,
    now: () => a,
    userAgent: "BuzzDesktop/3.0"
  }), [s, d, i, c, m, u, p] = await Promise.all([
    l.getProfile().catch((P) => qe("mcp:user_get_profile", P)),
    l.getDashboard().catch((P) => qe("mcp:user_get_dashboard", P)),
    l.fetchDailyUsageCurve({
      start_date: o,
      end_date: n,
      todayDateKey: n
    }).catch((P) => qe("mcp:user_get_usage_stats", P)),
    l.listGroups().catch((P) => qe("mcp:user_list_groups", P)),
    l.listApiKeys({ page: 1, page_size: 100 }).catch((P) => qe("mcp:user_list_api_keys", P)),
    l.fetchPaginatedUsageLogs({
      start_date: o,
      end_date: n,
      maxPages: t.usageMaxPages ?? 5,
      pageSize: 100
    }).catch((P) => qe("mcp:user_list_usage", P)),
    Li(e, { now: () => a }).catch(
      (P) => qe("local:router-telemetry", P)
    )
  ]), g = Ne((ee = s.data) == null ? void 0 : ee.balance), f = g !== null && s.data ? Mn(s, (P) => {
    var ge;
    return {
      balanceUsd: g,
      username: P.username ?? null,
      email: P.email ?? null,
      activeApiKeys: Ne(((ge = d.data) == null ? void 0 : ge.active_api_keys) ?? P.active_api_keys)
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
  }, b = Fr((q = i.data) == null ? void 0 : q.trend, n), h = Ir(b, n, 7), _ = Or(((j = f.data) == null ? void 0 : j.balanceUsd) ?? null, h.avgDailyCost, a), S = i.status === "error" && b.length === 0 ? {
    status: "error",
    data: null,
    fetched_at: i.fetched_at,
    source: i.source,
    route: i.route,
    error: i.error
  } : {
    status: b.length === 0 && i.status === "live" ? "empty" : i.status,
    data: { points: b, average7d: h, runway: _ },
    fetched_at: i.fetched_at,
    source: i.source,
    route: i.route,
    error: i.error
  }, v = b.find((P) => P.isPartialToday) ?? null, A = d.status === "error" && !v ? {
    status: "error",
    data: null,
    fetched_at: d.fetched_at,
    source: d.source,
    route: d.route,
    error: d.error
  } : (() => {
    const P = d.data, ge = Ne(P == null ? void 0 : P.today_actual_cost) ?? Ne(P == null ? void 0 : P.today_cost) ?? (v ? v.cost : null), he = Ne(P == null ? void 0 : P.today_tokens) ?? (v ? v.tokens : null), pe = Ne(P == null ? void 0 : P.today_requests) ?? (v ? v.requests : null), Se = Ne(P == null ? void 0 : P.average_duration_ms);
    return {
      status: d.status === "error" ? "stale" : d.status,
      data: {
        costUsd: ge,
        tokens: he,
        requests: pe,
        ttftMs: Se,
        costDelta: Wt(ge, h.avgDailyCost, !0, a),
        tokensDelta: Wt(he, h.avgDailyTokens, !0, a),
        requestsDelta: Wt(pe, h.avgDailyRequests, !0, a)
      },
      fetched_at: d.fetched_at ?? S.fetched_at,
      source: d.source,
      route: d.route,
      error: d.error
    };
  })(), C = {}, k = [];
  for (const P of Array.isArray(c.data) ? c.data : [])
    P && typeof P.id == "number" && P.name && (C[P.id] = String(P.name)), P && (P.name || P.platform) && k.push({
      name: String(P.name || P.platform),
      description: String(P.description || ""),
      platforms: []
    });
  const x = Array.isArray((H = m.data) == null ? void 0 : H.items) ? m.data.items : [], y = u.data, N = ((y == null ? void 0 : y.byGroup) || []).map((P) => ({
    group_id: P.group_id ?? 0,
    group_name: P.group_id && C[P.group_id] || P.group_name,
    requests: P.requests,
    total_tokens: P.total_tokens,
    cost: P.cost,
    actual_cost: P.actual_cost
  })), w = (y == null ? void 0 : y.byModel) || [], T = {
    ...$r({
      snapshotGroups: N,
      snapshotModels: w,
      apiKeys: x,
      availableChannels: k
    }),
    sampleNotice: (y == null ? void 0 : y.notice) ?? null
  }, O = T.groups.length > 0 || T.models.length > 0, D = u.status === "error" && !O ? {
    status: "error",
    data: null,
    fetched_at: u.fetched_at,
    source: u.source,
    route: u.route,
    error: u.error
  } : {
    status: O ? u.status === "error" ? "stale" : u.status : "empty",
    data: T,
    fetched_at: u.fetched_at ?? c.fetched_at,
    source: u.source !== "none" ? u.source : c.source,
    route: "mcp:user_list_usage",
    error: u.error
  }, R = Array.isArray(p.data) ? p.data : [], I = jl(R), $ = {
    status: I.length > 0 ? "live" : "empty",
    data: I,
    fetched_at: p.fetched_at,
    source: I.length > 0 ? "mcp" : "none",
    route: "local:router-telemetry"
  };
  let L;
  if (u.status === "error" && !y)
    L = {
      status: "error",
      data: null,
      fetched_at: u.fetched_at,
      source: u.source,
      route: u.route,
      error: u.error
    };
  else {
    const P = (y == null ? void 0 : y.byAgent) ?? Ka([]), ge = P.totals.attributed_requests > 0;
    L = {
      status: ge ? u.status === "stale" ? "stale" : "live" : "empty",
      data: {
        report: P,
        hasAttributedAgents: ge,
        sampleNotice: (y == null ? void 0 : y.notice) ?? null
      },
      fetched_at: u.fetched_at,
      source: u.source,
      route: "mcp:user_list_usage",
      error: u.error
    };
  }
  return {
    generatedAt: new Date(a).toISOString(),
    todayDateKey: n,
    balance: f,
    trend: S,
    today: A,
    money: D,
    health: $,
    agents: L
  };
}
async function Kl(e, t) {
  var q, j, H, P, ge, he, pe, Se, F, J, W, ae, K, ue;
  const a = t.nowMs ?? Date.now(), n = Pr(a), o = $l(n, -29), r = String(t.token || "").trim();
  if (!t.client && gt(r, t.preferMcp))
    return Gl(e, t, a, n, o, r);
  const l = t.client ?? Vt(e, {
    getToken: () => r,
    baseUrl: t.baseUrl,
    storage: t.storage,
    now: () => new Date(a),
    userAgent: "BuzzDesktop/3.0"
  }), s = Br(e), d = t.channelMonitorFetcher ?? Tr, [
    i,
    c,
    m,
    u,
    p,
    g,
    f,
    b
  ] = await Promise.all([
    l.getUserProfile().catch((Q) => qe("/user/profile", Q)),
    l.getWalletBalance().catch((Q) => qe("/wallet/balance", Q)),
    l.getDashboardStats().catch((Q) => qe("/usage/dashboard/stats", Q)),
    l.getDashboardSnapshotV2({
      start_date: o,
      end_date: n,
      granularity: "day",
      include_trend: !0,
      include_model_stats: !0,
      include_group_stats: !0
    }).catch((Q) => qe("/usage/dashboard/snapshot-v2", Q)),
    l.listApiKeys({ page: 1, page_size: 100 }).catch((Q) => qe("/keys", Q)),
    l.listAvailableChannels().catch((Q) => qe("/groups/available", Q)),
    l.listUsage({
      start_date: o,
      end_date: n,
      page: 1,
      page_size: 200
    }).catch((Q) => qe("/usage", Q)),
    d(s, r, { range: "24h" }, "platform_group_model").catch(
      (Q) => ({ __error: Q })
    )
  ]);
  let h = null;
  (u.status === "error" || !u.data || !Array.isArray(u.data.trend)) && (h = await l.getDashboardTrend({
    start_date: o,
    end_date: n,
    granularity: "day"
  }).catch(() => null));
  const _ = Array.isArray((q = p.data) == null ? void 0 : q.items) ? p.data.items : [];
  let S = null;
  if ((!((j = u.data) != null && j.groups) || u.data.groups.length === 0) && _.length > 0) {
    const Q = _.map((fe) => fe.id).filter((fe) => typeof fe == "number" && fe > 0).slice(0, 100);
    if (Q.length > 0) {
      const fe = await l.getApiKeysUsage(Q).catch(() => null);
      fe != null && fe.data && (S = fe.data);
    }
  }
  let v;
  const A = Ne((H = i.data) == null ? void 0 : H.balance), C = Ne((P = c.data) == null ? void 0 : P.balance_usd);
  A !== null && i.data ? v = Mn(i, (Q) => ({
    balanceUsd: A,
    username: Q.username ?? null,
    email: Q.email ?? null,
    activeApiKeys: Ne(Q.active_api_keys)
  })) : C !== null && c.data ? v = Mn(c, () => {
    var Q, fe, E;
    return {
      balanceUsd: C,
      username: ((Q = i.data) == null ? void 0 : Q.username) ?? null,
      email: ((fe = i.data) == null ? void 0 : fe.email) ?? null,
      activeApiKeys: Ne((E = i.data) == null ? void 0 : E.active_api_keys)
    };
  }) : i.status === "error" ? v = {
    status: "error",
    data: null,
    fetched_at: i.fetched_at,
    source: i.source,
    route: i.route,
    error: i.error
  } : c.status === "error" ? v = {
    status: "error",
    data: null,
    fetched_at: c.fetched_at,
    source: c.source,
    route: c.route,
    error: c.error
  } : v = {
    status: "empty",
    data: { balanceUsd: null, username: null, email: null, activeApiKeys: null },
    fetched_at: i.fetched_at ?? c.fetched_at,
    source: i.source,
    route: "/user/profile"
  };
  const k = (ge = u.data) != null && ge.trend && u.data.trend.length > 0 ? u.data.trend : ((he = h == null ? void 0 : h.data) == null ? void 0 : he.trend) ?? null, x = (pe = u.data) != null && pe.trend && u.data.trend.length > 0 ? u : h ?? u, y = Fr(k, n), N = Ir(y, n, 7), w = Or(
    ((Se = v.data) == null ? void 0 : Se.balanceUsd) ?? null,
    N.avgDailyCost,
    a
  ), T = x.status === "error" && y.length === 0 ? {
    status: "error",
    data: null,
    fetched_at: x.fetched_at,
    source: x.source,
    route: x.route,
    error: x.error
  } : {
    status: y.length === 0 && x.status === "live" ? "empty" : x.status,
    data: { points: y, average7d: N, runway: w },
    fetched_at: x.fetched_at,
    source: x.source,
    route: x.route,
    error: x.error
  }, O = y.find((Q) => Q.isPartialToday) ?? null, D = m.status === "error" && !O ? {
    status: "error",
    data: null,
    fetched_at: m.fetched_at,
    source: m.source,
    route: m.route,
    error: m.error
  } : (() => {
    var ze, te, U, be;
    const Q = m.data, fe = Ne(Q == null ? void 0 : Q.today_actual_cost) ?? Ne(Q == null ? void 0 : Q.today_cost) ?? (O ? O.cost : null), E = Ne(Q == null ? void 0 : Q.today_tokens) ?? (O ? O.tokens : null), le = Ne(Q == null ? void 0 : Q.today_requests) ?? (O ? O.requests : null), Le = (b && !b.__error ? Ne((be = (U = (te = (ze = b.snapshot) == null ? void 0 : ze.data) == null ? void 0 : te.metrics) == null ? void 0 : U.ttft) == null ? void 0 : be.p50_ms) : null) ?? Ne(Q == null ? void 0 : Q.average_duration_ms);
    return {
      status: m.status === "error" ? "stale" : m.status,
      data: {
        costUsd: fe,
        tokens: E,
        requests: le,
        ttftMs: Le,
        costDelta: Wt(fe, N.avgDailyCost, !0, a),
        tokensDelta: Wt(E, N.avgDailyTokens, !0, a),
        requestsDelta: Wt(le, N.avgDailyRequests, !0, a)
      },
      fetched_at: m.fetched_at ?? T.fetched_at,
      source: m.source,
      route: m.route,
      error: m.error
    };
  })(), R = $r({
    snapshotGroups: (F = u.data) == null ? void 0 : F.groups,
    snapshotModels: (J = u.data) == null ? void 0 : J.models,
    apiKeys: _,
    apiKeysUsage: S,
    availableChannels: g.data ?? void 0
  }), I = R.groups.length > 0 || R.models.length > 0, $ = u.status === "error" && !I ? {
    status: "error",
    data: null,
    fetched_at: u.fetched_at,
    source: u.source,
    route: u.route,
    error: u.error
  } : {
    status: I ? u.status : "empty",
    data: R,
    fetched_at: u.fetched_at ?? p.fetched_at,
    source: u.source,
    route: u.route,
    error: u.error
  };
  let L;
  if (b && b.__error)
    L = qe(
      "/channel-monitor-v2/matrix",
      b.__error
    );
  else {
    const Q = b, fe = Ul(Q), E = ((W = Q.matrix) == null ? void 0 : W.status) !== "empty" ? Q.matrix : Q.models, le = ((ae = Q.matrix) == null ? void 0 : ae.status) !== "empty" ? "/channel-monitor-v2/matrix" : "/channel-monitor-v2/models";
    fe.length === 0 && (E == null ? void 0 : E.status) === "error" ? L = {
      status: "error",
      data: null,
      fetched_at: E.fetched_at,
      source: "none",
      route: le,
      error: {
        http_status: E.http_status ?? null,
        message: E.error || "Falha ao carregar saúde dos grupos"
      }
    } : L = {
      status: fe.length === 0 ? "empty" : (E == null ? void 0 : E.status) === "stale" ? "stale" : "live",
      data: fe,
      fetched_at: (E == null ? void 0 : E.fetched_at) ?? ((K = Q.snapshot) == null ? void 0 : K.fetched_at) ?? null,
      source: (E == null ? void 0 : E.status) === "stale" ? "cache" : "channel-monitor-v2",
      route: le,
      error: E != null && E.error ? { http_status: E.http_status ?? null, message: E.error } : void 0
    };
  }
  let ee;
  if (f.status === "error" && !f.data)
    ee = {
      status: "error",
      data: null,
      fetched_at: f.fetched_at,
      source: f.source,
      route: f.route,
      error: f.error
    };
  else {
    const Q = Array.isArray((ue = f.data) == null ? void 0 : ue.items) ? f.data.items : [], fe = Ka(Q), E = fe.totals.attributed_requests > 0;
    ee = {
      status: E ? f.status === "stale" ? "stale" : "live" : "empty",
      data: {
        report: fe,
        hasAttributedAgents: E
      },
      fetched_at: f.fetched_at,
      source: f.source,
      route: f.route,
      error: f.error
    };
  }
  return {
    generatedAt: new Date(a).toISOString(),
    todayDateKey: n,
    balance: v,
    trend: T,
    today: D,
    money: $,
    health: L,
    agents: ee
  };
}
const ut = Object.freeze({
  dark: { ok: "#4cc38a", warn: "#e0a43a", err: "#e5484d" },
  light: { ok: "#1f9d63", warn: "#b7791f", err: "#d13438" }
}), Wl = `
[data-overview-tab] {
  --ov-ok: var(--green-11, ${ut.dark.ok});
  --ov-warn: var(--amber-11, ${ut.dark.warn});
  --ov-err: var(--red-11, ${ut.dark.err});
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
    --ov-ok: var(--green-11, ${ut.light.ok});
    --ov-warn: var(--amber-11, ${ut.light.warn});
    --ov-err: var(--red-11, ${ut.light.err});
  }
}

[data-theme="light"] [data-overview-tab],
[data-overview-tab][data-theme="light"] {
  --ov-ok: var(--green-11, ${ut.light.ok});
  --ov-warn: var(--amber-11, ${ut.light.warn});
  --ov-err: var(--red-11, ${ut.light.err});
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
function Vl(e, t, a, n) {
  const o = e.createElement, r = Wa(a), l = t == null ? void 0 : t.RelativeTime;
  return typeof l == "function" && r !== null ? o(l, { timestamp: r }) : Rn(a, n);
}
function Io(e, t) {
  return t === "tokens" ? e.tokens : t === "requests" ? e.requests : e.cost;
}
function Oo(e, t) {
  return t === "tokens" ? wn(e) : t === "requests" ? _t(e) : Dt(e);
}
function Hl(e, t) {
  var n;
  const a = (n = e == null ? void 0 : e.trend.data) == null ? void 0 : n.average7d;
  return a ? t === "tokens" ? a.avgDailyTokens : t === "requests" ? a.avgDailyRequests : a.avgDailyCost : null;
}
function Ql(e) {
  const t = e.react, a = t.createElement, n = Er(e);
  function o(s) {
    var m, u;
    const d = ((m = s.block) == null ? void 0 : m.status) ?? "empty", i = d === "live" ? "ok" : d === "stale" ? "warn" : d === "error" ? "err" : "neutral", c = d === "live" ? "Ao vivo" : d === "stale" ? "Em cache" : d === "error" ? "Erro" : "Sem leitura";
    return a(
      "span",
      { className: "ov-meta-line", "data-block-status": d, title: s.sourceLabel },
      a(
        "span",
        { className: "ov-meta-status" },
        a("span", { className: "ov-dot", "data-tone": i, "aria-hidden": "true" }),
        a("span", null, c)
      ),
      ((u = s.block) == null ? void 0 : u.fetched_at) && a("span", { className: "ov-num" }, Vl(t, n, s.block.fetched_at, s.nowMs))
    );
  }
  const r = Lr(t);
  function l(s) {
    const i = t.useMemo(() => s.points.length <= s.range ? s.points : s.points.slice(-s.range), [s.points, s.range]).map((m) => ({
      id: m.date,
      label: m.labelShort,
      value: Io(m, s.metric),
      isPartialToday: m.isPartialToday,
      tooltipTitle: m.isPartialToday ? `${m.labelShort} (hoje, parcial)` : m.labelShort,
      tooltipValue: Oo(Io(m, s.metric), s.metric),
      tooltipSub: `${wn(m.tokens)} tokens, ${_t(m.requests)} requisições`
    })), c = s.avgValue !== null && Number.isFinite(s.avgValue) && s.avgValue > 0 ? `média 7d ${Oo(s.avgValue, s.metric)}` : void 0;
    return a(r, {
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
    var pe, Se, F, J, W, ae;
    const [i, c] = t.useState(
      () => d.initialSnapshot ?? null
    ), [m, u] = t.useState(
      () => d.initialLoading ?? (!d.initialSnapshot && !!(d.token || d.loadToken))
    ), [p, g] = t.useState("cost"), [f, b] = t.useState(30), [h, _] = t.useState("group"), S = d.nowMs ?? Date.now(), v = t.useCallback(async () => {
      if (!(d.initialSnapshot && !d.token && !d.loadToken)) {
        u(!0);
        try {
          let K = String(d.token || "").trim();
          !K && typeof d.loadToken == "function" && (K = String(await d.loadToken() || "").trim());
          const ue = await Kl(e, { token: K, nowMs: d.nowMs });
          c(ue), typeof d.onRefresh == "function" && d.onRefresh();
        } finally {
          u(!1);
        }
      }
    }, [d.token, d.loadToken, d.initialSnapshot, d.nowMs]);
    t.useEffect(() => {
      if (d.initialSnapshot) {
        c(d.initialSnapshot), u(!!d.initialLoading);
        return;
      }
      !d.token && !d.loadToken || v();
    }, [d.initialSnapshot, d.initialLoading, d.token, v]);
    const A = m && !i, C = (i == null ? void 0 : i.balance) ?? null, k = (i == null ? void 0 : i.trend) ?? null, x = Hl(i, p), y = ((pe = k == null ? void 0 : k.data) == null ? void 0 : pe.runway.sentence) || "Ainda sem histórico para estimar a duração do saldo", N = a(
      "section",
      { className: "ov-card", "data-overview-block": "autonomy" },
      A ? a(
        t.Fragment,
        null,
        a("span", { className: "ov-skel", style: { width: "120px", height: "14px" } }),
        a("span", { className: "ov-skel", style: { width: "210px", height: "36px" } }),
        a("span", { className: "ov-skel", style: { width: "68%", height: "16px" } }),
        a("span", { className: "ov-skel", style: { width: "100%", height: "148px" } })
      ) : a(
        t.Fragment,
        null,
        a(
          "div",
          { className: "ov-hero-top" },
          a(
            "div",
            { className: "ov-hero-balance-wrap" },
            a("span", { className: "ov-hero-kicker" }, "Saldo disponível"),
            (C == null ? void 0 : C.status) === "error" ? a(
              "div",
              { className: "ov-block-error", "data-block-error": "balance" },
              $t("o saldo", C.error)
            ) : a(
              "div",
              { className: "ov-hero-balance", "data-overview-balance": "true" },
              Dt(((Se = C == null ? void 0 : C.data) == null ? void 0 : Se.balanceUsd) ?? null)
            ),
            a(
              "p",
              { className: "ov-hero-sentence", "data-overview-runway": "true" },
              y
            )
          ),
          a(
            "div",
            { className: "ov-controls-row" },
            a(
              "div",
              { className: "ov-seg", role: "group", "aria-label": "Métrica da curva" },
              [
                { id: "cost", label: "Custo" },
                { id: "tokens", label: "Tokens" },
                { id: "requests", label: "Requisições" }
              ].map(
                (K) => a(
                  "button",
                  {
                    key: K.id,
                    type: "button",
                    className: "ov-seg-btn",
                    "data-metric": K.id,
                    "data-active": p === K.id ? "true" : "false",
                    onClick: () => g(K.id)
                  },
                  K.label
                )
              )
            ),
            a(
              "div",
              { className: "ov-seg", role: "group", "aria-label": "Janela da curva" },
              [
                { id: 7, label: "7 dias" },
                { id: 30, label: "30 dias" }
              ].map(
                (K) => a(
                  "button",
                  {
                    key: K.id,
                    type: "button",
                    className: "ov-seg-btn",
                    "data-range": String(K.id),
                    "data-active": f === K.id ? "true" : "false",
                    onClick: () => b(K.id)
                  },
                  K.label
                )
              )
            ),
            a(
              "button",
              {
                type: "button",
                className: "ov-refresh-btn",
                disabled: m,
                onClick: () => void v()
              },
              m ? "Atualizando..." : "Atualizar"
            )
          )
        ),
        (k == null ? void 0 : k.status) === "error" ? a(
          "div",
          { className: "ov-block-error", "data-block-error": "trend" },
          $t("a curva de gasto", k.error)
        ) : a(l, {
          points: ((F = k == null ? void 0 : k.data) == null ? void 0 : F.points) || [],
          metric: p,
          range: f,
          avgValue: x
        }),
        a(
          "div",
          { className: "ov-hero-foot" },
          a(o, {
            block: k ?? C,
            sourceLabel: "NexusMind API",
            nowMs: S
          }),
          ((C == null ? void 0 : C.status) === "stale" || (k == null ? void 0 : k.status) === "stale") && a(
            "span",
            { className: "ov-stale-note" },
            "Exibindo último snapshot em cache enquanto o gateway responde."
          )
        )
      )
    ), w = (i == null ? void 0 : i.today) ?? null, T = (w == null ? void 0 : w.data) ?? null, O = a(
      "section",
      { className: "ov-today-wrap", "data-overview-block": "today" },
      a(
        "div",
        { className: "ov-today-head" },
        a("h2", { className: "ov-section-title" }, "Hoje"),
        a(o, { block: w, sourceLabel: "dashboard/stats", nowMs: S })
      ),
      A ? a(
        "div",
        { style: { padding: "14px 18px", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px" } },
        [0, 1, 2, 3].map(
          (K) => a("span", { key: K, className: "ov-skel", style: { height: "54px" } })
        )
      ) : (w == null ? void 0 : w.status) === "error" ? a(
        "div",
        { style: { padding: "14px 18px" } },
        a(
          "div",
          { className: "ov-block-error", "data-block-error": "today" },
          $t("os dados de hoje", w.error)
        )
      ) : a(
        "div",
        { className: "ov-today" },
        a(
          "div",
          { className: "ov-today-cell" },
          a("span", { className: "ov-today-label" }, "Gasto até agora"),
          a("span", { className: "ov-today-val" }, Dt((T == null ? void 0 : T.costUsd) ?? null)),
          T != null && T.costDelta.label ? a(
            "span",
            {
              className: "ov-today-delta",
              "data-tone": T.costDelta.tone
            },
            T.costDelta.label
          ) : null
        ),
        a(
          "div",
          { className: "ov-today-cell" },
          a("span", { className: "ov-today-label" }, "Tokens"),
          a("span", { className: "ov-today-val" }, wn((T == null ? void 0 : T.tokens) ?? null)),
          T != null && T.tokensDelta.label ? a(
            "span",
            {
              className: "ov-today-delta",
              "data-tone": T.tokensDelta.tone
            },
            T.tokensDelta.label
          ) : null
        ),
        a(
          "div",
          { className: "ov-today-cell" },
          a("span", { className: "ov-today-label" }, "Requisições"),
          a("span", { className: "ov-today-val" }, _t((T == null ? void 0 : T.requests) ?? null)),
          T != null && T.requestsDelta.label ? a(
            "span",
            {
              className: "ov-today-delta",
              "data-tone": T.requestsDelta.tone
            },
            T.requestsDelta.label
          ) : null
        ),
        a(
          "div",
          { className: "ov-today-cell" },
          a("span", { className: "ov-today-label" }, "Até o primeiro token"),
          a("span", { className: "ov-today-val" }, Cn((T == null ? void 0 : T.ttftMs) ?? null)),
          a("span", { className: "ov-today-delta", "data-tone": "neutral" }, "mediana p50")
        )
      )
    ), D = (i == null ? void 0 : i.money) ?? null, R = h === "group" ? ((J = D == null ? void 0 : D.data) == null ? void 0 : J.groups) || [] : ((W = D == null ? void 0 : D.data) == null ? void 0 : W.models) || [], I = R.reduce((K, ue) => Math.max(K, ue.costUsd), 0), $ = a(
      "section",
      { className: "ov-card", "data-overview-block": "money" },
      a(
        "div",
        { className: "ov-section-head" },
        a(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "2px" } },
          a("h2", { className: "ov-section-title" }, "Para onde vai o dinheiro"),
          a(
            "span",
            { className: "ov-hint" },
            (ae = D == null ? void 0 : D.data) != null && ae.sampleNotice ? `Últimos 30 dias (${D.data.sampleNotice})` : "Últimos 30 dias"
          )
        ),
        a(
          "div",
          { className: "ov-seg", role: "group", "aria-label": "Agrupar gasto" },
          [
            { id: "group", label: "Grupo" },
            { id: "model", label: "Modelo" }
          ].map(
            (K) => a(
              "button",
              {
                key: K.id,
                type: "button",
                className: "ov-seg-btn",
                "data-money-mode": K.id,
                "data-active": h === K.id ? "true" : "false",
                onClick: () => _(K.id)
              },
              K.label
            )
          )
        )
      ),
      A ? a(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "12px" } },
        [0, 1, 2, 3].map(
          (K) => a("span", { key: K, className: "ov-skel", style: { height: "28px" } })
        )
      ) : (D == null ? void 0 : D.status) === "error" ? a(
        "div",
        { className: "ov-block-error", "data-block-error": "money" },
        $t("a distribuição de gasto", D.error)
      ) : R.length === 0 ? a(
        "div",
        { style: { fontSize: "12.5px", color: "var(--ov-fg-ter)", padding: "8px 0" } },
        "Nenhum gasto registrado nos últimos 30 dias."
      ) : a(
        "div",
        { className: "ov-bars" },
        R.slice(0, 8).map((K) => {
          const ue = I > 0 && K.costUsd > 0 ? Math.max(3, Math.min(100, K.costUsd / I * 100)) : 0;
          return a(
            "div",
            { key: K.id, className: "ov-bar-row", "data-money-item": K.name },
            a(
              "div",
              { className: "ov-bar-head" },
              a(
                "span",
                { className: "ov-bar-name", "data-unused": K.unused ? "true" : "false" },
                K.name
              ),
              a(
                "span",
                { className: "ov-bar-right" },
                !K.unused && a("span", { className: "ov-bar-cost" }, Dt(K.costUsd)),
                a("span", { className: "ov-bar-sub" }, K.subtitle)
              )
            ),
            a(
              "div",
              { className: "ov-bar-track" },
              a("div", {
                className: "ov-bar-fill",
                style: { width: `${ue.toFixed(1)}%` }
              })
            )
          );
        })
      )
    ), L = (i == null ? void 0 : i.health) ?? null, ee = (L == null ? void 0 : L.data) || [], q = a(
      "section",
      { className: "ov-card", "data-overview-block": "health" },
      a(
        "div",
        { className: "ov-section-head" },
        a(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "2px" } },
          a("h2", { className: "ov-section-title" }, "Saúde dos grupos"),
          a("span", { className: "ov-hint" }, "Últimas 24 horas")
        ),
        a(o, { block: L, sourceLabel: "channel-monitor-v2", nowMs: S })
      ),
      A ? a(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "12px" } },
        [0, 1, 2, 3].map(
          (K) => a("span", { key: K, className: "ov-skel", style: { height: "30px" } })
        )
      ) : (L == null ? void 0 : L.status) === "error" ? a(
        "div",
        { className: "ov-block-error", "data-block-error": "health" },
        $t("a saúde dos grupos", L.error)
      ) : ee.length === 0 ? a(
        "div",
        { style: { fontSize: "12.5px", color: "var(--ov-fg-ter)", padding: "8px 0" } },
        "Sem medição de saúde ainda"
      ) : a(
        "div",
        { className: "ov-health-list" },
        ee.map(
          (K) => a(
            "div",
            { key: K.id, className: "ov-health-row", "data-health-group": K.name },
            a(
              "div",
              { className: "ov-health-main" },
              a(
                "span",
                { className: "ov-health-name-wrap" },
                a("span", { className: "ov-dot", "data-tone": K.tone, "aria-hidden": "true" }),
                a("span", { className: "ov-health-name" }, K.name)
              ),
              a(
                "span",
                { className: "ov-health-metrics" },
                a("span", null, Da(K.availabilityPct, 1)),
                a("span", { style: { color: "var(--ov-fg-ter)" } }, Cn(K.ttftP50Ms))
              )
            ),
            K.cause && a(
              "div",
              { className: "ov-health-cause", "data-tone": K.tone },
              K.cause
            )
          )
        )
      )
    ), j = (i == null ? void 0 : i.agents) ?? null, H = (j == null ? void 0 : j.data) ?? null, P = ((H == null ? void 0 : H.report.agents) || []).filter(
      (K) => K.agent !== kt
    ), ge = P.reduce((K, ue) => Math.max(K, ue.actual_cost), 0), he = a(
      "section",
      { className: "ov-card", "data-overview-block": "agents" },
      a(
        "div",
        { className: "ov-section-head" },
        a(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "2px" } },
          a("h2", { className: "ov-section-title" }, "Gasto por agente"),
          a(
            "span",
            { className: "ov-hint" },
            H != null && H.sampleNotice ? `Quem do Buzz está consumindo o saldo (${H.sampleNotice})` : "Quem do Buzz está consumindo o saldo"
          )
        ),
        a(o, { block: j, sourceLabel: "usage", nowMs: S })
      ),
      A ? a("span", { className: "ov-skel", style: { height: "72px" } }) : (j == null ? void 0 : j.status) === "error" ? a(
        "div",
        { className: "ov-block-error", "data-block-error": "agents" },
        $t("o gasto por agente", j.error)
      ) : !(H != null && H.hasAttributedAgents) || P.length === 0 ? a(
        "div",
        { className: "ov-empty-agents", "data-agents-empty-state": "true" },
        a(
          "p",
          null,
          a("strong", null, "Os agentes ainda não se identificam ao roteador. "),
          "Ative a identificação para ver o gasto de cada agente aqui e nos KPIs do OrgFy. A sincronização grava uma chave local por agente; nada muda na sua conta do NexusMind."
        ),
        a(
          "div",
          { className: "ov-empty-agents-cta" },
          a(
            "button",
            {
              type: "button",
              className: "ov-btn-disabled",
              disabled: !0,
              "aria-disabled": "true"
            },
            "Ativar identificação"
          ),
          a("span", { className: "ov-hint" }, "Aguardando liberação")
        )
      ) : a(
        "div",
        { className: "ov-bars" },
        P.map((K) => {
          const ue = ge > 0 && K.actual_cost > 0 ? Math.max(3, Math.min(100, K.actual_cost / ge * 100)) : 0;
          return a(
            "div",
            { key: K.agent, className: "ov-bar-row", "data-agent-row": K.agent },
            a(
              "div",
              { className: "ov-bar-head" },
              a("span", { className: "ov-bar-name" }, K.agent),
              a(
                "span",
                { className: "ov-bar-right" },
                a("span", { className: "ov-bar-cost" }, Dt(K.actual_cost)),
                a(
                  "span",
                  { className: "ov-bar-sub" },
                  `${_t(K.requests)} ${K.requests === 1 ? "requisição" : "requisições"}`
                )
              )
            ),
            a(
              "div",
              { className: "ov-bar-track" },
              a("div", {
                className: "ov-bar-fill",
                style: { width: `${ue.toFixed(1)}%` }
              })
            )
          );
        })
      )
    );
    return a(
      "div",
      { className: "ov-root", "data-overview-tab": "true" },
      a("style", { "data-overview-tab-css": "true" }, Wl),
      N,
      O,
      a("div", { className: "ov-grid2" }, $, q),
      he
    );
  };
}
const Jl = "https://nexusmind.digital", un = `${Jl}/redeem`, Xl = "overview";
function Yl(e) {
  const t = Number.isFinite(e) ? e : 0;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(t).replace(/\u00a0/g, " ");
}
function Zl(e = {}) {
  const t = Number(e.activeModelsCount || 0), a = Number(e.agentsCount || 0);
  return [
    { id: "overview", label: "Visão geral" },
    { id: "usage", label: "Uso" },
    { id: "models", label: "Modelos", count: t > 0 ? t : void 0 },
    { id: "routing", label: "Roteamento" },
    { id: "quality", label: "Qualidade" },
    { id: "agents", label: "Agentes", count: a > 0 ? a : void 0 },
    ...e.devShowcaseEnabled ? [{ id: "showcase", label: "Vitrine (dev)" }] : []
  ];
}
const ec = 150, Dr = 25, tc = Object.freeze([25, 50, 100]);
function ac(e, t, a) {
  const n = Number.isFinite(e) ? Math.max(0, Math.floor(e)) : 0, o = Number.isFinite(a) && a > 0 ? Math.floor(a) : Dr, r = Math.max(1, Math.ceil(n / o)), l = Number.isFinite(t) ? Math.floor(t) : 1, s = Math.min(r, Math.max(1, l)), d = n === 0 ? 0 : (s - 1) * o, i = n === 0 ? 0 : Math.min(n, d + o), c = n === 0 ? 0 : d + 1, m = i, u = n === 0 ? "Mostrando 0 de 0" : `Mostrando ${c}–${m} de ${n}`;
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
function nc(e, t) {
  if (t <= 7) {
    const r = [];
    for (let l = 1; l <= t; l++) r.push(l);
    return r;
  }
  const a = [1], n = Math.max(2, e - 1), o = Math.min(t - 1, e + 1);
  n > 2 && a.push("ellipsis");
  for (let r = n; r <= o; r++) a.push(r);
  return o < t - 1 && a.push("ellipsis"), a.push(t), a;
}
function oc(e, t, a, n) {
  try {
    const o = n ?? (typeof localStorage < "u" ? localStorage : null);
    if (!o) return { ...t };
    const r = o.getItem(e);
    if (!r) return { ...t };
    const l = JSON.parse(r);
    return !l || typeof l != "object" ? { ...t } : a(l, t);
  } catch {
    return { ...t };
  }
}
function rc(e, t, a) {
  try {
    const n = a ?? (typeof localStorage < "u" ? localStorage : null);
    if (!n) return;
    n.setItem(e, JSON.stringify(t));
  } catch {
  }
}
const sc = `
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
function ic(e, t) {
  const a = e.createElement, n = new Set(t.selectedProviders || []), o = t.itemNoun || "modelos", r = `${t.matchedCount} de ${t.totalCount} ${o}`, l = Array.isArray(t.facets) && t.facets.length > 0, s = Array.isArray(t.providerChips) && t.providerChips.length > 0, d = Array.isArray(t.groupTabs) && t.groupTabs.length > 0;
  return a(
    "div",
    {
      className: "nm-filterbar",
      "data-filterbar": t.dataFilterBarId || "true"
    },
    // Linha 1: compacta em uma linha > 600 px (busca + botão Filtros + ordenar + resumo + limpar + ações)
    a(
      "div",
      { className: "nm-filterbar-row", "data-filterbar-row": "true" },
      a("input", {
        type: "search",
        className: "nm-filterbar-search",
        placeholder: t.searchPlaceholder || "Buscar modelo ou ID",
        "aria-label": t.searchAriaLabel || "Buscar modelo",
        "data-filter-search": "true",
        value: t.searchValue,
        onChange: (i) => {
          var c;
          return t.onSearchChange(String(((c = i == null ? void 0 : i.target) == null ? void 0 : c.value) ?? ""));
        }
      }),
      (l || d) && t.onToggleFiltersOpen && a(
        "button",
        {
          type: "button",
          className: "nm-filterbar-btn",
          "aria-expanded": t.filtersOpen ? "true" : "false",
          "data-filter-toggle-panel": "true",
          onClick: t.onToggleFiltersOpen
        },
        a("span", null, "Filtros"),
        typeof t.activeFacetCount == "number" && t.activeFacetCount > 0 ? a(
          "span",
          { className: "nm-filterbar-badge", "data-active-facets": String(t.activeFacetCount) },
          String(t.activeFacetCount)
        ) : null,
        a("span", { "aria-hidden": "true" }, t.filtersOpen ? "▴" : "▾")
      ),
      Array.isArray(t.sortOptions) && t.sortOptions.length > 0 && t.onSortChange && a(
        "label",
        {
          className: "nm-filterbar-select-wrap",
          "data-filter-sort-wrap": "true"
        },
        a("span", { className: "nm-filterbar-select-label" }, "Ordenar"),
        a(
          "select",
          {
            className: "nm-filterbar-select",
            "aria-label": "Ordenar por",
            "data-filter-sort": "true",
            value: t.sortValue || t.sortOptions[0].value,
            onChange: (i) => {
              var c, m;
              return (m = t.onSortChange) == null ? void 0 : m.call(t, String(((c = i == null ? void 0 : i.target) == null ? void 0 : c.value) ?? ""));
            }
          },
          t.sortOptions.map(
            (i) => a(
              "option",
              { key: i.value, value: i.value, disabled: !!i.disabled },
              i.label
            )
          )
        )
      ),
      a(
        "span",
        {
          className: "nm-filterbar-summary",
          "data-filter-summary": "true",
          "aria-live": "polite"
        },
        r
      ),
      t.hasActiveFilters && a(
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
    s && a(
      "div",
      {
        className: "nm-filterbar-strip",
        role: "group",
        "aria-label": "Provedor",
        "data-filter-providers": "true"
      },
      a(
        "span",
        { className: "nm-filterbar-strip-label", "data-filter-providers-label": "true" },
        "Provedor"
      ),
      t.providerChips.map((i) => {
        const c = n.has(i.value);
        return a(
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
              i.disabled || (m = t.onToggleProvider) == null || m.call(t, i.value);
            }
          },
          i.brand ? da(e, {
            brand: i.brand,
            hostIcons: t.hostIcons,
            size: 14
          }) : null,
          a("span", null, i.label),
          a("span", { className: "nm-filterbar-chip-count" }, String(i.count))
        );
      })
    ),
    // Linha 3: painel recolhível de Filtros (Grupo da conta, Estado, Designação, Qualidade, Custo)
    (d || l) && a(
      "div",
      {
        className: "nm-filterbar-facets",
        hidden: !t.filtersOpen,
        "data-filter-facets-panel": t.filtersOpen ? "open" : "closed"
      },
      d && a(
        "div",
        { className: "nm-filterbar-facets-row", "data-filter-group-row": "true" },
        a(
          "span",
          { className: "nm-filterbar-strip-label", "data-filter-group-label": "true" },
          "Grupo da conta"
        ),
        a(
          "div",
          { className: "nm-models-seg-scroll" },
          a(
            "div",
            {
              className: "nm-models-seg",
              role: "group",
              "aria-label": "Grupo da conta",
              "data-models-group-tabs": "true"
            },
            t.groupTabs.map((i) => {
              const c = t.selectedGroup === i.value;
              return a(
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
                    i.disabled || (m = t.onSelectGroup) == null || m.call(t, i.value);
                  }
                },
                i.brand ? da(e, {
                  brand: i.brand,
                  hostIcons: t.hostIcons,
                  size: 15
                }) : null,
                a("span", null, i.label),
                a("span", { className: "nm-models-seg-count" }, String(i.count))
              );
            })
          )
        )
      ),
      l && t.filtersOpen && a(
        "div",
        { className: "nm-filterbar-facets-group", "data-filter-selects": "true" },
        t.facets.map((i) => {
          const c = i.value !== i.defaultValue;
          return a(
            "label",
            {
              key: i.id,
              className: "nm-filterbar-select-wrap",
              "data-filter-facet": i.id,
              "data-active": c ? "true" : "false"
            },
            a("span", { className: "nm-filterbar-select-label" }, i.label),
            a(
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
                (m) => a(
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
function lc(e, t) {
  const a = e.createElement, { pagination: n } = t;
  if (n.totalItems === 0) return null;
  const o = nc(n.page, n.totalPages), r = t.pageSizeOptions || tc;
  return a(
    "div",
    {
      className: "nm-pagination",
      "data-pagination-bar": "true",
      role: "navigation",
      "aria-label": "Paginação da lista"
    },
    a(
      "span",
      { "data-pagination-summary": "true" },
      n.summaryText
    ),
    a(
      "div",
      { className: "nm-pagination-controls" },
      a(
        "label",
        { className: "nm-filterbar-select-wrap", "data-pagination-size-wrap": "true" },
        a("span", { className: "nm-filterbar-select-label" }, "Por página"),
        a(
          "select",
          {
            className: "nm-filterbar-select",
            "aria-label": "Itens por página",
            "data-pagination-size": "true",
            value: String(n.pageSize),
            onChange: (l) => {
              var d;
              const s = Number((d = l == null ? void 0 : l.target) == null ? void 0 : d.value);
              (s === 25 || s === 50 || s === 100) && t.onPageSizeChange(s);
            }
          },
          r.map((l) => a("option", { key: String(l), value: String(l) }, String(l)))
        )
      ),
      a(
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
        (l, s) => l === "ellipsis" ? a("span", { key: `el-${s}`, className: "nm-pagination-ellipsis", "aria-hidden": "true" }, "…") : a(
          "button",
          {
            key: `p-${l}`,
            type: "button",
            className: "nm-pagination-btn",
            "data-pagination-page": String(l),
            "aria-current": l === n.page ? "page" : void 0,
            onClick: () => t.onPageChange(l)
          },
          String(l)
        )
      ),
      a(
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
const cc = "nexusmind.models.filters.v1", dc = 5 * 60 * 1e3, An = Object.freeze({
  search: "",
  providers: [],
  group: "all",
  state: "active",
  designation: "all",
  quality: "all",
  cost: "all",
  sort: "most_used_30d",
  pageSize: Dr
}), uc = /* @__PURE__ */ new Set(["active", "disabled", "all"]), mc = /* @__PURE__ */ new Set(["all", "auto", "vip", "blocked"]), pc = /* @__PURE__ */ new Set(["all", "approved", "rejected", "unmeasured"]), fc = /* @__PURE__ */ new Set(["all", "free", "up_to_1", "up_to_5", "above_5"]), gc = /* @__PURE__ */ new Set(["most_used_30d", "name", "cost", "latency", "score"]), yc = /* @__PURE__ */ new Set([25, 50, 100]);
function hc(e, t = { ...An, providers: [] }) {
  const a = Array.isArray(e.providers) ? Array.from(
    new Set(
      e.providers.map((c) => String(c || "").trim().toLowerCase()).filter((c) => !!c && c in Kt)
    )
  ) : [...t.providers], n = uc.has(e.state) ? e.state : t.state, o = mc.has(e.designation) ? e.designation : t.designation, r = pc.has(e.quality) ? e.quality : t.quality, l = fc.has(e.cost) ? e.cost : t.cost, s = gc.has(e.sort) ? e.sort : t.sort, d = Number(e.pageSize), i = yc.has(d) ? d : t.pageSize;
  return {
    search: typeof e.search == "string" ? e.search : t.search,
    providers: a,
    group: typeof e.group == "string" && e.group.trim() ? e.group.trim() : t.group,
    state: n,
    designation: o,
    quality: r,
    cost: l,
    sort: s,
    pageSize: i
  };
}
function vc(e) {
  return e.search.trim() !== "" || e.providers.length > 0 || e.group !== "all" || e.state !== "active" || e.designation !== "all" || e.quality !== "all" || e.cost !== "all" || e.sort !== "most_used_30d";
}
function $o(e) {
  let t = 0;
  return e.group !== "all" && (t += 1), e.state !== "active" && (t += 1), e.designation !== "all" && (t += 1), e.quality !== "all" && (t += 1), e.cost !== "all" && (t += 1), t;
}
const qa = /* @__PURE__ */ new Map();
function qr(e) {
  const t = e.trim();
  return t ? `${t.slice(0, 12)}:${t.length}` : "";
}
function Ro(e, t = Date.now()) {
  const a = qr(e);
  if (!a) return null;
  const n = qa.get(a);
  return n ? t - n.fetchedAt > dc ? (qa.delete(a), null) : n : null;
}
function bc(e, t, a = Date.now()) {
  const n = qr(e);
  n && qa.set(n, { ...t, fetchedAt: a });
}
function Ed() {
  qa.clear();
}
const Bo = Object.freeze([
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
]), xc = Object.freeze([
  { value: "most_used_30d", label: "Mais usado (30 d)" },
  { value: "name", label: "Nome" },
  { value: "cost", label: "Custo" },
  { value: "latency", label: "Latência" },
  { value: "score", label: "Nota" }
]);
function kc(e) {
  const t = Number.isFinite(e) ? Math.max(0, Math.floor(e)) : 0;
  return t === 0 ? "Ainda não usado" : t === 1 ? "Usado por 1 agente" : `Usado por ${t} agentes`;
}
function _c(e) {
  return typeof e != "number" || !Number.isFinite(e) || e <= 0 ? "—" : Yl(e);
}
function Sc(e) {
  return typeof e != "number" || !Number.isFinite(e) || e <= 0 ? "—" : e < 1e3 ? `${Math.round(e)} ms` : `${(e / 1e3).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })} s`;
}
function wc(e, t) {
  const a = Math.max(0, Math.floor(e));
  return t ? {
    text: a === 1 ? "1 modelo desativado exibido ao final da lista." : `${a} modelos desativados exibidos ao final da lista.`,
    actionLabel: "Ocultar desativados"
  } : {
    text: a === 1 ? "1 modelo desativado está oculto." : `${a} modelos desativados estão ocultos.`,
    actionLabel: "Mostrar desativados"
  };
}
function mn(e) {
  var a, n;
  const t = {};
  try {
    const o = ((n = (a = e == null ? void 0 : e.agents) == null ? void 0 : a.snapshot) == null ? void 0 : n.call(a)) || {}, r = /* @__PURE__ */ new Set();
    for (const l of [o.agents, o.running])
      if (Array.isArray(l))
        for (const s of l) {
          const d = String((s == null ? void 0 : s.key) || "");
          if (!d || r.has(d)) continue;
          r.add(d);
          const i = s != null && s.config && typeof s.config == "object" ? s.config : {}, c = String((i == null ? void 0 : i.model) || "").trim();
          c && (t[c] = (t[c] ?? 0) + 1);
        }
  } catch {
  }
  return t;
}
function Cc(e, t) {
  var o;
  const a = String((e == null ? void 0 : e.id) || "").trim().toLowerCase();
  if (a.includes(":free") || a.endsWith("-free") || a.endsWith("/free"))
    return 0;
  const n = [e.costPerMillion, e.price_per_m, (o = e.pricing) == null ? void 0 : o.per_million];
  for (const r of n) {
    const l = typeof r == "string" ? Number(r) : r;
    if (typeof l == "number" && Number.isFinite(l) && l >= 0)
      return l;
  }
  if (e.pricing && (e.pricing.prompt !== void 0 || e.pricing.completion !== void 0)) {
    const r = Number(e.pricing.prompt ?? 0), l = Number(e.pricing.completion ?? 0);
    if (Number.isFinite(r) && Number.isFinite(l) && r >= 0 && l >= 0) {
      if (r === 0 && l === 0) return 0;
      const s = l > 0 ? r * 0.7 + l * 0.3 : r;
      return s < 0.01 ? s * 1e6 : s;
    }
  }
  if (t && typeof t == "object") {
    const r = Number(t.costPerMillion ?? t.cost_per_m);
    if (Number.isFinite(r) && r >= 0) return r;
    const l = Number(t.actual_cost ?? t.cost), s = Number(t.total_tokens ?? t.tokens);
    if (Number.isFinite(l) && Number.isFinite(s) && s > 0 && l >= 0)
      return l / s * 1e6;
  }
  return null;
}
function Mc(e) {
  return e === null || !Number.isFinite(e) ? "unknown" : e <= 0 ? "free" : e <= 1 ? "up_to_1" : e <= 5 ? "up_to_5" : "above_5";
}
function Ac(e, t) {
  const a = typeof (e == null ? void 0 : e.score) == "number" && Number.isFinite(e.score) ? e.score : typeof (t == null ? void 0 : t.qualityScore) == "number" && Number.isFinite(t.qualityScore) ? t.qualityScore : null;
  return (e == null ? void 0 : e.status) === "approved" || (t == null ? void 0 : t.toolCallOk) === !0 ? { bucket: "approved", score: a } : (e == null ? void 0 : e.status) === "rejected" || (t == null ? void 0 : t.toolCallOk) === !1 || t && t.online === !1 ? { bucket: "rejected", score: a } : { bucket: "unmeasured", score: a };
}
function Nc(e) {
  var l, s, d, i, c, m, u, p, g;
  if (e.isDisabled)
    return { state: "disabled", label: "Desativado", tone: "disabled" };
  if (((l = e.testRes) == null ? void 0 : l.status) === "testing" || ((s = e.qualRes) == null ? void 0 : s.status) === "testing")
    return { state: "testing", label: "Testando...", tone: "info" };
  if (((d = e.testRes) == null ? void 0 : d.status) === "error")
    return {
      state: "error",
      label: "Falha no teste",
      tone: "danger",
      detail: e.testRes.errorMsg || "Falha no teste de conectividade"
    };
  if (((i = e.qualRes) == null ? void 0 : i.status) === "rejected")
    return {
      state: "error",
      label: "Falha no teste",
      tone: "danger",
      detail: e.qualRes.error || "Reprovado na qualificação de Tier"
    };
  const t = String(((c = e.monitor) == null ? void 0 : c.health) || "").trim().toLowerCase(), a = typeof ((m = e.monitor) == null ? void 0 : m.errorRate) == "number" ? e.monitor.errorRate : 0, n = (u = e.quarantine) != null && u.expiresAt ? Date.parse(e.quarantine.expiresAt) : NaN, o = !!(e.quarantine && (!Number.isFinite(n) || n > Date.now())), r = !!(e.qualityBench && (!e.qualityBench.online || e.qualityBench.toolCallOk === !1));
  return o || t === "degraded" || t === "warning" || t === "critical" || a >= 0.05 || r ? { state: "unstable", label: "Instável", tone: "warn", detail: o ? ((p = e.quarantine) == null ? void 0 : p.reason) || "Modelo em quarentena temporária" : a >= 0.05 ? `Taxa de erro de ${Math.round(a * 100)}% nas últimas 24 h` : r ? ((g = e.qualityBench) == null ? void 0 : g.errorMsg) || "Instabilidade detectada no benchmark" : "Canal degradado nas últimas 24 h" } : { state: "active", label: "Ativo", tone: "ok" };
}
function Nn(e, t) {
  const a = t[e], n = String((a == null ? void 0 : a.groupName) || (a == null ? void 0 : a.platformLabel) || e.replace(/^nexusmind_/, "") || "Geral").trim();
  return n.replace(/^saldo\s+/i, "").replace(/[-\s]+saldo$/i, "").trim() || (a == null ? void 0 : a.platformLabel) || n || "Geral";
}
function Do(e, t, a) {
  switch (a) {
    case "name":
      return e.id.localeCompare(t.id);
    case "cost": {
      const n = e.costPerMillionUsd === null ? Number.POSITIVE_INFINITY : e.costPerMillionUsd, o = t.costPerMillionUsd === null ? Number.POSITIVE_INFINITY : t.costPerMillionUsd;
      return n !== o ? n - o : e.id.localeCompare(t.id);
    }
    case "latency": {
      const n = e.latencyP50Ms === null ? Number.POSITIVE_INFINITY : e.latencyP50Ms, o = t.latencyP50Ms === null ? Number.POSITIVE_INFINITY : t.latencyP50Ms;
      return n !== o ? n - o : e.id.localeCompare(t.id);
    }
    case "score": {
      const n = e.qualityScore === null ? Number.NEGATIVE_INFINITY : e.qualityScore, o = t.qualityScore === null ? Number.NEGATIVE_INFINITY : t.qualityScore;
      return o !== n ? o - n : e.id.localeCompare(t.id);
    }
    case "most_used_30d":
    default: {
      const n = e.spend30dUsd ?? 0, o = t.spend30dUsd ?? 0;
      return o !== n ? o - n : t.agentCount !== e.agentCount ? t.agentCount - e.agentCount : e.id.localeCompare(t.id);
    }
  }
}
function Tc(e) {
  const t = new Set(e.disabledModels || []), a = e.spendByModel || {}, n = e.monitorByModel || {}, o = e.agentCountsByModel || {}, r = e.usageByModelCache || {}, l = e.modelTests || {}, s = e.modelQualifications || {}, d = e.qualityBench || {}, i = e.quarantines || {}, c = String(e.searchQuery || "").trim().toLowerCase(), m = Array.isArray(e.selectedProviders) ? e.selectedProviders : [], u = new Set(m), p = e.stateFilter ?? (e.showDisabled ? "all" : "active"), g = e.designationFilter ?? "all", f = e.qualityFilter ?? "all", b = e.costFilter ?? "all", h = e.sortBy ?? "most_used_30d", _ = [], S = {};
  for (const I of e.models || []) {
    const $ = String((I == null ? void 0 : I.id) || "").trim();
    if (!$) continue;
    const L = e.getModelGroups(I, e.activeGroupsMap), ee = t.has($), q = (e.selectedGroup !== "all" && L.includes(e.selectedGroup) ? e.selectedGroup : null) || (I.primaryGroup && e.activeGroupsMap[I.primaryGroup] ? I.primaryGroup : null) || L[0] || "nexusmind_openai", j = Nn(q, e.activeGroupsMap), H = e.activeGroupsMap[q], P = $n({
      model: $,
      platform: H == null ? void 0 : H.platformKey,
      groupId: q,
      groupLabel: j
    });
    S[P] = (S[P] ?? 0) + 1;
    const ge = Number(o[$] ?? 0), he = r[$], pe = typeof a[$] == "number" ? a[$] : typeof (he == null ? void 0 : he.actual_cost) == "number" ? he.actual_cost : typeof (he == null ? void 0 : he.cost) == "number" ? he.cost : null, Se = typeof pe == "number" && Number.isFinite(pe) && pe > 0 ? pe : null, F = Cc(I, he), J = Mc(F), W = l[$], ae = s[$], K = n[$], ue = d[$], Q = typeof (K == null ? void 0 : K.p50Ms) == "number" && K.p50Ms > 0 ? K.p50Ms : typeof (W == null ? void 0 : W.latency) == "number" && W.latency > 0 ? W.latency : typeof (ue == null ? void 0 : ue.latencyMs) == "number" && ue.latencyMs > 0 ? ue.latencyMs : typeof (he == null ? void 0 : he.avgLatencyMs) == "number" && he.avgLatencyMs > 0 ? he.avgLatencyMs : null, fe = Ac(ae, ue), E = Nc({
      isDisabled: ee,
      testRes: W,
      qualRes: ae,
      monitor: K,
      qualityBench: ue,
      quarantine: i[$]
    }), le = e.vipPolicy ? qt($, q, e.vipPolicy, e.disabledModels) : ee ? "blocked" : "auto";
    _.push({
      id: $,
      item: I,
      brand: P,
      isDisabled: ee,
      groupId: q,
      groups: L,
      groupLabel: j,
      agentCount: ge,
      usageSubtext: kc(ge),
      spend30dUsd: Se,
      costPerMillionUsd: F,
      costBucket: J,
      latencyP50Ms: Q,
      qualityBucket: fe.bucket,
      qualityScore: fe.score,
      status: E,
      accessMode: le,
      testRes: W,
      qualRes: ae
    });
  }
  const v = (I) => !c || I.id.toLowerCase().includes(c) || I.groupLabel.toLowerCase().includes(c) || (Kt[I.brand] || "").toLowerCase().includes(c), A = (I) => u.size === 0 || u.has(I.brand), C = (I) => e.selectedGroup === "all" || I.groups.includes(e.selectedGroup), k = (I) => p === "all" || (p === "active" ? !I.isDisabled : I.isDisabled), x = (I) => g === "all" || I.accessMode === g, y = (I) => f === "all" || I.qualityBucket === f, N = (I) => b === "all" || I.costBucket === b, w = {
    providers: {},
    groups: { all: 0 },
    state: { active: 0, disabled: 0, all: 0 },
    designation: { all: 0, auto: 0, vip: 0, blocked: 0 },
    quality: { all: 0, approved: 0, rejected: 0, unmeasured: 0 },
    cost: { all: 0, free: 0, up_to_1: 0, up_to_5: 0, above_5: 0 }
  };
  for (const I of e.activeGroups)
    w.groups[I.id] = 0;
  const T = [], O = [];
  for (const I of _) {
    const $ = v(I), L = A(I), ee = C(I), q = k(I), j = x(I), H = y(I), P = N(I);
    if ($ && ee && q && j && H && P && (w.providers[I.brand] = (w.providers[I.brand] ?? 0) + 1), $ && L && q && j && H && P) {
      w.groups.all += 1;
      for (const ge of I.groups)
        w.groups[ge] = (w.groups[ge] ?? 0) + 1;
    }
    $ && L && ee && j && H && P && (w.state.all += 1, I.isDisabled ? w.state.disabled += 1 : w.state.active += 1), $ && L && ee && q && H && P && (w.designation.all += 1, w.designation[I.accessMode] += 1), $ && L && ee && q && j && P && (w.quality.all += 1, w.quality[I.qualityBucket] += 1), $ && L && ee && q && j && H && (w.cost.all += 1, I.costBucket !== "unknown" && (w.cost[I.costBucket] += 1)), $ && L && ee && j && H && P && (I.isDisabled ? O.push(I) : T.push(I));
  }
  T.sort((I, $) => Do(I, $, h)), O.sort(
    (I, $) => h === "most_used_30d" ? I.id.localeCompare($.id) : Do(I, $, h)
  );
  let D;
  p === "disabled" ? D = [...O] : p === "all" ? D = [...T, ...O] : D = [...T];
  const R = Object.keys(S).sort((I, $) => {
    const L = w.providers[I] ?? 0, ee = w.providers[$] ?? 0;
    if (ee !== L) return ee - L;
    const q = S[I] ?? 0, j = S[$] ?? 0;
    return j !== q ? j - q : (Kt[I] || I).localeCompare(Kt[$] || $);
  });
  return {
    visibleRows: D,
    activeRows: T,
    disabledRows: O,
    activeCount: T.length,
    disabledCount: O.length,
    totalInScope: T.length + O.length,
    totalCatalogCount: _.length,
    groupCounts: w.groups,
    facetCounts: w,
    availableProviders: R
  };
}
function Ec(e = /* @__PURE__ */ new Date()) {
  const t = new Date(e.getTime()), a = new Date(e.getTime());
  a.setDate(a.getDate() - 29);
  const n = (o) => `${o.getFullYear()}-${String(o.getMonth() + 1).padStart(2, "0")}-${String(o.getDate()).padStart(2, "0")}`;
  return { start_date: n(a), end_date: n(t) };
}
const zc = `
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
` + sc + _r;
function Lc(e, t) {
  if (e.confirmAction !== t.confirmAction || e.hostUI !== t.hostUI || e.hostIcons !== t.hostIcons) return !1;
  const a = e.row, n = t.row;
  return a.id === n.id && a.brand === n.brand && a.isDisabled === n.isDisabled && a.groupLabel === n.groupLabel && a.agentCount === n.agentCount && a.spend30dUsd === n.spend30dUsd && a.latencyP50Ms === n.latencyP50Ms && a.status.state === n.status.state && a.status.label === n.status.label && a.status.tone === n.status.tone && a.status.detail === n.status.detail && a.accessMode === n.accessMode && a.testRes === n.testRes && a.qualRes === n.qualRes;
}
function Pc(e) {
  const t = e.react, a = t.createElement;
  function n(l) {
    var g, f, b, h, _, S, v, A, C, k;
    const { row: s, confirmAction: d, hostIcons: i, hostUI: c } = l, m = _c(s.spend30dUsd), u = Sc(s.latencyP50Ms), p = s.status.tone === "ok" ? "ok" : s.status.tone === "warn" ? "warn" : s.status.tone === "danger" ? "danger" : void 0;
    return a(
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
      a(
        "div",
        { className: "nm-models-name-wrap" },
        da(t, {
          brand: s.brand,
          model: s.id,
          platform: s.groupLabel,
          hostIcons: i,
          size: 18
        }),
        a(
          "div",
          { className: "nm-models-name-col" },
          a(
            "div",
            { className: "nm-models-name-line" },
            a("span", { className: "nm-models-name", title: s.id }, s.id),
            s.accessMode === "vip" && !s.isDisabled && a("span", { className: "nm-pill", "data-tone": "warn" }, "VIP")
          ),
          a("span", { className: "nm-models-sub" }, s.usageSubtext)
        )
      ),
      // Coluna 2: Grupo
      a("span", { className: "nm-models-col-group nm-models-cell-muted", title: s.groupLabel }, s.groupLabel),
      // Coluna 3: Gasto 30 dias
      a("span", { className: "nm-models-col-spend" }, m),
      // Coluna 4: Latência p50
      a("span", { className: "nm-models-col-latency nm-models-cell-muted" }, u),
      // Coluna 5: Estado (LED + rótulo)
      a(
        "span",
        {
          className: "nm-models-col-status nm-models-status",
          title: s.status.detail || s.status.label
        },
        a("i", { className: "nm-led", "data-tone": p, "aria-hidden": "true" }),
        a("span", null, s.status.label)
      ),
      // Coluna 6: Ações diretas em ícone
      a(
        "div",
        { className: "nm-models-row-actions" },
        d ? a(
          "div",
          { className: "nm-models-row-confirm", "data-row-confirm": s.id },
          a("span", null, d === "block" ? "Bloquear?" : "Desativar?"),
          a(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-row-confirm-cancel": "true",
              onClick: l.onCancelConfirm
            },
            "Cancelar"
          ),
          a(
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
        ) : a(
          t.Fragment,
          null,
          rt(t, {
            kind: "test",
            "aria-label": ((g = s.testRes) == null ? void 0 : g.status) === "testing" ? "Testando modelo" : "Testar modelo",
            title: ((f = s.testRes) == null ? void 0 : f.status) === "ok" && typeof s.testRes.latency == "number" ? `Testado (${s.testRes.latency} ms)` : ((b = s.testRes) == null ? void 0 : b.status) === "error" ? s.testRes.errorMsg || "Falha no teste" : "Testar modelo",
            active: ((h = s.testRes) == null ? void 0 : h.status) === "ok",
            busy: ((_ = s.testRes) == null ? void 0 : _.status) === "testing",
            hostUI: c,
            dataAttrs: { "data-row-action": "test", "data-model-id": s.id },
            onClick: () => l.onTest(s.id)
          }),
          rt(t, {
            kind: "qualify",
            "aria-label": ((S = s.qualRes) == null ? void 0 : S.status) === "testing" ? "Qualificando modelo" : "Qualificar modelo",
            title: ((v = s.qualRes) == null ? void 0 : v.status) === "approved" ? `Qualificado (${s.qualRes.score ?? 100} pts)` : ((A = s.qualRes) == null ? void 0 : A.status) === "rejected" ? s.qualRes.error || "Não qualificado" : "Qualificar para Tiers",
            active: ((C = s.qualRes) == null ? void 0 : C.status) === "approved",
            busy: ((k = s.qualRes) == null ? void 0 : k.status) === "testing",
            hostUI: c,
            dataAttrs: { "data-row-action": "qualify", "data-model-id": s.id },
            onClick: () => l.onQualify(s.id)
          }),
          Di(t, `Modo de acesso de ${s.id}`, [
            rt(t, {
              kind: "auto",
              "aria-label": "Modo Automático",
              title: "Modo Automático",
              active: s.accessMode === "auto",
              hostUI: c,
              dataAttrs: { "data-row-mode": "auto", "data-model-id": s.id },
              onClick: () => l.onSetAccessMode(s.id, "auto")
            }),
            rt(t, {
              kind: "vip",
              "aria-label": "Modo VIP",
              title: "Modo VIP",
              active: s.accessMode === "vip",
              hostUI: c,
              dataAttrs: { "data-row-mode": "vip", "data-model-id": s.id },
              onClick: () => l.onSetAccessMode(s.id, "vip")
            }),
            rt(t, {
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
          rt(t, {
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
      a(
        "div",
        { className: "nm-models-mobile-meta" },
        a("span", null, s.groupLabel),
        a("span", null, m),
        a("span", null, u),
        a(
          "span",
          { className: "nm-models-status" },
          a("i", { className: "nm-led", "data-tone": p, "aria-hidden": "true" }),
          a("span", null, s.status.label)
        )
      )
    );
  }
  const o = typeof t.memo == "function", r = o ? t.memo(n, Lc) : n;
  return function(s) {
    const d = s.storageKey || cc, i = s.persistFilters !== !1, [c, m] = t.useState(() => {
      const E = {
        ...An,
        providers: [],
        state: s.initialShowDisabled ? "all" : "active"
      }, le = i ? oc(d, E, hc) : E;
      return typeof s.initialShowDisabled == "boolean" && (le.state = s.initialShowDisabled ? "all" : "active"), le;
    }), [u, p] = t.useState(c.search), [g, f] = t.useState(1), [b, h] = t.useState(
      () => typeof s.initialFiltersOpen == "boolean" ? s.initialFiltersOpen : $o(c) > 0
    ), [_, S] = t.useState(!!s.initialBulkMenuOpen), [v, A] = t.useState(null), [C, k] = t.useState(
      s.initialPendingConfirmAction ?? null
    ), x = t.useMemo(() => xr(e), []);
    t.useEffect(() => {
      if (u === c.search) return;
      const E = setTimeout(() => {
        m((le) => le.search === u ? le : { ...le, search: u }), f(1);
      }, ec);
      return () => clearTimeout(E);
    }, [u, c.search]), t.useEffect(() => {
      i && rc(d, c);
    }, [i, d, c]);
    const y = !s.initialSpendByModel && s.token ? Ro(s.token) : null, [N, w] = t.useState(
      () => s.initialSpendByModel || (y == null ? void 0 : y.spendByModel) || {}
    ), [T, O] = t.useState(
      () => s.initialMonitorByModel || (y == null ? void 0 : y.monitorByModel) || {}
    ), [D, R] = t.useState(
      () => (y == null ? void 0 : y.telemetryNote) ?? null
    ), [I, $] = t.useState(
      () => s.initialAgentCountsByModel || mn(e)
    );
    t.useEffect(() => {
      if (s.initialAgentCountsByModel) return;
      $(mn(e));
      const E = e == null ? void 0 : e.agents;
      if (typeof (E == null ? void 0 : E.subscribe) == "function")
        try {
          const le = E.subscribe(() => {
            $(mn(e));
          });
          return () => {
            typeof le == "function" && le();
          };
        } catch {
        }
    }, [s.initialAgentCountsByModel]), t.useEffect(() => {
      if (s.initialSpendByModel && s.initialMonitorByModel) return;
      let E = !1;
      return (async () => {
        var G, z, re, M, Y, ne;
        let ye = String(s.token || "").trim();
        if (!ye && typeof s.loadToken == "function")
          try {
            ye = String(await s.loadToken() || "").trim();
          } catch {
          }
        if (!ye || E) return;
        const Le = Ro(ye);
        if (Le) {
          w(Le.spendByModel), O(Le.monitorByModel), R(Le.telemetryNote);
          return;
        }
        const { start_date: ze, end_date: te } = Ec();
        let U = {}, be = {}, we = null;
        if (gt(ye)) {
          const X = Pt(e, { getToken: () => ye }), [se, xe] = await Promise.all([
            X.fetchPaginatedUsageLogs({ start_date: ze, end_date: te, pageSize: 100, maxPages: 5 }).catch(() => null),
            ca(e).catch(() => null)
          ]);
          if (E) return;
          if (se != null && se.data && Array.isArray(se.data.byModel)) {
            for (const ce of se.data.byModel) {
              if (!(ce != null && ce.model)) continue;
              const Ce = typeof ce.actual_cost == "number" ? ce.actual_cost : ce.cost;
              typeof Ce == "number" && Number.isFinite(Ce) && (U[ce.model] = Ce);
            }
            se.data.notice ? we = `Gasto de 30 dias (${se.data.notice})` : se.status === "stale" && (we = "Gasto de 30 dias em cache local");
          }
          const ke = xe == null ? void 0 : xe.by_model;
          if (ke && typeof ke == "object")
            for (const [ce, Ce] of Object.entries(ke)) {
              const Be = typeof (Ce == null ? void 0 : Ce.p50_latency_ms) == "number" ? Ce.p50_latency_ms : null, Ke = typeof (Ce == null ? void 0 : Ce.total) == "number" ? Ce.total : 0, Va = typeof (Ce == null ? void 0 : Ce.ok) == "number" ? Ce.ok : Ke, Ht = Ke > 0 ? Math.max(0, (Ke - Va) / Ke) : null;
              be[ce] = {
                p50Ms: Be,
                health: Ht !== null && Ht >= 0.05 ? "degraded" : "healthy",
                errorRate: Ht
              };
            }
        } else {
          const X = Vt(e, { getToken: () => ye }), se = Br(e), [xe, ke] = await Promise.all([
            X.getDashboardModels({ start_date: ze, end_date: te }).catch(() => null),
            Nr(se, ye, { range: "24h" }).catch(() => null)
          ]);
          if (E) return;
          if (xe != null && xe.data && Array.isArray(xe.data.models)) {
            for (const ce of xe.data.models) {
              if (!(ce != null && ce.model)) continue;
              const Ce = typeof ce.actual_cost == "number" ? ce.actual_cost : ce.cost;
              typeof Ce == "number" && Number.isFinite(Ce) && (U[ce.model] = Ce);
            }
            xe.status === "stale" && (we = "Gasto de 30 dias em cache (API indisponível no momento)");
          }
          if (ke != null && ke.data && Array.isArray(ke.data.items))
            for (const ce of ke.data.items) {
              const Ce = String((ce == null ? void 0 : ce.model) || "").trim();
              if (!Ce) continue;
              const Be = typeof ((z = (G = ce == null ? void 0 : ce.metrics) == null ? void 0 : G.ttft) == null ? void 0 : z.p50_ms) == "number" ? ce.metrics.ttft.p50_ms : typeof ((M = (re = ce == null ? void 0 : ce.metrics) == null ? void 0 : re.duration) == null ? void 0 : M.p50_ms) == "number" ? ce.metrics.duration.p50_ms : null;
              be[Ce] = {
                p50Ms: Be,
                health: ((Y = ce == null ? void 0 : ce.health) == null ? void 0 : Y.overall) ?? null,
                errorRate: typeof ((ne = ce == null ? void 0 : ce.metrics) == null ? void 0 : ne.error_rate) == "number" ? ce.metrics.error_rate : null
              };
            }
        }
        bc(ye, {
          spendByModel: U,
          monitorByModel: be,
          telemetryNote: we
        }), w(U), O(be), R(we);
      })(), () => {
        E = !0;
      };
    }, [s.token]);
    const L = t.useMemo(
      () => Tc({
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
        spendByModel: N,
        monitorByModel: T,
        agentCountsByModel: I,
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
        N,
        T,
        I,
        s.usageByModelCache,
        s.modelTests,
        s.modelQualifications,
        s.qualityBench,
        s.quarantines,
        s.vipPolicy
      ]
    ), ee = t.useMemo(
      () => ac(L.visibleRows.length, g, c.pageSize),
      [L.visibleRows.length, g, c.pageSize]
    ), q = t.useMemo(
      () => L.visibleRows.slice(ee.startIndex, ee.endIndex),
      [L.visibleRows, ee.startIndex, ee.endIndex]
    ), j = t.useRef(s);
    j.current = s;
    const H = t.useMemo(
      () => ({
        onTest: (E) => void j.current.onTestSingleModel(E),
        onQualify: (E) => void j.current.onQualifySingleModel(E),
        onSetAccessMode: (E, le) => {
          A(null), j.current.onSetModelAccessMode(E, le);
        },
        onRequestConfirm: (E, le) => {
          S(!1), A({ modelId: E, action: le });
        },
        onCancelConfirm: () => A(null),
        onAcceptConfirm: (E, le) => {
          A(null), le === "block" ? j.current.onSetModelAccessMode(E, "blocked") : j.current.onToggleModel(E);
        },
        onToggleEnable: (E) => {
          S(!1), j.current.onToggleModel(E);
        }
      }),
      []
    ), P = (E, le) => {
      m((ye) => ({ ...ye, [E]: le })), f(1);
    }, ge = (E) => {
      const le = E;
      m((ye) => {
        const ze = ye.providers.includes(le) ? ye.providers.filter((te) => te !== le) : [...ye.providers, le];
        return { ...ye, providers: ze };
      }), f(1);
    }, he = () => {
      p(""), m((E) => ({
        ...An,
        providers: [],
        pageSize: E.pageSize
      })), f(1);
    }, pe = (E) => {
      const le = [...L.activeRows, ...L.disabledRows].map((Le) => Le.id), ye = L.activeRows.map((Le) => Le.id);
      switch (S(!1), k(null), E) {
        case "enable_filtered":
          s.onEnableFilteredBulk(le);
          break;
        case "disable_filtered":
          s.onDisableFilteredBulk(ye.length > 0 ? ye : le);
          break;
        case "disable_free":
          s.onDisableFreeBulk();
          break;
        case "test_visible":
          s.onBatchTestVisible(ye);
          break;
        case "qualify_visible":
          s.onBatchQualifyVisible(ye);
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
    }, Se = (E) => {
      if (S(!1), E.destructive) {
        k(E.id);
        return;
      }
      pe(E.id);
    }, F = L.availableProviders.map((E) => ({
      value: E,
      label: Kt[E] || E,
      brand: E,
      count: L.facetCounts.providers[E] ?? 0
    })), J = [
      { value: "all", label: "Todos", count: L.facetCounts.groups.all ?? 0 },
      ...s.activeGroups.map((E) => ({
        value: E.id,
        label: Nn(E.id, s.activeGroupsMap),
        brand: $n({
          platform: E.platformKey,
          groupId: E.id,
          groupLabel: E.groupName
        }),
        count: L.facetCounts.groups[E.id] ?? 0,
        disabled: !E.enabled,
        title: !E.enabled && E.disabledReason ? E.disabledReason : Nn(E.id, s.activeGroupsMap)
      }))
    ], W = [
      {
        id: "state",
        label: "Estado",
        value: c.state,
        defaultValue: "active",
        onChange: (E) => P("state", E),
        options: [
          { value: "active", label: "Ativos", count: L.facetCounts.state.active },
          { value: "disabled", label: "Desativados", count: L.facetCounts.state.disabled },
          { value: "all", label: "Todos", count: L.facetCounts.state.all }
        ]
      },
      {
        id: "designation",
        label: "Designação",
        value: c.designation,
        defaultValue: "all",
        onChange: (E) => P("designation", E),
        options: [
          { value: "all", label: "Todas", count: L.facetCounts.designation.all },
          { value: "auto", label: "Auto", count: L.facetCounts.designation.auto },
          { value: "vip", label: "VIP", count: L.facetCounts.designation.vip },
          { value: "blocked", label: "Bloqueado", count: L.facetCounts.designation.blocked }
        ]
      },
      {
        id: "quality",
        label: "Qualidade",
        value: c.quality,
        defaultValue: "all",
        onChange: (E) => P("quality", E),
        options: [
          { value: "all", label: "Todas", count: L.facetCounts.quality.all },
          { value: "approved", label: "Aprovado tool-calling", count: L.facetCounts.quality.approved },
          { value: "rejected", label: "Reprovado", count: L.facetCounts.quality.rejected },
          { value: "unmeasured", label: "Sem medição", count: L.facetCounts.quality.unmeasured }
        ]
      },
      {
        id: "cost",
        label: "Custo",
        value: c.cost,
        defaultValue: "all",
        onChange: (E) => P("cost", E),
        options: [
          { value: "all", label: "Todos", count: L.facetCounts.cost.all },
          { value: "free", label: "Grátis", count: L.facetCounts.cost.free },
          { value: "up_to_1", label: "Até US$ 1/M", count: L.facetCounts.cost.up_to_1 },
          { value: "up_to_5", label: "Até US$ 5/M", count: L.facetCounts.cost.up_to_5 },
          { value: "above_5", label: "Acima de US$ 5/M", count: L.facetCounts.cost.above_5 }
        ]
      }
    ], ae = u.trim() !== "" || vc(c), K = a(
      t.Fragment,
      null,
      s.isOfflineGroups && a(
        "span",
        {
          className: "nm-pill",
          "data-tone": "warn",
          title: "Usando lista mínima offline porque a API da conta está indisponível"
        },
        "Sem conexão"
      ),
      a(
        "div",
        { className: "nm-models-actions-anchor" },
        a(
          "button",
          {
            type: "button",
            className: "nm-models-menu-trigger",
            "aria-haspopup": "menu",
            "aria-expanded": _ ? "true" : "false",
            "data-models-bulk-trigger": "true",
            onClick: () => {
              A(null), S((E) => !E);
            }
          },
          "Ações ▾"
        ),
        _ && a(
          "div",
          {
            className: "nm-models-popover",
            role: "menu",
            "aria-label": "Ações em massa",
            "data-models-bulk-menu": "true"
          },
          Bo.map(
            (E, le) => a(
              t.Fragment,
              { key: E.id },
              le === 3 || le === 6 ? a("div", { className: "nm-models-menu-sep" }) : null,
              a(
                "button",
                {
                  type: "button",
                  role: "menuitem",
                  className: "nm-models-menu-item",
                  "data-action-id": E.id,
                  "data-destructive": E.destructive ? "true" : void 0,
                  onClick: () => Se(E)
                },
                E.label
              )
            )
          )
        )
      )
    ), ue = C && Bo.find((E) => E.id === C) || null, Q = L.disabledCount > 0 && c.state !== "disabled", fe = wc(
      L.disabledCount,
      c.state === "all"
    );
    return a(
      "div",
      { className: "nm-models-wrap", "data-models-tab-v3": "true" },
      a("style", { "data-models-tab-css": "true" }, zc),
      // 1. Barra de filtros compacta e reutilizável (FilterBar)
      ic(t, {
        dataFilterBarId: "models",
        searchValue: u,
        onSearchChange: (E) => p(E),
        searchPlaceholder: "Buscar modelo ou ID",
        searchAriaLabel: "Buscar modelo",
        providerChips: F,
        selectedProviders: c.providers,
        onToggleProvider: ge,
        groupTabs: J,
        selectedGroup: c.group,
        onSelectGroup: (E) => P("group", E),
        facets: W,
        filtersOpen: b,
        onToggleFiltersOpen: () => h((E) => !E),
        activeFacetCount: $o(c),
        sortValue: c.sort,
        sortOptions: xc,
        onSortChange: (E) => P("sort", E),
        matchedCount: L.visibleRows.length,
        totalCount: L.totalCatalogCount,
        itemNoun: "modelos",
        hasActiveFilters: ae,
        onClearFilters: he,
        trailingActions: K,
        hostIcons: x
      }),
      // 2. Confirmação explícita para ações destrutivas em massa
      ue && a(
        "div",
        {
          className: "nm-models-confirm",
          role: "alertdialog",
          "aria-label": ue.confirmTitle || ue.label,
          "data-models-confirm-dialog": ue.id
        },
        a(
          "div",
          { className: "nm-models-confirm-text" },
          a("span", { className: "nm-models-confirm-title" }, ue.confirmTitle || ue.label),
          a(
            "span",
            { className: "nm-models-confirm-desc" },
            ue.confirmDescription || "Confirme para aplicar esta ação em massa."
          )
        ),
        a(
          "div",
          { className: "nm-models-confirm-btns" },
          a(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-confirm-cancel": "true",
              onClick: () => k(null)
            },
            "Cancelar"
          ),
          a(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "danger",
              "data-confirm-accept": ue.id,
              onClick: () => pe(ue.id)
            },
            "Confirmar"
          )
        )
      ),
      // 3. Painel da lista paginada de modelos (linhas memoizadas por id)
      a(
        "section",
        { className: "nm-models-panel", "aria-label": "Lista de modelos" },
        a(
          "div",
          { className: "nm-models-row is-head", role: "row", "data-models-table-head": "true" },
          a("span", null, "Modelo"),
          a("span", null, "Grupo"),
          a("span", null, "Gasto 30 d"),
          a("span", null, "Latência"),
          a("span", null, "Estado"),
          a("span", { className: "nm-models-head-actions" }, "Ações")
        ),
        s.loadingCatalog && s.models.length === 0 ? [0, 1, 2, 3, 4].map(
          (E) => a(
            "div",
            { key: `skel-${E}`, className: "nm-models-skel-row" },
            a("span", { className: "nm-skeleton", style: { height: "16px", width: "70%" } }),
            a("span", { className: "nm-skeleton", style: { height: "14px", width: "80%" } }),
            a("span", { className: "nm-skeleton", style: { height: "14px", width: "75%" } }),
            a("span", { className: "nm-skeleton", style: { height: "14px", width: "65%" } }),
            a("span", { className: "nm-skeleton", style: { height: "14px", width: "70%" } }),
            a("span", { className: "nm-skeleton", style: { height: "20px", width: "20px" } })
          )
        ) : q.length === 0 ? a(
          "div",
          { className: "nm-models-empty", "data-models-empty": "true" },
          a(
            "span",
            { className: "nm-models-empty-title" },
            s.models.length === 0 ? "Nenhum modelo carregado ainda." : "Nenhum modelo com esses filtros"
          ),
          a(
            "div",
            { style: { display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "center" } },
            ae && a(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-empty-clear-filters": "true",
                onClick: he
              },
              "Limpar filtros"
            ),
            L.disabledCount > 0 && c.state === "active" && a(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-empty-show-disabled": "true",
                onClick: () => P("state", "all")
              },
              "Mostrar desativados"
            ),
            s.models.length === 0 && s.onPullModels && a(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                onClick: () => {
                  var E;
                  return void ((E = s.onPullModels) == null ? void 0 : E.call(s));
                }
              },
              "Atualizar catálogo"
            )
          )
        ) : q.map((E) => {
          const le = {
            row: E,
            confirmAction: v && v.modelId === E.id ? v.action : null,
            hostIcons: x,
            hostUI: s.hostUI,
            onTest: H.onTest,
            onQualify: H.onQualify,
            onSetAccessMode: H.onSetAccessMode,
            onRequestConfirm: H.onRequestConfirm,
            onCancelConfirm: H.onCancelConfirm,
            onAcceptConfirm: H.onAcceptConfirm,
            onToggleEnable: H.onToggleEnable
          };
          return o ? a(r, { key: E.id, ...le }) : n(le);
        }),
        // Barra de paginação client-side ("Mostrando 1–25 de 32" + 25/50/100 + páginas)
        lc(t, {
          pagination: ee,
          onPageChange: (E) => f(E),
          onPageSizeChange: (E) => P("pageSize", E)
        }),
        // Rodapé de desativados ocultos / exibidos ao final
        Q && a(
          "div",
          { className: "nm-models-footer", "data-models-disabled-footer": "true" },
          a("span", { className: "nm-num" }, fe.text),
          a(
            "button",
            {
              type: "button",
              className: "nm-models-linkbtn",
              "data-models-toggle-disabled": "true",
              onClick: () => P("state", c.state === "all" ? "active" : "all")
            },
            fe.actionLabel
          )
        )
      ),
      D && a("div", { className: "nm-models-source-note" }, D)
    );
  };
}
function Fc(e = {}) {
  const t = String(e.monitorHealth || "").trim().toLowerCase(), a = e.routerHealth, n = e.profileStatus, o = e.dashboardStatus, r = Number(e.modelsCount || 0);
  return t === "critical" || t === "down" || t === "outage" ? { state: "down", label: "Fora do ar", tone: "danger", title: "Monitor de canais em estado crítico" } : a && a.ok === !1 && n !== "live" && o !== "live" ? { state: "down", label: "Fora do ar", tone: "danger", title: "Roteador local indisponível" } : n === "error" && o === "error" || e.hasError && n !== "live" && o !== "live" && r === 0 ? { state: "down", label: "Fora do ar", tone: "danger", title: "Gateway sem resposta" } : t === "warning" || t === "degraded" || a && typeof a.openCircuits == "number" && a.openCircuits > 0 || n === "stale" || o === "stale" || n === "error" || o === "error" || e.hasError ? { state: "degraded", label: "Instável", tone: "warn", title: "Alguns canais ou dados estão degradados" } : t === "healthy" || t === "ok" || (a == null ? void 0 : a.ok) === !0 || n === "live" || o === "live" || r > 0 ? { state: "ok", label: "Gateway no ar", tone: "ok", title: "Gateway operacional" } : { state: "checking", label: "Verificando", tone: "neutral", title: "Consultando estado do gateway" };
}
function Ic(e, t) {
  const a = e.createElement;
  return a(
    "span",
    {
      className: "nm-health-pill",
      "data-health": t.state,
      "data-tone": t.tone,
      title: t.title || t.label
    },
    a("i", { className: "nm-led", "data-tone": t.tone, "aria-hidden": "true" }),
    a("span", null, t.label)
  );
}
function Oc(e, t) {
  var u, p;
  const a = e.createElement, n = (u = t.hostUI) == null ? void 0 : u.PanelHeader, o = (p = t.hostUI) == null ? void 0 : p.Tabs, r = t.tabVariant ?? "segmented", l = typeof o == "function" && t.tabsStyle !== "v3", s = t.tabs.map((g) => ({
    value: g.id,
    label: g.count !== void 0 && g.count !== null && g.count !== "" ? `${g.label} (${g.count})` : g.label,
    disabled: g.disabled
  })), d = l ? a(o, {
    value: t.activeTab,
    items: s,
    label: t.navLabel ?? t.title,
    onValueChange: t.onTabChange,
    variant: r
  }) : a(
    "nav",
    {
      className: "nm-tabs",
      role: "tablist",
      "aria-label": t.navLabel ?? t.title,
      "data-variant": r
    },
    t.tabs.map((g) => {
      const f = t.activeTab === g.id, b = g.count !== void 0 && g.count !== null && g.count !== "";
      return a(
        "button",
        {
          key: g.id,
          type: "button",
          role: "tab",
          "aria-selected": f ? "true" : "false",
          className: "nm-tab",
          "data-active": f ? "true" : "false",
          disabled: !!g.disabled,
          onClick: () => t.onTabChange(g.id)
        },
        g.label,
        b ? a("span", { className: "nm-tab-count nm-num" }, String(g.count)) : null
      );
    })
  ), i = a(
    "span",
    { className: "nm-brand" },
    t.icon ? a("span", { className: "nm-brand-mark", "aria-hidden": "true" }, t.icon) : null,
    a("span", { className: "nm-shell-title" }, t.title),
    t.statusBadge ?? null
  ), c = typeof n == "function" ? a(n, {
    title: i,
    actions: t.actions,
    variant: t.headerVariant ?? "default"
  }) : a(
    "header",
    { className: "nm-shell-header nm-top", "data-shell-mode": "fallback" },
    a(
      "div",
      { className: "nm-brand" },
      t.icon ? a("span", { className: "nm-brand-mark", "aria-hidden": "true" }, t.icon) : null,
      a("h1", { className: "nm-shell-title" }, t.title),
      t.statusBadge ?? null
    ),
    t.actions ? a("div", { className: "nm-shell-actions" }, t.actions) : null
  ), m = l ? a("div", { className: "nm-shell-nav-wrap" }, d) : d;
  return a(
    "div",
    {
      className: "nm-shell",
      "data-host-ui-header": typeof n == "function" ? "true" : "false",
      "data-host-ui-tabs": l ? "true" : "false"
    },
    c,
    m,
    t.banner ?? null,
    a("div", { className: "nm-shell-body" }, t.children)
  );
}
function $c(e, t) {
  const a = e.createElement;
  return a(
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
function Et(e, t) {
  const a = e.createElement, n = t.kind ?? "custom", o = t.tone ?? "neutral";
  return a(
    "span",
    {
      className: "nm-metric-chip",
      "data-kind": n,
      "data-tone": o,
      title: t.title ?? `${t.label}: ${t.value}`
    },
    a("span", { className: "nm-metric-chip-label" }, t.label),
    a("span", { className: "nm-metric-chip-val" }, t.value)
  );
}
function Bn(e = "accent") {
  switch (e) {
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
function Rc(e, t) {
  const a = e.createElement, n = Math.max(40, t.width ?? 112), o = Math.max(16, t.height ?? 28), r = 2, l = (t.values || []).filter((_) => typeof _ == "number" && Number.isFinite(_)), s = Bn(t.tone);
  if (l.length === 0)
    return a(
      "svg",
      {
        className: "nm-sparkline",
        viewBox: `0 0 ${n} ${o}`,
        width: n,
        height: o,
        role: "img",
        "aria-label": t.ariaLabel ?? "Sem dados"
      },
      a("line", {
        x1: r,
        y1: o / 2,
        x2: n - r,
        y2: o / 2,
        stroke: "var(--nm-border-strong)",
        strokeWidth: 1.25,
        strokeDasharray: "3 3"
      })
    );
  const d = Math.min(...l), c = Math.max(...l) - d || 1, m = n - r * 2, u = o - r * 2, p = l.map((_, S) => {
    const v = l.length === 1 ? n / 2 : r + S / (l.length - 1) * m, A = r + (1 - (_ - d) / c) * u;
    return [Number(v.toFixed(2)), Number(A.toFixed(2))];
  }), g = p.map(([_, S], v) => `${v === 0 ? "M" : "L"}${_} ${S}`).join(" "), f = p[p.length - 1], b = p[0], h = p.length > 1 ? `${g} L${f[0]} ${o - r} L${b[0]} ${o - r} Z` : "";
  return a(
    "svg",
    {
      className: "nm-sparkline",
      viewBox: `0 0 ${n} ${o}`,
      width: n,
      height: o,
      role: "img",
      "aria-label": t.ariaLabel ?? "Tendência"
    },
    h && a("path", {
      d: h,
      fill: s,
      fillOpacity: 0.14
    }),
    p.length > 1 && a("path", {
      d: g,
      fill: "none",
      stroke: s,
      strokeWidth: 1.75,
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }),
    a("circle", {
      cx: f[0],
      cy: f[1],
      r: 2.3,
      fill: s
    })
  );
}
let Bc = 0;
function Dc(e, t) {
  const a = e.createElement, n = Math.max(120, t.width ?? 360), o = Math.max(64, t.height ?? 110), r = 6, l = 8, s = (t.points || []).filter(
    (C) => C && typeof C.value == "number" && Number.isFinite(C.value)
  ), d = Bn(t.tone), i = t.formatValue ?? ((C) => String(C));
  if (s.length === 0)
    return a(
      "div",
      { className: "nm-area-chart", "data-empty": "true" },
      a("div", { className: "nm-kpi-sub" }, "Sem pontos para exibir.")
    );
  const c = s.map((C) => C.value), m = Math.min(...c), u = Math.max(...c), p = u - m || 1, g = n - r * 2, f = o - l * 2, b = s.map((C, k) => {
    const x = s.length === 1 ? n / 2 : r + k / (s.length - 1) * g, y = l + (1 - (C.value - m) / p) * f;
    return [Number(x.toFixed(2)), Number(y.toFixed(2)), C];
  }), h = b.map(([C, k], x) => `${x === 0 ? "M" : "L"}${C} ${k}`).join(" "), _ = b[0], S = b[b.length - 1], v = b.length > 1 ? `${h} L${S[0]} ${o - l} L${_[0]} ${o - l} Z` : "", A = `nm-area-grad-${++Bc}`;
  return a(
    "div",
    { className: "nm-area-chart" },
    a(
      "svg",
      {
        className: "nm-area-chart-svg",
        viewBox: `0 0 ${n} ${o}`,
        role: "img",
        "aria-label": t.ariaLabel ?? "Gráfico de área"
      },
      a(
        "defs",
        null,
        a(
          "linearGradient",
          { id: A, x1: "0", y1: "0", x2: "0", y2: "1" },
          a("stop", { offset: "0%", style: { stopColor: d, stopOpacity: 0.24 } }),
          a("stop", { offset: "100%", style: { stopColor: d, stopOpacity: 0 } })
        )
      ),
      // Linhas de grade sutis (topo, meio, base)
      [0, 0.5, 1].map(
        (C, k) => a("line", {
          key: k,
          x1: r,
          y1: Number((l + C * f).toFixed(2)),
          x2: n - r,
          y2: Number((l + C * f).toFixed(2)),
          stroke: "var(--nm-border)",
          style: { strokeWidth: 1 }
        })
      ),
      v && a("path", {
        d: v,
        fill: `url(#${A})`
      }),
      b.length > 1 && a("path", {
        d: h,
        fill: "none",
        stroke: d,
        style: {
          strokeWidth: 2,
          strokeLinecap: "round",
          strokeLinejoin: "round"
        }
      }),
      b.map(
        ([C, k, x], y) => a("circle", {
          key: `${x.label}-${y}`,
          cx: C,
          cy: k,
          r: y === b.length - 1 ? 3.5 : 2,
          fill: y === b.length - 1 ? "var(--nm-card-bg, var(--bg-panel, Canvas))" : d,
          stroke: y === b.length - 1 ? d : void 0,
          style: y === b.length - 1 ? { strokeWidth: 2 } : void 0
        })
      )
    ),
    a(
      "div",
      { className: "nm-area-chart-axis" },
      a("span", null, s[0].label),
      a("span", null, `mín ${i(m)} · máx ${i(u)}`),
      a("span", null, s[s.length - 1].label)
    )
  );
}
function Tn(e, t) {
  const a = e.createElement, n = t.items || [];
  if (n.length === 0)
    return a(
      "div",
      { className: "nm-bar-list", "data-empty": "true" },
      a("div", { className: "nm-kpi-sub" }, "Sem itens para listar.")
    );
  const o = Math.max(
    t.maxValue ?? 0,
    ...n.map((r) => Number.isFinite(r.value) ? r.value : 0),
    1
  );
  return a(
    "div",
    {
      className: "nm-bar-list",
      role: "list",
      "aria-label": t.ariaLabel ?? "Lista de barras"
    },
    n.map((r, l) => {
      const s = Math.max(0, Math.min(100, Math.max(0, r.value) / o * 100)), d = Bn(r.tone);
      return a(
        "div",
        {
          key: r.id ?? `${r.label}-${l}`,
          className: "nm-bar-list-item",
          role: "listitem"
        },
        a(
          "div",
          { className: "nm-bar-list-head" },
          a("span", { className: "nm-bar-list-label" }, r.label),
          a("span", { className: "nm-bar-list-val" }, r.valueLabel ?? String(r.value))
        ),
        a(
          "svg",
          {
            viewBox: "0 0 100 6",
            width: "100%",
            height: 6,
            preserveAspectRatio: "none",
            "aria-hidden": "true"
          },
          a("rect", {
            x: 0,
            y: 0,
            width: 100,
            height: 6,
            rx: 3,
            fill: "var(--nm-surface)"
          }),
          a("rect", {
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
function pn(e, t) {
  const a = e.createElement, n = t.status ? "ui-card nm-kpi-tile nm-status-border" : "ui-card nm-kpi-tile";
  return a(
    "div",
    {
      className: n,
      "data-status": t.status
    },
    a(
      "div",
      { className: "nm-kpi-head" },
      a("span", { className: "nm-kpi-label" }, t.label),
      t.delta && a(
        "span",
        {
          className: "nm-kpi-delta",
          "data-tone": t.deltaTone ?? "neutral"
        },
        t.delta
      )
    ),
    a(
      "div",
      { className: "nm-kpi-val-row" },
      a("div", { className: "nm-kpi-val" }, t.value),
      t.sparkline ? Rc(e, t.sparkline) : null
    ),
    t.subtitle ? a("div", { className: "nm-kpi-sub" }, t.subtitle) : null,
    t.dataAge ? zr(e, { ...t.dataAge, hostUI: t.hostUI }) : null
  );
}
function Ze(e, t) {
  var r;
  const a = e.createElement, n = (r = t.hostUI) == null ? void 0 : r.EmptyState;
  if (typeof n == "function")
    return a(n, {
      icon: t.icon,
      title: t.title,
      description: t.description,
      action: t.action,
      level: t.level ?? 3
    });
  const o = t.level === 4 ? "h4" : "h3";
  return a(
    "div",
    { className: "nm-empty-state", role: "status" },
    t.icon ? a("div", { className: "nm-empty-icon", "aria-hidden": "true" }, t.icon) : null,
    a(o, { className: "nm-empty-title" }, t.title),
    t.description ? a("p", { className: "nm-empty-desc" }, t.description) : null,
    t.action ? a("div", null, t.action) : null
  );
}
function Ur(e, t = {}) {
  const a = e.createElement, n = Math.max(1, Math.floor(t.count ?? 1)), o = t.width ?? "100%", r = t.height ?? 14, l = t.radius ?? 8, s = (d) => a("span", {
    key: d,
    className: "nm-skeleton",
    "aria-hidden": "true",
    style: {
      width: typeof o == "number" ? `${o}px` : o,
      height: typeof r == "number" ? `${r}px` : r,
      borderRadius: typeof l == "number" ? `${l}px` : l
    }
  });
  return n === 1 ? a(
    "span",
    {
      className: "nm-skeleton",
      role: "status",
      "aria-label": t.ariaLabel ?? "Carregando",
      style: {
        width: typeof o == "number" ? `${o}px` : o,
        height: typeof r == "number" ? `${r}px` : r,
        borderRadius: typeof l == "number" ? `${l}px` : l
      }
    }
  ) : a(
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
    Array.from({ length: n }, (d, i) => s(i))
  );
}
const qc = "nexusmind_dev_showcase";
function Uc(e) {
  var a, n, o, r;
  const t = e ?? (typeof window < "u" ? window : null);
  if (!t) return !1;
  try {
    const l = String(((a = t.location) == null ? void 0 : a.search) || ""), s = String(((n = t.location) == null ? void 0 : n.hash) || "");
    if (/(?:^|[?&])dev(?:=1|=true|&|$)/i.test(l) || /(?:[?&]|#.*(?:[?&]|\/))dev(?:=1|=true|&|$)/i.test(s)) return !0;
  } catch {
  }
  try {
    if (((r = (o = t.localStorage) == null ? void 0 : o.getItem) == null ? void 0 : r.call(o, qc)) === "1") return !0;
  } catch {
  }
  return !1;
}
const jc = Object.freeze([180, 210, 195, 160, 172, 154, 148]), Gc = Object.freeze([
  { label: "Ex. T-5", value: 42 },
  { label: "Ex. T-4", value: 58 },
  { label: "Ex. T-3", value: 51 },
  { label: "Ex. T-2", value: 74 },
  { label: "Ex. T-1", value: 68 },
  { label: "Ex. T0", value: 82 }
]), Kc = Object.freeze([
  { id: "ex-1", label: "Modelo Exemplo A (ilustrativo)", value: 86, valueLabel: "86% (exemplo)", tone: "ok" },
  { id: "ex-2", label: "Modelo Exemplo B (ilustrativo)", value: 64, valueLabel: "64% (exemplo)", tone: "accent" },
  { id: "ex-3", label: "Modelo Exemplo C (ilustrativo)", value: 38, valueLabel: "38% (exemplo)", tone: "warn" }
]);
function Wc(e) {
  const t = e.createElement;
  return function(n) {
    const [o, r] = e.useState("live"), [l, s] = e.useState("ok"), [d, i] = e.useState(!1), c = n.nowMs ?? Date.now(), m = o === "live" ? 12e3 : o === "stale" ? 9 * 6e4 : 45 * 6e4, u = c - m, p = Ll(n.hostUI ?? null);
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
            (g) => t(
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
          t(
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
      d ? t(
        "div",
        { className: "nm-kpi-grid" },
        [0, 1, 2].map(
          (g) => t(
            "div",
            { key: g, className: "ui-card-pad" },
            Ur(e, { count: 3, height: 14, gap: 10 })
          )
        )
      ) : t(
        "div",
        { className: "nm-kpi-grid" },
        pn(e, {
          label: "EXEMPLO · LATÊNCIA P50",
          value: "148 ms",
          delta: "-12% (ex.)",
          deltaTone: "ok",
          subtitle: "Dado ilustrativo de demonstração",
          sparkline: { values: jc, tone: "ok", ariaLabel: "Sparkline de exemplo" },
          dataAge: { source: "exemplo", updatedAt: u, state: o, nowMs: c },
          status: "ok",
          hostUI: n.hostUI
        }),
        pn(e, {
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
        pn(e, {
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
      t(
        "div",
        { className: "nm-showcase-grid" },
        $c(e, {
          status: l,
          pulse: l === "failover",
          padding: "14px 16px",
          ariaLabel: "Exemplo StatusBorder",
          children: t(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: "10px" } },
            t(
              "div",
              { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" } },
              t("span", { className: "nm-kpi-label" }, `EXEMPLO · STATUSBORDER (${l})`),
              t(
                "div",
                { style: { display: "flex", gap: "4px", flexWrap: "wrap" } },
                ["ok", "degraded", "failover", "idle"].map(
                  (g) => t(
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
            t(
              "div",
              { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
              Et(e, { kind: "latency", label: "Latência (ex.)", value: "148ms", tone: "ok" }),
              Et(e, { kind: "success", label: "Sucesso (ex.)", value: "98.4%", tone: "info" }),
              Et(e, { kind: "cost", label: "Custo (ex.)", value: "$0.004", tone: "warn" }),
              Et(e, { kind: "custom", label: "Fallback (ex.)", value: "1 hop", tone: "danger" })
            ),
            zr(e, {
              source: "vitrine-exemplo",
              updatedAt: u,
              state: o,
              nowMs: c,
              hostUI: n.hostUI
            })
          )
        }),
        // 3. AreaChart SVG puro
        t(
          "div",
          { className: "ui-card-pad", style: { display: "flex", flexDirection: "column", gap: "10px" } },
          t("span", { className: "nm-kpi-label" }, "EXEMPLO · AREACHART (SVG PURO)"),
          Dc(e, {
            points: Gc,
            tone: "accent",
            formatValue: (g) => `${g} (ex.)`,
            ariaLabel: "Gráfico de área de exemplo"
          })
        ),
        // 4. BarList SVG puro
        t(
          "div",
          { className: "ui-card-pad", style: { display: "flex", flexDirection: "column", gap: "10px" } },
          t("span", { className: "nm-kpi-label" }, "EXEMPLO · BARLIST (SVG PURO)"),
          Tn(e, {
            items: Kc,
            maxValue: 100,
            ariaLabel: "Lista de barras de exemplo"
          })
        )
      ),
      // 5. EmptyState + Inventário real de ctx.ui
      t(
        "div",
        { className: "nm-showcase-grid" },
        Ze(e, {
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
            `Pacote @buzz/author: ${zo.packageVersion} · ctx.ui em runtime: ${p.length > 0 ? p.join(", ") : "ausente (usando fallback nativo)"}`
          ),
          t(
            "div",
            { className: "nm-kpi-sub" },
            `Design System no pacote (${zo.existsInBuzzAuthorDesignSystem.length}): PanelHeader, Tabs, EmptyState, Button, InlineChip, Tooltip...`
          )
        )
      )
    );
  };
}
const Vc = `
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
`, qo = [
  { id: "today", label: "Hoje" },
  { id: "7d", label: "7 d" },
  { id: "30d", label: "30 d" }
];
function Uo(e) {
  return e < 10 ? `0${e}` : String(e);
}
function jo(e) {
  return `${e.getFullYear()}-${Uo(e.getMonth() + 1)}-${Uo(e.getDate())}`;
}
function Hc() {
  try {
    const e = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (e && typeof e == "string") return e;
  } catch {
  }
  return "UTC";
}
function jr(e, t = /* @__PURE__ */ new Date(), a = Hc()) {
  const n = new Date(t.getTime()), o = new Date(t.getTime());
  let r = "day";
  return e === "today" ? r = "hour" : e === "7d" ? (o.setDate(o.getDate() - 6), r = "day") : (o.setDate(o.getDate() - 29), r = "day"), {
    period: e,
    start_date: jo(o),
    end_date: jo(n),
    granularity: r,
    timezone: a
  };
}
function xt(e) {
  return typeof e != "number" || !Number.isFinite(e) ? "—" : Math.round(e).toLocaleString("pt-BR");
}
function vt(e) {
  if (typeof e != "number" || !Number.isFinite(e)) return "—";
  const t = Math.abs(e), a = e < 0 ? "-" : "";
  return t >= 1e9 ? `${a}${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(t / 1e9)}B` : t >= 1e6 ? `${a}${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(t / 1e6)}M` : t >= 1e3 ? `${a}${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(t / 1e3)}k` : xt(e);
}
function mt(e) {
  if (typeof e != "number" || !Number.isFinite(e)) return "—";
  const t = Math.abs(e), a = t > 0 && t < 0.01 ? 4 : 2, n = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: a,
    maximumFractionDigits: a
  }).format(t);
  return e < 0 ? `-US$ ${n}` : `US$ ${n}`;
}
function Go(e) {
  return typeof e != "number" || !Number.isFinite(e) || e < 0 ? "—" : e >= 1e3 ? `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(e / 1e3)} s` : `${Math.round(e)} ms`;
}
function Qc(e) {
  if (!e) return "—";
  const t = Date.parse(e);
  if (!Number.isFinite(t)) return "—";
  try {
    return new Date(t).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return e.slice(0, 16).replace("T", " ");
  }
}
const Ko = [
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
function Wo(e) {
  const t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(e || "").trim());
  return t ? { year: Number(t[1]), month: Number(t[2]), day: Number(t[3]) } : null;
}
function Vo(e, t) {
  const a = Wo(e), n = Wo(t);
  if (!a || !n)
    return e && t && e === t ? e : `${e} a ${t}`;
  const o = Ko[a.month - 1] || String(a.month), r = Ko[n.month - 1] || String(n.month);
  return a.year === n.year && a.month === n.month && a.day === n.day ? `${a.day} de ${o}` : a.year === n.year && a.month === n.month ? `${a.day} a ${n.day} de ${r}` : a.year === n.year ? `${a.day} de ${o} a ${n.day} de ${r}` : `${a.day} de ${o} de ${a.year} a ${n.day} de ${r} de ${n.year}`;
}
function Ve(e) {
  var t, a, n, o;
  return !e || e.status !== "error" ? null : Gt((t = e.error) == null ? void 0 : t.http_status, (a = e.error) == null ? void 0 : a.message) ? Xe : (n = e.error) != null && n.http_status ? `erro: ${e.error.http_status}` : `erro: ${((o = e.error) == null ? void 0 : o.message) || "indisponível"}`;
}
function ra(e) {
  return e ? e.status === "live" || e.status === "empty" ? "live" : e.status === "stale" ? "stale" : "error" : "stale";
}
function Jc(e) {
  if (!Array.isArray(e) || e.length === 0) return [];
  const t = /* @__PURE__ */ new Map();
  for (const a of e) {
    const n = typeof (a == null ? void 0 : a.status_code) == "number" && Number.isFinite(a.status_code) ? a.status_code : 0;
    let o = t.get(n);
    o || (o = {
      status_code: n,
      count: 0,
      categories: {},
      latest_at: null,
      sample_message: null
    }, t.set(n, o)), o.count += 1;
    const r = ((a == null ? void 0 : a.category) || (a == null ? void 0 : a.error_type) || (a == null ? void 0 : a.error_phase) || "outro").trim() || "outro";
    o.categories[r] = (o.categories[r] || 0) + 1, a != null && a.created_at && (!o.latest_at || a.created_at > o.latest_at) && (o.latest_at = a.created_at), !o.sample_message && (a != null && a.message) && a.message.trim() && (o.sample_message = a.message.trim());
  }
  return Array.from(t.values()).sort((a, n) => n.count - a.count || n.status_code - a.status_code);
}
function Xc(e, t) {
  if (!Array.isArray(e) || e.length === 0) return [];
  const a = t && typeof t == "object" ? t : null;
  return e.map((n) => {
    var i;
    const o = a ? a[String(n.id)] : void 0, r = o && typeof o.today_actual_cost == "number" && Number.isFinite(o.today_actual_cost) ? o.today_actual_cost : null, l = o && typeof o.total_actual_cost == "number" && Number.isFinite(o.total_actual_cost) ? o.total_actual_cost : null, s = typeof n.quota == "number" && Number.isFinite(n.quota) ? n.quota : null, d = typeof n.quota_used == "number" && Number.isFinite(n.quota_used) ? n.quota_used : null;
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
function Yc(e) {
  var n, o, r;
  if (!e) return [];
  const t = (n = e.snapshot.data) == null ? void 0 : n.trend;
  if (Array.isArray(t) && t.length > 0) return t;
  const a = (r = (o = e.trendFallback) == null ? void 0 : o.data) == null ? void 0 : r.trend;
  return Array.isArray(a) && a.length > 0 ? a : [];
}
function Zc(e) {
  var a;
  const t = (a = e == null ? void 0 : e.snapshot.data) == null ? void 0 : a.models;
  return !Array.isArray(t) || t.length === 0 ? [] : [...t].sort((n, o) => (o.actual_cost || 0) - (n.actual_cost || 0) || (o.requests || 0) - (n.requests || 0));
}
function ed(e, t) {
  if (!e) return "";
  if (t === "hour") {
    const n = e.match(/(\d{2}:\d{2})/);
    return n ? n[1] : e.slice(-5);
  }
  const a = e.match(/(\d{4})-(\d{2})-(\d{2})/);
  return a ? `${a[3]}/${a[2]}` : e;
}
function Ho(e) {
  return e >= 500 ? "danger" : e === 429 || e >= 400 ? "warn" : "info";
}
function td(e) {
  const t = e.toLowerCase();
  return t === "active" ? "ok" : t === "inactive" || t === "disabled" ? "warn" : t === "revoked" || t === "expired" ? "danger" : "neutral";
}
function sa(e, t) {
  var s;
  const a = t.state === "live" ? "ok" : t.state === "stale" ? "warn" : "danger", n = t.label || (t.state === "live" ? "Ao vivo" : t.state === "stale" ? "Em cache" : "Erro"), o = Wa(t.updatedAt), r = (s = t.hostUI) == null ? void 0 : s.RelativeTime, l = t.updatedAt && typeof r == "function" && o !== null ? e.createElement(r, { timestamp: o }) : t.updatedAt ? Rn(t.updatedAt) : null;
  return e.createElement(
    "span",
    { className: "ut-meta", "data-state": t.state, title: t.source },
    e.createElement(
      "span",
      { className: "ut-meta-status" },
      e.createElement("span", { className: "ut-dot", "data-tone": a, "aria-hidden": "true" }),
      e.createElement("span", null, n)
    ),
    l ? e.createElement("span", { className: "nm-num" }, l) : null
  );
}
async function ad(e, t, a) {
  var g, f;
  const n = jr(t, a == null ? void 0 : a.now, a == null ? void 0 : a.timezone), o = (a == null ? void 0 : a.granularity) || n.granularity, r = {
    start_date: n.start_date,
    end_date: n.end_date,
    timezone: n.timezone
  }, [l, s, d, i, c] = await Promise.all([
    e.getUsageStats(r),
    e.getDashboardSnapshotV2({
      ...r,
      granularity: o,
      include_trend: !0,
      include_model_stats: !0,
      include_group_stats: !1
    }),
    e.listApiKeys({ page: 1, page_size: 100 }),
    e.listUsageErrors({ ...r, page: 1, page_size: 100 }),
    e.listUsage({ ...r, page: 1, page_size: 100 })
  ]);
  let m = null;
  s.status !== "error" && (!Array.isArray((g = s.data) == null ? void 0 : g.trend) || s.data.trend.length === 0) && (m = await e.getDashboardTrend({
    ...r,
    granularity: o
  }));
  let u;
  const p = Array.isArray((f = d.data) == null ? void 0 : f.items) ? d.data.items.map((b) => b.id).filter((b) => typeof b == "number" && Number.isFinite(b)) : [];
  return p.length > 0 ? u = await e.getApiKeysUsage(p) : u = {
    status: d.status === "error" ? "error" : "empty",
    data: d.status === "error" ? null : { stats: {} },
    fetched_at: d.fetched_at,
    source: d.source,
    route: "/usage/dashboard/api-keys-usage",
    error: d.error
  }, {
    period: t,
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
async function nd(e, t, a) {
  var C, k, x, y, N, w, T, O;
  const n = (a == null ? void 0 : a.now) || /* @__PURE__ */ new Date(), o = jr(t, n, a == null ? void 0 : a.timezone), r = (a == null ? void 0 : a.granularity) || o.granularity, l = (a == null ? void 0 : a.mcpClient) || Pt(e, {
    getToken: (a == null ? void 0 : a.getToken) || (() => null),
    now: () => n.getTime()
  }), s = {
    start_date: o.start_date,
    end_date: o.end_date,
    timezone: o.timezone
  }, d = br(n.getTime()), [i, c, m, u] = await Promise.all([
    l.getUsageStats(s),
    l.fetchDailyUsageCurve({
      start_date: o.start_date,
      end_date: o.end_date,
      timezone: o.timezone,
      concurrency: (a == null ? void 0 : a.maxConcurrency) ?? 6,
      todayDateKey: d
    }),
    l.fetchPaginatedUsageLogs({
      ...s,
      pageSize: 100,
      maxPages: (a == null ? void 0 : a.maxLogPages) ?? 5
    }),
    l.listApiKeys({ page: 1, page_size: 100 })
  ]), p = ((C = c.data) == null ? void 0 : C.trend) || [], g = ((k = m.data) == null ? void 0 : k.byModel) || [], f = c.status === "error" && m.status === "error" ? "error" : c.status === "stale" || m.status === "stale" ? "stale" : p.length > 0 || g.length > 0 ? "live" : "empty", b = {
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
  }, h = {}, _ = ((x = m.data) == null ? void 0 : x.byApiKey) || {};
  for (const [D, R] of Object.entries(_))
    h[D] = {
      api_key_id: Number(D),
      today_actual_cost: R.actual_cost,
      total_actual_cost: R.actual_cost
    };
  const S = {
    status: u.status === "error" ? "error" : Object.keys(h).length > 0 ? m.status === "stale" ? "stale" : "live" : "empty",
    data: u.status === "error" ? null : { stats: h },
    fetched_at: m.fetched_at || u.fetched_at,
    source: m.source,
    route: "mcp:user_list_usage",
    error: u.status === "error" ? u.error : void 0
  }, v = {
    status: "empty",
    data: { items: [], total: 0, page: 1, page_size: 100, pages: 0 },
    fetched_at: i.fetched_at,
    source: i.source,
    route: "mcp:unavailable"
  }, A = m.status === "error" ? {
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
      total: ((N = m.data) == null ? void 0 : N.total) || 0,
      page: 1,
      page_size: ((w = m.data) == null ? void 0 : w.pageSize) || 100,
      pages: ((T = m.data) == null ? void 0 : T.pagesFetched) || 1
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
    stats: i,
    snapshot: b,
    trendFallback: null,
    apiKeys: u,
    apiKeysUsage: S,
    errors: v,
    logs: A,
    logsNotice: ((O = m.data) == null ? void 0 : O.notice) ?? null
  };
}
function od(e) {
  const t = e == null ? void 0 : e.react, a = Lr(t);
  return function(o) {
    var fe, E, le, ye, Le, ze, te, U, be, we;
    const { token: r, loadToken: l, hostUI: s = null, apiClient: d } = o, [i, c] = t.useState("7d"), [m, u] = t.useState(null), [p, g] = t.useState("actual_cost"), [f, b] = t.useState(null), [h, _] = t.useState(!1), S = m || (i === "today" ? "hour" : "day"), v = t.useCallback(async () => r && r.trim() ? r.trim() : l ? l() : null, [r, l]), A = t.useRef(null);
    A.current ? d && A.current !== d && (A.current = d) : A.current = d || Vt(e, {
      getToken: v
    });
    const C = t.useCallback(
      async (G, z) => {
        _(!0);
        try {
          if (!d) {
            const M = await v();
            if (gt(M)) {
              const Y = await nd(e, G, {
                granularity: z,
                getToken: () => M
              });
              b(Y);
              return;
            }
          }
          if (!A.current) return;
          const re = await ad(A.current, G, {
            granularity: z
          });
          b(re);
        } finally {
          _(!1);
        }
      },
      [d, v]
    );
    t.useEffect(() => {
      C(i, S);
    }, [i, S, C]);
    const k = (G) => {
      c(G === "today" || G === "30d" ? G : "7d"), u(null);
    }, x = (f == null ? void 0 : f.stats) || null, y = (f == null ? void 0 : f.snapshot) || null, N = (x == null ? void 0 : x.data) || null, w = Yc(f), T = Zc(f), O = Xc((fe = f == null ? void 0 : f.apiKeys.data) == null ? void 0 : fe.items, (E = f == null ? void 0 : f.apiKeysUsage.data) == null ? void 0 : E.stats), D = Jc((le = f == null ? void 0 : f.errors.data) == null ? void 0 : le.items), R = t.useMemo(
      () => {
        var G;
        return Ka(((G = f == null ? void 0 : f.logs.data) == null ? void 0 : G.items) || []);
      },
      [(ye = f == null ? void 0 : f.logs.data) == null ? void 0 : ye.items]
    ), I = Ve(x) || Ve(y), $ = I ? "error" : ra(x || y), L = (x == null ? void 0 : x.fetched_at) || (y == null ? void 0 : y.fetched_at) || null, ee = s != null && s.Tabs ? t.createElement(s.Tabs, {
      items: qo.map((G) => ({ id: G.id, label: G.label })),
      value: i,
      onChange: k,
      variant: "segmented"
    }) : t.createElement(
      "div",
      { className: "nm-segmented", role: "tablist", "aria-label": "Período de uso" },
      ...qo.map(
        (G) => t.createElement(
          "button",
          {
            key: G.id,
            type: "button",
            role: "tab",
            "aria-selected": i === G.id,
            className: "nm-seg-btn",
            "data-active": i === G.id ? "true" : "false",
            onClick: () => k(G.id)
          },
          G.label
        )
      )
    ), q = t.createElement(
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
          I ? t.createElement("span", { className: "nm-pill", "data-tone": "danger" }, I) : null
        ),
        sa(t, {
          source: "Sub2API",
          updatedAt: L,
          state: $,
          label: I || void 0,
          hostUI: s
        })
      ),
      t.createElement(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
        ee,
        t.createElement(
          "button",
          {
            type: "button",
            className: "nm-btn",
            disabled: h,
            onClick: () => C(i, S)
          },
          h ? "Atualizando…" : "Atualizar"
        )
      )
    ), j = N && typeof N.total_cache_tokens == "number" ? N.total_cache_tokens : N && (typeof N.total_cache_creation_tokens == "number" || typeof N.total_cache_read_tokens == "number") ? (N.total_cache_creation_tokens || 0) + (N.total_cache_read_tokens || 0) : null, H = h && !f ? Ur(t, { count: 4, height: 76 }) : t.createElement(
      "section",
      { className: "ut-summary", "data-section": "usage-kpis" },
      t.createElement(
        "div",
        { className: "ut-summary-hero" },
        t.createElement(
          "div",
          null,
          t.createElement("div", { className: "ut-summary-kicker" }, "Custo cobrado no período"),
          t.createElement("div", { className: "ut-summary-cost" }, mt(N == null ? void 0 : N.total_actual_cost)),
          t.createElement(
            "div",
            { className: "ut-summary-sub" },
            N && typeof N.total_cost == "number" ? `Preço de tabela: ${mt(N.total_cost)}` : f ? `Janela ${Vo(f.range.start_date, f.range.end_date)}` : "Sem leitura no período"
          )
        ),
        f ? t.createElement(
          "span",
          { className: "ut-strip-sub" },
          Vo(f.range.start_date, f.range.end_date)
        ) : null
      ),
      t.createElement(
        "div",
        { className: "ut-summary-strip" },
        t.createElement(
          "div",
          { className: "ut-strip-cell" },
          t.createElement("span", { className: "ut-strip-label" }, "Requisições"),
          t.createElement("span", { className: "ut-strip-val" }, xt(N == null ? void 0 : N.total_requests)),
          t.createElement(
            "span",
            { className: "ut-strip-sub" },
            (x == null ? void 0 : x.status) === "stale" ? "Cache local" : "Chamadas contabilizadas"
          )
        ),
        t.createElement(
          "div",
          { className: "ut-strip-cell" },
          t.createElement("span", { className: "ut-strip-label" }, "Tokens"),
          t.createElement("span", { className: "ut-strip-val" }, vt(N == null ? void 0 : N.total_tokens)),
          t.createElement(
            "span",
            { className: "ut-strip-sub" },
            N ? `Entrada ${vt(N.total_input_tokens)}, saída ${vt(N.total_output_tokens)}, cache ${vt(j)}` : "Entrada, saída e cache"
          )
        ),
        t.createElement(
          "div",
          { className: "ut-strip-cell" },
          t.createElement("span", { className: "ut-strip-label" }, "Duração média"),
          t.createElement("span", { className: "ut-strip-val" }, Go(N == null ? void 0 : N.average_duration_ms)),
          t.createElement(
            "span",
            { className: "ut-strip-sub" },
            (x == null ? void 0 : x.status) === "stale" ? "Cache local" : "Tempo médio por resposta"
          )
        )
      )
    ), P = Ve(y) || Ve(f == null ? void 0 : f.trendFallback), ge = (G) => p === "requests" ? xt(G) : p === "total_tokens" ? vt(G) : mt(G), he = w.map((G) => {
      const z = ed(G.date, S), re = p === "requests" ? G.requests : p === "total_tokens" ? G.total_tokens : G.actual_cost;
      return {
        id: G.date,
        label: z,
        value: re,
        tooltipTitle: z,
        tooltipValue: ge(re),
        tooltipSub: `${vt(G.total_tokens)} tokens, ${xt(G.requests)} requisições`
      };
    }), pe = t.createElement(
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
            S === "hour" ? "por hora" : "por dia"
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
              (G) => t.createElement(
                "button",
                {
                  key: G.id,
                  type: "button",
                  className: "nm-seg-btn",
                  "data-active": p === G.id ? "true" : "false",
                  onClick: () => g(G.id)
                },
                G.label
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
              (G) => t.createElement(
                "button",
                {
                  key: G.id,
                  type: "button",
                  className: "nm-seg-btn",
                  "data-active": S === G.id ? "true" : "false",
                  onClick: () => u(G.id)
                },
                G.label
              )
            )
          )
        )
      ),
      P ? Ze(t, {
        title: `Falha ao carregar tendência (${P})`,
        description: ((Le = y == null ? void 0 : y.error) == null ? void 0 : Le.message) || "A API não respondeu para o período selecionado.",
        hostUI: s
      }) : he.length > 0 ? t.createElement(a, {
        points: he,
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
      }) : Ze(t, {
        title: "Sem série temporal no período",
        description: "Nenhum ponto de consumo retornado pelo gateway para esta janela.",
        hostUI: s
      })
    ), Se = t.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-models" },
      t.createElement(
        "div",
        { className: "ut-section-head" },
        t.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          t.createElement("h4", { className: "ut-section-title" }, "Ranking de modelos"),
          f != null && f.logsNotice ? t.createElement("span", { className: "nm-pill" }, f.logsNotice) : null
        ),
        sa(t, {
          source: "snapshot-v2",
          updatedAt: (y == null ? void 0 : y.fetched_at) || null,
          state: ra(y),
          label: Ve(y) || void 0,
          hostUI: s
        })
      ),
      Ve(y) ? Ze(t, {
        title: `Ranking indisponível (${Ve(y)})`,
        description: (ze = y == null ? void 0 : y.error) == null ? void 0 : ze.message,
        hostUI: s
      }) : T.length === 0 ? Ze(t, {
        title: "Sem consumo por modelo",
        description: "Nenhuma requisição registrada no período selecionado.",
        hostUI: s
      }) : t.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "12px" } },
        Tn(t, {
          items: T.slice(0, 12).map((G) => ({
            id: G.model,
            label: G.model,
            value: G.actual_cost > 0 ? G.actual_cost : G.requests,
            valueLabel: `${mt(G.actual_cost)} (${xt(G.requests)} requisições)`,
            tone: "accent"
          })),
          ariaLabel: "Ranking de modelos por custo cobrado"
        }),
        t.createElement(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "6px" } },
          ...T.slice(0, 6).map(
            (G) => Et(t, {
              kind: "cost",
              label: G.model,
              value: `${vt(G.total_tokens)} tokens`,
              tone: "info"
            })
          )
        )
      )
    ), F = Ve(f == null ? void 0 : f.apiKeys) || Ve(f == null ? void 0 : f.apiKeysUsage), J = t.createElement(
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
          F ? t.createElement("span", { className: "nm-pill", "data-tone": "danger" }, F) : null
        ),
        sa(t, {
          source: "api-keys-usage",
          updatedAt: (f == null ? void 0 : f.apiKeysUsage.fetched_at) || (f == null ? void 0 : f.apiKeys.fetched_at) || null,
          state: F ? "error" : ra(f == null ? void 0 : f.apiKeys),
          label: F || void 0,
          hostUI: s
        })
      ),
      Ve(f == null ? void 0 : f.apiKeys) ? t.createElement(
        "div",
        { style: { padding: "0 16px 16px" } },
        Ze(t, {
          title: `Chaves indisponíveis (${Ve(f == null ? void 0 : f.apiKeys)})`,
          description: (te = f == null ? void 0 : f.apiKeys.error) == null ? void 0 : te.message,
          hostUI: s
        })
      ) : O.length === 0 ? t.createElement(
        "div",
        { style: { padding: "0 16px 16px" } },
        Ze(t, {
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
            ...O.map((G) => {
              const z = G.quota !== null && G.quota > 0 ? `${mt(G.quota_used)} / ${mt(G.quota)}` : G.quota === 0 ? "ilimitada" : "—";
              return t.createElement(
                "tr",
                { key: G.id },
                t.createElement(
                  "td",
                  null,
                  t.createElement("div", { style: { fontWeight: 600 } }, G.name),
                  G.group_name ? t.createElement(
                    "div",
                    { style: { fontSize: "11.5px", color: "var(--nm-muted)" } },
                    G.group_name
                  ) : null
                ),
                t.createElement(
                  "td",
                  null,
                  t.createElement(
                    "span",
                    { className: "nm-pill", "data-tone": td(G.status) },
                    G.status
                  )
                ),
                t.createElement("td", { className: "nm-num" }, mt(G.today_cost)),
                t.createElement("td", { className: "nm-num" }, mt(G.total_cost)),
                t.createElement("td", { className: "nm-num" }, z),
                t.createElement("td", { className: "nm-num" }, Qc(G.last_used_at))
              );
            })
          )
        )
      )
    ), W = Ve(f == null ? void 0 : f.errors), ae = t.createElement(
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
        sa(t, {
          source: "/usage/errors",
          updatedAt: (f == null ? void 0 : f.errors.fetched_at) || null,
          state: ra(f == null ? void 0 : f.errors),
          label: W || void 0,
          hostUI: s
        })
      ),
      W ? Ze(t, {
        title: `Falha ao consultar erros (${W})`,
        description: ((U = f == null ? void 0 : f.errors.error) == null ? void 0 : U.http_status) === 403 ? "Visualização de erros por usuário desabilitada no servidor ou sem permissão." : (be = f == null ? void 0 : f.errors.error) == null ? void 0 : be.message,
        hostUI: s
      }) : D.length === 0 ? Ze(t, {
        title: "Nenhum erro no período",
        description: "Nenhuma requisição com falha retornada por /usage/errors nesta janela.",
        hostUI: s
      }) : t.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "8px" } },
        ...D.map((G) => {
          const z = Object.entries(G.categories).sort((re, M) => M[1] - re[1]).map(([re, M]) => `${re} (${M})`).join(", ");
          return t.createElement(
            "div",
            {
              key: G.status_code,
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
                  { className: "nm-pill", "data-tone": Ho(G.status_code) },
                  `HTTP ${G.status_code}`
                ),
                t.createElement(
                  "span",
                  { style: { fontSize: "12px", color: "var(--nm-fg-secondary)" } },
                  z
                )
              ),
              G.sample_message ? t.createElement(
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
                G.sample_message
              ) : null
            ),
            Et(t, {
              kind: "custom",
              label: "ocorrências",
              value: xt(G.count),
              tone: Ho(G.status_code)
            })
          );
        })
      )
    ), K = Ve(f == null ? void 0 : f.logs), ue = R.totals.attributed_requests > 0, Q = t.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-by-agent" },
      t.createElement(
        "div",
        { className: "ut-section-head" },
        t.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          t.createElement("h4", { className: "ut-section-title" }, "Por agente"),
          t.createElement("span", { className: "nm-pill nm-mono" }, `${la}<slug>`),
          f != null && f.logsNotice ? t.createElement("span", { className: "nm-pill" }, f.logsNotice) : null,
          K ? t.createElement("span", { className: "nm-pill", "data-tone": "danger" }, K) : null
        ),
        sa(t, {
          source: "/usage",
          updatedAt: (f == null ? void 0 : f.logs.fetched_at) || null,
          state: ra(f == null ? void 0 : f.logs),
          label: K || void 0,
          hostUI: s
        })
      ),
      K ? Ze(t, {
        title: `Logs de uso indisponíveis (${K})`,
        description: (we = f == null ? void 0 : f.logs.error) == null ? void 0 : we.message,
        hostUI: s
      }) : ue ? t.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "12px" } },
        Tn(t, {
          items: R.agents.map((G) => {
            const z = G.agent !== kt;
            return {
              id: G.agent,
              label: G.agent,
              value: G.actual_cost > 0 ? G.actual_cost : G.requests,
              valueLabel: `${mt(G.actual_cost)} (${xt(G.requests)} requisições)`,
              tone: z ? "accent" : "info"
            };
          }),
          ariaLabel: "Consumo agrupado por agente"
        }),
        t.createElement(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "6px" } },
          ...R.agents.map((G) => {
            const z = G.agent !== kt;
            return Et(t, {
              kind: "cost",
              label: G.agent,
              value: `${vt(G.tokens.total)} tokens, p50 ${Go(G.duration_ms.p50)}`,
              tone: z ? "ok" : "neutral"
            });
          })
        )
      ) : Ze(t, {
        title: "Agentes ainda não se identificam nas requisições",
        description: R.totals.unattributed_requests > 0 ? `${xt(R.totals.unattributed_requests)} requisições no período chegaram sem session_id "${la}<slug>". Assim que os agentes enviarem o cabeçalho de sessão, o custo por agente aparece aqui.` : `Nenhuma requisição identificada com session_id "${la}<slug>" neste período.`,
        hostUI: s
      })
    );
    return t.createElement(
      "div",
      {
        className: "nm-shell-body",
        "data-usage-tab": "true",
        "data-usage-period": i
      },
      t.createElement("style", { "data-usage-tab-css": "true" }, Vc),
      q,
      H,
      pe,
      t.createElement("div", { className: "ut-grid2" }, Se, ae),
      J,
      Q
    );
  };
}
const za = Object.freeze({
  ok: "#3dd68c",
  warn: "#fbbf24",
  danger: "#f87171",
  info: "#60a5fa"
}), Qo = `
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
  --nm-ok: var(--green-11, ${za.ok});
  --nm-ok-soft: var(--green-3, color-mix(in srgb, var(--nm-ok) 14%, transparent));
  --nm-ok-border: var(--green-7, color-mix(in srgb, var(--nm-ok) 38%, transparent));
  --nm-warn: var(--amber-11, ${za.warn});
  --nm-warn-soft: var(--amber-3, color-mix(in srgb, var(--nm-warn) 14%, transparent));
  --nm-warn-border: var(--amber-7, color-mix(in srgb, var(--nm-warn) 38%, transparent));
  --nm-danger: var(--red-11, ${za.danger});
  --nm-danger-soft: var(--red-3, color-mix(in srgb, var(--nm-danger) 14%, transparent));
  --nm-danger-border: var(--red-7, color-mix(in srgb, var(--nm-danger) 42%, transparent));
  --nm-info: var(--blue-11, ${za.info});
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
function rd() {
  try {
    const e = new URL(In), t = e.hostname.startsWith("api.") ? e.hostname : `api.${e.hostname}`;
    return `${e.protocol}//${t}`;
  } catch {
    return "https://api.nexusmind.digital";
  }
}
const Lt = rd(), Ue = `${Lt}/v1`, Gr = `${Lt}/v1beta`;
function Bt(e) {
  return `${e}_API_KEY`;
}
const sd = Object.freeze({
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
    baseUrl: Lt,
    piApi: "anthropic-messages",
    piBaseUrl: Lt,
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
    nativeBaseUrl: Gr,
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
}), id = Object.freeze({
  openai: "nexusmind_openai",
  anthropic: "nexusmind_anthropic",
  gemini: "nexusmind_gemini",
  antigravity: "nexusmind_antigravity",
  grok: "nexusmind_grok"
});
function Ua(e, t) {
  const a = String(e || "").trim().toLowerCase();
  if (a === "claude") return "anthropic";
  if (a === "xai") return "grok";
  if (a === "google" || a === "google-ai" || a === "vertex-gemini") return "gemini";
  if (a) return a;
  const n = String(t || "").trim().toLowerCase();
  return n.includes("antigravity") ? "antigravity" : n.includes("gemini") ? "gemini" : n.includes("claude") || n.includes("anthropic") ? "anthropic" : n.includes("grok") || n.includes("xai") ? "grok" : n.includes("openai") || n.includes("gpt") ? "openai" : "custom";
}
function Kr(e) {
  return String(e || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "group";
}
function Wr(e, t) {
  const a = Ua(e, t), n = sd[a];
  if (n) return n;
  const o = a === "custom" ? String(t || "").trim() || "Grupo" : a.charAt(0).toUpperCase() + a.slice(1), r = Kr(a === "custom" ? t || "custom" : a).toUpperCase();
  return {
    platformKey: a,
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
function ld(e, t) {
  const a = Ua(e.platform, e.name), n = id[a];
  if (n && !t.has(n))
    return t.add(n), n;
  const o = Kr(e.name || a), r = o.startsWith("nexusmind_") ? o : `nexusmind_${o}`;
  if (!t.has(r))
    return t.add(r), r;
  const l = `${r}_${e.id}`;
  return t.add(l), l;
}
function zd(e) {
  return typeof e != "number" || !Number.isFinite(e) || e <= 0 ? "1x" : `${Number(e.toFixed(2))}x`;
}
function cd(e) {
  const t = Array.isArray(e.keys) ? e.keys : [], a = e.rates && typeof e.rates == "object" ? e.rates : {}, n = e.localKeys && typeof e.localKeys == "object" ? e.localKeys : {}, o = /* @__PURE__ */ new Map();
  for (const c of Array.isArray(e.groups) ? e.groups : [])
    c && typeof c.id == "number" && o.set(c.id, c);
  for (const c of t)
    c != null && c.group && typeof c.group.id == "number" && !o.has(c.group.id) && o.set(c.group.id, c.group);
  const r = /* @__PURE__ */ new Map();
  for (const c of t)
    !c || typeof c.group_id != "number" || !(String(c.status || "active").toLowerCase() === "active") || r.has(c.group_id) || r.set(c.group_id, c);
  const l = {
    openai: 1,
    anthropic: 2,
    antigravity: 3,
    grok: 4,
    gemini: 5
  }, s = Array.from(o.values()).sort((c, m) => {
    const u = l[Ua(c.platform, c.name)] ?? 99, p = l[Ua(m.platform, m.name)] ?? 99;
    return u !== p ? u - p : String(c.name || "").localeCompare(String(m.name || ""));
  }), d = /* @__PURE__ */ new Set(), i = [];
  for (const c of s) {
    const m = ld(c, d), u = Wr(c.platform, c.name), p = r.get(c.id) || null, g = typeof n[m] == "string" ? n[m].trim() : "", b = (typeof (p == null ? void 0 : p.key) == "string" ? p.key.trim() : "") || g, h = !!(p || g), _ = String(c.status || "active").toLowerCase(), S = _ === "active", v = S && h;
    let A = null;
    S ? h || (A = "Sem chave ativa vinculada a este grupo") : A = `Grupo inativo na conta (${_})`;
    const C = a[String(c.id)], k = typeof C == "number" && Number.isFinite(C) && C > 0 ? C : typeof c.rate_multiplier == "number" && Number.isFinite(c.rate_multiplier) && c.rate_multiplier > 0 ? c.rate_multiplier : 1, x = String(c.name || u.label).trim() || u.label, y = x.toLowerCase().startsWith("nexusmind") ? x : `NexusMind ${x}`;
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
      status: _,
      hasActiveKey: h,
      enabled: v,
      disabledReason: A,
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
function Vr(e = {}) {
  return [
    { id: "nexusmind_openai", platform: "openai", name: "Saldo OpenAI" },
    { id: "nexusmind_anthropic", platform: "anthropic", name: "Saldo Claude" },
    { id: "nexusmind_antigravity", platform: "antigravity", name: "Antigravity-Saldo" },
    { id: "nexusmind_grok", platform: "grok", name: "Grok" },
    { id: "nexusmind_gemini", platform: "gemini", name: "Gemini-Saldo" }
  ].map((a) => {
    const n = Wr(a.platform, a.name), o = typeof e[a.id] == "string" ? e[a.id].trim() : "", r = !!o;
    return {
      id: a.id,
      groupId: null,
      platformKey: n.platformKey,
      platformLabel: n.label,
      groupName: a.name,
      displayName: `NexusMind ${a.name}`,
      description: `${a.name} (modo offline — sem conexão)`,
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
function Hr(e) {
  const t = {};
  for (const a of e)
    a != null && a.id && (t[a.id] = a);
  return t;
}
async function Jo(e, t) {
  var g;
  const a = await t.getToken(), n = gt(a, t.preferMcp);
  let o, r, l = null;
  if (n) {
    const f = Pt(e, {
      mcpUrl: t.mcpUrl,
      getToken: () => a,
      storage: t.storage,
      timeoutMs: t.timeoutMs,
      now: t.now ? () => t.now().getTime() : void 0
    }), [b, h] = await Promise.all([
      f.listGroups(),
      f.listApiKeys({ page: 1, page_size: 100 })
    ]);
    o = b, r = h;
  } else {
    const f = Vt(e, {
      baseUrl: t.baseUrl,
      getToken: () => a,
      storage: t.storage,
      timeoutMs: t.timeoutMs,
      now: t.now
    }), [b, h, _] = await Promise.all([
      f.listAvailableGroups(),
      f.listApiKeys({ page: 1, page_size: 100 }),
      f.getUserGroupRates()
    ]);
    o = b, r = h, l = _;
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
  const m = cd({
    groups: s,
    keys: d,
    rates: i,
    localKeys: t.localKeys
  }), u = o.status === "stale" || r.status === "stale";
  return {
    status: m.length === 0 ? "empty" : u ? "stale" : "live",
    data: m,
    fetched_at: o.fetched_at || r.fetched_at || (t.now ? t.now() : /* @__PURE__ */ new Date()).toISOString(),
    source: o.source !== "none" ? o.source : r.source,
    route: n ? "mcp:user_list_groups" : "/groups/available",
    ...o.error || r.error ? { error: o.error || r.error } : {}
  };
}
function dd(e) {
  const t = {};
  for (const a of e)
    a != null && a.id && (t[a.id] = {
      id: a.id,
      groupName: a.groupName,
      platform: a.platformKey,
      engine: a.engine,
      api_key_env: a.apiKeyEnv,
      base_url: a.baseUrl,
      ...a.nativeBaseUrl ? { native_base_url: a.nativeBaseUrl } : {},
      display_name: a.displayName,
      description: a.description,
      default_ctx: a.defaultCtx,
      default_out: a.defaultOut,
      default_model: a.defaultModel,
      pi_api: a.piApi,
      pi_baseUrl: a.piBaseUrl,
      rate_multiplier: a.rateMultiplier,
      enabled: a.enabled
    });
  return t;
}
const En = 40;
function ud(e) {
  var m;
  const t = Math.max(1, e.limit ?? En), a = e.usageByModel || {}, n = e.liveProbes || {}, o = At(), r = e.groups && Object.keys(e.groups).length > 0 ? e.groups : et(), l = {};
  for (const [u, p] of Object.entries(n))
    ((p == null ? void 0 : p.status) === "ok" || (p == null ? void 0 : p.status) === "error") && (l[u] = { status: p.status, latency: p.latency, errorMsg: p.errorMsg });
  const s = Nt({
    catalogModels: e.catalogModels || [],
    groups: r,
    usageByModel: a,
    usageSampleSize: e.usageSampleSize || 0,
    liveProbes: l,
    tier: "geral",
    avoidFree: !o.forceFree,
    policy: o
  }), d = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map();
  for (const u of s.models || [])
    u != null && u.model && (d.set(u.model, typeof u.score == "number" ? u.score : 0), i.set(u.model, typeof u.calls == "number" ? u.calls : 0));
  const c = {};
  for (const [u, p] of Object.entries(e.groupModelsMap)) {
    const g = Array.from(new Set((p || []).filter(Boolean))), f = (m = r[u]) == null ? void 0 : m.defaultModel, b = g.map((h) => {
      var y;
      const _ = h.toLowerCase(), S = l[h], v = i.get(h) ?? Number(((y = a[h]) == null ? void 0 : y.calls) || 0), A = Pn(h, "tier2_balanced"), C = d.get(h) ?? A.capability + A.tierMatch, k = _.includes(":free") || _.includes("-free") || _.endsWith("free");
      let x = C;
      return f && h === f && (x += 80), (S == null ? void 0 : S.status) === "ok" ? x += 200 : (S == null ? void 0 : S.status) === "error" && (x -= 150), v > 0 && (x += Math.min(60, Math.log10(v + 1) * 20)), k && !o.forceFree && (x -= 40), { mid: h, priority: x, calls: v };
    });
    b.sort((h, _) => _.priority !== h.priority ? _.priority - h.priority : _.calls !== h.calls ? _.calls - h.calls : h.mid.localeCompare(_.mid)), c[u] = b.slice(0, t).map((h) => h.mid);
  }
  return c;
}
const Ld = `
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
`, Rt = {
  // Official Brand Logos
  openai: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...e },
    e.h("path", {
      d: "M22.28 12.06a5.53 5.53 0 0 0-.47-2.92 5.58 5.58 0 0 0-3.32-2.88 5.6 5.6 0 0 0-1.63-.24 5.57 5.57 0 0 0-4.04 1.76l-.42.48-1.78-1.03a5.57 5.57 0 0 0-5.74.52 5.57 5.57 0 0 0-2.3 4.88 5.54 5.54 0 0 0 .46 2.92 5.57 5.57 0 0 0 3.32 2.88c.52.16 1.07.24 1.63.24a5.58 5.58 0 0 0 4.04-1.76l.42-.48 1.78 1.03a5.57 5.57 0 0 0 5.74-.52 5.58 5.58 0 0 0 2.3-4.89zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"
    })
  ),
  claude: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...e },
    e.h("path", {
      d: "M13.5 2h-3l-.8 7.2L3.5 6 2 8.6l6.6 3.4L2 15.4 3.5 18l6.2-3.2.8 7.2h3l.8-7.2 6.2 3.2 1.5-2.6-6.6-3.4 6.6-3.4-1.5-2.6-6.2 3.2-.8-7.2z"
    })
  ),
  gemini: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...e },
    e.h("path", {
      d: "M12 2C12 7.52 7.52 12 2 12c5.48 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z"
    })
  ),
  grok: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...e },
    e.h("path", {
      d: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
    })
  ),
  generic: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 18, height: 18, ...e },
    e.h("polygon", { points: "12 2 2 7 12 12 22 7 12 2" }),
    e.h("polyline", { points: "2 17 12 22 22 17" }),
    e.h("polyline", { points: "2 12 12 17 22 12" })
  ),
  // Minimalist Functional Icons (Buzz UI Standard)
  dashboard: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...e },
    e.h("rect", { x: 3, y: 3, width: 7, height: 7, rx: 1 }),
    e.h("rect", { x: 14, y: 3, width: 7, height: 7, rx: 1 }),
    e.h("rect", { x: 14, y: 14, width: 7, height: 7, rx: 1 }),
    e.h("rect", { x: 3, y: 14, width: 7, height: 7, rx: 1 })
  ),
  sync: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...e },
    e.h("path", { d: "M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" })
  ),
  pull: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...e },
    e.h("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }),
    e.h("polyline", { points: "7 10 12 15 17 10" }),
    e.h("line", { x1: 12, y1: 15, x2: 12, y2: 3 })
  ),
  search: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...e },
    e.h("circle", { cx: 11, cy: 11, r: 8 }),
    e.h("line", { x1: 21, y1: 21, x2: 16.65, y2: 16.65 })
  ),
  check: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...e },
    e.h("polyline", { points: "20 6 9 17 4 12" })
  ),
  cross: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...e },
    e.h("line", { x1: 18, y1: 6, x2: 6, y2: 18 }),
    e.h("line", { x1: 6, y1: 6, x2: 18, y2: 18 })
  ),
  chevronLeft: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...e },
    e.h("polyline", { points: "15 18 9 12 15 6" })
  ),
  chevronRight: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...e },
    e.h("polyline", { points: "9 18 15 12 9 6" })
  ),
  external: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...e },
    e.h("path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" }),
    e.h("polyline", { points: "15 3 21 3 21 9" }),
    e.h("line", { x1: 10, y1: 14, x2: 21, y2: 3 })
  ),
  copy: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...e },
    e.h("rect", { x: 9, y: 9, width: 13, height: 13, rx: 2, ry: 2 }),
    e.h("path", { d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" })
  ),
  plug: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...e },
    e.h("path", { d: "M12 2v6m0 8v6M5 9h14M7 9v4a5 5 0 0 0 10 0V9" })
  ),
  shield: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...e },
    e.h("path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" })
  ),
  pulse: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...e },
    e.h("polyline", { points: "22 12 18 12 15 21 9 3 6 12 2 12" })
  ),
  wallet: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...e },
    e.h("rect", { x: 2, y: 4, width: 20, height: 16, rx: 2 }),
    e.h("line", { x1: 2, y1: 10, x2: 22, y2: 10 })
  ),
  sparkles: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...e },
    e.h("path", { d: "m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" })
  ),
  user: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 15, height: 15, ...e },
    e.h("path", { d: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" }),
    e.h("circle", { cx: 12, cy: 7, r: 4 })
  ),
  filter: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...e },
    e.h("polygon", { points: "22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" })
  ),
  power: (e = {}) => e.h(
    "svg",
    { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...e },
    e.h("path", { d: "M18.36 6.64a9 9 0 1 1-12.73 0" }),
    e.h("line", { x1: 12, y1: 2, x2: 12, y2: 12 })
  )
}, Pd = ["react", "pages", "settingsCards", "host", "agents", "decisions", "navigation", "notifications", "shortcuts", "relay"], md = "data:image/svg+xml;base64," + btoa(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V6l14 12V6"/><circle cx="5" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>'
), Dn = {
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
}, Qr = [
  "/Users/heltonfraga/.buzz/.pi/auth.json",
  "~/.buzz/.pi/auth.json",
  "/Users/heltonfraga/.buzz/.pi/agent/auth.json",
  "~/.buzz/.pi/agent/auth.json"
];
let st = null;
async function Ct(e, t) {
  var a, n, o;
  if (!t) return "";
  if (typeof ((a = e == null ? void 0 : e.host) == null ? void 0 : a.readFile) == "function")
    for (const r of Qr)
      try {
        const l = await e.host.readFile(r);
        if (!l) continue;
        const s = typeof l == "string" ? l : new TextDecoder().decode(l), d = JSON.parse(s), i = d == null ? void 0 : d[t], c = i && typeof i.key == "string" ? i.key : "";
        if (c) return c;
      } catch {
      }
  if (typeof ((n = e == null ? void 0 : e.host) == null ? void 0 : n.spawn) == "function")
    try {
      const r = Date.now();
      if (!st || r - st.ts > 6e4) {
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
        await (await e.host.spawn("python", {
          args: [d],
          onStdout: (u) => {
            i += u;
          }
        })).exited;
        const m = i.trim() ? JSON.parse(i.trim()) : null;
        m && typeof m == "object" && (st = { ts: r, data: m });
      }
      const l = (o = st == null ? void 0 : st.data) == null ? void 0 : o[t], s = l && typeof l.key == "string" ? l.key : "";
      if (s) return s;
    } catch {
    }
  return "";
}
let ua = Vr();
function pd() {
  return ua;
}
function et() {
  return Hr(ua);
}
function fd(e) {
  if (!(!Array.isArray(e) || e.length === 0)) {
    ua = e;
    for (const t of e) {
      const a = Dn[t.id];
      a && t.defaultKey && (a.defaultKey = t.defaultKey);
    }
  }
}
async function Fa(e) {
  var a, n;
  const t = {};
  if (typeof ((a = e == null ? void 0 : e.host) == null ? void 0 : a.readFile) == "function")
    for (const o of Qr)
      try {
        const r = await e.host.readFile(o);
        if (!r) continue;
        const l = typeof r == "string" ? r : new TextDecoder().decode(r), s = JSON.parse(l);
        if (s && typeof s == "object")
          for (const [d, i] of Object.entries(s)) {
            const c = i && typeof i.key == "string" ? i.key : "";
            c && !t[d] && (t[d] = c);
          }
      } catch {
      }
  if (Object.keys(t).length === 0 && typeof ((n = e == null ? void 0 : e.host) == null ? void 0 : n.spawn) == "function")
    try {
      if (await Ct(e, "nexusmind_openai"), st != null && st.data)
        for (const [o, r] of Object.entries(st.data)) {
          const l = r && typeof r.key == "string" ? r.key : "";
          l && !t[o] && (t[o] = l);
        }
    } catch {
    }
  return t;
}
async function gd(e) {
  const t = await Fa(e).catch(() => ({}));
  for (const a of Object.values(Dn))
    try {
      a.defaultKey = t[a.id] || await Ct(e, a.id);
    } catch {
    }
  ua = ua.map((a) => {
    const n = t[a.id] || a.defaultKey;
    return n && n !== a.defaultKey ? { ...a, defaultKey: n, hasActiveKey: !0, enabled: !0, disabledReason: null } : a;
  });
}
const yd = /* @__PURE__ */ new Set([
  "claude-fable-5-2",
  "claude-haiku-4-5-20251001",
  "claude-haiku-5-5",
  "claude-mythos-5-2",
  "claude-opus-4-5-20251101",
  "claude-opus-5",
  "claude-sonnet-4-5-20250929",
  "claude-sonnet-5"
]), hd = /* @__PURE__ */ new Set([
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
function bt(e, t) {
  if (!e) return [];
  if (Array.isArray(e.groups) && e.groups.length > 0) return e.groups;
  const a = typeof e == "string" ? e : e.id || "", n = a.toLowerCase();
  if (!n) return [];
  const o = t || et(), r = [];
  if (n.includes("grok") && r.push("nexusmind_grok"), n.includes("gemini")) {
    const l = Object.values(o).find(
      (s) => (s == null ? void 0 : s.platformKey) === "gemini" || (s == null ? void 0 : s.id) === "nexusmind_gemini"
    );
    l && !r.includes(l.id) && r.push(l.id), r.includes("nexusmind_antigravity") || r.push("nexusmind_antigravity");
  }
  return (n.includes("antigravity") || n.includes("tab_flash") || n.includes("gpt-oss") || n.includes("imagen")) && (r.includes("nexusmind_antigravity") || r.push("nexusmind_antigravity")), n.includes("claude") && (hd.has(a) || n.includes("thinking") || n.includes("-high") || n.includes("-low") || n.includes("-medium") ? r.includes("nexusmind_antigravity") || r.push("nexusmind_antigravity") : yd.has(a) || n.includes("2025") || n.includes("mythos") ? r.includes("nexusmind_anthropic") || r.push("nexusmind_anthropic") : (r.includes("nexusmind_anthropic") || r.push("nexusmind_anthropic"), r.includes("nexusmind_antigravity") || r.push("nexusmind_antigravity"))), (n.includes("mistral") || n.includes("stepfun") || n.includes("nvidia") || n.includes("gemma") || n.includes("nemotron") || n.includes("glimmer") || n.includes("poolside") || n.includes("luna") || n.includes("gpt-6") || n.includes("ising") || n.includes("riva") || n.includes("muse") || n.includes("laguna")) && (r.includes("nexusmind_openai") || r.push("nexusmind_openai")), r.length === 0 && r.push("nexusmind_openai"), r;
}
const Fd = [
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
    url: Gr,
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
function Id(e) {
  var p, g, f;
  const t = e.react, a = t.createElement;
  gd(e);
  function n({ isSettingsCard: b = !1 }) {
    const [h, _] = t.useState(() => {
      try {
        return localStorage.removeItem("nexusmind_mcp_token"), localStorage.getItem("nexusmind_connected") === "false" ? "" : "connected";
      } catch {
        return "connected";
      }
    }), [S, v] = t.useState(() => {
      try {
        return localStorage.getItem("nexusmind_connected") !== "false";
      } catch {
        return !0;
      }
    }), [A, C] = t.useState(
      () => ro("/user/profile", "user_profile")
    ), [k, x] = t.useState(
      () => ro("/usage/dashboard/stats", "dashboard_stats")
    ), [y, N] = t.useState(null), w = A.data;
    k.data;
    const [T, O] = t.useState(!1), [D, R] = t.useState(""), [I, $] = t.useState(""), [L, ee] = t.useState(() => {
      try {
        const B = localStorage.getItem("nexusmind_cached_models");
        return B ? JSON.parse(B) : [];
      } catch {
        return [];
      }
    }), [q, j] = t.useState(() => {
      try {
        const B = localStorage.getItem("nexusmind_disabled_models");
        return B ? JSON.parse(B) : [];
      } catch {
        return [];
      }
    }), [H, P] = t.useState({}), [ge, he] = t.useState({}), [pe, Se] = t.useState(Xl), [F, J] = t.useState(null), W = t.useMemo(() => Er(e), [e]), ae = t.useMemo(() => Uc(), []), [K, ue] = t.useState(!1), [Q, fe] = t.useState(() => Mt()), [E, le] = t.useState(() => Ta()), [ye, Le] = t.useState(() => ft()), [ze, te] = t.useState(() => jt()), [U, be] = t.useState(() => ia()), [we, G] = t.useState({}), [z, re] = t.useState(0), [M, Y] = t.useState({});
    t.useRef(/* @__PURE__ */ new Set());
    const ne = t.useMemo(
      () => Ql(e),
      []
    ), X = t.useMemo(
      () => zl(e),
      []
    ), [se, xe] = t.useState(() => ({
      status: "empty",
      data: pd(),
      fetched_at: null,
      source: "none",
      route: "/groups/available"
    })), ke = t.useMemo(
      () => Array.isArray(se.data) && se.data.length > 0 ? se.data : Vr(),
      [se.data]
    ), ce = t.useMemo(() => Hr(ke), [ke]), Ce = t.useMemo(() => ke.some((B) => B.isOfflineFallback), [ke]), Be = t.useMemo(
      () => ii(e, ce),
      [ce]
    ), Ke = t.useMemo(
      () => ul(e),
      []
    ), Va = t.useMemo(
      () => Xi(e, ce),
      [ce]
    ), Ht = t.useMemo(
      () => il(e, ce),
      [ce]
    ), Jr = t.useMemo(
      () => Wc(t),
      []
    ), Xr = t.useMemo(
      () => Tl(e),
      []
    ), Yr = t.useMemo(
      () => od(e),
      []
    ), Zr = t.useMemo(
      () => Pc(e),
      []
    );
    t.useEffect(() => {
      S && Ia(e).then((B) => {
        if (B && typeof B == "object") {
          const Z = Object.keys(B.open_circuits || {}).length + Object.keys(B.open_provider_circuits || {}).length;
          J({
            ok: !!B.online,
            status: B.online ? "online" : "offline",
            openCircuits: Z
          });
        }
      }).catch(() => {
      });
    }, [S]), t.useEffect(() => {
      wt(e).then((B) => {
        G(B.byModel), re(B.sampleSize);
      }).catch(() => {
      });
    }, [L.length]), t.useEffect(() => {
      if (!S || pe !== "agents") return;
      let B = !1;
      return (async () => {
        const Z = h && h !== "connected" ? h : await ta(e).catch(() => null) || "";
        if (!Z || B) return;
        const V = await Wi(e, { token: Z });
        !B && V && typeof V == "object" && Y(V);
      })().catch(() => {
      }), () => {
        B = !0;
      };
    }, [S, h, pe]);
    const Qt = t.useMemo(() => Nt({
      catalogModels: L,
      groups: ce,
      usageByModel: we,
      usageSampleSize: z,
      liveProbes: H,
      disabledModels: q,
      tier: "geral",
      policy: At(),
      vipPolicy: Q,
      qualityBench: ze,
      quarantines: ye
    }), [L, ce, we, z, H, q, Q, ze, ye]), fa = (B) => {
      fe(B), ka(e, B, q);
    };
    t.useEffect(() => {
      ka(e, Q, q);
    }, [q]);
    const qn = (B, Z) => {
      const V = gn(Q, B, Z);
      if (fa(V), Z !== "blocked" && q.includes(B)) {
        const ie = q.filter((de) => de !== B);
        j(ie);
        try {
          localStorage.setItem("nexusmind_disabled_models", JSON.stringify(ie));
        } catch {
        }
      }
      Me({
        type: "info",
        text: Z === "vip" ? `${B} travado como VIP (exclusivo Iris e Conselho).` : Z === "blocked" ? `${B} bloqueado para roteamento automático.` : `${B} liberado no pool Auto dos agentes.`
      });
    }, Un = () => {
      const B = nr(Q, L);
      fa(B), Me({
        type: "success",
        text: "Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + frontier reservados para Iris e Conselho."
      });
    }, es = (B) => {
      const Z = yn(Q, B);
      fa(Z);
    }, ts = async (B, Z, V = "manual") => {
      const ie = await Pa(e, ce, {
        agentKeyOrName: B,
        errorText: Z,
        trigger: V,
        rankingSnapshot: Qt,
        vipPolicy: Q,
        qualityBench: ze,
        disabledModels: q,
        wakeAfter: E.wakeOnFailover,
        notify: E.notifyOnFailover
      });
      Le(ft()), be(ia()), Me({
        type: ie.applied ? "success" : "error",
        text: ie.applied ? `Failover: ${ie.agentName} (${ie.fromModel || "anterior"} → ${ie.toModel})` : ie.note || `Não foi possível trocar ${ie.agentName}.`
      });
    };
    t.useEffect(() => {
      const B = (Z) => {
        const V = Z == null ? void 0 : Z.detail;
        Le(ft()), be(ia()), V != null && V.applied && (V != null && V.agentName) && Me({
          type: "success",
          text: `Autopiloto: ${V.agentName} (${V.fromModel || "anterior"} → ${V.toModel})`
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
    const as = t.useMemo(() => {
      var B, Z;
      try {
        const V = ((Z = (B = e == null ? void 0 : e.agents) == null ? void 0 : B.snapshot) == null ? void 0 : Z.call(B)) || {}, ie = /* @__PURE__ */ new Set();
        for (const de of [V.agents, V.running])
          if (Array.isArray(de))
            for (const me of de) me != null && me.key && ie.add(String(me.key));
        return ie.size;
      } catch {
        return 0;
      }
    }, [pe, L.length]), [at, vd] = t.useState("all"), [Jt, bd] = t.useState("all"), [jn, xd] = t.useState(!1), [Gn, kd] = t.useState(!1), [Ha, _d] = t.useState(""), [Xt, Sd] = t.useState(15), [ga, ns] = t.useState(1), [Qa, Kn] = t.useState(!1), [ya, Wn] = t.useState(!1), [ha, Me] = t.useState(null), [wd, os] = t.useState(() => {
      try {
        return localStorage.getItem("nexusmind_last_sync_time") || "";
      } catch {
        return "";
      }
    }), [Cd, Md] = t.useState(null), va = async (B) => {
      var me, Ee, $e, Pe;
      let Z = B.trim();
      if (!Z || Z === "connected") return;
      const V = pt(e), ie = await Fa(e).catch(() => ({})), de = async (Ae) => {
        if (gt(Ae)) {
          const Ge = Pt(e, {
            getToken: async () => await V.getAccessToken() || Ae,
            sessionManager: V,
            userAgent: "BuzzDesktop/2.3"
          }), [Zt, Ya, xa] = await Promise.all([
            Ge.getProfile(),
            Ge.getDashboard(),
            Jo(e, {
              getToken: async () => await V.getAccessToken() || Ae,
              localKeys: ie,
              preferMcp: !0
            })
          ]);
          return { profRes: Zt, dashRes: Ya, groupsRes: xa };
        }
        const Ie = Vt(e, {
          getToken: () => Ae,
          userAgent: "BuzzDesktop/2.3"
        }), [ve, Te, Oe] = await Promise.all([
          Ie.getUserProfile(),
          Ie.getDashboardStats(),
          Jo(e, {
            getToken: () => Ae,
            localKeys: ie
          })
        ]);
        return { profRes: ve, dashRes: Te, groupsRes: Oe };
      };
      try {
        let { profRes: Ae, dashRes: Ie, groupsRes: ve } = await de(Z);
        if (gt(Z)) {
          const Te = await V.getAccessToken().catch(() => null);
          Te && Te !== Z && _(Te);
        } else if (((me = Ae.error) == null ? void 0 : me.http_status) === 401 || ((Ee = Ie.error) == null ? void 0 : Ee.http_status) === 401 || (($e = ve.error) == null ? void 0 : $e.http_status) === 401) {
          const Oe = await m(!0).catch(() => null);
          if (Oe && Oe !== Z) {
            Z = Oe, _(Oe);
            const Ge = await de(Z);
            Ae = Ge.profRes, Ie = Ge.dashRes, ve = Ge.groupsRes;
          }
        }
        if (C(Ae), x(Ie), xe(ve), Array.isArray(ve.data) && ve.data.length > 0 && fd(ve.data), Ae.status === "live" && Ae.data) {
          const Te = {
            ...typeof Ae.data.id == "number" ? { id: Ae.data.id } : {},
            ...Ae.data.username ? { username: Ae.data.username } : {},
            ...Ae.data.email ? { email: Ae.data.email } : {}
          };
          (Te.username || Te.email || Te.id !== void 0) && (N((Oe) => ({ ...Oe || {}, ...Te })), V.saveAccountIdentity(Ae.data).catch(() => {
          }));
        }
        if (V.getState().expired && Me({
          type: "error",
          text: Tt
        }), Ie.status === "live" && Ie.data)
          try {
            (Pe = e.host) != null && Pe.writeFile && e.host.writeFile(
              "~/.buzz/.scratch/nm_dashboard_live.json",
              JSON.stringify(
                {
                  fetched_at: Ie.fetched_at || (/* @__PURE__ */ new Date()).toISOString(),
                  ...Ie.data
                },
                null,
                2
              )
            );
          } catch {
          }
      } catch (Ae) {
        const Ie = Ae != null && Ae.message ? String(Ae.message) : "falha inesperada ao consultar telemetria";
        C(
          (ve) => ve.data && ve.fetched_at ? { ...ve, status: "stale", error: { http_status: null, message: Ie } } : { status: "error", data: null, fetched_at: null, source: "none", route: "/user/profile", error: { http_status: null, message: Ie } }
        ), x(
          (ve) => ve.data && ve.fetched_at ? { ...ve, status: "stale", error: { http_status: null, message: Ie } } : { status: "error", data: null, fetched_at: null, source: "none", route: "/usage/dashboard/stats", error: { http_status: null, message: Ie } }
        );
      }
    };
    t.useEffect(() => {
      if (!S) return;
      L.length === 0 && ba();
      const B = pt(e);
      let Z = !1;
      return (async () => {
        const V = await B.getSavedAccount().catch(() => null);
        !Z && V && N(V);
        const ie = await B.getAccessTokenResult().catch(() => null);
        if (Z) return;
        if (ie != null && ie.account && N(ie.account), ie != null && ie.expired) {
          Me({ type: "error", text: Tt });
          return;
        }
        const de = (ie == null ? void 0 : ie.token) || (h && h !== "connected" ? h : null);
        de && (_(de), va(de));
      })().catch(() => {
      }), () => {
        Z = !0;
      };
    }, [S]);
    const rs = async () => {
      O(!0), Me({
        type: "info",
        text: "Iniciando processo de autorização PKCE seguro..."
      });
      try {
        e.host && e.host.spawn && (await e.host.spawn("python", {
          args: [`
import os, sys, subprocess
script_path = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/mcp_auth.py")
subprocess.run([sys.executable, script_path])
`],
          onStdout: (V) => {
            const ie = V.split(`
`);
            for (const de of ie)
              if (de.trim())
                try {
                  const me = JSON.parse(de.trim());
                  me.type === "auth_url_ready" && me.auth_url ? (R(me.auth_url), Me({
                    type: "info",
                    text: "Navegador aberto! Complete o login no NexusMind para conectar."
                  })) : me.type === "authorized" && me.token && (_(me.token), pt(e).syncAuthorizedSession({
                    access_token: me.token,
                    source: "oauth_pkce"
                  }), localStorage.setItem("nexusmind_connected", "true"), v(!0), O(!1), Me({
                    type: "success",
                    text: "Autenticação NexusMind concluída com sucesso! Cockpit conectado."
                  }), va(me.token));
                } catch {
                }
          }
        })).exited.then(async (V) => {
          if (O(!1), V === 0)
            try {
              const ie = pt(e);
              ie.reset();
              const de = await ie.getAccessTokenResult();
              if (de.account && N(de.account), de.token) {
                _(de.token);
                try {
                  localStorage.removeItem("nexusmind_mcp_token");
                } catch {
                }
                localStorage.setItem("nexusmind_connected", "true"), v(!0), va(de.token);
              }
            } catch {
            }
        });
      } catch (B) {
        O(!1), Me({
          type: "error",
          text: `Falha ao iniciar autenticação: ${B.message}`
        });
      }
    }, ss = async () => {
      const B = D || "https://nexusmind.digital/oauth/mcp/authorize";
      if (/^https?:\/\//i.test(B))
        try {
          e.host && e.host.spawn && await e.host.spawn("open", { args: [B] });
        } catch {
          window.open(B, "_blank");
        }
    }, is = async () => {
      const B = D || "https://nexusmind.digital/oauth/mcp/authorize";
      try {
        await navigator.clipboard.writeText(B), Me({
          type: "success",
          text: "Link copiado para a área de transferência!"
        });
      } catch {
        Me({
          type: "info",
          text: `Copie manualmente: ${B}`
        });
      }
    }, ls = async () => {
      const B = I.trim();
      if (!B) {
        Me({
          type: "error",
          text: "Por favor, insira sua API Key ou Token NexusMind."
        });
        return;
      }
      _(B), await pt(e).syncAuthorizedSession({
        access_token: B,
        source: "manual_key"
      }), localStorage.setItem("nexusmind_connected", "true"), v(!0), va(B), Me({
        type: "success",
        text: "Chave vinculada com sucesso e salva em sessão privada (0600)! Cockpit conectado."
      }), L.length === 0 && ba();
    }, cs = () => {
      bi(e), _(""), N(null), v(!1);
      try {
        localStorage.setItem("nexusmind_connected", "false"), localStorage.removeItem("nexusmind_mcp_token");
      } catch {
      }
      Me({
        type: "info",
        text: "Desconectado do NexusMind Gateway."
      });
    }, ba = async () => {
      Kn(!0);
      const B = await Fa(e).catch(() => ({})), Z = [];
      for (const V of ke) {
        const ie = V.defaultKey || B[V.id] || await Ct(e, V.id);
        ie && Z.push({
          gid: V.id,
          key: ie,
          baseUrl: `${Ue}/models`
        });
      }
      Me({
        type: "info",
        text: `Consultando catálogo de modelos em tempo real nos ${Z.length} grupos ativos da conta...`
      });
      try {
        const V = /* @__PURE__ */ new Map(), ie = Z.map(async ({ gid: me, key: Ee, baseUrl: $e }) => {
          try {
            const Pe = await e.host.request({
              url: $e,
              method: "GET",
              headers: {
                Authorization: `Bearer ${Ee}`,
                "User-Agent": "BuzzDesktop/2.3"
              },
              timeoutMs: 14e3
            });
            if (Pe.status === 200) {
              const Ie = JSON.parse(Pe.body).data || [];
              for (const ve of Ie) {
                const Te = ve.id;
                if (Te)
                  if (!V.has(Te))
                    V.set(Te, {
                      ...ve,
                      groups: [me],
                      primaryGroup: me
                    });
                  else {
                    const Oe = V.get(Te);
                    Oe.groups.includes(me) || Oe.groups.push(me);
                  }
              }
            }
          } catch (Pe) {
            console.warn(`Erro ao puxar grupo ${me}:`, Pe);
          }
        });
        await Promise.all(ie);
        const de = Array.from(V.values()).sort(
          (me, Ee) => (me.id || "").localeCompare(Ee.id || "")
        );
        if (de.length > 0)
          ee(de), localStorage.setItem("nexusmind_cached_models", JSON.stringify(de)), Me({
            type: "success",
            text: `${de.length} modelos recuperados dos ${Z.length} grupos ativos da conta com sucesso!`
          });
        else
          throw new Error("Nenhum modelo foi retornado pelos provedores ativos.");
      } catch (V) {
        Me({
          type: "error",
          text: `Erro ao buscar modelos do NexusMind: ${V.message}`
        });
      } finally {
        Kn(!1);
      }
    }, Vn = (B) => {
      var ie, de;
      if (at !== "all" && at in ce && B.includes(at))
        return at;
      const Z = B.find((me) => {
        var Ee;
        return (Ee = ce[me]) == null ? void 0 : Ee.enabled;
      });
      if (Z) return Z;
      const V = B.find((me) => me in ce);
      return V || ((ie = ke.find((me) => me.enabled)) == null ? void 0 : ie.id) || ((de = ke[0]) == null ? void 0 : de.id) || "nexusmind_openai";
    }, Ja = async (B) => {
      var Ie;
      if (Fn(B)) {
        P((Te) => ({
          ...Te,
          [B]: { status: "testing" }
        }));
        const ve = await Zo(e, B);
        ve.ok ? P((Te) => ({
          ...Te,
          [B]: { status: "ok", latency: ve.latencyMs }
        })) : P((Te) => ({
          ...Te,
          [B]: {
            status: "error",
            errorMsg: ve.error || `HTTP ${ve.status || "ERR"}`,
            latency: ve.latencyMs
          }
        }));
        return;
      }
      const Z = L.find((ve) => ve.id === B), V = bt(Z || B, ce), ie = Vn(V), de = ce[ie], me = (de == null ? void 0 : de.defaultKey) || await Ct(e, ie), Ee = (de == null ? void 0 : de.platformKey) === "anthropic" || ie === "nexusmind_anthropic", $e = Ee ? `${Lt}/v1/messages` : `${Ue}/chat/completions`, Pe = Ee ? {
        "x-api-key": me,
        Authorization: `Bearer ${me}`,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
        "User-Agent": "BuzzDesktop/2.3"
      } : {
        Authorization: `Bearer ${me}`,
        "Content-Type": "application/json",
        "User-Agent": "BuzzDesktop/2.3"
      };
      P((ve) => ({
        ...ve,
        [B]: { status: "testing" }
      }));
      const Ae = Date.now();
      try {
        const ve = await e.host.request({
          url: $e,
          method: "POST",
          headers: Pe,
          body: JSON.stringify({
            model: B,
            messages: [{ role: "user", content: "oi" }],
            max_tokens: Ee ? 16 : 5
          }),
          timeoutMs: 14e3
        }), Te = Date.now() - Ae;
        if (ve.status === 200)
          P((Oe) => ({
            ...Oe,
            [B]: { status: "ok", latency: Te }
          }));
        else {
          let Oe = `Status ${ve.status}`;
          try {
            const Ge = JSON.parse(ve.body), Zt = ((Ie = Ge.error) == null ? void 0 : Ie.message) || Ge.message;
            Zt && (Oe = `HTTP ${ve.status}: ${Zt}`);
          } catch {
          }
          P((Ge) => ({
            ...Ge,
            [B]: { status: "error", errorMsg: Oe, latency: Te }
          }));
        }
      } catch (ve) {
        const Te = Date.now() - Ae;
        P((Oe) => ({
          ...Oe,
          [B]: { status: "error", errorMsg: ve.message, latency: Te }
        }));
      }
    }, Hn = async (B) => {
      const Z = L.find((me) => me.id === B), V = bt(Z || B, ce), ie = Vn(V);
      he((me) => ({
        ...me,
        [B]: { status: "testing" }
      }));
      const de = await As(e, B, ie);
      if (de.ok && de.evalApproved) {
        he((Ee) => ({
          ...Ee,
          [B]: {
            status: "approved",
            score: de.evalScore,
            latencyMs: de.latencyMs,
            qualifiedTiers: de.qualifiedTiers,
            error: null
          }
        })), P((Ee) => ({
          ...Ee,
          [B]: { status: "ok", latency: de.latencyMs ?? void 0 }
        }));
        const me = de.qualifiedTiers.length > 0 ? ` Entrou nos Tiers: ${de.qualifiedTiers.join(", ")}.` : " Aprovado no catálogo de Tiers (pronto para uso no Roteador Local).";
        Me({
          type: "success",
          text: `${B} qualificado com ${de.evalScore} pts (${de.latencyMs ?? "-"}ms).${me}`
        });
      } else {
        const me = de.error || (de.online ? de.toolCallOk ? `score ${de.evalScore} < 70` : "falhou em tool-calling/schema" : "offline");
        he((Ee) => ({
          ...Ee,
          [B]: {
            status: "rejected",
            score: de.evalScore,
            latencyMs: de.latencyMs,
            qualifiedTiers: [],
            error: me
          }
        })), de.online || P((Ee) => ({
          ...Ee,
          [B]: { status: "error", errorMsg: me, latency: de.latencyMs ?? void 0 }
        })), Me({
          type: "error",
          text: `${B} não qualificado para Tier: ${me}.`
        });
      }
    }, ds = async (B) => {
      const Z = Array.isArray(B) ? B.filter((V) => V && !q.includes(V)) : Jn.filter((V) => !q.includes(V.id)).map((V) => V.id);
      if (Z.length !== 0) {
        Me({
          type: "info",
          text: `Rodando teste de qualificação de Tier (Tool-Calling + Schema) em ${Z.length} modelo(s) visíveis...`
        });
        for (const V of Z)
          await Hn(V);
        Me({
          type: "success",
          text: `Qualificação concluída para os ${Z.length} modelos visíveis. Escadas de Tier atualizadas.`
        });
      }
    }, us = async (B) => {
      const Z = Array.isArray(B) ? B.filter((V) => V && !q.includes(V)) : Jn.filter((V) => !q.includes(V.id)).map((V) => V.id);
      if (Z.length !== 0) {
        Me({
          type: "info",
          text: `Executando healthcheck em lote para ${Z.length} modelos visíveis...`
        });
        for (const V of Z)
          await Ja(V);
        Me({
          type: "success",
          text: "Healthcheck concluído para os modelos visíveis."
        });
      }
    }, ms = () => {
      const B = Object.entries(H).filter(([V, ie]) => ie.status === "error").map(([V]) => V);
      if (B.length === 0) {
        Me({
          type: "info",
          text: "Nenhum modelo com erro identificado nos testes recentes."
        });
        return;
      }
      const Z = Array.from(/* @__PURE__ */ new Set([...q, ...B]));
      j(Z), localStorage.setItem("nexusmind_disabled_models", JSON.stringify(Z)), Me({
        type: "success",
        text: `${B.length} modelo(s) indisponível(is) foram desativados do catálogo local.`
      });
    }, ps = (B) => {
      let Z;
      q.includes(B) ? Z = q.filter((V) => V !== B) : Z = [...q, B], j(Z), localStorage.setItem("nexusmind_disabled_models", JSON.stringify(Z));
    }, fs = (B) => {
      const Z = new Set(
        Array.isArray(B) ? B.filter(Boolean) : Yt.map((ie) => ie.id)
      );
      if (Z.size === 0) return;
      const V = q.filter((ie) => !Z.has(ie));
      j(V), localStorage.setItem("nexusmind_disabled_models", JSON.stringify(V)), Me({ type: "success", text: `${Z.size} modelo(s) filtrado(s) ativados em massa.` });
    }, gs = (B) => {
      const Z = (Array.isArray(B) ? B : Yt.map((ie) => ie.id)).filter(Boolean);
      if (Z.length === 0) return;
      const V = Array.from(/* @__PURE__ */ new Set([...q, ...Z]));
      j(V), localStorage.setItem("nexusmind_disabled_models", JSON.stringify(V)), Me({ type: "info", text: `${Z.length} modelo(s) filtrado(s) desativados em massa.` });
    }, ys = () => {
      const B = L.map((V) => V.id).filter((V) => {
        const ie = String(V || "").toLowerCase();
        return ie.includes(":free") || ie.includes("-free") || ie.endsWith("free");
      });
      if (B.length === 0) return;
      const Z = Array.from(/* @__PURE__ */ new Set([...q, ...B]));
      j(Z), localStorage.setItem("nexusmind_disabled_models", JSON.stringify(Z)), Me({ type: "info", text: `${B.length} modelo(s) :free desativados em massa.` });
    }, Qn = async () => {
      var B, Z, V, ie;
      Wn(!0), Me({
        type: "info",
        text: "Sincronizando grupos dinâmicos e modelos validados com Goose e Pi..."
      });
      try {
        const de = await Fa(e).catch(() => ({})), me = Object.values(dd(ke)), Ee = {};
        for (const _e of ke)
          Ee[_e.id] = _e.defaultKey || de[_e.id] || await Ct(e, _e.id);
        Ee.nexusmind_openai && !me.some((_e) => _e.id === "nexusmind_responses") && (me.push({
          id: "nexusmind_responses",
          groupName: "NexusMind Responses",
          engine: "openai",
          api_key_env: "OPENAI_API_KEY",
          base_url: `${Lt}/responses`,
          display_name: "NexusMind Responses",
          description: "OpenAI Responses API e WebSocket streaming via NexusMind",
          default_ctx: 131072,
          default_out: 8192,
          default_model: "gpt-5",
          pi_api: "openai-compatible",
          pi_baseUrl: `${Lt}/responses`,
          platform: "openai",
          rate_multiplier: 1,
          enabled: !0
        }), Ee.nexusmind_responses = Ee.nexusmind_openai);
        const $e = /* @__PURE__ */ new Set(), Pe = /* @__PURE__ */ new Set();
        if (typeof ((B = e == null ? void 0 : e.host) == null ? void 0 : B.readFile) == "function")
          for (const _e of [
            "~/.buzz/.scratch/model-control-plane.json",
            "/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"
          ])
            try {
              const Fe = await e.host.readFile(_e);
              if (!Fe) continue;
              const De = typeof Fe == "string" ? Fe : new TextDecoder().decode(Fe), yt = JSON.parse(De);
              if (Array.isArray(yt == null ? void 0 : yt.models)) {
                for (const lt of yt.models) {
                  const ea = String((lt == null ? void 0 : lt.model) || "").trim().toLowerCase();
                  ea && (lt.policyState === "blocked" || lt.online === !1 ? Pe.add(ea) : lt.evalApproved && lt.online && $e.add(ea));
                }
                break;
              }
            } catch {
            }
        const Ae = new Set($e), Ie = new Set(Pe);
        for (const [_e, Fe] of Object.entries(ze || {})) {
          const De = String(_e || "").trim().toLowerCase();
          De && (Fe != null && Fe.online && (Fe != null && Fe.toolCallOk) ? Ae.add(De) : Fe && (!Fe.online || Fe.toolCallOk === !1) && Ie.add(De));
        }
        for (const [_e, Fe] of Object.entries(H || {})) {
          const De = String(_e || "").trim().toLowerCase();
          De && ((Fe == null ? void 0 : Fe.status) === "ok" ? Ae.add(De) : (Fe == null ? void 0 : Fe.status) === "error" && Ie.add(De));
        }
        const ve = {};
        for (const _e of me)
          ve[_e.id] = [];
        const Te = /* @__PURE__ */ new Set();
        for (const _e of L) _e != null && _e.id && Te.add(String(_e.id));
        for (const _e of Object.keys(ze || {})) Te.add(_e);
        for (const _e of Object.keys(H || {})) Te.add(_e);
        for (const _e of $e) {
          const Fe = ((Z = L.find((De) => String((De == null ? void 0 : De.id) || "").toLowerCase() === _e)) == null ? void 0 : Z.id) || _e;
          Te.add(Fe);
        }
        for (const _e of Te) {
          if (!_e || q.includes(_e) || je(_e)) continue;
          const Fe = _e.toLowerCase();
          if (Ie.has(Fe)) continue;
          const De = L.find((ct) => (ct == null ? void 0 : ct.id) === _e) || { id: _e }, yt = bt(De, ce), lt = yt[0];
          if (qt(_e, lt, Q, q) === "blocked") continue;
          const ea = yt.some((ct) => {
            var Zn;
            return ((Zn = ce[ct]) == null ? void 0 : Zn.platformKey) === "gemini";
          });
          if (!(Ae.size > 0 && !Ae.has(Fe) && !ea))
            for (const ct of yt)
              ve[ct] && !ve[ct].includes(_e) && ve[ct].push(_e);
        }
        for (const _e of me)
          (!ve[_e.id] || ve[_e.id].length === 0) && (ve[_e.id] = [_e.default_model]);
        let Oe = { byModel: {}, sampleSize: 0 };
        try {
          Oe = await wt(e);
        } catch {
        }
        const Ge = ud({
          groupModelsMap: ve,
          groups: ce,
          catalogModels: L,
          usageByModel: Oe.byModel,
          usageSampleSize: Oe.sampleSize,
          liveProbes: H,
          limit: En
        }), Ya = `
import os, sys, json
payload = json.loads(${JSON.stringify(JSON.stringify({
          effectiveKeys: Ee,
          providers: me,
          groupModels: ve,
          gooseModels: Ge
        }))})
scripts_dir = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts")
if os.path.isdir(scripts_dir) and scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)
import sync_providers
res = sync_providers.sync_from_payload(payload, update_keychain=True)
print("SYNC_SUCCESS", json.dumps(res))
`;
        e.host && e.host.spawn && (await (await e.host.spawn("python", {
          args: [Ya]
        })).exited, await Yo(e).catch(() => {
        }));
        const xa = (/* @__PURE__ */ new Date()).toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit"
        });
        os(xa), localStorage.setItem("nexusmind_last_sync_time", xa);
        const Xn = L.filter((_e) => !q.includes(_e.id)).length, Yn = Object.values(Ge).reduce((_e, Fe) => _e + Fe.length, 0);
        Me({
          type: "success",
          text: `Sincronização concluída (${me.length} provedores)! Goose: ${Yn} modelos (top ${En} por provedor). Pi: ${Xn} ativos (${q.length} desativados expurgados).`
        });
        try {
          (ie = (V = e == null ? void 0 : e.notifications) == null ? void 0 : V.notify) == null || ie.call(V, {
            title: "NexusMind Gateway",
            body: `Sincronizado (${me.length} provedores): ${Yn} modelos no Goose e ${Xn} ativos no Pi.`
          });
        } catch {
        }
      } catch (de) {
        Me({
          type: "error",
          text: `Erro ao sincronizar com Buzz: ${de.message}`
        });
      } finally {
        Wn(!1);
      }
    };
    t.useMemo(() => {
      const B = { all: L.length };
      for (const Z of ke)
        B[Z.id] = 0;
      for (const Z of L) {
        const V = bt(Z, ce);
        for (const ie of V)
          B[ie] = (B[ie] ?? 0) + 1;
      }
      return B;
    }, [L, ke, ce]), t.useMemo(() => {
      const B = L.filter((me) => !(at !== "all" && !bt(me).includes(at)));
      let Z = 0, V = 0, ie = 0, de = 0;
      for (const me of B) {
        const Ee = me.id || "";
        q.includes(Ee) ? V++ : Z++;
        const $e = H[Ee];
        ($e == null ? void 0 : $e.status) === "ok" ? ie++ : ($e == null ? void 0 : $e.status) === "error" && de++;
      }
      return { all: B.length, active: Z, disabled: V, online: ie, error: de };
    }, [L, at, q, H]);
    const Yt = t.useMemo(() => L.filter((B) => {
      var me;
      const Z = B.id || "", V = Z.toLowerCase();
      if (at !== "all" && !bt(B).includes(at))
        return !1;
      const ie = q.includes(Z), de = (me = H[Z]) == null ? void 0 : me.status;
      return !(Jt === "active" && ie || Jt === "disabled" && !ie || Jt === "online" && de !== "ok" || Jt === "error" && de !== "error" || jn && !V.includes(":free") && !V.includes("free") || Gn && !V.includes("reasoning") && !V.includes("think") && !V.includes("r1") && !V.includes("luna") || Ha.trim() && !V.includes(Ha.trim().toLowerCase()));
    }), [L, at, Jt, q, H, jn, Gn, Ha]), Xa = Xt === 0 ? 1 : Math.max(1, Math.ceil(Yt.length / (Xt || 15)));
    t.useEffect(() => {
      ga > Xa && ns(Xa);
    }, [Xa, ga]);
    const Jn = Xt === 0 ? Yt : Yt.slice((ga - 1) * Xt, ga * Xt);
    if (b) {
      const B = () => {
        var Z, V;
        try {
          if ((Z = e.navigation) != null && Z.open) {
            e.navigation.open({
              version: 1,
              kind: "page",
              pluginId: "digital.nexusmind.buzz",
              pageId: "nexusmind"
            });
            return;
          }
          if ((V = e.navigation) != null && V.navigate) {
            e.navigation.navigate("nexusmind");
            return;
          }
        } catch {
        }
        window.location.hash = "#/nexusmind";
      };
      return a(
        "div",
        {
          "data-nexusmind-root": "true",
          className: "nm-card-pad",
          style: { display: "flex", flexDirection: "column", gap: "12px" }
        },
        a("style", { "data-nexusmind-theme": "true" }, Qo),
        a(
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
          a(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "10px" } },
            a("div", { className: "nm-brand-icon", style: { width: "32px", height: "32px" } }, Rt.dashboard({ h: a, width: 16, height: 16 })),
            a(
              "div",
              null,
              a(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "6px" } },
                a("span", { style: { fontWeight: "600", fontSize: "13px", color: "var(--nm-fg)" } }, "NexusMind Gateway"),
                a("span", { className: "nm-pill", "data-tone": "accent", style: { fontSize: "10px" } }, "v2.8")
              ),
              a(
                "div",
                { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
                `${mo(w, y)} · ${w && typeof w.balance == "number" ? `$${w.balance.toFixed(2)}${A.status === "stale" ? ` (${oo(A)})` : ""}` : oo(A)} · ${L.length} modelos`
              )
            )
          ),
          a(
            "button",
            { type: "button", className: "nm-btn", onClick: B },
            "Abrir Cockpit ↗"
          )
        ),
        a(
          "div",
          { style: { display: "flex", gap: "8px", flexWrap: "wrap" } },
          a(
            "button",
            { type: "button", className: "nm-btn", onClick: ba, disabled: Qa },
            Qa ? "Puxando..." : "Puxar Modelos"
          ),
          a(
            "button",
            { type: "button", className: "nm-btn", "data-variant": "primary", onClick: Qn, disabled: ya },
            ya ? "Sincronizando..." : "Sincronizar no Buzz"
          )
        )
      );
    }
    const hs = () => a(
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
      a(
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
        Rt.plug({ h: a, width: 22, height: 22 })
      ),
      a(
        "h1",
        { style: { fontSize: "18px", fontWeight: "600", margin: "0 0 6px", color: "var(--text-primary, #ffffff)" } },
        "NexusMind Gateway"
      ),
      a(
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
      a(
        "button",
        {
          type: "button",
          className: "nm-btn",
          "data-variant": "primary",
          onClick: rs,
          disabled: T,
          style: { width: "100%", padding: "10px 18px", fontSize: "13px", marginBottom: "10px" }
        },
        Rt.plug({ h: a, width: 15, height: 15 }),
        T ? "Aguardando no Navegador..." : "Conectar via OAuth / MCP"
      ),
      a(
        "div",
        { style: { display: "flex", gap: "8px", width: "100%", marginBottom: "20px" } },
        a(
          "button",
          {
            onClick: ss,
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
          Rt.external({ h: a, width: 13, height: 13 }),
          "Abrir no Navegador"
        ),
        a(
          "button",
          {
            onClick: is,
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
          Rt.copy({ h: a, width: 13, height: 13 }),
          "Copiar Link"
        )
      ),
      a(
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
      a(
        "div",
        { style: { width: "100%", textAlign: "left" } },
        a(
          "label",
          { style: { fontSize: "11px", color: "var(--text-tertiary, #a4a4a4)", display: "block", marginBottom: "6px" } },
          "Ou conecte manualmente com API Key (sk-...) ou Token:"
        ),
        a(
          "div",
          { style: { display: "flex", gap: "8px" } },
          a("input", {
            type: "password",
            placeholder: "sk-... ou mcp_at_...",
            value: I,
            onChange: (B) => $(B.target.value),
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
          a(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "primary",
              onClick: ls,
              style: { padding: "8px 14px" }
            },
            "Conectar"
          )
        )
      )
    );
    return a(
      "div",
      {
        "data-nexusmind-root": "true",
        className: "nm-workspace"
      },
      a("style", { "data-nexusmind-theme": "true" }, Qo),
      S ? a(
        "div",
        { className: "nm-container" },
        // 1. CASCA V3 DO NEXUSMIND (T160: marca + saúde + ações + 6 abas em uma linha)
        (() => {
          const B = L.filter((Pe) => !q.includes(Pe.id)).length, Z = Zl({
            activeModelsCount: B,
            agentsCount: as,
            devShowcaseEnabled: ae
          }), V = Fc({
            routerHealth: F,
            profileStatus: A.status,
            dashboardStatus: k.status,
            modelsCount: L.length
          }), ie = async () => {
            try {
              if (e.host && e.host.spawn) {
                await e.host.spawn("open", { args: [un] });
                return;
              }
            } catch {
            }
            try {
              typeof window < "u" && window.open && window.open(un, "_blank");
            } catch {
            }
          }, de = mo(w, y), me = a(
            "div",
            { className: "nm-shell-actions" },
            a(
              "span",
              { className: "nm-account", title: de },
              de,
              a(
                "button",
                {
                  type: "button",
                  className: "nm-btn",
                  "data-variant": "ghost",
                  onClick: cs,
                  title: "Desconectar conta",
                  "aria-label": "Desconectar conta",
                  style: { padding: "0 4px", fontSize: "11px" }
                },
                "✕"
              )
            ),
            a(
              "button",
              {
                type: "button",
                className: "nm-btn",
                onClick: ie,
                title: `Abrir recarga (${un})`
              },
              "Recarregar saldo"
            ),
            a(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                onClick: Qn,
                disabled: ya
              },
              Rt.sync({ h: a, width: 13, height: 13 }),
              ya ? "Sincronizando..." : "Sincronizar modelos"
            )
          ), Ee = ha ? a(
            "div",
            {
              className: "nm-status-banner",
              role: "status",
              "data-tone": ha.type === "success" ? "ok" : ha.type === "error" ? "danger" : "info"
            },
            a("span", null, ha.text),
            a(
              "button",
              {
                type: "button",
                className: "nm-status-banner-close",
                onClick: () => Me(null),
                "aria-label": "Fechar mensagem"
              },
              "✕"
            )
          ) : null, $e = pe === "overview" ? a(ne, {
            token: h !== "connected" ? h : "",
            loadToken: () => ta(e)
          }) : pe === "showcase" && ae ? a(Jr, { hostUI: W }) : pe === "routing" ? a(X, {
            hostUI: W,
            quarantinesCount: Object.keys(ye).length,
            rankingElement: a(Be, {
              models: L,
              disabledModels: q,
              modelTests: H,
              onTestSingleModel: Ja,
              onNotify: Me,
              vipPolicy: Q,
              onSetModelAccessMode: qn,
              onQuickProtectVips: Un,
              qualityBench: ze,
              onUpdateQualityBench: te,
              quarantines: ye
            }),
            routerElement: a(Ke, {
              models: L,
              onNotify: Me
            }),
            autopilotElement: a(Ht, {
              models: L,
              disabledModels: q,
              vipPolicy: Q,
              onUpdateVipPolicy: fa,
              autopilotCfg: E,
              onUpdateAutopilotCfg: (Pe) => {
                le(Pe), el(Pe);
              },
              quarantines: ye,
              onRefreshQuarantines: () => Le(ft()),
              qualityBench: ze,
              onUpdateQualityBench: te,
              failoverLog: U,
              onRefreshFailoverLog: () => be(ia()),
              rankingSnapshot: Qt,
              onNotify: Me
            })
          }) : pe === "usage" ? a(Yr, {
            token: h !== "connected" ? h : "",
            loadToken: () => ta(e),
            hostUI: W,
            onNotify: (Pe) => Me({ type: "info", text: Pe })
          }) : pe === "quality" ? a(Xr, {
            token: h !== "connected" ? h : "",
            loadToken: () => ta(e),
            qualityBench: ze,
            onNotify: Me,
            onMeasureNow: async (Pe) => {
              const Ae = ((Qt == null ? void 0 : Qt.models) || []).filter((ve) => !ve.isDisabled).slice(0, 8).map((ve) => ({
                model: ve.model,
                group: ce[ve.group] || ke[0]
              }));
              if (Ae.length === 0) return;
              Pe(`Medindo 0/${Ae.length}...`);
              const Ie = await Ra(
                e,
                Ae,
                (ve, Te) => Pe(`Medindo ${ve}/${Te}...`)
              );
              te(Ie), Me({
                type: "success",
                text: `Medição concluída para ${Ae.length} modelos.`
              });
            }
          }) : pe === "agents" ? a(Va, {
            models: L,
            disabledModels: q,
            modelTests: H,
            onNotify: Me,
            vipPolicy: Q,
            onToggleVipAgent: es,
            onFailoverAgent: (Pe) => ts(Pe, "Failover manual pela aba Agentes", "manual"),
            agentUsageBySlug: M,
            hostUI: W,
            renderModelMark: (Pe, Ae) => da(t, {
              model: Pe,
              groupId: Ae,
              size: 16,
              hostUI: W
            })
          }) : a(Zr, {
            models: L,
            disabledModels: q,
            activeGroups: ke,
            activeGroupsMap: ce,
            isOfflineGroups: Ce,
            getModelGroups: bt,
            modelTests: H,
            modelQualifications: ge,
            qualityBench: ze,
            quarantines: ye,
            vipPolicy: Q,
            usageByModelCache: we,
            loadingCatalog: Qa,
            token: h !== "connected" ? h : "",
            loadToken: () => ta(e),
            hostUI: W,
            onToggleModel: ps,
            onTestSingleModel: Ja,
            onQualifySingleModel: Hn,
            onSetModelAccessMode: qn,
            onEnableFilteredBulk: fs,
            onDisableFilteredBulk: gs,
            onDisableFreeBulk: ys,
            onBatchTestVisible: us,
            onBatchQualifyVisible: ds,
            onQuickProtectVips: Un,
            onBatchDisableUnavailable: ms,
            onPullModels: ba
          });
          return Oc(t, {
            title: "NexusMind",
            icon: "N",
            statusBadge: Ic(t, V),
            tabs: Z,
            activeTab: pe,
            onTabChange: (Pe) => Se(Pe),
            tabVariant: "navigation",
            tabsStyle: "v3",
            navLabel: "Navegação do NexusMind",
            actions: me,
            banner: Ee,
            hostUI: W,
            children: $e
          });
        })()
      ) : a("div", { className: "nm-container" }, hs())
    );
  }
  e.pages.register({
    id: "nexusmind",
    title: "NexusMind Gateway",
    layout: "workspace",
    primary: !0,
    placement: "topbar",
    icon: md,
    component: function() {
      return a(n, { isSettingsCard: !1 });
    }
  }), e.settingsCards && e.settingsCards.register({
    id: "nexusmind-settings",
    title: "NexusMind Gateway",
    group: "AI Models & Gateways",
    component: function() {
      return a(n, { isSettingsCard: !0 });
    }
  });
  const o = /* @__PURE__ */ new Set(), r = /* @__PURE__ */ new Set(), l = async (b, h, _, S) => {
    const v = String(b || "").trim().toLowerCase();
    if (!(!v || r.has(v))) {
      r.add(v);
      try {
        const A = Ta(), C = Mt(), k = jt();
        let x = [], y = [];
        try {
          const O = localStorage.getItem("nexusmind_cached_models");
          O && (x = JSON.parse(O));
          const D = localStorage.getItem("nexusmind_disabled_models");
          D && (y = JSON.parse(D));
        } catch {
        }
        const N = await wt(e).catch(() => ({ byModel: {}, sampleSize: 0 })), w = et(), T = Nt({
          catalogModels: x,
          groups: w,
          usageByModel: N.byModel,
          usageSampleSize: N.sampleSize,
          disabledModels: y,
          tier: "geral",
          policy: At(),
          vipPolicy: C,
          qualityBench: k,
          quarantines: ft()
        });
        await Pa(e, w, {
          agentKeyOrName: b,
          errorText: h,
          httpStatus: S,
          trigger: _,
          rankingSnapshot: T,
          vipPolicy: C,
          qualityBench: k,
          disabledModels: y,
          wakeAfter: A.wakeOnFailover,
          notify: A.notifyOnFailover
        });
      } catch (A) {
        console.warn("[NEXUSMIND] Falha no failover em background:", A);
      } finally {
        r.delete(v);
      }
    }
  }, s = (b) => {
    const h = (b == null ? void 0 : b.detail) || b || {}, _ = h.agentKey || h.agente || h.agentName || h.agent_pubkey;
    if (!_) return;
    const S = Number(h.httpStatus ?? h.status ?? h.statusCode), v = Number.isFinite(S) && S >= 100 && S <= 599 ? S : void 0;
    l(
      String(_),
      String(h.error || h.reason || "orgfy.failover.requested"),
      "orgfy_event",
      v
    );
  };
  try {
    typeof window < "u" && window.addEventListener && window.addEventListener("orgfy.failover.requested", s);
    const b = (e == null ? void 0 : e.events) || (e == null ? void 0 : e.bus);
    typeof (b == null ? void 0 : b.on) == "function" && b.on("orgfy.failover.requested", s);
  } catch {
  }
  let d = null;
  (() => {
    d && clearInterval(d);
    const b = Ta(), h = Math.max(5, b.pollIntervalSec || 12) * 1e3;
    d = setInterval(() => {
      if (!Ta().enabled) return;
      const S = ol(e);
      for (const v of S)
        o.has(v.signature) || (o.add(v.signature), l(v.agentKey, v.errorText, "watchdog"));
    }, h), typeof (d == null ? void 0 : d.unref) == "function" && d.unref();
  })(), typeof (e == null ? void 0 : e.on) == "function" && e.on("dispose", () => {
    d && (clearInterval(d), d = null);
    try {
      typeof window < "u" && window.removeEventListener && window.removeEventListener("orgfy.failover.requested", s);
      const b = (e == null ? void 0 : e.events) || (e == null ? void 0 : e.bus);
      typeof (b == null ? void 0 : b.off) == "function" && b.off("orgfy.failover.requested", s);
    } catch {
    }
  });
  const c = async (b, h, _ = 1e4) => {
    var k;
    if (!((k = e == null ? void 0 : e.host) != null && k.request))
      throw new Error("ctx.host.request indisponível neste runtime do Buzz");
    const S = performance.now(), v = await e.host.request({
      url: b,
      method: "GET",
      headers: {
        Authorization: `Bearer ${h}`,
        Accept: "application/json",
        "User-Agent": "BuzzDesktop/NexusMindPlugin"
      },
      timeoutMs: _
    }), A = Math.round(performance.now() - S);
    let C = null;
    try {
      C = v.body ? JSON.parse(v.body) : null;
    } catch {
      C = null;
    }
    return { status: v.status, body: v.body, json: C, latencyMs: A };
  }, m = async (b = !1) => {
    try {
      localStorage.removeItem("nexusmind_mcp_token");
    } catch {
    }
    return pt(e).getAccessToken({ force: b });
  }, u = async () => {
    const b = pt(e);
    let h = await m(!1);
    if (!h)
      return {
        status: "unavailable",
        source: "unavailable",
        balanceUsd: null,
        currency: "USD",
        accountHolder: null,
        reason: b.getState().expired ? Tt : "Nenhum token OAuth/MCP da conta encontrado em ~/.buzz/.nexusmind_auth_session.json"
      };
    const _ = async (v) => {
      var x, y, N;
      const A = performance.now(), C = gt(v) ? await Pt(e, {
        getToken: () => v,
        sessionManager: b,
        storage: null,
        userAgent: "BuzzDesktop/NexusMindPlugin"
      }).getProfile() : await Vt(e, {
        getToken: () => v,
        storage: null,
        userAgent: "BuzzDesktop/NexusMindPlugin"
      }).getUserProfile(), k = Math.round(performance.now() - A);
      if (C.status === "live" && C.data) {
        const w = C.data, T = typeof w.balance == "number" ? w.balance : null;
        return {
          status: T !== null ? "active" : "partial",
          source: C.source === "mcp" ? "live_mcp" : "live_api",
          httpStatus: 200,
          latencyMs: k,
          balanceUsd: T,
          currency: "USD",
          accountHolder: w.username || w.email || null,
          role: w.role || null
        };
      }
      return {
        status: ((x = C.error) == null ? void 0 : x.http_status) === 401 ? "unauthorized" : "error",
        httpStatus: ((y = C.error) == null ? void 0 : y.http_status) ?? null,
        error: ((N = C.error) == null ? void 0 : N.message) || "Erro ao consultar perfil"
      };
    };
    let S = await _(h);
    if (!gt(h) && (!S || S.httpStatus === 401)) {
      const v = await m(!0);
      v && v !== h && (h = v, S = await _(h));
    }
    return S && (S.status === "active" || S.status === "partial") ? S : {
      status: "unavailable",
      source: "live_api_error",
      httpStatus: (S == null ? void 0 : S.httpStatus) ?? null,
      balanceUsd: null,
      currency: "USD",
      accountHolder: null,
      error: (S == null ? void 0 : S.error) || "Sessão expirada ou sem permissão de leitura de saldo"
    };
  };
  if ((p = e.decisions) != null && p.registerProvider)
    try {
      const b = e.decisions.registerProvider(
        js(e, et())
      );
      e.on && typeof b == "function" && e.on("dispose", () => {
        try {
          b();
        } catch {
        }
      }), console.log("[NEXUSMIND] DecisionProvider 'nexusmind-fast' registrado em ctx.decisions.");
    } catch (b) {
      console.warn("[NEXUSMIND] Falha ao registrar DecisionProvider:", b);
    }
  if ((g = e.agents) != null && g.addInstructions)
    try {
      e.agents.addInstructions({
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
  if ((f = e.agents) != null && f.addTool)
    try {
      e.agents.addTool({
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
        call: async (b, h, _) => {
          const S = (_ == null ? void 0 : _.group) || "all", v = et(), A = Object.entries(v).filter(
            ([T, O]) => S === "all" || T === S || O.platformKey === S
          ), C = {}, k = /* @__PURE__ */ new Map();
          await Promise.all(
            A.map(async ([T, O]) => {
              var I, $, L, ee;
              const D = performance.now(), R = O.defaultKey || await Ct(e, O.id || T);
              if (!R) {
                C[T] = {
                  status: "disabled",
                  reason: O.disabledReason || "Sem chave ativa configurada"
                };
                return;
              }
              try {
                const q = await c(`${Ue}/models`, R, 1e4);
                if (q.status < 200 || q.status >= 300) {
                  const H = (($ = (I = q.json) == null ? void 0 : I.error) == null ? void 0 : $.message) || ((L = q.json) == null ? void 0 : L.message) || `HTTP ${q.status}`;
                  C[T] = {
                    status: "error",
                    httpStatus: q.status,
                    error: H,
                    latencyMs: q.latencyMs
                  };
                  return;
                }
                const j = Array.isArray((ee = q.json) == null ? void 0 : ee.data) ? q.json.data : [];
                C[T] = {
                  status: "operational",
                  httpStatus: q.status,
                  latencyMs: q.latencyMs,
                  totalModels: j.length
                };
                for (const H of j) {
                  const P = H == null ? void 0 : H.id;
                  if (!P) continue;
                  const ge = k.get(P);
                  ge ? (ge.groups.includes(T) || ge.groups.push(T), ge.latencyMs = Math.min(ge.latencyMs, q.latencyMs)) : k.set(P, {
                    id: P,
                    displayName: H.display_name || P,
                    group: T,
                    groups: [T],
                    platform: O.platformKey,
                    baseUrl: Ue,
                    status: "active",
                    latencyMs: q.latencyMs,
                    createdAt: H.created_at ?? H.created ?? null
                  });
                }
              } catch (q) {
                const j = Math.round(performance.now() - D);
                C[T] = {
                  status: "error",
                  httpStatus: null,
                  error: (q == null ? void 0 : q.message) || String(q),
                  latencyMs: j
                };
              }
            })
          );
          const x = Array.from(k.values()).sort((T, O) => T.id.localeCompare(O.id)), y = Object.values(C), N = y.some((T) => T.status === "error"), w = y.length === 0 || y.every((T) => T.status === "error");
          return JSON.stringify({
            gateway: "https://api.nexusmind.digital",
            transport: "ctx.host.request",
            protocol: "OpenAI-compatible /v1",
            fetchedAt: (/* @__PURE__ */ new Date()).toISOString(),
            status: w ? "error" : N ? "degraded" : "operational",
            filter: S,
            totalGroups: A.length,
            groups: C,
            totalModels: x.length,
            models: x
          }, null, 2);
        }
      }), e.agents.addTool({
        name: "nexusmind_status",
        description: "Retorna a telemetria ao vivo do gateway NexusMind via ctx.host.request nos grupos ativos da conta e consulta real de saldo/quota na API do usuário (sem valores hardcoded).",
        inputSchema: {
          type: "object",
          properties: {}
        },
        call: async (b, h) => {
          const _ = et(), S = {};
          let v = 0, A = 0;
          const [, C] = await Promise.all([
            Promise.all(
              Object.entries(_).map(async ([N, w]) => {
                var D, R, I, $;
                const T = performance.now(), O = w.defaultKey || await Ct(e, w.id || N);
                if (!O) {
                  S[N] = {
                    groupName: w.groupName,
                    platform: w.platformKey,
                    status: "disabled",
                    reason: w.disabledReason || "Sem chave ativa configurada"
                  };
                  return;
                }
                try {
                  const L = await c(`${Ue}/models`, O, 1e4);
                  if (L.status >= 200 && L.status < 300) {
                    const ee = Array.isArray((D = L.json) == null ? void 0 : D.data) ? L.json.data.length : 0;
                    S[N] = {
                      groupName: w.groupName,
                      platform: w.platformKey,
                      status: "operational",
                      httpStatus: L.status,
                      latencyMs: L.latencyMs,
                      activeModels: ee,
                      defaultModel: w.defaultModel
                    }, v += L.latencyMs, A++;
                  } else {
                    const ee = ((I = (R = L.json) == null ? void 0 : R.error) == null ? void 0 : I.message) || (($ = L.json) == null ? void 0 : $.message) || `HTTP ${L.status}`;
                    S[N] = {
                      groupName: w.groupName,
                      platform: w.platformKey,
                      status: "error",
                      httpStatus: L.status,
                      error: ee,
                      latencyMs: L.latencyMs
                    };
                  }
                } catch (L) {
                  const ee = Math.round(performance.now() - T);
                  S[N] = {
                    groupName: w.groupName,
                    platform: w.platformKey,
                    status: "offline",
                    httpStatus: null,
                    error: (L == null ? void 0 : L.message) || String(L),
                    latencyMs: ee
                  };
                }
              })
            ),
            u()
          ]), k = A > 0, x = A > 0 ? Math.round(v / A) : null, y = A === Object.keys(_).length ? "operational" : A > 0 ? "degraded" : "outage";
          return JSON.stringify({
            gateway: "https://api.nexusmind.digital",
            transport: "ctx.host.request",
            online: k,
            status: y,
            protocol: "OpenAI-compatible /v1",
            measuredAt: (/* @__PURE__ */ new Date()).toISOString(),
            averageLatencyMs: x,
            activeGroupsCount: `${A}/${Object.keys(_).length}`,
            groups: S,
            syncedWithHarness: !0,
            quota: C
          }, null, 2);
        }
      }), e.agents.addTool({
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
        call: async (b, h, _) => {
          const S = await $a(e, et(), {
            tier: _ == null ? void 0 : _.tier,
            exclude_models: Array.isArray(_ == null ? void 0 : _.exclude_models) ? _.exclude_models : void 0,
            prefer_free: !!(_ != null && _.prefer_free),
            avoid_free: (_ == null ? void 0 : _.avoid_free) !== !1,
            max_probes: typeof (_ == null ? void 0 : _.max_probes) == "number" ? _.max_probes : void 0
          });
          return JSON.stringify(S, null, 2);
        }
      }), e.agents.addTool({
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
        call: async (b, h, _) => {
          const S = await Rs(e, et(), {
            agente: String((_ == null ? void 0 : _.agente) || ""),
            tier: _ == null ? void 0 : _.tier,
            exclude_models: Array.isArray(_ == null ? void 0 : _.exclude_models) ? _.exclude_models : void 0,
            prefer_free: !!(_ != null && _.prefer_free)
          });
          return JSON.stringify(S, null, 2);
        }
      }), e.agents.addTool({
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
        call: async (b, h, _) => {
          const S = (_ == null ? void 0 : _.tier) || "geral", v = (_ == null ? void 0 : _.avoid_free) !== !1, A = Math.max(1, Math.min(50, Number((_ == null ? void 0 : _.limit) || 15))), C = await wt(e), k = {}, x = et();
          if (_ != null && _.live_probe) {
            const T = await $a(e, x, {
              tier: S === "geral" ? "tier2_balanced" : S,
              avoid_free: v,
              max_probes: 6
            });
            for (const O of T.ranking)
              k[O.model] = {
                status: O.online ? "ok" : "error",
                latency: O.latencyMs ?? void 0,
                errorMsg: O.error
              };
          }
          let y = [];
          try {
            const T = localStorage.getItem("nexusmind_cached_models");
            T && (y = JSON.parse(T));
          } catch {
          }
          const N = At(), w = Nt({
            catalogModels: y,
            groups: x,
            usageByModel: C.byModel,
            usageSampleSize: C.sampleSize,
            liveProbes: k,
            tier: S,
            avoidFree: N.forceFree ? !1 : v,
            policy: N
          });
          return await lr(e, w), JSON.stringify(
            {
              ...w,
              models: w.models.slice(0, A)
            },
            null,
            2
          );
        }
      }), e.agents.addTool({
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
        call: async (b, h, _) => {
          const S = await wt(e);
          let v = [];
          try {
            const N = localStorage.getItem("nexusmind_cached_models");
            N && (v = JSON.parse(N));
          } catch {
          }
          const A = Mt(), C = jt(), k = et(), x = Nt({
            catalogModels: v,
            groups: k,
            usageByModel: S.byModel,
            usageSampleSize: S.sampleSize,
            tier: "geral",
            policy: At(),
            vipPolicy: A,
            qualityBench: C,
            quarantines: ft()
          }), y = await Pa(e, k, {
            agentKeyOrName: String((_ == null ? void 0 : _.agente) || ""),
            errorText: _ != null && _.erro ? String(_.erro) : void 0,
            trigger: "tool",
            rankingSnapshot: x,
            vipPolicy: A,
            qualityBench: C,
            wakeAfter: (_ == null ? void 0 : _.wake) !== !1,
            notify: !0
          });
          return JSON.stringify(y, null, 2);
        }
      }), e.agents.addTool({
        name: "nexusmind_quality_bench",
        description: "Roda sonda real de qualidade (Tool-Calling Fidelity + integridade de resposta + latência) nos modelos informados ou nos principais do catálogo, salvando o resultado em ~/.buzz/.scratch/nexusmind-quality-bench.json.",
        inputSchema: {
          type: "object",
          properties: {
            modelos: { type: "array", items: { type: "string" }, description: "Lista opcional de modelos a testar" }
          }
        },
        call: async (b, h, _) => {
          const S = et(), v = Object.values(S), A = S.nexusmind_openai || v[0] || Dn.nexusmind_openai, k = (Array.isArray(_ == null ? void 0 : _.modelos) && _.modelos.length > 0 ? _.modelos.map(String) : v.filter((y) => y.enabled !== !1).map((y) => y.defaultModel)).slice(0, 8).map((y) => ({
            model: y,
            group: S[bt(y)[0]] || A
          })), x = await Ra(e, k);
          return JSON.stringify({ tested: k.length, results: x }, null, 2);
        }
      }), e.agents.addTool({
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
        call: async (b, h, _) => {
          let S = Mt();
          return (_ == null ? void 0 : _.action) === "set_model_mode" && (_ != null && _.model) && (_ != null && _.mode) ? (S = gn(S, String(_.model), _.mode), await ka(e, S)) : (_ == null ? void 0 : _.action) === "toggle_vip_agent" && (_ != null && _.agent) && (S = yn(S, String(_.agent)), await ka(e, S)), JSON.stringify(S, null, 2);
        }
      }), e.agents.addTool({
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
        call: async (b, h, _) => {
          const S = String((_ == null ? void 0 : _.action) || "status");
          if (S === "reset_circuits")
            return JSON.stringify(await Xo(e), null, 2);
          if (S === "metrics")
            return JSON.stringify(await ca(e), null, 2);
          const [v, A] = await Promise.all([Ia(e), ca(e)]);
          return JSON.stringify({ health: v, metrics: A }, null, 2);
        }
      }), console.log("[NEXUSMIND] 9 agentTools + DecisionProvider registrados com sucesso no harness do Buzz.");
    } catch (b) {
      console.warn("[NEXUSMIND] Falha ao registrar agentTools:", b);
    }
}
export {
  yd as ANTHROPIC_ONLY_CLAUDE,
  hd as ANTIGRAVITY_ONLY_CLAUDE,
  Kt as BRAND_DISPLAY_NAMES,
  Dn as CANONICAL_GROUPS,
  pl as CHANNEL_MONITOR_CACHE_PREFIX,
  ml as CHANNEL_MONITOR_DEFAULT_BASE_URL,
  fl as CHANNEL_MONITOR_RANGES,
  hn as DECISION_CONTEXT_MAX_CHARS,
  gi as DEFAULT_ACCOUNT_LABEL,
  An as DEFAULT_MODELS_FILTER_STATE,
  Dr as DEFAULT_PAGE_SIZE,
  fi as DEFAULT_TOKEN_LIFETIME_SEC,
  Xl as DEFAULT_WORKSPACE_SECTION,
  sc as FILTER_BAR_CSS,
  ec as FILTER_SEARCH_DEBOUNCE_MS,
  Lt as GATEWAY_ANTHROPIC_BASE_URL,
  Gr as GATEWAY_GEMINI_NATIVE_BASE_URL,
  Ue as GATEWAY_OPENAI_BASE_URL,
  En as GOOSE_MAX_MODELS_PER_GROUP,
  Ld as GOOSE_SECRETS_MERGE_PY,
  zo as HOST_UI_AUDIT,
  _r as ICON_ACTION_CSS,
  Ys as LOCAL_ROUTER_BASE_URL,
  Nd as MCP_EMPTY_HEALTH_MESSAGE,
  Xe as MCP_SESSION_EXPIRED_MESSAGE,
  cc as MODELS_FILTERS_STORAGE_KEY,
  dc as MODELS_METRICS_CACHE_TTL_MS,
  xc as MODELS_SORT_OPTIONS,
  Bo as MODELS_TAB_BULK_ACTIONS,
  zc as MODELS_TAB_CSS,
  In as NEXUSMIND_API_BASE_URL,
  Qr as NEXUSMIND_AUTH_JSON_PATHS,
  pr as NEXUSMIND_CACHE_PREFIX,
  xi as NEXUSMIND_MCP_API_URL,
  Ad as NEXUSMIND_MCP_ENDPOINT,
  un as NEXUSMIND_RECHARGE_URL,
  Qo as NEXUSMIND_THEME_CSS,
  mi as OAUTH_TOKEN_URL,
  kr as OFFICIAL_ARTWORK,
  Fd as OFFICIAL_ENDPOINTS,
  ut as OVERVIEW_SEMANTIC_COLORS,
  Wl as OVERVIEW_TAB_CSS,
  tc as PAGE_SIZE_OPTIONS,
  sd as PLATFORM_PRESENTATION_MAP,
  pi as PROACTIVE_REFRESH_MARGIN_SEC,
  Sn as ROUTING_SUBSECTIONS,
  za as SEMANTIC_HEX_ALLOWLIST,
  Tt as SESSION_EXPIRED_MESSAGE,
  hr as SESSION_FILE_PATHS,
  la as SESSION_ID_PREFIX,
  kt as UNATTRIBUTED_AGENT,
  qo as USAGE_PERIOD_OPTIONS,
  Ns as VIP_TIER_GROUP_MAP,
  Hr as accountGroupsToMap,
  $r as aggregateMoneyDistribution,
  Ka as aggregateUsageByAgent,
  Ti as aggregateUsageLogsByApiKey,
  Ni as aggregateUsageLogsByGroup,
  Ai as aggregateUsageLogsByModel,
  Id as apply,
  Rs as applyBestModelToAgent,
  nr as applyQuickVipPreset,
  Ls as applyVipLaddersToControlPlane,
  cd as buildAccountGroupsFromApi,
  Cl as buildChannelModelMatrixGrid,
  ma as buildChannelMonitorQuery,
  dd as buildDynamicSyncProviders,
  Ul as buildGroupHealthRows,
  Nt as buildModelRankingSnapshot,
  Zl as buildV3ShellTabs,
  nc as buildVisiblePageNumbers,
  Ut as classifyGatewayError,
  Mc as classifyModelCostBucket,
  Ed as clearModelsMetricsCache,
  Ir as computeAverageDailySpend,
  Or as computeBalanceRunway,
  ac as computePagination,
  Sa as computePercentile,
  Wt as computeTodayDeltaVsAverage,
  $o as countActiveSecondaryFacets,
  mn as countAgentsByModelFromSnapshot,
  go as createAccountSessionManager,
  Wc as createDevShowcaseTabComponent,
  ro as createInitialResourceState,
  Pc as createModelsTabComponent,
  Xi as createNexusMindAgentsTabComponent,
  Vt as createNexusMindApiClient,
  js as createNexusMindDecisionProvider,
  Pt as createNexusMindMcpClient,
  Ql as createOverviewTabComponent,
  Tl as createQualityTabComponent,
  zl as createRoutingTabComponent,
  Lr as createTrendAreaChartComponent,
  od as createUsageTabComponent,
  Fc as deriveGatewayHealth,
  ld as deriveProviderIdForGroup,
  xr as detectHostBrandIcons,
  Ci as enumerateDateRange,
  Pa as executeAgentFailover,
  Ca as extractAccountIdentity,
  yr as extractAgentFromSessionId,
  Ga as extractHttpStatusFromText,
  Zc as extractModelStats,
  Yc as extractTrendPoints,
  zs as extractVipLaddersFromControlPlane,
  Tr as fetchChannelMonitorBundle,
  bl as fetchChannelMonitorDimensions,
  _l as fetchChannelMonitorErrors,
  kl as fetchChannelMonitorMatrix,
  Nr as fetchChannelMonitorModels,
  xl as fetchChannelMonitorSnapshot,
  ad as fetchUsageTabBundle,
  nd as fetchUsageTabBundleViaMcp,
  To as formatAvailabilityPct,
  $t as formatBlockErrorMessage,
  wn as formatCompactTokensPtBr,
  Dt as formatCurrencyPtBr,
  tn as formatDataAge,
  Fo as formatDayMonthLongPtBr,
  Eo as formatErrorRatePct,
  Yi as formatFailoverErrorDisplay,
  wc as formatHiddenDisabledNotice,
  _t as formatIntegerPtBr,
  Ye as formatLatencyMs,
  Cn as formatLatencyPtBr,
  wl as formatMatrixChannelLabel,
  Sc as formatModelLatencyP50PtBr,
  _c as formatModelSpend30dPtBr,
  kc as formatModelUsageSubtext,
  Da as formatPercentPtBr,
  zd as formatRateMultiplier,
  ln as formatRelativeAge,
  oo as formatResourceStatusLabel,
  cr as formatTelemetryErrorCause,
  Ei as formatTruncationNotice,
  mt as formatUsageCostUsd,
  Qc as formatUsageDateTimeShort,
  Go as formatUsageDurationMs,
  Ve as formatUsageErrorTag,
  xt as formatUsageNumber,
  Vo as formatUsagePeriodLabelPtBr,
  vt as formatUsageTokens,
  Yl as formatUsdPtBr,
  pt as getAccountSessionManager,
  pd as getActiveAccountGroups,
  et as getActiveGroupsMap,
  Ri as getCachedOfficialBrandSvg,
  qt as getModelAccessMode,
  bt as getModelGroups,
  Ro as getModelsMetricsCacheEntry,
  Vr as getOfflineFallbackGroups,
  Wr as getPlatformPresentation,
  br as getTodayDateKey,
  Jc as groupUsageErrorsByStatus,
  vc as hasActiveModelsFilters,
  gd as hydrateCanonicalGroupKeys,
  Je as inferCanonicalGroupForModel,
  Pd as inject,
  Uc as isDevShowcaseEnabled,
  Fn as isLocalRouterTierModel,
  On as isMcpToken,
  Gt as isMcpUnauthorizedError,
  ui as isUsageLogError,
  zt as isVipAgent,
  Jo as loadAccountGroups,
  Wi as loadAgentUsage30dFromMcp,
  wt as loadGatewayUsageByModel,
  Li as loadLocalGroupHealth,
  Kl as loadOverviewData,
  ta as loadPersistedAccountToken,
  oc as loadPersistedFilters,
  ft as loadQuarantines,
  Fs as loadVipLaddersFromControlPlane,
  Mt as loadVipPolicy,
  ra as mapResourceStateToDataAge,
  Xc as mergeApiKeysWithUsage,
  Sl as mergeModelsWithQualityBench,
  Po as nextTrendGradientId,
  wi as normalizeMcpErrorMessage,
  Ua as normalizePlatformKey,
  Fr as normalizeTrendPoints,
  vo as parseMcpToolResponse,
  Ps as parseVipLadderInput,
  lr as persistModelRankingSnapshot,
  al as pickFailoverCandidate,
  Tc as prepareModelsList,
  tl as quarantineModel,
  Ft as rateToPercent,
  Fa as readAllLocalGroupKeys,
  po as readPrivateSessionFile,
  Mo as releaseQuarantine,
  Oc as renderAppShell,
  Dc as renderAreaChart,
  Tn as renderBarList,
  da as renderBrandIcon,
  zr as renderDataAge,
  Ze as renderEmptyState,
  ic as renderFilterBar,
  Ic as renderGatewayHealthPill,
  rt as renderIconAction,
  Di as renderIconActionGroup,
  pn as renderKpiTile,
  Et as renderMetricChip,
  lc as renderPaginationBar,
  El as renderRoutingSubnav,
  Ur as renderSkeleton,
  Rc as renderSparkline,
  $c as renderStatusBorder,
  bi as resetAccountSessionManager,
  mo as resolveAccountDisplayLabel,
  $n as resolveBrandFromModelOrPlatform,
  Ct as resolveGroupKey,
  Er as resolveHostUI,
  Hc as resolveLocalTimezone,
  Cc as resolveModelCostPerMillionUsd,
  Ac as resolveModelQualityInfo,
  Nc as resolveModelRowStatus,
  Zs as resolveQualityProbeEndpoint,
  Nn as resolveShortGroupLabel,
  jr as resolveUsagePeriodRange,
  Ra as runBatchQualityBench,
  mr as runModelQualityProbe,
  Mi as runWithConcurrencyLimit,
  hc as sanitizeModelsFilterState,
  rc as savePersistedFilters,
  Is as saveVipLadderToControlPlane,
  ka as saveVipPolicy,
  ol as scanLiveAgentErrors,
  Pn as scoreModelForTier,
  $a as selectBestModelByTier,
  ud as selectTopGooseModelsByGroup,
  fd as setActiveAccountGroups,
  gn as setModelAccessMode,
  bc as setModelsMetricsCacheEntry,
  gt as shouldUseMcp,
  Os as sliceDecisionContext,
  Kr as slugifyGroupSegment,
  yn as toggleVipAgent,
  li as unwrapApiEnvelope,
  Br as wrapHostContextForChannelMonitor,
  nn as writePrivateSessionData
};
