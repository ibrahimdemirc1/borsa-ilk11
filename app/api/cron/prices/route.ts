// Her iş günü seans sonrası Vercel Cron çağırır (vercel.json). Elle: curl -H "Authorization: Bearer $CRON_SECRET" .../api/cron/prices
import { updatePrices } from "@/lib/prices";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "yetkisiz" }, { status: 401 });
  }
  const r = await updatePrices();
  return Response.json(r);
}
