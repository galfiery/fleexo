import { Linking, Platform } from "react-native";

export function openExternalUrl(url: string) {
  if (Platform.OS === "web") {
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }
  Linking.openURL(url).catch((err) => {
    console.warn(`Could not open ${url}`, err);
  });
}
