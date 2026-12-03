import { useTheme } from "@/features/theme/useTheme";
import { ChevronDown, Search, X } from "lucide-react-native";
import React, { useMemo, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from "react-native";

/* =======================
   Types
======================= */

export interface SelectOption<T = string> {
  label: string;
  value: T;
  icon?: React.ReactNode | string;
  button?: boolean;
  description?: string;
}

interface SelectFieldProps<T = string> {
  icon?: React.ReactNode | string;
  placeholder: string;
  value?: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  /** Keeps the field looking enabled, but intercepts the press with
   * `onLockedPress` instead of opening the dropdown — for options that are
   * visible but require an upsell (e.g. Premium) to actually use. */
  locked?: boolean;
  onLockedPress?: () => void;
  style?: ViewStyle;
  searchable?: boolean;
  emptyMessage?: string;
}

export default function SelectField<T>({
  icon,
  placeholder,
  value,
  options,
  onChange,
  disabled = false,
  locked = false,
  onLockedPress,
  style,
  searchable = false,
  emptyMessage = "Nessun risultato trovato",
}: SelectFieldProps<T>) {
  const { colors, isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const rotateAnim = useState(new Animated.Value(0))[0];
  const scaleAnim = useState(new Animated.Value(0))[0];

  const selectedOption = options.find((o) => o.value === value);

  const filteredOptions = useMemo(() => {
    if (!searchable || !searchQuery.trim()) return options;
    const query = searchQuery.toLowerCase();
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(query) ||
        option.description?.toLowerCase().includes(query),
    );
  }, [options, searchQuery, searchable]);

  const toggleDropdown = () => {
    if (disabled) return;
    if (locked) {
      onLockedPress?.();
      return;
    }
    const isOpening = !open;
    setOpen(isOpening);

    Animated.parallel([
      Animated.timing(rotateAnim, {
        toValue: isOpening ? 1 : 0,
        duration: 250,
        useNativeDriver: true,
        easing: Easing.bezier(0.4, 0, 0.2, 1),
      }),
      Animated.spring(scaleAnim, {
        toValue: isOpening ? 1 : 0,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();

    if (!isOpening) setSearchQuery("");
  };

  const closeDropdown = () => {
    setOpen(false);
    setSearchQuery("");
    Animated.parallel([
      Animated.timing(rotateAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleSelect = (optionValue: T) => {
    onChange(optionValue);
    closeDropdown();
  };

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  return (
    <>
      <View style={[styles.container, style]}>
        <Pressable
          style={({ pressed }) => [
            styles.inputWrapper,
            {
              backgroundColor:
                pressed && !disabled
                  ? isDark
                    ? "rgba(139, 92, 246, 0.18)"
                    : "rgba(255, 255, 255, 0.75)"
                  : colors.inputBg,
              borderColor:
                pressed && !disabled ? colors.border : colors.inputBorder,
            },
            disabled && styles.disabledInput,
          ]}
          onPress={toggleDropdown}
          android_ripple={{ color: "rgba(139, 92, 246, 0.1)" }}
        >
          {icon &&
            (typeof icon === "string" ? (
              <Text style={[styles.icon, { color: colors.primaryMuted }]}>
                {icon}
              </Text>
            ) : (
              <View style={styles.iconContainer}>{icon}</View>
            ))}

          <Text
            style={[
              styles.inputText,
              {
                color: selectedOption
                  ? colors.inputText
                  : colors.inputPlaceholder,
              },
              disabled && { color: colors.inputTextDisabled },
            ]}
            numberOfLines={1}
          >
            {selectedOption?.label ?? placeholder}
          </Text>

          <Animated.View style={{ transform: [{ rotate: rotation }] }}>
            <ChevronDown size={20} color={colors.primaryMuted} />
          </Animated.View>
        </Pressable>
      </View>

      {/* Modal Dropdown */}
      <Modal
        visible={open}
        transparent
        animationType="none"
        onRequestClose={closeDropdown}
        statusBarTranslucent
      >
        <Pressable
          style={[
            styles.overlay,
            {
              backgroundColor: isDark
                ? "rgba(10, 4, 30, 0.75)"
                : "rgba(60, 40, 100, 0.2)",
            },
          ]}
          onPress={closeDropdown}
        >
          <Animated.View
            style={[
              styles.dropdownContainer,
              {
                backgroundColor: colors.dropdownBg,
                borderColor: colors.border,
                transform: [{ scale: scaleAnim }],
                opacity: scaleAnim,
              },
            ]}
          >
            <Pressable>
              {/* Search Input */}
              {searchable && (
                <View
                  style={[
                    styles.searchContainer,
                    {
                      backgroundColor: colors.selectSearchBg,
                      borderBottomColor: colors.border,
                    },
                  ]}
                >
                  <Search size={18} color={colors.textMuted} />
                  <TextInput
                    style={[styles.searchInput, { color: colors.inputText }]}
                    placeholder="Cerca..."
                    placeholderTextColor={colors.inputPlaceholder}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    autoFocus
                  />
                  {searchQuery.length > 0 && (
                    <Pressable onPress={() => setSearchQuery("")}>
                      <X size={18} color={colors.textMuted} />
                    </Pressable>
                  )}
                </View>
              )}

              {/* Options List */}
              <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled
              >
                {filteredOptions.length === 0 ? (
                  <View style={styles.emptyContainer}>
                    <Text
                      style={[styles.emptyText, { color: colors.textMuted }]}
                    >
                      {emptyMessage}
                    </Text>
                  </View>
                ) : (
                  filteredOptions.map((option, index) => (
                    <Pressable
                      key={String(option.value)}
                      style={({ pressed }) => [
                        styles.option,
                        { borderBottomColor: colors.border },
                        option.button && [
                          styles.optionButton,
                          {
                            backgroundColor: isDark
                              ? "rgba(139, 92, 246, 0.2)"
                              : "rgba(201, 168, 240, 0.25)",
                            borderColor: colors.border,
                          },
                        ],
                        pressed &&
                          !option.button && {
                            backgroundColor: isDark
                              ? "rgba(139, 92, 246, 0.15)"
                              : "rgba(184, 212, 245, 0.4)",
                          },
                        pressed &&
                          option.button && {
                            backgroundColor: isDark
                              ? "rgba(139, 92, 246, 0.3)"
                              : "rgba(201, 168, 240, 0.4)",
                          },
                        option.value === value &&
                          !option.button && {
                            backgroundColor: colors.selectOptionSelectedBg,
                          },
                        index === filteredOptions.length - 1 &&
                          styles.lastOption,
                      ]}
                      onPress={() => handleSelect(option.value)}
                      android_ripple={{
                        color: option.button
                          ? "rgba(139, 92, 246, 0.15)"
                          : "rgba(139, 92, 246, 0.08)",
                      }}
                    >
                      <View style={styles.optionContent}>
                        {option.icon && (
                          <View style={styles.optionIconContainer}>
                            {typeof option.icon === "string" ? (
                              <Text style={styles.optionIconText}>
                                {option.icon}
                              </Text>
                            ) : (
                              option.icon
                            )}
                          </View>
                        )}

                        <View style={styles.optionTextContainer}>
                          <Text
                            style={[
                              styles.optionText,
                              { color: colors.dropdownTitle },
                              option.button && {
                                color: colors.primary,
                                fontWeight: "600",
                              },
                              option.value === value && {
                                color: colors.primary,
                                fontWeight: "600",
                              },
                            ]}
                            numberOfLines={1}
                          >
                            {option.label}
                          </Text>
                          {option.description && (
                            <Text
                              style={[
                                styles.optionDescription,
                                { color: colors.dropdownSubtitle },
                                option.button && { color: colors.primaryMuted },
                              ]}
                              numberOfLines={1}
                            >
                              {option.description}
                            </Text>
                          )}
                        </View>

                        {option.value === value && !option.button && (
                          <View
                            style={[
                              styles.checkmark,
                              {
                                backgroundColor: isDark
                                  ? "rgba(139, 92, 246, 0.5)"
                                  : "rgba(201, 168, 240, 0.6)",
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.checkmarkText,
                                { color: colors.primary },
                              ]}
                            >
                              ✓
                            </Text>
                          </View>
                        )}
                      </View>
                    </Pressable>
                  ))
                )}
              </ScrollView>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },

  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1.5,
    minHeight: 52,
  },

  disabledInput: {
    opacity: 0.5,
  },

  iconContainer: {
    marginRight: 12,
  },

  icon: {
    fontSize: 20,
    marginRight: 12,
  },

  inputText: {
    flex: 1,
    fontSize: 16,
    fontWeight: "500",
  },

  overlay: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
  },

  dropdownContainer: {
    borderRadius: 16,
    overflow: "hidden",
    maxHeight: "80%",
    borderWidth: 1,
    shadowColor: "rgba(100, 60, 180, 1)",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 10,
  },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },

  searchInput: {
    flex: 1,
    fontSize: 16,
    marginLeft: 12,
    marginRight: 12,
  },

  scroll: {
    maxHeight: 400,
  },

  scrollContent: {
    paddingVertical: 4,
  },

  option: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },

  lastOption: {
    borderBottomWidth: 0,
  },

  optionButton: {
    marginHorizontal: 8,
    marginVertical: 4,
    borderRadius: 8,
    borderBottomWidth: 0,
    borderWidth: 1,
  },

  optionContent: {
    flexDirection: "row",
    alignItems: "center",
  },

  optionIconContainer: {
    marginRight: 12,
  },

  optionIconText: {
    fontSize: 20,
  },

  optionTextContainer: {
    flex: 1,
  },

  optionText: {
    fontSize: 16,
    fontWeight: "500",
  },

  optionDescription: {
    fontSize: 13,
    marginTop: 2,
  },

  checkmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  checkmarkText: {
    fontSize: 14,
    fontWeight: "700",
  },

  emptyContainer: {
    paddingVertical: 32,
    paddingHorizontal: 16,
    alignItems: "center",
  },

  emptyText: {
    fontSize: 15,
    textAlign: "center",
  },
});
