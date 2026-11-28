import { Text, View } from "react-native";
import { t } from "@/i18n";
import { styles } from "@/components/styles";

/** STUB: replace this screen (see SCREENS.md). Keep the default export and the route filename. */
export default function Screen() {
  return (
    <View style={styles.screen}>
      <Text style={styles.h1}>{t("analytics.title")}</Text>
      <Text style={styles.muted}>{t("more.comingSoon")}</Text>
    </View>
  );
}
