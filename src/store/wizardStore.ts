import { create } from "zustand";

interface WizardState {
  title: string;
  description: string;
  type: "task" | "routine" | "habit";
  routineDays: string[];
  scheduleType: "zone" | "exact" | null;
  date: Date | null;
  timeZone: "morning" | "afternoon" | "evening" | null;
  exactTime: string | null;
  priority: "p1" | "p2" | "p3" | "p4" | null;
  deadline: Date | null;
  editingTaskId: string | null;
  goalId: string | null;
  goalTitle: string | null;
  // ДОБАВИЛИ ДЛЯ ЭТАПОВ
  stageId: string | null;
  stageTitle: string | null;
}

interface WizardActions {
  setField: <K extends keyof WizardState>(
    field: K,
    value: WizardState[K],
  ) => void;
  toggleRoutineDay: (dayId: string) => void;
  resetWizard: () => void;
}

const initialState: WizardState = {
  title: "",
  description: "",
  type: "task",
  routineDays: [],
  scheduleType: null,
  date: null,
  timeZone: null,
  exactTime: null,
  priority: null,
  deadline: null,
  editingTaskId: null,
  goalId: null,
  goalTitle: null,
  stageId: null, // ИНИЦИАЛИЗАЦИЯ
  stageTitle: null,
};

export const useWizardStore = create<WizardState & WizardActions>((set) => ({
  ...initialState,
  setField: (field, value) => set({ [field]: value }),
  toggleRoutineDay: (dayId) =>
    set((state) => ({
      routineDays: state.routineDays.includes(dayId)
        ? state.routineDays.filter((d) => d !== dayId)
        : [...state.routineDays, dayId],
    })),
  resetWizard: () => set(initialState),
}));
