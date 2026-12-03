import { useTheme } from "@/features/theme/useTheme";
import { Translate } from "@/types/i18n";
import { Plus } from "lucide-react-native";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

type Props = {
  t: Translate;
  onPress: () => void;
};

export function CreateGroupCard({ t, onPress }: Props) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      style={[styles.card, { borderColor: colors.primary + "55" }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.plusButton, { backgroundColor: colors.primary }]}>
        <Plus size={22} color="#ffffff" strokeWidth={2.5} />
      </View>
      <Text style={[styles.label, { color: colors.primary }]} numberOfLines={2}>
        {t("pages.overview.createGroup")}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 140,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  plusButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#7C3AED",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
});
