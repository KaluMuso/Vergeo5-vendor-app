import { Stack, useRouter, useSegments } from "expo-router";
import * as Notifications from "expo-notifications";
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { shouldRefreshRegistration } from "@/lib/device";
import { isDemoActive } from "@/lib/demo/demo-mode";
import { enableAlerts } from "@/lib/push";
import { supabase } from "@/lib/session";

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: true, shouldShowBanner: true, shouldShowList: true }),
});

export default function RootLayout() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [demo, setDemo] = useState(false);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    void Promise.all([supabase.auth.getSession(), isDemoActive()]).then(([{ data }, demoActive]) => {
      setSignedIn(Boolean(data.session));
      setDemo(demoActive);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setSignedIn(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (signedIn === null) return;
    const inAuth = segments[0] === "(auth)";
    const allowedInApp = signedIn || demo;
    if (!allowedInApp && !inAuth) router.replace("/(auth)/sign-in");
    if (allowedInApp && inAuth) router.replace("/(tabs)");
  }, [signedIn, demo, segments, router]);

  useEffect(() => {
    // Keep this phone registered for order alerts while signed in (no-op until the API supports it).
    // Runs on every launch (signedIn flips to true once per start) and again when the app returns to the
    // front after 12 hours, so the server's last_seen_at stays fresh and an active phone never looks stale.
    if (!signedIn || demo) return;
    let last = Date.now();
    void enableAlerts().catch(() => undefined);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active" && shouldRefreshRegistration(last, Date.now())) { last = Date.now(); void enableAlerts().catch(() => undefined); }
    });
    return () => sub.remove();
  }, [signedIn, demo]);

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
