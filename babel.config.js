module.exports = function (api) {
  api.cache(true);
  return {
    // С SDK 58 пресет сам подключает декораторы (нужны моделям WatermelonDB)
    // и плагин worklets для Reanimated 4. Отдельный
    // @babel/plugin-proposal-decorators ломает поля моделей с `!`.
    presets: [["babel-preset-expo", { decorators: { legacy: true } }]],
  };
};
