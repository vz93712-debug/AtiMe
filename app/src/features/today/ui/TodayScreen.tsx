import { ru } from "../../../shared/i18n/ru";
import { AppText, EmptyState, Screen } from "../../../shared/ui";
import { useTodayActions } from "../model/useTodayActions";
import { useTodayData } from "../model/useTodayData";
import { TodayContent } from "./TodayContent";

/** Вкладка «Сегодня» (FR-TOD-01): данные из БД, правила — движок. */
export function TodayScreen() {
  const data = useTodayData();
  const actions = useTodayActions(data.status === "ready" ? data.today : null);
  return (
    <Screen testID="today-screen">
      {data.status === "loading" ? (
        <AppText tone="secondary">{ru.today.loading}</AppText>
      ) : data.status === "error" ? (
        <EmptyState title={ru.today.error} body={data.message} testID="today-error" />
      ) : (
        <TodayContent today={data.today} view={data.view} actions={actions} />
      )}
    </Screen>
  );
}
