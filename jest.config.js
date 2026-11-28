/** @type {import('jest').Config} */
module.exports = { preset: "ts-jest", testEnvironment: "node", setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"], testMatch: ["**/__tests__/**/*.test.ts"], moduleNameMapper: { "^@/(.*)$": "<rootDir>/src/$1" }, transform: { "^.+\\.tsx?$": ["ts-jest", { tsconfig: { jsx: "react-jsx", esModuleInterop: true, strict: true, resolveJsonModule: true } }] } };
