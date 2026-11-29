import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { portfolioByUsername } from "@/lib/db";
import { ROLE_LABEL, slotsOf, weightsOf } from "@/lib/formations";
import { pct, portfolioReturn } from "@/lib/returns";
import { istDate, phase, SEASON } from "@/lib/season";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ username: string }>; searchParams: Promise<{ yeni?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const p = await portfolioByUsername(username);
  if (!p) return {};
  const title = `@${p.display_username} İlk 11'i · Borsa İlk 11 ${SEASON.name}`;
  const description = `${p.formation}: ${p.tickers.join(" ")}`;
  // Görsel: aynı klasördeki opengraph-image.tsx otomatik eklenir
  return { title, description, openGraph: { title, description }, twitter: { card: "summary_large_image", title, description } };
}

export default async function PortfolioPage({ params, searchParams }: Props) {
  const { username } = await params;
  const { yeni } = await searchParams;
  const p = await portfolioByUsername(username);
  if (!p) notFound();

  const ph = phase();
  const started = ph === "running" || ph === "finished";
  const asOf = [istDate(new Date()), SEASON.end].sort()[0];
  const scored = started ? await portfolioReturn(p, asOf) : null;
  const slots = slotsOf(p.formation), w = weightsOf(p.formation);

  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const text = `Borsa İlk 11 kadrom hazır ⚽📈\n\n${p.formation}: ${p.tickers.join(" ")}\n\nYıl sonunda en çok kazandıran kadro şampiyon. Sen de kur 👇`;
  const shareUrl = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(`${site}/k/${p.username}`)}`;

  return (
    <main className="wrap">
      {yeni && (
        <div className="panel" style={{ borderColor: "var(--gold)" }}>
          <h2>Kadron kilitlendi ✓</h2>
          <p className="note">Şimdi X&apos;te paylaş. Tweet&apos;teki bağlantı bu görseli otomatik kart olarak gösterecek.</p>
          <a className="btn btn-x" href={shareUrl} target="_blank" rel="noopener noreferrer">𝕏&apos;te paylaş</a>
        </div>
      )}
      <div className="grid">
        <section>
          <img className="card-img" src={`/k/${p.username}/kart`} alt={`@${p.display_username} kadrosu`} width={1200} height={630} />
          <div className="btns">
            <a className="btn btn-x" href={shareUrl} target="_blank" rel="noopener noreferrer">𝕏&apos;te paylaş</a>
            <a className="btn btn-ghost" href={`/k/${p.username}/kart`} download={`ilk11-${p.username}.png`}>PNG indir</a>
            <Link className="btn btn-ghost" href="/lig">Lig tablosu</Link>
          </div>
        </section>
        <aside className="panel">
          <h2>
            {p.avatar_url && <img className="avatar" src={p.avatar_url} alt="" />}
            @{p.display_username} · {p.formation}
          </h2>
          {scored && (
            <div className="stats" style={{ marginBottom: 12 }}>
              <div className="stat"><b className={scored.total >= 0 ? "up" : "down"}>{pct(scored.total)}</b><span>sezon getirisi</span></div>
            </div>
          )}
          <table>
            <thead><tr><th>Mevki</th><th>Hisse</th><th className="num">Ağırlık</th>{scored && <th className="num">Getiri</th>}</tr></thead>
            <tbody>
              {slots.map((s, i) => ({ s, i })).sort((a, b) => b.s.v - a.s.v || a.s.u - b.s.u).map(({ s, i }) => {
                const r = scored?.perTicker[i];
                return (
                  <tr key={i}>
                    <td>{ROLE_LABEL[s.role]}</td><td><b>{p.tickers[i]}</b></td>
                    <td className="num">%{(w[i] * 100).toFixed(1).replace(".", ",")}</td>
                    {scored && <td className={`num ${r == null ? "" : r >= 0 ? "up" : "down"}`}>{r == null ? "—" : pct(r)}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!started && <p className="note">Getiriler kayıt dönemi bittikten sonra hesaplanmaya başlar.</p>}
        </aside>
      </div>
    </main>
  );
}
