import { useTheme } from "@/features/theme/useTheme";
import React, { useState } from "react";
import {
  KeyboardTypeOptions,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from "react-native";

interface InputFieldProps {
  icon?: React.ReactNode | string;
  label?: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  multiline?: boolean;
  disabled?: boolean;
  editable?: boolean;
  style?: ViewStyle;
  height?: number;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  secureTextEntry?: boolean;
  maxLength?: number;
  numberOfLines?: number;
  type?: "text" | "password";
  onPress?: () => void;
}

export default function InputField({
  icon,
  label,
  placeholder,
  value,
  onChangeText,
  multiline = false,
  disabled = false,
  editable,
  style,
  height,
  keyboardType = "default",
  autoCapitalize,
  secureTextEntry = false,
  maxLength,
  numberOfLines,
  type = "text",
  onPress,
}: InputFieldProps) {
  const [passwordVisible] = useState(false);
  const { colors } = useTheme();

  const isPassword = type === "password";
  const isEditable = editable !== undefined ? editable : !disabled;
  const finalAutoCapitalize =
    autoCapitalize ??
    (keyboardType === "email-address" || isPassword ? "none" : "sentences");
  const finalSecureTextEntry = isPassword ? !passwordVisible : secureTextEntry;

  return (
    <Pressable
      style={[styles.fieldGroup, style]}
      onPress={onPress}
      disabled={!onPress}
    >
      {label && (
        <Text style={[styles.label, { color: colors.textLabel }]}>{label}</Text>
      )}

      <View
        style={[
          styles.inputWrapper,
          {
            backgroundColor: isEditable
              ? colors.inputBg
              : colors.inputBgDisabled,
            borderColor: isEditable
              ? colors.inputBorder
              : colors.inputBorderDisabled,
          },
          !isEditable && styles.inputWrapperDisabled,
          multiline && styles.inputWrapperMultiline,
        ]}
      >
        {icon && (
          <View
            style={[
              styles.iconContainer,
              !isEditable && styles.iconContainerDisabled,
            ]}
          >
            {typeof icon === "string" ? <Text>{icon}</Text> : icon}
          </View>
        )}

        <TextInput
          style={[
            styles.input,
            { color: isEditable ? colors.inputText : colors.inputTextDisabled },
            multiline && styles.inputMultiline,
          ]}
          placeholder={placeholder}
          onPress={onPress}
          value={value}
          onChangeText={onChangeText}
          placeholderTextColor={colors.inputPlaceholder}
          multiline={multiline}
          editable={isEditable}
          keyboardType={keyboardType}
          autoCapitalize={finalAutoCapitalize}
          secureTextEntry={finalSecureTextEntry}
          maxLength={maxLength}
          numberOfLines={numberOfLines}
          textAlignVertical={multiline ? "top" : "center"}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fieldGroup: {},

  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    letterSpacing: 0.2,
  },

  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 52,
  },

  inputWrapperMultiline: {
    alignItems: "flex-start",
    paddingVertical: 12,
    minHeight: 100,
  },

  inputWrapperDisabled: {
    borderStyle: "dashed",
  },

  iconContainer: {
    marginRight: 12,
    justifyContent: "center",
    alignItems: "center",
  },

  iconContainerDisabled: {
    opacity: 0.35,
  },

  input: {
    flex: 1,
    fontSize: 16,
    fontWeight: "500",
    padding: 0,
  },

  inputMultiline: {
    paddingTop: 4,
  },
});
