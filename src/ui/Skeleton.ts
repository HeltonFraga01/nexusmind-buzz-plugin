export interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  radius?: string | number;
  count?: number;
  gap?: number;
  ariaLabel?: string;
}

export function renderSkeleton(React: any, props: SkeletonProps = {}) {
  const h = React.createElement;
  const count = Math.max(1, Math.floor(props.count ?? 1));
  const width = props.width ?? "100%";
  const height = props.height ?? 14;
  const borderRadius = props.radius ?? 8;

  const makeLine = (idx: number) =>
    h("span", {
      key: idx,
      className: "nm-skeleton",
      "aria-hidden": "true",
      style: {
        width: typeof width === "number" ? `${width}px` : width,
        height: typeof height === "number" ? `${height}px` : height,
        borderRadius: typeof borderRadius === "number" ? `${borderRadius}px` : borderRadius,
      },
    });

  if (count === 1) {
    return h(
      "span",
      {
        className: "nm-skeleton",
        role: "status",
        "aria-label": props.ariaLabel ?? "Carregando",
        style: {
          width: typeof width === "number" ? `${width}px` : width,
          height: typeof height === "number" ? `${height}px` : height,
          borderRadius: typeof borderRadius === "number" ? `${borderRadius}px` : borderRadius,
        },
      }
    );
  }

  return h(
    "div",
    {
      role: "status",
      "aria-label": props.ariaLabel ?? "Carregando",
      style: {
        display: "flex",
        flexDirection: "column",
        gap: `${props.gap ?? 8}px`,
        width: "100%",
      },
    },
    Array.from({ length: count }, (_, idx) => makeLine(idx))
  );
}
