#!/usr/bin/env node
/**
 * Smoke manual (T176 / T176b) do pacote @nexusmind/pi-provider contra o runtime Pi 1.8.
 * - Suporta todas as APIs do contrato v1.1 (anthropic-messages, google-generative-ai,
 *   openai-completions, openai-responses) e provedores mistos (ex.: Antigravity).
 * - Usa PI_CODING_AGENT_DIR temporário (nunca escreve em ~/.pi/, ~/.config/goose/ ou ~/Library/).
 * - Lê chaves exclusivamente de variáveis de ambiente (authEnvVars do catálogo ou fallback).
 * - Nunca imprime chaves de API.
 */
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, "..");
const PI_PACKAGE_SRC = join(REPO_ROOT, "pi-package");
const DEFAULT_CATALOG = join(REPO_ROOT, "tests/fixtures/pi-catalog.t176.json");
const PI_HOST_NODE_MODULES =
  process.env.PI_HOST_NODE_MODULES ||
  "/Users/heltonfraga/.buzz/PLANS/pi-auditoria/pi-host-1.8/node_modules";

const dryRun = process.argv.includes("--dry-run");
const catalogArg = process.argv.find((a) => a.startsWith("--catalog="))?.slice("--catalog=".length);
const providerArg = process.argv.find((a) => a.startsWith("--provider="))?.slice("--provider=".length);
const catalogSource = catalogArg ? resolve(catalogArg) : DEFAULT_CATALOG;

if (!existsSync(join(PI_HOST_NODE_MODULES, "@earendil-works/pi-ai/package.json"))) {
  console.error(`Runtime Pi 1.8 não encontrado em ${PI_HOST_NODE_MODULES}`);
  process.exit(1);
}

const anchorUrl = pathToFileURL(join(PI_HOST_NODE_MODULES, "_anchor.mjs")).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@earendil-works/")) {
      return nextResolve(specifier, { ...context, parentURL: anchorUrl });
    }
    return nextResolve(specifier, context);
  },
});

const tempRoot = await mkdtemp(join(tmpdir(), "nexusmind-pi-smoke-"));
process.env.PI_CODING_AGENT_DIR = join(tempRoot, "pi-agent");

try {
  const pkgDir = join(tempRoot, "pi-package");
  await cp(PI_PACKAGE_SRC, pkgDir, { recursive: true });
  const catalogRaw = await readFile(catalogSource, "utf8");
  await writeFile(join(pkgDir, "catalog.json"), catalogRaw, "utf8");

  const durableMod = await import(pathToFileURL(join(pkgDir, "durable.mjs")).href);
  const { providers } = await durableMod.default();
  const { createModels } = await import("@earendil-works/pi-ai");

  const models = createModels();
  for (const prov of providers) {
    models.setProvider(prov);
  }

  const selectedProviders = providerArg
    ? providers.filter((p) => p.id === providerArg)
    : providers;

  const results = [];
  for (const prov of selectedProviders) {
    const provModels = prov.getModels();
    const firstModel = provModels[0];
    const auth = await models.getAuth(prov.id);
    if (!auth) {
      results.push({
        provider: prov.id,
        model: firstModel?.id ?? null,
        api: firstModel?.api ?? null,
        baseUrl: firstModel?.baseUrl ?? prov.baseUrl,
        modelCount: provModels.length,
        status: "skipped_no_env_key",
      });
      continue;
    }
    if (dryRun) {
      results.push({
        provider: prov.id,
        model: firstModel.id,
        api: firstModel.api,
        baseUrl: firstModel.baseUrl,
        modelCount: provModels.length,
        status: "ready_dry_run",
        authSource: auth.source,
      });
      continue;
    }

    const t0 = Date.now();
    const reply = await models.complete(
      firstModel,
      {
        messages: [{ role: "user", content: "Responda apenas: ok", timestamp: Date.now() }],
      },
      { maxTokens: 16 }
    );
    results.push({
      provider: prov.id,
      model: firstModel.id,
      api: firstModel.api,
      baseUrl: firstModel.baseUrl,
      stopReason: reply.stopReason,
      durationMs: Date.now() - t0,
      errorMessage: reply.errorMessage ?? null,
    });
  }

  console.log(JSON.stringify({ piDir: process.env.PI_CODING_AGENT_DIR, dryRun, results }, null, 2));
} finally {
  await rm(tempRoot, { recursive: true, force: true });
}
