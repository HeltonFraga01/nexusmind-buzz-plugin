import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createProvider, envApiKeyAuth } from "@earendil-works/pi-ai";
import { anthropicMessagesApi } from "@earendil-works/pi-ai/api/anthropic-messages.lazy";
import { openAICompletionsApi } from "@earendil-works/pi-ai/api/openai-completions.lazy";
import { openAIResponsesApi } from "@earendil-works/pi-ai/api/openai-responses.lazy";

const PACKAGE_DIR = dirname(fileURLToPath(import.meta.url));
const CATALOG_FILENAME = "catalog.json";

const API_FACTORIES = {
  "anthropic-messages": anthropicMessagesApi,
  "openai-completions": openAICompletionsApi,
  "openai-responses": openAIResponsesApi,
};

const DEFAULT_COMPAT_BY_API = {
  "openai-completions": {
    supportsStore: false,
    supportsDeveloperRole: false,
    supportsUsageInStreaming: true,
  },
  "openai-responses": {
    supportsLongCacheRetention: false,
  },
  "anthropic-messages": {
    supportsMessageThreads: false,
  },
};

const STANDARD_THINKING_LEVELS = ["minimal", "low", "medium", "high"];
const OPT_IN_THINKING_LEVELS = ["xhigh", "max"];
const ALLOWED_THINKING_KEYS = new Set(["off", "minimal", "low", "medium", "high", "xhigh", "max"]);
const ALLOWED_INPUT_MODALITIES = new Set(["text", "image"]);

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isPositiveFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isNonNegativeFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function buildEnvVarsForProvider(providerId) {
  const groupSegment = providerId
    .replace(/^nexusmind[_-]?/i, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toUpperCase();

  if (!groupSegment) {
    return ["NEXUSMIND_API_KEY"];
  }
  const groupVar = `NEXUSMIND_${groupSegment}_API_KEY`;
  return groupVar === "NEXUSMIND_API_KEY" ? [groupVar] : [groupVar, "NEXUSMIND_API_KEY"];
}

function buildAuthLabel(providerName) {
  const trimmed = providerName.trim();
  const base = /^nexusmind\b/i.test(trimmed) ? trimmed : `NexusMind ${trimmed}`;
  return /api key$/i.test(base) ? base : `${base} API key`;
}

function buildThinkingLevelMap(rawModel, reasoning) {
  if (!reasoning) return undefined;

  if (isPlainObject(rawModel.thinkingLevelMap)) {
    const out = {};
    for (const [key, val] of Object.entries(rawModel.thinkingLevelMap)) {
      if (!ALLOWED_THINKING_KEYS.has(key)) continue;
      if (val === null || typeof val === "string") {
        out[key] = val;
      }
    }
    return Object.keys(out).length > 0 ? out : undefined;
  }

  if (!Array.isArray(rawModel.thinkingLevels)) {
    return undefined;
  }

  const supported = new Set(
    rawModel.thinkingLevels
      .filter((lvl) => typeof lvl === "string")
      .map((lvl) => lvl.trim().toLowerCase())
      .filter((lvl) => ALLOWED_THINKING_KEYS.has(lvl))
  );

  const map = {};
  for (const lvl of STANDARD_THINKING_LEVELS) {
    if (!supported.has(lvl)) {
      map[lvl] = null;
    }
  }
  for (const lvl of OPT_IN_THINKING_LEVELS) {
    if (supported.has(lvl)) {
      map[lvl] = lvl;
    }
  }
  return Object.keys(map).length > 0 ? map : undefined;
}

function parseInputModalities(rawInput, providerId, modelId) {
  if (rawInput === undefined) {
    return ["text"];
  }
  if (!Array.isArray(rawInput)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): "input" must be an array`
    );
  }
  const filtered = rawInput.filter((item) => typeof item === "string" && ALLOWED_INPUT_MODALITIES.has(item));
  if (filtered.length === 0) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): "input" must include at least "text" or "image"`
    );
  }
  return Array.from(new Set(filtered));
}

