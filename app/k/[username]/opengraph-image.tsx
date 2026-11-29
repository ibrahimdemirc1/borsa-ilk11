// X / sosyal medya kartı: tweet'teki bağlantı bu görseli gösterir.
import { renderCard, CARD_W, CARD_H } from "@/lib/card";
import { portfolioByUsername } from "@/lib/db";

export const size = { width: CARD_W, height: CARD_H };
export const contentType = "image/png";
export const alt = "Borsa İlk 11 kadrosu";

export default async function OG({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const p = await portfolioByUsername(username);
  return renderCard(
    p ? { username: p.display_username, formation: p.formation, tickers: p.tickers }
      : { username: "BORSA", formation: "4-2-3-1", tickers: Array(11).fill("") },
  );
}
