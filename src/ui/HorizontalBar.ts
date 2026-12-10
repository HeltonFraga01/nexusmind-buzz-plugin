export type HorizontalBarTone = "accent" | "ok" | "warn" | "danger" | "info" | "neutral";

export interface HorizontalBarProps {
  /** Percentual de preenchimento (0..100). Se omitido, calculado por value / maxValue. */
  pct?: number;
  /** Valor absoluto opcional quando pct não for informado. */
  value?: number;
  /** Valor máximo opcional para cálculo de pct (padrão: 100). */
  maxValue?: number;
  /** Percentual mínimo visível quando há preenchimento > 0 (padrão: 2). */
  minVisiblePct?: number;
  /** Tom semântico do preenchimento (padrão: "accent"). */
  tone?: HorizontalBarTone;
  /** Altura da barra em px (padrão: 6 — mesmo acabamento de "Para onde vai o dinheiro" na home). */
  height?: number;
  /** Limiar opcional (0..100) para exibir faixa aprovada e linha vertical de corte (ex.: 80 no Ranking). */
  thresholdPct?: number;
  /** Texto de dica (title) no trilho. */
  title?: string;
  /** Rótulo acessível opcional (aria-label). */
  ariaLabel?: string;
  /** Classe CSS extra aplicada ao trilho. */
  className?: string;
  /** Estilo inline extra aplicado ao trilho (ex.: largura fixa em célula de tabela). */
  style?: Record<string, any>;
  /** Atributos data-* adicionais preservados no trilho. */
  dataAttrs?: Record<string, string | undefined>;
}

/**
 * Calcula o percentual normalizado (0..100) respeitando minVisiblePct quando positivo.
 */
export function resolveHorizontalBarPct(props: Pick<HorizontalBarProps, "pct" | "value" | "maxValue" | "minVisiblePct">): number {
  let rawPct = 0;
  if (typeof props.pct === "number" && Number.isFinite(props.pct)) {
    rawPct = props.pct;
  } else if (typeof props.value === "number" && Number.isFinite(props.value)) {
    const max =
      typeof props.maxValue === "number" && Number.isFinite(props.maxValue) && props.maxValue > 0
        ? props.maxValue
        : 100;
    rawPct = (Math.max(0, props.value) / max) * 100;
  }
  const clamped = Math.max(0, Math.min(100, rawPct));
  const minVisible =
    typeof props.minVisiblePct === "number" && Number.isFinite(props.minVisiblePct)
      ? Math.max(0, Math.min(100, props.minVisiblePct))
      : 2;
  if (clamped > 0 && clamped < minVisible) {
    return minVisible;
  }
  return clamped;
}

/**
 * Componente único de barra horizontal do plugin NexusMind (T207).
 * Usa puro HTML/CSS com trilho arredondado (`border-radius: 999px`) e preenchimento
 * proporcional (`width: X%`), sem SVG distorcido por `preserveAspectRatio="none"`,
 * replicando o acabamento limpo de "Para onde vai o dinheiro" na Visão geral.
 */
export function renderHorizontalBar(React: any, props: HorizontalBarProps) {
  const h = React.createElement;
  const pct = resolveHorizontalBarPct(props);
  const tone: HorizontalBarTone = props.tone ?? "accent";
  const height = typeof props.height === "number" && Number.isFinite(props.height) && props.height > 0 ? props.height : 6;
  const hasThreshold =
    typeof props.thresholdPct === "number" &&
    Number.isFinite(props.thresholdPct) &&
    props.thresholdPct > 0 &&
    props.thresholdPct < 100;

  const trackClass = props.className ? `nm-hbar-track ${props.className}` : "nm-hbar-track";
  const trackStyle: Record<string, any> = {
    ...(props.style || {}),
    ...(height !== 6 ? { height: `${height}px` } : {}),
  };

  const trackProps: Record<string, any> = {
    className: trackClass,
    "data-nm-hbar": "true",
    "data-tone": tone,
    "data-pct": pct.toFixed(1),
    title: props.title,
    "aria-label": props.ariaLabel,
    ...(Object.keys(trackStyle).length > 0 ? { style: trackStyle } : {}),
  };

  if (props.dataAttrs) {
    for (const [k, v] of Object.entries(props.dataAttrs)) {
      if (v !== undefined) trackProps[k] = v;
    }
  }

  return h(
    "div",
    trackProps,
    hasThreshold
      ? h("div", {
          className: "nm-hbar-approved-zone",
          style: { left: `${props.thresholdPct}%` },
          "aria-hidden": "true",
        })
      : null,
    hasThreshold
      ? h("div", {
          className: "nm-hbar-threshold",
          "data-threshold-marker": String(props.thresholdPct),
          style: { left: `${props.thresholdPct}%` },
          "aria-hidden": "true",
        })
      : null,
    h("div", {
      className: "nm-hbar-fill",
      "data-nm-hbar-fill": "true",
      "data-tone": tone,
      style: { width: `${pct.toFixed(1)}%` },
    })
  );
}
