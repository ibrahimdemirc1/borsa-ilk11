import postgres from "postgres";

// Geliştirme modunda modüller yeniden yüklense de tek havuz kullanılsın
const g = globalThis as unknown as { __sql?: postgres.Sql };

/** Tek bir bağlantı havuzu. DATABASE_URL: Supabase / Neon / herhangi bir Postgres. */
export function db(): postgres.Sql {
  if (g.__sql) return g.__sql;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL tanımlı değil");
  const local = /localhost|127\.0\.0\.1/.test(url);
  g.__sql = postgres(url, {
    ssl: local ? false : "require",
    prepare: false, // Supabase/Neon pooler ile uyumlu
    max: local ? 1 : 5,
    idle_timeout: 20,
  });
  return g.__sql;
}

export type Portfolio = {
  id: number;
  x_user_id: string;
  username: string;
  display_username: string;
  name: string | null;
  avatar_url: string | null;
  formation: string;
  tickers: string[];
  created_at: Date;
};

export async function portfolioByUsername(username: string): Promise<Portfolio | null> {
  const rows = await db()<Portfolio[]>`select * from portfolios where username = ${username.toLowerCase()} limit 1`;
  return rows[0] ?? null;
}

export async function portfolioByXId(xid: string): Promise<Portfolio | null> {
  const rows = await db()<Portfolio[]>`select * from portfolios where x_user_id = ${xid} limit 1`;
  return rows[0] ?? null;
}
