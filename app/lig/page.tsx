import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/auth";
import { portfolioCount, q } from "@/lib/db";
import { monthEnd, monthName, pct, phase, season } from "@/lib/season";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  return { title: `Lig tablosu · Borsa İlk 11 ${season().name}` };
}

type Row = {
  rank: number; total: number; month_change: number; as_of: string;
  username: string; display_username: string; formation: string; tickers: string[]; x_user_id: string;
};
const COLS = `s.rank, s.total, s.month_change, s.as_of::text as as_of, p.username, p.display_username, p.formation, p.tickers, p.x_user_id`;
const TOP = 100;

export default async function League({ searchParams }: { searchParams: Promise<{ ay?: string }> }) {
  const { ay } = await searchParams;
  const S = season();
  const ph = phase();

  if (ph === "soon" || ph === "open") {
    const count = await portfolioCount();
    return (
      <main className="wrap">
        <div className="hero"><h1>Lig tablosu</h1><p>Kayıt dönemi sürüyor; şu ana kadar <b>{count}</b> kadro kuruldu. Getiriler kayıtlar kapandıktan sonra ({S.baselineDate} kapanışı baz alınarak) hesaplanmaya başlar.</p></div>
        <Link className="btn btn-gold" href="/">Kadronu kur</Link>
      </main>
    );
  }

  const months = (await q<{ ym: string }>("select distinct ym from standings order by ym")).map((r) => r.ym);
  const month = ay && months.includes(ay) ? ay : months.at(-1);
  if (!month) {
    return <main className="wrap"><div className="hero"><h1>Lig tablosu</h1><p>İlk sıralama, kayıtların kapandığı günün akşamı hesaplanacak.</p></div></main>;
  }

  const session = await auth();
  const me = session?.user?.xid;
  const [rows, mine, [{ n }]] = await Promise.all([
    q<Row>(`select ${COLS} from standings s join portfolios p on p.id = s.portfolio_id where s.ym = $1 order by s.rank limit ${TOP}`, [month]),
    me ? q<Row>(`select ${COLS} from standings s join portfolios p on p.id = s.portfolio_id where s.ym = $1 and p.x_user_id = $2`, [month, me]) : Promise.resolve([]),
    q<{ n: number }>("select count(*)::int as n from standings where ym = $1", [month]),
  ]);
  const myRow = mine[0] && mine[0].rank > TOP ? mine[0] : null;
  const asOf = rows[0]?.as_of ?? "—";
  const monthDone = monthEnd(month) <= asOf;
  const isFinal = ph === "finished" && month === months.at(-1);

  const line = (r: Row) => (
    <tr key={r.username} className={r.x_user_id === me ? "me" : ""}>
      <td>{isFinal && r.rank === 1 ? "🏆" : r.rank}</td>
      <td><Link href={`/k/${r.username}`}>@{r.display_username}</Link></td>
      <td>{r.formation}</td>
      <td className="note">{r.tickers.join(" ")}</td>
      <td className={`num ${r.month_change >= 0 ? "up" : "down"}`}>{pct(r.month_change)}</td>
      <td className={`num ${r.total >= 0 ? "up" : "down"}`}><b>{pct(r.total)}</b></td>
    </tr>
  );

  return (
    <main className="wrap">
      <div className="hero">
        <h1>{isFinal ? "🏆 Sezon sonu" : "Lig tablosu"} · {S.name}</h1>
        <p>
          {monthName(month)} {monthDone ? "sonu" : "(ay devam ediyor)"} · fiyat günü {asOf} · {n} kadro.
          Getiri, {S.baselineDate} kapanışından itibaren al-tut olarak hesaplanır.
        </p>
      </div>
      {isFinal && rows[0] && (
        <div className="panel" style={{ borderColor: "var(--gold)" }}>
          <h2>Şampiyon</h2>
          <p style={{ fontSize: 20, margin: 0 }}>
            🏆 <Link href={`/k/${rows[0].username}`}>@{rows[0].display_username}</Link> · <b className="up">{pct(rows[0].total)}</b>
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
            {rows.map(line)}
            {myRow && <><tr><td colSpan={6} className="note">…</td></tr>{line(myRow)}</>}
          </tbody>
        </table>
        <p className="note">İlk {TOP} sıra gösteriliyor. &quot;Ay içi&quot;, toplam getirinin o ay içindeki değişimidir (puan farkı). Fiyatı bulunamayan hisselerin getirisi 0 sayılır.</p>
      </div>
    </main>
  );
}
