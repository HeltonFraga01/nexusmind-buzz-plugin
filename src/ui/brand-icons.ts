// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND GATEWAY v3 — LOGOS OFICIAIS DE PROVEDORES (T167)
// - Detecta ícones/logos expostos pelo host Buzz em runtime (`ctx.ui`,
//   `ctx.ui.icons`, `ctx.reflect?.get?.("icons")`) e usa-os quando disponíveis.
// - Fallback em SVG inline monocromático (`currentColor`) para adaptação automática
//   a tema claro/escuro do host, sem preenchimento de fundo e sem cores hex fixas.
// - Cada SVG inline documenta origem e licença em comentário, alinhado ao NOTICE.md.
// ─────────────────────────────────────────────────────────────────────────────

export type BrandKey =
  | "claude"
  | "openai"
  | "gemini"
  | "grok"
  | "deepseek"
  | "glm"
  | "kimi"
  | "nvidia"
  | "minimax"
  | "qwen"
  | "mistral"
  | "llama"
  | "antigravity"
  | "unknown";

export interface HostBrandIconsRegistry {
  claude?: any;
  openai?: any;
  grok?: any;
  deepseek?: any;
  glm?: any;
  kimi?: any;
  goose?: any;
  pi?: any;
  hermes?: any;
  builderlab?: any;
  foundNames: string[];
}

const HOST_ICON_CANDIDATE_KEYS: Array<{
  brand: keyof Omit<HostBrandIconsRegistry, "foundNames">;
  keys: string[];
}> = [
  { brand: "claude", keys: ["ClaudeLogoArtwork", "ClaudeLogoIcon", "ClaudeIcon", "claude"] },
  { brand: "openai", keys: ["CodexLogoArtwork", "OpenAILogoArtwork", "OpenAILogoIcon", "openai", "codex"] },
  { brand: "grok", keys: ["GrokLogoIcon", "GrokLogoArtwork", "GrokIcon", "grok"] },
  { brand: "deepseek", keys: ["DeepSeekLogoIcon", "DeepSeekLogoArtwork", "DeepSeekIcon", "deepseek"] },
  { brand: "glm", keys: ["ZaiLogoIcon", "ZaiLogoArtwork", "ZaiIcon", "glm", "zai"] },
  { brand: "kimi", keys: ["KimiLogoIcon", "KimiLogoArtwork", "KimiIcon", "kimi"] },
  { brand: "goose", keys: ["GooseLogoIcon", "GooseLogoArtwork", "goose"] },
  { brand: "pi", keys: ["PiLogoIcon", "PiLogoArtwork", "pi"] },
  { brand: "hermes", keys: ["HermesLogoArtwork", "HermesLogoIcon", "hermes"] },
  { brand: "builderlab", keys: ["BuilderlabLogoIcon", "BuilderlabLogoArtwork", "builderlab"] },
];

let _loggedHostIconProbe = false;

export function detectHostBrandIcons(ctxOrUi: any): HostBrandIconsRegistry {
  const registry: HostBrandIconsRegistry = { foundNames: [] };
  if (!ctxOrUi || typeof ctxOrUi !== "object") return registry;

  const sources: Record<string, any>[] = [];
  try {
    const reflectedIcons = typeof ctxOrUi.reflect?.get === "function" ? ctxOrUi.reflect.get("icons") : null;
    if (reflectedIcons && typeof reflectedIcons === "object") sources.push(reflectedIcons);
  } catch {}
  try {
    const reflectedUi = typeof ctxOrUi.reflect?.get === "function" ? ctxOrUi.reflect.get("ui") : null;
    if (reflectedUi && typeof reflectedUi === "object") {
      sources.push(reflectedUi);
      if (reflectedUi.icons && typeof reflectedUi.icons === "object") sources.push(reflectedUi.icons);
    }
  } catch {}
  if (ctxOrUi.ui && typeof ctxOrUi.ui === "object") {
    sources.push(ctxOrUi.ui);
    if (ctxOrUi.ui.icons && typeof ctxOrUi.ui.icons === "object") sources.push(ctxOrUi.ui.icons);
  }
  if (ctxOrUi.icons && typeof ctxOrUi.icons === "object") {
    sources.push(ctxOrUi.icons);
  }
  // Caso o caller passe diretamente um objeto HostUIRegistry
  if (!ctxOrUi.ui && !ctxOrUi.reflect && !ctxOrUi.icons) {
    sources.push(ctxOrUi);
  }

  for (const { brand, keys } of HOST_ICON_CANDIDATE_KEYS) {
    for (const src of sources) {
      let matched = false;
      for (const k of keys) {
        const comp = src?.[k];
        if (typeof comp === "function") {
          registry[brand] = comp;
          if (!registry.foundNames.includes(k)) registry.foundNames.push(k);
          matched = true;
          break;
        }
      }
      if (matched) break;
    }
  }

  if (!_loggedHostIconProbe && sources.length > 0) {
    _loggedHostIconProbe = true;
    try {
      console.info(
        "[NEXUSMIND] Probe de ícones do host:",
        registry.foundNames.length > 0 ? registry.foundNames.join(", ") : "nenhum logo exposto; usando SVGs oficiais locais"
      );
    } catch {}
  }

  return registry;
}

