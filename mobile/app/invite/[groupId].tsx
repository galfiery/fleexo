import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { useInviteToGroup } from "@/features/group-detail/hooks/useInviteToGroup";
import { usePendingInviteStore } from "@/features/group-detail/hooks/usePendingInviteStore";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";

export default function InviteScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const router = useRouter();
  const { token } = useAuthStore();
  const { inviteToGroup } = useInviteToGroup();
  const setPendingGroupId = usePendingInviteStore((s) => s.setGroupId);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!groupId) return;

    const joinGroup = async () => {
      if (!token) {
        setPendingGroupId(groupId);
        router.replace("/(auth)/login");
        return;
      }

      // Cleared before joining, so a failed invite can't bounce the user
      // back here again from the tabs layout.
      setPendingGroupId(null);

      try {
        await inviteToGroup(groupId);
        router.replace(`/(tabs)/groups/${groupId}`);
      } catch (err: any) {
        setError(err?.message ?? "Errore durante l’invito");
      } finally {
        setLoading(false);
      }
    };

    joinGroup();
  }, [groupId, token]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
        <Text>Joining group…</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text>{error}</Text>
      </View>
    );
  }

  return null;
}
