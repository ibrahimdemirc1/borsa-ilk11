import type { Metadata } from "next";
import Link from "next/link";
import { auth, signOut } from "@/auth";
import { SEASON } from "@/lib/season";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: `Borsa İlk 11 · ${SEASON.name}`,
  description: "11 BIST hissesiyle ilk 11'ini kur, X'te paylaş, yıl sonunda en çok kazandıran kadro şampiyon olsun.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <html lang="tr">
      <body>
        <nav className="nav">
          <Link href="/" className="brand">BORSA <span>İLK 11</span></Link>
          <Link href="/lig" className="link">Lig tablosu</Link>
          <span className="sp" />
          {session?.user?.username && (
            <>
              <Link href={`/k/${session.user.username.toLowerCase()}`} className="link">@{session.user.username}</Link>
              <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
                <button className="btn btn-ghost" style={{ padding: "6px 12px" }}>Çıkış</button>
              </form>
            </>
          )}
        </nav>
        {children}
        <footer className="wrap note">
          Borsa İlk 11 bir eğlence/yarışma uygulamasıdır; yatırım tavsiyesi değildir. Fiyatlar gün sonu kapanışlarıdır, gecikmeli olabilir.
        </footer>
      </body>
    </html>
  );
}
