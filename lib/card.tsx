// Kadro görseli (1200×630, X kartı boyutu). next/og ImageResponse ile PNG'ye çevrilir.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { CARD_GEOM, project, slotsOf } from "./formations";

export const CARD_W = 1200;
export const CARD_H = 630;
export const GEOM = CARD_GEOM;

let fontsP: Promise<{ name: string; data: Buffer; weight: 600 | 800 | 900; style: "normal" }[]> | null = null;
function fonts() {
  fontsP ??= Promise.all(
    ([600, 800, 900] as const).flatMap((w) =>
      ["latin", "latin-ext"].map(async (sub) => ({
        name: sub === "latin" ? "Inter" : "InterExt",
        weight: w,
        style: "normal" as const,
        data: await readFile(path.join(process.cwd(), "assets/fonts", `inter-${sub}-${w}-normal.woff`)),
      })),
    ),
  );
  return fontsP;
}

const svgUri = (s: string) => `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;

function pitchSvg(): string {
  const P = (u: number, v: number) => project(GEOM, u, v).map((n) => n.toFixed(1)).join(",");
  const line = (pts: [number, number][], close = false) =>
    `<polyline points="${pts.map(([u, v]) => P(u, v)).join(" ")}${close ? " " + P(pts[0][0], pts[0][1]) : ""}" fill="none" stroke="rgba(255,255,255,.88)" stroke-width="2.5"/>`;
  const rect = (u0: number, v0: number, u1: number, v1: number) => line([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], true);
  const arc = (cu: number, cv: number, rx: number, ry: number, a0: number, a1: number) =>
    line(Array.from({ length: 49 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 48; return [cu + rx * Math.cos(a), cv + ry * Math.sin(a)] as [number, number]; }));
  const L = 105, W = 68;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_W}" height="${CARD_H}">`;
  for (let k = 0; k < 12; k++) {
    const v0 = k / 12, v1 = (k + 1) / 12;
    s += `<polygon points="${P(0, v0)} ${P(1, v0)} ${P(1, v1)} ${P(0, v1)}" fill="${k % 2 ? "#2d7a2b" : "#37883a"}"/>`;
  }
  s += rect(0, 0, 1, 1) + line([[0, 0.5], [1, 0.5]]) + arc(0.5, 0.5, 9.15 / W, 9.15 / L, 0, Math.PI * 2);
  s += rect(0.5 - 20.16 / W, 0, 0.5 + 20.16 / W, 16.5 / L) + rect(0.5 - 9.16 / W, 0, 0.5 + 9.16 / W, 5.5 / L);
  s += rect(0.5 - 20.16 / W, 1 - 16.5 / L, 0.5 + 20.16 / W, 1) + rect(0.5 - 9.16 / W, 1 - 5.5 / L, 0.5 + 9.16 / W, 1);
  const [cx, cy] = project(GEOM, 0.5, 0.5);
  s += `<circle cx="${cx}" cy="${cy}" r="4" fill="#fff"/></svg>`;
  return s;
}
const PITCH_URI = svgUri(pitchSvg());

const JERSEY_URI = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-56 -34 112 70">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2b2b"/><stop offset="1" stop-color="#060606"/></linearGradient></defs>
<path d="M-17,-30 L-40,-21 L-52,2 L-37,10 L-30,0 L-30,30 L30,30 L30,0 L37,10 L52,2 L40,-21 L17,-30 Q0,-16 -17,-30 Z" fill="url(#g)" stroke="#e8b53a" stroke-width="3" stroke-linejoin="round"/>
<g fill="#e8b53a"><rect x="-14" y="14" width="6" height="10"/><rect x="-6" y="9" width="6" height="15"/><rect x="2" y="4" width="6" height="20"/><rect x="10" y="-2" width="6" height="26"/></g>
<polyline points="-18,8 -6,0 2,-2 14,-12" fill="none" stroke="#ffd76a" stroke-width="2.5"/><polygon points="16,-14 8,-13 15,-6" fill="#ffd76a"/>
</svg>`);

export type CardInput = {
  username: string;
  formation: string;
  tickers: string[];
  /** Her mevki için getiri etiketi (opsiyonel) */
  returns?: (number | null)[];
  /** Sağ üstte toplam getiri (opsiyonel) */
  total?: { label: string; value: number };
  footer?: string;
};

const pct = (x: number) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1).replace(".", ",")}%`;

