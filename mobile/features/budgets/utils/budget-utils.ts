/**
 * Utility functions for budgets: series deduplication and month bounds.
 */

import { BudgetBase } from "../dto/budget.dto";

// ─── Series grouping (renewal deduplication) ─────────────────────────────────

/**
 * A "standard" budget renews into a brand new row every period (see
 * BudgetsService.maybeRenewBudget on the backend) — same wallet/category/
 * title/frequency, new id, new date range; that's also exactly the tuple
 * maybeRenewBudget itself checks to avoid renewing twice, so it doubles as
 * this series' natural identity. "long" budgets never renew (only
 * `type: 'standard'` is eligible — see BudgetsService.renewExpiredBudgets),
 * so each one is always its own series.
 */
function seriesKey(budget: BudgetBase): string {
  if (budget.type === "long") return `long:${budget.id}`;
  return `standard:${budget.walletId}:${budget.category?.id}:${budget.title}:${budget.frequency}`;
}

/**
 * The main Budgets screen never shows this duplication because it filters
 * to a single browsed month (see useBudgetsView) — a different mechanism
 * that happens to only ever surface one period per series at a time. A
 * management list with no month filter needs its own answer: exactly one
 * row per series, picked as whichever period covers today, or (for a
 * paused series with no current period) the most recently started one.
 */
export function selectLatestBudgetPerSeries(
  budgets: BudgetBase[],
): BudgetBase[] {
  const today = new Date();
  const groups = new Map<string, BudgetBase[]>();

  for (const budget of budgets) {
    const key = seriesKey(budget);
    const group = groups.get(key);
    if (group) group.push(budget);
    else groups.set(key, [budget]);
  }

  const result: BudgetBase[] = [];
  for (const group of groups.values()) {
    const current = group.find(
      (b) => new Date(b.startDate) <= today && new Date(b.endDate) >= today,
    );
    if (current) {
      result.push(current);
      continue;
    }

    const [latest] = [...group].sort(
      (a, b) =>
        new Date(b.startDate).getTime() - new Date(a.startDate).getTime(),
    );
    result.push(latest);
  }

  return result;
}

// ─── Month helpers ────────────────────────────────────────────────────────────

export function getStartOfMonth(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
}

export function getEndOfMonth(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
}
