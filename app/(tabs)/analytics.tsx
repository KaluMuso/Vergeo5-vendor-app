import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { styles, ui } from "@/components/styles";
import { PerShop } from "@/components/PerShop";
import { t } from "@/i18n";
import { loadErrorKey } from "@/lib/load-error";
import { api } from "@/lib/api";
import { formatK } from "@/lib/money";
import type { AnalyticsSummary } from "@/lib/types";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={ui.tile}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={ui.tileValue}>{value}</Text>
    </View>
  );
}

function AnalyticsScreen() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      setData(await api.analyticsSummary());
      setProblem(null);
    } catch (e) {
      setProblem(loadErrorKey(e));
    }
    setRefreshing(false);
  }, []);

  // On every visit: the picked shop may have changed.
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const windowLabel =
    data?.window_days === 7 ? t("analytics.window7") : data?.window_days === 30 ? t("analytics.window30") : null;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
    >
      <Text style={styles.h1}>{t("analytics.title")}</Text>
      {windowLabel ? <Text style={styles.muted}>{windowLabel}</Text> : null}
      {problem ? <Text style={styles.banner}>{t(problem)}</Text> : null}
      {data ? (
        <>
          <Stat label={t("analytics.views")} value={String(data.total_views)} />
          <Stat label={t("analytics.orders")} value={String(data.total_orders)} />
          <Stat label={t("analytics.gmv")} value={formatK(data.gmv_ngwee)} />
          <Text style={styles.muted}>
            {t("analytics.detailLine", { impressions: data.impressions, views: data.pdp_views })}
          </Text>
        </>
      ) : problem ? null : (
        <Text style={styles.muted}>{t("common.loading")}</Text>
      )}
    </ScrollView>
  );
}

export default function Analytics() {
  return <PerShop><AnalyticsScreen /></PerShop>;
}
