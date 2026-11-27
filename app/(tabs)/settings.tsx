import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { t } from "@/i18n";
import { registerForPush } from "@/lib/push";
import { supabase } from "@/lib/session";
import { styles } from "@/components/styles";

export default function Settings() {
  const [token, setToken] = useState<string | null>(null);
  return (
    <View style={styles.screen}>
      <Text style={styles.h1}>{t("settings.title")}</Text>
      <Text style={styles.cardTitle}>{t("settings.alerts")}</Text>
      <Pressable style={styles.button} onPress={async () => setToken(await registerForPush())} accessibilityRole="button">
        <Text style={styles.buttonText}>{token ? t("settings.alertsOn") : t("settings.alertsOff")}</Text>
      </Pressable>
      <Text style={styles.muted}>{t("settings.battery")}</Text>
      <Pressable style={[styles.button, styles.danger]} onPress={() => supabase.auth.signOut()} accessibilityRole="button">
        <Text style={styles.buttonText}>{t("settings.signOut")}</Text>
      </Pressable>
    </View>
  );
}
