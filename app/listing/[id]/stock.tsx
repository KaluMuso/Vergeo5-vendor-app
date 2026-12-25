import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { styles, ui } from "@/components/styles";
import { PerShop } from "@/components/PerShop";
import { t } from "@/i18n";
import { api, isRefusal } from "@/lib/api";
import { currentStock, stockBranch } from "@/lib/listing-view";
import { branches, offlineQueue } from "@/lib/queue-instance";
import type { ListingSummary, StockContext } from "@/lib/types";

function StockAdjustScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [listing, setListing] = useState<ListingSummary | null>(null);
  const [context, setContext] = useState<StockContext | null>(null);
  const [delta, setDelta] = useState(0);
  const [reason, setReason] = useState(t("stock.reasonDefault"));
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);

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
    if (!listing || !context || !id || nextDelta === 0) return;
    const locationId = stockBranch(context, chosen);
    if (context.branch_tracked && !locationId) return;
    setSaving(true);
    setMessage(null);
    const op = {
      type: "stock" as const,
      listingId: id,
      delta: nextDelta,
      reason: reason.trim() || t("stock.reasonDefault"),
      saleUnit: listing.sale_unit,
      unitStepMilli: listing.unit_step_milli,
      locationId,
    };
    let entry;
    try {
      entry = await offlineQueue.enqueueOp(op, await branches.current());
    } catch {
      setMessage(t("common.error"));
      setSaving(false);
      return;
    }
    try {
      await api.adjustStock(id, {
        operation_id: entry.id,
        ...(locationId ? { location_id: locationId } : {}),
        delta: op.delta,
        reason: op.reason,
        sale_unit: op.saleUnit,
        unit_step_milli: op.unitStepMilli,
      }, entry.branch);
      await offlineQueue.remove(entry.id);
      setMessage(t("stock.applied"));
      setDelta(0);
      await load();
    } catch (e) {
      if (isRefusal(e)) {
        await offlineQueue.remove(entry.id);
        setMessage(t("common.error"));
      } else {
        // Already queued: clear the number so a second press cannot add it again.
        setDelta(0);
        setMessage(t("stock.queued"));
      }
    }
    setSaving(false);
  }

  if (failed && !listing) return <Text style={styles.error}>{t("common.error")}</Text>;
  if (!listing || !context) return <Text style={styles.muted}>{t("common.loading")}</Text>;

  if (context.stock_mode !== "tracked") {
    return (
      <View style={styles.screen}>
        <Text style={styles.h1}>{t("stock.title")}</Text>
        <Text style={styles.cardTitle}>{listing.title}</Text>
        <Text style={styles.muted}>{t("stock.notCounted")}</Text>
      </View>
    );
  }

  const branch = stockBranch(context, chosen);
  const needsBranch = context.branch_tracked && !branch;
  const qty = currentStock(context, branch);
  const step = 1;

  return (
    <View style={styles.screen}>
      <Text style={styles.h1}>{t("stock.title")}</Text>
      <Text style={styles.cardTitle}>{listing.title}</Text>
      {context.branch_tracked ? (
        <View style={ui.chips}>
          {context.branches.filter((b) => b.active).map((b) => (
            <Pressable key={b.location_id} onPress={() => { setChosen(b.location_id); setDelta(0); }} style={[ui.chip, b.location_id === branch && ui.chipOn]} accessibilityRole="button" accessibilityState={{ selected: b.location_id === branch }}>
              <Text style={[ui.chipText, b.location_id === branch && ui.chipTextOn]}>{`${b.label ?? t("stock.branch")} (${b.stock_qty})`}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <Text style={styles.muted}>{needsBranch ? t("stock.chooseBranch") : `${t("stock.current")}: ${qty === null ? t("listings.unlimited") : String(qty)}`}</Text>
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
        style={[styles.button, (saving || delta === 0 || needsBranch) && { opacity: 0.6 }]}
        onPress={() => void apply(delta)}
        disabled={saving || delta === 0 || needsBranch}
        accessibilityRole="button"
      >
        <Text style={styles.buttonText}>{t("stock.apply")}</Text>
      </Pressable>
    </View>
  );
}

export default function StockAdjust() {
  return <PerShop><StockAdjustScreen /></PerShop>;
}
