import { useState } from "react";
import { Linking, Pressable, Text, TextInput, View } from "react-native";
import { t } from "@/i18n";
import { helpUrl, passwordResetUrl } from "@/lib/links";
import { supabase } from "@/lib/session";
import { styles } from "@/components/styles";

/** Email + password. Phone OTP stays off to match the web vendor app while SMS OTP is fail-closed (COD pilot). */
export default function SignIn() {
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
      <Pressable onPress={() => void Linking.openURL(passwordResetUrl())} accessibilityRole="link">
        <Text style={styles.cardTitle}>{t("auth.forgot")}</Text>
      </Pressable>
      <Pressable onPress={() => void Linking.openURL(helpUrl())} accessibilityRole="link">
        <Text style={styles.cardTitle}>{t("common.help")}</Text>
      </Pressable>
    </View>
  );
}
