// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND AUTOMATIC GROUP KEYS SYNC (T204 + T216b)
// - Sincroniza as chaves de todos os grupos da conta via MCP:
//   1. `user_list_api_keys` -> seleciona chave ativa por `group_id`
//   2. `user_reveal_api_key` -> recupera o segredo da chave ativa (T216a)
//   3. Grupo sem chave ativa (ou com todas revogadas/inativas, ou grupo novo) ->
//      `user_create_api_key` com `{ name: "Buzz <grupo>", group_id }`
//   4. Servidor antigo sem `user_reveal_api_key` -> fallback para
//      `user_create_api_key` apenas para grupos sem chave local usável + aviso na UI
// - Persiste no cofre local (~/.buzz/.pi/auth.json e $PI_CODING_AGENT_DIR/auth.json)
//   com permissão 0600 e escrita atômica (tmp + chmod 0600 + os.replace + chmod 0600)
// - Nunca grava segredos em localStorage, nunca imprime segredos em logs ou UI
// ─────────────────────────────────────────────────────────────────────────────

import type { ApiKeyDto, CreateApiKeyRequestDto, ResourceState } from "./nexusmind-api";
import { isMcpToolNotFoundError } from "./nexusmind-mcp";

export const REVEAL_UNSUPPORTED_UI_WARNING =
  "O servidor NexusMind ainda não suporta leitura automática de chaves existentes (user_reveal_api_key); novas chaves foram criadas apenas para grupos sem chave local.";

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

export interface McpGroupKeyClient {
  listApiKeys: (
    params?: { page?: number; page_size?: number; search?: string; status?: string; group_id?: number },
    opts?: { bypassCache?: boolean }
  ) => Promise<
    ResourceState<{
      items: ApiKeyDto[];
      total?: number;
      page?: number;
      page_size?: number;
      pages?: number;
    }>
  >;
  revealApiKey?: (id: number) => Promise<ResourceState<ApiKeyDto>>;
  createApiKey?: (
    payload: CreateApiKeyRequestDto,
    opts?: { idempotencyKey?: string }
  ) => Promise<ResourceState<ApiKeyDto>>;
}

