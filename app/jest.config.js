module.exports = {
  projects: [
    {
      displayName: "app",
      preset: "jest-expo",
      roots: ["<rootDir>/src"],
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
