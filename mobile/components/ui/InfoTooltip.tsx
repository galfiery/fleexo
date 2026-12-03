import React, { useState } from "react";
import { Info } from "lucide-react-native";
import { Dimensions, Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/features/theme/useTheme";
import IconButton from "./IconButton";

const BUBBLE_WIDTH = 240;
const SCREEN_MARGIN = 24;
// Caps the bubble at the screen width (minus a margin) so it can never
// overflow off-screen on a narrow device regardless of which edge it's
// anchored to.
const bubbleWidth = Math.min(
  BUBBLE_WIDTH,
  Dimensions.get("window").width - SCREEN_MARGIN * 2,
);

interface InfoTooltipProps {
  /** Optional bold header shown above `text` inside the popover. */
  title?: string;
  text: string;
  /** Which side of the button the bubble's edge anchors to (it grows away
   * from that edge). Defaults to "left" — the button aligns with the
   * bubble's left edge and it grows rightward — since this is normally
   * used right next to a status chip near the start of a row; anchoring
   * the opposite edge there would grow the bubble leftward, off-screen.
   * Pass "right" when the button instead sits near the right edge of its
   * row. */
  align?: "left" | "right";
}

/**
 * A small circular (i) button that reveals an explanatory bubble on tap,
 * instead of showing that text inline all the time. Toggled by the button
 * itself rather than backed by a native <Modal> — this is routinely used
 * from inside TransactionForm, which are already presented through
 * one (see AppModalHost), and two simultaneously-visible native Modals
 * don't reliably stack on Android (see useRequirePremium's docblock for the
 * same reasoning applied there).
 */
export function InfoTooltip({ title, text, align = "left" }: InfoTooltipProps) {
  const [visible, setVisible] = useState(false);
  const { colors } = useTheme();

  return (
    <View style={styles.wrapper}>
      <IconButton
        icon={<Info size={14} color={colors.primary} />}
        onPress={() => setVisible((prev) => !prev)}
        activeOpacity={0.7}
        size={24}
        backgroundColor={colors.glassBg}
        style={[styles.button, { borderColor: colors.border }]}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      />

      {visible && (
        <>
          <Pressable
            style={styles.backdrop}
            onPress={() => setVisible(false)}
          />
          <View
            style={[
              styles.bubble,
              { width: bubbleWidth },
              align === "right"
                ? styles.bubbleAlignRight
                : styles.bubbleAlignLeft,
              {
                backgroundColor: colors.dropdownBg,
                borderColor: colors.border,
              },
            ]}
          >
            {!!title && (
              <Text
                style={[styles.bubbleTitle, { color: colors.dropdownTitle }]}
              >
                {title}
              </Text>
            )}
            <Text
              style={[styles.bubbleText, { color: colors.dropdownSubtitle }]}
            >
              {text}
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "relative",
  },
  button: {
    borderWidth: 1,
  },
  backdrop: {
    position: "absolute",
    top: -1000,
    bottom: -1000,
    left: -1000,
    right: -1000,
  },
  bubble: {
    position: "absolute",
    top: 32,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    zIndex: 10,
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  bubbleAlignRight: {
    right: 0,
  },
  bubbleAlignLeft: {
    left: 0,
  },
  bubbleTitle: {
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 4,
  },
  bubbleText: {
    fontSize: 12,
    lineHeight: 17,
  },
});