function parseCost(rawCost, providerId, modelId) {
  if (rawCost === undefined) {
    return { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  }
  if (!isPlainObject(rawCost)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): "cost" must be an object`
    );
  }
  const fields = ["input", "output", "cacheRead", "cacheWrite"];
  const cost = {};
  for (const field of fields) {
    const val = rawCost[field];
    if (!isNonNegativeFiniteNumber(val)) {
      throw new Error(
        `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): "cost.${field}" must be a non-negative number`
      );
    }
    cost[field] = val;
  }
  return cost;
}

function buildModel(rawModel, providerId, api, baseUrl, index) {
  if (!isPlainObject(rawModel)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}": model at index ${index} must be an object`
    );
  }
  if (!isNonEmptyString(rawModel.id)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}": model at index ${index} is missing required field "id"`
    );
  }
  const modelId = rawModel.id.trim();

  if (!isNonEmptyString(rawModel.name)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): missing required field "name"`
    );
  }
  if (!isPositiveFiniteNumber(rawModel.contextWindow)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): missing or invalid required field "contextWindow"`
    );
  }
  if (!isPositiveFiniteNumber(rawModel.maxTokens)) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}" (model "${modelId}"): missing or invalid required field "maxTokens"`
    );
  }

  const reasoning = typeof rawModel.reasoning === "boolean" ? rawModel.reasoning : false;
  const input = parseInputModalities(rawModel.input, providerId, modelId);
  const cost = parseCost(rawModel.cost, providerId, modelId);
  const thinkingLevelMap = buildThinkingLevelMap(rawModel, reasoning);

  const defaultCompat = DEFAULT_COMPAT_BY_API[api] ?? {};
  const compat = isPlainObject(rawModel.compat)
    ? { ...defaultCompat, ...rawModel.compat }
    : { ...defaultCompat };

  const model = {
    id: modelId,
    name: rawModel.name.trim(),
    api,
    provider: providerId,
    baseUrl,
    reasoning,
    input,
    cost,
    contextWindow: rawModel.contextWindow,
    maxTokens: rawModel.maxTokens,
    compat,
  };

  if (thinkingLevelMap) {
    model.thinkingLevelMap = thinkingLevelMap;
  }

  return model;
}

function buildProvider(rawProvider, index) {
  if (!isPlainObject(rawProvider)) {
    throw new Error(`Invalid NexusMind catalog: provider at index ${index} must be an object`);
  }
  if (!isNonEmptyString(rawProvider.id)) {
    throw new Error(`Invalid NexusMind catalog: provider at index ${index} is missing required field "id"`);
  }
  const providerId = rawProvider.id.trim();

  if (!isNonEmptyString(rawProvider.name)) {
    throw new Error(`Invalid NexusMind catalog provider "${providerId}": missing required field "name"`);
  }
  if (!isNonEmptyString(rawProvider.api)) {
    throw new Error(`Invalid NexusMind catalog provider "${providerId}": missing required field "api"`);
  }
  const api = rawProvider.api.trim();
  const apiFactory = API_FACTORIES[api];
  if (!apiFactory) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}": unsupported api "${api}" (expected one of ${Object.keys(API_FACTORIES).join(", ")})`
    );
  }
  if (!isNonEmptyString(rawProvider.baseUrl)) {
    throw new Error(`Invalid NexusMind catalog provider "${providerId}": missing required field "baseUrl"`);
  }
  const baseUrl = rawProvider.baseUrl.trim();

  if (!Array.isArray(rawProvider.models) || rawProvider.models.length === 0) {
    throw new Error(
      `Invalid NexusMind catalog provider "${providerId}": "models" must be a non-empty array`
    );
  }

  const models = rawProvider.models.map((rawModel, mIdx) =>
    buildModel(rawModel, providerId, api, baseUrl, mIdx)
  );

  return createProvider({
    id: providerId,
    name: rawProvider.name.trim(),
    baseUrl,
    auth: {
      apiKey: envApiKeyAuth(buildAuthLabel(rawProvider.name), buildEnvVarsForProvider(providerId)),
    },
    api: apiFactory(),
    models,
  });
}

export default async function setup() {
  const catalogPath = join(PACKAGE_DIR, CATALOG_FILENAME);
  let rawText;
  try {
    rawText = await readFile(catalogPath, "utf8");
  } catch (err) {
    if (err && err.code === "ENOENT") {
      console.warn(
        `[@nexusmind/pi-provider] catalog.json not found at ${catalogPath}; returning 0 providers so Buzz keeps other agents running.`
      );
      return { providers: [] };
    }
    throw err;
  }

  const catalog = JSON.parse(rawText);
  if (!isPlainObject(catalog)) {
    throw new Error("Invalid NexusMind catalog: root must be a JSON object");
  }
  if (catalog.version !== 1) {
    throw new Error(
      `Invalid NexusMind catalog: unsupported version ${JSON.stringify(catalog.version)} (expected 1)`
    );
  }
  if (!Array.isArray(catalog.providers)) {
    throw new Error('Invalid NexusMind catalog: missing required array "providers"');
  }

  const providers = catalog.providers.map((rawProvider, index) => buildProvider(rawProvider, index));
  return { providers };
}
