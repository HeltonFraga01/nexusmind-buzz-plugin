// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND GATEWAY v5 — COMPONENTE REUTILIZÁVEL FilterBar + PAGINAÇÃO (T171)
// - Reutilizável nas abas Modelos (T171) e Ranking/Roteamento (T172).
// - Uma linha compacta acima de 600 px (quebra apenas abaixo de 600 px).
// - Busca com debounce de 150 ms, chips de provedor com BrandIcon + contagem,
//   facetas com contagem dinâmica, ordenação, resumo "X de Y modelos" e botão
//   "Limpar filtros" exibido apenas quando há filtro ativo.
// - Paginação client-side com "Mostrando X–Y de Z", seletor 25 / 50 / 100,
//   anterior/próxima e números de página.
// - 100% tokens do host Buzz, zero hex literais, zero CAIXA ALTA, zero monospace.
// ─────────────────────────────────────────────────────────────────────────────

import {
  renderBrandIcon,
  type BrandKey,
  type HostBrandIconsRegistry,
} from "./brand-icons";

export const FILTER_SEARCH_DEBOUNCE_MS = 150;
export const DEFAULT_PAGE_SIZE = 25;
export const PAGE_SIZE_OPTIONS = Object.freeze([25, 50, 100] as const);
export type PageSizeOption = (typeof PAGE_SIZE_OPTIONS)[number];

export interface FilterChipOption {
  value: string;
  label: string;
  count: number;
  brand?: BrandKey;
  disabled?: boolean;
  title?: string;
}

export interface FilterSelectOption {
  value: string;
  label: string;
  count?: number;
  disabled?: boolean;
}

export interface FilterSelectFacet {
  id: string;
  label: string;
  value: string;
  defaultValue: string;
  options: readonly FilterSelectOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
}

export interface FilterBarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  searchAriaLabel?: string;
  providerChips?: readonly FilterChipOption[];
  selectedProviders?: readonly string[];
  onToggleProvider?: (provider: string) => void;
  onClearProviders?: () => void;
  groupTabs?: readonly FilterChipOption[];
  selectedGroup?: string;
  onSelectGroup?: (groupId: string) => void;
  facets?: readonly FilterSelectFacet[];
  filtersOpen?: boolean;
  onToggleFiltersOpen?: () => void;
  activeFacetCount?: number;
  sortValue?: string;
  sortOptions?: readonly FilterSelectOption[];
  onSortChange?: (value: string) => void;
  matchedCount: number;
  totalCount: number;
  itemNoun?: string;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  trailingActions?: any;
  hostIcons?: HostBrandIconsRegistry | null;
  dataFilterBarId?: string;
}

export interface PaginationComputation {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  startDisplay: number;
  endDisplay: number;
  summaryText: string;
}

export function computePagination(
  totalItems: number,
  requestedPage: number,
  requestedPageSize: number
): PaginationComputation {
  const safeTotal = Number.isFinite(totalItems) ? Math.max(0, Math.floor(totalItems)) : 0;
  const safePageSize =
    Number.isFinite(requestedPageSize) && requestedPageSize > 0
      ? Math.floor(requestedPageSize)
      : DEFAULT_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(safeTotal / safePageSize));
  const rawPage = Number.isFinite(requestedPage) ? Math.floor(requestedPage) : 1;
  const page = Math.min(totalPages, Math.max(1, rawPage));
  const startIndex = safeTotal === 0 ? 0 : (page - 1) * safePageSize;
  const endIndex = safeTotal === 0 ? 0 : Math.min(safeTotal, startIndex + safePageSize);
  const startDisplay = safeTotal === 0 ? 0 : startIndex + 1;
  const endDisplay = endIndex;
  const summaryText =
    safeTotal === 0
      ? "Mostrando 0 de 0"
      : `Mostrando ${startDisplay}–${endDisplay} de ${safeTotal}`;

  return {
    page,
    pageSize: safePageSize,
    totalItems: safeTotal,
    totalPages,
    startIndex,
    endIndex,
    startDisplay,
    endDisplay,
    summaryText,
  };
}

