import { Check, Wallet } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import Button from "@/components/ui/Button";
import FormKeyboardScreen from "@/components/ui/FormKeyboardScreen";
import InputField from "@/components/ui/InputField";
import { useTheme } from "@/features/theme/useTheme";

import { WalletBase } from "@/features/wallets/dto/wallet.dto";
import { MAX_TEXT_LENGTH, walletSchema } from "@fleexo/shared";
import { useWallet } from "@/features/wallets/hooks/useWallet";
import { useSchemaValid } from "@/hooks/useSchemaValid";

/* =======================
   Types
======================= */

interface WalletFormProps {
  initialData?: WalletBase;
  mode?: "create" | "edit";
  onSave: () => void;
  onCancel: () => void;
}

/* =======================
   Component
======================= */

export default function WalletForm({
  initialData,
  mode = "create",
  onSave,
  onCancel,
}: WalletFormProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const { updateWallet, createWallet, isUpdating, isCreating } = useWallet();
  const isSaving = mode === "edit" ? isUpdating : isCreating;

  const [title, setTitle] = useState("");

  useEffect(() => {
    if (mode === "edit" && initialData) {
      setTitle(initialData.title ?? "");
    } else {
      setTitle("");
    }
  }, [initialData, mode]);

  /* =======================
     Handlers
  ======================= */

  const isFormValid = useSchemaValid(walletSchema, { title });

  const handleSave = async () => {
    if (!isFormValid) return;

    try {
      if (mode === "edit" && initialData) {
        await updateWallet(initialData.id, { title: title.trim() });
      } else {
        await createWallet({ title: title.trim() });
      }
      onSave();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <FormKeyboardScreen
      scrollStyle={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      <View style={styles.fieldGroup}>
        <InputField
          icon={<Wallet size={20} color={colors.primaryMuted} />}
          placeholder={t("common.title") ?? "Nome wallet"}
          value={title}
          maxLength={MAX_TEXT_LENGTH}
          onChangeText={setTitle}
        />
      </View>

      <View style={styles.buttonsContainer}>
        <Button
          variant="primary"
          icon={<Check size={20} color="#ffffff" />}
          text={t("forms.wallet.saveButton")}
          fullWidth
          disabled={isSaving || !isFormValid}
          onPress={handleSave}
        />
      </View>
    </FormKeyboardScreen>
  );
}

/* =======================
   Styles
======================= */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 16,
    backgroundColor: "transparent",
  },
  contentContainer: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  buttonsContainer: {
    gap: 12,
  },
});
