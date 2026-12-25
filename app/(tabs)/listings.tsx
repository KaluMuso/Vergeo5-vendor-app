import { Link, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { styles, ui } from "@/components/styles";
import { PerShop } from "@/components/PerShop";
import { t } from "@/i18n";
import { loadErrorKey } from "@/lib/load-error";
import { api, ApiError } from "@/lib/api";
import { canPause, listingStatusKey } from "@/lib/listing-view";
import { formatK } from "@/lib/money";
import { branches, offlineQueue } from "@/lib/queue-instance";
import type { ListingSummary } from "@/lib/types";
import { useQueueSync } from "@/lib/use-queue-sync";

function isPaused(listing: ListingSummary): boolean {
  return listing.status.toLowerCase() === "paused";
}

function stockLabel(listing: ListingSummary): string {
  if (listing.stock_mode !== "tracked" || listing.stock_qty === null) return t("listings.unlimited");
  return t("listings.stock", { count: listing.stock_qty });
}

function ListingsScreen() {
  const [items, setItems] = useState<ListingSummary[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      setItems(await api.listings());
      setProblem(null);
    } catch (e) {
      setProblem(loadErrorKey(e));
    }
    setRefreshing(false);
  }, []);
  const { pending } = useQueueSync(load);
  // Also runs on coming back from another screen, so the list is not stale.
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function togglePause(listing: ListingSummary) {
    const paused = isPaused(listing);
    const action = paused ? "unpause" : "pause";
    setBusyId(listing.id);
    setFailedId(null);
    const shop = await branches.current();
    try {
      const { listing: updated } = await api.setListingPaused(listing.id, !paused, shop);
      setItems((prev) => prev.map((l) => (l.id === listing.id ? updated : l)));
    } catch (e) {
      if (!(e instanceof ApiError) || e.status >= 500) {
        await offlineQueue.enqueueOp({ type: "listing", listingId: listing.id, action }, shop);
        setItems((prev) =>
          prev.map((l) => (l.id === listing.id ? { ...l, status: paused ? "active" : "paused" } : l)),
        );
      } else setFailedId(listing.id);
    }
    setBusyId(null);
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.h1}>{t("listings.title")}</Text>
      {problem ? <Text style={styles.banner}>{t(problem)}</Text> : null}
      {pending > 0 ? <Text style={styles.banner}>{t("listings.pending")}</Text> : null}
      <FlatList
        data={items}
        keyExtractor={(l) => l.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
        ListEmptyComponent={problem ? null : <Text style={styles.muted}>{t("listings.empty")}</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={ui.row}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.muted}>{t(listingStatusKey(item))}</Text>
            </View>
            <Text style={styles.price}>{formatK(item.price_ngwee)}</Text>
            <Text style={styles.muted}>{stockLabel(item)}</Text>
            {failedId === item.id ? <Text style={styles.error}>{t("listings.failed")}</Text> : null}
            <View style={ui.row}>
              <Link href={`/listing/${item.id}/stock`} asChild>
                <Pressable style={[styles.button, { flex: 1, marginRight: 8 }]} accessibilityRole="button">
                  <Text style={styles.buttonText}>{t("stock.title")}</Text>
                </Pressable>
              </Link>
              {canPause(item) ? (
                <Pressable
                  style={[styles.button, { flex: 1, backgroundColor: "#374151" }, busyId === item.id && { opacity: 0.6 }]}
                  onPress={() => void togglePause(item)}
                  disabled={busyId === item.id}
                  accessibilityRole="button"
                >
                  <Text style={styles.buttonText}>{t(isPaused(item) ? "listings.unpause" : "listings.pause")}</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        )}
      />
    </View>
  );
}

export default function Listings() {
  return <PerShop><ListingsScreen /></PerShop>;
}
