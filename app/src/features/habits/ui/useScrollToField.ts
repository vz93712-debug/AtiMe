import { useMemo, useRef } from "react";
import type { ScrollViewInstance } from "react-native";

import type { HabitFormField } from "../model/form";

const MARGIN = 16;
/** Сколько ждать роста контента после показа ошибок. */
const SETTLE_MS = 500;

/**
 * Прокрутка формы к секции поля с ошибкой: секции сообщают свой y.
 * Тексты ошибок появляются в том же нажатии и удлиняют форму, а прокрутка,
 * запрошенная до их отрисовки, упирается в старый нижний край. Поэтому после
 * роста контента (onContentSizeChange) прокрутка повторяется.
 */
export function useScrollToField() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const positions = useRef<Partial<Record<HabitFormField, number>>>({});
  const pending = useRef<HabitFormField | null>(null);
  const handlers = useMemo(() => {
    const scrollTo = (field: HabitFormField) => {
      const y = positions.current[field];
      if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, y - MARGIN), animated: true });
    };
    return {
      remember(field: HabitFormField, y: number) {
        positions.current[field] = y;
      },
      show(field: HabitFormField) {
        scrollTo(field);
        pending.current = field;
        setTimeout(() => {
          if (pending.current === field) pending.current = null;
        }, SETTLE_MS);
      },
      /** Для ScrollView.onContentSizeChange. */
      onContentSizeChange() {
        const field = pending.current;
        if (field === null) return;
        pending.current = null;
        // Кадр спустя секции уже сообщили новые y
        requestAnimationFrame(() => scrollTo(field));
      },
    };
  }, []);
  return { scrollRef, ...handlers };
}