export function resolveBrandFromModelOrPlatform(input: {
  model?: string | null;
  platform?: string | null;
  groupId?: string | null;
  groupLabel?: string | null;
}): BrandKey {
  const model = String(input.model || "").trim().toLowerCase();
  const platform = String(input.platform || "").trim().toLowerCase();
  const groupId = String(input.groupId || "").trim().toLowerCase();
  const groupLabel = String(input.groupLabel || "").trim().toLowerCase();

  // 1. Prioridade máxima: identificação pelo nome/ID do modelo
  if (model) {
    if (model.includes("claude") || model.startsWith("anthropic/")) return "claude";
    if (
      model.startsWith("gpt-") ||
      model.includes("/gpt-") ||
      /^o[134]($|[-_])/.test(model) ||
      model.includes("codex") ||
      model.startsWith("openai/") ||
      model.includes("chatgpt")
    ) {
      return "openai";
    }
    if (
      model.includes("gemini") ||
      model.includes("gemma") ||
      model.includes("imagen") ||
      model.startsWith("google/")
    ) {
      return "gemini";
    }
    if (model.includes("grok") || model.startsWith("xai/") || model.startsWith("x-ai/")) {
      return "grok";
    }
    if (model.includes("nemotron") || model.startsWith("nvidia/") || model.includes("nvidia-")) {
      return "nvidia";
    }
    if (model.includes("deepseek")) return "deepseek";
    if (model.includes("glm") || model.includes("zhipu") || model.startsWith("zai/") || model.startsWith("z-ai/")) {
      return "glm";
    }
    if (model.includes("kimi") || model.includes("moonshot")) return "kimi";
    if (model.includes("qwen") || model.includes("qwq")) return "qwen";
    if (model.includes("minimax")) return "minimax";
    if (
      model.includes("mistral") ||
      model.includes("mixtral") ||
      model.includes("codestral") ||
      model.includes("pixtral")
    ) {
      return "mistral";
    }
    if (model.includes("llama") || model.startsWith("meta-llama/") || model.startsWith("meta/")) {
      return "llama";
    }
  }

  // 2. Fallback pelo grupo / plataforma
  const hint = `${platform} ${groupId} ${groupLabel}`.trim();
  if (hint.includes("anthropic") || hint.includes("claude")) return "claude";
  if (hint.includes("openai") || hint.includes("codex")) return "openai";
  if (hint.includes("gemini") || hint.includes("google")) return "gemini";
  if (hint.includes("grok") || hint.includes("xai")) return "grok";
  if (hint.includes("deepseek")) return "deepseek";
  if (hint.includes("glm") || hint.includes("zai") || hint.includes("zhipu")) return "glm";
  if (hint.includes("kimi") || hint.includes("moonshot")) return "kimi";
  if (hint.includes("nvidia") || hint.includes("nemotron")) return "nvidia";
  if (hint.includes("minimax")) return "minimax";
  if (hint.includes("qwen")) return "qwen";
  if (hint.includes("mistral")) return "mistral";
  if (hint.includes("llama") || hint.includes("meta")) return "llama";
  if (hint.includes("antigravity")) return "antigravity";

  return "unknown";
}

export const BRAND_DISPLAY_NAMES: Record<BrandKey, string> = Object.freeze({
  claude: "Claude",
  openai: "OpenAI",
  gemini: "Gemini",
  grok: "Grok",
  deepseek: "DeepSeek",
  glm: "GLM",
  kimi: "Kimi",
  nvidia: "NVIDIA",
  minimax: "MiniMax",
  qwen: "Qwen",
  mistral: "Mistral",
  llama: "Llama",
  antigravity: "Antigravity",
  unknown: "Modelo",
});

export interface BrandIconProps {
  brand?: BrandKey;
  model?: string | null;
  platform?: string | null;
  groupId?: string | null;
  groupLabel?: string | null;
  size?: number;
  hostUI?: any;
  hostIcons?: HostBrandIconsRegistry | null;
  title?: string;
  className?: string;
}

