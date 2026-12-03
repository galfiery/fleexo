import { Stack } from "expo-router";

export default function InviteLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "fade",
      }}
    >
      <Stack.Screen name="[groupId]" />
    </Stack>
  );
}
