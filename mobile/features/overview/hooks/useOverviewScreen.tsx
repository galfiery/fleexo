import { useAppModal } from "@/components/modals/context/AppModalContext";
import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { BudgetBase } from "@/features/budgets/dto/budget.dto";
import { useBudgets } from "@/features/budgets/hooks/useBudgets";
import {
  getEndOfMonth,
  getStartOfMonth,
} from "@/features/budgets/utils/budget-utils";
import { useExpenseModal } from "@/features/expenses/hooks/useExpenseModal";
import { groupExpensesByDate } from "@/features/expenses/utils/expenses-utils";
import { GroupBase } from "@/features/groups/dto/group.dto";
import { useGroups } from "@/features/groups/hooks/useGroups";
import { useGroupsActions } from "@/features/groups/hooks/useGroupsActions";
import GroupsService from "@/features/groups/services/groups.service";
import { RatingPromptModal } from "@/features/rating/components/RatingPromptModal";
import { useAppRating } from "@/features/rating/hooks/useAppRating";
import WalletManagementModal from "@/features/wallets/components/WalletManagementModal";
import { useWallet } from "@/features/wallets/hooks/useWallet";
import { useWalletExpensesQuery } from "@/features/wallets/hooks/useWalletExpensesQuery";
import { queryKeys } from "@/services/queryKeys";
import { useFocusEffect } from "expo-router";
import { useQueries } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useCallback, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { GroupExpenseItem } from "../components/RecentGroupExpensesCard";

const RECENT_GROUPS_LIMIT = 3;
const RECENT_EXPENSES_LIMIT = 3;
const RECENT_GROUP_EXPENSES_LIMIT = 3;
const THIS_MONTH_BUDGETS_LIMIT = 3;

export function useOverviewScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { open } = useAppModal();
  const { openExpense } = useExpenseModal();
  const loggedUser = useAuthStore((state) => state.user);
  const { selectedWallet } = useWallet();

  const {
    groups,
    loading: loadingGroups,
    selectGroup,
    reload: reloadGroups,
  } = useGroups();

  const { data: expenses = [], isLoading: loadingExpenses } =
    useWalletExpensesQuery(selectedWallet?.id ?? undefined);

  const { budgets, loading: loadingBudgets, selectBudget } = useBudgets();

  const { handleAddGroup } = useGroupsActions({ onGroupCreated: reloadGroups });

  const groupExpenseQueries = useQueries({
    queries: groups.map((group) => ({
      queryKey: queryKeys.groupExpenses(group.id),
      queryFn: () => GroupsService.getGroupExpenses(group.id),
      enabled: groups.length > 0,
    })),
  });

  useFocusEffect(
    useCallback(() => {
      reloadGroups();
    }, [reloadGroups]),
  );

  const recentGroups = groups.slice(0, RECENT_GROUPS_LIMIT);

  const loadingGroupExpenses = groupExpenseQueries.some((q) => q.isLoading);

  // Rating prompt — see useAppRating.ts for eligibility/cooldown rules and
  // the native review call. This is the app's only trigger site (Overview),
  // deliberately not on the very first focus after launch (never "as soon
  // as the app opens"), and only once data has actually loaded so the
  // action count isn't checked against a still-empty list.
  const { isEligible, markPromptShown, requestRating } = useAppRating();
  const hasCheckedRatingThisSession = useRef(false);
  const isFirstOverviewFocus = useRef(true);

  const meaningfulActionCount =
    expenses.length +
    groups.length +
    budgets.length +
    groupExpenseQueries.reduce((sum, q) => sum + (q.data?.length ?? 0), 0);

  const dataStillLoading =
    loadingGroups || loadingExpenses || loadingBudgets || loadingGroupExpenses;

  useFocusEffect(
    useCallback(() => {
      if (isFirstOverviewFocus.current) {
        isFirstOverviewFocus.current = false;
        return;
      }
      if (hasCheckedRatingThisSession.current) return;
      if (dataStillLoading || !loggedUser?.createdAt) return;

      hasCheckedRatingThisSession.current = true;

      (async () => {
        const eligible = await isEligible(
          loggedUser.createdAt,
          meaningfulActionCount,
        );
        if (!eligible) return;

        await markPromptShown();

        open(
          (closeModal: () => void) => (
            <RatingPromptModal
              onRate={() => {
                requestRating();
                closeModal();
              }}
              onNotNow={closeModal}
            />
          ),
          { hideHeader: true, dismissible: true },
        );
      })();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dataStillLoading, meaningfulActionCount, loggedUser?.createdAt]),
  );

  const recentGroupExpenses: GroupExpenseItem[] = groups
    .flatMap((group, index) =>
      (groupExpenseQueries[index]?.data ?? []).map((expense) => ({
        expense,
        groupId: group.id,
        groupName: group.name,
      })),
    )
    .sort(
      (a, b) =>
        new Date(b.expense.date).getTime() - new Date(a.expense.date).getTime(),
    )
    .slice(0, RECENT_GROUP_EXPENSES_LIMIT);

  const recentExpenses = [...expenses]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, RECENT_EXPENSES_LIMIT);

  const recentExpensesGrouped = groupExpensesByDate(recentExpenses);

  const thisMonthBudgets = useMemo(() => {
    const startOfMonth = getStartOfMonth();
    const endOfMonth = getEndOfMonth();
    return budgets
      .filter(
        (budget) =>
          new Date(budget.startDate) <= endOfMonth &&
          new Date(budget.endDate) >= startOfMonth,
      )
      .slice(0, THIS_MONTH_BUDGETS_LIMIT);
  }, [budgets]);

  const handleSelectGroup = useCallback(
    (group: GroupBase) => {
      selectGroup(group);
      router.push(`/groups/${group.id}`);
    },
    [selectGroup, router],
  );

  const handleSeeAllGroups = useCallback(() => {
    router.push("/groups");
  }, [router]);

  const handleGroupExpensePress = useCallback(
    (item: GroupExpenseItem) => {
      router.push(`/groups/${item.groupId}`);
    },
    [router],
  );

  const handleSeeAllExpenses = useCallback(() => {
    router.push("/budgets");
  }, [router]);

  const handleBudgetPress = useCallback(
    (budget: BudgetBase) => {
      selectBudget(budget);
      router.push(`/(tabs)/budgets/${budget.id}`);
    },
    [selectBudget, router],
  );

  const handleSeeAllBudgets = useCallback(() => {
    router.push("/budgets");
  }, [router]);

  const handleManageWallets = useCallback(() => {
    open(() => <WalletManagementModal />, {
      title: t("forms.wallet.manageWallets"),
    });
  }, [open, t]);

  const greeting = t("pages.overview.greeting", {
    name: loggedUser?.firstName ?? "",
  });

  return {
    t,
    loggedUser,
    greeting,
    recentGroups,
    loadingGroups,
    recentGroupExpenses,
    loadingGroupExpenses,
    recentExpensesGrouped,
    hasRecentExpenses: recentExpenses.length > 0,
    loadingExpenses,
    thisMonthBudgets,
    loadingBudgets,
    handleSelectGroup,
    handleSeeAllGroups,
    handleSeeAllExpenses,
    handleAddGroup,
    handleGroupExpensePress,
    handleExpensePress: openExpense,
    handleBudgetPress,
    handleSeeAllBudgets,
    handleManageWallets,
  };
}
