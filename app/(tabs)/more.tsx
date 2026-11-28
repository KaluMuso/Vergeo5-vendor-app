import { Link, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, Text } from "react-native";
import { styles, ui } from "@/components/styles";
import { t } from "@/i18n";
import { api } from "@/lib/api";
import { loadShowAllMenuItems } from "@/lib/menu-preferences";
import {
  type MoreMenuItemKey,
  visibleMoreMenuItems,
} from "@/lib/more-menu-presets";
import { useQueueSync } from "@/lib/use-queue-sync";

export default function More() {
  const { pending, failed } = useQueueSync();
  const [itemKeys, setItemKeys] = useState<MoreMenuItemKey[]>([
    "profile",
    "analytics",
    "scan",
    "pending",
    "settings",
  ]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      void (async () => {
        const [dashboard, showAll] = await Promise.all([
          api.dashboard().catch(() => null),
          loadShowAllMenuItems(),
        ]);
        if (cancelled) return;
        setItemKeys(
          visibleMoreMenuItems(dashboard?.business_archetype ?? null, showAll),
        );
      })();
      return () => {
        cancelled = true;
      };
    }, []),
  );

  const show = (key: MoreMenuItemKey) => itemKeys.includes(key);

  return (
    <ScrollView style={styles.screen}>
      <Text style={styles.h1}>{t("more.title")}</Text>
      {show("profile") ? (
        <Link href="/(tabs)/profile" style={ui.link}>
          <Text style={styles.cardTitle}>{t("more.profile")}</Text>
        </Link>
      ) : null}
      {show("analytics") ? (
        <Link href="/(tabs)/analytics" style={ui.link}>
          <Text style={styles.cardTitle}>{t("more.analytics")}</Text>
        </Link>
      ) : null}
      {show("scan") ? (
        <Link href="/(tabs)/scan" style={ui.link}>
          <Text style={styles.cardTitle}>{t("more.scan")}</Text>
        </Link>
      ) : null}
      {show("pending") ? (
        <Link href="/(tabs)/pending" style={ui.link}>
          <Text style={styles.cardTitle}>{`${t("more.pending")} (${pending + failed})`}</Text>
        </Link>
      ) : null}
      {show("settings") ? (
        <Link href="/(tabs)/settings" style={ui.link}>
          <Text style={styles.cardTitle}>{t("more.settings")}</Text>
        </Link>
      ) : null}
    </ScrollView>
  );
}
