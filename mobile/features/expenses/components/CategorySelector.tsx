import { useAppModal } from "@/components/modals/context/AppModalContext";
import IconButton from "@/components/ui/IconButton";
import { useTheme } from "@/features/theme/useTheme";
import { useRequirePremium } from "@/features/subscription/hooks/useRequirePremium";
import { ChevronDown, Lock, Settings } from "lucide-react-native";
import React, { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  type ViewInstance,
} from "react-native";
import { ExpenseCategoryBase } from "../dto/expense-category.dto";
import { getCategoryLabel } from "../utils/category-label";
import ExpenseCategorySettings from "../forms/ExpenseCategoriesSettingsForm";

const MAX_VISIBLE = 7;
const DROPDOWN_WIDTH = 172;
const DROPDOWN_MAX_HEIGHT = 280;
const SCREEN_PADDING = 12;

interface CategorySelectorProps {
  categories: ExpenseCategoryBase[];
  selectedCategory: string;
  isIncome?: boolean;
  disabled?: boolean;
  onSelectCategory: (id: string) => void;
  onCategoryAdded?: () => void;
}

export default function CategorySelector({
  categories,
  selectedCategory,
  isIncome = false,
  disabled = false,
  onSelectCategory,
  onCategoryAdded,
}: CategorySelectorProps) {
  const { t } = useTranslation();
  const { open } = useAppModal();
  const { colors } = useTheme();
  const { requirePremium } = useRequirePremium();
  const customCategories = categories.filter((c) => !!c.ownerId);

  // Straight from the backend (ExpenseCategoryBase.locked) — it already
  // knows each kind's free quota (0 income / 1 expense) and which of the
  // user's categories currently rank within it, which this component has
  // no reliable way to re-derive itself.
  const isCategoryLocked = (cat: ExpenseCategoryBase) => !!cat.locked;
  const [dropdownVisible, setDropdownVisible] = useState(false);
  const [dropdownPos, setDropdownPos] = useState<{
    top?: number;
    bottom?: number;
    left: number;
  } | null>(null);
  const triggerRef = useRef<ViewInstance>(null);

  const visibleCategories = categories.slice(0, MAX_VISIBLE);
  const extraCategories = categories.slice(MAX_VISIBLE);
  const hasExtra = extraCategories.length > 0;

  const handleOpenCategorySettings = () => {
    if (disabled) return;
    open(
      (close: () => void) => (
        <ExpenseCategorySettings
          categories={customCategories}
          onSave={close}
          isIncome={isIncome}
        />
      ),
      { title: t("forms.expenseCategory.editTitle"), fullscreen: true },
    );
  };

  const openDropdown = () => {
    if (disabled) return;
    triggerRef.current?.measureInWindow((x, y, _width, height) => {
      const { width: screenWidth, height: screenHeight } =
        Dimensions.get("window");

      const spaceBelow = screenHeight - (y + height);
      const spaceAbove = y;

      const left = Math.min(
        Math.max(x, SCREEN_PADDING),
        screenWidth - DROPDOWN_WIDTH - SCREEN_PADDING,
      );

      let top: number | undefined = undefined;
      let bottom: number | undefined = undefined;
      if (spaceBelow >= DROPDOWN_MAX_HEIGHT || spaceBelow >= spaceAbove) {
        top = y + height + 6;
      } else {
        bottom = screenHeight - y + 6;
      }

      setDropdownPos({ top, bottom, left });
      setDropdownVisible(true);
    });
  };

  const trySelectCategory = (cat: ExpenseCategoryBase): boolean => {
    if (isCategoryLocked(cat) && !requirePremium()) return false;
    onSelectCategory(cat.id);
    return true;
  };

  const handleSelectExtra = (cat: ExpenseCategoryBase) => {
    if (disabled) return;
    if (trySelectCategory(cat)) setDropdownVisible(false);
  };

  const handleSelectCategory = (cat: ExpenseCategoryBase) => {
    if (disabled) return;
    trySelectCategory(cat);
  };

  const selectedExtra = extraCategories.find((c) => c.id === selectedCategory);

  return (
    <View style={[styles.section, disabled && styles.sectionDisabled]}>
      <View style={styles.header}>
        <Text
          style={[
            styles.sectionLabel,
            { color: colors.textPrimary },
            disabled && styles.labelDisabled,
          ]}
        >
          {t("common.categories")}
        </Text>
        <IconButton
          onPress={handleOpenCategorySettings}
          style={[
            styles.settingsButton,
            disabled && styles.settingsButtonDisabled,
          ]}
          backgroundColor={colors.headerActionBg}
          disabled={disabled}
          activeOpacity={disabled ? 1 : 0.7}
          icon={
            <Settings
              size={20}
              color={disabled ? colors.textMuted : colors.primaryMuted}
            />
          }
        />
      </View>

      <View style={styles.grid}>
        {visibleCategories.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          const locked = isCategoryLocked(cat);
          return (
            <TouchableOpacity
              key={cat.id}
              style={styles.itemWrapper}
              onPress={() => handleSelectCategory(cat)}
              activeOpacity={disabled ? 1 : 0.7}
              disabled={disabled}
            >
              <View
                style={[
                  styles.categoryCircle,
                  {
                    backgroundColor: colors.glassBg,
                    borderColor: colors.border,
                  },
                  isSelected &&
                    !disabled && {
                      backgroundColor: cat.color,
                      borderColor: "transparent",
                      shadowColor: cat.color,
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.35,
                      shadowRadius: 8,
                      elevation: 4,
                    },
                  isSelected &&
                    disabled && {
                      backgroundColor: cat.color + "55",
                      borderColor: "transparent",
                    },
                  disabled && styles.categoryItemDisabled,
                  locked && !disabled && styles.categoryItemLocked,
                ]}
              >
                {locked ? (
                  <Lock size={16} color={colors.textMuted} />
                ) : (
                  <Text
                    style={[
                      styles.categoryIcon,
                      disabled && styles.categoryIconDisabled,
                    ]}
                  >
                    {cat.icon}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.categoryName,
                  {
                    color:
                      isSelected && !disabled
                        ? colors.textPrimary
                        : disabled
                          ? colors.textMuted
                          : colors.textSecondary,
                  },
                ]}
                numberOfLines={1}
              >
                {getCategoryLabel(cat, t)}
              </Text>
            </TouchableOpacity>
          );
        })}

        {hasExtra && (
          <TouchableOpacity
            ref={triggerRef}
            style={styles.itemWrapper}
            onPress={openDropdown}
            activeOpacity={disabled ? 1 : 0.7}
            disabled={disabled}
          >
            <View
              style={[
                styles.categoryCircle,
                { backgroundColor: colors.glassBg, borderColor: colors.border },
                !!selectedExtra &&
                  !disabled && {
                    backgroundColor: selectedExtra.color,
                    borderColor: "transparent",
                    shadowColor: selectedExtra.color,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.35,
                    shadowRadius: 8,
                    elevation: 4,
                  },
                !!selectedExtra &&
                  disabled && {
                    backgroundColor: selectedExtra.color + "55",
                    borderColor: "transparent",
                  },
                disabled && styles.categoryItemDisabled,
              ]}
            >
              {selectedExtra ? (
                <Text
                  style={[
                    styles.categoryIcon,
                    disabled && styles.categoryIconDisabled,
                  ]}
                >
                  {selectedExtra.icon}
                </Text>
              ) : (
                <ChevronDown
                  size={16}
                  color={disabled ? colors.textMuted : colors.primaryMuted}
                />
              )}
            </View>
            <Text
              style={[
                styles.categoryName,
                { color: disabled ? colors.textMuted : colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {selectedExtra
                ? getCategoryLabel(selectedExtra, t)
                : `+${extraCategories.length}`}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {dropdownVisible && dropdownPos && !disabled && (
        <Modal transparent animationType="fade" visible={dropdownVisible}>
          <TouchableWithoutFeedback onPress={() => setDropdownVisible(false)}>
            <View style={StyleSheet.absoluteFill}>
              <TouchableWithoutFeedback>
                <View
                  style={[
                    styles.dropdown,
                    dropdownPos,
                    {
                      backgroundColor: colors.dropdownBg,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <ScrollView
                    contentContainerStyle={styles.dropdownGrid}
                    showsVerticalScrollIndicator={false}
                  >
                    {extraCategories.map((cat) => {
                      const isSelected = selectedCategory === cat.id;
                      const locked = isCategoryLocked(cat);
                      return (
                        <TouchableOpacity
                          key={cat.id}
                          style={styles.itemWrapper}
                          onPress={() => handleSelectExtra(cat)}
                          activeOpacity={0.7}
                        >
                          <View
                            style={[
                              styles.categoryCircle,
                              {
                                backgroundColor: colors.glassBg,
                                borderColor: colors.border,
                              },
                              isSelected && {
                                backgroundColor: cat.color,
                                borderColor: "transparent",
                                shadowColor: cat.color,
                                shadowOffset: { width: 0, height: 4 },
                                shadowOpacity: 0.35,
                                shadowRadius: 8,
                                elevation: 4,
                              },
                              locked && styles.categoryItemLocked,
                            ]}
                          >
                            {locked ? (
                              <Lock size={16} color={colors.textMuted} />
                            ) : (
                              <Text style={styles.categoryIcon}>
                                {cat.icon}
                              </Text>
                            )}
                          </View>
                          <Text
                            style={[
                              styles.categoryName,
                              {
                                color: isSelected
                                  ? colors.textPrimary
                                  : colors.textSecondary,
                              },
                            ]}
                            numberOfLines={1}
                          >
                            {getCategoryLabel(cat, t)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 10 },
  sectionDisabled: {
    opacity: 0.6,
  },
  labelDisabled: {
    color: "rgba(0, 0, 0, 0.35)",
  },
  settingsButton: {
    width: 35,
    height: 35,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  settingsButtonDisabled: {
    opacity: 0.4,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 5,
    paddingBottom: 10,
    backgroundColor: "transparent",
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  itemWrapper: {
    width: 56,
    alignItems: "center",
    gap: 4,
  },
  categoryCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  categoryItemDisabled: {
    opacity: 0.5,
  },
  categoryItemLocked: {
    opacity: 0.6,
  },
  categoryIcon: {
    fontSize: 18,
  },
  categoryIconDisabled: {
    opacity: 0.4,
  },
  categoryName: {
    fontSize: 10,
    fontWeight: "600",
    textAlign: "center",
    letterSpacing: 0.1,
  },
  dropdown: {
    position: "absolute",
    borderRadius: 16,
    padding: 10,
    maxHeight: DROPDOWN_MAX_HEIGHT,
    width: DROPDOWN_WIDTH,
    shadowColor: "#7c3aed",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
    borderWidth: 1,
  },
  dropdownGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
});
