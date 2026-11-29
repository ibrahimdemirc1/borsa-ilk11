// Getiri hesabı: al-tut. Her hisse kayıt kapanışındaki fiyattan alınmış sayılır,
// portföy getirisi = Σ (mevki ağırlığı × hisse getirisi).
import { db, type Portfolio } from "./db";
import { weightsOf } from "./formations";
import { BASELINE_DATE, istDate, monthEnd } from "./season";

type PricePoint = { day: string; close: number };

/** Her hisse için verilen güne kadarki son kapanış */
export async function closesAsOf(tickers: string[], day: string): Promise<Map<string, PricePoint>> {
  if (!tickers.length) return new Map();
  const rows = await db()<{ ticker: string; day: Date | string; close: number }[]>`
    select distinct on (ticker) ticker, day, close from prices
    where ticker = any(${tickers}) and day <= ${day}
    order by ticker, day desc`;
  return new Map(rows.map((r) => [r.ticker, { day: typeof r.day === "string" ? r.day.slice(0, 10) : istDate(r.day), close: r.close }]));
}

export type Scored = {
  p: Portfolio;
  total: number;
  perTicker: (number | null)[];
};

export function score(p: Portfolio, base: Map<string, PricePoint>, cur: Map<string, PricePoint>): Scored {
  const w = weightsOf(p.formation);
  let total = 0;
  const perTicker = p.tickers.map((t, i) => {
    const b = base.get(t), c = cur.get(t);
    if (!b || !c) return null; // fiyatı yoksa getirisi 0 sayılır
    const r = c.close / b.close - 1;
    total += w[i] * r;
    return r;
  });
  return { p, total, perTicker };
}

/** Bir ay sonu (ya da bugün) için sıralama */
export async function standings(asOfDay: string): Promise<{ rows: Scored[]; priceDay: string | null }> {
  const ps = await db()<Portfolio[]>`select * from portfolios`;
  const tickers = [...new Set(ps.flatMap((p) => p.tickers))];
  const [base, cur] = await Promise.all([closesAsOf(tickers, BASELINE_DATE), closesAsOf(tickers, asOfDay)]);
  const priceDay = [...cur.values()].map((x) => x.day).sort().at(-1) ?? null;
  const rows = ps.map((p) => score(p, base, cur)).sort((a, b) => b.total - a.total || a.p.created_at.getTime() - b.p.created_at.getTime());
  return { rows, priceDay };
}

/** Ay için hesap günü: ay sonu ya da (ay bitmediyse) bugün */
export function asOfForMonth(ym: string, now = new Date()): string {
  const end = monthEnd(ym), today = istDate(now);
  return end < today ? end : today;
}

export async function portfolioReturn(p: Portfolio, asOfDay: string): Promise<Scored> {
  const [base, cur] = await Promise.all([closesAsOf(p.tickers, BASELINE_DATE), closesAsOf(p.tickers, asOfDay)]);
  return score(p, base, cur);
}

export const pct = (x: number) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1).replace(".", ",")}%`;
