import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  OAUTH_TOKEN_URL,
  SESSION_EXPIRED_MESSAGE,
  DEFAULT_ACCOUNT_LABEL,
  createAccountSessionManager,
  resolveAccountDisplayLabel,
  createNexusMindMcpClient,
  NEXUSMIND_MCP_API_URL,
} from "./plugin.js";

/**
 * Cria um servidor fake de OAuth + MCP que reproduz a regra estrita do backend:
 *  - Access token dura 10 min (600 s)
 *  - Refresh token é rotacionado a cada refresh (consumeAndIssue)
 *  - Reenviar qualquer refresh_token já consumido revoga o grant inteiro (`invalid_grant`)
 *  - Registra ordem de persistência em disco vs resolução das Promises
 */
function createFakeOAuthMcpEnv(initialOpts = {}) {
  let nowMs = initialOpts.initialNowMs ?? 1_700_000_000_000;
  let tokenSeq = 1;
  let activeAccessToken = initialOpts.accessToken ?? "mcp_at_initial_1";
  let currentRefreshToken = initialOpts.refreshToken ?? "mcp_rt_initial_1";
  const clientId = initialOpts.clientId ?? "client_buzz_t175";
  const usedRefreshTokens = new Set();
  let grantRevoked = Boolean(initialOpts.grantRevoked);
  let nextRefreshMode = initialOpts.refreshMode ?? "ok"; // "ok" | "503" | "network_error" | "invalid_grant"
  let nextMcpMode = initialOpts.mcpMode ?? "ok"; // "ok" | "503" | "401_once"
  let refreshDelayMs = initialOpts.refreshDelayMs ?? 15;

  const refreshPosts = [];
  const mcpCalls = [];
  const eventLog = [];

  let sessionFileContent = JSON.stringify(
    {
      status: "authorized",
      client_id: clientId,
      started_at: Math.floor(nowMs / 1000) - (initialOpts.ageSec ?? 0),
      updated_at: Math.floor(nowMs / 1000) - (initialOpts.ageSec ?? 0),
      access_token: activeAccessToken,
      token_data: {
        access_token: activeAccessToken,
        refresh_token: currentRefreshToken,
        expires_in: initialOpts.expiresIn ?? 600,
        token_type: "Bearer",
        updated_at: Math.floor(nowMs / 1000) - (initialOpts.ageSec ?? 0),
      },
      ...(initialOpts.account ? { account: initialOpts.account } : {}),
    },
    null,
    2
  );

  const ctx = {
    host: {
      readFile: async (p) => {
        if (String(p).includes(".nexusmind_auth_session.json")) {
          if (sessionFileContent === null) {
            throw new Error("ENOENT");
          }
          return sessionFileContent;
        }
        throw new Error(`unexpected readFile: ${p}`);
      },
      writeFile: async (p, content) => {
        if (String(p).includes(".nexusmind_auth_session.json")) {
          sessionFileContent = String(content);
          const parsed = JSON.parse(sessionFileContent);
          eventLog.push({
            type: "disk_write",
            refresh_token: parsed?.token_data?.refresh_token ?? null,
            access_token: parsed?.access_token ?? null,
            account: parsed?.account ?? null,
          });
          return;
        }
        throw new Error(`unexpected writeFile: ${p}`);
      },
      request: async (req) => {
        if (req.url === OAUTH_TOKEN_URL && req.method === "POST") {
          const params = new URLSearchParams(String(req.body || ""));
          const rt = params.get("refresh_token") || "";
          const cid = params.get("client_id") || "";
          refreshPosts.push({ rt, cid, atMs: nowMs });
          eventLog.push({ type: "refresh_post", rt });

          if (refreshDelayMs > 0) {
            await new Promise((r) => setTimeout(r, refreshDelayMs));
          }

          if (nextRefreshMode === "network_error") {
            throw new Error("ECONNRESET");
          }
          if (nextRefreshMode === "503") {
            return {
              status: 503,
              body: JSON.stringify({ error: "service_unavailable", message: "Upstream 503" }),
            };
          }
          if (nextRefreshMode === "invalid_grant") {
            grantRevoked = true;
            return {
              status: 400,
              body: JSON.stringify({
                error: "invalid_grant",
                error_description: "refresh token expired or revoked",
              }),
            };
          }

          // Regra real do backend (consumeAndIssue): replay revoga o grant inteiro
          if (grantRevoked || usedRefreshTokens.has(rt) || rt !== currentRefreshToken) {
            grantRevoked = true;
            return {
              status: 400,
              body: JSON.stringify({
                error: "invalid_grant",
                error_description: "refresh token already used; grant revoked",
              }),
            };
          }

          usedRefreshTokens.add(rt);
          tokenSeq += 1;
          activeAccessToken = `mcp_at_rotated_${tokenSeq}`;
          currentRefreshToken = `mcp_rt_rotated_${tokenSeq}`;

          return {
            status: 200,
            body: JSON.stringify({
              access_token: activeAccessToken,
              refresh_token: currentRefreshToken,
              expires_in: 600,
              token_type: "Bearer",
            }),
          };
        }

        if (req.url === NEXUSMIND_MCP_API_URL && req.method === "POST") {
          const auth = String(req.headers?.Authorization || "");
          const bearer = auth.replace(/^Bearer\s+/i, "").trim();
          const parsedBody = JSON.parse(String(req.body || "{}"));
          const toolName = parsedBody?.params?.name || "unknown";
          mcpCalls.push({ toolName, bearer, atMs: nowMs });

          if (nextMcpMode === "503") {
            return {
              status: 503,
              body: JSON.stringify({ error: { message: "Service Unavailable" } }),
            };
          }

          if (grantRevoked || bearer !== activeAccessToken) {
            return {
              status: 401,
              body: JSON.stringify({ error: { message: "Invalid token" } }),
            };
          }

          if (toolName === "user_get_profile") {
            return {
              status: 200,
              body: JSON.stringify({
                jsonrpc: "2.0",
                id: parsedBody.id,
                result: {
                  structuredContent: {
                    id: 42,
                    username: "HeltonFraga01",
                    email: "helton@cortexx.ai",
                    balance: 123.45,
                  },
                },
              }),
            };
          }

          return {
            status: 200,
            body: JSON.stringify({
              jsonrpc: "2.0",
              id: parsedBody.id,
              result: {
                structuredContent: {
                  today_requests: 12,
                  total_requests: 420,
                  total_cost: 5.5,
                  total_actual_cost: 5.5,
                },
              },
            }),
          };
        }

        return { status: 404, body: "{}" };
      },
    },
  };

  return {
    ctx,
    getNowMs: () => nowMs,
    advanceSec: (sec) => {
      nowMs += sec * 1000;
    },
    setRefreshMode: (mode) => {
      nextRefreshMode = mode;
    },
    setMcpMode: (mode) => {
      nextMcpMode = mode;
    },
    forceServerInvalidateAccessToken: () => {
      // Simula access token expirado no servidor sem ainda ter passado do relógio local
      activeAccessToken = "mcp_at_expired_on_server_side";
    },
    getSessionJson: () => (sessionFileContent ? JSON.parse(sessionFileContent) : null),
    getRawSessionFile: () => sessionFileContent,
    getGrantRevoked: () => grantRevoked,
    getActiveAccessToken: () => activeAccessToken,
    getCurrentRefreshToken: () => currentRefreshToken,
    refreshPosts,
    mcpCalls,
    eventLog,
  };
}

