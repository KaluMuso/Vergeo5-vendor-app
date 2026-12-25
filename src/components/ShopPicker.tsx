import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { t } from "@/i18n";
import { api } from "@/lib/api";
import { PRIMARY, shopChoices, type ShopChoice } from "@/lib/branch";
import { branches } from "@/lib/queue-instance";
import { styles, ui } from "./styles";

/** Shown only to an owner with more than one shop. */
export function ShopPicker() {
  const [shops, setShops] = useState<ShopChoice[]>([]);
  const [picked, setPicked] = useState(PRIMARY);

  useFocusEffect(useCallback(() => {
    void (async () => {
      const list = shopChoices(await api.businesses());
      let current = await branches.current();
      // A shop that has since gone would leave every screen refused.
      if (current !== PRIMARY && !list.some((s) => s.id === current)) {
        await branches.choose(PRIMARY, list.find((s) => s.id === PRIMARY)?.name);
        current = PRIMARY;
      }
      setShops(list);
      setPicked(current);
    })().catch(() => undefined);
  }, []));

  if (shops.length === 0) return null;
  return (
    <View style={{ gap: 8, marginBottom: 12 }}>
      <Text style={styles.cardTitle}>{t("more.shop")}</Text>
      <View style={ui.chips}>
        {shops.map((s) => (
          <Pressable key={s.id} onPress={async () => { await branches.choose(s.id, s.name); setPicked(s.id); }} style={[ui.chip, s.id === picked && ui.chipOn]} accessibilityRole="button" accessibilityState={{ selected: s.id === picked }}>
            <Text style={[ui.chipText, s.id === picked && ui.chipTextOn]}>{s.approved ? s.name : t("more.shopPending", { name: s.name })}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
