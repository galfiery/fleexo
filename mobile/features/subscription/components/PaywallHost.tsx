import ScreenBackground from "@/components/ui/ScreenBackground";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PremiumPaywallModal } from "./PremiumPaywallModal";
import { usePaywallStore } from "../hooks/usePaywallStore";

const OPEN_DURATION_MS = 320;
const CLOSE_DURATION_MS = 240;

/**
 * Always-mounted host for the Premium paywall — see usePaywallStore for
 * why this doesn't go through AppModalContext. Mount once in
 * app/_layout.tsx; useRequirePremium() is the only thing that should open
 * it (via usePaywallStore().open()).
 *
 * Drives its own slide-up transition (transparent Modal + Animated.View)
 * instead of relying on Modal's built-in `animationType="slide"`. That
 * built-in animation is a platform primitive whose easing/duration differ
 * between iOS and Android and can look abrupt when this Modal stacks on
 * top of another already-open one (e.g. the paywall triggered from inside
 * TransactionForm's recurrence picker — see useRequirePremium).
 * Animating translateY ourselves, with useNativeDriver, gives one
 * consistent, smooth bottom-to-top motion on both platforms.
 */
export function PaywallHost() {
  const visible = usePaywallStore((state) => state.visible);
  const close = usePaywallStore((state) => state.close);
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  // Kept mounted for the duration of the closing animation — the Modal
  // itself only unmounts once translateY has actually finished sliding
  // back down, so the close also gets to animate instead of vanishing.
  const [isMounted, setIsMounted] = useState(false);
  const translateY = useRef(new Animated.Value(windowHeight)).current;

  useEffect(() => {
    if (visible) {
      setIsMounted(true);
      translateY.setValue(windowHeight);
      Animated.timing(translateY, {
        toValue: 0,
        duration: OPEN_DURATION_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(translateY, {
        toValue: windowHeight,
        duration: CLOSE_DURATION_MS,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setIsMounted(false);
      });
    }
    // windowHeight is read at animation start, not a reactive dependency —
    // re-running this on every rotation/resize would restart the animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!isMounted) return null;

  return (
    <Modal
      visible={isMounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={close}
    >
      <View style={StyleSheet.absoluteFill}>
        <ScreenBackground />
        <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
          <View style={[styles.root, { paddingTop: insets.top }]}>
            <PremiumPaywallModal onClose={close} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
  },
  root: {
    flex: 1,
    backgroundColor: "transparent",
  },
});