test("T175 (a): 8 chamadas simultâneas com token vencido fazem 1 único POST de refresh, sem revogar grant, e persistem antes de resolver", async () => {
  // Token criado há 610 s (vencido)
  const env = createFakeOAuthMcpEnv({ ageSec: 610, refreshDelayMs: 25 });
  const mgr = createAccountSessionManager(env.ctx, { now: env.getNowMs });

  const resolvedOrder = [];
  const results = await Promise.all(
    Array.from({ length: 8 }, (_, idx) =>
      mgr.getAccessToken().then((tok) => {
        // No exato momento em que o caller recebe o token, o novo refresh_token JÁ deve estar em disco
        const onDisk = env.getSessionJson();
        resolvedOrder.push({
          idx,
          tok,
          diskRt: onDisk?.token_data?.refresh_token,
          diskAt: onDisk?.access_token,
        });
        return tok;
      })
    )
  );

  assert.equal(env.refreshPosts.length, 1, "deve fazer exatamente 1 POST de refresh para 8 chamadas simultâneas");
  assert.equal(env.getGrantRevoked(), false, "grant não pode ser revogado por replay");

  const expectedToken = env.getActiveAccessToken();
  for (const tok of results) {
    assert.equal(tok, expectedToken, "todas as 8 chamadas devem receber o mesmo token novo");
  }

  // Confirma que a gravação em disco aconteceu ANTES da resolução de todos os 8 callers
  const expectedRt = env.getCurrentRefreshToken();
  for (const item of resolvedOrder) {
    assert.equal(item.diskRt, expectedRt, `caller #${item.idx} já deve ver o novo refresh_token persistido em disco`);
    assert.equal(item.diskAt, expectedToken, `caller #${item.idx} já deve ver o novo access_token persistido em disco`);
  }
});