export function buildVisiblePageNumbers(currentPage: number, totalPages: number): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    const all: number[] = [];
    for (let i = 1; i <= totalPages; i++) all.push(i);
    return all;
  }
  const pages: Array<number | "ellipsis"> = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);
  if (left > 2) pages.push("ellipsis");
  for (let i = left; i <= right; i++) pages.push(i);
  if (right < totalPages - 1) pages.push("ellipsis");
  pages.push(totalPages);
  return pages;
}

export interface PaginationBarProps {
  pagination: PaginationComputation;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: PageSizeOption) => void;
  pageSizeOptions?: readonly number[];
}

export function loadPersistedFilters<T extends Record<string, any>>(
  storageKey: string,
  defaults: T,
  sanitize: (raw: Record<string, any>, defaults: T) => T,
  storage?: Pick<Storage, "getItem"> | null
): T {
  try {
    const store = storage ?? (typeof localStorage !== "undefined" ? localStorage : null);
    if (!store) return { ...defaults };
    const rawText = store.getItem(storageKey);
    if (!rawText) return { ...defaults };
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== "object") return { ...defaults };
    return sanitize(parsed as Record<string, any>, defaults);
  } catch {
    return { ...defaults };
  }
}

export function savePersistedFilters<T extends Record<string, any>>(
  storageKey: string,
  value: T,
  storage?: Pick<Storage, "setItem"> | null
): void {
  try {
    const store = storage ?? (typeof localStorage !== "undefined" ? localStorage : null);
    if (!store) return;
    store.setItem(storageKey, JSON.stringify(value));
  } catch {}
}

export const FILTER_BAR_CSS = `
[data-nexusmind-root="true"] .nm-filterbar {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-search {
  flex: 1 1 200px;
  min-width: 140px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg);
  border-radius: 10px;
  padding: 7px 12px;
  font-size: 13.5px;
  outline: none;
  transition: border-color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-filterbar-search::placeholder {
  color: var(--nm-muted);
}

[data-nexusmind-root="true"] .nm-filterbar-search:focus {
  border-color: var(--nm-primary-border);
}

[data-nexusmind-root="true"] .nm-filterbar-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg);
  border-radius: 10px;
  padding: 7px 11px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 0.12s ease, border-color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-filterbar-btn:hover {
  background: var(--nm-surface);
  border-color: var(--nm-border-strong);
}

[data-nexusmind-root="true"] .nm-filterbar-btn[aria-expanded="true"] {
  border-color: var(--nm-primary-border);
  background: var(--nm-surface);
}

[data-nexusmind-root="true"] .nm-filterbar-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--nm-primary-soft);
  color: var(--nm-primary-text);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

[data-nexusmind-root="true"] .nm-filterbar-select-wrap {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  border-radius: 10px;
  padding: 0 8px 0 10px;
  height: 33px;
  flex-shrink: 0;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-select-wrap[data-active="true"] {
  border-color: var(--nm-primary-border);
}

[data-nexusmind-root="true"] .nm-filterbar-select-label {
  font-size: 12px;
  color: var(--nm-muted);
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-filterbar-select {
  border: 0;
  background: transparent;
  color: var(--nm-fg);
  font-size: 12.5px;
  font-weight: 500;
  outline: none;
  cursor: pointer;
  padding: 4px 2px;
  font-variant-numeric: tabular-nums;
  max-width: 170px;
}

[data-nexusmind-root="true"] .nm-filterbar-summary {
  font-size: 12.5px;
  color: var(--nm-muted);
  white-space: nowrap;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

[data-nexusmind-root="true"] .nm-filterbar-clear {
  border: 0;
  background: transparent;
  color: var(--nm-primary-text);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 8px;
  white-space: nowrap;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-clear:hover {
  background: var(--nm-surface);
  text-decoration: underline;
}

[data-nexusmind-root="true"] .nm-filterbar-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
  overflow-x: auto;
  white-space: nowrap;
  scrollbar-width: none;
  min-width: 0;
  padding-bottom: 1px;
}

[data-nexusmind-root="true"] .nm-filterbar-strip::-webkit-scrollbar {
  display: none;
}

[data-nexusmind-root="true"] .nm-filterbar-strip-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--nm-muted);
  white-space: nowrap;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg-secondary);
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-filterbar-chip:hover:not(:disabled) {
  color: var(--nm-fg);
  border-color: var(--nm-border-strong);
}

[data-nexusmind-root="true"] .nm-filterbar-chip[aria-pressed="true"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-fg);
  font-weight: 600;
}

[data-nexusmind-root="true"] .nm-filterbar-chip:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-filterbar-chip-count {
  font-size: 11.5px;
  font-weight: 400;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

[data-nexusmind-root="true"] .nm-filterbar-chip[aria-pressed="true"] .nm-filterbar-chip-count {
  color: var(--nm-fg-secondary);
}

[data-nexusmind-root="true"] .nm-filterbar-facets {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--nm-inset);
  border: 1px solid var(--nm-border);
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-facets[hidden] {
  display: none;
}

[data-nexusmind-root="true"] .nm-filterbar-facets-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-facets-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px 14px;
  border-top: 1px solid var(--nm-border);
  font-size: 12.5px;
  color: var(--nm-fg-secondary);
  font-variant-numeric: tabular-nums;
}

[data-nexusmind-root="true"] .nm-pagination-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

[data-nexusmind-root="true"] .nm-pagination-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 0 8px;
  border-radius: 8px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  font-variant-numeric: tabular-nums;
  transition: background 0.12s ease, border-color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-pagination-btn:hover:not(:disabled) {
  background: var(--nm-surface);
  border-color: var(--nm-border-strong);
}

[data-nexusmind-root="true"] .nm-pagination-btn[aria-current="page"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
  font-weight: 600;
}

[data-nexusmind-root="true"] .nm-pagination-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-pagination-ellipsis {
  padding: 0 4px;
  color: var(--nm-muted);
}

@media (max-width: 600px) {
  [data-nexusmind-root="true"] .nm-filterbar-row {
    flex-wrap: wrap;
  }
  [data-nexusmind-root="true"] .nm-filterbar-search {
    flex: 1 1 100%;
  }
  [data-nexusmind-root="true"] .nm-filterbar-facets {
    padding: 8px 10px;
  }
}
`;

