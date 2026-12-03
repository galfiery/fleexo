import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/features/theme/useTheme";
import { ExpenseCategoryStatistics } from "../dto/expense-overview.dto";
import { getCategoryLabel } from "../utils/category-label";
import { formatAmount } from "../utils/expenses-utils";
import CategoryBar from "./CategoryBar";

interface CategoryGroupProps {
  categories: ExpenseCategoryStatistics[];
  currency: string;
  totalExpensesAmount: number;
  onCategoryPress?: (category: ExpenseCategoryStatistics) => void;
}

export const CategoryGroup: React.FC<CategoryGroupProps> = ({
  categories,
  currency = "€",
  totalExpensesAmount,
  onCategoryPress,
}) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const totalAmount = categories.reduce((sum, cat) => sum + cat.totalAmount, 0);

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom + 70 }]}>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.glassBg, borderColor: colors.borderCard },
        ]}
      >
        {categories.map((category, index) => {
          const percentage =
            totalAmount > 0
              ? Math.round((category.totalAmount / totalAmount) * 100)
              : 0;

          return (
            <CategoryBar
              key={category.id}
              icon={category.icon}
              label={getCategoryLabel(category, t)}
              amount={category.totalAmount}
              percentage={percentage}
              color={category.color}
              currency={currency}
              isLast={index === categories.length - 1}
              onPress={
                onCategoryPress ? () => onCategoryPress(category) : undefined
              }
            />
          );
        })}

        <View style={[styles.footer, { borderTopColor: colors.border }]}>
          <Text style={[styles.footerLabel, { color: colors.textSecondary }]}>
            {t("cards.monthlySummary.total")}
          </Text>
          <Text style={[styles.footerAmount, { color: colors.textPrimary }]}>
            {currency} {formatAmount(totalExpensesAmount)}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 16,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  footerLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  footerAmount: {
    fontSize: 15,
    fontWeight: "700",
  },
});
