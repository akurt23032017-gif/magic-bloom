import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  aiGateway: true,
  functions: {
    aiproxy: {
      name: "AI Chat Proxy",
      source: "src/functions/ai-proxy.ts",
    },
    gameapi: {
      name: "Game Data API",
      source: "src/functions/game-api.ts",
    },
  },
});