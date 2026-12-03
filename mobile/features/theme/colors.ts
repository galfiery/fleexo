export type AppColors = {
  // ── Backgrounds ────────────────────────────────────────────────────────────
  backgroundGradient: readonly [string, string, string, string];
  backgroundGradientLocations: readonly [number, number, number, number];
  backgroundGradientStart: { x: number; y: number };
  backgroundGradientEnd: { x: number; y: number };
  containerBg: string;

  // ── Glass surfaces ─────────────────────────────────────────────────────────
  glassBg: string;
  glassOverlay: string;
  glassAndroidFallback: string;

  // ── Brand ──────────────────────────────────────────────────────────────────
  primary: string;
  primaryLight: string;
  primaryMuted: string;

  // ── Text ───────────────────────────────────────────────────────────────────
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textLabel: string;

  // ── Inputs ─────────────────────────────────────────────────────────────────
  inputBg: string;
  inputBgDisabled: string;
  inputBorder: string;
  inputBorderDisabled: string;
  inputText: string;
  inputTextDisabled: string;
  inputPlaceholder: string;
  inputIcon: string;

  // ── Chips ──────────────────────────────────────────────────────────────────
  chipInactiveBg: string;
  chipInactiveBorder: string;
  chipInactiveText: string;
  chipActiveBg: string;
  chipActiveBorder: string;

  // ── Borders ────────────────────────────────────────────────────────────────
  border: string;
  borderCard: string;

  // ── Expense / income cards ─────────────────────────────────────────────────
  incomeCardBg: string;
  incomeCardBorder: string;
  expenseCardBg: string;
  expenseCardBorder: string;
  expenseDescriptionText: string;
  expenseMetaText: string;
  expenseAmountText: string;
  incomeAmountText: string;
  monthText: string;

  // ── Tab bar ────────────────────────────────────────────────────────────────
  tabBarBg: string;
  tabIconInactive: string;
  tabActiveContainerBg: string;

  // ── Header ─────────────────────────────────────────────────────────────────
  headerTitle: string;
  headerActionBg: string;

  // ── Summary card ───────────────────────────────────────────────────────────
  summaryCardBorder: string;
  summaryGlassBg: string;
  summaryLabelText: string;
  summaryValueNeutral: string;
  summaryToggleBg: string;
  summaryToggleBorder: string;
  summaryToggleText: string;

  // ── Search bar ─────────────────────────────────────────────────────────────
  searchBg: string;
  searchBorder: string;
  searchText: string;
  searchPlaceholder: string;
  dropdownBg: string;
  dropdownTitle: string;
  dropdownSubtitle: string;

  // ── Budget tabs ────────────────────────────────────────────────────────────
  tabBarContainerBg: string;
  tabBarContainerBorder: string;
  tabActiveBg: string;
  tabActiveText: string;
  tabInactiveText: string;

  // ── AI agent ───────────────────────────────────────────────────────────────
  aiSuggestionBg: string;
  aiSuggestionBorder: string;
  aiSuggestionText: string;
  aiBubbleAssistantBg: string;
  aiBubbleAssistantBorder: string;
  aiBubbleAssistantText: string;
  aiInputBarBg: string;
  aiInputBarBorder: string;
  aiInputText: string;
  aiInputPlaceholder: string;

  // ── Select field ───────────────────────────────────────────────────────────
  selectSearchBg: string;
  selectOptionSelectedBg: string;

  // ── Pie / donut chart ──────────────────────────────────────────────────────
  pieDonutHole: string;

  // ── Status ─────────────────────────────────────────────────────────────────
  error: string;

  // ── Misc ───────────────────────────────────────────────────────────────────
  blurTint: "light" | "dark";
  statusBar: "dark-content" | "light-content";
};

