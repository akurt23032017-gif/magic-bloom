// client.ts'in eksik kalan kismini ekler
import { readFileSync, writeFileSync } from "node:fs";

const p = "src/api/client.ts";
const lines = readFileSync(p, "utf8").split("\n");

const body = `
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payloadStr = trimmed.slice(5).trim();
      if (!payloadStr || payloadStr === "[DONE]") continue;
      try {
        const evt = JSON.parse(payloadStr);
        if (evt.type === "text-delta" && typeof evt.delta === "string") {
          full += evt.delta;
          onDelta?.(evt.delta);
        }
      } catch {
        // parse edilemeyen satirlari yoksay
      }
    }
  }

  return full;
}

/** Backend erisilebilir mi? */
export async function isBackendOnline(): Promise<boolean> {
  try {
    const res = await fetch(\`\${GAME_API_BASE}/health\`, {
      method: "GET",
      signal: AbortSignal.timeout(4000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
`;

writeFileSync(p, lines.join("\n") + body);
console.log("client.ts tamamlandi");
