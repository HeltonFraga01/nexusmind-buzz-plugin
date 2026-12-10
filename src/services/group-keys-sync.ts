// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND AUTOMATIC GROUP KEYS SYNC (T204)
// - Extrai segredos ativos retornados por GET /keys vinculados por group_id
// - Persiste no mesmo cofre local (~/.buzz/.pi/auth.json) com permissão 0600
//   e escrita atômica (tmp + chmod 0600 + os.replace + chmod 0600)
// - Nunca grava em localStorage, nunca imprime segredos em logs ou UI
// - Suporta criação de chave para grupo sem chave via POST /keys (group_id)
// ─────────────────────────────────────────────────────────────────────────────

import type { ApiKeyDto, CreateApiKeyRequestDto, ResourceState } from "./nexusmind-api";

export interface GroupKeyTarget {
  id: number;
  provider_id: string;
  name: string;
}

export interface PersistSecretsResult {
  written: number;
  providers: string[];
}

export interface CreateGroupKeyResult {
  ok: boolean;
  keyId?: number;
  keyName?: string;
  providerId: string;
  groupId: number;
  error?: string;
}

export const PERSIST_GROUP_SECRETS_PY = `
import json, os, stat, sys

raw = sys.argv[1] if len(sys.argv) > 1 else "{}"
updates = json.loads(raw)
if not isinstance(updates, dict) or not updates:
    sys.exit(0)

# Precedência documentada: PI_CODING_AGENT_DIR|~/.pi/agent/auth.json > ORGFY_BUZZ_DIR|~/.buzz/.pi/auth.json > legado
explicit = os.environ.get("NEXUSMIND_AUTH_JSON_PATH")
if explicit:
    raw_paths = [p.strip() for p in explicit.split(os.pathsep) if p.strip()]
    auth_paths = list(dict.fromkeys(os.path.expanduser(p) for p in raw_paths))
    read_paths = list(auth_paths)
else:
    pi_dir = os.path.expanduser(os.environ.get("PI_CODING_AGENT_DIR") or "~/.pi/agent")
    buzz_dir = os.path.expanduser(os.environ.get("ORGFY_BUZZ_DIR") or "~/.buzz")
    auth_paths = list(dict.fromkeys([
        os.path.join(pi_dir, "auth.json"),
        os.path.join(buzz_dir, ".pi", "auth.json"),
    ]))
    legacy = os.path.join(buzz_dir, ".pi", "agent", "auth.json")
    read_paths = list(auth_paths) + ([legacy] if os.path.exists(legacy) and legacy not in auth_paths else [])

clean = {}
for provider_id, secret in updates.items():
    pid = str(provider_id or "").strip()
    sec = str(secret or "").strip()
    if pid and sec:
        clean[pid] = sec

if not clean:
    sys.exit(0)

def _load(p):
    if not os.path.exists(p):
        return {}
    try:
        with open(p, "r", encoding="utf-8") as f:
            parsed = json.load(f)
            return parsed if isinstance(parsed, dict) else {}
    except Exception:
        return {}

# União das chaves nexusmind_* existentes (precedência definida) + updates
canonical_nm = {}
for rp in read_paths:
    for k, v in _load(rp).items():
        ks = str(k or "").strip()
        if not ks.startswith("nexusmind_") or ks in canonical_nm:
            continue
        if isinstance(v, dict) and isinstance(v.get("key"), str) and v.get("key").strip():
            canonical_nm[ks] = {"type": "api_key", "key": v["key"].strip()}

for pid, sec in clean.items():
    canonical_nm[pid] = {"type": "api_key", "key": sec}

for auth_path in auth_paths:
    parent = os.path.dirname(auth_path) or "."
    os.makedirs(parent, exist_ok=True)
    existing = _load(auth_path)
    merged = {k: v for k, v in existing.items() if not str(k or "").strip().startswith("nexusmind_")}
    for ks in sorted(canonical_nm.keys()):
        merged[ks] = dict(canonical_nm[ks])
    tmp_path = os.path.join(parent, f".{os.path.basename(auth_path)}.{os.getpid()}.tmp")
    fd = os.open(tmp_path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(merged, f, indent=2, ensure_ascii=False)
        f.write("\\n")
    os.chmod(tmp_path, 0o600)
    os.replace(tmp_path, auth_path)
    os.chmod(auth_path, 0o600)

# Verificação pós-escrita: 0600 e igualdade nas entradas nexusmind_*
for auth_path in auth_paths:
    if stat.S_IMODE(os.stat(auth_path).st_mode) != 0o600:
        sys.exit(1)
    reloaded = _load(auth_path)
    reloaded_nm = {k: v for k, v in reloaded.items() if str(k or "").strip().startswith("nexusmind_") and isinstance(v, dict)}
    if reloaded_nm != canonical_nm:
        sys.exit(1)
`;

