import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { styles } from "@/components/styles";
import { t } from "@/i18n";
import { exitDemoMode, isDemoActive } from "@/lib/demo/demo-mode";

export function DemoBanner() {
  const router = useRouter();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void isDemoActive().then((active) => {
      if (!cancelled) setVisible(active);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!visible) return null;

  return (
    <View style={styles.demoBanner} accessibilityRole="summary">
      <Text style={styles.demoBannerText}>{t("demo.banner")}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={async () => {
          await exitDemoMode();
          setVisible(false);
          router.replace("/(auth)/sign-in");
        }}
      >
        <Text style={styles.demoBannerAction}>{t("demo.exit")}</Text>
      </Pressable>
    </View>
  );
}