// Kişisel kadro görseli; sezon başladıysa hisse ve toplam getirileriyle birlikte.
import { renderCard } from "@/lib/card";
import { portfolioByUsername } from "@/lib/db";
import { portfolioReturn } from "@/lib/returns";
import { istDate, monthName, phase, SEASON } from "@/lib/season";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const p = await portfolioByUsername(username);
  if (!p) return new Response("Bulunamadı", { status: 404 });
  const ph = phase();
  if (ph !== "running" && ph !== "finished") {
    return renderCard({ username: p.display_username, formation: p.formation, tickers: p.tickers });
  }
  const asOf = [istDate(new Date()), SEASON.end].sort()[0];
  const s = await portfolioReturn(p, asOf);
  return renderCard({
    username: p.display_username,
    formation: p.formation,
    tickers: p.tickers,
    returns: s.perTicker,
    total: { label: ph === "finished" ? "Sezon sonu" : `${monthName(asOf.slice(0, 7))} itibarıyla`, value: s.total },
  });
}