test("T175 (b): reabrir o plugin depois de 11 minutos renova 1 vez e a sessão continua válida em ciclos sucessivos", async () => {
  const env = createFakeOAuthMcpEnv({ ageSec: 0, refreshDelayMs: 5 });

  // Abertura 1 (token fresco: 0 refresh)
  const mgr1 = createAccountSessionManager(env.ctx, { now: env.getNowMs });
  const tok1 = await mgr1.getAccessToken();
  assert.equal(tok1, "mcp_at_initial_1");
  assert.equal(env.refreshPosts.length, 0);

  // Avança 11 minutos (660 s > 600 s) e simula reabertura do plugin (nova instância lendo do disco)
  env.advanceSec(11 * 60);
  const mgr2 = createAccountSessionManager(env.ctx, { now: env.getNowMs });
  const tok2 = await mgr2.getAccessToken();
  assert.equal(env.refreshPosts.length, 1, "deve renovar 1 vez ao reabrir após 11 min");
  assert.equal(tok2, env.getActiveAccessToken());
  assert.equal(env.getGrantRevoked(), false);

  // Usa o cliente MCP com o token renovado — deve responder live
  const mcp2 = createNexusMindMcpClient(env.ctx, {
    getToken: () => mgr2.getAccessToken(),
    sessionManager: mgr2,
    storage: null,
    now: env.getNowMs,
  });
  const prof = await mcp2.getProfile();
  assert.equal(prof.status, "live");
  assert.equal(prof.data?.username, "HeltonFraga01");

  // Avança mais 11 minutos (segundo ciclo) — sessão continua válida sem cair
  env.advanceSec(11 * 60);
  const mgr3 = createAccountSessionManager(env.ctx, { now: env.getNowMs });
  const tok3 = await mgr3.getAccessToken();
  assert.equal(env.refreshPosts.length, 2, "deve renovar 1 vez no segundo ciclo de 11 min");
  assert.equal(tok3, env.getActiveAccessToken());
  assert.equal(env.getGrantRevoked(), false);
});

