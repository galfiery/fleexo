import { useTheme } from "@/features/theme/useTheme";
import { type Ref, useImperativeHandle, useRef } from "react";
import {
  StyleSheet,
  TextInput,
  type TextInputInstance,
  View,
} from "react-native";

export interface CodeInputHandle {
  focus: () => void;
}

interface CodeInputProps {
  value: string[];
  onChange: (code: string[]) => void;
  hasError?: boolean;
  ref?: Ref<CodeInputHandle>;
}

export default function CodeInput({
  value,
  onChange,
  hasError,
  ref,
}: CodeInputProps) {
  const { colors } = useTheme();
  const inputs = useRef<(TextInputInstance | null)[]>([]);
  const length = value.length;

  useImperativeHandle(ref, () => ({
    focus: () => inputs.current[0]?.focus(),
  }));

  const handleChange = (text: string, index: number) => {
    const digits = text.replace(/\D/g, "");

    if (digits.length === length) {
      onChange(digits.split(""));
      inputs.current[length - 1]?.focus();
      return;
    }

    const digit = digits.slice(-1);
    const next = [...value];
    next[index] = digit;
    onChange(next);
    if (digit && index < length - 1) inputs.current[index + 1]?.focus();
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === "Backspace" && !value[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  return (
    <View style={styles.container}>
      {value.map((digit, index) => (
        <TextInput
          key={index}
          ref={(r) => {
            inputs.current[index] = r;
          }}
          style={[
            styles.cell,
            { color: colors.primary },
            !!digit && [styles.cellFilled, { borderColor: colors.primary }],
            hasError && [styles.cellError, { borderColor: colors.error }],
          ]}
          value={digit}
          onChangeText={(text) => handleChange(text, index)}
          onKeyPress={({ nativeEvent }) =>
            handleKeyPress(nativeEvent.key, index)
          }
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          maxLength={length}
          selectTextOnFocus
          textAlign="center"
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 8,
  },
  cell: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: "rgba(255, 255, 255, 0.6)",
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "rgba(139, 92, 246, 0.18)",
    fontSize: 22,
    fontWeight: "700",
  },
  cellFilled: { backgroundColor: "rgba(124, 58, 237, 0.06)" },
  cellError: { backgroundColor: "rgba(239, 68, 68, 0.04)" },
});
