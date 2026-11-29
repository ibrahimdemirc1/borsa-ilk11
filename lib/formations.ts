// Dizilişler, mevkiler ve getiri ağırlıkları — site, görsel ve hesaplama hep bu dosyayı kullanır.

export type Role = "GK" | "DEF" | "MID" | "FWD";
export const ROLE_POINTS: Record<Role, number> = { GK: 0.5, DEF: 0.8, MID: 1.0, FWD: 1.5 };
export const ROLE_LABEL: Record<Role, string> = { GK: "KAL", DEF: "DEF", MID: "OS", FWD: "FOR" };

// Satırlar üstten (hücum) alta (kaleci). [mevki, oyuncu sayısı, sahadaki derinlik 0..1]
const ROWS: Record<string, [Role, number, number][]> = {
  "4-2-3-1": [["FWD", 1, 0.1], ["MID", 3, 0.3], ["MID", 2, 0.5], ["DEF", 4, 0.7], ["GK", 1, 0.9]],
  "4-3-3": [["FWD", 3, 0.12], ["MID", 3, 0.38], ["DEF", 4, 0.66], ["GK", 1, 0.9]],
  "4-4-2": [["FWD", 2, 0.12], ["MID", 4, 0.38], ["DEF", 4, 0.66], ["GK", 1, 0.9]],
  "3-5-2": [["FWD", 2, 0.12], ["MID", 5, 0.38], ["DEF", 3, 0.66], ["GK", 1, 0.9]],
};
export const FORMATIONS = Object.keys(ROWS);
export const isFormation = (f: unknown): f is string => typeof f === "string" && f in ROWS;

export type Slot = { role: Role; u: number; v: number };

/** 11 mevki; sıra: hücumdan kaleye, soldan sağa. Hisse dizisi bu sırayla saklanır. */
export function slotsOf(formation: string): Slot[] {
  const out: Slot[] = [];
  for (const [role, n, v] of ROWS[formation]) {
    const spread = n === 1 ? 0 : n >= 5 ? 0.78 : n === 4 ? 0.7 : n === 3 ? 0.52 : 0.36;
    for (let i = 0; i < n; i++) out.push({ role, v, u: n === 1 ? 0.5 : 0.5 - spread / 2 + (spread * i) / (n - 1) });
  }
  return out;
}

/** Her mevkinin portföydeki payı (toplam = 1). */
export function weightsOf(formation: string): number[] {
  const s = slotsOf(formation);
  const total = s.reduce((a, x) => a + ROLE_POINTS[x.role], 0);
  return s.map((x) => ROLE_POINTS[x.role] / total);
}

// Görseldeki perspektif saha: (u,v) → piksel
export type PitchGeom = { top: number; bottom: number; wTop: number; wBot: number; cx: number };
export function project(g: PitchGeom, u: number, v: number): [number, number] {
  const y = g.top + v * (g.bottom - g.top);
  const hw = g.wTop + (g.wBot - g.wTop) * v;
  return [g.cx + (u - 0.5) * 2 * hw, y];
}

/** Kadro görselindeki (1200×630) saha geometrisi */
export const CARD_GEOM: PitchGeom = { top: 112, bottom: 612, wTop: 300, wBot: 470, cx: 600 };
