// Yerel geliştirme için Postgres uyumlu veritabanı (PGlite). Kurulum gerektirmez.
// npm run db:local  → postgres://postgres@127.0.0.1:5433/postgres
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const db = await PGlite.create("./.localdb");
const server = new PGLiteSocketServer({ db, port: 5433, host: "127.0.0.1", maxConnections: 20 });
await server.start();
console.log("Yerel DB hazır: postgres://postgres@127.0.0.1:5433/postgres");
process.on("SIGINT", async () => { await server.stop(); await db.close(); process.exit(0); });
