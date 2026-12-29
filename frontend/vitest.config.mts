import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    // @testing-library/react's automatic cleanup-after-each-test hook relies
    // on finding a global `afterEach`, which only exists when globals are
    // enabled. Without this, DOM from one test leaks into the next.
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    css: false,
  },
});
