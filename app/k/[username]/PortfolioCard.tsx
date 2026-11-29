"use client";
import { useRef } from "react";
import CardCanvas, { type CardHandle } from "../../CardCanvas";

type Props = {
  username: string;
  formation: string;
  tickers: string[];
  returns?: (number | null)[];
  total?: { label: string; value: number };
  shareUrl: string;
};

export default function PortfolioCard({ shareUrl, ...card }: Props) {
  const ref = useRef<CardHandle>(null);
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
        <a className="btn btn-x" href={shareUrl} target="_blank" rel="noopener noreferrer">𝕏&apos;te paylaş</a>
        <button type="button" className="btn btn-ghost" onClick={download}>PNG indir</button>
      </div>
    </>
  );
}