export const lightColors: AppColors = {
  // Backgrounds
  backgroundGradient: ["#B8D4F5", "#e0cbf9", "#EEE8F8", "#DDD0F5"],
  backgroundGradientLocations: [0, 0.3, 0.6, 1],
  backgroundGradientStart: { x: 0, y: 0 },
  backgroundGradientEnd: { x: 1, y: 1 },
  containerBg: "#f9fafb",

  // Glass
  glassBg: "rgba(255, 255, 255, 0.45)",
  glassOverlay: "rgba(255, 255, 255, 0.17)",
  glassAndroidFallback: "rgba(255, 255, 255, 0.16)",

  // Brand
  primary: "#7C3AED",
  primaryLight: "#8b5cf6",
  primaryMuted: "#8559ebc8",

  // Text
  textPrimary: "#3B1F6A",
  textSecondary: "rgba(80, 60, 120, 0.7)",
  textMuted: "rgba(80, 60, 120, 0.4)",
  textLabel: "rgba(148, 163, 184, 0.8)",

  // Inputs
  inputBg: "rgba(255, 255, 255, 0.36)",
  inputBgDisabled: "rgba(255, 255, 255, 0.15)",
  inputBorder: "rgba(139, 92, 246, 0.2)",
  inputBorderDisabled: "rgba(139, 92, 246, 0.08)",
  inputText: "rgba(80, 60, 120, 0.85)",
  inputTextDisabled: "rgba(80, 60, 120, 0.35)",
  inputPlaceholder: "rgba(148, 163, 184, 0.5)",
  inputIcon: "rgba(100, 80, 140, 0.45)",

  // Chips
  chipInactiveBg: "rgba(255, 255, 255, 0.16)",
  chipInactiveBorder: "rgba(139, 92, 246, 0.2)",
  chipInactiveText: "#8559ebc8",
  chipActiveBg: "#8b5cf6",
  chipActiveBorder: "#8b5cf6",

  // Borders
  border: "rgba(139, 92, 246, 0.2)",
  borderCard: "rgba(255, 255, 255, 0.6)",

  // Expense / income cards
  incomeCardBg: "rgba(5, 150, 105, 0.08)",
  incomeCardBorder: "rgba(5, 150, 105, 0.2)",
  expenseCardBg: "rgba(220, 38, 38, 0.06)",
  expenseCardBorder: "rgba(220, 38, 38, 0.15)",
  expenseDescriptionText: "#7228dc",
  expenseMetaText: "#833be8c5",
  expenseAmountText: "#ec2020",
  incomeAmountText: "#34D399",
  monthText: "black",

  // Tab bar
  tabBarBg: "rgba(191, 198, 217, 0.24)",
  tabIconInactive: "#7228dc",
  tabActiveContainerBg: "rgba(114, 43, 220, 0.8)",

  // Header
  headerTitle: "#8559ebc8",
  headerActionBg: "rgba(255, 255, 255, 0.17)",

  // Summary card
  summaryCardBorder: "rgba(255, 255, 255, 0.6)",
  summaryGlassBg: "rgba(255, 255, 255, 0.17)",
  summaryLabelText: "#8559ebc8",
  summaryValueNeutral: "#3B1F6A",
  summaryToggleBg: "rgba(168, 85, 247, 0.1)",
  summaryToggleBorder: "rgba(168, 85, 247, 0.25)",
  summaryToggleText: "#7C3AED",

  // Search bar
  searchBg: "rgba(255, 255, 255, 0.45)",
  searchBorder: "rgba(139, 92, 246, 0.18)",
  searchText: "rgba(60, 40, 100, 0.85)",
  searchPlaceholder: "rgba(80, 60, 120, 0.3)",
  dropdownBg: "rgba(255, 255, 255, 0.97)",
  dropdownTitle: "#3B1F6A",
  dropdownSubtitle: "#8559ebc8",

  // Budget tabs
  tabBarContainerBg: "rgba(255, 255, 255, 0.12)",
  tabBarContainerBorder: "rgba(139, 92, 246, 0.15)",
  tabActiveBg: "rgba(255, 255, 255, 0.55)",
  tabActiveText: "#5B21B6",
  tabInactiveText: "rgba(80, 60, 120, 0.45)",

  // AI agent
  aiSuggestionBg: "rgba(255, 255, 255, 0.6)",
  aiSuggestionBorder: "rgba(139, 92, 246, 0.2)",
  aiSuggestionText: "#5B21B6",
  aiBubbleAssistantBg: "rgba(255, 255, 255, 0.7)",
  aiBubbleAssistantBorder: "rgba(139, 92, 246, 0.15)",
  aiBubbleAssistantText: "#3B1F6A",
  aiInputBarBg: "rgba(255, 255, 255, 0.7)",
  aiInputBarBorder: "rgba(139, 92, 246, 0.2)",
  aiInputText: "#3B1F6A",
  aiInputPlaceholder: "rgba(80, 60, 120, 0.4)",

  // Select field
  selectSearchBg: "rgba(238, 232, 248, 0.5)",
  selectOptionSelectedBg: "rgba(201, 168, 240, 0.18)",

  // Pie chart
  pieDonutHole: "#EEE8F8",

  // Status
  error: "#ef4444",

  // Misc
  blurTint: "light",
  statusBar: "dark-content",
};