test("T175 (c): 401 no MCP renova 1 vez (single-flight) e refaz a chamada 1 única vez", async () => {
  // Relógio local acha que token ainda é novo (ageSec=10), mas servidor já rejeita com 401
  const env = createFakeOAuthMcpEnv({ ageSec: 10, refreshDelayMs: 15 });
  env.forceServerInvalidateAccessToken();

  const mgr = createAccountSessionManager(env.ctx, { now: env.getNowMs });
  const mcp = createNexusMindMcpClient(env.ctx, {
    getToken: () => mgr.getAccessToken(),
    sessionManager: mgr,
    storage: null,
    now: env.getNowMs,
  });

  // 4 chamadas paralelas tomam 401 ao mesmo tempo -> 1 único refresh + 1 retry por chamada
  const [p1, p2, d1, d2] = await Promise.all([
    mcp.getProfile({ bypassCache: true }),
    mcp.getProfile({ bypassCache: true }),
    mcp.getDashboard({ bypassCache: true }),
    mcp.getDashboard({ bypassCache: true }),
  ]);

  assert.equal(env.refreshPosts.length, 1, "4 chamadas 401 paralelas devem disparar apenas 1 POST de refresh");
  assert.equal(env.getGrantRevoked(), false, "grant não pode ser revogado");
  assert.equal(p1.status, "live");
  assert.equal(p2.status, "live");
  assert.equal(d1.status, "live");
  assert.equal(d2.status, "live");
  // 4 chamadas iniciais (401) + 4 retries (200) = 8 chamadas MCP ao todo
  assert.equal(env.mcpCalls.length, 8);
});

test("T175 (d): invalid_grant transita para 'Sessão expirada. Clique em Conectar conta' sem loop de retry", async () => {
  const env = createFakeOAuthMcpEnv({
    ageSec: 650,
    refreshMode: "invalid_grant",
    account: { id: 42, username: "HeltonFraga01", email: "helton@cortexx.ai" },
  });

  const mgr = createAccountSessionManager(env.ctx, { now: env.getNowMs });
  const r1 = await mgr.getAccessTokenResult();
  assert.equal(r1.token, null);
  assert.equal(r1.expired, true);
  assert.equal(r1.error, SESSION_EXPIRED_MESSAGE);
  assert.equal(env.refreshPosts.length, 1);

  // Chamadas subsequentes (inclusive via MCP client) NÃO devem fazer novo POST de refresh (sem loop)
  const r2 = await mgr.getAccessTokenResult({ force: true });
  const r3 = await mgr.getAccessTokenResult();
  assert.equal(r2.expired, true);
  assert.equal(r3.expired, true);
  assert.equal(env.refreshPosts.length, 1, "não pode entrar em loop de retry após invalid_grant");

  const mcp = createNexusMindMcpClient(env.ctx, {
    getToken: () => mgr.getAccessToken(),
    sessionManager: mgr,
    storage: null,
    now: env.getNowMs,
  });
  const dash = await mcp.getDashboard({ bypassCache: true });
  assert.equal(dash.status, "error");
  assert.equal(dash.error?.http_status, 401);
  assert.equal(dash.error?.message, SESSION_EXPIRED_MESSAGE);
  assert.equal(env.refreshPosts.length, 1, "MCP client não pode reenviar refresh após invalid_grant");
});

test("T175 (e): erro 503 ou de rede durante refresh preserva a sessão salva intacta e recupera depois", async () => {
  const env = createFakeOAuthMcpEnv({
    ageSec: 650,
    refreshMode: "503",
    account: { id: 42, username: "HeltonFraga01", email: "helton@cortexx.ai" },
  });
  const beforeRaw = env.getRawSessionFile();

  const mgr = createAccountSessionManager(env.ctx, { now: env.getNowMs });
  const res503 = await mgr.getAccessTokenResult();

  assert.equal(res503.token, null);
  assert.equal(res503.expired, false, "503 não pode marcar sessão como expirada");
  assert.equal(res503.transientError, true);
  assert.equal(env.getRawSessionFile(), beforeRaw, "erro 503 nunca pode apagar ou sobrescrever a sessão salva");
  assert.equal(mgr.getState().expired, false);

  // Também testa erro de rede
  env.setRefreshMode("network_error");
  const resNet = await mgr.getAccessTokenResult();
  assert.equal(resNet.expired, false);
  assert.equal(resNet.transientError, true);
  assert.equal(env.getRawSessionFile(), beforeRaw, "erro de rede nunca pode apagar ou sobrescrever a sessão salva");

  // Quando o servidor volta a responder 200, o refresh_token intacto renova normalmente
  env.setRefreshMode("ok");
  const resOk = await mgr.getAccessTokenResult();
  assert.equal(resOk.expired, false);
  assert.equal(resOk.refreshed, true);
  assert.equal(resOk.token, env.getActiveAccessToken());
  assert.equal(env.getGrantRevoked(), false);
});

