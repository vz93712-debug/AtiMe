import { useMemo, useRef } from "react";
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from "react-native";

import type { HabitFormField } from "../model/form";
import { scrollTarget } from "./scrollTarget";

/** Сколько ждать роста контента после показа ошибок. */
const SETTLE_MS = 500;

/**
 * Прокрутка формы к секции поля с ошибкой: секции сообщают свой y.
 * Тексты ошибок появляются в том же нажатии и удлиняют форму, поэтому после
 * роста контента (onContentSizeChange) цель пересчитывается и прокрутка повторяется.
 * Секции без ошибок (якорь) тоже сообщают y: к их границам выравнивается прокрутка.
 */
export function useScrollToField() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const positions = useRef<Partial<Record<string, number>>>({});
  const metrics = useRef({ offset: 0, viewport: 0, content: 0 });
  const pending = useRef<HabitFormField | null>(null);
  const handlers = useMemo(() => {
    const scrollTo = (field: HabitFormField) => {
      const top = positions.current[field];
      if (top === undefined) return;
      const sectionTops = Object.values(positions.current).filter((y) => y !== undefined);
      const y = scrollTarget({ top, sectionTops, ...metrics.current });
      if (y !== null) scrollRef.current?.scrollTo({ y, animated: true });
    };
    return {
      remember(section: HabitFormField | "anchor", y: number) {
        positions.current[section] = y;
      },
      show(field: HabitFormField) {
        scrollTo(field);
        pending.current = field;
        setTimeout(() => {
          if (pending.current === field) pending.current = null;
        }, SETTLE_MS);
      },
      /** Свойства для ScrollView формы. */
      scrollProps: {
        scrollEventThrottle: 32,
        onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
          metrics.current.offset = e.nativeEvent.contentOffset.y;
        },
        onLayout(e: LayoutChangeEvent) {
          metrics.current.viewport = e.nativeEvent.layout.height;
        },
        onContentSizeChange(_width: number, height: number) {
          metrics.current.content = height;
          const field = pending.current;
          if (field === null) return;
          pending.current = null;
          // Кадр спустя секции уже сообщили новые y
          requestAnimationFrame(() => scrollTo(field));
        },
      },
    };
  }, []);
  return { scrollRef, ...handlers };
}
