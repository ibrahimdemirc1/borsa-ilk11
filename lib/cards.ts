// Kadro görselleri (X kartı) Cloudflare KV'de saklanır: anahtar "card:<kullanıcıadı>".
import { getCloudflareContext } from "@opennextjs/cloudflare";

type KV = {
  get(key: string, type: "arrayBuffer"): Promise<ArrayBuffer | null>;
  put(key: string, value: ArrayBuffer, opts?: { metadata?: unknown }): Promise<void>;
};

function kv(): KV | null {
  try {
    return ((getCloudflareContext().env as Record<string, unknown>).CARDS as KV) ?? null;
  } catch {
    return null;
  }
}

export async function saveCard(username: string, jpeg: ArrayBuffer): Promise<boolean> {
  const store = kv();
  if (!store) return false;
  await store.put(`card:${username.toLowerCase()}`, jpeg);
  return true;
}

export async function loadCard(username: string): Promise<ArrayBuffer | null> {
  return (await kv()?.get(`card:${username.toLowerCase()}`, "arrayBuffer")) ?? null;
}

/** Yüklenen dosyanın gerçekten 1200×630 bir JPEG olduğunu (ve makul boyutta) doğrular. */
export function isValidCardJpeg(buf: ArrayBuffer): boolean {
  if (buf.byteLength < 2000 || buf.byteLength > 700_000) return false;
  const b = new Uint8Array(buf);
  if (b[0] !== 0xff || b[1] !== 0xd8) return false;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return false;
    const marker = b[i + 1];
    const len = (b[i + 2] << 8) | b[i + 3];
    // SOF0..SOF3: yükseklik ve genişlik
    if (marker >= 0xc0 && marker <= 0xc3) {
      const h = (b[i + 5] << 8) | b[i + 6];
      const w = (b[i + 7] << 8) | b[i + 8];
      return w === 1200 && h === 630;
    }
    i += 2 + len;
  }
  return false;
}