test("T175 (f): rótulo do topo preserva o nome salvo da conta quando a busca de perfil falha", async () => {
  const env = createFakeOAuthMcpEnv({ ageSec: 0 });
  const mgr = createAccountSessionManager(env.ctx, { now: env.getNowMs });
  const mcp = createNexusMindMcpClient(env.ctx, {
    getToken: () => mgr.getAccessToken(),
    sessionManager: mgr,
    storage: null,
    now: env.getNowMs,
  });

  // 1. Primeira carga bem-sucedida de user_get_profile persiste username/email/id na sessão
  const profLive = await mcp.getProfile({ bypassCache: true });
  assert.equal(profLive.status, "live");
  assert.equal(profLive.data?.username, "HeltonFraga01");

  // Aguarda microtask de persistência assíncrona do saveAccountIdentity
  await new Promise((r) => setTimeout(r, 15));

  const persisted = env.getSessionJson();
  assert.equal(persisted?.account?.id, 42);
  assert.equal(persisted?.account?.username, "HeltonFraga01");
  assert.equal(persisted?.account?.email, "helton@cortexx.ai");

  // 2. Reabertura com falha 503 no user_get_profile: rótulo usa identidade salva, nunca "Conta NexusMind"
  env.setMcpMode("503");
  const mgr2 = createAccountSessionManager(env.ctx, { now: env.getNowMs });
  const savedAcc = await mgr2.getSavedAccount();
  const mcp2 = createNexusMindMcpClient(env.ctx, {
    getToken: () => mgr2.getAccessToken(),
    sessionManager: mgr2,
    storage: null,
    now: env.getNowMs,
  });
  const profFailed = await mcp2.getProfile({ bypassCache: true });
  assert.equal(profFailed.status, "error");
  assert.equal(profFailed.data, null);

  const label = resolveAccountDisplayLabel(profFailed.data, savedAcc);
  assert.equal(label, "HeltonFraga01");
  assert.notEqual(label, DEFAULT_ACCOUNT_LABEL);

  // Fallback para email quando username não está presente
  assert.equal(
    resolveAccountDisplayLabel(null, { email: "helton@cortexx.ai" }),
    "helton@cortexx.ai"
  );
  // Só cai para "Conta NexusMind" quando realmente não há nem perfil nem conta salva
  assert.equal(resolveAccountDisplayLabel(null, null), DEFAULT_ACCOUNT_LABEL);
});

test("T175 GUARDA ESTÁTICA: sem refreshOAuthSession paralelo em src/index.tsx e sem tokens em localStorage", () => {
  const indexSrc = fs.readFileSync(path.resolve("src/index.tsx"), "utf8");
  const sessionSrc = fs.readFileSync(path.resolve("src/services/account-session.ts"), "utf8");

  assert.ok(
    !indexSrc.includes("const refreshOAuthSession"),
    "refreshOAuthSession paralelo deve ser removido de src/index.tsx"
  );
  assert.ok(
    indexSrc.includes("getAccountSessionManager"),
    "src/index.tsx deve rotear tokens pelo getAccountSessionManager"
  );
  assert.ok(
    indexSrc.includes("syncAuthorizedSession"),
    "handleStartOAuthFlow deve preservar refresh_token/client_id via syncAuthorizedSession"
  );
  assert.ok(
    !sessionSrc.includes('localStorage.setItem("nexusmind_mcp_token"'),
    "account-session.ts nunca pode salvar token em localStorage"
  );
  assert.ok(
    !sessionSrc.includes('localStorage.setItem("nexusmind_auth_session"'),
    "account-session.ts nunca pode salvar sessão em localStorage"
  );
});
