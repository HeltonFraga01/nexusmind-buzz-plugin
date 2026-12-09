import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  createModelsTabComponent,
  MODELS_TAB_CSS,
  resolveShortGroupLabel,
  resolveBrandFromModelOrPlatform,
  detectHostBrandIcons,
  renderBrandIcon,
  OFFICIAL_ARTWORK,
  BRAND_DISPLAY_NAMES,
  renderIconAction,
  ICON_ACTION_CSS,
  getModelGroups,
  accountGroupsToMap,
} from "./plugin.js";

function createFakeReact() {
  const states = [];
  let cursor = 0;
  return {
    Fragment: Symbol.for("react.fragment"),
    createElement(type, props, ...children) {
      return {
        type,
        props: {
          ...(props || {}),
          children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false),
        },
      };
    },
    useState(initial) {
      const idx = cursor++;
      if (!(idx in states)) states[idx] = typeof initial === "function" ? initial() : initial;
      const setState = (val) => {
        states[idx] = typeof val === "function" ? val(states[idx]) : val;
      };
      return [states[idx], setState];
    },
    useMemo(fn) {
      return fn();
    },
    useEffect() {},
    useRef(val) {
      return { current: val };
    },
    resetCursor() {
      cursor = 0;
    },
  };
}

function collectNodes(node, predicate, out = []) {
  if (!node || typeof node !== "object") return out;
  if (predicate(node)) out.push(node);
  for (const ch of node.props?.children || []) {
    if (ch && typeof ch === "object") collectNodes(ch, predicate, out);
  }
  return out;
}

function collectText(node) {
  if (node === null || node === undefined || node === false) return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join(" ");
  if (typeof node === "object" && node.props?.children) return collectText(node.props.children);
  return "";
}

test("T167: mapeamento de marcas (OpenAI, Claude, Gemini, Grok, DeepSeek, GLM, Kimi, NVIDIA, MiniMax, Qwen, Mistral, Llama, Antigravity, fallback)", () => {
  assert.equal(resolveBrandFromModelOrPlatform({ model: "claude-sonnet-4-6" }), "claude");
  assert.equal(resolveBrandFromModelOrPlatform({ model: "gpt-5.4" }), "openai");
  assert.equal(resolveBrandFromModelOrPlatform({ model: "o3-mini" }), "openai");
  assert.equal(resolveBrandFromModelOrPlatform({ model: "gemini-2.5-flash" }), "gemini");
  assert.equal(resolveBrandFromModelOrPlatform({ model: "grok-4.5" }), "grok");
  assert.equal(resolveBrandFromModelOrPlatform({ model: "deepseek-r1" }), "deepseek");
  assert.equal(resolveBrandFromModelOrPlatform({ model: "glm-5" }), "glm");
  assert.equal(resolveBrandFromModelOrPlatform({ model: "kimi-k2.5" }), "kimi");
  assert.equal(resolveBrandFromModelOrPlatform({ model: "nvidia/nemotron-3-super" }), "nvidia");
  assert.equal(resolveBrandFromModelOrPlatform({ model: "minimax-m2.5" }), "minimax");
  assert.equal(resolveBrandFromModelOrPlatform({ model: "qwen3-coder" }), "qwen");
  assert.equal(resolveBrandFromModelOrPlatform({ model: "mistral-large-2" }), "mistral");
  assert.equal(resolveBrandFromModelOrPlatform({ model: "codestral-latest" }), "mistral");
  assert.equal(resolveBrandFromModelOrPlatform({ model: "magistral-medium" }), "mistral");
  assert.equal(resolveBrandFromModelOrPlatform({ model: "meta-llama/llama-4" }), "llama");
  assert.equal(resolveBrandFromModelOrPlatform({ model: "gemma-3-27b" }), "google");
  assert.equal(resolveBrandFromModelOrPlatform({ groupId: "nexusmind_antigravity" }), "antigravity");
  assert.equal(resolveBrandFromModelOrPlatform({ model: "modelo-desconhecido-xyz" }), "unknown");
});

