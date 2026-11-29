// BIST kapanış fiyatları. Kaynak: Yahoo Finance (THYAO → THYAO.IS), temettü ve bedelsize göre düzeltilmiş kapanış.
// Düzeltilmiş seriler geriye dönük değişebildiği için her çalışmada sezonun tamamı yeniden yazılır.
import { db } from "./db";
import { BASELINE_DATE, istDate } from "./season";

type Bar = { ticker: string; day: string; close: number };

export async function fetchYahoo(ticker: string, fromDay: string): Promise<Bar[]> {
  const p1 = Math.floor(new Date(fromDay + "T00:00:00Z").getTime() / 1000);
  const p2 = Math.floor(Date.now() / 1000) + 86400;
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}.IS?period1=${p1}&period2=${p2}&interval=1d&events=div%2Csplit`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, cache: "no-store" });
  if (!res.ok) throw new Error(`${ticker}: HTTP ${res.status}`);
  const j = await res.json();
  const r = j?.chart?.result?.[0];
  const ts: number[] = r?.timestamp ?? [];
  const adj: (number | null)[] = r?.indicators?.adjclose?.[0]?.adjclose ?? r?.indicators?.quote?.[0]?.close ?? [];
  const out: Bar[] = [];
  ts.forEach((t, i) => {
    const c = adj[i];
    if (c != null && Number.isFinite(c) && c > 0) out.push({ ticker, day: istDate(new Date(t * 1000)), close: c });
  });
  if (!out.length) throw new Error(`${ticker}: veri yok`);
  return out;
}

/** Portföylerde geçen tüm hisselerin fiyatlarını günceller. */
export async function updatePrices(): Promise<{ tickers: number; rows: number; failed: string[] }> {
  const sql = db();
  const used = await sql<{ t: string }[]>`select distinct unnest(tickers) as t from portfolios order by 1`;
  const tickers = used.map((r) => r.t);
  // Başlangıç gününden 10 gün öncesinden itibaren (tatil/hafta sonu payı)
  const from = new Date(new Date(BASELINE_DATE + "T00:00:00Z").getTime() - 10 * 86400_000).toISOString().slice(0, 10);
  const failed: string[] = [];
  let rows = 0;
  const queue = [...tickers];
  async function worker() {
    for (let t = queue.shift(); t; t = queue.shift()) {
      try {
        const bars = await fetchYahoo(t, from);
        for (let i = 0; i < bars.length; i += 500) {
          const chunk = bars.slice(i, i + 500);
          await sql`insert into prices ${sql(chunk, "ticker", "day", "close")}
                    on conflict (ticker, day) do update set close = excluded.close`;
        }
        rows += bars.length;
      } catch (e) {
        console.error(e);
        failed.push(t);
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  await sql`insert into price_runs (tickers, failed) values (${tickers.length}, ${failed})`;
  return { tickers: tickers.length, rows, failed };
}
