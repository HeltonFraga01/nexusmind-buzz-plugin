import test from "node:test";
import assert from "node:assert/strict";

function createMockReact() {
  const states = [];
  let cursor = 0;
  const effects = [];

  const React = {
    Fragment: Symbol.for("react.fragment"),
    createElement(type, props, ...children) {
      const flat = [];
      const push = (c) => {
        if (c === null || c === undefined || c === false || c === true) return;
        if (Array.isArray(c)) c.forEach(push);
        else flat.push(c);
      };
      children.forEach(push);
      return { type, props: props || {}, children: flat };
    },
    useState(init) {
      const idx = cursor++;
      if (states[idx] === undefined) {
        states[idx] = typeof init === "function" ? init() : init;
      }
      const setter = (val) => {
        states[idx] = typeof val === "function" ? val(states[idx]) : val;
      };
      return [states[idx], setter];
    },
    useMemo(fn) {
      return fn();
    },
    useCallback(fn) {
      return fn;
    },
    useRef(init) {
      const idx = cursor++;
      if (states[idx] === undefined) states[idx] = { current: init };
      return states[idx];
    },
    useEffect(fn) {
      effects.push(fn);
    },
  };

  function renderTree(Component, props = {}) {
    cursor = 0;
    effects.length = 0;
    const expand = (node) => {
      if (!node || typeof node !== "object") return node;
      if (Array.isArray(node)) return node.map(expand);
      if (typeof node.type === "function") {
        const rendered = node.type({ ...(node.props || {}), children: node.children });
        return expand(rendered);
      }
      if (node.children) {
        return { ...node, children: node.children.map(expand) };
      }
      return node;
    };
    const root = expand(React.createElement(Component, props));
    const cleanups = [];
    return {
      root,
      runEffects() {
        for (const fn of effects) {
          const ret = fn();
          if (typeof ret === "function") cleanups.push(ret);
        }
      },
      cleanup() {
        while (cleanups.length > 0) {
          const c = cleanups.pop();
          try {
            c();
          } catch {}
        }
      },
    };
  }

  return { React, renderTree };
}

function walk(node, visitor) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) walk(item, visitor);
    return;
  }
  visitor(node);
  if (Array.isArray(node.children)) {
    for (const child of node.children) walk(child, visitor);
  }
}

function collectText(node) {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join(" ");
  if (typeof node === "object" && Array.isArray(node.children)) {
    return node.children.map(collectText).join(" ");
  }
  return "";
}

test("T213: formatDiscoveryTlsError retorna null sem erro TLS e mensagem clara quando ha erro TLS", async () => {
  const { formatDiscoveryTlsError } = await import("./plugin.js");

  assert.equal(formatDiscoveryTlsError(null), null);
  assert.equal(
    formatDiscoveryTlsError({
      ok: true,
      apis: [{ provider: "nexusmind_openai", platform: "openai", online: true, rawCount: 12 }],
    }),
    null
  );

  const msgExplicit = formatDiscoveryTlsError({
    ok: false,
    error: "tls",
    errorMessage: "Falha de certificado TLS ao conectar ao gateway NexusMind.",
    tlsErrorCount: 2,
    apis: [{ provider: "nexusmind_openai", platform: "openai", online: false, rawCount: 0, error: "tls" }],
  });
  assert.ok(msgExplicit && msgExplicit.includes("TLS"));

  const msgFromApi = formatDiscoveryTlsError({
    ok: true,
    apis: [{ provider: "nexusmind_anthropic", platform: "anthropic", online: false, rawCount: 0, error: "tls" }],
  });
  assert.ok(msgFromApi && msgFromApi.includes("TLS") && msgFromApi.includes("anthropic"));
});

