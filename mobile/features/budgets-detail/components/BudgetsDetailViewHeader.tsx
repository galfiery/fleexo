import IconButton from "@/components/ui/IconButton";
import { useTheme } from "@/features/theme/useTheme";
import { useRouter } from "expo-router";
import { ArrowLeft, MoreHorizontal } from "lucide-react-native";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

interface BudgetDetailHeaderProps {
  title: string;
  categoryIcon: string;
  categoryColor: string;
  onEditPress?: () => void;
}

export default function BudgetDetailHeader({
  title,
  categoryIcon,
  categoryColor,
  onEditPress,
}: BudgetDetailHeaderProps) {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <IconButton
        onPress={() => router.back()}
        style={styles.backButton}
        backgroundColor={colors.headerActionBg}
        icon={<ArrowLeft size={24} color={colors.primaryMuted} />}
      />

      <View
        style={[
          styles.iconContainer,
          { backgroundColor: categoryColor + "33" },
        ]}
      >
        <Text style={styles.icon}>{categoryIcon}</Text>
      </View>

      <View style={styles.textInfo}>
        <Text
          style={[styles.name, { color: colors.textPrimary }]}
          numberOfLines={1}
        >
          {title}
        </Text>
      </View>

      {onEditPress && (
        <IconButton
          style={styles.editButton}
          backgroundColor={colors.headerActionBg}
          onPress={onEditPress}
          icon={<MoreHorizontal size={20} color={colors.primaryMuted} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "transparent",
    paddingVertical: 16,
    paddingHorizontal: 24,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  icon: {
    fontSize: 24,
  },
  textInfo: {
    flex: 1,
  },
  name: {
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  editButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
});
