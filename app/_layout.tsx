import { Stack, useRouter, useSegments } from "expo-router";
import * as Notifications from "expo-notifications";
import { useEffect, useState } from "react";
import { enableAlerts } from "@/lib/push";
import { supabase } from "@/lib/session";

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: true, shouldShowBanner: true, shouldShowList: true }),
});

export default function RootLayout() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setSignedIn(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (signedIn === null) return;
    const inAuth = segments[0] === "(auth)";
    if (!signedIn && !inAuth) router.replace("/(auth)/sign-in");
    if (signedIn && inAuth) router.replace("/(tabs)");
  }, [signedIn, segments, router]);

  useEffect(() => {
    // Keep this phone registered for order alerts while signed in (no-op until the API supports it).
    if (signedIn) void enableAlerts().catch(() => undefined);
  }, [signedIn]);

  useEffect(() => {
    // Tapping a push opens the order.
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const id = r.notification.request.content.data?.orderId;
      if (typeof id === "string") router.push(`/order/${id}`);
    });
    return () => sub.remove();
  }, [router]);

  return <Stack screenOptions={{ headerShown: false }} />;
}
