// .env içindeki VITE_NEON_AUTH_URL değerini .env.example'a yazar.
// .env.example Vite'ın istemciye gömülebilir değişkenleri için kullanılır.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const envRaw = readFileSync(join(root, ".env"), "utf8");
const match = envRaw.match(/^NEON_AUTH_BASE_URL=(.*)$/m);
if (!match) {
  console.error("NEON_AUTH_BASE_URL .env içinde bulunamadı");
  process.exit(1);
}
const authUrl = match[1].trim().replace(/^["']|["']$/g, "");

// .env içine VITE_ alias'ını ekle
let envContent = envRaw;
if (!/^VITE_NEON_AUTH_URL=/m.test(envContent)) {
  envContent += `\nVITE_NEON_AUTH_URL=${authUrl}\n`;
  writeFileSync(join(root, ".env"), envContent);
  console.log(".env -> VITE_NEON_AUTH_URL eklendi");
}

// .env.example
const examplePath = join(root, ".env.example");
let example = existsSync(examplePath)
  ? readFileSync(examplePath, "utf8")
  : "";

const lines = [
  "# Neon Managed Auth (istemci tarafı)",
  `VITE_NEON_AUTH_URL=${authUrl}`,
  "",
  "# Neon backend API'leri (istemci tarafı)",
  "VITE_GAME_API_URL=https://br-restless-meadow-bh6zjg1p-gameapi.compute.c-10.eu-central-1.aws.neon.tech",
  "VITE_AI_API_URL=https://br-restless-meadow-bh6zjg1p-aiproxy.compute.c-10.eu-central-1.aws.neon.tech",
];

if (!/^VITE_NEON_AUTH_URL=/m.test(example)) {
  example = example.replace(/\s*$/, "\n") + lines.join("\n") + "\n";
  writeFileSync(examplePath, example);
  console.log(".env.example -> VITE_ değişkenleri eklendi");
}

console.log("VITE_NEON_AUTH_URL:", authUrl);
