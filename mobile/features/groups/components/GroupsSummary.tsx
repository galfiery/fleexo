import { calculateBalance } from "@/features/expenses/utils/expenses-utils";
import BalanceCard, {
  SummaryItem,
} from "@/features/groups/components/BalanceCard";
import { TrendingDown, TrendingUp } from "lucide-react-native";
import React from "react";
import { GroupsSummaryItem } from "../hooks/useGroupsScreen";

type Props = {
  items: GroupsSummaryItem[];
  currency: string;
};

export const GroupsSummary = ({ items, currency }: Props) => {
  if (!items.length) return null;

  const mappedItems: SummaryItem[] = items.map((item) => ({
    label: item.label,
    value: calculateBalance(item.value, 1),
    positive: item.positive,
    icon:
      item.type === "receive" ? (
        <TrendingUp size={16} color="#00f5a0" />
      ) : (
        <TrendingDown size={16} color="#ff6b6b" />
      ),
  }));

  return <BalanceCard items={mappedItems} currency={currency} />;
};
