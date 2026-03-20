import { create } from "zustand";

export interface DraftTask {
  id: string;
  title: string;
}

export interface DraftStage {
  id: string;
  title: string;
  tasks: DraftTask[];
}

interface GoalWizardState {
  title: string;
  deadline: Date | null;
  assigneeIds: string[]; // <--- МАССИВ ВЫБРАННЫХ ДРУЗЕЙ
  stages: DraftStage[];
}

interface GoalWizardActions {
  setField: <K extends keyof GoalWizardState>(field: K, value: GoalWizardState[K]) => void;
  toggleAssignee: (userId: string) => void; // <--- ЭКШЕН ДОБАВЛЕНИЯ/УДАЛЕНИЯ
  addStage: (title: string) => void;
  addTaskToStage: (stageId: string, taskTitle: string) => void;
  removeStage: (stageId: string) => void;
  removeTask: (stageId: string, taskId: string) => void;
  updateStageTitle: (stageId: string, newTitle: string) => void;
  updateTaskTitle: (stageId: string, taskId: string, newTitle: string) => void;
  resetWizard: () => void;
}

const initialState: GoalWizardState = {
  title: "",
  deadline: null,
  assigneeIds: [],
  stages: [],
};

export const useGoalWizardStore = create<GoalWizardState & GoalWizardActions>((set) => ({
  ...initialState,

  setField: (field, value) => set({ [field]: value }),

  toggleAssignee: (userId) =>
    set((state) => ({
      assigneeIds: state.assigneeIds.includes(userId)
        ? state.assigneeIds.filter((id) => id !== userId)
        : [...state.assigneeIds, userId],
    })),

  addStage: (title) =>
    set((state) => ({
      stages: [...state.stages, { id: `stage_${Date.now()}`, title, tasks: [] }],
    })),

  addTaskToStage: (stageId, taskTitle) =>
    set((state) => ({
      stages: state.stages.map((stage) =>
        stage.id === stageId
          ? { ...stage, tasks: [...stage.tasks, { id: `task_${Date.now()}`, title: taskTitle }] }
          : stage
      ),
    })),

  removeStage: (stageId) =>
    set((state) => ({ stages: state.stages.filter((s) => s.id !== stageId) })),

  removeTask: (stageId, taskId) =>
    set((state) => ({
      stages: state.stages.map((stage) =>
        stage.id === stageId ? { ...stage, tasks: stage.tasks.filter((t) => t.id !== taskId) } : stage
      ),
    })),

  updateStageTitle: (stageId, newTitle) =>
    set((state) => ({
      stages: state.stages.map((stage) => (stage.id === stageId ? { ...stage, title: newTitle } : stage)),
    })),

  updateTaskTitle: (stageId, taskId, newTitle) =>
    set((state) => ({
      stages: state.stages.map((stage) =>
        stage.id === stageId
          ? { ...stage, tasks: stage.tasks.map((task) => (task.id === taskId ? { ...task, title: newTitle } : task)) }
          : stage
      ),
    })),

  resetWizard: () => set(initialState),
}));
