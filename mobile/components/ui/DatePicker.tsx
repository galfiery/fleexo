import ScreenBackground from "@/components/ui/ScreenBackground";
import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import { getResolvedLocale } from "@/features/expenses/utils/expenses-utils";
import { useTheme } from "@/features/theme/useTheme";
import DateTimePicker, {
  DateTimePickerChangeEvent,
} from "@react-native-community/datetimepicker";
import { BlurView } from "expo-blur";
import { Calendar, X } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface DatePickerProps {
  value: Date;
  onChange: (date: Date) => void;
  showTodayButton?: boolean;
  minimumDate?: Date;
  maximumDate?: Date;
  disabled?: boolean;
}

export default function DatePicker({
  value,
  onChange,
  showTodayButton = true,
  minimumDate,
  maximumDate,
  disabled = false,
}: DatePickerProps) {
  const [show, setShow] = useState(false);
  const [tempDate, setTempDate] = useState(value);
  const [locale, setLocale] = useState("en-EN");

  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  useEffect(() => {
    const loadLocale = async () => {
      const resolvedLocale = await getResolvedLocale();
      setLocale(resolvedLocale);
    };
    loadLocale();
  }, []);

  const handleValueChange = (
    _event: DateTimePickerChangeEvent,
    selectedDate: Date,
  ) => {
    setTempDate(selectedDate);
    if (Platform.OS === "android") {
      setShow(false);
      onChange(selectedDate);
    }
  };

  // Android only: dismissing the dialog doesn't trigger onValueChange.
  const handleDismiss = () => setShow(false);

  const handleConfirm = () => {
    onChange(tempDate);
    setShow(false);
  };

  const handleCancel = () => {
    setTempDate(value);
    setShow(false);
  };

  const handleTodayPress = () => {
    if (disabled) return;
    const today = new Date();
    onChange(today);
    setTempDate(today);
    setShow(false);
  };

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString(locale, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const formatDateLong = (date: Date): string => {
    return date.toLocaleDateString(locale, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <>
      <View style={styles.dateContainer}>
        <TouchableOpacity
          style={[
            styles.dateInput,
            {
              backgroundColor: disabled
                ? colors.inputBgDisabled
                : colors.inputBg,
              borderColor: disabled
                ? colors.inputBorderDisabled
                : colors.inputBorder,
            },
          ]}
          onPress={() => !disabled && setShow(true)}
          activeOpacity={disabled ? 1 : 0.7}
          disabled={disabled}
        >
          <Calendar
            size={20}
            color={disabled ? colors.textMuted : colors.primaryMuted}
          />
          <Text
            style={[
              styles.dateText,
              {
                color: disabled
                  ? colors.inputTextDisabled
                  : colors.primaryMuted,
              },
            ]}
          >
            {formatDate(value)}
          </Text>
        </TouchableOpacity>

        {showTodayButton && (
          <TouchableOpacity
            style={[
              styles.todayButton,
              {
                backgroundColor: disabled
                  ? colors.selectSearchBg
                  : colors.selectOptionSelectedBg,
                borderColor: disabled
                  ? colors.inputBorderDisabled
                  : colors.inputBorder,
              },
            ]}
            onPress={handleTodayPress}
            activeOpacity={disabled ? 1 : 0.7}
            disabled={disabled}
          >
            <Text
              style={{
                color: disabled ? colors.textMuted : colors.primary,
                fontWeight: "600",
              }}
            >
              {t("days.today")}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Android */}
      {show && !disabled && Platform.OS === "android" && (
        <DateTimePicker
          value={tempDate}
          mode="date"
          display="default"
          onValueChange={handleValueChange}
          onDismiss={handleDismiss}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          locale={locale}
        />
      )}

      {/* iOS */}
      {show && !disabled && Platform.OS === "ios" && (
        <Modal
          visible={show}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={handleCancel}
        >
          <View style={styles.modalContainer}>
            <ScreenBackground />

            {/* Header */}
            <View
              style={[
                styles.modalHeader,
                {
                  borderBottomColor: colors.border,
                },
              ]}
            >
              <IconButton
                onPress={handleCancel}
                icon={<X size={22} color={colors.textSecondary} />}
              />

              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {t("common.selectDate")}
              </Text>

              <View style={{ width: 22 }} />
            </View>

            {/* Date display */}
            <BlurView
              intensity={25}
              tint={colors.blurTint}
              style={[styles.dateDisplay, { borderColor: colors.borderCard }]}
            >
              <View
                style={[
                  styles.glassOverlay,
                  { backgroundColor: colors.glassOverlay },
                ]}
              />
              <Text style={[styles.dateDisplayText, { color: colors.primary }]}>
                {formatDateLong(tempDate)}
              </Text>
            </BlurView>

            {/* Picker */}
            <View style={styles.pickerContainer}>
              <DateTimePicker
                value={tempDate}
                mode="date"
                display="spinner"
                onValueChange={handleValueChange}
                minimumDate={minimumDate}
                maximumDate={maximumDate}
                locale={locale}
                textColor={colors.textPrimary}
                style={styles.picker}
              />
            </View>

            {/* Quick actions */}
            <View
              style={[styles.quickActions, { borderTopColor: colors.border }]}
            >
              {[
                {
                  label: t("days.today"),
                  action: () => setTempDate(new Date()),
                },
                {
                  label: t("days.tomorrow"),
                  action: () => {
                    const d = new Date();
                    d.setDate(d.getDate() + 1);
                    setTempDate(d);
                  },
                },
                {
                  label: t("days.sevenDays"),
                  action: () => {
                    const d = new Date();
                    d.setDate(d.getDate() + 7);
                    setTempDate(d);
                  },
                },
              ].map((item, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.quickActionButton,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                    },
                  ]}
                  onPress={item.action}
                >
                  <Text
                    style={{
                      color: colors.primary,
                      fontWeight: "600",
                      fontSize: 13,
                    }}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Confirm */}
            <View
              style={[
                styles.modalButtons,
                {
                  borderTopColor: colors.border,
                  paddingBottom: insets.bottom + 20,
                },
              ]}
            >
              <Button
                variant="primary"
                text={t("common.confirm")}
                fullWidth
                onPress={handleConfirm}
              />
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  dateContainer: {
    flexDirection: "row",
    gap: 10,
  },

  dateInput: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderWidth: 1.5,
    gap: 12,
  },

  dateText: {
    fontSize: 16,
    fontWeight: "500",
  },

  todayButton: {
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
  },

  modalContainer: {
    flex: 1,
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingBottom: 16,
    paddingTop: 20,
    borderBottomWidth: 1,
  },

  modalTitle: {
    fontSize: 17,
    fontWeight: "600",
  },

  dateDisplay: {
    marginHorizontal: 20,
    marginVertical: 16,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    paddingVertical: 20,
    paddingHorizontal: 16,
  },

  glassOverlay: {
    ...StyleSheet.absoluteFill,
  },

  dateDisplayText: {
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
    textTransform: "capitalize",
  },

  pickerContainer: {
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 8,
  },

  picker: {
    width: "100%",
    height: 200,
  },

  quickActions: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 10,
    marginTop: "auto",
    borderTopWidth: 1,
  },

  quickActionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1.5,
  },

  modalButtons: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
    borderTopWidth: 1,
  },
});
