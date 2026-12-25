import { Link, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { OrderCard } from "@/components/OrderCard";
import { styles, ui } from "@/components/styles";
import { PerShop } from "@/components/PerShop";
import { t } from "@/i18n";
import { loadErrorKey } from "@/lib/load-error";
import { api } from "@/lib/api";
import { formatK } from "@/lib/money";
import type { Dashboard } from "@/lib/types";
import { useQueueSync } from "@/lib/use-queue-sync";

/** Today: takings, orders that need action, and counts by status. */
function HomeScreen() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try { setData(await api.dashboard()); setProblem(null); } catch (e) { setProblem(loadErrorKey(e)); }
    setRefreshing(false);
  }, []);
  const { pending, failed } = useQueueSync(load);
  // Also runs on coming back from another screen, so the list is not stale.
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const counts = Object.entries(data?.queue_counts ?? {}).filter(([, n]) => n > 0);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ gap: 12, paddingBottom: 24 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}>
      <Text style={styles.h1}>{t("home.title")}</Text>
      {problem ? <Text style={styles.banner}>{t(problem)}</Text> : null}
      {failed > 0 ? <Text style={styles.error}>{t("home.notSent", { count: failed })}</Text> : null}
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
      ) : problem ? null : <Text style={styles.muted}>{t("common.loading")}</Text>}
    </ScrollView>
  );
}

export default function Home() {
  return <PerShop><HomeScreen /></PerShop>;
}
