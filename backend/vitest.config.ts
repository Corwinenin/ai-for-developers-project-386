import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tsp-output/server/tests/**/*.test.ts'],
    environment: 'node',
  },
})