/**
 * Mapeia chaves ativas da conta (/keys) para `provider_id -> segredo`.
 * Ignora chaves inativas/revogadas, sem group_id ou sem segredo preenchido.
 */
export function extractActiveGroupSecrets(
  accountKeys: readonly Partial<ApiKeyDto>[] | null | undefined,
  groups: readonly Pick<GroupKeyTarget, "id" | "provider_id">[] | null | undefined
): Record<string, string> {
  const out: Record<string, string> = {};
  if (!Array.isArray(accountKeys) || !Array.isArray(groups)) return out;

  const providerByGroupId = new Map<number, string>();
  for (const g of groups) {
    if (g && typeof g.id === "number" && Number.isFinite(g.id) && typeof g.provider_id === "string") {
      const pid = g.provider_id.trim();
      if (pid) providerByGroupId.set(g.id, pid);
    }
  }

  for (const k of accountKeys) {
    if (!k || typeof k !== "object") continue;
    const status = String(k.status ?? "active").trim().toLowerCase();
    if (status !== "active") continue;
    const gid = typeof k.group_id === "number" && Number.isFinite(k.group_id) ? k.group_id : null;
    if (gid === null) continue;
    const pid = providerByGroupId.get(gid);
    if (!pid) continue;
    const secret = typeof k.key === "string" ? k.key.trim() : "";
    if (!secret) continue;
    if (!out[pid]) {
      out[pid] = secret;
    }
  }

  return out;
}

/**
 * Retorna apenas os segredos novos ou diferentes dos já presentes localmente,
 * evitando escritas redundantes no disco.
 */
export function diffNewLocalSecrets(
  existingLocalKeys: Record<string, string> | null | undefined,
  incomingSecrets: Record<string, string> | null | undefined
): Record<string, string> {
  const diff: Record<string, string> = {};
  if (!incomingSecrets) return diff;
  const existing = existingLocalKeys || {};
  for (const [pid, rawVal] of Object.entries(incomingSecrets)) {
    const val = typeof rawVal === "string" ? rawVal.trim() : "";
    if (!pid || !val) continue;
    if (existing[pid] !== val) {
      diff[pid] = val;
    }
  }
  return diff;
}

/**
 * Persiste um mapa `provider_id -> segredo` em ~/.buzz/.pi/auth.json
 * com permissão 0600 e escrita atômica via ctx.host.spawn("python").
 * Nunca grava em localStorage e nunca registra o valor em logs.
 */
export async function persistLocalGroupSecrets(
  ctx: { host?: { spawn?: (...args: any[]) => Promise<any> } } | null | undefined,
  secretsByProvider: Record<string, string>
): Promise<PersistSecretsResult> {
  const clean: Record<string, string> = {};
  for (const [pid, rawVal] of Object.entries(secretsByProvider || {})) {
    const k = String(pid || "").trim();
    const v = typeof rawVal === "string" ? rawVal.trim() : "";
    if (k && v) clean[k] = v;
  }

  const providers = Object.keys(clean);
  if (providers.length === 0) {
    return { written: 0, providers: [] };
  }

  if (!ctx?.host?.spawn) {
    throw new Error("ctx.host.spawn indisponível para gravar segredos locais com 0600");
  }

  const proc = await ctx.host.spawn("python", {
    args: [PERSIST_GROUP_SECRETS_PY, JSON.stringify(clean)],
  });
  if (proc && proc.exited) {
    await proc.exited;
  }

  return { written: providers.length, providers };
}

/**
 * Cria uma API key para um grupo sem chave via POST /keys (group_id)
 * e persiste imediatamente o segredo retornado no cofre local 0600.
 */
export async function createAndPersistGroupKey(params: {
  apiClient: {
    createApiKey: (payload: CreateApiKeyRequestDto) => Promise<ResourceState<ApiKeyDto>>;
  };
  group: GroupKeyTarget;
  saveLocalKeys: (map: Record<string, string>) => Promise<unknown>;
  keyName?: string;
}): Promise<CreateGroupKeyResult> {
  const { apiClient, group, saveLocalKeys } = params;
  const cleanName = String(params.keyName || `Buzz ${group.name}`).trim() || `Buzz Grupo ${group.id}`;

  const res = await apiClient.createApiKey({
    name: cleanName,
    group_id: group.id,
  });

  if (res.status !== "live" || !res.data) {
    return {
      ok: false,
      providerId: group.provider_id,
      groupId: group.id,
      error: res.error?.message || `Falha ao criar chave para ${group.name}`,
    };
  }

  const secret = typeof res.data.key === "string" ? res.data.key.trim() : "";
  if (!secret) {
    return {
      ok: false,
      providerId: group.provider_id,
      groupId: group.id,
      error: "A API criou a chave, mas não retornou o segredo.",
    };
  }

  await saveLocalKeys({ [group.provider_id]: secret });

  return {
    ok: true,
    keyId: res.data.id,
    keyName: res.data.name || cleanName,
    providerId: group.provider_id,
    groupId: group.id,
  };
}
