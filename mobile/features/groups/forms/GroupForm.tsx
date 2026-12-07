import { useTheme } from "@/features/theme/useTheme";
import { useRouter } from "expo-router";
import { Check, DollarSign, FileText, Trash2 } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import Button from "@/components/ui/Button";
import EmojiInput from "@/components/ui/EmojiInput";
import FormKeyboardScreen from "@/components/ui/FormKeyboardScreen";
import IconButton from "@/components/ui/IconButton";
import InputField from "@/components/ui/InputField";
import SelectField from "@/components/ui/SelectField";
import { UserBase } from "@/features/auth/dto/user.dto";
import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { useCurrencies } from "@/features/currencies/hooks/useCurrencies";
import { EXPENSE_AND_GROUP_COLORS } from "@/features/expense-group/constants/expense-group-colors";
import { useDeleteGroup } from "@/features/group-detail/hooks/useDeleteGroup";
import { useGroupUsers } from "@/features/group-detail/hooks/useGroupUsers";
import { useUpdateGroup } from "@/features/group-detail/hooks/useUpdateGroup";
import {
  createGroupSchema,
  MAX_TEXT_LENGTH,
  type CreateGroupRequest,
} from "@fleexo/shared";
import { GroupBase } from "@/features/groups/dto/group.dto";
import { useCreateGroup } from "@/features/groups/hooks/useCreateGroup";
import { useGroups } from "../hooks/useGroups";
import { confirmDelete } from "@/utils/confirmDelete";
import { useSchemaValid } from "@/hooks/useSchemaValid";

interface GroupFormProps {
  onSave: () => void;
  onCancel: () => void;
  initialData?: GroupBase;
  mode?: "create" | "edit";
  isReadOnly: boolean;
}

export default function GroupForm({
  onSave,
  onCancel,
  initialData,
  mode = "create",
  isReadOnly = false,
}: GroupFormProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  const { createGroup } = useCreateGroup();
  const { updateGroup } = useUpdateGroup();
  const { deleteGroup } = useDeleteGroup();
  const { selectedGroup } = useGroups();

  const sourceGroup = initialData ?? selectedGroup;
  const { groupUsers } = useGroupUsers(sourceGroup?.id);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("");
  const [color, setColor] = useState("rgba(245, 158, 11, 0.5)");
  const [members, setMembers] = useState<UserBase[]>([]);
  const [loading, setLoading] = useState(false);
  const [currency, setCurrency] = useState(user?.currency?.id);
  const { currencies } = useCurrencies();

  useEffect(() => {
    if (mode === "edit" && sourceGroup) {
      setName(sourceGroup.name);
      setDescription(sourceGroup.description ?? "");
      setIcon(sourceGroup.icon ?? "");
      setColor(sourceGroup.color ?? "rgba(245, 158, 11, 0.5)");
      setMembers(groupUsers ?? []);
      setCurrency(sourceGroup.currency?.id);
    } else {
      setName("");
      setDescription("");
      setIcon("");
      setColor("rgba(245, 158, 11, 0.5)");
      setMembers([]);
      setCurrency(user?.currency?.id);
    }
  }, [mode, sourceGroup, groupUsers, user?.currency?.id]);

  const buildDto = useCallback(
    (): CreateGroupRequest => ({
      name,
      description,
      icon,
      color,
      currencyId: currency || user?.currency?.id || "",
      usersIds:
        mode === "create"
          ? [...members.map((m) => m.id), user?.id ?? ""]
          : members.map((m) => m.id),
    }),
    [
      name,
      description,
      icon,
      color,
      members,
      user?.id,
      user?.currency?.id,
      currency,
      mode,
    ],
  );

  // Same rules as the server; an edit sends every field too.
  const dto = useMemo(buildDto, [buildDto]);
  const isFormValid = useSchemaValid(createGroupSchema, dto);

  const handleSave = useCallback(async () => {
    if (isReadOnly) return;

    setLoading(true);
    try {
      const dto = buildDto();

      if (mode === "edit" && sourceGroup) {
        await updateGroup(sourceGroup.id, dto);
      } else {
        await createGroup(dto);
      }

      router.push("/(tabs)/groups");
      onSave();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [
    isReadOnly,
    mode,
    sourceGroup,
    buildDto,
    createGroup,
    updateGroup,
    router,
    onSave,
  ]);

  const handleDelete = useCallback(() => {
    if (!sourceGroup || isReadOnly) return;

    confirmDelete({
      title: t("common.deleteAlert.title"),
      message: t("common.deleteAlert.message"),
      confirmLabel: t("common.delete"),
      cancelLabel: t("common.cancel"),
      onConfirm: () => {
        onSave();
        deleteGroup(sourceGroup.id).catch(console.error);
      },
    });
  }, [sourceGroup, isReadOnly, deleteGroup, onSave, t]);

  return (
    <FormKeyboardScreen
      scrollStyle={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      {/* Campo emoji + nome */}
      <View style={styles.fieldGroupRow}>
        <EmojiInput value={icon} onChangeText={setIcon} maxLength={1} />
        <InputField
          icon={<FileText size={20} color={colors.primaryMuted} />}
          placeholder={t("forms.group.name")}
          value={name}
          maxLength={MAX_TEXT_LENGTH}
          onChangeText={setName}
          style={styles.descriptionInput}
          height={47}
        />
      </View>

      <View style={styles.fieldGroup}>
        <SelectField
          placeholder="Seleziona una valuta"
          icon={<DollarSign size={20} color={colors.primaryMuted} />}
          value={currency || ""}
          options={currencies.map((c) => ({
            value: c.id,
            label: `${c.code} - ${c.description}`,
          }))}
          onChange={setCurrency}
          disabled={loading || isReadOnly}
          searchable
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: colors.textLabel }]}>
          {t("forms.expenseCategory.color")}
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.colorList}
        >
          {EXPENSE_AND_GROUP_COLORS.map((c) => (
            <IconButton
              key={c}
              style={[
                styles.colorItem,
                { backgroundColor: c },
                color === c && styles.colorItemSelected,
              ]}
              onPress={() => setColor(c)}
              activeOpacity={0.7}
              icon={color === c && <Text style={styles.colorCheckmark}>✓</Text>}
            />
          ))}
        </ScrollView>
      </View>

      {/* Pulsanti */}
      <View style={styles.buttonsContainer}>
        <Button
          variant="primary"
          icon={<Check size={20} color="#ffffff" />}
          text={t("forms.group.saveButton")}
          fullWidth
          disabled={loading || isReadOnly || !isFormValid}
          onPress={handleSave}
        />
        {mode === "edit" && !isReadOnly && (
          <Button
            variant="outline"
            icon={<Trash2 size={18} color={colors.primary} />}
            text={t("common.delete")}
            fullWidth
            onPress={handleDelete}
            disabled={loading || isReadOnly}
          />
        )}
      </View>
    </FormKeyboardScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent", paddingTop: 16 },
  contentContainer: { paddingHorizontal: 24, paddingBottom: 32 },
  fieldGroup: { marginBottom: 16 },
  label: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.5,
    marginBottom: 5,
    marginLeft: 2,
    textTransform: "uppercase",
  },
  buttonsContainer: { marginTop: 24, gap: 12 },
  fieldGroupRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  descriptionInput: {
    flex: 1,
  },
  colorList: {
    gap: 10,
    paddingVertical: 4,
  },
  colorItem: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  colorItemSelected: {
    borderColor: "rgba(255, 255, 255, 0.8)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  colorCheckmark: {
    color: "white",
    fontSize: 14,
    fontWeight: "700",
  },
});
