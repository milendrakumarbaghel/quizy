module.exports = {
    testEnvironment: "node",
    clearMocks: true,
    collectCoverageFrom: ["src/**/*.js", "services/**/*.js"],
    coverageDirectory: "coverage",
    testMatch: ["**/tests/**/*.test.js"],
    moduleDirectories: ["node_modules", "src"]
};
