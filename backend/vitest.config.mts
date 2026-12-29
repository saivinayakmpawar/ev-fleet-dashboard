import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: false,
    setupFiles: ["./tests/setup.ts"],
    // Integration tests share one Postgres connection pool and mutate shared
    // tables, so they must run sequentially within a file and across files.
    fileParallelism: false,
    testTimeout: 15000,
    hookTimeout: 15000,
  },
});