function renderInlineBrandSvg(h: any, brand: BrandKey, size: number, label: string) {
  const baseSvgProps = {
    viewBox: "0 0 24 24",
    width: size,
    height: size,
    "aria-hidden": "true",
    focusable: "false",
    style: { display: "block", flexShrink: 0 },
  };

  switch (brand) {
    // Source: Anthropic / Claude starburst mark, alinhado ao HarnessLogos (ClaudeLogoArtwork) do @buzz/author (MIT/Apache-2.0)
    case "claude":
      return h(
        "svg",
        { ...baseSvgProps, fill: "currentColor" },
        h("path", {
          d: "M13.5 2h-3l-.8 7.2L3.5 6 2 8.6l6.6 3.4L2 15.4 3.5 18l6.2-3.2.8 7.2h3l.8-7.2 6.2 3.2 1.5-2.6-6.6-3.4 6.6-3.4-1.5-2.6-6.2 3.2-.8-7.2z",
        })
      );

    // Source: OpenAI Blossom mark, alinhado ao CodexLogoArtwork do @buzz/author (MIT/Apache-2.0)
    case "openai":
      return h(
        "svg",
        { ...baseSvgProps, fill: "currentColor" },
        h("path", {
          d: "M22.28 12.06a5.53 5.53 0 0 0-.47-2.92 5.58 5.58 0 0 0-3.32-2.88 5.6 5.6 0 0 0-1.63-.24 5.57 5.57 0 0 0-4.04 1.76l-.42.48-1.78-1.03a5.57 5.57 0 0 0-5.74.52 5.57 5.57 0 0 0-2.3 4.88 5.54 5.54 0 0 0 .46 2.92 5.57 5.57 0 0 0 3.32 2.88c.52.16 1.07.24 1.63.24a5.58 5.58 0 0 0 4.04-1.76l.42-.48 1.78 1.03a5.57 5.57 0 0 0 5.74-.52 5.58 5.58 0 0 0 2.3-4.89zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z",
        })
      );

    // Source: Google Gemini official 4-pointed astroid spark (Google Gemini Brand Guidelines)
    case "gemini":
      return h(
        "svg",
        { ...baseSvgProps, fill: "currentColor" },
        h("path", {
          d: "M12 2C12 7.52 7.52 12 2 12c5.48 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z",
        })
      );

    // Source: xAI Grok mark, alinhado ao GrokLogoIcon / GrokLogoArtwork do @buzz/author (MIT/Apache-2.0)
    case "grok":
      return h(
        "svg",
        { ...baseSvgProps, fill: "currentColor" },
        h("path", {
          d: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z",
        })
      );

    // Source: DeepSeek mark, alinhado ao DeepSeekLogoIcon do @buzz/author (MIT/Apache-2.0)
    case "deepseek":
      return h(
        "svg",
        {
          ...baseSvgProps,
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.85,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        h("path", { d: "M3 13c2.5-5 7-7.5 12-6 2.8.8 4.8 2.6 6 5-1.5 3.5-5 6-9.5 6C7 18 4 16 3 13z" }),
        h("circle", { cx: 14.5, cy: 11.5, r: 1.25, fill: "currentColor", stroke: "none" })
      );

    // Source: Z.ai / GLM geometric monogram, alinhado ao ZaiLogoIcon do @buzz/author (MIT/Apache-2.0)
    case "glm":
      return h(
        "svg",
        {
          ...baseSvgProps,
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 2,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        h("path", { d: "M5 6h14L5 18h14" })
      );

    // Source: Moonshot AI / Kimi mark, alinhado ao KimiLogoIcon do @buzz/author (MIT/Apache-2.0)
    case "kimi":
      return h(
        "svg",
        {
          ...baseSvgProps,
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.9,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        h("path", { d: "M6 4v16" }),
        h("path", { d: "M17 4l-8 8 8 8" }),
        h("circle", { cx: 18, cy: 5.5, r: 1.3, fill: "currentColor", stroke: "none" })
      );

    // Source: NVIDIA / Nemotron geometric eye-spiral mark (NVIDIA Brand Guidelines, uso identificatório)
    case "nvidia":
      return h(
        "svg",
        {
          ...baseSvgProps,
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.85,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        h("path", { d: "M3 12c2.8-4.5 6.8-6.5 11-5.5 3.4.8 5.8 3.2 7 5.5-2.6 4.2-6.6 6-11 5-2.7-.6-4.7-2.2-5.5-4.2 1.8-2 4.3-2.8 6.8-2.2 1.8.4 3.1 1.6 3.7 2.8" })
      );

    // Source: MiniMax geometric wave M mark (MiniMax Brand Guidelines, uso identificatório)
    case "minimax":
      return h(
        "svg",
        {
          ...baseSvgProps,
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.9,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        h("path", { d: "M3 17V8l4.5 5L12 7l4.5 6L21 8v9" })
      );

    // Source: Alibaba Qwen star-Q mark (Qwen Brand Guidelines, uso identificatório)
    case "qwen":
      return h(
        "svg",
        {
          ...baseSvgProps,
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.85,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        h("circle", { cx: 11.5, cy: 11.5, r: 6.5 }),
        h("path", { d: "M15.5 15.5L20 20" }),
        h("circle", { cx: 11.5, cy: 11.5, r: 1.75, fill: "currentColor", stroke: "none" })
      );

    // Source: Mistral AI 5-column M pixel mark (Mistral AI Brand Guidelines, uso identificatório)
    case "mistral":
      return h(
        "svg",
        { ...baseSvgProps, fill: "currentColor" },
        h("rect", { x: 3, y: 5, width: 3.2, height: 14, rx: 0.6 }),
        h("rect", { x: 17.8, y: 5, width: 3.2, height: 14, rx: 0.6 }),
        h("rect", { x: 6.7, y: 8.2, width: 3.2, height: 4.5, rx: 0.6 }),
        h("rect", { x: 14.1, y: 8.2, width: 3.2, height: 4.5, rx: 0.6 }),
        h("rect", { x: 10.4, y: 11.2, width: 3.2, height: 4.5, rx: 0.6 })
      );

    // Source: Meta / Llama infinity loop mark (Meta Brand Guidelines, uso identificatório)
    case "llama":
      return h(
        "svg",
        {
          ...baseSvgProps,
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.9,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        h("path", {
          d: "M7.5 16c-2.5 0-4-1.8-4-4s1.5-4 4-4c2.4 0 4.5 4 4.5 4s2.1 4 4.5 4c2.5 0 4-1.8 4-4s-1.5-4-4-4c-2.4 0-4.5 4-4.5 4s-2.1 4-4.5 4z",
        })
      );

    // Source: NexusMind Antigravity Bridge orbit/prism mark (MIT, interno)
    case "antigravity":
      return h(
        "svg",
        {
          ...baseSvgProps,
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.8,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        h("polygon", { points: "12 3 20 8.5 12 14 4 8.5 12 3" }),
        h("polyline", { points: "4 13.5 12 19 20 13.5" })
      );

    // Fallback neutro sem preenchimento de fundo (monograma neutro com iniciais)
    case "unknown":
    default: {
      const letter = (label || "M").trim().charAt(0).toUpperCase() || "M";
      return h(
        "svg",
        {
          ...baseSvgProps,
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.6,
        },
        h("rect", { x: 3.5, y: 3.5, width: 17, height: 17, rx: 4.5 }),
        h(
          "text",
          {
            x: 12,
            y: 15.2,
            textAnchor: "middle",
            fill: "currentColor",
            stroke: "none",
            fontSize: 10.5,
            fontWeight: 600,
            fontFamily: "inherit",
          },
          letter
        )
      );
    }
  }
}

export function renderBrandIcon(React: any, props: BrandIconProps) {
  const h = React.createElement;
  const brand =
    props.brand ||
    resolveBrandFromModelOrPlatform({
      model: props.model,
      platform: props.platform,
      groupId: props.groupId,
      groupLabel: props.groupLabel,
    });

  const rawSize = typeof props.size === "number" && Number.isFinite(props.size) ? props.size : 16;
  const size = Math.max(14, Math.min(24, Math.round(rawSize)));
  const brandTitle = props.title || BRAND_DISPLAY_NAMES[brand] || "Modelo";

  const hostIcons = props.hostIcons || (props.hostUI ? detectHostBrandIcons(props.hostUI) : null);
  const HostComp =
    hostIcons &&
    (brand === "claude"
      ? hostIcons.claude
      : brand === "openai"
      ? hostIcons.openai
      : brand === "grok"
      ? hostIcons.grok
      : brand === "deepseek"
      ? hostIcons.deepseek
      : brand === "glm"
      ? hostIcons.glm
      : brand === "kimi"
      ? hostIcons.kimi
      : null);

  const iconContent =
    typeof HostComp === "function"
      ? h(HostComp, { size })
      : renderInlineBrandSvg(h, brand, size, String(props.model || props.groupLabel || brandTitle));

  return h(
    "span",
    {
      className: props.className ? `nm-brand-logo ${props.className}` : "nm-brand-logo",
      "data-brand": brand,
      "data-host-icon": typeof HostComp === "function" ? "true" : "false",
      title: brandTitle,
      "aria-hidden": "true",
      style: {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: `${size}px`,
        height: `${size}px`,
        flexShrink: 0,
        color: "currentColor",
        verticalAlign: "middle",
        lineHeight: 1,
      },
    },
    iconContent
  );
}

export function createBrandIconComponent(React: any) {
  return function BrandIcon(props: BrandIconProps) {
    return renderBrandIcon(React, props);
  };
}
