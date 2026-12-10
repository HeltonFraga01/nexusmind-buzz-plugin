export {
  HOST_UI_AUDIT,
  resolveHostUI,
  getAvailableHostUINames,
  type HostUIRegistry,
  type HostUITabItem,
} from "./host-ui";
export {
  renderAppShell,
  renderNexusMindLogo,
  deriveGatewayHealth,
  renderGatewayHealthPill,
  type AppShellProps,
  type AppShellTab,
  type GatewayHealthState,
  type GatewayHealthInfo,
  type DeriveGatewayHealthInput,
} from "./AppShell";
export {
  NEXUSMIND_RECHARGE_URL,
  DEFAULT_WORKSPACE_SECTION,
  formatUsdPtBr,
  buildV3ShellTabs,
  type WorkspaceSection,
} from "./shell-v3";
export {
  renderDataAge,
  formatRelativeAge,
  toEpochMs,
  type DataAgeProps,
  type DataAgeState,
} from "./DataAge";
export { renderStatusBorder, type StatusBorderProps, type StatusBorderState } from "./StatusBorder";
export {
  renderMetricChip,
  type MetricChipProps,
  type MetricChipKind,
  type MetricChipTone,
} from "./MetricChip";
export {
  renderSparkline,
  renderAreaChart,
  renderBarList,
  type ChartTone,
  type SparklineProps,
  type AreaChartProps,
  type AreaChartPoint,
  type BarListProps,
  type BarListItem,
} from "./Charts";
export {
  renderHorizontalBar,
  resolveHorizontalBarPct,
  type HorizontalBarProps,
  type HorizontalBarTone,
} from "./HorizontalBar";
export {
  createTrendAreaChartComponent,
  nextTrendGradientId,
  type TrendAreaChartProps,
  type TrendAreaPoint,
} from "./TrendAreaChart";
export {
  createTrendMultiplesChartComponent,
  type TrendMultiplesChartProps,
  type TrendMultipleSeries,
  type TrendMultipleDatum,
} from "./TrendMultiplesChart";
export { renderKpiTile, type KpiTileProps, type KpiDeltaTone } from "./KpiTile";
export { renderEmptyState, type EmptyStateProps } from "./EmptyState";
export { renderSkeleton, type SkeletonProps } from "./Skeleton";
export {
  createDevShowcaseTabComponent,
  isDevShowcaseEnabled,
  DEV_SHOWCASE_STORAGE_KEY,
  type DevShowcaseTabProps,
} from "./DevShowcaseTab";
export {
  resolveBrandFromModelOrPlatform,
  detectHostBrandIcons,
  getCachedOfficialBrandSvg,
  renderBrandIcon,
  createBrandIconComponent,
  BRAND_DISPLAY_NAMES,
  OFFICIAL_ARTWORK,
  type BrandKey,
  type BrandIconProps,
  type HostBrandIconsRegistry,
  type OfficialArtworkRenderer,
} from "./brand-icons";
export {
  ICON_ACTION_CSS,
  renderActionGlyphSvg,
  renderIconAction,
  renderIconActionGroup,
  createIconActionComponent,
  type IconActionKind,
  type IconActionProps,
} from "./IconAction";
export {
  FILTER_BAR_CSS,
  FILTER_SEARCH_DEBOUNCE_MS,
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  computePagination,
  buildVisiblePageNumbers,
  loadPersistedFilters,
  savePersistedFilters,
  renderFilterBar,
  renderPaginationBar,
  type PageSizeOption,
  type FilterChipOption,
  type FilterSelectOption,
  type FilterSelectFacet,
  type FilterBarProps,
  type PaginationComputation,
  type PaginationBarProps,
} from "./FilterBar";
