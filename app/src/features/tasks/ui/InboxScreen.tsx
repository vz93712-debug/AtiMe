import { ru } from "../../../shared/i18n/ru";
import { AppText, EmptyState, Screen } from "../../../shared/ui";
import { useInboxData } from "../model/useInboxData";
import { useTaskActions } from "../model/useTaskActions";
import { InboxContent } from "./InboxContent";

type Props = {
  /** Открыть лист задачи. */
  onOpenTask: (id: string) => void;
};

/** Вкладка «Инбокс» (FR-TSK-03): данные из БД, выборка — движок. */
export function InboxScreen({ onOpenTask }: Props) {
  const data = useInboxData();
  const actions = useTaskActions();
  return (
    <Screen edges={["top"]} testID="inbox-screen">
      {data.status === "loading" ? (
        <AppText tone="secondary">{ru.inbox.loading}</AppText>
      ) : data.status === "error" ? (
        <EmptyState title={ru.inbox.error} body={data.message} testID="inbox-error" />
      ) : (
        <InboxContent view={data.view} actions={actions} onOpen={onOpenTask} />
      )}
    </Screen>
  );
}
