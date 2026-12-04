import ScreenBackground from "@/components/ui/ScreenBackground";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import { UserDetail } from "@/features/auth/dto/user.dto";
import { ExpenseGroupDetail } from "@/features/expenses/dto/expenses.dto";
import BalanceCard, {
  SummaryItem,
} from "@/features/groups/components/BalanceCard";
import GroupDetailHeader from "@/features/groups/components/GroupDetailHeader";
import GroupExpensesList from "@/features/groups/components/GroupExpensesList";
import ShareInviteButton from "@/features/groups/components/ShareInviteButton";
import { GroupOverview } from "@/features/groups/dto/group-overview.dto";
import { GroupBase } from "@/features/groups/dto/group.dto";
import { useTheme } from "@/features/theme/useTheme";
import { t } from "i18next";
import { Plus } from "lucide-react-native";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  selectedGroup: GroupBase;
  expenses: ExpenseGroupDetail[];
  overview: GroupOverview | null;
  showBalances: boolean;
  toggleBalances: () => void;
  summaryItems: SummaryItem[];
  loggedUser: UserDetail | null;
  onSettingsPress: () => void;
  onExpensePress: (expense: ExpenseGroupDetail, group: GroupBase) => void;
  onAddExpense: () => void;
  onLeaveGroup: () => void;
  leaveGroupLoading?: boolean;
};

export const GroupDetailView = ({
  selectedGroup,
  expenses,
  overview,
  showBalances,
  toggleBalances,
  summaryItems,
  loggedUser,
  onSettingsPress,
  onExpensePress,
  onAddExpense,
  onLeaveGroup,
  leaveGroupLoading = false,
}: Props) => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const isOwner = selectedGroup.ownerId === loggedUser?.id;
  // The owner can only leave once there's another member to hand ownership
  // to — otherwise leaving would strand the group with no one able to
  // access or manage it (see leaveGroup on the backend).
  const hasOtherMembers = (selectedGroup.members ?? []).some(
    (member) => member.id !== selectedGroup.ownerId,
  );
  const canLeaveGroup = !isOwner || hasOtherMembers;
  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top, backgroundColor: colors.containerBg },
      ]}
    >
      <ScreenBackground />
      <GroupDetailHeader
        id={selectedGroup.id}
        name={selectedGroup.name}
        icon={selectedGroup.icon}
        color={selectedGroup.color}
        members={selectedGroup.members ?? []}
        onSettingsPress={onSettingsPress}
        isOwner={isOwner}
        onLeaveGroup={canLeaveGroup ? onLeaveGroup : undefined}
        leaveGroupLoading={leaveGroupLoading}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View>
          <ShareInviteButton groupId={selectedGroup.id} isOwner={isOwner} />
        </View>

        <BalanceCard
          items={summaryItems}
          members={overview?.members}
          showToggle
          showValues={showBalances}
          onToggle={toggleBalances}
          currency={selectedGroup.currency?.symbol}
        />

        <View style={styles.activitySection}>
          {expenses.length > 0 ? (
            <GroupExpensesList
              group={selectedGroup}
              expenses={expenses}
              onExpensePress={(expense) =>
                onExpensePress(expense, selectedGroup)
              }
            />
          ) : (
            <EmptyState
              title={t("pages.expensesGroup.emptyState.title")}
              description={t("pages.expensesGroup.emptyState.subtitle")}
              illustration={require("../../../assets/illustrations/ill-expense-group-1.png")}
            />
          )}
        </View>
      </ScrollView>

      <View
        style={[styles.fabContainer, { paddingBottom: insets.bottom + 50 }]}
      >
        <Button
          variant="fabGlass"
          onPress={onAddExpense}
          icon={<Plus size={28} color="white" />}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    paddingHorizontal: 24,
  },
  scrollContent: { gap: 16 },
  activitySection: {
    flexDirection: "column",
    gap: 12,
  },
  fabContainer: {
    position: "absolute",
    right: 24,
    bottom: 24,
    zIndex: 1000,
    opacity: 0.9,
  },
});
