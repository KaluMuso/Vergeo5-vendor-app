import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { styles, ui } from "@/components/styles";
import { t } from "@/i18n";
import type { QueuedAction } from "@/lib/offline-queue";
import { offlineQueue } from "@/lib/queue-instance";
import { useQueueSync } from "@/lib/use-queue-sync";

function label(a: QueuedAction): string {
  const op = a.op;
  if (op.type === "order") return `${t(`action.${op.action}`)} · ${op.orderId.slice(0, 8)}`;
  if (op.type === "listing") return `${t(op.action === "pause" ? "listings.pause" : "listings.unpause")} · ${op.listingId.slice(0, 8)}`;
  return `${t("stock.title")} ${op.delta > 0 ? "+" : ""}${op.delta} · ${op.listingId.slice(0, 8)}`;
}

/** Everything waiting to send, with a manual "send now" and a way to discard an action that keeps failing. */
export default function Pending() {
  const [items, setItems] = useState<QueuedAction[]>([]);
  const { flush, refresh } = useQueueSync();
  const reload = useCallback(async () => { setItems(await offlineQueue.list()); await refresh(); }, [refresh]);
  useEffect(() => { void reload(); }, [reload]);

  return (
    <View style={styles.screen}>
      <Pressable style={styles.button} onPress={async () => { await flush(true); await reload(); }} accessibilityRole="button"><Text style={styles.buttonText}>{t("more.retryNow")}</Text></Pressable>
      <FlatList
        data={items}
        keyExtractor={(a) => a.id}
        ListEmptyComponent={<Text style={styles.muted}>{t("more.pendingEmpty")}</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{label(item)}</Text>
            {item.failed ? <Text style={styles.error}>{t(item.refused ? "more.refused" : "more.failed")}</Text> : null}
            <View style={ui.row}>
              {item.failed && !item.refused ? <Pressable onPress={async () => { await offlineQueue.resend(item.id); await reload(); }} accessibilityRole="button"><Text style={styles.cardTitle}>{t("more.retryNow")}</Text></Pressable> : <View />}
              <Pressable onPress={async () => { await offlineQueue.remove(item.id); await reload(); }} accessibilityRole="button"><Text style={styles.error}>{t("more.discard")}</Text></Pressable>
            </View>
          </View>
        )}
      />
    </View>
  );
}