test("T167: probe de icones do host e renderBrandIcon usa componente do host ou SVG currentColor sem fundo", () => {
  const React = createFakeReact();
  const FakeHostClaude = (props) => React.createElement("host-claude", props);
  const hostIcons = detectHostBrandIcons({ ui: { icons: { ClaudeLogoArtwork: FakeHostClaude } } });
  assert.equal(hostIcons.claude, FakeHostClaude);

  const hostNode = renderBrandIcon(React, { model: "claude-sonnet-4-6", hostIcons, size: 16 });
  assert.equal(hostNode.props["data-host-icon"], "true");

  const geminiNode = renderBrandIcon(React, { model: "gemini-2.5-flash", hostIcons, size: 16 });
  assert.equal(geminiNode.props["data-host-icon"], "false");
  assert.equal(geminiNode.props["data-official-artwork"], "true");
  assert.equal(geminiNode.props["data-brand"], "gemini");

  const unknownNode = renderBrandIcon(React, { model: "modelo-desconhecido-xyz", hostIcons, size: 16 });
  assert.equal(unknownNode.props["data-official-artwork"], "false");
  assert.equal(unknownNode.props["data-brand"], "unknown");
});

test("T167: IconAction usa host IconButton/Tooltip quando disponivel e fallback acessivel >= 28px", () => {
  const React = createFakeReact();
  let capturedHostProps = null;
  const FakeIconButton = (p) => {
    capturedHostProps = p;
    return React.createElement("host-icon-btn", p);
  };
  const FakeTooltip = (p) => React.createElement("host-tooltip", p, ...(p.children || []));

  const hostTree = renderIconAction(React, {
    kind: "vip",
    "aria-label": "Modo VIP para gpt-5.4",
    title: "VIP",
    active: true,
    hostUI: { IconButton: FakeIconButton, Tooltip: FakeTooltip },
    onClick: () => {},
  });
  assert.equal(hostTree.type, FakeTooltip);
  const hostBtnNode = hostTree.props.children[0];
  assert.equal(hostBtnNode.type, FakeIconButton);
  capturedHostProps = hostBtnNode.props;
  assert.equal(capturedHostProps.className, undefined, "Não deve passar className ao componente do host");
  assert.equal(capturedHostProps.style, undefined, "Não deve passar style ao componente do host");
  assert.equal(capturedHostProps.variant, "tint");

  const fallbackTree = renderIconAction(React, {
    kind: "test",
    "aria-label": "Testar modelo gpt-5.4",
    title: "Testar",
    active: false,
    onClick: () => {},
  });
  assert.equal(fallbackTree.type, "button");
  assert.equal(fallbackTree.props["aria-label"], "Testar modelo gpt-5.4");
  assert.match(ICON_ACTION_CSS, /width:\s*28px/);
  assert.match(ICON_ACTION_CSS, /focus-visible/);
});

