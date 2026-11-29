// Şemayı veritabanına uygular: npm run db:migrate
import { readFileSync, existsSync } from "node:fs";
import postgres from "postgres";

for (const f of [".env.development.local", ".env.local"]) if (existsSync(f)) process.loadEnvFile(f);
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL yok (.env.local)");
const local = /localhost|127\.0\.0\.1/.test(url);
const sql = postgres(url, { ssl: local ? false : "require", prepare: false, max: 1 });
await sql.unsafe(readFileSync("db/schema.sql", "utf8"));
console.log("Şema uygulandı ✓");
await sql.end();
