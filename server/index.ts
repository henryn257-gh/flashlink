import { createServer } from "node:http";
import { createHash, randomBytes } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createApp } from "./app.js";
import { createGemini } from "./gemini.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const apiKey = process.env.GEMINI_API_KEY;
const port = Number(process.env.PORT) || 8080;

const app = createApp(
  apiKey ? createGemini(apiKey) : null,
  path.join(here, "../dist/client"),
  {
    // Signs the usage cookie; stays the same across restarts.
    secret: createHash("sha256")
      .update(`quota:${apiKey ?? randomBytes(32).toString("hex")}`)
      .digest("hex"),
    freePerDay: Number(process.env.FREE_AI_PER_DAY) || 3,
    promoCodes: (process.env.PROMO_CODES ?? "").split(","),
  }
);

// Older links carry the deck in the path, so allow large request headers.
createServer({ maxHeaderSize: 256 * 1024 }, app).listen(port, () =>
  console.log(`FlashLink listening on ${port}`)
);
