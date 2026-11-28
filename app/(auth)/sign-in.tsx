import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { t } from "@/i18n";
import { enterDemoMode } from "@/lib/demo/demo-mode";
import { supabase } from "@/lib/session";
import { styles } from "@/components/styles";

/** Email + password. Phone OTP stays off to match the web vendor app while SMS OTP is fail-closed (COD pilot). */
export default function SignIn() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setFailed(Boolean(error));
    setBusy(false);
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.h1}>{t("auth.title")}</Text>
      <TextInput style={styles.input} placeholder={t("auth.email")} autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput style={styles.input} placeholder={t("auth.password")} secureTextEntry value={password} onChangeText={setPassword} />
      {failed ? <Text style={styles.error}>{t("auth.failed")}</Text> : null}
      <Pressable style={styles.button} onPress={submit} disabled={busy} accessibilityRole="button">
        <Text style={styles.buttonText}>{t("auth.submit")}</Text>
      </Pressable>
      <Pressable
        style={[styles.button, styles.secondary]}
        accessibilityRole="button"
        onPress={async () => {
          await enterDemoMode();
          router.replace("/(tabs)");
        }}
      >
        <Text style={[styles.buttonText, { color: "#1d4ed8" }]}>{t("demo.enter")}</Text>
      </Pressable>
    </View>
  );
}
