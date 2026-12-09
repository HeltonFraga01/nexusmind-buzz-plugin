// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND ACCOUNT SESSION MANAGER (T175)
// Gerente único de token OAuth MCP para todo o plugin:
//  - Single-flight refresh: todas as chamadas simultâneas aguardam a mesma Promise
//  - Renovação proativa quando faltarem < 90s para expirar (token dura 10 min)
//  - Persiste o novo refresh_token em ~/.buzz/.nexusmind_auth_session.json (0600)
//    ANTES de resolver o novo access_token para os chamadores
//  - Nunca reenvia um refresh_token já consumido (evita revogação por replay)
//  - Só marca sessão expirada em `invalid_grant`; erros 5xx/rede preservam a sessão
//  - Persiste identidade da conta (id, username, email) para o rótulo do topo
// ─────────────────────────────────────────────────────────────────────────────

export const OAUTH_TOKEN_URL = "https://nexusmind.digital/api/v1/mcp/oauth/token";
export const PROACTIVE_REFRESH_MARGIN_SEC = 90;
export const DEFAULT_TOKEN_LIFETIME_SEC = 600;
export const SESSION_EXPIRED_MESSAGE = "Sessão expirada. Clique em Conectar conta";
export const DEFAULT_ACCOUNT_LABEL = "Conta NexusMind";

export const SESSION_FILE_PATHS = [
  "~/.buzz/.nexusmind_auth_session.json",
  "/Users/heltonfraga/.buzz/.nexusmind_auth_session.json",
];

export interface AccountSessionIdentity {
  id?: number;
  username?: string;
  email?: string;
  updated_at?: number;
}

export interface AccountTokenResult {
  token: string | null;
  expired: boolean;
  error: string | null;
  transientError: boolean;
  httpStatus: number | null;
  refreshed: boolean;
  account: AccountSessionIdentity | null;
}

export interface GetAccessTokenOptions {
  force?: boolean;
  failedToken?: string | null;
}

export interface AccountSessionManagerOptions {
  tokenUrl?: string;
  proactiveMarginSec?: number;
  timeoutMs?: number;
  userAgent?: string;
  now?: () => number;
}

export function extractAccountIdentity(sessionData: any): AccountSessionIdentity | null {
  if (!sessionData || typeof sessionData !== "object") return null;
  const src =
    sessionData.account && typeof sessionData.account === "object"
      ? sessionData.account
      : sessionData;
  const id = typeof src.id === "number" && Number.isFinite(src.id) ? src.id : undefined;
  const username =
    typeof src.username === "string" && src.username.trim().length > 0
      ? src.username.trim()
      : undefined;
  const email =
    typeof src.email === "string" && src.email.trim().length > 0
      ? src.email.trim()
      : undefined;
  const updated_at =
    typeof src.updated_at === "number" && Number.isFinite(src.updated_at)
      ? src.updated_at
      : undefined;

  if (id === undefined && !username && !email) return null;
  return {
    ...(id !== undefined ? { id } : {}),
    ...(username ? { username } : {}),
    ...(email ? { email } : {}),
    ...(updated_at !== undefined ? { updated_at } : {}),
  };
}

export function resolveAccountDisplayLabel(
  profile?: { username?: string | null; email?: string | null } | null,
  savedAccount?: AccountSessionIdentity | null
): string {
  const candidates = [
    profile?.username,
    profile?.email,
    savedAccount?.username,
    savedAccount?.email,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.trim().length > 0) {
      return c.trim();
    }
  }
  return DEFAULT_ACCOUNT_LABEL;
}

export async function readPrivateSessionFile(ctx: any): Promise<{ path: string; data: any } | null> {
  if (!ctx?.host?.readFile) return null;
  for (const p of SESSION_FILE_PATHS) {
    try {
      const raw = await ctx.host.readFile(p);
      if (!raw) continue;
      const text = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
      const data = JSON.parse(text);
      if (data && typeof data === "object") {
        return { path: p, data };
      }
    } catch {}
  }
  return null;
}