export interface SyncGroupKeysViaMcpResult {
  secrets: Record<string, string>;
  revealedProviders: string[];
  createdProviders: string[];
  skippedProviders: string[];
  revealUnsupported: boolean;
  warning: string | null;
  errors: Array<{ groupId: number; providerId: string; message: string }>;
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
 * Identifica erro de chave revogada, inativa ou expirada (ex.: HTTP 410 Gone do `user_reveal_api_key`).
 */
export function isKeyRevokedOrInactiveError(
  httpStatus: number | null | undefined,
  rawMessage?: string | null
): boolean {
  if (httpStatus === 410) return true;
  const lower = String(rawMessage || "").toLowerCase();
  return (
    lower.includes("not active") ||
    lower.includes("revoked") ||
    lower.includes("inactive") ||
    lower.includes("expired") ||
    lower.includes("disabled") ||
    lower.includes("410")
  );
}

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
 * Persiste um mapa `provider_id -> segredo` em ~/.buzz/.pi/auth.json e
 * $PI_CODING_AGENT_DIR/auth.json com permissão 0600 e escrita atômica via ctx.host.spawn("python").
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

function buildDefaultBuzzKeyName(group: GroupKeyTarget): string {
  const cleanGroupName = String(group.name || "").trim();
  return cleanGroupName ? `Buzz ${cleanGroupName}` : `Buzz Grupo ${group.id}`;
}

/**
 * Sincroniza as chaves de todos os grupos da conta via MCP:
 *  - `user_list_api_keys` -> identifica chaves ativas por `group_id`
 *  - `user_reveal_api_key` -> obtém o segredo de cada chave ativa (T216a)
 *  - Grupo sem chave ativa (ou com todas revogadas/inativas) -> `user_create_api_key` com `{ name: "Buzz <grupo>", group_id }`
 *  - Servidor antigo sem `user_reveal_api_key` -> fallback para `user_create_api_key` APENAS para grupos sem chave local usável + aviso claro na UI
 *  - Persiste tudo via escritor atômico único (0600, ambos os `auth.json`)
 *  - Nunca grava em localStorage nem expõe segredos em logs/erros/avisos
 */
export async function syncAccountGroupKeysViaMcp(params: {
  mcpClient: McpGroupKeyClient;
  groups: readonly GroupKeyTarget[];
  existingLocalKeys?: Record<string, string> | null;
  saveLocalKeys?: (secretsByProvider: Record<string, string>) => Promise<unknown>;
  ctx?: { host?: { spawn?: (...args: any[]) => Promise<any> } } | null;
  knownAccountKeys?: readonly Partial<ApiKeyDto>[] | null;
}): Promise<SyncGroupKeysViaMcpResult> {
  const { mcpClient, groups, existingLocalKeys, saveLocalKeys, ctx, knownAccountKeys } = params;
  const revealedProviders: string[] = [];
  const createdProviders: string[] = [];
  const skippedProviders: string[] = [];
  const errors: Array<{ groupId: number; providerId: string; message: string }> = [];

  if (!Array.isArray(groups) || groups.length === 0) {
    return {
      secrets: {},
      revealedProviders,
      createdProviders,
      skippedProviders,
      revealUnsupported: false,
      warning: null,
      errors,
    };
  }

  let accountKeys: Partial<ApiKeyDto>[] = [];
  if (Array.isArray(knownAccountKeys)) {
    accountKeys = [...knownAccountKeys];
  } else {
    const listRes = await mcpClient
      .listApiKeys({ page: 1, page_size: 100 }, { bypassCache: true })
      .catch(() => null);
    if (!listRes || listRes.status === "error") {
      return {
        secrets: {},
        revealedProviders,
        createdProviders,
        skippedProviders,
        revealUnsupported: false,
        warning: null,
        errors: [
          {
            groupId: 0,
            providerId: "",
            message: listRes?.error?.message || "Falha ao listar chaves da conta via MCP",
          },
        ],
      };
    }
    accountKeys = Array.isArray(listRes.data?.items) ? listRes.data!.items : [];
  }

  // Agrupa apenas chaves com status "active" por group_id (ignora revogadas/inativas/expiradas)
  const activeKeysByGroupId = new Map<number, Partial<ApiKeyDto>[]>();
  for (const k of accountKeys) {
    if (!k || typeof k !== "object") continue;
    const status = String(k.status ?? "active").trim().toLowerCase();
    if (status !== "active") continue;
    const gid = typeof k.group_id === "number" && Number.isFinite(k.group_id) ? k.group_id : null;
    if (gid === null) continue;
    const list = activeKeysByGroupId.get(gid) || [];
    list.push(k);
    activeKeysByGroupId.set(gid, list);
  }

  // Prioriza chaves criadas pelo Buzz ("Buzz ...") e depois ordem determinística por id
  for (const [gid, list] of activeKeysByGroupId.entries()) {
    list.sort((a, b) => {
      const aBuzz = String(a?.name || "").trim().toLowerCase().startsWith("buzz ") ? 0 : 1;
      const bBuzz = String(b?.name || "").trim().toLowerCase().startsWith("buzz ") ? 0 : 1;
      if (aBuzz !== bBuzz) return aBuzz - bBuzz;
      return Number(a?.id ?? 0) - Number(b?.id ?? 0);
    });
    activeKeysByGroupId.set(gid, list);
  }

  const localMap = existingLocalKeys || {};
  const discoveredSecrets: Record<string, string> = {};
  let revealUnsupported = typeof mcpClient.revealApiKey !== "function";

  const createKeyForGroup = async (group: GroupKeyTarget): Promise<void> => {
    if (typeof mcpClient.createApiKey !== "function") {
      errors.push({
        groupId: group.id,
        providerId: group.provider_id,
        message: "Cliente MCP não suporta user_create_api_key",
      });
      return;
    }
    const res = await mcpClient
      .createApiKey({
        name: buildDefaultBuzzKeyName(group),
        group_id: group.id,
      })
      .catch(() => null);
    if (res && res.status === "live" && res.data && typeof res.data.key === "string" && res.data.key.trim()) {
      discoveredSecrets[group.provider_id] = res.data.key.trim();
      createdProviders.push(group.provider_id);
      return;
    }
    errors.push({
      groupId: group.id,
      providerId: group.provider_id,
      message: res?.error?.message || `Falha ao criar chave para ${group.name}`,
    });
  };

  for (const group of groups) {
    if (!group || typeof group.id !== "number" || !Number.isFinite(group.id) || !group.provider_id?.trim()) {
      continue;
    }
    const providerId = group.provider_id.trim();
    const hasUsableLocal = Boolean(typeof localMap[providerId] === "string" && localMap[providerId].trim());
    const activeKeys = activeKeysByGroupId.get(group.id) || [];

    if (activeKeys.length === 0) {
      // Grupo sem nenhuma chave ativa na conta (ou todas revogadas/inativas, ou grupo novo)
      await createKeyForGroup(group);
      continue;
    }

    // Se a listagem já retornou o segredo (mock legado), aproveita sem chamar reveal
    const inlineSecretKey = activeKeys.find((k) => typeof k.key === "string" && k.key.trim().length > 0);
    if (inlineSecretKey && typeof inlineSecretKey.key === "string") {
      discoveredSecrets[providerId] = inlineSecretKey.key.trim();
      revealedProviders.push(providerId);
      continue;
    }

    if (!revealUnsupported && typeof mcpClient.revealApiKey === "function") {
      let resolvedViaReveal = false;
      let allCandidatesRevoked = true;
      let fatalErrorForGroup = false;

      for (const candidate of activeKeys) {
        const keyId = Number(candidate.id);
        if (!Number.isFinite(keyId) || keyId <= 0) continue;

        const revealRes = await mcpClient.revealApiKey(keyId).catch(() => null);
        if (
          revealRes &&
          revealRes.status === "live" &&
          revealRes.data &&
          typeof revealRes.data.key === "string" &&
          revealRes.data.key.trim()
        ) {
          discoveredSecrets[providerId] = revealRes.data.key.trim();
          revealedProviders.push(providerId);
          resolvedViaReveal = true;
          allCandidatesRevoked = false;
          break;
        }

        if (revealRes && isMcpToolNotFoundError(revealRes.error?.http_status, revealRes.error?.message)) {
          revealUnsupported = true;
          allCandidatesRevoked = false;
          break;
        }

        if (revealRes && isKeyRevokedOrInactiveError(revealRes.error?.http_status, revealRes.error?.message)) {
          // Chave revogada/inativa no servidor (HTTP 410) — tenta próxima ativa ou cria nova
          continue;
        }

        // Erro transitório/auth (ex.: 401/500): registra erro e não cria chave duplicada
        allCandidatesRevoked = false;
        fatalErrorForGroup = true;
        errors.push({
          groupId: group.id,
          providerId,
          message: revealRes?.error?.message || `Falha ao revelar chave do grupo ${group.name}`,
        });
        break;
      }

      if (resolvedViaReveal || fatalErrorForGroup) {
        continue;
      }

      if (allCandidatesRevoked) {
        // Todas as chaves listadas como ativas já estavam revogadas/inativas (410) -> cria nova
        await createKeyForGroup(group);
        continue;
      }
    }

    // Fallback para servidor antigo sem `user_reveal_api_key`:
    // cria nova chave APENAS para grupos que ainda não têm chave local usável
    if (revealUnsupported) {
      if (hasUsableLocal) {
        skippedProviders.push(providerId);
      } else {
        await createKeyForGroup(group);
      }
    }
  }

  const diff = diffNewLocalSecrets(localMap, discoveredSecrets);
  if (Object.keys(diff).length > 0) {
    if (saveLocalKeys) {
      await saveLocalKeys(diff);
    } else if (ctx?.host?.spawn) {
      await persistLocalGroupSecrets(ctx, diff);
    }
  }

  return {
    secrets: diff,
    revealedProviders,
    createdProviders,
    skippedProviders,
    revealUnsupported,
    warning: revealUnsupported ? REVEAL_UNSUPPORTED_UI_WARNING : null,
    errors,
  };
}

/**
 * Cria uma API key para um grupo sem chave via MCP (`user_create_api_key`)
 * ou cliente REST legado (`POST /keys`) e persiste imediatamente o segredo
 * retornado no cofre local 0600.
 */
export async function createAndPersistGroupKey(params: {
  mcpClient?: {
    createApiKey: (
      payload: CreateApiKeyRequestDto,
      opts?: { idempotencyKey?: string }
    ) => Promise<ResourceState<ApiKeyDto>>;
  };
  apiClient?: {
    createApiKey: (payload: CreateApiKeyRequestDto) => Promise<ResourceState<ApiKeyDto>>;
  };
  group: GroupKeyTarget;
  saveLocalKeys: (map: Record<string, string>) => Promise<unknown>;
  keyName?: string;
}): Promise<CreateGroupKeyResult> {
  const { mcpClient, apiClient, group, saveLocalKeys } = params;
  const client = mcpClient || apiClient;
  const cleanName = String(params.keyName || buildDefaultBuzzKeyName(group)).trim() || `Buzz Grupo ${group.id}`;

  if (!client || typeof client.createApiKey !== "function") {
    return {
      ok: false,
      providerId: group.provider_id,
      groupId: group.id,
      error: `Cliente indisponível para criar chave de ${group.name}`,
    };
  }

  const res = await client.createApiKey({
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
