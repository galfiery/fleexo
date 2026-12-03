import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, ViewStyle } from "react-native";

interface RecurringPulseDotProps {
  /** Red for a recurring expense, green for a recurring income — matches
   * the app's existing expense/income color convention (see ExpensesFab). */
  variant: "expense" | "income";
  /** Defaults to true (active + pulsing). When false, the dot switches to
   * a solid gray and the pulse animation never starts — used to represent
   * a paused recurring series without hiding the indicator entirely. */
  active?: boolean;
  size?: number;
  style?: ViewStyle;
}

const COLORS: Record<RecurringPulseDotProps["variant"], string> = {
  expense: "#DC2626",
  income: "#059669",
};

const PAUSED_COLOR = "#6B7280";

/**
 * Small pulsing dot marking a card as tied to a recurring transaction (see
 * ExpenseRow/ExpenseCard/ManageRecurringModal) — colored and pulsing while
 * the series is active, solid gray and static while paused. Opacity-only,
 * useNativeDriver: true — same technique as SkeletonBox's shimmer — so the
 * animation runs entirely on the native UI thread and stays cheap even
 * with many of these mounted at once in a long list. The animation is
 * simply never started when `active` is false, rather than started and
 * immediately stopped, so a paused dot never does any animation work.
 */
export function RecurringPulseDot({
  variant,
  active = true,
  size = 10,
  style,
}: RecurringPulseDotProps) {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!active) return;

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.35,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [opacity, active]);

  return (
    <Animated.View
      style={[
        styles.dot,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: active ? COLORS[variant] : PAUSED_COLOR,
          opacity: active ? opacity : 1,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  dot: {},
});
