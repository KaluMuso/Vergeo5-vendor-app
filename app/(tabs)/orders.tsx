import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { OrderCard } from "@/components/OrderCard";
import { styles, ui } from "@/components/styles";
import { PerShop } from "@/components/PerShop";
import { t } from "@/i18n";
import { loadErrorKey } from "@/lib/load-error";
import { api } from "@/lib/api";
import type { OrderQueueItem, QueueStatusFilter } from "@/lib/types";
import { useQueueSync } from "@/lib/use-queue-sync";

const FILTERS: QueueStatusFilter[] = ["needs_action", "placed", "confirmed", "processing", "ready", "shipped", "delivered", "completed", "cancelled", "all"];

function OrdersScreen() {
  const [filter, setFilter] = useState<QueueStatusFilter>("needs_action");
  const [items, setItems] = useState<OrderQueueItem[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try { setItems(await api.queue(filter)); setProblem(null); } catch (e) { setProblem(loadErrorKey(e)); }
    setRefreshing(false);
  }, [filter]);
  const { pending } = useQueueSync(load);
  // Also runs on coming back from another screen, so the list is not stale.
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  return (
    <View style={styles.screen}>
      <Text style={styles.h1}>{t("orders.title")}</Text>
      <View style={ui.chips}>
        {FILTERS.map((f) => (
          <Pressable key={f} onPress={() => setFilter(f)} style={[ui.chip, f === filter && ui.chipOn]} accessibilityRole="button" accessibilityState={{ selected: f === filter }}>
            <Text style={[ui.chipText, f === filter && ui.chipTextOn]}>{t(f === "needs_action" ? "orders.filterNeedsAction" : f === "all" ? "orders.filterAll" : `status.${f}`)}</Text>
          </Pressable>
        ))}
      </View>
      {problem ? <Text style={styles.banner}>{t(problem)}</Text> : null}
      {pending > 0 ? <Text style={styles.banner}>{t("orders.waiting", { count: pending })}</Text> : null}
      <FlatList
        data={items}
        keyExtractor={(o) => o.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
        ListEmptyComponent={<Text style={styles.muted}>{t("orders.empty")}</Text>}
        renderItem={({ item }) => <OrderCard item={item} />}
      />
    </View>
  );
}

export default function Orders() {
  return <PerShop><OrdersScreen /></PerShop>;
}
