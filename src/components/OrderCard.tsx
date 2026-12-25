import { Link } from "expo-router";
import { Text, View } from "react-native";
import { t } from "@/i18n";
import { formatK } from "@/lib/money";
import { orderCode } from "@/lib/order-view";
import type { OrderQueueItem } from "@/lib/types";
import { styles } from "./styles";

export function OrderCard({ item }: { item: OrderQueueItem }) {
  return (
    <Link href={`/order/${item.id}`} style={styles.card}>
      <View>
        <Text style={styles.cardTitle}>{item.preview_title}</Text>
        <Text style={styles.muted}>{`${t("order.code", { code: orderCode(item.id) })} · ${t(`status.${item.status}`)}`}</Text>
        <Text style={styles.muted}>{t("orders.items", { count: item.item_count })}</Text>
        <Text style={styles.price}>{formatK(item.total_ngwee)}</Text>
      </View>
    </Link>
  );
}
