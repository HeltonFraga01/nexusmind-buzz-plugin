// Drawer lateral nativo de Atividade / Transcript ao vivo do agente no Buzz Desktop (padrão buzz-agents-activity-api).
// Monta a aba nativa `role: "activity"` do tipo de agente em `ctx.agents.types()`, preservando 100% dos tokens do tema do Buzz.

import type { Context } from "@buzz/author";

export interface NexusAgentActivityTarget {
  agentKey?: string;
  pubkey?: string;
  name?: string;
  channelId?: string;
  rootId?: string;
  opening: number;
}

export function resolveNativeAgentActivityTab(
  ctx: Context,
  target: { agentKey?: string; pubkey?: string; name?: string } | null
): { rawAgent: any; ActivityTabComponent: any } | null {
  if (!target) return null;
  try {
    const agentsApi = (ctx as any)?.agents;
    const snapAgents: any[] = Array.isArray(agentsApi?.snapshot?.()?.agents)
      ? agentsApi.snapshot().agents
      : [];
    const pkLow = String(target.pubkey || "").trim().toLowerCase();
    const keyStr = String(target.agentKey || "").trim();
    const nameLow = String(target.name || "").trim().toLowerCase();

    const rawAgent =
      (keyStr ? snapAgents.find((a) => String(a?.key || "") === keyStr) : null) ||
      (pkLow ? snapAgents.find((a) => String(a?.pubkey || "").toLowerCase() === pkLow) : null) ||
      (nameLow ? snapAgents.find((a) => String(a?.name || "").toLowerCase() === nameLow) : null) ||
      null;
    if (!rawAgent) return null;

    const types: any[] = typeof agentsApi?.types === "function" ? agentsApi.types() : [];
    const agentType = types.find((t) => String(t?.key || "") === String(rawAgent.type || ""));
    const tabs: any[] = Array.isArray(agentType?.tabs) ? agentType.tabs : [];
    const activityTab =
      tabs.find((t) => t?.role === "activity" && typeof t?.component === "function") ||
      tabs.find(
        (t) =>
          typeof t?.component === "function" &&
          /activity|transcript/i.test(String(t?.id || t?.title || ""))
      ) ||
      null;

    if (!activityTab?.component) return null;
    return { rawAgent, ActivityTabComponent: activityTab.component };
  } catch {
    return null;
  }
}

