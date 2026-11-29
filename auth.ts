import NextAuth, { type DefaultSession, type NextAuthConfig } from "next-auth";
import Twitter from "next-auth/providers/twitter";
import Credentials from "next-auth/providers/credentials";
import type { Provider } from "next-auth/providers";

declare module "next-auth" {
  interface Session {
    user: { xid: string; username: string; xCreatedAt: string | null } & DefaultSession["user"];
  }
}

type XProfile = {
  data: { id: string; name: string; username: string; profile_image_url?: string; created_at?: string };
};

/** Yalnızca yerelde test için: X uygulaması olmadan giriş (production'da asla açılmaz) */
export const devLoginEnabled = () => process.env.DEV_LOGIN === "1" && process.env.NODE_ENV !== "production";

// Ayarlar her istekte oluşturulur: Cloudflare'de ortam değişkenleri ilk istekle birlikte yüklenir
function config(): NextAuthConfig {
  const providers: Provider[] = [
    Twitter({
      clientId: process.env.X_CLIENT_ID ?? process.env.AUTH_TWITTER_ID,
      clientSecret: process.env.X_CLIENT_SECRET ?? process.env.AUTH_TWITTER_SECRET,
      // Hesap açılış tarihini de alıyoruz: yeni açılmış hesaplarla çoklu katılımı zorlaştırmak için
      userinfo: "https://api.x.com/2/users/me?user.fields=profile_image_url,created_at",
    }),
  ];
  if (devLoginEnabled()) {
    providers.push(
      Credentials({
        id: "dev",
        name: "Geliştirici girişi",
        credentials: { username: { label: "Kullanıcı adı" } },
        authorize: (c) => {
          const u = String(c?.username ?? "").replace(/^@/, "");
          if (!/^[A-Za-z0-9_]{1,15}$/.test(u)) return null;
          return { id: `dev-${u.toLowerCase()}`, name: u };
        },
      }),
    );
  }
  return {
    providers,
    secret: process.env.AUTH_SECRET,
    session: { strategy: "jwt" },
    trustHost: true,
    callbacks: {
      jwt({ token, account, profile, user }) {
        if (account?.provider === "twitter" && profile) {
          const p = (profile as unknown as XProfile).data;
          token.xid = p.id;
          token.username = p.username;
          token.xCreatedAt = p.created_at ?? null;
          token.picture = p.profile_image_url ?? token.picture;
        } else if (account?.provider === "dev" && user) {
          token.xid = user.id;
          token.username = user.name;
          token.xCreatedAt = "2015-01-01T00:00:00.000Z";
        }
        return token;
      },
      session({ session, token }) {
        session.user.xid = token.xid as string;
        session.user.username = token.username as string;
        session.user.xCreatedAt = (token.xCreatedAt as string | null) ?? null;
        return session;
      },
    },
  };
}

export const { handlers, auth, signIn, signOut } = NextAuth(() => config());
