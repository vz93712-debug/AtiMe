import { useMemo, useRef } from "react";
import type { ScrollViewInstance } from "react-native";

import type { HabitFormField } from "../model/form";

const MARGIN = 16;

/** Прокрутка формы к секции поля с ошибкой: секции сообщают свой y. */
export function useScrollToField() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const positions = useRef<Partial<Record<HabitFormField, number>>>({});
  const handlers = useMemo(
    () => ({
      remember(field: HabitFormField, y: number) {
        positions.current[field] = y;
      },
      show(field: HabitFormField) {
        const y = positions.current[field];
        if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, y - MARGIN), animated: true });
      },
    }),
    [],
  );
  return { scrollRef, ...handlers };
}
