import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { styles, ui } from "@/components/styles";
import { PerShop } from "@/components/PerShop";
import { t } from "@/i18n";
import { loadErrorKey } from "@/lib/load-error";
import { api } from "@/lib/api";
import type { VendorProfile } from "@/lib/types";

function FieldCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={styles.cardTitle}>{value}</Text>
    </View>
  );
}

function ProfileScreen() {
  const [profile, setProfile] = useState<VendorProfile | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      setProfile(await api.profile());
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
      <Text style={styles.h1}>{t("profile.title")}</Text>
      {problem ? <Text style={styles.banner}>{t(problem)}</Text> : null}
      {profile ? (
        <>
          <View style={ui.tile}>
            <Text style={styles.muted}>{t("profile.completeness", { score: profile.completeness_score })}</Text>
            <Text style={ui.tileValue}>{profile.display_name}</Text>
          </View>
          {profile.description ? <FieldCard label={t("profile.description")} value={profile.description} /> : null}
          {profile.landmark ? <FieldCard label={t("profile.landmark")} value={profile.landmark} /> : null}
          {profile.whatsapp_msisdn ? <FieldCard label={t("profile.whatsapp")} value={profile.whatsapp_msisdn} /> : null}
          <Text style={styles.muted}>{profile.slug}</Text>
        </>
      ) : problem ? null : (
        <Text style={styles.muted}>{t("common.loading")}</Text>
      )}
    </ScrollView>
  );
}

export default function Profile() {
  return <PerShop><ProfileScreen /></PerShop>;
}
