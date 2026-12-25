import { Fragment, useEffect, useState, type ReactNode } from "react";
import { Text, View } from "react-native";
import { t } from "@/i18n";
import type { PickedShop } from "@/lib/branch";
import { branches } from "@/lib/queue-instance";
import { styles } from "./styles";

/**
 * Starts its screen afresh when the shop changes, so one shop's orders or money are never left under another, and a
 * late answer for the old shop has nowhere to land. Names the shop once an owner has picked one.
 */
export function PerShop({ children }: { children: ReactNode }) {
  const [picked, setPicked] = useState<PickedShop | null>(null);
  useEffect(() => {
    const read = () => void branches.picked().then(setPicked);
    read();
    return branches.subscribe(read);
  }, []);
  if (!picked) return null;
  return (
    <View style={{ flex: 1 }}>
      {picked.name ? <Text style={styles.banner}>{t("common.shop", { name: picked.name })}</Text> : null}
      <Fragment key={picked.shop}>{children}</Fragment>
    </View>
  );
}
