import { appSchema, tableSchema } from "@nozbe/watermelondb";

export const schema = appSchema({
  version: 6, // Версия 6 (если уже была 6, а приложение не сбрасывает кэш, можно поставить 7 для форсированного обновления)
  tables: [
    // ТАБЛИЦА: User
    tableSchema({
      name: "users",
      columns: [
        { name: "ref_code", type: "string" },
        {
          name: "invited_by_id",
          type: "string",
          isOptional: true,
          isIndexed: true,
        },
        { name: "username", type: "string" },
        { name: "email", type: "string" },
        { name: "icon_text", type: "string", isOptional: true },
        { name: "icon_color", type: "number", isOptional: true },
        { name: "created_at", type: "number" },
        { name: "updated_at", type: "number" },
      ],
    }),

    // ТАБЛИЦА: UserSettings
    tableSchema({
      name: "user_settings",
      columns: [
        { name: "user_id", type: "string", isIndexed: true },
        { name: "default_quadrant", type: "number" },
        { name: "enable_social_pushes", type: "boolean" },
        { name: "enable_deadline_alerts", type: "boolean" },
        { name: "enable_daily_briefing", type: "boolean" },
        { name: "daily_briefing_time", type: "string", isOptional: true },
        { name: "theme", type: "string" },
        { name: "start_screen", type: "string" },
        { name: "created_at", type: "number" },
        { name: "updated_at", type: "number" },
      ],
    }),

    // ТАБЛИЦА: Friend
    tableSchema({
      name: "friends",
      columns: [
        { name: "user_from_id", type: "string", isIndexed: true },
        { name: "user_to_id", type: "string", isIndexed: true },
        { name: "status", type: "string" },
        { name: "created_at", type: "number" },
        { name: "updated_at", type: "number" },
      ],
    }),

    // ТАБЛИЦА: Goal
    tableSchema({
      name: "goals",
      columns: [
        { name: "owner_id", type: "string", isIndexed: true },
        { name: "text", type: "string" },
        { name: "description", type: "string", isOptional: true },
        { name: "datetime", type: "number", isOptional: true },
        { name: "is_completed", type: "boolean" },
        { name: "created_at", type: "number" },
        { name: "updated_at", type: "number" },
      ],
    }),

    // ТАБЛИЦА: GoalMember
    tableSchema({
      name: "goal_members",
      columns: [
        { name: "goal_id", type: "string", isIndexed: true },
        { name: "user_id", type: "string", isIndexed: true },
        { name: "role", type: "string" },
        { name: "joined_at", type: "number" },
        { name: "created_at", type: "number" },
        { name: "updated_at", type: "number" },
      ],
    }),

    // ТАБЛИЦА: Stage
    tableSchema({
      name: "stages",
      columns: [
        { name: "goal_id", type: "string", isIndexed: true },
        { name: "text", type: "string" },
        { name: "is_completed", type: "boolean" },
        { name: "order", type: "number" },
        { name: "created_at", type: "number" },
        { name: "updated_at", type: "number" },
      ],
    }),

    // ТАБЛИЦА: Task
    tableSchema({
      name: "tasks",
      columns: [
        { name: "goal_id", type: "string", isOptional: true, isIndexed: true },
        { name: "stage_id", type: "string", isOptional: true, isIndexed: true },
        { name: "owner_id", type: "string", isIndexed: true },
        { name: "text", type: "string" },
        { name: "description", type: "string", isOptional: true },
        { name: "status", type: "string" },
        {
          name: "assignee_id",
          type: "string",
          isOptional: true,
          isIndexed: true,
        },
        { name: "quadrant", type: "number" },
        { name: "time_zone", type: "string", isOptional: true },
        { name: "datetime", type: "number", isOptional: true },
        { name: "is_deadline", type: "boolean" },
        { name: "order", type: "number", isOptional: true },
        { name: "cron", type: "string", isOptional: true },
        { name: "current_streak", type: "number", isOptional: true },
        { name: "is_material", type: "boolean" },
        // 🔥 ИСПРАВЛЕНО: Теперь тут group_id, а не group_uuid
        {
          name: "group_id",
          type: "string",
          isOptional: true,
          isIndexed: true,
        },
        { name: "created_at", type: "number" },
        { name: "updated_at", type: "number" },
      ],
    }),

    // ТАБЛИЦА: HabitExecution
    tableSchema({
      name: "habit_executions",
      columns: [
        { name: "task_id", type: "string", isIndexed: true },
        { name: "execution_date", type: "number" },
        { name: "status", type: "string" },
        { name: "created_at", type: "number" },
        { name: "updated_at", type: "number" },
      ],
    }),

    // ТАБЛИЦА: Material
    tableSchema({
      name: "materials",
      columns: [
        { name: "owner_id", type: "string", isIndexed: true },
        { name: "title", type: "string" },
        { name: "text", type: "string", isOptional: true },
        {
          name: "shared_by_id",
          type: "string",
          isOptional: true,
          isIndexed: true,
        },
        { name: "type", type: "string" },
        { name: "source", type: "string", isOptional: true },
        { name: "created_at", type: "number" },
        { name: "updated_at", type: "number" },
      ],
    }),

    // ТАБЛИЦА: Subscription
    tableSchema({
      name: "subscriptions",
      columns: [
        { name: "user_id", type: "string", isIndexed: true },
        { name: "plan", type: "string" },
        { name: "start_at", type: "number" },
        { name: "end_at", type: "number", isOptional: true },
        { name: "is_active", type: "boolean" },
        { name: "created_at", type: "number" },
        { name: "updated_at", type: "number" },
      ],
    }),

    // ТАБЛИЦА: Payment
    tableSchema({
      name: "payments",
      columns: [
        { name: "user_id", type: "string", isIndexed: true },
        {
          name: "subscription_id",
          type: "string",
          isOptional: true,
          isIndexed: true,
        },
        { name: "amount", type: "number" },
        { name: "currency", type: "string" },
        { name: "provider", type: "string" },
        { name: "transaction_id", type: "string" },
        { name: "status", type: "string" },
        { name: "created_at", type: "number" },
        { name: "updated_at", type: "number" },
      ],
    }),
  ],
});
