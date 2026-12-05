// Заглушка до срезов R8: старые экраны v1 удалены в R5.
import { useRouter } from "expo-router";

import { ru } from "../shared/i18n/ru";
import { AppText, Button, Screen } from "../shared/ui";

const t = ru.placeholder;

export default function Home() {
  const router = useRouter();
  return (
    <Screen contentStyle={{ justifyContent: "center" }}>
      <AppText variant="title">{t.title}</AppText>
      <AppText tone="secondary">{t.body}</AppText>
      <Button label={t.engineLink} onPress={() => router.push("/dev/engine")} variant="secondary" />
      <Button label={t.dbLink} onPress={() => router.push("/dev/db")} variant="secondary" />
      <Button label={t.uiKitLink} onPress={() => router.push("/dev/ui")} variant="secondary" />
    </Screen>
  );
}
