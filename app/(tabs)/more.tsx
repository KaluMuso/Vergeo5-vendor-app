import { Link } from "expo-router";
import { Linking, Pressable, ScrollView, Text } from "react-native";
import { ShopPicker } from "@/components/ShopPicker";
import { styles, ui } from "@/components/styles";
import { t } from "@/i18n";
import { helpUrl } from "@/lib/links";
import { useQueueSync } from "@/lib/use-queue-sync";

export default function More() {
  const { pending, failed } = useQueueSync();
  return (
    <ScrollView style={styles.screen}>
      <Text style={styles.h1}>{t("more.title")}</Text>
      <ShopPicker />
      <Link href="/(tabs)/profile" style={ui.link}><Text style={styles.cardTitle}>{t("more.profile")}</Text></Link>
      <Link href="/(tabs)/analytics" style={ui.link}><Text style={styles.cardTitle}>{t("more.analytics")}</Text></Link>
      <Link href="/(tabs)/scan" style={ui.link}><Text style={styles.cardTitle}>{t("more.scan")}</Text></Link>
      <Link href="/(tabs)/pending" style={ui.link}><Text style={styles.cardTitle}>{`${t("more.pending")} (${pending + failed})`}</Text></Link>
      <Pressable onPress={() => void Linking.openURL(helpUrl())} style={ui.link} accessibilityRole="link"><Text style={styles.cardTitle}>{t("common.help")}</Text></Pressable>
      <Link href="/(tabs)/settings" style={ui.link}><Text style={styles.cardTitle}>{t("more.settings")}</Text></Link>
    </ScrollView>
  );
}