test("T167: ModelsTab renderiza seletor de grupo em linha unica com nomes curtos, sem menu '...' e com confirmacao em Block/Desativar", () => {
  const React = createFakeReact();
  const ModelsTab = createModelsTabComponent({ react: React });
  const groups = [
    { id: "nexusmind_openai", groupName: "Saldo OpenAI", platformKey: "openai", platformLabel: "OpenAI", enabled: true },
    { id: "nexusmind_anthropic", groupName: "Saldo Claude", platformKey: "anthropic", platformLabel: "Anthropic", enabled: true },
    { id: "nexusmind_antigravity", groupName: "Antigravity-Saldo", platformKey: "antigravity", platformLabel: "Antigravity", enabled: true },
    { id: "nexusmind_gemini", groupName: "Gemini-Saldo", platformKey: "gemini", platformLabel: "Gemini", enabled: true },
  ];
  const groupsMap = accountGroupsToMap(groups);

  assert.equal(resolveShortGroupLabel("nexusmind_openai", groupsMap), "OpenAI");
  assert.equal(resolveShortGroupLabel("nexusmind_anthropic", groupsMap), "Claude");
  assert.equal(resolveShortGroupLabel("nexusmind_antigravity", groupsMap), "Antigravity");
  assert.equal(resolveShortGroupLabel("nexusmind_gemini", groupsMap), "Gemini");

  const calls = [];
  const props = {
    models: [
      { id: "claude-sonnet-4-6", primaryGroup: "nexusmind_anthropic", groups: ["nexusmind_anthropic"] },
      { id: "gpt-5.4", primaryGroup: "nexusmind_openai", groups: ["nexusmind_openai"] },
    ],
    disabledModels: [],
    activeGroups: groups,
    activeGroupsMap: groupsMap,
    getModelGroups,
    modelTests: {},
    modelQualifications: {},
    qualityBench: {},
    quarantines: {},
    vipPolicy: { vipAgents: [], vipModels: [], blockedModels: [], autoModels: [] },
    initialSpendByModel: {},
    initialMonitorByModel: {},
    initialAgentCountsByModel: {},
    onToggleModel: (id) => calls.push(["toggle", id]),
    onTestSingleModel: (id) => calls.push(["test", id]),
    onQualifySingleModel: (id) => calls.push(["qualify", id]),
    onSetModelAccessMode: (id, mode) => calls.push(["mode", id, mode]),
    onEnableFilteredBulk: () => {},
    onDisableFilteredBulk: () => {},
    onDisableFreeBulk: () => {},
    onBatchTestVisible: () => {},
    onBatchQualifyVisible: () => {},
    onQuickProtectVips: () => {},
    onBatchDisableUnavailable: () => {},
  };

  React.resetCursor();
  let tree = ModelsTab(props);

  // Nenhum menu "..." nas linhas
  assert.equal(collectNodes(tree, (n) => Boolean(n.props?.["data-row-menu-trigger"])).length, 0);
  assert.equal(collectNodes(tree, (n) => Boolean(n.props?.["data-row-menu"])).length, 0);

  // Logos presentes nas linhas e no seletor de grupo
  const logos = collectNodes(tree, (n) => String(n.props?.className || "").includes("nm-brand-logo"));
  assert.ok(logos.length >= 6);

  // Nomes curtos no seletor de grupo (sem "Saldo")
  const seg = collectNodes(tree, (n) => n.props?.["data-models-group-tabs"] === "true")[0];
  const segText = collectText(seg);
  assert.doesNotMatch(segText, /Saldo/i);
  assert.match(segText, /OpenAI/);
  assert.match(segText, /Claude/);
  assert.match(segText, /Antigravity/);
  assert.match(segText, /Gemini/);

  // Bloquear exige confirmação antes de chamar onSetModelAccessMode
  const blockBtn = collectNodes(
    tree,
    (n) => n.props?.["data-row-mode"] === "blocked" && n.props?.["data-model-id"] === "gpt-5.4"
  )[0];
  blockBtn.props.onClick();
  assert.equal(calls.length, 0, "Bloquear não pode disparar sem confirmação");

  React.resetCursor();
  tree = ModelsTab(props);
  const rowConfirmBox = collectNodes(tree, (n) => n.props?.["data-row-confirm"] === "gpt-5.4")[0];
  const acceptBtn = collectNodes(rowConfirmBox, (n) => Boolean(n.props?.["data-row-confirm-accept"]))[0];
  acceptBtn.props.onClick();
  assert.deepEqual(calls.at(-1), ["mode", "gpt-5.4", "blocked"]);
});

