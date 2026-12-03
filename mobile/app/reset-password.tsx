import ResetPasswordScreen from "@/features/auth/screens/ResetPasswordScreen";
import { useLocalSearchParams } from "expo-router";

export default function ResetPasswordRoute() {
  const { token } = useLocalSearchParams<{ token: string }>();
  return <ResetPasswordScreen token={token} />;
}
