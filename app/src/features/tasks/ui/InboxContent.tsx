import { View } from "react-native";

import { format } from "../../../shared/i18n/format";
import { ru } from "../../../shared/i18n/ru";
import { makeStyles } from "../../../shared/theme";
import { AppText, EmptyState, QuickAdd } from "../../../shared/ui";
import type { InboxItem, InboxView } from "../model/inbox";
import type { TaskActions } from "../model/useTaskActions";
import { InboxTaskCard } from "./InboxTaskCard";

const t = ru.inbox;
const q = ru.today.quickAdd;

type Props = {
  view: InboxView;
  actions: TaskActions;
  onOpen: (id: string) => void;
};

/** Инбокс (FR-TSK-03): сначала просроченные, затем без даты; быстрый ввод сверху. */
export function InboxContent({ view, actions, onOpen }: Props) {
  const styles = useStyles();
  const complete = (id: string) => void actions.complete(id);
  return (
    <>
      <View style={styles.header}>
        <AppText accessibilityRole="header" style={styles.title}>
          {t.title}
        </AppText>
        {view.total > 0 ? (
          <View
            style={styles.count}
            accessible
            accessibilityLabel={format(t.countLabel, { count: view.total })}
            testID="inbox-count"
          >
            <AppText variant="caption" tone="secondary" style={styles.bold}>
              {format(t.count, { count: view.total })}
            </AppText>
          </View>
        ) : null}
      </View>

      <QuickAdd label={q.label} placeholder={q.placeholder} submitLabel={q.submit} onAdd={actions.add} />

      {view.total === 0 ? <EmptyState title={t.emptyTitle} body={t.emptyBody} testID="inbox-empty" /> : null}
      <Group title={t.overdue} items={view.overdue} onOpen={onOpen} onComplete={complete} testID="inbox-overdue" />
      <Group title={t.noDate} items={view.noDate} onOpen={onOpen} onComplete={complete} testID="inbox-no-date" />
    </>
  );
}

type GroupProps = {
  title: string;
  items: InboxItem[];
  onOpen: (id: string) => void;
  onComplete: (id: string) => void;
  testID: string;
};

function Group({ title, items, onOpen, onComplete, testID }: GroupProps) {
  const styles = useStyles();
  if (items.length === 0) return null;
  return (
    <View style={styles.group} testID={testID}>
      <View style={styles.groupHeader}>
        <AppText accessibilityRole="header" style={styles.groupTitle}>
          {title}
        </AppText>
        <View style={styles.line} />
      </View>
      {items.map((item) => (
        <InboxTaskCard key={item.id} item={item} onOpen={onOpen} onComplete={onComplete} />
      ))}
    </View>
  );
}

const useStyles = makeStyles((th) => ({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 48 },
  title: { fontSize: 16, lineHeight: 22, fontWeight: "700", letterSpacing: 0.5, color: th.colors.text },
  count: {
    minWidth: 44,
    height: 36,
    paddingHorizontal: th.spacing.md,
    borderRadius: th.radius.full,
    borderWidth: 1,
    borderColor: th.colors.border,
    backgroundColor: th.colors.surfaceRaised,
    alignItems: "center",
    justifyContent: "center",
  },
  bold: { fontWeight: "700" },
  group: { gap: th.spacing.md, marginTop: th.spacing.md },
  groupHeader: { flexDirection: "row", alignItems: "center", gap: th.spacing.lg },
  groupTitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: th.colors.text,
  },
  line: { flex: 1, height: 1, backgroundColor: th.colors.border },
}));
