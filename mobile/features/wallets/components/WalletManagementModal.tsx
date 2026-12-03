import IconButton from "@/components/ui/IconButton";
import { useRequirePremium } from "@/features/subscription/hooks/useRequirePremium";
import { useTheme } from "@/features/theme/useTheme";
import { ChevronLeft, Plus, Star, Trash2, Wallet } from "lucide-react-native";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import WalletForm from "@/features/expenses/forms/WalletForm";
import { confirmDelete } from "@/utils/confirmDelete";
import { WalletBase } from "../dto/wallet.dto";
import { useWallet } from "../hooks/useWallet";

type Screen =
  { mode: "list" } | { mode: "create" } | { mode: "edit"; wallet: WalletBase };

export default function WalletManagementModal() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const {
    wallets,
    setDefaultWallet,
    deleteWallet,
    isSettingDefault,
    isDeleting,
  } = useWallet();
  const { requirePremium } = useRequirePremium();
  const [screen, setScreen] = useState<Screen>({ mode: "list" });

  if (screen.mode !== "list") {
    return (
      <View style={styles.formWrapper}>
        <TouchableOpacity
          style={styles.backRow}
          onPress={() => setScreen({ mode: "list" })}
          activeOpacity={0.7}
        >
          <ChevronLeft size={18} color={colors.primary} />
          <Text style={[styles.backText, { color: colors.primary }]}>
            {t("common.back")}
          </Text>
        </TouchableOpacity>

        <WalletForm
          mode={screen.mode}
          initialData={screen.mode === "edit" ? screen.wallet : undefined}
          onSave={() => setScreen({ mode: "list" })}
          onCancel={() => setScreen({ mode: "list" })}
        />
      </View>
    );
  }

  const handleSetDefault = async (wallet: WalletBase) => {
    if (wallet.isDefault || isSettingDefault) return;
    if (!requirePremium()) return;
    await setDefaultWallet(wallet.id);
  };

  const handleDelete = (wallet: WalletBase) => {
    if (wallet.isDefault) return;
    confirmDelete({
      title: t("forms.wallet.deleteWallet"),
      message: t("forms.wallet.deleteAlertMessage"),
      confirmLabel: t("common.delete"),
      cancelLabel: t("common.cancel"),
      onConfirm: () => deleteWallet(wallet.id),
    });
  };

  const handleAddWallet = () => {
    if (!requirePremium()) return;
    setScreen({ mode: "create" });
  };

  return (
    <ScrollView
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {wallets.map((wallet) => (
        <View
          key={wallet.id}
          style={[
            styles.card,
            {
              backgroundColor: colors.inputBg,
              borderColor: colors.inputBorder,
            },
          ]}
        >
          <TouchableOpacity
            style={styles.cardMain}
            onPress={() => setScreen({ mode: "edit", wallet })}
            activeOpacity={0.7}
          >
            <Wallet size={18} color={colors.primaryMuted} />
            <View style={styles.cardTextContainer}>
              <Text
                style={[styles.cardTitle, { color: colors.textPrimary }]}
                numberOfLines={1}
              >
                {wallet.title}
              </Text>
              {wallet.isDefault && (
                <Text style={[styles.defaultLabel, { color: colors.primary }]}>
                  {t("forms.wallet.default")}
                </Text>
              )}
            </View>
          </TouchableOpacity>

          <View style={styles.cardActions}>
            <IconButton
              style={styles.actionButton}
              onPress={() => handleSetDefault(wallet)}
              disabled={wallet.isDefault || isSettingDefault}
              activeOpacity={wallet.isDefault ? 1 : 0.7}
              icon={
                <Star
                  size={18}
                  color={wallet.isDefault ? colors.primary : colors.textMuted}
                  fill={wallet.isDefault ? colors.primary : "transparent"}
                />
              }
            />

            <IconButton
              style={[
                styles.actionButton,
                wallet.isDefault && styles.actionButtonDisabled,
              ]}
              onPress={() => handleDelete(wallet)}
              disabled={wallet.isDefault || isDeleting}
              activeOpacity={wallet.isDefault ? 1 : 0.7}
              icon={
                <Trash2
                  size={18}
                  color={wallet.isDefault ? colors.textMuted : "#ef4444"}
                />
              }
            />
          </View>
        </View>
      ))}

      <TouchableOpacity
        style={[styles.addButton, { borderColor: colors.border }]}
        onPress={handleAddWallet}
        activeOpacity={0.7}
      >
        <Plus size={18} color={colors.primary} />
        <Text style={[styles.addButtonText, { color: colors.primary }]}>
          {t("forms.wallet.addWallet")}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 20,
  },
  formWrapper: {
    flex: 1,
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    marginBottom: 4,
  },
  backText: {
    fontSize: 15,
    fontWeight: "600",
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 10,
    borderWidth: 1,
  },
  cardMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
  },
  cardTextContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  defaultLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginTop: 2,
  },
  cardActions: {
    flexDirection: "row",
    gap: 4,
  },
  actionButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },
  actionButtonDisabled: {
    opacity: 0.5,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: "dashed",
    marginTop: 4,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
