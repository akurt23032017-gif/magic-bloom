// client.ts'in kalan kismini yazdirir (hata ayiklama)
import { readFileSync } from "node:fs";

const c = readFileSync("src/api/client.ts", "utf8");
const lines = c.split("\n");
console.log("Toplam satir:", lines.length);
for (let i = 195; i < lines.length; i++) {
  console.log(`${i + 1}: ${JSON.stringify(lines[i])}`);
}
