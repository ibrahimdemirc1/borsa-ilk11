// Kadro kaydı: X ile giriş zorunlu, hesap başına 1 hak, yalnızca kayıt döneminde.
// İstek: multipart form — "lineup" (JSON) + "card" (tarayıcıda çizilmiş 1200×630 JPEG).
import { auth } from "@/auth";
import { isValidCardJpeg, saveCard } from "@/lib/cards";
import { q } from "@/lib/db";
import { phase, season } from "@/lib/season";
import { validateLineup } from "@/lib/validate";

export async function POST(req: Request) {
  const session = await auth();
  const u = session?.user;
  if (!u?.xid || !u.username) return Response.json({ error: "Önce X ile giriş yap." }, { status: 401 });
  if (phase() !== "open") return Response.json({ error: "Kayıt dönemi açık değil." }, { status: 403 });

  const minAge = season().minAccountAgeDays;
  if (minAge > 0) {
    const created = u.xCreatedAt ? new Date(u.xCreatedAt) : null;
    const ageDays = created ? (Date.now() - created.getTime()) / 86400_000 : 0;
    if (ageDays < minAge) return Response.json({ error: `X hesabın en az ${minAge} günlük olmalı.` }, { status: 403 });
  }

  const form = await req.formData().catch(() => null);
  let lineup: unknown = null;
  try { lineup = JSON.parse(String(form?.get("lineup") ?? "")); } catch { /* aşağıda hata döner */ }
  const v = validateLineup(lineup);
  if (!v.ok) return Response.json({ error: v.error }, { status: 400 });

  const rows = await q<{ username: string }>(
    `insert into portfolios (x_user_id, username, display_username, name, avatar_url, formation, tickers)
     values ($1, $2, $3, $4, $5, $6, $7)
     on conflict do nothing
     returning username`,
    [u.xid, u.username.toLowerCase(), u.username, u.name ?? null, u.image ?? null, v.value.formation, v.value.tickers],
  );
  if (!rows.length) return Response.json({ error: "Bu hesap kadrosunu zaten kaydetmiş. Herkesin 1 hakkı var." }, { status: 409 });

  // X kartı görseli: kayıt kesinleştikten sonra, yalnızca bir kez yazılır
  const card = form?.get("card");
  if (card instanceof Blob) {
    const buf = await card.arrayBuffer();
    if (isValidCardJpeg(buf)) {
      try { await saveCard(rows[0].username, buf); } catch (e) { console.error("kart kaydedilemedi", e); }
    }
  }
  return Response.json({ username: rows[0].username });
}
