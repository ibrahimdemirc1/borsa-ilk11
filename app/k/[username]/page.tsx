import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { latestStanding, portfolioByUsername } from "@/lib/db";
import { ROLE_LABEL, slotsOf, weightsOf } from "@/lib/formations";
import { monthName, pct, phase, season } from "@/lib/season";
import PortfolioCard from "./PortfolioCard";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ username: string }>; searchParams: Promise<{ yeni?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const p = await portfolioByUsername(username);
  if (!p) return {};
  const title = `@${p.display_username} İlk 11'i · Borsa İlk 11 ${season().name}`;
  const description = `${p.formation}: ${p.tickers.join(" ")}`;
  const images = [{ url: `/k/${p.username}/kart.jpg`, width: 1200, height: 630, alt: `@${p.display_username} kadrosu` }];
  return { title, description, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images } };
}

export default async function PortfolioPage({ params, searchParams }: Props) {
  const { username } = await params;
  const { yeni } = await searchParams;
  const p = await portfolioByUsername(username);
  if (!p) notFound();

  const ph = phase();
  const st = ph === "running" || ph === "finished" ? await latestStanding(p.id) : null;
  const slots = slotsOf(p.formation), w = weightsOf(p.formation);

  const site = process.env.SITE_URL || "http://localhost:3000";
  const text = st
    ? `Borsa İlk 11 kadrom ${monthName(st.ym)} itibarıyla ${pct(st.total)} · ${st.rank}. sıradayım ⚽📈\n\n${p.formation}: ${p.tickers.join(" ")}`
    : `Borsa İlk 11 kadrom hazır ⚽📈\n\n${p.formation}: ${p.tickers.join(" ")}\n\nYıl sonunda en çok kazandıran kadro şampiyon. Sen de kur 👇`;
  const pageUrl = `${site}/k/${p.username}`;
  const totalLabel = st ? (ph === "finished" ? "Sezon sonu" : `${monthName(st.ym)} · ${st.as_of}`) : null;

  return (
    <main className="wrap">
      {yeni && (
        <div className="panel" style={{ borderColor: "var(--gold)" }}>
          <h2>Kadron kilitlendi ✓</h2>
          <p className="note">
            Şimdi görselin altındaki <b>𝕏&apos;te paylaş</b> butonuna bas. Telefonda görsel tweet&apos;e ekli gelir;
            bilgisayarda görsel panoya kopyalanır, tweet kutusuna yapıştırman yeterli.
          </p>
        </div>
      )}
      <div className="grid">
        <section>
          <PortfolioCard
            username={p.display_username}
            formation={p.formation}
            tickers={p.tickers}
            returns={st?.per_ticker}
            total={st && totalLabel ? { label: totalLabel, value: st.total } : undefined}
            shareText={text}
            pageUrl={pageUrl}
          />
        </section>
        <aside className="panel">
          <h2>
            {p.avatar_url && <img className="avatar" src={p.avatar_url} alt="" />}
            @{p.display_username} · {p.formation}
          </h2>
          {st && (
            <div className="stats" style={{ marginBottom: 12 }}>
              <div className="stat"><b className={st.total >= 0 ? "up" : "down"}>{pct(st.total)}</b><span>sezon getirisi</span></div>
              <div className="stat"><b>{st.rank}.</b><span>sıra ({monthName(st.ym)})</span></div>
            </div>
          )}
          <table>
            <thead><tr><th>Mevki</th><th>Hisse</th><th className="num">Ağırlık</th>{st && <th className="num">Getiri</th>}</tr></thead>
            <tbody>
              {slots.map((s, i) => ({ s, i })).sort((a, b) => b.s.v - a.s.v || a.s.u - b.s.u).map(({ s, i }) => {
                const r = st?.per_ticker[i];
                return (
                  <tr key={i}>
                    <td>{ROLE_LABEL[s.role]}</td><td><b>{p.tickers[i]}</b></td>
                    <td className="num">%{(w[i] * 100).toFixed(1).replace(".", ",")}</td>
                    {st && <td className={`num ${r == null ? "" : r >= 0 ? "up" : "down"}`}>{r == null ? "—" : pct(r)}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!st && <p className="note">Getiriler kayıt dönemi bittikten sonra, her iş günü akşamı hesaplanır.</p>}
          <p className="note"><Link href="/lig">Lig tablosu →</Link></p>
        </aside>
      </div>
    </main>
  );
}
