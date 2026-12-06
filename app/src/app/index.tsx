// Старт: пока нет ни одной привычки — онбординг (FR-ONB-01), иначе «Сегодня».
import { Redirect } from "expo-router";

import { useStartRoute } from "../features/onboarding";

export default function Index() {
  const route = useStartRoute();
  return route === null ? null : <Redirect href={route} />;
}
