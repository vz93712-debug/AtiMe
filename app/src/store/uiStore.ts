import { create } from "zustand";
import { Clock, Target, Users, Folder } from "lucide-react-native";

const INITIAL_SCHEDULE = [
  {
    id: "b1",
    title: "MORNING",
    time: "06:00 - 12:00",
    tasks: [
      {
        id: "t1",
        time: "08:00",
        title: "Сборка релизного кандидата",
        icon: Clock,
        priority: "p4",
        completed: false,
      },
      {
        id: "t2",
        time: null,
        title: "Проектирование базы данных",
        icon: Target,
        priority: "p3",
        completed: false,
      },
    ],
  },
  { id: "b2", title: "AFTERNOON", time: "12:00 - 18:00", tasks: [] },
  {
    id: "b3",
    title: "EVENING",
    time: "18:00 - 23:00",
    tasks: [
      {
        id: "t3",
        time: "19:00",
        title: "Синхронизация по дизайну",
        icon: Users,
        priority: "p2",
        completed: false,
        isShared: true,
      },
    ],
    routines: [
      // ВАЖНО: Вернули флаг isShared: true
      {
        id: "r1",
        title: "Чтение (30 мин)",
        code: "[012]",
        tag: "ER AD +2",
        completed: false,
        isShared: true,
      },
      { id: "r2", title: "Медитация", code: "[045]", completed: true },
    ],
  },
  {
    id: "b4",
    title: "ANYTIME",
    time: "В ТЕЧЕНИЕ ДНЯ",
    tasks: [
      {
        id: "t5",
        time: null,
        title: "Статья: Оптимизация Postgre...",
        icon: Folder,
        priority: "p1",
        completed: false,
      },
    ],
  },
];

interface UiState {
  isQuickAddOpen: boolean;
  openQuickAdd: () => void;
  closeQuickAdd: () => void;

  taskOptionsData: any | null;
  openTaskOptions: (item: any) => void;
  closeTaskOptions: () => void;

  schedule: any[];
  toggleTask: (blockId: string, taskId: string) => void;
  toggleRoutine: (blockId: string, routineId: string) => void;
  addTask: (title: string, zoneTitle: string) => void;

  // УНИВЕРСАЛЬНЫЕ ФУНКЦИИ ДЛЯ ЗАДАЧ И ПРИВЫЧЕК
  deleteItem: (blockId: string, itemId: string, itemType: string) => void;
  editItem: (
    oldBlockId: string,
    itemId: string,
    itemType: string,
    newTitle: string,
    newZoneTitle: string,
  ) => void;
  markItemCompleted: (
    blockId: string,
    itemId: string,
    itemType: string,
  ) => void;
}

export const useUiStore = create<UiState>((set) => ({
  isQuickAddOpen: false,
  openQuickAdd: () => set({ isQuickAddOpen: true }),
  closeQuickAdd: () => set({ isQuickAddOpen: false }),

  taskOptionsData: null,
  openTaskOptions: (item) => set({ taskOptionsData: item }),
  closeTaskOptions: () => set({ taskOptionsData: null }),

  schedule: INITIAL_SCHEDULE,

  toggleTask: (blockId, taskId) =>
    set((state) => ({
      schedule: state.schedule.map((block) =>
        block.id === blockId
          ? {
              ...block,
              tasks: block.tasks.map((t: any) =>
                t.id === taskId ? { ...t, completed: !t.completed } : t,
              ),
            }
          : block,
      ),
    })),

  toggleRoutine: (blockId, routineId) =>
    set((state) => ({
      schedule: state.schedule.map((block) =>
        block.id === blockId && block.routines
          ? {
              ...block,
              routines: block.routines.map((r: any) =>
                r.id === routineId ? { ...r, completed: !r.completed } : r,
              ),
            }
          : block,
      ),
    })),

  addTask: (title, zoneTitle) =>
    set((state) => ({
      schedule: state.schedule.map((block) => {
        if (block.title === zoneTitle) {
          const newTask = {
            id: Date.now().toString(),
            time: null,
            title: title,
            icon: null,
            priority: "p1",
            completed: false,
          };
          return { ...block, tasks: [...block.tasks, newTask] };
        }
        return block;
      }),
    })),

  // УНИВЕРСАЛЬНОЕ УДАЛЕНИЕ
  deleteItem: (blockId, itemId, itemType) =>
    set((state) => ({
      schedule: state.schedule.map((block) => {
        if (block.id === blockId) {
          if (itemType === "task")
            return {
              ...block,
              tasks: block.tasks.filter((t: any) => t.id !== itemId),
            };
          if (itemType === "routine" && block.routines)
            return {
              ...block,
              routines: block.routines.filter((r: any) => r.id !== itemId),
            };
        }
        return block;
      }),
    })),

  // УНИВЕРСАЛЬНОЕ ИЗМЕНЕНИЕ (Сохраняет приоритет и все флаги!)
  editItem: (oldBlockId, itemId, itemType, newTitle, newZoneTitle) =>
    set((state) => {
      let itemToMove: any = null;

      // 1. Находим и вырезаем из старого блока
      const cleanSchedule = state.schedule.map((block) => {
        if (block.id === oldBlockId) {
          if (itemType === "task") {
            itemToMove = block.tasks.find((t: any) => t.id === itemId);
            return {
              ...block,
              tasks: block.tasks.filter((t: any) => t.id !== itemId),
            };
          }
          if (itemType === "routine" && block.routines) {
            itemToMove = block.routines.find((r: any) => r.id === itemId);
            return {
              ...block,
              routines: block.routines.filter((r: any) => r.id !== itemId),
            };
          }
        }
        return block;
      });

      if (!itemToMove) return { schedule: state.schedule };

      // 2. Меняем ТОЛЬКО название (приоритет остается старым)
      const updatedItem = { ...itemToMove, title: newTitle };

      // 3. Вставляем в новый блок
      return {
        schedule: cleanSchedule.map((block) => {
          if (block.title === newZoneTitle) {
            if (itemType === "task")
              return { ...block, tasks: [...block.tasks, updatedItem] };
            if (itemType === "routine")
              return {
                ...block,
                routines: [...(block.routines || []), updatedItem],
              };
          }
          return block;
        }),
      };
    }),

  // УНИВЕРСАЛЬНОЕ ВЫПОЛНЕНИЕ (Для таймера)
  markItemCompleted: (blockId, itemId, itemType) =>
    set((state) => ({
      schedule: state.schedule.map((block) => {
        if (block.id === blockId) {
          if (itemType === "task")
            return {
              ...block,
              tasks: block.tasks.map((t: any) =>
                t.id === itemId ? { ...t, completed: true } : t,
              ),
            };
          if (itemType === "routine" && block.routines)
            return {
              ...block,
              routines: block.routines.map((r: any) =>
                r.id === itemId ? { ...r, completed: true } : r,
              ),
            };
        }
        return block;
      }),
    })),
}));
