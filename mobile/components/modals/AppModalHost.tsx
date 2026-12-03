import ScreenBackground from "@/components/ui/ScreenBackground";
import IconButton from "@/components/ui/IconButton";
import { X } from "lucide-react-native";
import React from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface Props {
  state: {
    visible: boolean;
    content: React.ReactNode | null;
    options?: {
      title?: string;
      fullscreen?: boolean;
      dismissible?: boolean;
      nested?: boolean;
      hideHeader?: boolean;
    };
  };
  onClose: () => void;
}

export default function AppModalHost({ state, onClose }: Props) {
  const { visible, content, options } = state;
  const insets = useSafeAreaInsets();

  const handleClose = () => {
    if (options?.nested) {
      if (typeof onClose === "function") onClose();
      return;
    }
    onClose();
  };

  const showHeader = !options?.hideHeader && (options?.dismissible ?? true);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <ScreenBackground />

      <View style={[styles.root, { paddingTop: insets.top }]}>
        {showHeader && (
          <View style={styles.header}>
            <View style={{ width: 40 }} />
            {options?.title && (
              <Text style={styles.title}>{options.title}</Text>
            )}
            <IconButton
              style={styles.closeButton}
              onPress={handleClose}
              icon={<X size={20} color="#8559ebc8" />}
            />
          </View>
        )}

        <View style={showHeader ? styles.content : styles.contentFullscreen}>
          {content}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "transparent",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: "transparent",
  },
  title: {
    fontSize: 18,
    fontWeight: "500",
    color: "#8559ebc8",
    flex: 1,
    textAlign: "center",
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
  },
  contentFullscreen: {
    flex: 1,
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
