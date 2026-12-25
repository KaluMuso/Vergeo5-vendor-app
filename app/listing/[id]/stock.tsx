import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { styles, ui } from "@/components/styles";
import { t } from "@/i18n";
import { api, isRefusal } from "@/lib/api";
import { offlineQueue } from "@/lib/queue-instance";
import type { ListingSummary, StockContext } from "@/lib/types";

function readQty(ctx: StockContext | null, listing: ListingSummary | null): number | null {
  if (ctx && typeof ctx.stock_qty === "number") return ctx.stock_qty;
  return listing?.stock_qty ?? null;
}

export default function StockAdjust() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [listing, setListing] = useState<ListingSummary | null>(null);
  const [context, setContext] = useState<StockContext | null>(null);
  const [delta, setDelta] = useState(0);
  const [reason, setReason] = useState(t("stock.reasonDefault"));
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setFailed(false);
    try {
      const [l, s] = await Promise.all([api.listing(id), api.stock(id)]);
      setListing(l);
      setContext(s);
    } catch {
      setFailed(true);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function apply(nextDelta: number) {
    if (!listing || !id || nextDelta === 0) return;
    setSaving(true);
    setMessage(null);
    const op = {
      type: "stock" as const,
      listingId: id,
      delta: nextDelta,
      reason: reason.trim() || t("stock.reasonDefault"),
      saleUnit: listing.sale_unit,
      unitStepMilli: listing.unit_step_milli,
    };
    let entry;
    try {
      entry = await offlineQueue.enqueueOp(op);
    } catch {
      setMessage(t("common.error"));
      setSaving(false);
      return;
    }
    try {
      await api.adjustStock(id, {
        operation_id: entry.id,
        delta: op.delta,
        reason: op.reason,
        sale_unit: op.saleUnit,
        unit_step_milli: op.unitStepMilli,
      });
      await offlineQueue.remove(entry.id);
      setMessage(t("stock.applied"));
      setDelta(0);
      await load();
    } catch (e) {
      if (isRefusal(e)) {
        await offlineQueue.remove(entry.id);
        setMessage(t("common.error"));
      } else {
        setMessage(t("stock.queued"));
      }
    }
    setSaving(false);
  }

  if (failed && !listing) return <Text style={styles.error}>{t("common.error")}</Text>;
  if (!listing) return <Text style={styles.muted}>{t("common.loading")}</Text>;

  const qty = readQty(context, listing);
  const step = 1;

  return (
    <View style={styles.screen}>
      <Text style={styles.h1}>{t("stock.title")}</Text>
      <Text style={styles.cardTitle}>{listing.title}</Text>
      <Text style={styles.muted}>
        {t("stock.current")}
        {": "}
        {qty === null ? t("listings.unlimited") : String(qty)}
      </Text>
      <View style={ui.row}>
        <Pressable
          style={[styles.button, { flex: 1, marginRight: 8 }]}
          onPress={() => setDelta((d) => d - step)}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>{t("stock.remove")}</Text>
        </Pressable>
        <Text style={[styles.price, { alignSelf: "center" }]}>{delta > 0 ? `+${delta}` : String(delta)}</Text>
        <Pressable
          style={[styles.button, { flex: 1, marginLeft: 8 }]}
          onPress={() => setDelta((d) => d + step)}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>{t("stock.add")}</Text>
        </Pressable>
      </View>
      <Text style={styles.muted}>{t("stock.reason")}</Text>
      <TextInput style={styles.input} value={reason} onChangeText={setReason} />
      {message ? <Text style={styles.muted}>{message}</Text> : null}
      <Pressable
        style={[styles.button, (saving || delta === 0) && { opacity: 0.6 }]}
        onPress={() => void apply(delta)}
        disabled={saving || delta === 0}
        accessibilityRole="button"
      >
        <Text style={styles.buttonText}>{t("stock.apply")}</Text>
      </Pressable>
    </View>
  );
}