import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { t } from "@/i18n";
import { api, ApiError } from "@/lib/api";
import { formatK } from "@/lib/money";
import { orderActionErrorKey } from "@/lib/order-errors";
import { offlineQueue } from "@/lib/queue-instance";
import type { OrderDetail, VendorActionName } from "@/lib/types";
import { styles } from "@/components/styles";

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [failed, setFailed] = useState(false);
  const [errorKey, setErrorKey] = useState("common.error");

  useEffect(() => {
    if (id) void api.order(id).then(setOrder).catch(() => setFailed(true));
  }, [id]);

  async function run(action: VendorActionName) {
    if (!order) return;
    const body = action === "reject" ? { reason } : action === "ship" ? { tracking_note: note } : {};
    setFailed(false);
    try {
      await api.act(order.id, action, body);
      router.back();
    } catch (e) {
      // Network failure or server error: keep the vendor moving, send later with the same idempotency key.
      if (!(e instanceof ApiError) || e.status >= 500) { await offlineQueue.enqueue(order.id, action, body); router.back(); }
      else { setErrorKey(orderActionErrorKey(e)); setFailed(true); }
    }
  }

  if (failed && !order) return <Text style={styles.error}>{t("common.error")}</Text>;
  if (!order) return <Text style={styles.muted}>{t("common.loading")}</Text>;
  const total = order.items.reduce((sum, i) => sum + i.qty * i.unit_price_ngwee, 0) + order.delivery_fee_ngwee;
  const canReject = order.available_actions.includes("reject");
  const canShip = order.available_actions.includes("ship");

  return (
    <View style={styles.screen}>
      <Text style={styles.h1}>{t("order.title")}</Text>
      {order.items.map((i) => (<Text key={i.id} style={styles.cardTitle}>{`${i.qty} × ${i.title}`}</Text>))}
      <Text style={styles.price}>{`${t("order.total")}: ${formatK(total)}`}</Text>
      <Text style={styles.muted}>{order.cod ? t("order.cod") : order.paid ? t("order.paid") : order.status}</Text>
      {canShip ? <TextInput style={styles.input} placeholder={t("order.trackingNote")} value={note} onChangeText={setNote} /> : null}
      {canReject ? <TextInput style={styles.input} placeholder={t("order.declineReason")} value={reason} onChangeText={setReason} /> : null}
      {failed ? <Text style={styles.error}>{t(errorKey)}</Text> : null}
      {order.available_actions.map((a) => (
        <Pressable key={a} style={[styles.button, a === "reject" && styles.danger]} onPress={() => run(a)} accessibilityRole="button">
          <Text style={styles.buttonText}>{t(`action.${a}`)}</Text>
        </Pressable>
      ))}
    </View>
  );
}
