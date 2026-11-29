// Kadro görselini tarayıcıda <canvas> üzerine çizer (1200×630, X kartı boyutu).
// Önizleme, kişisel sayfa, PNG indirme ve X kartı için yüklenen JPEG hep buradan üretilir.
import { CARD_GEOM as G, project, slotsOf } from "./formations";

export const CARD_W = 1200;
export const CARD_H = 630;

export type CardInput = {
  username: string;
  formation: string;
  tickers: string[];
  returns?: (number | null)[];
  total?: { label: string; value: number };
  /** Kadro kurulurken seçili mevkiyi vurgula */
  selected?: number;
};

const pct = (x: number) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1).replace(".", ",")}%`;
const FONT = "Inter, system-ui, sans-serif";

let fontsReady: Promise<unknown> | null = null;
/** Inter fontunun (Türkçe karakterler dahil) yüklenmesini bekler */
export function loadFonts() {
  fontsReady ??= Promise.all(["600", "800", "900"].map((w) => document.fonts.load(`${w} 20px Inter`, "Aİ")));
  return fontsReady;
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function background(ctx: CanvasRenderingContext2D) {
  const g = ctx.createLinearGradient(0, 0, 0, CARD_H);
  g.addColorStop(0, "#05070a"); g.addColorStop(0.55, "#0b1510"); g.addColorStop(1, "#061006");
  ctx.fillStyle = g; ctx.fillRect(0, 0, CARD_W, CARD_H);
  for (const x of [96, 1104]) {
    const r = ctx.createRadialGradient(x, 50, 4, x, 50, 270);
    r.addColorStop(0, "rgba(255,255,235,.42)"); r.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = r; ctx.fillRect(0, 0, CARD_W, CARD_H);
  }
}

function pitch(ctx: CanvasRenderingContext2D) {
  const P = (u: number, v: number) => project(G, u, v);
  for (let k = 0; k < 12; k++) {
    const v0 = k / 12, v1 = (k + 1) / 12;
    ctx.beginPath();
    [P(0, v0), P(1, v0), P(1, v1), P(0, v1)].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath(); ctx.fillStyle = k % 2 ? "#2d7a2b" : "#37883a"; ctx.fill();
  }
  ctx.strokeStyle = "rgba(255,255,255,.88)"; ctx.lineWidth = 2.5; ctx.lineJoin = "round";
  const line = (pts: [number, number][], close = false) => {
    ctx.beginPath();
    pts.forEach(([u, v], i) => { const [x, y] = P(u, v); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    if (close) ctx.closePath();
    ctx.stroke();
  };
  const rect = (u0: number, v0: number, u1: number, v1: number) => line([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], true);
  const L = 105, W = 68;
  rect(0, 0, 1, 1); line([[0, 0.5], [1, 0.5]]);
  line(Array.from({ length: 61 }, (_, i) => { const a = (i / 60) * Math.PI * 2; return [0.5 + (9.15 / W) * Math.cos(a), 0.5 + (9.15 / L) * Math.sin(a)]; }));
  rect(0.5 - 20.16 / W, 0, 0.5 + 20.16 / W, 16.5 / L); rect(0.5 - 9.16 / W, 0, 0.5 + 9.16 / W, 5.5 / L);
  rect(0.5 - 20.16 / W, 1 - 16.5 / L, 0.5 + 20.16 / W, 1); rect(0.5 - 9.16 / W, 1 - 5.5 / L, 0.5 + 9.16 / W, 1);
  const [cx, cy] = P(0.5, 0.5);
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
}

function jersey(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, highlight: boolean) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-17, -30); ctx.lineTo(-40, -21); ctx.lineTo(-52, 2); ctx.lineTo(-37, 10); ctx.lineTo(-30, 0); ctx.lineTo(-30, 30);
  ctx.lineTo(30, 30); ctx.lineTo(30, 0); ctx.lineTo(37, 10); ctx.lineTo(52, 2); ctx.lineTo(40, -21); ctx.lineTo(17, -30);
  ctx.quadraticCurveTo(0, -16, -17, -30); ctx.closePath();
  const g = ctx.createLinearGradient(0, -30, 0, 30); g.addColorStop(0, "#2b2b2b"); g.addColorStop(1, "#060606");
  ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.lineWidth = 3; ctx.strokeStyle = highlight ? "#ffffff" : "#e8b53a"; ctx.stroke();
  ctx.fillStyle = "#e8b53a";
  ([[-14, 14], [-6, 9], [2, 4], [10, -2]] as const).forEach(([bx, by]) => ctx.fillRect(bx, by, 6, 24 - by));
  ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-18, 8); ctx.lineTo(-6, 0); ctx.lineTo(2, -2); ctx.lineTo(14, -12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, -14); ctx.lineTo(8, -13); ctx.lineTo(15, -6); ctx.closePath(); ctx.fillStyle = "#ffd76a"; ctx.fill();
  ctx.restore();
}

function badge(ctx: CanvasRenderingContext2D, x: number, y: number, align: "left" | "right", top: string, big: string, bigColor: string) {
  ctx.font = `600 14px ${FONT}`; const w1 = ctx.measureText(top).width;
  ctx.font = `900 ${align === "left" ? 26 : 30}px ${FONT}`; const w2 = ctx.measureText(big).width;
  const w = Math.max(w1, w2) + 28, h = 66;
  const bx = align === "left" ? x : x - w;
  rr(ctx, bx, y, w, h, 14); ctx.fillStyle = "rgba(0,0,0,.65)"; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "#e8b53a"; ctx.stroke();
  ctx.textBaseline = "alphabetic"; ctx.textAlign = align;
  const tx = align === "left" ? bx + 14 : bx + w - 14;
  ctx.font = `600 14px ${FONT}`; ctx.fillStyle = "#cfd6cf"; ctx.fillText(top, tx, y + 24);
  ctx.font = `900 ${align === "left" ? 26 : 30}px ${FONT}`; ctx.fillStyle = bigColor; ctx.fillText(big, tx, y + 56);
}

export function drawCard(canvas: HTMLCanvasElement, c: CardInput) {
  canvas.width = CARD_W; canvas.height = CARD_H;
  const ctx = canvas.getContext("2d")!;
  background(ctx);
  pitch(ctx);

  // Başlık
  const title = `${c.username.replace(/^@/, "").toUpperCase()} İLK 11'İ`;
  let size = 58;
  ctx.font = `900 ${size}px ${FONT}`;
  while (ctx.measureText(title).width > 760 && size > 28) { size -= 2; ctx.font = `900 ${size}px ${FONT}`; }
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,.9)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  ctx.fillStyle = "#f4c84a"; ctx.fillText(title, 600, 46);
  ctx.shadowColor = "transparent";
  const lg = ctx.createLinearGradient(290, 0, 910, 0);
  lg.addColorStop(0, "rgba(232,181,58,0)"); lg.addColorStop(0.5, "#ffd76a"); lg.addColorStop(1, "rgba(232,181,58,0)");
  ctx.fillStyle = lg; ctx.fillRect(290, 82, 620, 4);

  badge(ctx, 24, 24, "left", "BORSA İLK 11", c.formation, "#ffffff");
  if (c.total) badge(ctx, CARD_W - 24, 24, "right", c.total.label, pct(c.total.value), c.total.value >= 0 ? "#3ccf6e" : "#ff5a5a");

  slotsOf(c.formation).forEach((s, i) => {
    const [x, y] = project(G, s.u, s.v);
    const k = 0.78 + 0.3 * s.v;
    jersey(ctx, x, y - 30 * k, 0.86 * k, c.selected === i);
    const tk = c.tickers[i] || "?";
    ctx.font = `800 ${Math.round(21 * k)}px ${FONT}`;
    const pw = Math.max(118 * k, ctx.measureText(tk).width + 36 * k), ph = 34 * k, py = y + 1 * k;
    rr(ctx, x - pw / 2, py - ph / 2, pw, ph, ph / 2);
    ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 8;
    ctx.fillStyle = "#0a0a0a"; ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.lineWidth = 2; ctx.strokeStyle = "#e8b53a"; ctx.stroke();
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = tk === "?" ? "#888" : "#fff"; ctx.fillText(tk, x, py + 1);
    const r = c.returns?.[i];
    if (r != null) {
      const t = pct(r);
      ctx.font = `800 ${Math.round(14 * k)}px ${FONT}`;
      const bw = ctx.measureText(t).width + 16, bh = 20 * k, by = py + ph / 2 + 3;
      rr(ctx, x - bw / 2, by, bw, bh, 6); ctx.fillStyle = r >= 0 ? "#146c32" : "#7a1a1a"; ctx.fill();
      ctx.fillStyle = "#fff"; ctx.fillText(t, x, by + bh / 2 + 1);
    }
  });
}

/** X kartı için sıkıştırılmış JPEG */
export function toJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Görsel oluşturulamadı"))), "image/jpeg", 0.86));
}
