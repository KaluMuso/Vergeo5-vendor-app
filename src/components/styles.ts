import { StyleSheet } from "react-native";
/** Placeholder tokens; swap for values exported from packages/ui in the main repo. */
export const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 12, backgroundColor: "#fff" },
  h1: { fontSize: 22, fontWeight: "700" },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 8, padding: 12, fontSize: 16 },
  button: { backgroundColor: "#1d4ed8", borderRadius: 8, padding: 14, alignItems: "center" },
  secondary: { backgroundColor: "#dcecf8" },
  danger: { backgroundColor: "#b91c1c" },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  card: { padding: 14, borderWidth: 1, borderColor: "#e5e5e5", borderRadius: 10, marginBottom: 8 },
  demoBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#1c3d5a",
  },
  demoBannerText: { flex: 1, color: "#f4f8fb", fontSize: 13, fontWeight: "600" },
  demoBannerAction: { color: "#9fd3ff", fontSize: 13, fontWeight: "700" },
  cardTitle: { fontSize: 16, fontWeight: "600" },
  price: { fontSize: 18, fontWeight: "700" },
  muted: { color: "#555" },
  error: { color: "#b91c1c" },
  banner: { backgroundColor: "#fef3c7", padding: 8, borderRadius: 6 },
});

/** Extra shared styles for list screens (chips, rows, stat tiles). */
export const ui = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: "#ccc" },
  chipOn: { backgroundColor: "#1d4ed8", borderColor: "#1d4ed8" },
  chipText: { fontSize: 14, color: "#222" },
  chipTextOn: { color: "#fff", fontWeight: "600" },
  tile: { padding: 16, borderRadius: 12, backgroundColor: "#eff6ff" },
  tileValue: { fontSize: 28, fontWeight: "800" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  link: { padding: 16, borderWidth: 1, borderColor: "#e5e5e5", borderRadius: 10, marginBottom: 8 },
});
