import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, ScrollView, Text, View } from "react-native";
import { styles, ui } from "@/components/styles";
import { PerShop } from "@/components/PerShop";
import { t } from "@/i18n";
import { loadErrorKey } from "@/lib/load-error";
import { api } from "@/lib/api";
import { formatK } from "@/lib/money";
import type { PayoutBalances, PayoutHistoryItem } from "@/lib/types";

function railLabel(rail: string): string {
  const key = rail.toLowerCase();
  if (key.includes("momo") || key.includes("mobile")) return t("payouts.railMobileMoney");
  return rail;
}

function BalanceRow({ label, amount }: { label: string; amount: number }) {
  return (
    <View style={ui.tile}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={ui.tileValue}>{formatK(amount)}</Text>
    </View>
  );
}

function PayoutsScreen() {
  const [balances, setBalances] = useState<PayoutBalances | null>(null);
  const [history, setHistory] = useState<PayoutHistoryItem[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const [b, h] = await Promise.all([api.payouts(), api.payoutHistory()]);
      setBalances(b);
      setHistory(h.items);
      setProblem(null);
    } catch (e) {
      setProblem(loadErrorKey(e));
    }
    setRefreshing(false);
  }, []);

  // On every visit: the picked shop may have changed.
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
    >
      <Text style={styles.h1}>{t("payouts.title")}</Text>
      {problem ? <Text style={styles.banner}>{t(problem)}</Text> : null}
      {balances?.payouts_paused ? <Text style={styles.banner}>{t("payouts.paused")}</Text> : null}
      {balances?.payouts_blocked ? <Text style={styles.error}>{t("payouts.blocked")}</Text> : null}
      {balances ? (
        <>
          <BalanceRow label={t("payouts.held")} amount={balances.escrow_held_ngwee} />
          <BalanceRow label={t("payouts.available")} amount={balances.released_available_ngwee} />
          <BalanceRow label={t("payouts.paidOut")} amount={balances.paid_out_ngwee} />
          {balances.payout_msisdn ? (
            <Text style={styles.muted}>
              {t("payouts.method")}
              {": "}
              {balances.payout_msisdn}
              {balances.payout_rail ? ` · ${railLabel(balances.payout_rail)}` : ""}
            </Text>
          ) : null}
        </>
      ) : problem ? null : (
        <Text style={styles.muted}>{t("common.loading")}</Text>
      )}
      <Text style={styles.cardTitle}>{t("payouts.history")}</Text>
      <FlatList
        data={history}
        keyExtractor={(p) => p.id}
        scrollEnabled={false}
        ListEmptyComponent={problem ? null : <Text style={styles.muted}>{t("payouts.empty")}</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={ui.row}>
              <Text style={styles.cardTitle}>{formatK(item.amount_ngwee)}</Text>
              <Text style={styles.muted}>{item.status}</Text>
            </View>
            <Text style={styles.muted}>{railLabel(item.rail)}</Text>
          </View>
        )}
      />
    </ScrollView>
  );
}

export default function Payouts() {
  return <PerShop><PayoutsScreen /></PerShop>;
}
