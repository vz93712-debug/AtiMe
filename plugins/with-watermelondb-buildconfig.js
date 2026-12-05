// AGP 9 по умолчанию выключил buildConfig у библиотечных модулей, а
// @nozbe/watermelondb 0.28 читает BuildConfig.DEBUG в своём Java-коде,
// поэтому :nozbe_watermelondb не компилируется. Старый флаг
// android.defaults.buildfeatures.buildconfig AGP 9 игнорирует.
// Плагин при prebuild включает buildConfig только для этого модуля.
const { withProjectBuildGradle } = require("expo/config-plugins");

const MARKER = "// atime: watermelondb buildConfig (AGP 9)";

const SNIPPET = `
${MARKER}
subprojects { p ->
  if (p.name == "nozbe_watermelondb") {
    p.plugins.withId("com.android.library") {
      p.android.buildFeatures.buildConfig = true
    }
  }
}
`;

function addBuildConfigSnippet(contents) {
  return contents.includes(MARKER) ? contents : contents + SNIPPET;
}

function withWatermelondbBuildConfig(config) {
  return withProjectBuildGradle(config, (mod) => {
    if (mod.modResults.language !== "groovy") {
      throw new Error(
        "with-watermelondb-buildconfig: ожидался android/build.gradle на Groovy",
      );
    }
    mod.modResults.contents = addBuildConfigSnippet(mod.modResults.contents);
    return mod;
  });
}

module.exports = withWatermelondbBuildConfig;
module.exports.addBuildConfigSnippet = addBuildConfigSnippet;
