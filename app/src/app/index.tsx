// Стартовый адрес ведёт на «Сегодня». Онбординг (R8) встанет перед ним.
import { Redirect } from "expo-router";

export default function Index() {
  return <Redirect href="/today" />;
}
