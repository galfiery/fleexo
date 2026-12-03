import { useTheme } from "@/features/theme/useTheme";
import { LucideIcon, Pause, Play, Trash2 } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { RecurringStatusBadge } from "./RecurringStatusBadge";

const GREEN = "#059669";
const GREEN_BORDER = "rgba(5,150,105,0.3)";
const RED = "#DC2626";
const RED_BORDER = "rgba(220,38,38,0.3)";

interface ManagedItemCardProps {
  /** Translation group: the status wording is gendered per item kind. */
  translations: "budgetManagement" | "recurringManagement";
  icon: string;
  iconColor?: string;
  title: string;
  meta: string;
  metaRight?: React.ReactNode;
  isActive: boolean;
  editIcon: LucideIcon;
  onEdit: () => void;
  onPause: () => void;
  onResume: () => void;
  onDelete: () => void;
}

/** Row of a "Manage ..." modal: summary, status, edit/pause-resume/delete. */
export default function ManagedItemCard({
  translations,
  icon,
  iconColor,
  title,
  meta,
  metaRight,
  isActive,
  editIcon,
  onEdit,
  onPause,
  onResume,
  onDelete,
}: ManagedItemCardProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.glassBg, borderColor: colors.border },
      ]}
    >
      <View style={styles.headerRow}>
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: iconColor ?? colors.primary + "1F" },
          ]}
        >
          <Text style={styles.icon}>{icon}</Text>
        </View>

        <View style={styles.textBlock}>
          <Text
            style={[styles.title, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {title}
          </Text>
          <View style={styles.metaRow}>
            <Text
              style={[styles.meta, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {meta}
            </Text>
            {metaRight}
          </View>
        </View>

        <RecurringStatusBadge
          active={isActive}
          label={t(`forms.${translations}.${isActive ? "active" : "paused"}`)}
        />
      </View>

      <View style={styles.actionsRow}>
        <ActionButton
          icon={editIcon}
          label={t("common.edit")}
          color={colors.primary}
          borderColor={colors.border}
          onPress={onEdit}
        />
        {isActive ? (
          <ActionButton
            icon={Pause}
            label={t(`forms.${translations}.pause`)}
            color={colors.textSecondary}
            borderColor={colors.border}
            onPress={onPause}
          />
        ) : (
          <ActionButton
            icon={Play}
            label={t(`forms.${translations}.resume`)}
            color={GREEN}
            borderColor={GREEN_BORDER}
            onPress={onResume}
          />
        )}
        <ActionButton
          icon={Trash2}
          label={t("common.delete")}
          color={RED}
          borderColor={RED_BORDER}
          onPress={onDelete}
        />
      </View>
    </View>
  );
}

interface ActionButtonProps {
  icon: LucideIcon;
  label: string;
  color: string;
  borderColor: string;
  onPress: () => void;
}

function ActionButton({
  icon: Icon,
  label,
  color,
  borderColor,
  onPress,
}: ActionButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.actionButton, { borderColor }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Icon size={14} color={color} />
      <Text style={[styles.actionText, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 12 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: { fontSize: 18 },
  textBlock: { flex: 1, gap: 2 },
  title: { fontSize: 14, fontWeight: "600" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  meta: { fontSize: 12, flexShrink: 1 },
  actionsRow: { flexDirection: "row", gap: 8 },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  actionText: { fontSize: 12, fontWeight: "600" },
});
