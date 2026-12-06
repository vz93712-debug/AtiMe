import { useRouter } from "expo-router";
import { useState } from "react";

import type { LocalDate } from "../../../core/domain";
import { ru } from "../../../shared/i18n/ru";
import { AppText, EmptyState, Screen } from "../../../shared/ui";
import { useTodayActions } from "../model/useTodayActions";
import { useTodayData } from "../model/useTodayData";
import { TodayContent } from "./TodayContent";

/** Вкладка «Сегодня» (FR-TOD-01): данные из БД, правила — движок. */
export function TodayScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState<LocalDate | null>(null);
  const data = useTodayData(selected);
  const actions = useTodayActions(data.status === "ready" && data.editable ? data.date : null);
  return (
    <Screen edges={["top"]} testID="today-screen">
      {data.status === "loading" ? (
        <AppText tone="secondary">{ru.today.loading}</AppText>
      ) : data.status === "error" ? (
        <EmptyState title={ru.today.error} body={data.message} testID="today-error" />
      ) : (
        <TodayContent
          data={data}
          actions={actions}
          onSelectDate={setSelected}
          onAddHabit={() => router.push("/habit/edit")}
          onOpenTask={(id) => router.push({ pathname: "/task/[id]", params: { id } })}
        />
      )}
    </Screen>
  );
}
