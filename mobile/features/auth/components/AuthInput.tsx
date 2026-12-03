import IconButton from "@/components/ui/IconButton";
import { useTheme } from "@/features/theme/useTheme";
import { Eye, EyeOff } from "lucide-react-native";
import { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";

interface AuthInputProps extends TextInputProps {
  label: string;
  error?: string;
  password?: boolean;
}

export default function AuthInput({
  label,
  error,
  password,
  style,
  ...inputProps
}: AuthInputProps) {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);
  const hasError = !!error;
  const EyeIcon = visible ? EyeOff : Eye;

  return (
    <View style={styles.group}>
      <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>

      <View style={[styles.inputWrapper, hasError && styles.inputWrapperError]}>
        <TextInput
          style={[styles.input, { color: colors.textPrimary }, style]}
          placeholder={label}
          placeholderTextColor={colors.inputPlaceholder}
          secureTextEntry={password && !visible}
          autoCapitalize={password ? "none" : undefined}
          autoCorrect={password ? false : undefined}
          {...inputProps}
        />
        {password && (
          <IconButton
            onPress={() => setVisible((v) => !v)}
            style={styles.eyeIcon}
            icon={<EyeIcon size={20} color={colors.inputIcon} />}
          />
        )}
      </View>

      {hasError && (
        <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
      )}
    </View>
  );
}

const ERROR = "#ef4444";

const styles = StyleSheet.create({
  group: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: "600", marginBottom: 8 },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.6)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(139, 92, 246, 0.18)",
    paddingHorizontal: 16,
  },
  inputWrapperError: {
    borderColor: ERROR,
    backgroundColor: "rgba(239, 68, 68, 0.04)",
  },
  input: { flex: 1, paddingVertical: 14, fontSize: 15, fontWeight: "500" },
  eyeIcon: { padding: 8 },
  errorText: {
    fontSize: 12,
    marginTop: 6,
    marginLeft: 2,
    fontWeight: "500",
  },
});
