// Sezon takvimi ortam değişkenlerinden gelir. Tüm tarihler Türkiye saatiyle yazılmalı (ör. 2027-01-01T00:00:00+03:00).
// Not: Cloudflare'de değişkenler ilk istekte yüklendiği için değerler her çağrıda okunur (modül seviyesinde sabit yok).

export type Phase = "soon" | "open" | "running" | "finished";

const env = (name: string, fallback: string) => process.env[name] || fallback;

export function season() {
  const entryClose = new Date(env("ENTRY_CLOSE", "2026-12-30T23:59:59+03:00"));
  return {
    name: env("SEASON_NAME", "2027"),
    entryOpen: new Date(env("ENTRY_OPEN", "2026-12-20T00:00:00+03:00")),
    entryClose,
    /** Sezonun son günü (bu güne kadarki son kapanış yıl sonu sonucudur) */
    end: env("SEASON_END", "2027-12-31"),
    /** Başlangıç fiyatı: kayıt kapanış günü (veya öncesindeki) son kapanış */
    baselineDate: istDate(entryClose),
    minAccountAgeDays: Number(env("MIN_ACCOUNT_AGE_DAYS", "30")),
  };
}

/** Date → Türkiye takvim günü (YYYY-MM-DD) */
export function istDate(d: Date): string {
  return new Date(d.getTime() + 3 * 3600_000).toISOString().slice(0, 10);
}

export function phase(now = new Date()): Phase {
  const s = season();
  if (now < s.entryOpen) return "soon";
  if (now <= s.entryClose) return "open";
  if (istDate(now) <= s.end) return "running";
  return "finished";
}

const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
export const monthName = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;

/** Kayıt kapanışından sonraki her ay (YYYY-MM) — bugüne ve sezon sonuna kadar */
export function seasonMonths(now = new Date()): string[] {
  const s = season();
  const last = [istDate(now), s.end].sort()[0].slice(0, 7);
  const out: string[] = [];
  let [y, m] = s.baselineDate.slice(0, 7).split("-").map(Number);
  if (++m > 12) { m = 1; y++; }
  while (true) {
    const ym = `${y}-${String(m).padStart(2, "0")}`;
    if (ym > last) break;
    out.push(ym);
    if (++m > 12) { m = 1; y++; }
  }
  return out;
}

/** Ayın son günü (YYYY-MM-DD) */
export function monthEnd(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}

export const pct = (x: number) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1).replace(".", ",")}%`;