test("T213: runRouterDiscoveryEval falha explicitamente com mensagem TLS (nunca silencioso como 0 modelos)", async () => {
  const { runRouterDiscoveryEval } = await import("./plugin.js");

  const tlsReport = {
    ok: false,
    error: "tls",
    errorMessage: "Falha de certificado TLS ao conectar ao gateway NexusMind.",
    tlsErrorCount: 4,
    totalCatalog4Apis: 0,
    activeCandidates: 0,
    approvedCount: 0,
    apis: [
      { provider: "nexusmind_openai", platform: "openai", online: false, rawCount: 0, error: "tls", errorDetail: "CERTIFICATE_VERIFY_FAILED" },
    ],
  };

  const mockCtx = {
    host: {
      spawn: async (_cmd, opts) => {
        opts?.onStdout?.(JSON.stringify(tlsReport));
        return { exited: Promise.resolve(1) };
      },
    },
  };

  const res = await runRouterDiscoveryEval(mockCtx, { maxModels: 20 });
  assert.equal(res.ok, false);
  assert.ok(res.message.includes("TLS"), `Esperava mensagem TLS, recebeu: ${res.message}`);
  assert.ok(!res.message.includes("0 modelos no catálogo"), "Nao deve reportar sucesso silencioso com 0 modelos");
});

test("T213: LocalRouterTab exibe banner de erro TLS e pill Erro TLS em vez de 0 aprov. / 0 cat.", async () => {
  const { createLocalRouterTabComponent } = await import("./plugin.js");
  const { React, renderTree } = createMockReact();

  const healthPayload = {
    ok: true,
    status: 200,
    body: {
      ok: true,
      service: "nexusmind-local-router",
      version: "2.4.0",
      pid: 1234,
      uptime_sec: 42,
      open_circuits: {},
      open_provider_circuits: {},
      tierFallbackGroups: {},
      discovery_report: {
        ok: false,
        error: "tls",
        errorMessage: "Falha de certificado TLS ao conectar ao gateway NexusMind. Verifique certifi ou /etc/ssl/cert.pem.",
        tlsErrorCount: 1,
        updatedAt: "2026-12-09T20:00:00Z",
        totalCatalog4Apis: 0,
        apis: [
          {
            provider: "nexusmind_openai",
            platform: "openai",
            online: false,
            rawCount: 0,
            approvedCount: 0,
            error: "tls",
            errorDetail: "CERTIFICATE_VERIFY_FAILED",
          },
        ],
      },
    },
  };

  const metricsPayload = {
    ok: true,
    status: 200,
    body: {
      ok: true,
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
      recent_events: [],
    },
  };

  const ctx = {
    react: React,
    host: {
      spawn: async (_cmd, opts) => {
        const argStr = String((opts?.args || [])[0] || "");
        const payload = argStr.includes("--metrics-json") ? metricsPayload : healthPayload;
        opts?.onStdout?.(JSON.stringify(payload));
        return { exited: Promise.resolve(0) };
      },
    },
  };

  const LocalRouterTab = createLocalRouterTabComponent(ctx);
  const first = renderTree(LocalRouterTab, { models: [] });
  first.runEffects();
  try {
    await new Promise((r) => setTimeout(r, 20));
    const second = renderTree(LocalRouterTab, { models: [] });

    let bannerNode = null;
    walk(second.root, (n) => {
      if (n?.props?.["data-tls-error-banner"] === "true") bannerNode = n;
    });

    assert.ok(bannerNode, "Banner [data-tls-error-banner='true'] deve ser renderizado quando ha erro TLS");
    const fullText = collectText(second.root);
    assert.ok(fullText.includes("Erro de certificado TLS na descoberta"), "Titulo do banner TLS ausente");
    assert.ok(fullText.includes("openai: Erro TLS"), "Pill da API deve exibir 'openai: Erro TLS'");
    assert.ok(!fullText.includes("openai: 0 aprov. / 0 cat."), "Nao deve mascarar erro TLS como '0 aprov. / 0 cat.'");
  } finally {
    first.cleanup();
  }
});
