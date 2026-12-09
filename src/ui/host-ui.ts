// Ponte tipada para o serviço opcional `ctx.ui` do Buzz Desktop 1.0.14.
// Auditoria realizada em `node_modules/@buzz/author` (0.0.0-preview.1-89e2d15):
//   - `ctx.ui` NÃO está declarado na interface Cordis `Context` do pacote vendored;
//     em runtime no Buzz 1.0.14 pode ser injetado via `ctx.reflect?.get?.("ui")` ou `(ctx as any).ui`.
//   - NUNCA passar `className` ou `style` arbitrários para componentes `ctx.ui.*`
//     (o host filtra props não autorizadas via `pluginProps`).

export interface HostUITabItem<Value extends string = string> {
  value: Value;
  label: string;
  icon?: any;
  disabled?: boolean;
}

export interface HostUIRegistry {
  PanelHeader?: (props: {
    title?: any;
    icon?: any;
    navigation?: any;
    actions?: any;
    variant?: "default" | "compact" | "card";
  }) => any;
  Tabs?: <Value extends string = string>(props: {
    value: Value;
    items: readonly HostUITabItem<Value>[];
    label: string;
    onValueChange: (value: Value) => void;
    variant?: "chrome" | "panel" | "workspace" | "navigation" | "segmented" | "segmented-icons";
  }) => any;
  EmptyState?: (props: {
    icon?: any;
    title: any;
    description?: any;
    action?: any;
    level?: 3 | 4;
  }) => any;
  RelativeTime?: (props: {
    timestamp?: number | string | Date;
    value?: number | string | Date;
    date?: number | string | Date;
  }) => any;
  Button?: (props: Record<string, any>) => any;
  IconButton?: (props: Record<string, any>) => any;
  InlineChip?: (props: Record<string, any>) => any;
  ShimmerText?: (props: Record<string, any>) => any;
  Tooltip?: (props: Record<string, any>) => any;
}

export const HOST_UI_AUDIT = Object.freeze({
  packageVersion: "0.0.0-preview.1-89e2d15",
  contextUiServiceDeclared: false,
  existsInBuzzAuthorDesignSystem: [
    "AlertDialog",
    "Avatar",
    "AvatarStack",
    "Button",
    "Checkbox",
    "Dialog",
    "EmptyState",
    "Field",
    "Header",
    "IconButton",
    "InlineChip",
    "Input",
    "Menu",
    "ModalWindowDrag",
    "NavigationItem",
    "PanelHeader",
    "PanelHeaderLabel",
    "Popover",
    "PreferenceRow",
    "PreviewCard",
    "RadioGroup",
    "ScrollEdgeMaterial",
    "Select",
    "ShimmerText",
    "TabDragFeedback",
    "Tabs",
    "Textarea",
    "Toast",
    "Tooltip",
    "TypingDots",
    "ThinkingBadge",
  ] as readonly string[],
  missingFromBuzzAuthorTypes: [
    "ctx.ui (Cordis Context service)",
    "Accordion",
    "SearchField",
    "Switch",
    "SwitchPreferenceRow",
    "SplitButton",
    "Badge",
    "CountBadge",
    "ValueChip",
    "KeyboardShortcut",
    "SettingsGroup",
    "SettingsGroupExpand",
    "LoadingRegion",
    "MessageListRow",
    "IdentityRow",
    "RelativeTime (React component; only relativeTimestamp helper exists)",
  ] as readonly string[],
});

export function resolveHostUI(ctx: any): HostUIRegistry | null {
  if (!ctx || typeof ctx !== "object") return null;
  try {
    const reflected = typeof ctx.reflect?.get === "function" ? ctx.reflect.get("ui") : null;
    if (reflected && typeof reflected === "object") {
      return reflected as HostUIRegistry;
    }
  } catch {}
  if (ctx.ui && typeof ctx.ui === "object") {
    return ctx.ui as HostUIRegistry;
  }
  return null;
}

export function getAvailableHostUINames(hostUI: HostUIRegistry | null): string[] {
  if (!hostUI) return [];
  return Object.keys(hostUI).filter((k) => typeof (hostUI as Record<string, unknown>)[k] === "function");
}
