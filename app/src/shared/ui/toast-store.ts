// Тосты — эфемерное состояние интерфейса, поэтому Zustand (FE-8).
// Одновременно виден один тост: новый заменяет старый.
import { create } from "zustand";

export const TOAST_DURATION_MS = 4000;
/** FR-TSK-04: «Отменить» доступно 5 секунд. */
export const UNDO_TOAST_DURATION_MS = 5000;

export type ToastInput = {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
};

export type ToastItem = Omit<ToastInput, "durationMs"> & { id: number; durationMs: number };

type ToastState = {
  current: ToastItem | null;
  /** Высота нижней панели (вкладок): тост встаёт над ней, а не поверх. */
  bottomOffset: number;
  setBottomOffset: (px: number) => void;
  show: (input: ToastInput) => number;
  /** Без id скрывает любой тост, с id — только этот. */
  hide: (id?: number) => void;
};

let lastId = 0;

export const useToastStore = create<ToastState>((set, get) => ({
  current: null,
  bottomOffset: 0,
  setBottomOffset: (px) => set({ bottomOffset: px }),
  show: ({ durationMs, ...rest }) => {
    lastId += 1;
    const fallback = rest.onAction ? UNDO_TOAST_DURATION_MS : TOAST_DURATION_MS;
    set({ current: { ...rest, id: lastId, durationMs: durationMs ?? fallback } });
    return lastId;
  },
  hide: (id) => {
    const current = get().current;
    if (current && (id === undefined || current.id === id)) set({ current: null });
  },
}));

export const showToast = (input: ToastInput) => useToastStore.getState().show(input);
export const hideToast = (id?: number) => useToastStore.getState().hide(id);
