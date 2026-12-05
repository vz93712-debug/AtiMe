const { addBuildConfigSnippet } = require("../with-watermelondb-buildconfig");

const ROOT_GRADLE = 'apply plugin: "com.facebook.react.rootproject"\n';

describe("with-watermelondb-buildconfig", () => {
  test("включает buildConfig только для модуля WatermelonDB", () => {
    const out = addBuildConfigSnippet(ROOT_GRADLE);
    expect(out.startsWith(ROOT_GRADLE)).toBe(true);
    expect(out).toContain('p.name == "nozbe_watermelondb"');
    expect(out).toContain("p.android.buildFeatures.buildConfig = true");
  });

  test("повторный prebuild не дублирует блок", () => {
    const once = addBuildConfigSnippet(ROOT_GRADLE);
    expect(addBuildConfigSnippet(once)).toBe(once);
  });
});
