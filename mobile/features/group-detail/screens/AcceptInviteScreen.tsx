import Button from "@/components/ui/Button";
import { AppError } from "@/errors/AppError";
import { normalizeApiError } from "@/errors/normalizeAppError";
import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { useTheme } from "@/features/theme/useTheme";
import { useLocalSearchParams, useRouter } from "expo-router";
import { t } from "i18next";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useAcceptGroupInvite } from "../hooks/useAcceptGroupInvite";
import { usePendingInviteStore } from "../hooks/usePendingInviteStore";

/** Opened from an invite deep link (fleexo://invite/{token}). */
export default function AcceptInviteScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const router = useRouter();
  const authToken = useAuthStore((s) => s.token);
  const { acceptInvite } = useAcceptGroupInvite();
  const setPendingToken = usePendingInviteStore((s) => s.setToken);
  const { colors } = useTheme();

  const [error, setError] = useState<string | null>(null);
  // The token whose join request is already out. The effect can run again
  // for the same token (StrictMode in dev, a refreshed authToken): a second
  // request would race the first and could show "invalid invite" even
  // though the user did join.
  const joiningTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!token) return;

    const join = async () => {
      if (!authToken) {
        setPendingToken(token);
        router.replace("/(auth)/login");
        return;
      }

      if (joiningTokenRef.current === token) return;
      joiningTokenRef.current = token;

      // Cleared before joining, so a failed invite can't bounce the user
      // back here again from the tabs layout.
      setPendingToken(null);

      try {
        const groupId = await acceptInvite(token);
        router.replace(`/(tabs)/groups/${groupId}`);
      } catch (err) {
        const appError = normalizeApiError(err);
        // Unknown, expired, revoked and used invites all come back as 404.
        setError(
          appError instanceof AppError && appError.status === 404
            ? t("forms.group.invite.invalid")
            : appError.message,
        );
      }
    };

    join();
  }, [token, authToken]);

  return (
    <View style={[styles.container, { backgroundColor: colors.containerBg }]}>
      {error ? (
        <>
          <Text style={[styles.text, { color: colors.textPrimary }]}>
            {error}
          </Text>
          <Button
            text={t("common.back")}
            variant="outline"
            onPress={() => router.replace("/(tabs)/groups")}
          />
        </>
      ) : (
        <>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.text, { color: colors.textSecondary }]}>
            {t("forms.group.invite.joining")}
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
    padding: 24,
  },
  text: {
    fontSize: 15,
    textAlign: "center",
  },
});
