// Заглушка до срезов R8: старые экраны v1 удалены в R5.
import { Link } from "expo-router";
import { StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ru } from "../shared/i18n/ru";

const t = ru.placeholder;

export default function Home() {
  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>{t.title}</Text>
      <Text style={styles.body}>{t.body}</Text>
      <Link href="/dev/engine" style={styles.link}>
        {t.engineLink}
      </Link>
      <Link href="/dev/db" style={styles.link}>
        {t.dbLink}
      </Link>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 16, justifyContent: "center" },
  title: { fontSize: 28, fontWeight: "700" },
  body: { fontSize: 16 },
  link: { fontSize: 16, textDecorationLine: "underline" },
});
