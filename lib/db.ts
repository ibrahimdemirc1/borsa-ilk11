// Veritabanı erişimi.
// - Cloudflare'de (ve uzak veritabanlarında): Neon HTTP sürücüsü. Her sorgu tek bir HTTP isteğidir, bağlantı yönetimi gerekmez.
// - Yerelde (localhost): postgres.js ile PGlite'a bağlanır.
import { neon } from "@neondatabase/serverless";

type Pg = { unsafe: (q: string, p: unknown[]) => Promise<unknown[]> };
const g = globalThis as unknown as { __pg?: Pg };

export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL tanımlı değil");
  if (/localhost|127\.0\.0\.1/.test(url)) {
    const { default: postgres } = await import("postgres");
    // Cloudflare çalışma ortamı bağlantıların istekler arasında paylaşılmasına izin vermez: her sorguda yeni bağlantı
    if (typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers") {
      const pg = postgres(url, { ssl: false, max: 1, prepare: false });
      try { return (await pg.unsafe(text, params as never[])) as unknown as T[]; } finally { await pg.end(); }
    }
    g.__pg ??= postgres(url, { ssl: false, max: 1, prepare: false }) as unknown as Pg;
    return (await g.__pg.unsafe(text, params)) as T[];
  }
  return (await neon(url).query(text, params)) as T[];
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
};

export type Standing = {
  ym: string;
  portfolio_id: number;
  as_of: string;
  total: number;
  month_change: number;
  rank: number;
  per_ticker: (number | null)[];
};

const PCOLS = "id, x_user_id, username, display_username, name, avatar_url, formation, tickers";

export async function portfolioByUsername(username: string): Promise<Portfolio | null> {
  const rows = await q<Portfolio>(`select ${PCOLS} from portfolios where username = $1 limit 1`, [username.toLowerCase()]);
  return rows[0] ?? null;
}

export async function portfolioByXId(xid: string): Promise<Portfolio | null> {
  const rows = await q<Portfolio>(`select ${PCOLS} from portfolios where x_user_id = $1 limit 1`, [xid]);
  return rows[0] ?? null;
}

export async function portfolioCount(): Promise<number> {
  const [r] = await q<{ n: number }>("select count(*)::int as n from portfolios");
  return r.n;
}

/** Portföyün hesaplanmış en son sıralama kaydı (GitHub Actions betiği yazar) */
export async function latestStanding(portfolioId: number): Promise<Standing | null> {
  const rows = await q<Standing>(
    "select ym, portfolio_id, as_of::text as as_of, total, month_change, rank, per_ticker from standings where portfolio_id = $1 order by ym desc limit 1",
    [portfolioId],
  );
  return rows[0] ?? null;
}
