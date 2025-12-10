export default {
    // Test environment
    testEnvironment: "node",

    // Setup files
    setupFilesAfterEnv: ["<rootDir>/src/tests/setup.js"],

    // Test file patterns
    testMatch: ["<rootDir>/src/tests/**/*.test.js"],

    // ES Modules support
    moduleNameMapper: {
        "^(\\.{1,2}/.*)\\.js$": "$1",
    },
    transform: {},

    // Coverage configuration
    collectCoverageFrom: [
        "src/**/*.js",
        "!src/server.js",
        "!src/config/**",
        "!src/tests/**",
        "!**/node_modules/**",
    ],

    coverageDirectory: "coverage",
    coverageReporters: ["text", "lcov", "html", "json"],

    // Coverage thresholds
    coverageThreshold: {
        global: {
            branches: 70,
            functions: 70,
            lines: 70,
            statements: 70,
        },
    },

    // Test timeout
    testTimeout: 30000,

    // Clear mocks between tests
    clearMocks: true,

    // Restore mocks between tests
    restoreMocks: true,

    // Verbose output
    verbose: true,

    // Force exit after tests complete
    forceExit: true,

    // Detect open handles
    detectOpenHandles: true,
};
