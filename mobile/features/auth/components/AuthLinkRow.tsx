import { useTheme } from "@/features/theme/useTheme";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

interface AuthLinkRowProps {
  text?: string;
  linkText: string;
  onPress: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function AuthLinkRow({
  text,
  linkText,
  onPress,
  disabled,
  style,
}: AuthLinkRowProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.row, style]}>
      {!!text && <Text style={styles.text}>{text} </Text>}
      <TouchableOpacity onPress={onPress} disabled={disabled}>
        <Text
          style={[
            styles.link,
            disabled ? styles.linkDisabled : { color: colors.primary },
          ]}
        >
          {linkText}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  text: { fontSize: 14, color: "rgba(80, 60, 120, 0.6)" },
  link: { fontSize: 14, fontWeight: "700", textDecorationLine: "underline" },
  linkDisabled: {
    color: "rgba(124, 58, 237, 0.35)",
    textDecorationLine: "none",
  },
});
