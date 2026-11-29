// Kadro kaydı: X ile giriş zorunlu, hesap başına 1 hak, yalnızca kayıt döneminde.
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { phase, SEASON } from "@/lib/season";
import { validateLineup } from "@/lib/validate";

export async function POST(req: Request) {
  const session = await auth();
  const u = session?.user;
  if (!u?.xid || !u.username) return Response.json({ error: "Önce X ile giriş yap." }, { status: 401 });
  if (phase() !== "open") return Response.json({ error: "Kayıt dönemi açık değil." }, { status: 403 });

  if (SEASON.minAccountAgeDays > 0) {
    const created = u.xCreatedAt ? new Date(u.xCreatedAt) : null;
    const ageDays = created ? (Date.now() - created.getTime()) / 86400_000 : 0;
    if (ageDays < SEASON.minAccountAgeDays) {
      return Response.json({ error: `X hesabın en az ${SEASON.minAccountAgeDays} günlük olmalı.` }, { status: 403 });
    }
  }

  const v = validateLineup(await req.json().catch(() => null));
  if (!v.ok) return Response.json({ error: v.error }, { status: 400 });

  const rows = await db()`
    insert into portfolios (x_user_id, username, display_username, name, avatar_url, formation, tickers)
    values (${u.xid}, ${u.username.toLowerCase()}, ${u.username}, ${u.name ?? null}, ${u.image ?? null}, ${v.value.formation}, ${v.value.tickers})
    on conflict do nothing
    returning username`;
  if (!rows.length) return Response.json({ error: "Bu hesap kadrosunu zaten kaydetmiş. Herkesin 1 hakkı var." }, { status: 409 });
  return Response.json({ username: rows[0].username });
}
