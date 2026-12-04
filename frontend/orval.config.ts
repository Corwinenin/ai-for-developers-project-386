import { defineConfig } from 'orval'

export default defineConfig({
  booking: {
    input: '../backend/tsp-output/server/schema/openapi.yaml',
    output: {
      target: './src/api/client.ts',
      client: 'fetch',
      mode: 'single-file',
      mock: false,
      override: {
        fetch: {
          includingResponseOptions: false,
        },
      },
    },
  },
})
