import Button from "@/components/ui/Button";
import { Plus } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBudgetsActions } from "../hooks/useBudgetsActions";

export const BudgetsFab = () => {
  const insets = useSafeAreaInsets();
  const { openCreateBudgetModal } = useBudgetsActions();

  return (
    <View style={[styles.fabContainer, { bottom: insets.bottom + 80 }]}>
      <Button
        variant="fabGlass"
        onPress={openCreateBudgetModal}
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
});
