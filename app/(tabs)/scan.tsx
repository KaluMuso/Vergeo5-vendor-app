import { CameraView, useCameraPermissions } from "expo-camera";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { t } from "@/i18n";
import { styles } from "@/components/styles";

/** v1 scanner: reads barcodes and QR codes and shows the value. Lookup and pickup verification hook in via the API next. */
export default function Scan() {
  const [permission, requestPermission] = useCameraPermissions();
  const [code, setCode] = useState<string | null>(null);

  if (!permission) return <Text style={styles.muted}>{t("common.loading")}</Text>;
  if (!permission.granted) {
    return (
      <View style={styles.screen}>
        <Text style={styles.muted}>{t("scan.permission")}</Text>
        <Pressable style={styles.button} onPress={requestPermission} accessibilityRole="button"><Text style={styles.buttonText}>{t("scan.grant")}</Text></Pressable>
      </View>
    );
  }
  return (
    <View style={styles.screen}>
      <Text style={styles.h1}>{t("scan.title")}</Text>
      {code ? (
        <>
          <Text style={styles.cardTitle}>{t("scan.result", { code })}</Text>
          <Pressable style={styles.button} onPress={() => setCode(null)} accessibilityRole="button"><Text style={styles.buttonText}>{t("scan.again")}</Text></Pressable>
        </>
      ) : (
        <CameraView style={{ flex: 1 }} barcodeScannerSettings={{ barcodeTypes: ["qr", "ean13", "ean8", "code128", "upc_a"] }} onBarcodeScanned={({ data }) => setCode(data)} />
      )}
    </View>
  );
}