export async function writePrivateSessionData(ctx: any, sessionData: any): Promise<boolean> {
  // C2: nunca persiste access_token/refresh_token em localStorage da WebView.
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem("nexusmind_mcp_token");
      localStorage.removeItem("nexusmind_auth_session");
    }
  } catch {}
  const serialized = JSON.stringify(sessionData, null, 2);
  if (ctx?.host?.spawn) {
    try {
      const pyScript = `
import os, json
path = os.path.expanduser("~/.buzz/.nexusmind_auth_session.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
content = ${JSON.stringify(serialized)}
fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as f:
    f.write(content)
os.chmod(path, 0o600)
`;
      const proc = await ctx.host.spawn("python", { args: [pyScript] });
      const code = await proc.exited;
      if (code === 0) return true;
    } catch {}
  }
  for (const p of SESSION_FILE_PATHS) {
    try {
      if ((ctx?.host as any)?.writeFile) {
        await (ctx.host as any).writeFile(p, serialized);
        return true;
      }
    } catch {}
  }
  return false;
}

function getSessionAccessToken(sessionData: any): string {
  const tok =
    sessionData?.access_token ||
    sessionData?.token ||
    sessionData?.token_data?.access_token;
  return typeof tok === "string" ? tok.trim() : "";
}

function getSessionRefreshToken(sessionData: any): string {
  const rt = sessionData?.token_data?.refresh_token || sessionData?.refresh_token;
  return typeof rt === "string" ? rt.trim() : "";
}

function getSessionClientId(sessionData: any): string {
  const cid = sessionData?.client_id || sessionData?.token_data?.client_id;
  return typeof cid === "string" ? cid.trim() : "";
}

