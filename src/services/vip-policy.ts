// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND VIP MODEL PROTECTION & 3-STATE ACCESS POLICY (v3.0)
// Controle simples em 3 estados para cada modelo:
//   - "auto"    : liberado no pool automático dos agentes da fábrica
//   - "vip"     : reservado exclusivamente para OrgFy Iris (CEO) e Conselho
//   - "blocked" : bloqueado para roteamento automático e failover
// Regra soberana:
//   1. Workers comuns NUNCA recebem modelos "vip" nem "blocked".
//   2. Agentes VIP (Iris / Conselho) NUNCA são alterados automaticamente
//      enquanto estiverem saudáveis; só fazem failover se falharem, e apenas
//      dentro da cadeia VIP aprovada.
// ─────────────────────────────────────────────────────────────────────────────

import type { Context } from "@buzz/author";
import { saveManualTierLadder } from "./local-router";

export type ModelAccessMode = "auto" | "vip" | "blocked";

export type VipTierAlias = "tier/vip-iris" | "tier/diretoria";
export type VipControlPlaneGroupKey = "group/vip-iris" | "group/vip-leadership";

export const VIP_TIER_GROUP_MAP: Record<VipTierAlias, VipControlPlaneGroupKey> = {
  "tier/vip-iris": "group/vip-iris",
  "tier/diretoria": "group/vip-leadership",
};

export const CONTROL_PLANE_PATHS = [
  "~/.buzz/.scratch/model-control-plane.json",
  "/Users/heltonfraga/.buzz/.scratch/model-control-plane.json",
];

export interface VipLadderEntry {
  model: string;
  provider: string;
  score?: number;
  manual?: boolean;
}

export interface ControlPlaneVipLadders {
  "tier/vip-iris": VipLadderEntry[];
  "tier/diretoria": VipLadderEntry[];
  manualTierGroups: string[];
  updatedAt?: string;
}

export interface VipPolicyConfig {
  version: 1;
  vipModels: string[];
  blockedModels: string[];
  vipAgentPatterns: string[];
  vipFallbackChain: string[];
  autoProtectAnthropic: boolean;
  explicitAutoOverrides: string[];
}

export const LOCAL_STORAGE_VIP_POLICY_KEY = "nexusmind_vip_policy_v1";
export const SHARED_ROUTING_POLICY_PATH = "/Users/heltonfraga/.buzz/.scratch/nexusmind-routing-policy.json";

export const DEFAULT_VIP_MODELS: string[] = [
  "gpt-6.1-terra",
  "claude-sonnet-4-6",
  "claude-sonnet-5-5",
  "claude-opus-4-6",
  "claude-opus-4-6-thinking",
  "claude-opus-5-5",
];

export const DEFAULT_VIP_AGENT_PATTERNS: string[] = [
  "OrgFy Iris",
  "OrgFy Bento",
  "Conselho *",
];

export const DEFAULT_VIP_FALLBACK_CHAIN: string[] = [
  "claude-sonnet-4-6",
  "claude-sonnet-5-5",
  "claude-opus-4-6",
  "gpt-6.1-terra",
];

export const DEFAULT_VIP_POLICY: VipPolicyConfig = {
  version: 1,
  vipModels: [...DEFAULT_VIP_MODELS],
  blockedModels: [],
  vipAgentPatterns: [...DEFAULT_VIP_AGENT_PATTERNS],
  vipFallbackChain: [...DEFAULT_VIP_FALLBACK_CHAIN],
  autoProtectAnthropic: true,
  explicitAutoOverrides: [],
};

function normalizeId(value: string): string {
  return String(value || "").trim().toLowerCase();
}

