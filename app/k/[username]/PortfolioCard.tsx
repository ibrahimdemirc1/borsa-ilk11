"use client";
import { useRef, useState } from "react";
import CardCanvas, { type CardHandle } from "../../CardCanvas";

type Props = {
  username: string;
  formation: string;
  tickers: string[];
  returns?: (number | null)[];
  total?: { label: string; value: number };
  shareText: string;
  pageUrl: string;
};

const toBlob = (c: HTMLCanvasElement, type: string) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("görsel yok"))), type, 0.92));

export default function PortfolioCard({ shareText, pageUrl, ...card }: Props) {
  const ref = useRef<CardHandle>(null);
  const [note, setNote] = useState("");
  const intentUrl = `https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(pageUrl)}`;

  async function share() {
    setNote("");
    const c = ref.current?.canvas();
    if (!c) { window.open(intentUrl, "_blank", "noopener"); return; }

    // 1) Telefon: paylaşım menüsü — görsel tweet'e ekli gider
    try {
      const file = new File([await toBlob(c, "image/png")], `ilk11-${card.username}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] }) && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
        await navigator.share({ files: [file], text: `${shareText}\n${pageUrl}` });
        return;
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") return; // kullanıcı menüyü kapattı
    }

    // 2) Bilgisayar: önce görseli panoya kopyala (sayfa odaktayken), sonra tweet penceresini aç → Cmd/Ctrl+V ile yapıştır
    let copied = false;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": toBlob(c, "image/png") })]);
      copied = true;
    } catch { /* aşağıda bilgi verilir */ }
    const win = window.open(intentUrl, "_blank");
    const mac = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
    setNote(
      (copied
        ? `Görsel panoya kopyalandı ✓ Açılan tweet kutusuna tıklayıp ${mac ? "⌘ Cmd" : "Ctrl"} + V ile yapıştır.`
        : "Görsel otomatik kopyalanamadı. \"PNG indir\" ile indirip tweet'e ekleyebilirsin.") +
        (win ? "" : " (Tweet penceresi açılmadıysa tarayıcının açılır pencere iznini kontrol et.)"),
    );
  }

  function download() {
    const c = ref.current?.canvas();
    if (!c) return;
    const a = document.createElement("a");
    a.download = `ilk11-${card.username}.png`;
    a.href = c.toDataURL("image/png");
    a.click();
  }

  return (
    <>
      <CardCanvas ref={ref} label={`@${card.username} kadrosu`} {...card} />
      <div className="btns">
        <button type="button" className="btn btn-x" onClick={share}>𝕏&apos;te paylaş</button>
        <button type="button" className="btn btn-ghost" onClick={download}>PNG indir</button>
      </div>
      {note && <div className="msg ok" role="status">{note}</div>}
    </>
  );
}
