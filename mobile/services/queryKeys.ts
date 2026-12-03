import { StatisticsRangeFilter } from "@/features/expenses/dto/expense-overview.dto";
import { QueryKey } from "@tanstack/react-query";

/**
 * Every TanStack Query key in the app. `all` is the prefix: invalidating it
 * reaches every more specific key of the same entity.
 */
export const queryKeys = {
  wallets: ["wallets"],
  expenses: {
    all: ["expenses"],
    byWallet: (walletId?: string) => ["expenses", walletId],
  },
  expensesOverview: {
    all: ["expenses-overview"],
    byRange: (walletId?: string, range?: StatisticsRangeFilter | null) => [
      "expenses-overview",
      walletId,
      range,
    ],
  },
  budgets: {
    all: ["budgets"],
    byWallet: (walletId?: string) => ["budgets", walletId],
  },
  budgetExpenses: {
    all: ["budget-expenses"],
    byBudget: (budgetId?: string) => ["budget-expenses", budgetId],
  },
  recurringTransactions: {
    all: ["recurring-transactions"],
    byUser: (userId: string | null) => ["recurring-transactions", userId],
  },
  categoriesWithBudgets: ["expense-categories", "with-budgets"],
  groups: ["groups"],
  groupOverview: (groupId?: string) => ["group-overview", groupId],
  groupExpenses: (groupId?: string) => ["group-expenses", groupId],
  groupUsers: (groupId?: string | null) => ["group-users", groupId],
  notifications: {
    all: ["notifications"],
    unreadCount: ["notifications", "unread-count"],
    list: (language: string) => ["notifications", "list", language],
  },
  offerings: ["subscription", "offerings"],
  subscriptionStatus: {
    all: ["subscription-status"],
    byUser: (userId: string | null) => ["subscription-status", userId],
  },
};

const expense: QueryKey[] = [
  queryKeys.expenses.all,
  queryKeys.expensesOverview.all,
  queryKeys.budgets.all,
  queryKeys.budgetExpenses.all,
];

/** What goes stale when one of these entities is written. */
export const staleAfter = {
  expense,
  recurringTransaction: [...expense, queryKeys.recurringTransactions.all],
  budgetStatus: [queryKeys.budgets.all, queryKeys.budgetExpenses.all],
  // A budget also decides whether its category can be deleted from the
  // category settings modal.
  budget: [
    queryKeys.budgets.all,
    queryKeys.budgetExpenses.all,
    queryKeys.categoriesWithBudgets,
  ],
  /** Default wallet changed, or a wallet deleted. */
  walletSelection: [
    queryKeys.wallets,
    queryKeys.expenses.all,
    queryKeys.expensesOverview.all,
    queryKeys.budgets.all,
  ],
  groupExpense: (groupId?: string): QueryKey[] =>
    groupId
      ? [
          queryKeys.groups,
          queryKeys.groupExpenses(groupId),
          queryKeys.groupOverview(groupId),
        ]
      : [queryKeys.groups],
};
