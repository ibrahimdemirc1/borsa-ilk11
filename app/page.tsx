import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signIn, devLoginEnabled } from "@/auth";
import { portfolioByXId, portfolioCount } from "@/lib/db";
import { phase, season } from "@/lib/season";
import Builder from "./Builder";
import Countdown from "./Countdown";

export const dynamic = "force-dynamic";

const fmtDate = (d: Date) => d.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export default async function Home() {
  const S = season();
  const session = await auth();
  const ph = phase();
  const user = session?.user;
  const mine = user?.xid ? await portfolioByXId(user.xid) : null;
  if (mine) redirect(`/k/${mine.username}`);
  const count = await portfolioCount();

  return (
    <main className="wrap">
      <div className="hero">
        <h1>BORSA <span>İLK 11</span> · {S.name}</h1>
        <p>11 BIST hissesinden ilk 11&apos;ini kur, X&apos;te paylaş. Her ay getiriler açıklanır, yıl sonunda en çok kazandıran kadronun sahibi şampiyon olur.</p>
      </div>

      <div className="stats" style={{ marginBottom: 18 }}>
        {ph === "soon" && <Countdown to={S.entryOpen.toISOString()} label="Kayıtların açılmasına" />}
        {ph === "open" && <Countdown to={S.entryClose.toISOString()} label="Kayıtların kapanmasına" />}
        <div className="stat"><b>{count}</b><span>kadro kuruldu</span></div>
        <div className="stat"><b>{ph === "soon" ? "Yakında" : ph === "open" ? "Kayıt açık" : ph === "running" ? "Sezon sürüyor" : "Sezon bitti"}</b><span>durum</span></div>
      </div>

      {ph === "open" && user?.username && <Builder username={user.username} />}

      {ph === "open" && !user && (
        <div className="panel">
          <h2>Katılmak için X hesabınla giriş yap</h2>
          <p className="note">Her X hesabının 1 hakkı var. Kadro kaydedildikten sonra değiştirilemez.</p>
          <div className="btns">
            <form action={async () => { "use server"; await signIn("twitter", { redirectTo: "/" }); }}>
              <button className="btn btn-x">𝕏 ile giriş yap</button>
            </form>
          </div>
          {devLoginEnabled() && (
            <form style={{ marginTop: 14, display: "flex", gap: 8, maxWidth: 380 }}
              action={async (fd: FormData) => { "use server"; await signIn("dev", { username: String(fd.get("username")), redirectTo: "/" }); }}>
              <input name="username" placeholder="test_kullanici (yalnızca yerel)" aria-label="Test kullanıcı adı" />
              <button className="btn btn-ghost">Test girişi</button>
            </form>
          )}
        </div>
      )}

      {(ph === "running" || ph === "finished") && (
        <div className="panel">
          <h2>Kayıtlar kapandı</h2>
          <p className="note">Bu sezonun kadroları kilitlendi. Sıralamayı lig tablosundan takip edebilirsin.</p>
          <Link className="btn btn-gold" href="/lig">Lig tablosuna git</Link>
        </div>
      )}

      <div className="panel">
        <h2>Kurallar</h2>
        <ol className="rules">
          <li><b>Herkese 1 hak:</b> X hesabınla giriş yapıp tek bir kadro kurarsın; kaydettikten sonra değiştiremezsin.</li>
          <li><b>Kayıt dönemi 10 gün:</b> {fmtDate(S.entryOpen)} – {fmtDate(S.entryClose)} arası.</li>
          <li><b>Başlangıç fiyatı:</b> Kayıtların kapandığı gün ({S.baselineDate}) ya da öncesindeki son kapanış. Herkes aynı fiyattan başlar.</li>
          <li><b>Ağırlıklar:</b> Forvet 1,5 · Orta saha 1,0 · Defans 0,8 · Kaleci 0,5 puan; payını puanı belirler.</li>
          <li><b>Getiri:</b> Temettü ve bedelsize göre düzeltilmiş kapanışlarla, al-tut. Sıralama her iş günü akşamı güncellenir, her ay sonunda o ayın tablosu kesinleşir.</li>
          <li><b>Şampiyon:</b> {S.end} itibarıyla en yüksek toplam getiriye sahip kadro. Eşitlikte önce kaydolan kazanır.</li>
        </ol>
      </div>
    </main>
  );
}