export function renderFilterBar(React: any, props: FilterBarProps) {
  const h = React.createElement;
  const selectedSet = new Set(props.selectedProviders || []);
  const itemNoun = props.itemNoun || "modelos";
  const summaryLabel = `${props.matchedCount} de ${props.totalCount} ${itemNoun}`;
  const hasFacets = Array.isArray(props.facets) && props.facets.length > 0;
  const hasProviders = Array.isArray(props.providerChips) && props.providerChips.length > 0;
  const hasGroups = Array.isArray(props.groupTabs) && props.groupTabs.length > 0;

  return h(
    "div",
    {
      className: "nm-filterbar",
      "data-filterbar": props.dataFilterBarId || "true",
    },

    // Linha 1: compacta em uma linha > 600 px (busca + botão Filtros + ordenar + resumo + limpar + ações)
    h(
      "div",
      { className: "nm-filterbar-row", "data-filterbar-row": "true" },
      h("input", {
        type: "search",
        className: "nm-filterbar-search",
        placeholder: props.searchPlaceholder || "Buscar modelo ou ID",
        "aria-label": props.searchAriaLabel || "Buscar modelo",
        "data-filter-search": "true",
        value: props.searchValue,
        onChange: (e: any) => props.onSearchChange(String(e?.target?.value ?? "")),
      }),

      (hasFacets || hasGroups) &&
        props.onToggleFiltersOpen &&
        h(
          "button",
          {
            type: "button",
            className: "nm-filterbar-btn",
            "aria-expanded": props.filtersOpen ? "true" : "false",
            "data-filter-toggle-panel": "true",
            onClick: props.onToggleFiltersOpen,
          },
          h("span", null, "Filtros"),
          typeof props.activeFacetCount === "number" && props.activeFacetCount > 0
            ? h(
                "span",
                { className: "nm-filterbar-badge", "data-active-facets": String(props.activeFacetCount) },
                String(props.activeFacetCount)
              )
            : null,
          h("span", { "aria-hidden": "true" }, props.filtersOpen ? "▴" : "▾")
        ),

      Array.isArray(props.sortOptions) &&
        props.sortOptions.length > 0 &&
        props.onSortChange &&
        h(
          "label",
          {
            className: "nm-filterbar-select-wrap",
            "data-filter-sort-wrap": "true",
          },
          h("span", { className: "nm-filterbar-select-label" }, "Ordenar"),
          h(
            "select",
            {
              className: "nm-filterbar-select",
              "aria-label": "Ordenar por",
              "data-filter-sort": "true",
              value: props.sortValue || props.sortOptions[0].value,
              onChange: (e: any) => props.onSortChange?.(String(e?.target?.value ?? "")),
            },
            props.sortOptions.map((opt) =>
              h(
                "option",
                { key: opt.value, value: opt.value, disabled: Boolean(opt.disabled) },
                opt.label
              )
            )
          )
        ),

      h(
        "span",
        {
          className: "nm-filterbar-summary",
          "data-filter-summary": "true",
          "aria-live": "polite",
        },
        summaryLabel
      ),

      props.hasActiveFilters &&
        h(
          "button",
          {
            type: "button",
            className: "nm-filterbar-clear",
            "data-filter-clear": "true",
            onClick: props.onClearFilters,
          },
          "Limpar filtros"
        ),

      props.trailingActions || null
    ),

    // Linha 2: Provedor (visível por padrão) com rótulo explícito, BrandIcon e contagem
    hasProviders &&
      h(
        "div",
        {
          className: "nm-filterbar-strip",
          role: "group",
          "aria-label": "Provedor",
          "data-filter-providers": "true",
        },
        h(
          "span",
          { className: "nm-filterbar-strip-label", "data-filter-providers-label": "true" },
          "Provedor"
        ),
        props.providerChips!.map((chip) => {
          const active = selectedSet.has(chip.value);
          return h(
            "button",
            {
              key: chip.value,
              type: "button",
              className: "nm-filterbar-chip",
              "aria-pressed": active ? "true" : "false",
              "data-provider-chip": chip.value,
              disabled: Boolean(chip.disabled),
              title: chip.title || chip.label,
              onClick: () => {
                if (chip.disabled) return;
                props.onToggleProvider?.(chip.value);
              },
            },
            chip.brand
              ? renderBrandIcon(React, {
                  brand: chip.brand,
                  hostIcons: props.hostIcons,
                  size: 14,
                })
              : null,
            h("span", null, chip.label),
            h("span", { className: "nm-filterbar-chip-count" }, String(chip.count))
          );
        })
      ),

    // Linha 3: painel recolhível de Filtros (Grupo da conta, Estado, Designação, Qualidade, Custo)
    (hasGroups || hasFacets) &&
      h(
        "div",
        {
          className: "nm-filterbar-facets",
          hidden: !props.filtersOpen,
          "data-filter-facets-panel": props.filtersOpen ? "open" : "closed",
        },
        hasGroups &&
          h(
            "div",
            { className: "nm-filterbar-facets-row", "data-filter-group-row": "true" },
            h(
              "span",
              { className: "nm-filterbar-strip-label", "data-filter-group-label": "true" },
              "Grupo da conta"
            ),
            h(
              "div",
              { className: "nm-models-seg-scroll" },
              h(
                "div",
                {
                  className: "nm-models-seg",
                  role: "group",
                  "aria-label": "Grupo da conta",
                  "data-models-group-tabs": "true",
                },
                props.groupTabs!.map((item) => {
                  const active = props.selectedGroup === item.value;
                  return h(
                    "button",
                    {
                      key: item.value,
                      type: "button",
                      className: "nm-models-seg-btn",
                      "aria-pressed": active ? "true" : "false",
                      "data-group-tab": item.value,
                      disabled: Boolean(item.disabled),
                      title: item.title || item.label,
                      onClick: () => {
                        if (item.disabled) return;
                        props.onSelectGroup?.(item.value);
                      },
                    },
                    item.brand
                      ? renderBrandIcon(React, {
                          brand: item.brand,
                          hostIcons: props.hostIcons,
                          size: 15,
                        })
                      : null,
                    h("span", null, item.label),
                    h("span", { className: "nm-models-seg-count" }, String(item.count))
                  );
                })
              )
            )
          ),

        hasFacets &&
          props.filtersOpen &&
          h(
            "div",
            { className: "nm-filterbar-facets-group", "data-filter-selects": "true" },
            props.facets!.map((facet) => {
              const isActive = facet.value !== facet.defaultValue;
              return h(
                "label",
                {
                  key: facet.id,
                  className: "nm-filterbar-select-wrap",
                  "data-filter-facet": facet.id,
                  "data-active": isActive ? "true" : "false",
                },
                h("span", { className: "nm-filterbar-select-label" }, facet.label),
                h(
                  "select",
                  {
                    className: "nm-filterbar-select",
                    "aria-label": facet.ariaLabel || facet.label,
                    "data-filter-select": facet.id,
                    value: facet.value,
                    onChange: (e: any) => facet.onChange(String(e?.target?.value ?? "")),
                  },
                  facet.options.map((opt) =>
                    h(
                      "option",
                      { key: opt.value, value: opt.value, disabled: Boolean(opt.disabled) },
                      typeof opt.count === "number" ? `${opt.label} (${opt.count})` : opt.label
                    )
                  )
                )
              );
            })
          )
      )
  );
}

