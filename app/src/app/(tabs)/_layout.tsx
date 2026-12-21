// Три вкладки M1 (DOC-07): «Сегодня», «Привычки», «Инбокс». Панель своя,
// в виде v1; на «Инбоксе» значок с числом задач.
import { Tabs } from "expo-router";

import { useInboxCount } from "../../features/tasks";
import { format } from "../../shared/i18n/format";
import { ru } from "../../shared/i18n/ru";
import { TabBar, type TabItem } from "../../shared/ui";

const ICONS = {
  today: { ios: "calendar", android: "today", web: "today" },
  habits: { ios: "repeat", android: "repeat", web: "repeat" },
  inbox: { ios: "tray", android: "inbox", web: "inbox" },
} as const satisfies Record<string, TabItem["icon"]>;

export default function TabsLayout() {
  const inboxCount = useInboxCount() ?? 0;
  const items: TabItem[] = [
    { key: "today", label: ru.tabs.today, icon: ICONS.today },
    { key: "habits", label: ru.tabs.habits, icon: ICONS.habits },
    {
      key: "inbox",
      label: ru.tabs.inbox,
      icon: ICONS.inbox,
      badge: inboxCount,
      badgeLabel: format(ru.tabs.inboxCount, { count: inboxCount }),
    },
  ];
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, navigateToTab }) => (
        <TabBar
          items={items}
          active={state.routes[state.index]?.name ?? "today"}
          onSelect={(name) => {
            const route = state.routes.find((r) => r.name === name);
            if (route) navigateToTab(route.key);
          }}
        />
      )}
    >
      <Tabs.Screen name="today" />
      <Tabs.Screen name="habits" />
      <Tabs.Screen name="inbox" />
    </Tabs>
  );
}
