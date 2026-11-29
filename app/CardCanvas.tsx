"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { drawCard, loadFonts, CARD_W, CARD_H, type CardInput } from "@/lib/draw";

export type CardHandle = { canvas: () => HTMLCanvasElement | null };

/** Kadro görselini tarayıcıda çizer; girdiler değiştikçe yeniden çizer. */
const CardCanvas = forwardRef<CardHandle, CardInput & { label: string }>(function CardCanvas({ label, ...input }, ref) {
  const el = useRef<HTMLCanvasElement>(null);
  useImperativeHandle(ref, () => ({ canvas: () => el.current }));
  const key = JSON.stringify(input);
  useEffect(() => {
    let alive = true;
    loadFonts().finally(() => { if (alive && el.current) drawCard(el.current, input); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return <canvas ref={el} className="card-img" width={CARD_W} height={CARD_H} role="img" aria-label={label} />;
});
export default CardCanvas;