function uniqueStrings(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const clean = String(item || "").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

export function isDefaultVipModelId(modelId: string, groupId?: string): boolean {
  const m = normalizeId(modelId);
  if (!m) return false;
  if (groupId === "nexusmind_anthropic") return true;
  return (
    m === "gpt-6.1-terra" ||
    m.startsWith("claude-opus") ||
    m.startsWith("claude-sonnet-5") ||
    m === "claude-sonnet-4-6" ||
    m.startsWith("gpt-6") ||
    m.startsWith("gpt-5")
  );
}

export function loadVipPolicy(): VipPolicyConfig {
  try {
    const raw = (globalThis as any)?.localStorage?.getItem?.(LOCAL_STORAGE_VIP_POLICY_KEY);
    if (!raw) {
      // Migra bloqueios legados de nexusmind_routing_policy / nexusmind_disabled_models se existirem
      const legacyBlocked: string[] = [];
      try {
        const rawPol = (globalThis as any)?.localStorage?.getItem?.("nexusmind_routing_policy");
        if (rawPol) {
          const parsedPol = JSON.parse(rawPol);
          if (Array.isArray(parsedPol?.autoAssignBlocked)) {
            legacyBlocked.push(...parsedPol.autoAssignBlocked.map(String));
          }
        }
      } catch {}
      return {
        ...DEFAULT_VIP_POLICY,
        blockedModels: uniqueStrings(legacyBlocked),
      };
    }
    const parsed = JSON.parse(raw);
    return {
      version: 1,
      vipModels: Array.isArray(parsed?.vipModels) ? uniqueStrings(parsed.vipModels) : [...DEFAULT_VIP_MODELS],
      blockedModels: Array.isArray(parsed?.blockedModels) ? uniqueStrings(parsed.blockedModels) : [],
      vipAgentPatterns:
        Array.isArray(parsed?.vipAgentPatterns) && parsed.vipAgentPatterns.length > 0
          ? uniqueStrings([...parsed.vipAgentPatterns, "OrgFy Bento"])
          : [...DEFAULT_VIP_AGENT_PATTERNS],
      vipFallbackChain:
        Array.isArray(parsed?.vipFallbackChain) && parsed.vipFallbackChain.length > 0
          ? uniqueStrings(parsed.vipFallbackChain)
          : [...DEFAULT_VIP_FALLBACK_CHAIN],
      autoProtectAnthropic: parsed?.autoProtectAnthropic !== false,
      explicitAutoOverrides: Array.isArray(parsed?.explicitAutoOverrides)
        ? uniqueStrings(parsed.explicitAutoOverrides)
        : [],
    };
  } catch {
    return { ...DEFAULT_VIP_POLICY };
  }
}

export async function saveVipPolicy(
  ctx: Context | null | undefined,
  cfg: VipPolicyConfig,
  disabledModels?: string[]
): Promise<void> {
  const clean: VipPolicyConfig = {
    version: 1,
    vipModels: uniqueStrings(cfg.vipModels || []),
    blockedModels: uniqueStrings(cfg.blockedModels || []),
    vipAgentPatterns: uniqueStrings(cfg.vipAgentPatterns || DEFAULT_VIP_AGENT_PATTERNS),
    vipFallbackChain: uniqueStrings(cfg.vipFallbackChain || DEFAULT_VIP_FALLBACK_CHAIN),
    autoProtectAnthropic: cfg.autoProtectAnthropic !== false,
    explicitAutoOverrides: uniqueStrings(cfg.explicitAutoOverrides || []),
  };

  let resolvedDisabled: string[] = Array.isArray(disabledModels) ? uniqueStrings(disabledModels) : [];
  if (!Array.isArray(disabledModels)) {
    try {
      const rawDis = (globalThis as any)?.localStorage?.getItem?.("nexusmind_disabled_models");
      if (rawDis) {
        const parsedDis = JSON.parse(rawDis);
        if (Array.isArray(parsedDis)) resolvedDisabled = uniqueStrings(parsedDis.map(String));
      }
    } catch {}
  }

  try {
    (globalThis as any)?.localStorage?.setItem?.(LOCAL_STORAGE_VIP_POLICY_KEY, JSON.stringify(clean));
  } catch {}

  const payloadObj = {
    updatedAt: new Date().toISOString(),
    vipModels: clean.vipModels,
    blockedModels: uniqueStrings([...clean.blockedModels, ...resolvedDisabled]),
    disabledModels: resolvedDisabled,
    vipPolicy: clean,
  };
  const serialized = JSON.stringify(payloadObj, null, 2) + "\n";

  // Sincroniza para ~/.buzz/.scratch/nexusmind-routing-policy.json (lido ao vivo pelo local_router.py)
  const host = (ctx as any)?.host;
  let wrote = false;
  if (typeof host?.writeFile === "function") {
    try {
      await host.writeFile(SHARED_ROUTING_POLICY_PATH, serialized);
      wrote = true;
    } catch {}
  }
  if (!wrote && typeof host?.spawn === "function") {
    try {
      const pyScript = [
        "import os",
        "path = os.path.expanduser('~/.buzz/.scratch/nexusmind-routing-policy.json')",
        "os.makedirs(os.path.dirname(path), exist_ok=True)",
        `data = ${JSON.stringify(serialized)}`,
        "tmp = path + '.tmp'",
        "with open(tmp, 'w', encoding='utf-8') as f: f.write(data)",
        "os.replace(tmp, path)",
      ].join("\n");
      const proc = await host.spawn("python", { args: [pyScript] });
      await proc.exited;
    } catch {}
  }
}

export function isVipAgent(agentNameOrKey: string, cfg: VipPolicyConfig = DEFAULT_VIP_POLICY): boolean {
  const target = normalizeId(agentNameOrKey);
  if (!target) return false;
  for (const rawPattern of cfg.vipAgentPatterns || DEFAULT_VIP_AGENT_PATTERNS) {
    const pat = normalizeId(rawPattern);
    if (!pat) continue;
    if (pat.endsWith("*")) {
      const prefix = pat.slice(0, -1).trim();
      if (prefix && (target.startsWith(prefix) || target.includes(prefix))) return true;
    } else if (target === pat || target.includes(pat)) {
      return true;
    }
  }
  return false;
}

export function getModelAccessMode(
  modelId: string,
  groupId: string | undefined,
  cfg: VipPolicyConfig,
  disabledModels?: string[]
): ModelAccessMode {
  const m = normalizeId(modelId);
  if (!m) return "blocked";

  if ((disabledModels || []).some((d) => normalizeId(d) === m)) {
    return "blocked";
  }
  if ((cfg.blockedModels || []).some((b) => normalizeId(b) === m)) {
    return "blocked";
  }
  if ((cfg.explicitAutoOverrides || []).some((a) => normalizeId(a) === m)) {
    return "auto";
  }
  if ((cfg.vipModels || []).some((v) => normalizeId(v) === m)) {
    return "vip";
  }
  if (cfg.autoProtectAnthropic && groupId === "nexusmind_anthropic") {
    return "vip";
  }
  return "auto";
}

export function setModelAccessMode(
  cfg: VipPolicyConfig,
  modelId: string,
  mode: ModelAccessMode
): VipPolicyConfig {
  const target = normalizeId(modelId);
  const strip = (arr: string[]) => (arr || []).filter((x) => normalizeId(x) !== target);

  const nextVip = strip(cfg.vipModels);
  const nextBlocked = strip(cfg.blockedModels);
  const nextAutoOverrides = strip(cfg.explicitAutoOverrides);

  if (mode === "vip") {
    nextVip.push(modelId);
  } else if (mode === "blocked") {
    nextBlocked.push(modelId);
  } else {
    // "auto": registra override explícito para sobrepor autoProtectAnthropic se necessário
    nextAutoOverrides.push(modelId);
  }

  return {
    ...cfg,
    vipModels: uniqueStrings(nextVip),
    blockedModels: uniqueStrings(nextBlocked),
    explicitAutoOverrides: uniqueStrings(nextAutoOverrides),
  };
}

export function applyQuickVipPreset(
  cfg: VipPolicyConfig,
  catalogModels: Array<{ id: string; primaryGroup?: string }>
): VipPolicyConfig {
  let next: VipPolicyConfig = {
    ...cfg,
    autoProtectAnthropic: true,
    vipModels: uniqueStrings([...cfg.vipModels, ...DEFAULT_VIP_MODELS]),
  };
  for (const m of catalogModels || []) {
    if (isDefaultVipModelId(m.id, m.primaryGroup)) {
      next = setModelAccessMode(next, m.id, "vip");
    }
  }
  return next;
}

export function toggleVipAgent(cfg: VipPolicyConfig, agentName: string): VipPolicyConfig {
  const clean = String(agentName || "").trim();
  if (!clean) return cfg;
  const target = normalizeId(clean);
  const existsExact = (cfg.vipAgentPatterns || []).some((p) => normalizeId(p) === target);
  if (existsExact) {
    return {
      ...cfg,
      vipAgentPatterns: cfg.vipAgentPatterns.filter((p) => normalizeId(p) !== target),
    };
  }
  return {
    ...cfg,
    vipAgentPatterns: uniqueStrings([...cfg.vipAgentPatterns, clean]),
  };
}

export function getAutoBlockedSetFromVipPolicy(
  cfg: VipPolicyConfig,
  catalogModels?: Array<{ id: string; primaryGroup?: string }>
): string[] {
  const out = new Set<string>();
  for (const m of cfg.blockedModels || []) out.add(m);
  for (const m of cfg.vipModels || []) {
    if (!cfg.explicitAutoOverrides.some((a) => normalizeId(a) === normalizeId(m))) {
      out.add(m);
    }
  }
  if (cfg.autoProtectAnthropic && Array.isArray(catalogModels)) {
    for (const m of catalogModels) {
      if (
        m.primaryGroup === "nexusmind_anthropic" &&
        !cfg.explicitAutoOverrides.some((a) => normalizeId(a) === normalizeId(m.id))
      ) {
        out.add(m.id);
      }
    }
  }
  return Array.from(out);
}

function normalizeLadderEntries(raw: unknown): VipLadderEntry[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: VipLadderEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const model = String((item as any).model || "").trim();
    const provider = String((item as any).provider || "").trim() || "nexusmind_openai";
    if (!model) continue;
    const key = `${model.toLowerCase()}::${provider.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      model,
      provider,
      ...(typeof (item as any).score === "number" ? { score: (item as any).score } : {}),
      ...(typeof (item as any).manual === "boolean" ? { manual: (item as any).manual } : {}),
    });
  }
  return out;
}

export function extractVipLaddersFromControlPlane(cp: any): ControlPlaneVipLadders {
  const groups = (cp && typeof cp === "object" ? cp.tierFallbackGroups : null) || {};
  return {
    "tier/vip-iris": normalizeLadderEntries(groups["group/vip-iris"]),
    "tier/diretoria": normalizeLadderEntries(groups["group/vip-leadership"]),
    manualTierGroups: Array.isArray(cp?.manualTierGroups) ? cp.manualTierGroups.map(String) : [],
    updatedAt: typeof cp?.updatedAt === "string" ? cp.updatedAt : undefined,
  };
}

export function applyVipLaddersToControlPlane(
  cp: any,
  groupKey: VipControlPlaneGroupKey,
  entries: VipLadderEntry[]
): any {
  const base = cp && typeof cp === "object" ? { ...cp } : {};
  const existingGroups =
    base.tierFallbackGroups && typeof base.tierFallbackGroups === "object"
      ? { ...base.tierFallbackGroups }
      : {};
  const normalized = normalizeLadderEntries(entries).map((e) => ({
    ...e,
    manual: true,
  }));
  existingGroups[groupKey] = normalized;
  const manualGroups = new Set<string>(
    Array.isArray(base.manualTierGroups) ? base.manualTierGroups.map(String) : []
  );
  manualGroups.add(groupKey);
  return {
    ...base,
    updatedAt: new Date().toISOString(),
    manualTierGroups: Array.from(manualGroups),
    tierFallbackGroups: existingGroups,
  };
}

export function parseVipLadderInput(
  rawText: string,
  resolveProvider: (modelId: string) => string
): VipLadderEntry[] {
  const tokens = String(rawText || "")
    .split(/[,\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const out: VipLadderEntry[] = [];
  for (const token of tokens) {
    let model = token;
    let provider = "";
    const parenMatch = token.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (parenMatch) {
      model = parenMatch[1].trim();
      provider = parenMatch[2].trim();
    } else if (token.includes("@") && !token.startsWith("@")) {
      const [mPart, pPart] = token.split("@", 2);
      model = mPart.trim();
      provider = pPart.trim();
    }
    if (!model) continue;
    if (!provider) {
      provider = String(resolveProvider(model) || "nexusmind_openai").trim();
    }
    if (!provider.startsWith("nexusmind_")) {
      provider = `nexusmind_${provider}`;
    }
    const key = model.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ model, provider, manual: true });
  }
  return out;
}

async function readControlPlaneRaw(ctx: Context | null | undefined): Promise<any | null> {
  const host = (ctx as any)?.host;
  if (typeof host?.readFile === "function") {
    for (const p of CONTROL_PLANE_PATHS) {
      try {
        const raw = await host.readFile(p);
        if (!raw) continue;
        const txt = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
        const parsed = JSON.parse(txt);
        if (parsed && typeof parsed === "object") return parsed;
      } catch {}
    }
  }
  if (typeof host?.spawn === "function") {
    try {
      const py = [
        "import os",
        "p = os.path.expanduser('~/.buzz/.scratch/model-control-plane.json')",
        "print(open(p, 'r', encoding='utf-8').read()) if os.path.exists(p) else print('')",
      ].join("\n");
      let stdout = "";
      const proc = await host.spawn("python", {
        args: [py],
        onStdout: (chunk: string) => {
          stdout += chunk;
        },
      });
      await proc.exited;
      const trimmed = stdout.trim();
      if (trimmed) {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch {}
  }
  return null;
}

export async function loadVipLaddersFromControlPlane(
  ctx: Context | null | undefined
): Promise<ControlPlaneVipLadders | null> {
  const cp = await readControlPlaneRaw(ctx);
  if (!cp) return null;
  return extractVipLaddersFromControlPlane(cp);
}

export async function saveVipLadderToControlPlane(
  ctx: Context | null | undefined,
  tierId: VipTierAlias,
  entries: VipLadderEntry[]
): Promise<{ ok: boolean; message: string; groupKey: VipControlPlaneGroupKey }> {
  const groupKey = VIP_TIER_GROUP_MAP[tierId];
  const clean = normalizeLadderEntries(entries).map((e) => ({
    model: e.model,
    provider: e.provider,
  }));
  if (clean.length === 0) {
    return { ok: false, message: `Informe ao menos 1 modelo para ${tierId}.`, groupKey };
  }
  const host = (ctx as any)?.host;
  if (typeof host?.spawn === "function") {
    const res = await saveManualTierLadder(ctx, groupKey, clean);
    return { ok: res.ok, message: res.message, groupKey };
  }
  if (typeof host?.writeFile === "function") {
    try {
      const existing = (await readControlPlaneRaw(ctx)) || {};
      const updated = applyVipLaddersToControlPlane(existing, groupKey, clean);
      await host.writeFile(CONTROL_PLANE_PATHS[1], JSON.stringify(updated, null, 2) + "\n");
      return {
        ok: true,
        message: `Escada ${tierId} (${groupKey}) gravada em model-control-plane.json (${clean.length} modelos).`,
        groupKey,
      };
    } catch (err: any) {
      return { ok: false, message: `Erro ao gravar model-control-plane.json: ${err?.message || err}`, groupKey };
    }
  }
  return { ok: false, message: "Host indisponível para gravar model-control-plane.json.", groupKey };
}
