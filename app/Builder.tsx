"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CARD_GEOM as GEOM, FORMATIONS, ROLE_LABEL, ROLE_POINTS, project, slotsOf, weightsOf, type Role } from "@/lib/formations";
import { TICKERS, TICKER_SET } from "@/lib/tickers";

const fmt = (x: number) => "%" + (x * 100).toFixed(1).replace(".", ",");

export default function Builder({ username }: { username: string }) {
  const router = useRouter();
  const [formation, setFormation] = useState("4-2-3-1");
  const [inputs, setInputs] = useState<string[]>(Array(11).fill(""));
  const [sel, setSel] = useState(0);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const tickers = inputs.map((v) => { const t = v.trim().toLocaleUpperCase("tr-TR").replace(/İ/g, "I"); return TICKER_SET.has(t) ? t : ""; });
  const slots = useMemo(() => slotsOf(formation), [formation]);
  const weights = useMemo(() => weightsOf(formation), [formation]);
  const order = slots.map((_, i) => i).sort((a, b) => slots[b].v - slots[a].v || slots[a].u - slots[b].u);

  // Önizleme görselini kısa bir gecikmeyle yenile
  const key = `${formation}|${tickers.join(",")}`;
  const [preview, setPreview] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setPreview(`/api/kart?u=${encodeURIComponent(username)}&f=${formation}&t=${tickers.join(",")}`), 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, username]);

  function focusSlot(i: number) {
    setSel(i);
    (document.getElementById(`slot-${i}`) as HTMLInputElement | null)?.focus();
  }

  function randomFill() {
    const pool = [...TICKERS];
    setInputs(inputs.map(() => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]));
    setErr("");
  }

  async function submit() {
    setErr("");
    if (tickers.some((t) => !t)) return setErr("11 mevkinin hepsine listedeki bir hisse kodunu yaz.");
    if (new Set(tickers).size !== 11) return setErr("Aynı hisseyi iki kez seçemezsin.");
    if (!confirm("Kadron kilitlenecek ve sezon boyunca değiştirilemeyecek. Emin misin?")) return;
    setBusy(true);
    const res = await fetch("/api/portfolio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ formation, tickers }) });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setErr(j.error || "Bir hata oluştu.");
    router.push(`/k/${j.username}?yeni=1`);
    router.refresh();
  }

  const roles: Role[] = ["GK", "DEF", "MID", "FWD"];
  return (
    <div className="grid">
      <section>
        <div className="stage">
          {preview ? <img className="card-img" src={preview} alt="Kadro önizlemesi" width={1200} height={630} /> : <div className="card-img" style={{ aspectRatio: "1200/630", background: "#111" }} />}
          {slots.map((s, i) => {
            const [x, y] = project(GEOM, s.u, s.v);
            return (
              <button key={i} type="button" className={`hit ${i === sel ? "sel" : ""}`} aria-label={`${ROLE_LABEL[s.role]} mevkisini seç`}
                style={{ left: `${(x / 1200) * 100}%`, top: `${((y - 22) / 630) * 100}%` }} onClick={() => focusSlot(i)} />
            );
          })}
        </div>
        <p className="note">Sahadaki bir formaya tıkla ya da sağdaki listeye hisse kodunu yaz.</p>
        <div className="panel">
          <h2>Mevki ağırlıkları ({formation})</h2>
          <div className="wtab">
            {roles.map((r) => {
              const idx = slots.findIndex((x) => x.role === r);
              const n = slots.filter((x) => x.role === r).length;
              return <div key={r}>{ROLE_LABEL[r]} ×{n}<b>{fmt(weights[idx])}</b>puan {String(ROLE_POINTS[r]).replace(".", ",")}</div>;
            })}
          </div>
          <p className="note">Portföy getirisi = her hissenin getirisi × mevki ağırlığı. Forvet daha çok, kaleci daha az etkiler; diziliş seçimi de stratejinin parçası.</p>
        </div>
      </section>

      <aside className="panel">
        <h2>Kadronu kur · @{username}</h2>
        <label htmlFor="formation">Diziliş</label>
        <select id="formation" value={formation} onChange={(e) => setFormation(e.target.value)}>
          {FORMATIONS.map((f) => <option key={f}>{f}</option>)}
        </select>
        <div style={{ marginTop: 12 }}>
          {order.map((i) => {
            const v = inputs[i];
            const bad = !!v.trim() && !tickers[i];
            return (
              <div key={i} className={`slot ${i === sel ? "sel" : ""}`}>
                <div className="role">{ROLE_LABEL[slots[i].role]}</div>
                <input id={`slot-${i}`} list="tickers" value={v} className={bad ? "bad" : ""} placeholder="Hisse kodu" autoComplete="off"
                  aria-label={`${ROLE_LABEL[slots[i].role]} hissesi`} onFocus={() => setSel(i)}
                  onChange={(e) => setInputs(inputs.map((x, k) => (k === i ? e.target.value : x)))} />
                <div className="w">{fmt(weights[i])}</div>
              </div>
            );
          })}
        </div>
        <datalist id="tickers">{TICKERS.map((t) => <option key={t} value={t} />)}</datalist>
        <div className="btns">
          <button type="button" className="btn btn-ghost" onClick={randomFill}>Rastgele doldur</button>
          <button type="button" className="btn btn-gold" onClick={submit} disabled={busy}>{busy ? "Kaydediliyor…" : "Kadroyu kilitle (1 hak)"}</button>
        </div>
        {err && <div className="msg err">{err}</div>}
      </aside>
    </div>
  );
}
