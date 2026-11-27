import NetInfo from "@react-native-community/netinfo";
import { Link } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import { t } from "@/i18n";
import { api, sendQueued } from "@/lib/api";
import { formatK } from "@/lib/money";
import { offlineQueue } from "@/lib/queue-instance";
import type { OrderQueueItem } from "@/lib/types";
import { styles } from "@/components/styles";

export default function Orders() {
  const [items, setItems] = useState<OrderQueueItem[]>([]);
  const [pending, setPending] = useState(0);
  const [offline, setOffline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try { setItems(await api.queue()); setOffline(false); } catch { setOffline(true); }
    setPending((await offlineQueue.list()).length);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    void load();
    // Flush the offline queue whenever signal returns, then reload.
    const unsub = NetInfo.addEventListener((s) => {
      if (s.isConnected) void offlineQueue.flush(sendQueued).then(load);
    });
    return unsub;
  }, [load]);

  return (
    <View style={styles.screen}>
      <Text style={styles.h1}>{t("orders.title")}</Text>
      {offline ? <Text style={styles.banner}>{t("common.offline")}</Text> : null}
      {pending > 0 ? <Text style={styles.banner}>{t("orders.waiting", { count: pending })}</Text> : null}
      <FlatList
        data={items}
        keyExtractor={(o) => o.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
        ListEmptyComponent={<Text style={styles.muted}>{t("orders.empty")}</Text>}
        renderItem={({ item }) => (
          <Link href={`/order/${item.id}`} style={styles.card}>
            <View>
              <Text style={styles.cardTitle}>{item.preview_title}</Text>
              <Text style={styles.muted}>{t("orders.items", { count: item.item_count })}</Text>
              <Text style={styles.price}>{formatK(item.total_ngwee)}</Text>
            </View>
          </Link>
        )}
      />
    </View>
  );
}
