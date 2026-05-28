import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Run in Node environment (service-worker code uses fetch which vitest can mock globally)
    environment: "node",
    // Include all test files
    include: ["tests/**/*.test.ts"],
  },
});
