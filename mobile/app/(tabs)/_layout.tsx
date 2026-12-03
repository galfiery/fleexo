import IconButton from "@/components/ui/IconButton";
import { usePendingInviteStore } from "@/features/group-detail/hooks/usePendingInviteStore";
import { useTheme } from "@/features/theme/useTheme";
import { BlurView } from "expo-blur";
import { Redirect, Tabs, useRouter, useSegments } from "expo-router";
import { Home, PieChart, User, Users, Wallet } from "lucide-react-native";
import { Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const TABS = [
  { name: "budgets", icon: Wallet, route: "/budgets" },
  { name: "statistics", icon: PieChart, route: "/statistics" },
  { name: "index", icon: Home, route: "/" },
  { name: "groups", icon: Users, route: "/groups" },
  { name: "profile", icon: User, route: "/profile" },
] as const;

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const segments = useSegments();
  const { colors } = useTheme();
  const pendingInviteGroupId = usePendingInviteStore((s) => s.groupId);

  // An invite link opened while logged out: resume it now that we're in.
  if (pendingInviteGroupId) {
    return <Redirect href={`/invite/${pendingInviteGroupId}`} />;
  }

  const currentTab = segments[segments.length - 1] ?? "index";
  const TAB_BAR_HEIGHT = 64 + insets.bottom;

  return (
    <View style={[styles.root, { backgroundColor: colors.containerBg }]}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: { display: "none" },
          animation: "none",
        }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="budgets" />
        <Tabs.Screen name="statistics" />
        <Tabs.Screen name="groups" />
        <Tabs.Screen name="profile" />
      </Tabs>

      <View
        style={[
          styles.tabBarWrapper,
          { height: TAB_BAR_HEIGHT, paddingBottom: insets.bottom },
        ]}
        pointerEvents="box-none"
      >
        {Platform.OS === "ios" ? (
          <BlurView
            intensity={10}
            tint={colors.blurTint}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <View
            style={[
              styles.tabBarBgAndroid,
              { backgroundColor: colors.tabBarBg },
            ]}
          />
        )}

        <View style={styles.topBorder} />

        <View style={styles.tabBarInner}>
          {TABS.map(({ name, icon: Icon, route }) => {
            const focused =
              currentTab === name ||
              (name === "index" && currentTab === "(tabs)");
            return (
              <IconButton
                key={name}
                style={styles.tabItem}
                onPress={() => router.push(route)}
                activeOpacity={0.7}
                icon={
                  <View
                    style={[
                      styles.iconContainer,
                      focused && [
                        styles.iconContainerActive,
                        { backgroundColor: colors.tabActiveContainerBg },
                      ],
                    ]}
                  >
                    <Icon
                      size={24}
                      color={focused ? "#ffffff" : colors.tabIconInactive}
                      strokeWidth={focused ? 2.5 : 2}
                    />
                  </View>
                }
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  tabBarWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    overflow: "hidden",
  },
  tabBarBgAndroid: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(191, 198, 217, 0.24)",
  },
  topBorder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  tabBarInner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 8,
    paddingTop: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
  },
  iconContainer: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 24,
    backgroundColor: "rgba(139, 92, 246, 0.08)",
    minWidth: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  iconContainerActive: {
    backgroundColor: "rgba(114, 43, 220, 0.8)",
    shadowColor: "#7228dc",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
});
