import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput } from "react-native";
import { PerShop } from "@/components/PerShop";
import { t } from "@/i18n";
import { api, ApiError } from "@/lib/api";
import { formatK } from "@/lib/money";
import { actionBody, missingTextKey } from "@/lib/order-actions";
import { orderActionErrorKey } from "@/lib/order-errors";
import { awaitingCall, canCheckPickup, itemLine, orderCode, paymentKey, waitingForPayment } from "@/lib/order-view";
import { branches, offlineQueue } from "@/lib/queue-instance";
import type { OrderDetail, VendorActionName } from "@/lib/types";
import { styles } from "@/components/styles";

function OrderScreenScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [failed, setFailed] = useState(false);
  const [errorKey, setErrorKey] = useState("common.error");
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);

  // Reload on every visit: the call may have been confirmed, or the order cancelled, since it was opened.
  useFocusEffect(useCallback(() => {
    if (id) void api.order(id).then((loaded) => { setOrder(loaded); setFailed(false); }).catch(() => setFailed(true));
  }, [id]));

  async function send(action: VendorActionName) {
    if (!order || sending.current) return;
    sending.current = true;
    setBusy(true);
    const body = actionBody(action, reason, note);
    setFailed(false);
    const shop = await branches.current();
    try {
      await api.act(order.id, action, body, undefined, shop);
      router.back();
    } catch (e) {
      // Network failure or server error: keep the vendor moving, send later with the same idempotency key.
      if (!(e instanceof ApiError) || e.status >= 500) {
        try { await offlineQueue.enqueue(order.id, action, body, shop); router.back(); return; }
        catch { setErrorKey("common.error"); }
      } else setErrorKey(orderActionErrorKey(e));
      setFailed(true);
      sending.current = false;
      setBusy(false);
    }
  }

  function run(action: VendorActionName) {
    const missing = missingTextKey(action, actionBody(action, reason, note));
    if (missing) { setErrorKey(missing); setFailed(true); return; }
    if (action !== "reject") { void send(action); return; }
    Alert.alert(t("order.declineTitle"), t("order.declineBody"), [
      { text: t("order.keep"), style: "cancel" },
      { text: t("action.reject"), style: "destructive", onPress: () => void send(action) },
    ]);
  }

  if (failed && !order) return <Text style={styles.error}>{t("common.error")}</Text>;
  if (!order) return <Text style={styles.muted}>{t("common.loading")}</Text>;
  const total = order.items.reduce((sum, i) => sum + i.qty * i.unit_price_ngwee, 0) + order.delivery_fee_ngwee;
  const canReject = order.available_actions.includes("reject");
  const canShip = order.available_actions.includes("ship") && !awaitingCall(order);
  const payment = paymentKey(order);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ gap: 12, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
      <Text style={styles.h1}>{t("order.code", { code: orderCode(order.id) })}</Text>
      <Text style={styles.muted}>{`${t(`status.${order.status}`)} · ${t(order.fulfilment === "pickup" ? "order.pickup" : "order.delivery")}`}</Text>
      {waitingForPayment(order) ? <Text style={styles.banner}>{t("order.waitingPayment")}</Text> : null}
      {awaitingCall(order) ? <Text style={styles.banner}>{t("order.waitingCall")}</Text> : null}
      {order.items.map((i) => (<Text key={i.id} style={styles.cardTitle}>{itemLine(i)}</Text>))}
      <Text style={styles.price}>{`${t("order.total")}: ${formatK(total)}`}</Text>
      {payment ? <Text style={styles.muted}>{t(payment)}</Text> : null}
      {order.customer_phone ? <Text style={styles.muted} selectable>{t("order.customerPhone", { phone: order.customer_phone })}</Text> : null}
      {canShip ? <TextInput style={styles.input} placeholder={t("order.trackingNote")} value={note} onChangeText={setNote} /> : null}
      {canReject ? <TextInput style={styles.input} placeholder={t("order.declineReason")} value={reason} onChangeText={setReason} /> : null}
      {failed ? <Text style={styles.error}>{t(errorKey)}</Text> : null}
      {canCheckPickup(order) ? (
        <Pressable style={styles.button} onPress={() => router.push({ pathname: "/(tabs)/scan", params: { orderId: order.id } })} accessibilityRole="button">
          <Text style={styles.buttonText}>{t("order.checkPickup")}</Text>
        </Pressable>
      ) : null}
      {order.available_actions.filter((a) => a !== "ship" || !awaitingCall(order)).map((a) => (
        <Pressable key={a} style={[styles.button, a === "reject" && styles.danger, busy && { opacity: 0.6 }]} onPress={() => run(a)} disabled={busy} accessibilityRole="button">
          <Text style={styles.buttonText}>{t(`action.${a}`)}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export default function OrderScreen() {
  return <PerShop><OrderScreenScreen /></PerShop>;
}
