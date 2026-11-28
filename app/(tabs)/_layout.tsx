import { Tabs } from "expo-router";
import { View } from "react-native";
import { DemoBanner } from "@/components/DemoBanner";
import { t } from "@/i18n";

/** Visible tabs: Today, Orders, Products, Money, More. The rest are routes reached from "More" (href: null hides the tab, keeps the route). */
export default function TabsLayout() {
  return (
    <View style={{ flex: 1 }}>
      <DemoBanner />
      <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: t("tabs.home") }} />
      <Tabs.Screen name="orders" options={{ title: t("tabs.orders") }} />
      <Tabs.Screen name="listings" options={{ title: t("tabs.listings") }} />
      <Tabs.Screen name="payouts" options={{ title: t("tabs.payouts") }} />
      <Tabs.Screen name="more" options={{ title: t("tabs.more") }} />
      <Tabs.Screen name="scan" options={{ href: null, headerShown: true, title: t("tabs.scan") }} />
      <Tabs.Screen name="settings" options={{ href: null, headerShown: true, title: t("tabs.settings") }} />
      <Tabs.Screen name="profile" options={{ href: null, headerShown: true, title: t("more.profile") }} />
      <Tabs.Screen name="analytics" options={{ href: null, headerShown: true, title: t("more.analytics") }} />
      <Tabs.Screen name="pending" options={{ href: null, headerShown: true, title: t("more.pending") }} />
      </Tabs>
    </View>
  );
}
