import { useEffect, useState } from "react";
import { Pressable, Switch, Text, View } from "react-native";
import { t } from "@/i18n";
import { loadShowAllMenuItems, saveShowAllMenuItems } from "@/lib/menu-preferences";
import { disableAlerts, enableAlerts } from "@/lib/push";
import { supabase } from "@/lib/session";
import { styles } from "@/components/styles";

export default function Settings() {
  const [token, setToken] = useState<string | null>(null);
  const [showAllMenu, setShowAllMenu] = useState(false);

  useEffect(() => {
    void loadShowAllMenuItems().then(setShowAllMenu);
  }, []);

  return (
    <View style={styles.screen}>
      <Text style={styles.h1}>{t("settings.title")}</Text>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t("settings.showAllMenu")}</Text>
        <Text style={styles.muted}>{t("settings.showAllMenuHint")}</Text>
        <Switch
          accessibilityLabel={t("settings.showAllMenu")}
          value={showAllMenu}
          onValueChange={(value) => {
            setShowAllMenu(value);
            void saveShowAllMenuItems(value);
          }}
        />
      </View>
      <Text style={styles.cardTitle}>{t("settings.alerts")}</Text>
      <Pressable style={styles.button} onPress={async () => setToken(await enableAlerts())} accessibilityRole="button">
        <Text style={styles.buttonText}>{token ? t("settings.alertsOn") : t("settings.alertsOff")}</Text>
      </Pressable>
      <Text style={styles.muted}>{t("settings.battery")}</Text>
      <Pressable style={[styles.button, styles.danger]} onPress={async () => { await disableAlerts(); await supabase.auth.signOut(); }} accessibilityRole="button">
        <Text style={styles.buttonText}>{t("settings.signOut")}</Text>
      </Pressable>
    </View>
  );
}