export async function renderCard(c: CardInput): Promise<ImageResponse> {
  const name = c.username.replace(/^@/, "").toUpperCase();
  const title = `${name} İLK 11'İ`;
  const titleSize = Math.max(30, Math.min(58, Math.floor(980 / (title.length * 0.68))));
  const slots = slotsOf(c.formation);

  return new ImageResponse(
    (
      <div style={{ width: CARD_W, height: CARD_H, display: "flex", position: "relative", fontFamily: "Inter, InterExt",
        backgroundImage: "radial-gradient(circle at 8% 8%, rgba(255,255,235,.38), rgba(0,0,0,0) 22%), radial-gradient(circle at 92% 8%, rgba(255,255,235,.38), rgba(0,0,0,0) 22%), linear-gradient(#05070a, #0b1510 55%, #061006)" }}>
        <img src={PITCH_URI} width={CARD_W} height={CARD_H} style={{ position: "absolute", left: 0, top: 0 }} />
        <div style={{ position: "absolute", top: 10, left: 0, width: CARD_W, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ fontSize: titleSize, fontWeight: 900, color: "#f4c84a", letterSpacing: 1, textShadow: "0 3px 10px rgba(0,0,0,.9)" }}>{title}</div>
          <div style={{ marginTop: 2, width: 620, height: 4, backgroundImage: "linear-gradient(90deg, rgba(232,181,58,0), #ffd76a, rgba(232,181,58,0))" }} />
        </div>
        <div style={{ position: "absolute", left: 24, top: 24, display: "flex", flexDirection: "column", background: "rgba(0,0,0,.65)", border: "2px solid #e8b53a", borderRadius: 14, padding: "8px 14px" }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: "#cfd6cf" }}>{c.footer ?? "BORSA İLK 11"}</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#fff" }}>{c.formation}</div>
        </div>
        {c.total && (
          <div style={{ position: "absolute", right: 24, top: 22, display: "flex", flexDirection: "column", alignItems: "flex-end",
            background: "rgba(0,0,0,.65)", border: "2px solid #e8b53a", borderRadius: 14, padding: "8px 14px" }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#cfd6cf" }}>{c.total.label}</div>
            <div style={{ fontSize: 30, fontWeight: 900, color: c.total.value >= 0 ? "#3ccf6e" : "#ff5a5a" }}>{pct(c.total.value)}</div>
          </div>
        )}
        {slots.map((s, i) => {
          const [x, y] = project(GEOM, s.u, s.v);
          const k = 0.78 + 0.3 * s.v;
          const jw = 92 * k, jh = 58 * k;
          const tk = c.tickers[i] || "?";
          const r = c.returns?.[i];
          const pw = Math.max(118, tk.length * 17 + 36) * k;
          return (
            <div key={i} style={{ position: "absolute", left: x - 90, top: y - jh - 18 * k, width: 180, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <img src={JERSEY_URI} width={jw} height={jh} />
              <div style={{ marginTop: -6 * k, width: pw, height: 34 * k, borderRadius: 999, background: "#0a0a0a", border: "2px solid #e8b53a",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 21 * k, fontWeight: 800, color: tk === "?" ? "#888" : "#fff",
                boxShadow: "0 4px 10px rgba(0,0,0,.6)" }}>{tk}</div>
              {r != null && (
                <div style={{ marginTop: 3, padding: "1px 8px", borderRadius: 6, fontSize: 14 * k, fontWeight: 800, color: "#fff",
                  background: r >= 0 ? "#146c32" : "#7a1a1a", display: "flex" }}>{pct(r)}</div>
              )}
            </div>
          );
        })}
      </div>
    ),
    { width: CARD_W, height: CARD_H, fonts: await fonts(), headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" } },
  );
}
