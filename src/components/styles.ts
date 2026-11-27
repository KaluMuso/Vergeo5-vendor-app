import { StyleSheet } from "react-native";
/** Placeholder tokens; swap for values exported from packages/ui in the main repo. */
export const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 12, backgroundColor: "#fff" },
  h1: { fontSize: 22, fontWeight: "700" },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 8, padding: 12, fontSize: 16 },
  button: { backgroundColor: "#1d4ed8", borderRadius: 8, padding: 14, alignItems: "center" },
  danger: { backgroundColor: "#b91c1c" },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  card: { padding: 14, borderWidth: 1, borderColor: "#e5e5e5", borderRadius: 10, marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: "600" },
  price: { fontSize: 18, fontWeight: "700" },
  muted: { color: "#555" },
  error: { color: "#b91c1c" },
  banner: { backgroundColor: "#fef3c7", padding: 8, borderRadius: 6 },
});
