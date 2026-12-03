import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import { Plus, TrendingDown, TrendingUp } from "lucide-react-native";
import { useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  onAddIncome: () => void;
  onAddExpense: () => void;
};

export const ExpensesFab = ({ onAddIncome, onAddExpense }: Props) => {
  const [animation] = useState(new Animated.Value(0));
  const [fabExpanded, setFabExpanded] = useState(false);
  const insets = useSafeAreaInsets();

  const toggleFab = () => {
    const toValue = fabExpanded ? 0 : 1;
    setFabExpanded(!fabExpanded);

    Animated.timing(animation, {
      toValue,
      duration: 200,
      useNativeDriver: true,
      easing: Easing.out(Easing.ease),
    }).start();
  };

  const firstFabStyle = {
    transform: [
      {
        translateY: animation.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -70],
        }),
      },
      { scale: animation },
    ],
    opacity: animation,
  };

  const secondFabStyle = {
    transform: [
      {
        translateY: animation.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -140],
        }),
      },
      { scale: animation },
    ],
    opacity: animation,
  };

  return (
    <View style={[styles.fabContainer, { bottom: insets.bottom + 80 }]}>
      {/* Expense FAB */}
      <Animated.View style={[styles.fab, firstFabStyle]}>
        <IconButton
          style={[styles.fabButton, styles.fabExpense]}
          onPress={onAddExpense}
          icon={<TrendingDown size={22} color="white" />}
        />
      </Animated.View>

      {/* Income FAB */}
      <Animated.View style={[styles.fab, secondFabStyle]}>
        <IconButton
          style={[styles.fabButton, styles.fabIncome]}
          onPress={onAddIncome}
          icon={<TrendingUp size={22} color="white" />}
        />
      </Animated.View>

      <Button
        variant="fabGlass"
        onPress={toggleFab}
        icon={<Plus size={28} color="white" />}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  fabContainer: {
    position: "absolute",
    right: 22,
  },
  fab: {
    position: "absolute",
  },
  fabButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
    borderWidth: 1,
  },
  fabIncome: {
    backgroundColor: "rgba(5, 150, 104, 0.70)",
    shadowColor: "#059669",
    borderColor: "rgba(5, 150, 105, 0.5)",
  },
  fabExpense: {
    backgroundColor: "rgba(220, 38, 38, 0.70)",
    shadowColor: "#DC2626",
    borderColor: "rgba(220, 38, 38, 0.5)",
  },
});
