import type { Config } from "jest";
import nextJest from "next/jest.js";

const createJestConfig = nextJest({ dir: "./" });

const shared: Config = {
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/src/$1", "^server-only$": "<rootDir>/tests/setup/server-only.ts" },
  setupFiles: ["<rootDir>/tests/setup/env.ts"],
};

// Two projects (docs/TESTING_STRATEGY.md): node for crypto/server/data, jsdom for components.
// Component tests are named *.test.tsx; everything else (*.test.ts) runs in node.
async function config(): Promise<Config> {
  const node = await createJestConfig({
    ...shared,
    displayName: "node",
    testEnvironment: "node",
    testMatch: ["<rootDir>/tests/**/*.test.ts", "<rootDir>/src/**/*.test.ts"],
  })();
  const dom = await createJestConfig({
    ...shared,
    displayName: "jsdom",
    testEnvironment: "jsdom",
    testMatch: ["<rootDir>/tests/**/*.test.tsx", "<rootDir>/src/**/*.test.tsx"],
    setupFilesAfterEnv: ["<rootDir>/tests/setup/dom.ts"],
  })();
  return { projects: [node, dom], testPathIgnorePatterns: ["/node_modules/", "/e2e/", "/.next/"] };
}

export default config;
