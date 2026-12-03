import IconButton from "@/components/ui/IconButton";
import SelectField from "@/components/ui/SelectField";
import { useRequirePremium } from "@/features/subscription/hooks/useRequirePremium";
import { useTheme } from "@/features/theme/useTheme";
import { SquarePen, Wallet } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { useWallet } from "../hooks/useWallet";

type Props = {
  onManageWallets: () => void;
};

export function SelectedWalletBar({ onManageWallets }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { wallets, selectedWallet, selectWallet, isPremium } = useWallet();
  const { requirePremium } = useRequirePremium();

  if (wallets.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.selectWrapper}>
        <SelectField
          icon={<Wallet size={20} color={colors.primaryMuted} />}
          placeholder={t("pages.overview.selectWalletPlaceholder")}
          value={selectedWallet?.id}
          locked={!isPremium}
          onLockedPress={() => requirePremium()}
          options={wallets.map((wallet) => ({
            label: wallet.title,
            value: wallet.id,
            icon: <Wallet size={16} color={colors.primary} />,
          }))}
          onChange={(id) => selectWallet(id)}
        />
      </View>

      <IconButton
        style={styles.editButton}
        backgroundColor={colors.headerActionBg}
        onPress={onManageWallets}
        activeOpacity={0.7}
        icon={<SquarePen size={18} color={colors.primaryMuted} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  selectWrapper: {
    flex: 1,
  },
  editButton: {
    width: 52,
    height: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