function getSessionUpdatedAtSec(sessionData: any): number {
  const candidates = [
    sessionData?.token_data?.updated_at,
    sessionData?.updated_at,
    sessionData?.started_at,
  ];
  for (const v of candidates) {
    const n = Number(v);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return 0;
}

function getSessionExpiresInSec(sessionData: any): number {
  const raw = sessionData?.token_data?.expires_in ?? sessionData?.expires_in;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_TOKEN_LIFETIME_SEC;
}

function isInvalidGrantResponse(status: number, rawBody?: string | null): boolean {
  if (status !== 400 && status !== 401) return false;
  const text = String(rawBody || "").trim();
  if (!text) return false;
  try {
    const parsed = JSON.parse(text);
    const errCode = String(parsed?.error || parsed?.code || "").toLowerCase();
    const errDesc = String(parsed?.error_description || parsed?.message || "").toLowerCase();
    if (errCode === "invalid_grant" || errDesc.includes("invalid_grant")) {
      return true;
    }
  } catch {}
  return text.toLowerCase().includes("invalid_grant");
}

export function createAccountSessionManager(
  ctx: any,
  opts: AccountSessionManagerOptions = {}
) {
  const tokenUrl = opts.tokenUrl || OAUTH_TOKEN_URL;
  const proactiveMarginSec = opts.proactiveMarginSec ?? PROACTIVE_REFRESH_MARGIN_SEC;
  const timeoutMs = opts.timeoutMs ?? 15000;
  const userAgent = opts.userAgent ?? "BuzzDesktop/NexusMindPlugin";
  const nowMs = opts.now ?? (() => Date.now());

  let inFlightRefresh: Promise<AccountTokenResult> | null = null;
  let cachedSession: any | null = null;
  let sessionExpired = false;
  let expiredRefreshToken: string | null = null;
  const consumedRefreshTokens = new Set<string>();

  async function readLatestSession(): Promise<any | null> {
    const fromDisk = await readPrivateSessionFile(ctx);
    const diskData = fromDisk?.data ?? null;

    if (diskData && cachedSession) {
      const diskUpdated = getSessionUpdatedAtSec(diskData);
      const cacheUpdated = getSessionUpdatedAtSec(cachedSession);
      const diskRt = getSessionRefreshToken(diskData);
      const cacheRt = getSessionRefreshToken(cachedSession);

      // Se o arquivo em disco foi atualizado externamente (ex.: novo login OAuth via mcp_auth.py)
      if (diskUpdated > cacheUpdated || (diskRt && diskRt !== cacheRt && !consumedRefreshTokens.has(diskRt))) {
        cachedSession = diskData;
      }
      return cachedSession;
    }

    if (diskData) {
      cachedSession = diskData;
      return diskData;
    }

    return cachedSession;
  }

  function clearExpiredIfNewSession(sessionData: any): void {
    if (!sessionExpired || !sessionData) return;
    const rt = getSessionRefreshToken(sessionData);
    if (rt && rt !== expiredRefreshToken && !consumedRefreshTokens.has(rt)) {
      sessionExpired = false;
      expiredRefreshToken = null;
    }
  }

  async function performSingleFlightRefresh(
    sessionData: any,
    refreshToken: string,
    clientId: string
  ): Promise<AccountTokenResult> {
    const account = extractAccountIdentity(sessionData);

    if (!ctx?.host?.request) {
      return {
        token: null,
        expired: false,
        error: "ctx.host.request indisponível para renovar sessão",
        transientError: true,
        httpStatus: null,
        refreshed: false,
        account,
      };
    }

    const formBody = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: clientId,
    }).toString();

    try {
      const resp = await ctx.host.request({
        url: tokenUrl,
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
          "User-Agent": userAgent,
        },
        body: formBody,
        timeoutMs,
      });

      if (resp.status >= 200 && resp.status < 300 && resp.body) {
        let tokenInfo: any = null;
        try {
          tokenInfo = JSON.parse(resp.body);
        } catch {
          return {
            token: null,
            expired: false,
            error: "Resposta inválida ao renovar token OAuth",
            transientError: true,
            httpStatus: resp.status,
            refreshed: false,
            account,
          };
        }

        const newAccessToken =
          typeof tokenInfo?.access_token === "string" ? tokenInfo.access_token.trim() : "";
        if (!newAccessToken) {
          return {
            token: null,
            expired: false,
            error: "Servidor OAuth não retornou access_token",
            transientError: true,
            httpStatus: resp.status,
            refreshed: false,
            account,
          };
        }

        const newRefreshToken =
          typeof tokenInfo?.refresh_token === "string" && tokenInfo.refresh_token.trim().length > 0
            ? tokenInfo.refresh_token.trim()
            : refreshToken;
        const expiresIn =
          typeof tokenInfo?.expires_in === "number" && tokenInfo.expires_in > 0
            ? tokenInfo.expires_in
            : getSessionExpiresInSec(sessionData);
        const nowSec = Math.floor(nowMs() / 1000);

        // Marca o refresh_token antigo como consumido para nunca ser reenviado
        if (newRefreshToken !== refreshToken) {
          consumedRefreshTokens.add(refreshToken);
        }

        const nextSession = {
          ...sessionData,
          status: "authorized",
          client_id: clientId,
          access_token: newAccessToken,
          token: newAccessToken,
          updated_at: nowSec,
          token_data: {
            ...(sessionData.token_data && typeof sessionData.token_data === "object"
              ? sessionData.token_data
              : {}),
            access_token: newAccessToken,
            refresh_token: newRefreshToken,
            expires_in: expiresIn,
            token_type: tokenInfo?.token_type || sessionData?.token_data?.token_type || "Bearer",
            updated_at: nowSec,
          },
          ...(account ? { account } : {}),
        };

        // REGRA CRÍTICA (T175): persistir o novo refresh_token ANTES de resolver o novo access_token
        await writePrivateSessionData(ctx, nextSession);
        cachedSession = nextSession;
        sessionExpired = false;
        expiredRefreshToken = null;

        return {
          token: newAccessToken,
          expired: false,
          error: null,
          transientError: false,
          httpStatus: resp.status,
          refreshed: true,
          account,
        };
      }

      if (isInvalidGrantResponse(resp.status, resp.body)) {
        consumedRefreshTokens.add(refreshToken);
        sessionExpired = true;
        expiredRefreshToken = refreshToken;
        return {
          token: null,
          expired: true,
          error: SESSION_EXPIRED_MESSAGE,
          transientError: false,
          httpStatus: resp.status,
          refreshed: false,
          account,
        };
      }

      // Erros 5xx ou outros erros transitórios: NUNCA apagar ou sobrescrever a sessão salva
      return {
        token: null,
        expired: false,
        error: `Falha temporária ao renovar sessão (HTTP ${resp.status})`,
        transientError: true,
        httpStatus: resp.status,
        refreshed: false,
        account,
      };
    } catch (err: any) {
      // Erro de rede / timeout: NUNCA apagar ou sobrescrever a sessão salva
      return {
        token: null,
        expired: false,
        error: err?.message ? String(err.message) : "Erro de rede ao renovar sessão",
        transientError: true,
        httpStatus: null,
        refreshed: false,
        account,
      };
    }
  }

  async function getAccessTokenResult(
    reqOpts: GetAccessTokenOptions = {}
  ): Promise<AccountTokenResult> {
    // 1. Single-flight: se já existe um refresh em voo, todos os chamadores aguardam a mesma Promise
    if (inFlightRefresh) {
      return inFlightRefresh;
    }

    const sessionData = await readLatestSession();
    clearExpiredIfNewSession(sessionData);

    const account = extractAccountIdentity(sessionData);

    if (sessionExpired) {
      return {
        token: null,
        expired: true,
        error: SESSION_EXPIRED_MESSAGE,
        transientError: false,
        httpStatus: 401,
        refreshed: false,
        account,
      };
    }

    if (!sessionData) {
      return {
        token: null,
        expired: false,
        error: null,
        transientError: false,
        httpStatus: null,
        refreshed: false,
        account: null,
      };
    }

    const accessToken = getSessionAccessToken(sessionData);
    const refreshToken = getSessionRefreshToken(sessionData);
    const clientId = getSessionClientId(sessionData);
    const updatedAtSec = getSessionUpdatedAtSec(sessionData);
    const expiresInSec = getSessionExpiresInSec(sessionData);
    const nowSec = Math.floor(nowMs() / 1000);
    const remainingSec = expiresInSec - (nowSec - updatedAtSec);

    // Se um chamador pediu force refresh por causa de um token antigo que tomou 401,
    // mas outra chamada já atualizou a sessão com um token novo e saudável, devolve o novo.
    const failedTok = typeof reqOpts.failedToken === "string" ? reqOpts.failedToken.trim() : "";
    if (
      reqOpts.force &&
      failedTok &&
      accessToken &&
      accessToken !== failedTok &&
      remainingSec >= proactiveMarginSec
    ) {
      return {
        token: accessToken,
        expired: false,
        error: null,
        transientError: false,
        httpStatus: null,
        refreshed: true,
        account,
      };
    }

    const canRefresh = Boolean(refreshToken && clientId);
    const needsProactiveRefresh = canRefresh && remainingSec < proactiveMarginSec;
    const shouldRefresh = Boolean(reqOpts.force || needsProactiveRefresh);

    if (!shouldRefresh) {
      return {
        token: accessToken || null,
        expired: false,
        error: null,
        transientError: false,
        httpStatus: null,
        refreshed: false,
        account,
      };
    }

    if (!canRefresh) {
      // Sessão sem refresh_token (ex.: API key manual)
      return {
        token: reqOpts.force ? null : accessToken || null,
        expired: false,
        error: null,
        transientError: false,
        httpStatus: null,
        refreshed: false,
        account,
      };
    }

    // Proteção absoluta anti-replay: nunca reenviar um refresh_token já consumido
    if (consumedRefreshTokens.has(refreshToken)) {
      return {
        token: null,
        expired: sessionExpired,
        error: sessionExpired ? SESSION_EXPIRED_MESSAGE : "Refresh token já utilizado",
        transientError: !sessionExpired,
        httpStatus: sessionExpired ? 401 : null,
        refreshed: false,
        account,
      };
    }

    // Re-checa inFlightRefresh após o await de leitura do disco (evita corrida entre 8 chamadas simultâneas)
    if (inFlightRefresh) {
      return inFlightRefresh;
    }

    const pending = performSingleFlightRefresh(sessionData, refreshToken, clientId).finally(() => {
      if (inFlightRefresh === pending) {
        inFlightRefresh = null;
      }
    });
    inFlightRefresh = pending;
    return pending;
  }

  async function getAccessToken(reqOpts: GetAccessTokenOptions = {}): Promise<string | null> {
    const res = await getAccessTokenResult(reqOpts);
    return res.token;
  }

  async function saveAccountIdentity(profile: {
    id?: number;
    username?: string;
    email?: string;
  }): Promise<boolean> {
    if (!profile || typeof profile !== "object") return false;
    const nextId =
      typeof profile.id === "number" && Number.isFinite(profile.id) ? profile.id : undefined;
    const nextUsername =
      typeof profile.username === "string" && profile.username.trim().length > 0
        ? profile.username.trim()
        : undefined;
    const nextEmail =
      typeof profile.email === "string" && profile.email.trim().length > 0
        ? profile.email.trim()
        : undefined;

    if (nextId === undefined && !nextUsername && !nextEmail) return false;

    // Aguarda eventual refresh em voo para nunca sobrescrever tokens recém-rotacionados
    if (inFlightRefresh) {
      try {
        await inFlightRefresh;
      } catch {}
    }

    const current = await readLatestSession();
    if (!current || typeof current !== "object") return false;

    const existing = extractAccountIdentity(current);
    const mergedAccount: AccountSessionIdentity = {
      ...(existing?.id !== undefined ? { id: existing.id } : {}),
      ...(existing?.username ? { username: existing.username } : {}),
      ...(existing?.email ? { email: existing.email } : {}),
      ...(nextId !== undefined ? { id: nextId } : {}),
      ...(nextUsername ? { username: nextUsername } : {}),
      ...(nextEmail ? { email: nextEmail } : {}),
      updated_at: Math.floor(nowMs() / 1000),
    };

    if (
      existing &&
      existing.id === mergedAccount.id &&
      existing.username === mergedAccount.username &&
      existing.email === mergedAccount.email
    ) {
      return true;
    }

    const nextSession = {
      ...current,
      account: mergedAccount,
    };

    const ok = await writePrivateSessionData(ctx, nextSession);
    if (ok) {
      cachedSession = nextSession;
    }
    return ok;
  }

  async function getSavedAccount(): Promise<AccountSessionIdentity | null> {
    const sessionData = await readLatestSession();
    return extractAccountIdentity(sessionData);
  }

  async function syncAuthorizedSession(partial: {
    access_token: string;
    source?: string;
    refresh_token?: string;
    client_id?: string;
    expires_in?: number;
  }): Promise<boolean> {
    if (inFlightRefresh) {
      try {
        await inFlightRefresh;
      } catch {}
    }

    const existing = (await readPrivateSessionFile(ctx))?.data || {};
    const nowSec = Math.floor(nowMs() / 1000);
    const mergedTokenData = {
      ...(existing.token_data && typeof existing.token_data === "object"
        ? existing.token_data
        : {}),
      access_token: partial.access_token,
      ...(partial.refresh_token ? { refresh_token: partial.refresh_token } : {}),
      ...(partial.expires_in ? { expires_in: partial.expires_in } : {}),
      updated_at: nowSec,
    };

    const nextSession = {
      ...existing,
      status: "authorized",
      access_token: partial.access_token,
      token: partial.access_token,
      ...(partial.client_id ? { client_id: partial.client_id } : {}),
      ...(partial.source ? { source: partial.source } : {}),
      updated_at: nowSec,
      token_data: mergedTokenData,
    };

    sessionExpired = false;
    expiredRefreshToken = null;
    consumedRefreshTokens.clear();

    const ok = await writePrivateSessionData(ctx, nextSession);
    cachedSession = nextSession;
    return ok;
  }

  function reset(): void {
    inFlightRefresh = null;
    cachedSession = null;
    sessionExpired = false;
    expiredRefreshToken = null;
    consumedRefreshTokens.clear();
  }

  function getState(): { expired: boolean; error: string | null; inFlight: boolean } {
    return {
      expired: sessionExpired,
      error: sessionExpired ? SESSION_EXPIRED_MESSAGE : null,
      inFlight: Boolean(inFlightRefresh),
    };
  }

  return {
    getAccessToken,
    getAccessTokenResult,
    saveAccountIdentity,
    getSavedAccount,
    syncAuthorizedSession,
    reset,
    getState,
  };
}

export type AccountSessionManager = ReturnType<typeof createAccountSessionManager>;

const _managersByCtx = new WeakMap<object, AccountSessionManager>();

export function getAccountSessionManager(
  ctx: any,
  opts?: AccountSessionManagerOptions
): AccountSessionManager {
  if (ctx && (typeof ctx === "object" || typeof ctx === "function")) {
    let existing = _managersByCtx.get(ctx);
    if (!existing) {
      existing = createAccountSessionManager(ctx, opts);
      _managersByCtx.set(ctx, existing);
    }
    return existing;
  }
  return createAccountSessionManager(ctx, opts);
}

export function resetAccountSessionManager(ctx: any): void {
  if (ctx && (typeof ctx === "object" || typeof ctx === "function")) {
    const existing = _managersByCtx.get(ctx);
    if (existing) {
      existing.reset();
    }
    _managersByCtx.delete(ctx);
  }
}

export async function loadPersistedAccountToken(ctx: any): Promise<string | null> {
  return getAccountSessionManager(ctx).getAccessToken();
}
