// X kartı görseli: kayıt anında yüklenen JPEG. Yoksa genel görsele yönlendirir.
import { loadCard } from "@/lib/cards";

export async function GET(req: Request, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const jpeg = await loadCard(username).catch(() => null);
  if (!jpeg) return Response.redirect(new URL("/og.png", req.url), 302);
  return new Response(jpeg, {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400, s-maxage=604800" },
  });
}
