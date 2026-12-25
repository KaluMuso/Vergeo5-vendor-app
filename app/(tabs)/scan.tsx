import { CameraView, useCameraPermissions } from "expo-camera";
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { styles, ui } from "@/components/styles";
import { t } from "@/i18n";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { orderCode } from "@/lib/order-view";
import { api, ApiError } from "@/lib/api";
import { isMissingRoute, isSupported, markUnsupported } from "@/lib/features";
import { formatK } from "@/lib/money";
import type { BarcodeListing } from "@/lib/types";
import { classifyVerifyError, looksLikeBarcode, verifyErrorKey } from "@/lib/pickup";

type Result = { kind: "ok" } | { kind: "error"; key: string } | { kind: "barcode"; code: string; listing?: BarcodeListing; notFound?: boolean } | null;

/** Scans a customer's pickup QR (or takes the 6-digit code) and confirms the handover. Needs signal: never queued offline. */
export default function Scan() {
  const [permission, requestPermission] = useCameraPermissions();
  const [result, setResult] = useState<Result>(null);
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [pin, setPin] = useState("");
  const lock = useRef(false);
  const router = useRouter();
  const params = useLocalSearchParams<{ orderId?: string }>();
  const [fromOrder, setFromOrder] = useState<string | null>(null);

  // Opened from an order: go straight to the code box for that order.
  useEffect(() => {
    if (!params.orderId) return;
    lock.current = false;
    setResult(null);
    setManual(true);
    setFromOrder(params.orderId);
    setOrderId(params.orderId);
    setPin("");
    router.setParams({ orderId: "" });
  }, [params.orderId, router]);

  async function verify(input: { qrToken: string } | { orderId: string; pin: string }) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try { await api.verifyPickup(input); setResult({ kind: "ok" }); }
    catch (e) { setResult({ kind: "error", key: verifyErrorKey(classifyVerifyError(e, "qrToken" in input ? "qr" : "pin")) }); }
    setBusy(false);
  }
  /** Retail barcode: find the vendor's own product. Falls back to just showing the code if the API cannot look it up yet. */
  async function lookup(code: string) {
    if (lock.current) return;
    lock.current = true;
    if (!isSupported("barcode")) { setResult({ kind: "barcode", code }); return; }
    setBusy(true);
    try { setResult({ kind: "barcode", code, listing: await api.listingByBarcode(code) }); }
    catch (e) {
      if (e instanceof ApiError && isMissingRoute(e.status, e.code)) markUnsupported("barcode");
      setResult({ kind: "barcode", code, notFound: e instanceof ApiError && e.status === 404 && e.code !== undefined });
    }
    setBusy(false);
  }
  function reset() { lock.current = false; setResult(null); setPin(""); }

  if (result) {
    return (
      <View style={styles.screen}>
        <Text style={result.kind === "error" ? styles.error : styles.cardTitle}>
          {result.kind === "ok" ? t("scan.verified") : result.kind === "barcode" ? (result.listing ? result.listing.title : t("scan.barcode", { code: result.code })) : t(result.key)}
        </Text>
        {result.kind === "barcode" && result.listing ? (
          <>
            <Text style={styles.price}>{formatK(result.listing.price_ngwee)}</Text>
            <Text style={styles.muted}>{result.listing.stock_qty === null ? t("listings.unlimited") : t("listings.stock", { count: result.listing.stock_qty })}</Text>
            <Link href={`/listing/${result.listing.listing_id}/stock`} style={ui.link}><Text style={styles.cardTitle}>{t("stock.title")}</Text></Link>
          </>
        ) : null}
        {result.kind === "barcode" && result.notFound ? <Text style={styles.muted}>{t("scan.notFound")}</Text> : null}
        <Pressable style={styles.button} onPress={reset} accessibilityRole="button"><Text style={styles.buttonText}>{t("scan.again")}</Text></Pressable>
      </View>
    );
  }
  if (manual) {
    return (
      <View style={styles.screen}>
        <Text style={styles.h1}>{t("scan.pickupTitle")}</Text>
        {fromOrder && fromOrder === orderId ? (
          <Text style={styles.cardTitle}>{t("order.code", { code: orderCode(orderId) })}</Text>
        ) : (
          <TextInput style={styles.input} placeholder={t("scan.orderId")} autoCapitalize="none" value={orderId} onChangeText={setOrderId} />
        )}
        <TextInput style={styles.input} placeholder={t("scan.pin")} keyboardType="number-pad" maxLength={6} value={pin} onChangeText={setPin} />
        <Pressable style={styles.button} disabled={busy || pin.length !== 6 || !orderId.trim()} onPress={() => verify({ orderId: orderId.trim(), pin })} accessibilityRole="button"><Text style={styles.buttonText}>{busy ? t("scan.verifying") : t("scan.verifyPin")}</Text></Pressable>
        <Pressable onPress={() => setManual(false)} accessibilityRole="button"><Text style={styles.cardTitle}>{t("scan.useCamera")}</Text></Pressable>
      </View>
    );
  }
  if (!permission) return <Text style={styles.muted}>{t("common.loading")}</Text>;
  if (!permission.granted) {
    return (
      <View style={styles.screen}>
        <Text style={styles.muted}>{t("scan.permission")}</Text>
        <Pressable style={styles.button} onPress={requestPermission} accessibilityRole="button"><Text style={styles.buttonText}>{t("scan.grant")}</Text></Pressable>
        <Pressable onPress={() => setManual(true)} accessibilityRole="button"><Text style={styles.cardTitle}>{t("scan.useCode")}</Text></Pressable>
      </View>
    );
  }
  return (
    <View style={styles.screen}>
      <Text style={styles.h1}>{t("scan.title")}</Text>
      {busy ? <Text style={styles.muted}>{t("scan.verifying")}</Text> : null}
      <CameraView
        style={{ flex: 1 }}
        barcodeScannerSettings={{ barcodeTypes: ["qr", "ean13", "ean8", "code128", "upc_a"] }}
        onBarcodeScanned={({ data }) => { if (looksLikeBarcode(data)) void lookup(data); else void verify({ qrToken: data }); }}
      />
      <Pressable onPress={() => setManual(true)} accessibilityRole="button"><Text style={styles.cardTitle}>{t("scan.useCode")}</Text></Pressable>
    </View>
  );
}
