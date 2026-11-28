import { Link } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { OrderCard } from "@/components/OrderCard";
import { styles, ui } from "@/components/styles";
import { t } from "@/i18n";
import { api } from "@/lib/api";
import { formatK } from "@/lib/money";
import type { Dashboard } from "@/lib/types";
import { useQueueSync } from "@/lib/use-queue-sync";

/** Today: takings, orders that need action, and counts by status. */
export default function Home() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [offline, setOffline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try { setData(await api.dashboard()); setOffline(false); } catch { setOffline(true); }
    setRefreshing(false);
  }, []);
  const { pending } = useQueueSync(load);
  useEffect(() => { void load(); }, [load]);

  const counts = Object.entries(data?.queue_counts ?? {}).filter(([, n]) => n > 0);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ gap: 12, paddingBottom: 24 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}>
      <Text style={styles.h1}>{t("home.title")}</Text>
      {offline ? <Text style={styles.banner}>{t("common.offline")}</Text> : null}
      {pending > 0 ? <Text style={styles.banner}>{t("orders.waiting", { count: pending })}</Text> : null}
      {data ? (
        <>
          <View style={ui.tile}>
            <Text style={styles.muted}>{t("home.takings")}</Text>
            <Text style={ui.tileValue}>{formatK(data.takings_ngwee)}</Text>
          </View>
          <Text style={styles.cardTitle}>{t("home.needsAction")}</Text>
          {data.needs_action.length === 0 ? <Text style={styles.muted}>{t("home.allClear")}</Text> : data.needs_action.map((o) => <OrderCard key={o.id} item={o} />)}
          {counts.map(([status, n]) => (<Text key={status} style={styles.muted}>{t("home.count", { count: n, status: t(`status.${status}`) })}</Text>))}
          <Link href="/(tabs)/orders" style={ui.link}><Text style={styles.cardTitle}>{t("home.viewAll")}</Text></Link>
        </>
      ) : offline ? null : <Text style={styles.muted}>{t("common.loading")}</Text>}
    </ScrollView>
  );
}
