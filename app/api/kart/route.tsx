// Kadro kurarken canlı önizleme görseli: /api/kart?u=kullanici&f=4-2-3-1&t=THYAO,ASELS,...
import { renderCard } from "@/lib/card";
import { isFormation } from "@/lib/formations";
import { TICKER_SET } from "@/lib/tickers";
import { USERNAME_RE } from "@/lib/validate";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const u = (q.get("u") ?? "").replace(/^@/, "");
  const f = q.get("f") ?? "4-2-3-1";
  // Yalnızca listedeki hisse kodları ve geçerli kullanıcı adı yazılabilir (görsel kötüye kullanılmasın)
  const tickers = (q.get("t") ?? "").split(",").slice(0, 11).map((t) => (TICKER_SET.has(t) ? t : ""));
  while (tickers.length < 11) tickers.push("");
  return renderCard({
    username: USERNAME_RE.test(u) ? u : "KADROM",
    formation: isFormation(f) ? f : "4-2-3-1",
    tickers,
  });
}
