import { CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { styles } from "@/components/styles";
import { t } from "@/i18n";
import { api } from "@/lib/api";
import { classifyVerifyError, looksLikeBarcode, verifyErrorKey } from "@/lib/pickup";

type Result = { kind: "ok" } | { kind: "error"; key: string } | { kind: "barcode"; code: string } | null;

/** Scans a customer's pickup QR (or takes the 6-digit code) and confirms the handover. Needs signal: never queued offline. */
export default function Scan() {
  const [permission, requestPermission] = useCameraPermissions();
  const [result, setResult] = useState<Result>(null);
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [pin, setPin] = useState("");
  const lock = useRef(false);

  async function verify(input: { qrToken: string } | { orderId: string; pin: string }) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try { await api.verifyPickup(input); setResult({ kind: "ok" }); }
    catch (e) { setResult({ kind: "error", key: verifyErrorKey(classifyVerifyError(e, "qrToken" in input ? "qr" : "pin")) }); }
    setBusy(false);
  }
  function reset() { lock.current = false; setResult(null); setPin(""); }

  if (result) {
    return (
      <View style={styles.screen}>
        <Text style={result.kind === "error" ? styles.error : styles.cardTitle}>
          {result.kind === "ok" ? t("scan.verified") : result.kind === "barcode" ? t("scan.barcode", { code: result.code }) : t(result.key)}
        </Text>
        <Pressable style={styles.button} onPress={reset} accessibilityRole="button"><Text style={styles.buttonText}>{t("scan.again")}</Text></Pressable>
      </View>
    );
  }
  if (manual) {
    return (
      <View style={styles.screen}>
        <Text style={styles.h1}>{t("scan.pickupTitle")}</Text>
        <TextInput style={styles.input} placeholder={t("scan.orderId")} autoCapitalize="none" value={orderId} onChangeText={setOrderId} />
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
        onBarcodeScanned={({ data }) => { if (looksLikeBarcode(data)) { if (!lock.current) { lock.current = true; setResult({ kind: "barcode", code: data }); } } else void verify({ qrToken: data }); }}
      />
      <Pressable onPress={() => setManual(true)} accessibilityRole="button"><Text style={styles.cardTitle}>{t("scan.useCode")}</Text></Pressable>
    </View>
  );
}
