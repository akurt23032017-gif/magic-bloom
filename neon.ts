import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  aiGateway: true,
  auth: true,
  functions: {
    aiproxy: {
      name: "AI Chat Proxy",
      source: "src/functions/ai-proxy.ts",
      env: {
        // Gizli anahtar: yalnızca sunucu tarafında yaşar, tarayıcıya sızmaz.
        AI_GATEWAY_SECRET: {
          value: process.env.AI_GATEWAY_SECRET,
          required: true,
        },
      },
    },
    gameapi: {
      name: "Game Data API",
      source: "src/functions/game-api.ts",
      env: {
        // Token imzalama için aynı anahtar (token burada üretilir)
        AI_GATEWAY_SECRET: {
          value: process.env.AI_GATEWAY_SECRET,
          required: true,
        },
      },
    },
  },
});