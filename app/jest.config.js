module.exports = {
  projects: [
    {
      displayName: "app",
      preset: "jest-expo",
      roots: ["<rootDir>/src"],
      setupFiles: ["<rootDir>/jest.setup-engine.js"],
    },
    {
      displayName: "tooling",
      testEnvironment: "node",
      roots: ["<rootDir>/tools", "<rootDir>/plugins"],
      testMatch: ["**/*.test.js"],
      testPathIgnorePatterns: ["/fixtures/"],
    },
  ],
};
