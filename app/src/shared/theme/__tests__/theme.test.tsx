import { Text } from "react-native";
import * as ReactNative from "react-native";
import { render, screen } from "@testing-library/react-native";

import {
  FALLBACK_SCHEME,
  ThemeProvider,
  darkTheme,
  lightTheme,
  resolveScheme,
  useTheme,
  type ThemePreference,
} from "..";

describe("resolveScheme", () => {
  test.each([
    ["system", "light", "light"],
    ["system", "dark", "dark"],
    ["light", "dark", "light"],
    ["dark", "light", "dark"],
  ] as const)("%s при системной %s → %s", (pref, system, expected) => {
    expect(resolveScheme(pref, system)).toBe(expected);
  });

  test.each([null, undefined, "unspecified"])("system без подсказки (%s) → запасная", (system) => {
    expect(resolveScheme("system", system)).toBe(FALLBACK_SCHEME);
  });
});

function SchemeProbe() {
  const theme = useTheme();
  return <Text testID="probe">{`${theme.scheme} ${theme.colors.background}`}</Text>;
}

async function renderWith(preference: ThemePreference | undefined, system: "light" | "dark") {
  jest.spyOn(ReactNative, "useColorScheme").mockReturnValue(system);
  await render(
    <ThemeProvider preference={preference}>
      <SchemeProbe />
    </ThemeProvider>,
  );
  return screen.getByTestId("probe");
}

afterEach(() => jest.restoreAllMocks());

describe("ThemeProvider", () => {
  test("по умолчанию следует за системой", async () => {
    expect(await renderWith(undefined, "light")).toHaveTextContent(
      `light ${lightTheme.colors.background}`,
    );
  });

  test("выбор пользователя важнее системы", async () => {
    expect(await renderWith("dark", "light")).toHaveTextContent(
      `dark ${darkTheme.colors.background}`,
    );
  });

  test("вложенный провайдер переопределяет внешний", async () => {
    jest.spyOn(ReactNative, "useColorScheme").mockReturnValue("dark");
    await render(
      <ThemeProvider>
        <ThemeProvider preference="light">
          <SchemeProbe />
        </ThemeProvider>
      </ThemeProvider>,
    );
    expect(screen.getByTestId("probe")).toHaveTextContent(/^light/);
  });
});