export const darkColors: AppColors = {
  // Backgrounds
  backgroundGradient: ["#0D1B3E", "#1A0B3A", "#120720", "#0F0518"],
  backgroundGradientLocations: [0, 0.3, 0.6, 1],
  backgroundGradientStart: { x: 0, y: 0 },
  backgroundGradientEnd: { x: 1, y: 1 },
  containerBg: "#0F0518",

  // Glass
  glassBg: "rgba(139, 92, 246, 0.12)",
  glassOverlay: "rgba(139, 92, 246, 0.08)",
  glassAndroidFallback: "rgba(139, 92, 246, 0.10)",

  // Brand
  primary: "#a78bfa",
  primaryLight: "#c4b5fd",
  primaryMuted: "rgba(167, 139, 250, 0.85)",

  // Text
  textPrimary: "#ede9fe",
  textSecondary: "rgba(220, 210, 255, 0.75)",
  textMuted: "rgba(200, 185, 255, 0.45)",
  textLabel: "rgba(196, 181, 253, 0.7)",

  // Inputs
  inputBg: "rgba(139, 92, 246, 0.10)",
  inputBgDisabled: "rgba(139, 92, 246, 0.05)",
  inputBorder: "rgba(139, 92, 246, 0.35)",
  inputBorderDisabled: "rgba(139, 92, 246, 0.12)",
  inputText: "rgba(220, 210, 255, 0.9)",
  inputTextDisabled: "rgba(196, 181, 253, 0.35)",
  inputPlaceholder: "rgba(196, 181, 253, 0.35)",
  inputIcon: "rgba(196, 181, 253, 0.45)",

  // Chips
  chipInactiveBg: "rgba(139, 92, 246, 0.15)",
  chipInactiveBorder: "rgba(139, 92, 246, 0.35)",
  chipInactiveText: "rgba(196, 181, 253, 0.9)",
  chipActiveBg: "rgba(139, 92, 246, 0.85)",
  chipActiveBorder: "rgba(167, 139, 250, 0.7)",

  // Borders
  border: "rgba(139, 92, 246, 0.35)",
  borderCard: "rgba(139, 92, 246, 0.3)",

  // Expense / income cards
  incomeCardBg: "rgba(5, 150, 105, 0.15)",
  incomeCardBorder: "rgba(5, 150, 105, 0.25)",
  expenseCardBg: "rgba(220, 38, 38, 0.12)",
  expenseCardBorder: "rgba(220, 38, 38, 0.2)",
  expenseDescriptionText: "#c4b5fd",
  expenseMetaText: "rgba(196, 181, 253, 0.8)",
  expenseAmountText: "#f87171",
  incomeAmountText: "#34D399",
  monthText: "#ede9fe",

  // Tab bar
  tabBarBg: "rgba(15, 8, 35, 0.92)",
  tabIconInactive: "#a78bfa",
  tabActiveContainerBg: "rgba(139, 92, 246, 0.85)",

  // Header
  headerTitle: "rgba(196, 181, 253, 0.85)",
  headerActionBg: "rgba(139, 92, 246, 0.2)",

  // Summary card
  summaryCardBorder: "rgba(139, 92, 246, 0.3)",
  summaryGlassBg: "rgba(139, 92, 246, 0.08)",
  summaryLabelText: "rgba(196, 181, 253, 0.8)",
  summaryValueNeutral: "#ede9fe",
  summaryToggleBg: "rgba(139, 92, 246, 0.2)",
  summaryToggleBorder: "rgba(139, 92, 246, 0.4)",
  summaryToggleText: "#a78bfa",

  // Search bar
  searchBg: "rgba(139, 92, 246, 0.10)",
  searchBorder: "rgba(139, 92, 246, 0.3)",
  searchText: "rgba(220, 210, 255, 0.9)",
  searchPlaceholder: "rgba(196, 181, 253, 0.4)",
  dropdownBg: "#1A0B3A",
  dropdownTitle: "#ede9fe",
  dropdownSubtitle: "rgba(196, 181, 253, 0.8)",

  // Budget tabs
  tabBarContainerBg: "rgba(139, 92, 246, 0.1)",
  tabBarContainerBorder: "rgba(139, 92, 246, 0.25)",
  tabActiveBg: "rgba(139, 92, 246, 0.35)",
  tabActiveText: "#c4b5fd",
  tabInactiveText: "rgba(196, 181, 253, 0.4)",

  // AI agent
  aiSuggestionBg: "rgba(139, 92, 246, 0.15)",
  aiSuggestionBorder: "rgba(139, 92, 246, 0.35)",
  aiSuggestionText: "#c4b5fd",
  aiBubbleAssistantBg: "rgba(139, 92, 246, 0.15)",
  aiBubbleAssistantBorder: "rgba(139, 92, 246, 0.3)",
  aiBubbleAssistantText: "#ede9fe",
  aiInputBarBg: "rgba(139, 92, 246, 0.12)",
  aiInputBarBorder: "rgba(139, 92, 246, 0.35)",
  aiInputText: "#ede9fe",
  aiInputPlaceholder: "rgba(196, 181, 253, 0.4)",

  // Select field
  selectSearchBg: "rgba(139, 92, 246, 0.15)",
  selectOptionSelectedBg: "rgba(139, 92, 246, 0.3)",

  // Pie chart
  pieDonutHole: "#120720",

  // Status
  error: "#f87171",

  // Misc
  blurTint: "dark",
  statusBar: "light-content",
};
