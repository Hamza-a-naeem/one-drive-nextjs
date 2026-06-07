import { config as loadDotenv } from "dotenv";
import { resolve } from "path";

// worker process — next dev loads .env.local on its own, this one does not
loadDotenv({ path: resolve(process.cwd(), ".env.local") });
loadDotenv({ path: resolve(process.cwd(), ".env") });
