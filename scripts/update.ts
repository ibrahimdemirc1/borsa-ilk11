// Günlük güncelleme (GitHub Actions her iş günü 18:45'te çalıştırır; elle: `npm run update`).
// 1) Portföylerdeki hisselerin düzeltilmiş kapanışlarını Yahoo Finance'ten çeker (THYAO → THYAO.IS)
// 2) Her ay için sıralamayı hesaplayıp `standings` tablosuna yazar. Site yalnızca bu hazır tabloyu okur.
//
// Getiri kuralı: al-tut. Her hisse kayıt kapanış günündeki fiyattan alınmış sayılır;
// portföy getirisi = Σ (mevki ağırlığı × hisse getirisi). Fiyatı olmayan hissenin getirisi 0 sayılır.
import { existsSync } from "node:fs";

for (const f of [".env.development.local", ".env.local"]) if (existsSync(f)) process.loadEnvFile(f);
const { default: postgres } = await import("postgres");
const { season, seasonMonths, monthEnd, istDate, phase } = await import("../lib/season.ts");
const { weightsOf } = await import("../lib/formations.ts");

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL yok");
const local = /localhost|127\.0\.0\.1/.test(url);
const sql = postgres(url, { ssl: local ? false : "require", max: 4, prepare: false });

const S = season();
const ph = phase();
console.log(`Sezon ${S.name} · durum: ${ph} · başlangıç günü: ${S.baselineDate}`);
if (ph === "soon" || ph === "open") {
  console.log("Kayıt dönemi bitmedi; hesaplanacak bir şey yok.");
  await sql.end();
  process.exit(0);
}

// ---------- 1) Fiyatlar ----------
type Bar = { day: string; close: number };
async function fetchYahoo(ticker: string, fromDay: string): Promise<Bar[]> {
  const p1 = Math.floor(new Date(fromDay + "T00:00:00Z").getTime() / 1000);
  const p2 = Math.floor(Date.now() / 1000) + 86400;
  const res = await fetch(
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}.IS?period1=${p1}&period2=${p2}&interval=1d&events=div%2Csplit`,
    { headers: { "User-Agent": "Mozilla/5.0" } },
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const j = await res.json();
  const r = j?.chart?.result?.[0];
  const ts: number[] = r?.timestamp ?? [];
  const adj: (number | null)[] = r?.indicators?.adjclose?.[0]?.adjclose ?? r?.indicators?.quote?.[0]?.close ?? [];
  const out: Bar[] = [];
  ts.forEach((t, i) => {
    const c = adj[i];
    if (c != null && Number.isFinite(c) && c > 0) out.push({ day: istDate(new Date(t * 1000)), close: c });
  });
  if (!out.length) throw new Error("veri yok");
  return out;
}

const used = (await sql<{ t: string }[]>`select distinct unnest(tickers) as t from portfolios order by 1`).map((r) => r.t);
const from = new Date(new Date(S.baselineDate + "T00:00:00Z").getTime() - 10 * 86400_000).toISOString().slice(0, 10);
const failed: string[] = [];
const queue = [...used];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let t = queue.shift(); t; t = queue.shift()) {
      try {
        const bars = await fetchYahoo(t, from);
        // Düzeltilmiş seriler geriye dönük değişebildiği için tüm sezon yeniden yazılır
        await sql`insert into prices (ticker, day, close)
          select ${t}, d, c from unnest(${bars.map((b) => b.day)}::date[], ${bars.map((b) => b.close)}::float8[]) as x(d, c)
          on conflict (ticker, day) do update set close = excluded.close`;
      } catch (e) {
        failed.push(t);
        console.error(`✗ ${t}: ${(e as Error).message}`);
      }
    }
  }),
);
await sql`insert into price_runs (tickers, failed) values (${used.length}, ${failed})`;
console.log(`Fiyatlar: ${used.length - failed.length}/${used.length} hisse güncellendi${failed.length ? ` (başarısız: ${failed.join(", ")})` : ""}`);

// ---------- 2) Aylık sıralama ----------
type P = { id: number; formation: string; tickers: string[]; created_at: Date };
const portfolios = await sql<P[]>`select id, formation, tickers, created_at from portfolios`;

async function closesAsOf(day: string) {
  const rows = await sql<{ ticker: string; day: string; close: number }[]>`
    select distinct on (ticker) ticker, day::text as day, close from prices
    where ticker = any(${used}) and day <= ${day} order by ticker, day desc`;
  return new Map(rows.map((r) => [r.ticker, r]));
}

const base = await closesAsOf(S.baselineDate);
const today = istDate(new Date());
let prev = new Map<number, number>();

for (const ym of seasonMonths()) {
  const asOfTarget = monthEnd(ym) < today ? monthEnd(ym) : today;
  const cur = await closesAsOf(asOfTarget);
  const asOf = [...cur.values()].map((r) => r.day).sort().at(-1) ?? asOfTarget;

  const scored = portfolios.map((p) => {
    const w = weightsOf(p.formation);
    let total = 0;
    const per = p.tickers.map((t, i) => {
      const b = base.get(t), c = cur.get(t);
      if (!b || !c) return null;
      const r = c.close / b.close - 1;
      total += w[i] * r;
      return r;
    });
    return { p, total, per };
  });
  // Eşitlikte önce kaydolan önde
  scored.sort((a, b) => b.total - a.total || a.p.created_at.getTime() - b.p.created_at.getTime());

  const rows = scored.map((s, i) => ({
    ym,
    portfolio_id: s.p.id,
    as_of: asOf,
    total: s.total,
    month_change: s.total - (prev.get(s.p.id) ?? 0),
    rank: i + 1,
    per_ticker: s.per,
  }));
  await sql.begin(async (tx) => {
    await tx`delete from standings where ym = ${ym}`;
    for (let i = 0; i < rows.length; i += 1000) {
      await tx`insert into standings ${tx(rows.slice(i, i + 1000), "ym", "portfolio_id", "as_of", "total", "month_change", "rank", "per_ticker")}`;
    }
  });
  prev = new Map(scored.map((s) => [s.p.id, s.total]));
  const top = scored[0];
  console.log(`${ym}: ${rows.length} kadro, fiyat günü ${asOf}${top ? `, lider #${top.p.id} ${(top.total * 100).toFixed(2)}%` : ""}`);
}

await sql.end();
