module.exports = {
    env: {
        node: true,
        es2021: true,
        jest: true,
    },
    extends: ["eslint:recommended"],
    parserOptions: {
        ecmaVersion: 2022,
        sourceType: "module",
    },
    rules: {
        // Error rules
        "no-console": "warn",
        "no-debugger": "error",
        "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
        "no-var": "error",
        "prefer-const": "error",

        // Code style
        indent: ["error", 2],
        quotes: ["error", "single"],
        semi: ["error", "always"],
        "comma-dangle": ["error", "never"],
        "object-curly-spacing": ["error", "always"],
        "array-bracket-spacing": ["error", "never"],
        "space-before-function-paren": ["error", "never"],
        "keyword-spacing": "error",
        "space-infix-ops": "error",
        "eol-last": "error",
        "no-trailing-spaces": "error",

        // Best practices
        eqeqeq: "error",
        "no-eval": "error",
        "no-implied-eval": "error",
        "no-new-func": "error",
        "no-return-assign": "error",
        "no-self-compare": "error",
        "no-sequences": "error",
        "no-throw-literal": "error",
        "no-unmodified-loop-condition": "error",
        "no-useless-call": "error",
        "no-useless-concat": "error",
        "no-useless-return": "error",
        "prefer-promise-reject-errors": "error",
        radix: "error",
        "wrap-iife": "error",
        yoda: "error",

        // Node.js specific
        "no-process-exit": "error",
        "no-path-concat": "error",
        "no-new-require": "error",
        "no-mixed-requires": "error",
        "handle-callback-err": "error",
        "no-buffer-constructor": "error",
        "no-new-require": "error",
        "no-path-concat": "error",
        "no-process-env": "off",
        "no-process-exit": "error",
        "no-restricted-modules": "off",
        "no-sync": "warn",
    },
    overrides: [
        {
            files: ["**/*.test.js", "**/tests/**/*.js"],
            env: {
                jest: true,
            },
            rules: {
                "no-console": "off",
            },
        },
    ],
};
