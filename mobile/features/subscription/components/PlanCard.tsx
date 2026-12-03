import { useTheme } from "@/features/theme/useTheme";
import { Circle, CircleCheck } from "lucide-react-native";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

type Props = {
  label: string;
  price: string;
  subtext: string;
  perMonthEquivalent?: string;
  badgeText?: string;
  highlighted?: boolean;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
};

/** A selectable Monthly/Yearly plan card — used by both the Premium
 * paywall (choosing a plan before subscribing) and the profile's
 * Subscription Management screen (switching between plans). */
export function PlanCard({
  label,
  price,
  subtext,
  perMonthEquivalent,
  badgeText,
  highlighted,
  selected,
  disabled,
  onPress,
}: Props) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
      style={[
        styles.planCard,
        {
          backgroundColor: selected
            ? colors.chipActiveBg
            : colors.chipInactiveBg,
          borderColor: selected
            ? colors.chipActiveBorder
            : colors.chipInactiveBorder,
        },
        highlighted && !selected && { borderColor: colors.primary },
        disabled && !selected && styles.disabled,
      ]}
    >
      {badgeText && (
        <View style={[styles.planBadge, { backgroundColor: colors.primary }]}>
          <Text style={styles.planBadgeText}>{badgeText}</Text>
        </View>
      )}

      <View style={styles.planCardHeader}>
        {selected ? (
          <CircleCheck
            size={18}
            color={selected ? "#ffffff" : colors.primary}
          />
        ) : (
          <Circle size={18} color={colors.chipInactiveText} />
        )}
        <Text
          style={[
            styles.planLabel,
            { color: selected ? "#ffffff" : colors.chipInactiveText },
          ]}
        >
          {label}
        </Text>
      </View>

      <Text
        style={[
          styles.planPrice,
          { color: selected ? "#ffffff" : colors.chipInactiveText },
        ]}
      >
        {price}
      </Text>
      <Text
        style={[
          styles.planSubtext,
          { color: selected ? "rgba(255,255,255,0.8)" : colors.textMuted },
        ]}
      >
        {subtext}
      </Text>
      {perMonthEquivalent && (
        <Text
          style={[
            styles.planEquivalent,
            { color: selected ? "rgba(255,255,255,0.8)" : colors.textMuted },
          ]}
        >
          {perMonthEquivalent}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  planCard: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 12,
  },
  disabled: {
    opacity: 0.5,
  },
  planBadge: {
    position: "absolute",
    top: -10,
    alignSelf: "center",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  planBadgeText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  planCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
    marginBottom: 6,
  },
  planLabel: {
    fontSize: 13,
    fontWeight: "700",
  },
  planPrice: {
    fontSize: 20,
    fontWeight: "800",
  },
  planSubtext: {
    fontSize: 11,
    marginTop: 2,
  },
  planEquivalent: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: "600",
  },
});
