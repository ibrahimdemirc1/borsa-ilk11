import Link from "next/link";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { asOfForMonth, pct, standings } from "@/lib/returns";
import { BASELINE_DATE, monthEnd, monthName, phase, seasonMonths, SEASON } from "@/lib/season";

export const dynamic = "force-dynamic";
export const metadata = { title: `Lig tablosu · Borsa İlk 11 ${SEASON.name}` };

export default async function League({ searchParams }: { searchParams: Promise<{ ay?: string }> }) {
  const { ay } = await searchParams;
  const ph = phase();
  const session = await auth();
  const me = session?.user?.xid;

  if (ph === "soon" || ph === "open") {
    const [{ count }] = await db()<{ count: number }[]>`select count(*)::int as count from portfolios`;
    return (
      <main className="wrap">
        <div className="hero"><h1>Lig tablosu</h1><p>Kayıt dönemi sürüyor; şu ana kadar <b>{count}</b> kadro kuruldu. Getiriler kayıtlar kapandıktan sonra ({BASELINE_DATE} kapanışı baz alınarak) hesaplanmaya başlar.</p></div>
        <Link className="btn btn-gold" href="/">Kadronu kur</Link>
      </main>
    );
  }

  const months = seasonMonths();
  const month = ay && months.includes(ay) ? ay : months.at(-1);
  const asOf = month ? asOfForMonth(month) : BASELINE_DATE;
  const prevMonth = month ? months[months.indexOf(month) - 1] : undefined;
  const [cur, prev] = await Promise.all([standings(asOf), prevMonth ? standings(monthEnd(prevMonth)) : null]);
  const prevTotal = new Map(prev?.rows.map((r) => [r.p.id, r.total]) ?? []);
  const isFinal = ph === "finished" && month === months.at(-1);
  const monthDone = month ? monthEnd(month) <= asOf : false;

  return (
    <main className="wrap">
      <div className="hero">
        <h1>{isFinal ? "🏆 Sezon sonu" : "Lig tablosu"} · {SEASON.name}</h1>
        <p>
          {month ? `${monthName(month)} ${monthDone ? "sonu" : "(ay devam ediyor)"}` : "Henüz ay kapanmadı"} · fiyat günü {cur.priceDay ?? "—"} · {cur.rows.length} kadro.
          Getiri, {BASELINE_DATE} kapanışından itibaren al-tut olarak hesaplanır.
        </p>
      </div>
      {isFinal && cur.rows[0] && (
        <div className="panel" style={{ borderColor: "var(--gold)" }}>
          <h2>Şampiyon</h2>
          <p style={{ fontSize: 20, margin: 0 }}>
            🏆 <Link href={`/k/${cur.rows[0].p.username}`}>@{cur.rows[0].p.display_username}</Link> · <b className="up">{pct(cur.rows[0].total)}</b>
          </p>
        </div>
      )}
      {months.length > 1 && (
        <div className="tabs">
          {months.map((m) => <Link key={m} href={`/lig?ay=${m}`} className={m === month ? "on" : ""}>{monthName(m)}</Link>)}
        </div>
      )}
      <div className="panel" style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>#</th><th>Kullanıcı</th><th>Diziliş</th><th>Kadro</th><th className="num">Ay içi</th><th className="num">Toplam</th></tr></thead>
          <tbody>
            {cur.rows.map((r, i) => {
              const before = prevMonth ? prevTotal.get(r.p.id) ?? 0 : 0;
              const m = r.total - before;
              return (
                <tr key={r.p.id} className={r.p.x_user_id === me ? "me" : ""}>
                  <td>{isFinal && i === 0 ? "🏆" : i + 1}</td>
                  <td><Link href={`/k/${r.p.username}`}>@{r.p.display_username}</Link></td>
                  <td>{r.p.formation}</td>
                  <td className="note">{r.p.tickers.join(" ")}</td>
                  <td className={`num ${m >= 0 ? "up" : "down"}`}>{pct(m)}</td>
                  <td className={`num ${r.total >= 0 ? "up" : "down"}`}><b>{pct(r.total)}</b></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="note">&quot;Ay içi&quot;, toplam getirinin o ay içindeki değişimidir (puan farkı). Fiyatı bulunamayan hisselerin getirisi 0 sayılır.</p>
      </div>
    </main>
  );
}
