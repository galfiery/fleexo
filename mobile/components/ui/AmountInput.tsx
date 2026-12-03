import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from "react-native";

interface AmountInputProps extends TextInputProps {
  value: string;
  onChangeText: (text: string) => void;
  currency?: string;
  placeholder?: string;
}

export default function AmountInput({
  value,
  onChangeText,
  currency = "€",
  placeholder = "0.00",
  ...textInputProps
}: AmountInputProps) {
  const { colors } = useTheme();

  const handleChange = (text: string) => {
    let sanitized = text.replace(/[^0-9.,]/g, "");
    const parts = sanitized.split(/[,\.]/);
    if (parts.length > 2) {
      sanitized = parts[0] + "," + parts.slice(1).join("");
    }
    sanitized = sanitized.replace(".", ",");
    onChangeText(sanitized);
  };

  return (
    <>
      <View style={styles.amountContainer}>
        <Text style={[styles.currency, { color: colors.textPrimary }]}>
          {currency}
        </Text>
        <TextInput
          style={[styles.amountInput, { color: colors.textPrimary }]}
          value={value}
          onChangeText={handleChange}
          keyboardType="decimal-pad"
          placeholder={placeholder}
          placeholderTextColor={colors.inputPlaceholder}
          {...textInputProps}
        />
      </View>
      <View
        style={[
          styles.amountUnderline,
          { backgroundColor: colors.inputBorder },
        ]}
      />
    </>
  );
}

const styles = StyleSheet.create({
  amountContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    marginBottom: 8,
  },
  currency: {
    fontSize: 48,
    fontWeight: "700",
    marginRight: 8,
  },
  amountInput: {
    fontSize: 48,
    fontWeight: "700",
    minWidth: 120,
  },
  amountUnderline: {
    height: 3,
    width: 120,
    alignSelf: "center",
    borderRadius: 2,
    marginBottom: 32,
  },
});
