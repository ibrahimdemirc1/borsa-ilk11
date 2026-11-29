import { isFormation } from "./formations";
import { TICKER_SET } from "./tickers";

export type LineupInput = { formation: string; tickers: string[] };

/** Kadroyu doğrular; hata varsa Türkçe mesaj döndürür. */
export function validateLineup(body: unknown): { ok: true; value: LineupInput } | { ok: false; error: string } {
  const b = body as Partial<LineupInput> | null;
  if (!b || !isFormation(b.formation)) return { ok: false, error: "Geçersiz diziliş." };
  if (!Array.isArray(b.tickers) || b.tickers.length !== 11) return { ok: false, error: "11 hisse seçmelisin." };
  const tickers = b.tickers.map((t) => String(t).trim().toUpperCase());
  const bad = tickers.filter((t) => !TICKER_SET.has(t));
  if (bad.length) return { ok: false, error: `Tanınmayan hisse kodu: ${bad.join(", ")}` };
  if (new Set(tickers).size !== 11) return { ok: false, error: "Aynı hisseyi iki kez seçemezsin." };
  return { ok: true, value: { formation: b.formation, tickers } };
}

export const USERNAME_RE = /^[A-Za-z0-9_]{1,15}$/;