export function renderPaginationBar(React: any, props: PaginationBarProps) {
  const h = React.createElement;
  const { pagination } = props;
  if (pagination.totalItems === 0) return null;

  const pageNumbers = buildVisiblePageNumbers(pagination.page, pagination.totalPages);
  const sizes = props.pageSizeOptions || PAGE_SIZE_OPTIONS;

  return h(
    "div",
    {
      className: "nm-pagination",
      "data-pagination-bar": "true",
      role: "navigation",
      "aria-label": "Paginação da lista",
    },
    h(
      "span",
      { "data-pagination-summary": "true" },
      pagination.summaryText
    ),

    h(
      "div",
      { className: "nm-pagination-controls" },
      h(
        "label",
        { className: "nm-filterbar-select-wrap", "data-pagination-size-wrap": "true" },
        h("span", { className: "nm-filterbar-select-label" }, "Por página"),
        h(
          "select",
          {
            className: "nm-filterbar-select",
            "aria-label": "Itens por página",
            "data-pagination-size": "true",
            value: String(pagination.pageSize),
            onChange: (e: any) => {
              const parsed = Number(e?.target?.value);
              if (parsed === 25 || parsed === 50 || parsed === 100) {
                props.onPageSizeChange(parsed);
              }
            },
          },
          sizes.map((sz) => h("option", { key: String(sz), value: String(sz) }, String(sz)))
        )
      ),

      h(
        "button",
        {
          type: "button",
          className: "nm-pagination-btn",
          "data-pagination-prev": "true",
          disabled: pagination.page <= 1,
          "aria-label": "Página anterior",
          onClick: () => props.onPageChange(Math.max(1, pagination.page - 1)),
        },
        "Anterior"
      ),

      pageNumbers.map((entry, idx) =>
        entry === "ellipsis"
          ? h("span", { key: `el-${idx}`, className: "nm-pagination-ellipsis", "aria-hidden": "true" }, "…")
          : h(
              "button",
              {
                key: `p-${entry}`,
                type: "button",
                className: "nm-pagination-btn",
                "data-pagination-page": String(entry),
                "aria-current": entry === pagination.page ? "page" : undefined,
                onClick: () => props.onPageChange(entry),
              },
              String(entry)
            )
      ),

      h(
        "button",
        {
          type: "button",
          className: "nm-pagination-btn",
          "data-pagination-next": "true",
          disabled: pagination.page >= pagination.totalPages,
          "aria-label": "Próxima página",
          onClick: () => props.onPageChange(Math.min(pagination.totalPages, pagination.page + 1)),
        },
        "Próxima"
      )
    )
  );
}
