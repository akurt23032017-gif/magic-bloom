// .env dosyasındaki değişkenleri process.env'e yükler
import { readFileSync } from "node:fs";

const envRaw = readFileSync(".env", "utf8");
for (const line of envRaw.split("\n")) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) {
    process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
