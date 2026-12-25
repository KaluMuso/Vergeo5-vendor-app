import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { t } from "@/i18n";
import { disableAlerts, enableAlerts } from "@/lib/push";
import { account } from "@/lib/queue-instance";
import { supabase } from "@/lib/session";
import { styles } from "@/components/styles";

export default function Settings() {
  const [token, setToken] = useState<string | null>(null);
  const [signOutFailed, setSignOutFailed] = useState(false);
  return (
    <View style={styles.screen}>
      <Text style={styles.h1}>{t("settings.title")}</Text>
      <Text style={styles.cardTitle}>{t("settings.alerts")}</Text>
      <Text style={styles.banner}>{t("settings.notSendingYet")}</Text>
      <Pressable style={styles.button} onPress={async () => setToken(await enableAlerts())} accessibilityRole="button">
        <Text style={styles.buttonText}>{token ? t("settings.alertsOn") : t("settings.alertsOff")}</Text>
      </Pressable>
      <Text style={styles.muted}>{t("settings.battery")}</Text>
      {signOutFailed ? <Text style={styles.error}>{t("settings.signOutFailed")}</Text> : null}
      <Pressable style={[styles.button, styles.danger]} onPress={async () => {
        await disableAlerts();
        // With no connection the sign-out can fail and leave the shop signed in; keep its waiting actions then.
        const { error } = await supabase.auth.signOut();
        setSignOutFailed(Boolean(error));
        if (!error) await account.forget();
      }} accessibilityRole="button">
        <Text style={styles.buttonText}>{t("settings.signOut")}</Text>
      </Pressable>
    </View>
  );
}