export function createNexusAgentActivityDrawer(ctx: Context) {
  const React = ctx.react;
  const h = React.createElement;

  const ErrorBoundary: any =
    typeof React?.Component === "function"
      ? class NexusActivityErrorBoundary extends React.Component<
          { resetKey: string; children?: any },
          { error: string | null }
        > {
          constructor(props: any) {
            super(props);
            this.state = { error: null };
          }
          static getDerivedStateFromError(err: any) {
            return { error: err instanceof Error ? err.message : String(err || "Erro ao renderizar Transcript") };
          }
          componentDidUpdate(prevProps: any) {
            if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
              this.setState({ error: null });
            }
          }
          render() {
            if (this.state.error) {
              return h(
                "div",
                { style: { padding: "16px", display: "flex", flexDirection: "column", gap: "8px", fontSize: "12px" } },
                h("div", { style: { fontWeight: 600, color: "var(--nm-danger)" } }, "Não foi possível renderizar o Transcript nativo aqui."),
                h("div", { className: "nm-mono", style: { fontSize: "11px", color: "var(--nm-muted)" } }, this.state.error)
              );
            }
            return this.props.children;
          }
        }
      : ({ children }: { children?: any }) => children ?? null;

  return function NexusAgentActivityDrawer({
    target,
    onClose,
  }: {
    target: NexusAgentActivityTarget | null;
    onClose: () => void;
  }) {
    React.useEffect(() => {
      if (!target) return;
      const onKey = (ev: KeyboardEvent) => {
        if (ev.key === "Escape") onClose();
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, [target, onClose]);

    const resolved = React.useMemo(
      () => resolveNativeAgentActivityTab(ctx, target),
      [target?.agentKey, target?.pubkey, target?.name, target?.opening]
    );

    const noopDone = React.useCallback(() => {}, []);
    const noopSave = React.useCallback(async () => {}, []);

    const conversation = React.useMemo(() => {
      if (!target?.channelId) return undefined;
      return {
        channelId: target.channelId,
        ...(target.rootId ? { rootId: target.rootId } : {}),
      };
    }, [target?.channelId, target?.rootId]);

    const initialTranscript = React.useMemo(() => {
      if (!target?.channelId) return undefined;
      return { opening: target.opening, done: noopDone };
    }, [target?.channelId, target?.opening, noopDone]);

    if (!target) return null;

    const rawAgent = resolved?.rawAgent || null;
    const ActivityTabComponent = resolved?.ActivityTabComponent || null;
    const displayName = rawAgent?.name || target.name || target.agentKey || "Agente";
    const modelLabel = rawAgent?.config?.model
      ? `${rawAgent?.config?.provider || "goose"} / ${rawAgent.config.model}`
      : "";
    const resetKey = `${rawAgent?.key || target.agentKey || ""}:${target.channelId || ""}:${target.opening}`;

    return h(
      "div",
      {
        "data-nm-activity-drawer": "true",
        onClick: (e: any) => {
          if (e.target === e.currentTarget) onClose();
        },
        style: {
          position: "fixed",
          inset: 0,
          zIndex: 60,
          background: "rgba(0, 0, 0, 0.45)",
          display: "flex",
          justifyContent: "flex-end",
        },
      },
      h(
        "aside",
        {
          role: "complementary",
          "aria-label": `Atividade de ${displayName}`,
          style: {
            width: "min(560px, 95vw)",
            height: "100%",
            background: "var(--nm-card)",
            borderLeft: "1px solid var(--nm-border)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          },
        },
        h(
          "style",
          null,
          `
            [data-nm-activity-body="true"] > div { min-height: 100%; }
            [data-nm-activity-body="true"] section[aria-label] {
              position: absolute;
              inset: 0;
              z-index: 5;
              display: flex;
              flex-direction: column;
              min-height: 0;
              height: 100%;
              overflow: hidden;
              background: var(--nm-card);
            }
          `
        ),
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "12px 16px",
              borderBottom: "1px solid var(--nm-border)",
              flexShrink: 0,
            },
          },
          rawAgent?.picture
            ? h("img", {
                src: rawAgent.picture,
                alt: displayName,
                style: {
                  width: "28px",
                  height: "28px",
                  objectFit: "contain",
                  display: "block",
                  flexShrink: 0,
                },
              })
            : h(
                "span",
                {
                  style: {
                    width: "28px",
                    textAlign: "center",
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "var(--text-secondary, var(--nm-fg-secondary))",
                    flexShrink: 0,
                  },
                },
                displayName.slice(0, 2).toUpperCase()
              ),
          h(
            "div",
            { style: { flex: 1, minWidth: 0 } },
            h(
              "div",
              {
                title: `Atividade de ${displayName}`,
                style: {
                  fontWeight: 600,
                  fontSize: "13px",
                  color: "var(--nm-fg)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                },
              },
              `Atividade de ${displayName}`
            ),
            modelLabel &&
              h(
                "div",
                {
                  title: modelLabel,
                  style: {
                    fontSize: "11px",
                    color: "var(--nm-muted)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  },
                },
                modelLabel
              )
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              onClick: onClose,
              "aria-label": "Fechar atividade",
              style: { padding: "4px 9px", fontSize: "12px" },
            },
            "×"
          )
        ),
        h(
          "div",
          {
            "data-nm-activity-body": "true",
            style: {
              position: "relative",
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              padding: "14px 16px",
              display: "flex",
              flexDirection: "column",
            },
          },
          ActivityTabComponent && rawAgent
            ? h(
                ErrorBoundary,
                { resetKey },
                h(ActivityTabComponent, {
                  key: `${rawAgent.key}:${target.channelId || ""}:${target.rootId || ""}`,
                  agent: rawAgent,
                  conversation,
                  initialTranscript,
                  close: onClose,
                  save: noopSave,
                })
              )
            : h(
                "div",
                { className: "nm-surface", style: { padding: "14px", fontSize: "12px", color: "var(--nm-muted)" } },
                `Aba nativa de atividade indisponível para ${displayName} neste dispositivo.`
              )
        )
      )
    );
  };
}