test("T167: zero cores hex não-semânticas em brand-icons.ts, IconAction.tsx e ModelsTab.tsx e linha única no CSS", () => {
  for (const rel of ["src/ui/brand-icons.ts", "src/ui/IconAction.tsx", "src/views/ModelsTab.tsx"]) {
    const src = fs.readFileSync(path.resolve(rel), "utf8");
    assert.doesNotMatch(src, /#[0-9a-fA-F]{3,8}\b/, `${rel} não deve conter hex literal`);
  }
  assert.match(MODELS_TAB_CSS, /flex-wrap:\s*nowrap/);
  assert.match(MODELS_TAB_CSS, /overflow-x:\s*auto/);
  assert.match(MODELS_TAB_CSS, /white-space:\s*nowrap/);
});

test("T167b: artworks oficiais do Buzz (HarnessLogos.tsx + claude.png + kimi.png) portadas fielmente", () => {
  const React = createFakeReact();
  const marcasDir = "/Users/heltonfraga/.buzz/PLANS/nexusmind-v3/marcas";
  const harnessSrc = fs.readFileSync(path.join(marcasDir, "HarnessLogos.tsx"), "utf8");
  const claudeB64 = fs.readFileSync(path.join(marcasDir, "claude.png")).toString("base64").slice(0, 48);
  const kimiB64 = fs.readFileSync(path.join(marcasDir, "kimi.png")).toString("base64").slice(0, 48);

  const expectedSlices = {
    openai: "M508.749 317.399C516.777 287.314 508.991 253.884",
    deepseek: "M27.501 8.46875C27.249 8.3457 27.1406 8.58008",
    grok: "M13.2371 21.0407L24.3186 12.8506C24.8619 12.4491",
    glm: "M24.51,28.51H5.49c-2.21,0-4-1.79-4-4V5.49",
    goose: "M43.2098 39.2492L39.8118 36.4522C37.9646 34.9318",
    pi: "M165.29 165.29 H517.36 V400 H400 V517.36",
  };

  for (const [brand, slice] of Object.entries(expectedSlices)) {
    assert.ok(harnessSrc.includes(slice), `Fatia oficial ausente em HarnessLogos.tsx para ${brand}`);
    assert.equal(typeof OFFICIAL_ARTWORK[brand], "function", `OFFICIAL_ARTWORK deve conter ${brand}`);
    const node = renderBrandIcon(React, { brand, size: 24 });
    assert.equal(node.props["data-official-artwork"], "true");
    const paths = collectNodes(node, (n) => n.type === "path");
    assert.ok(paths.length >= 1, `${brand} deve renderizar <path> oficial`);
    const joinedD = paths.map((p) => String(p.props?.d || "")).join(" ");
    assert.ok(joinedD.includes(slice), `${brand} deve conter exatamente a geometria oficial`);
  }

  for (const [brand, b64Slice] of [["claude", claudeB64], ["kimi", kimiB64]]) {
    assert.equal(typeof OFFICIAL_ARTWORK[brand], "function", `OFFICIAL_ARTWORK deve conter ${brand}`);
    const node = renderBrandIcon(React, { brand, size: 24 });
    assert.equal(node.props["data-official-artwork"], "true");
    const imgs = collectNodes(node, (n) => n.type === "image");
    assert.equal(imgs.length, 1, `${brand} deve renderizar <image> oficial`);
    assert.ok(String(imgs[0].props?.href || "").includes(`data:image/png;base64,${b64Slice}`));
  }
});

test("T167c: artworks oficiais do lobe-icons (Gemini, NVIDIA, Mistral, Meta/Llama, Qwen, MiniMax, Antigravity, Google) encaixadas fielmente", () => {
  const React = createFakeReact();
  const lobehubDir = "/Users/heltonfraga/.buzz/PLANS/nexusmind-v3/marcas/lobehub";
  const expectedLobehub = {
    gemini: ["gemini.svg", "M20.616 10.835a14.147 14.147"],
    google: ["google-color.svg", "M23 12.245c0-.905-.075-1.565-.236-2.25"],
    nvidia: ["nvidia.svg", "M10.212 8.976V7.62c.127-.01"],
    mistral: ["mistral.svg", "M3.428 3.4h3.429v3.428h3.429"],
    llama: ["meta.svg", "M6.897 4c1.915 0 3.516.932 5.43 3.376"],
    qwen: ["qwen.svg", "M19.713 2.825h-5.907c0-.251"],
    minimax: ["minimax.svg", "M16.278 2c1.156 0 2.093.927 2.093 2.07"],
    antigravity: ["antigravity.svg", "M21.751 22.607c1.34 1.005 3.35.335"],
  };

  for (const [brand, [file, slice]] of Object.entries(expectedLobehub)) {
    const svgSrc = fs.readFileSync(path.join(lobehubDir, file), "utf8");
    assert.ok(svgSrc.includes(slice), `Fatia oficial ausente em ${file} para ${brand}`);
    assert.equal(typeof OFFICIAL_ARTWORK[brand], "function", `OFFICIAL_ARTWORK deve conter ${brand}`);
    const node = renderBrandIcon(React, { brand, size: 24 });
    assert.equal(node.props["data-official-artwork"], "true");
    assert.equal(collectNodes(node, (n) => n.props?.["data-monogram"] === "true").length, 0, `${brand} não deve cair no monograma`);
    const paths = collectNodes(node, (n) => n.type === "path");
    assert.ok(paths.length >= 1, `${brand} deve renderizar <path> oficial`);
    const joinedD = paths.map((p) => String(p.props?.d || "")).join(" ");
    assert.ok(joinedD.includes(slice), `${brand} deve conter exatamente a geometria oficial de ${file}`);
  }
});

test("T167b/T167c: apenas unknown (provedor realmente desconhecido) renderiza monograma neutro sem <path>", () => {
  const React = createFakeReact();
  const node = renderBrandIcon(React, { brand: "unknown", size: 20 });
  assert.equal(node.props["data-official-artwork"], "false");
  assert.equal(node.props.title, BRAND_DISPLAY_NAMES.unknown);
  assert.equal(node.props["aria-label"], BRAND_DISPLAY_NAMES.unknown);
  assert.equal(collectNodes(node, (n) => n.type === "path").length, 0, "unknown não deve renderizar <path>");
  assert.equal(collectNodes(node, (n) => n.type === "svg").length, 0, "unknown não deve renderizar <svg>");
  assert.equal(collectNodes(node, (n) => n.props?.["data-monogram"] === "true").length, 1);
});

test("T167b/T167c: NOTICE.md existe com proveniencia buzz-app e lobe-icons e ModelsTab sem comentario obsoleto", () => {
  const notice = fs.readFileSync(path.resolve("NOTICE.md"), "utf8");
  assert.match(notice, /block\/buzz-app/);
  assert.match(notice, /Apache-2\.0/);
  assert.match(notice, /1ee78872a/);
  assert.match(notice, /lobehub\/lobe-icons/);
  assert.match(notice, /@lobehub\/icons-static-svg@1\.107\.0/);
  assert.match(notice, /Copyright \(c\) 2023 LobeHub/);
  for (const brandName of ["Goose", "Pi", "Claude", "OpenAI", "DeepSeek", "Grok", "GLM", "Kimi"]) {
    assert.ok(notice.includes(brandName), `NOTICE.md deve citar ${brandName}`);
  }
  for (const svgFile of ["gemini.svg", "google-color.svg", "nvidia.svg", "mistral.svg", "meta.svg", "qwen.svg", "minimax.svg", "antigravity.svg"]) {
    assert.ok(notice.includes(svgFile), `NOTICE.md deve citar ${svgFile}`);
  }
  const modelsTabSrc = fs.readFileSync(path.resolve("src/views/ModelsTab.tsx"), "utf8");
  assert.doesNotMatch(modelsTabSrc, /menu\s*"…"/);
});
