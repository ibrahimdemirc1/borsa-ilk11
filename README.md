# Borsa İlk 11

Kullanıcılar X hesabıyla giriş yapıp 11 BIST hissesinden "ilk 11" kurar, kadrosunu X'te paylaşır.
Kayıt 10 gün açık kalır, sonra kadrolar kilitlenir; her ay getiriler lig tablosunda açıklanır, yıl sonunda şampiyon belli olur.

## Nasıl çalışır

| Parça | Dosya |
|---|---|
| X ile giriş (Auth.js, OAuth 2.0) | `auth.ts` |
| Kadro kurma ekranı | `app/Builder.tsx`, `app/page.tsx` |
| Kayıt (hesap başına 1 hak, yalnızca kayıt döneminde) | `app/api/portfolio/route.ts` |
| Kadro görseli (önizleme, kişisel sayfa, X kartı) | `lib/card.tsx` |
| Kişisel sayfa `/k/kullaniciadi` + X kartı | `app/k/[username]/` |
| Lig tablosu `/lig?ay=2027-03` | `app/lig/page.tsx` |
| Günlük fiyat çekme (Vercel Cron) | `app/api/cron/prices/route.ts`, `lib/prices.ts` |
| Getiri hesabı | `lib/returns.ts` |
| Diziliş ve mevki ağırlıkları | `lib/formations.ts` |
| Sezon takvimi | `lib/season.ts` + `.env` |
| Hisse listesi (655 BIST hissesi) | `lib/tickers.ts` |

**Getiri kuralı:** Her hisse, kayıtların kapandığı günün kapanışından alınmış sayılır (al-tut).
Portföy getirisi = Σ (mevki ağırlığı × hisse getirisi). Mevki puanları: forvet 1,5 · orta saha 1,0 · defans 0,8 · kaleci 0,5.
Fiyatlar Yahoo Finance'ın temettü ve bedelsize göre düzeltilmiş kapanışlarıdır.

## Yayına alma (bir kerelik, ~30 dk)

Gerekenler: ücretsiz **Supabase**, **Vercel** ve **X Developer** hesapları.

### 1. Veritabanı (Supabase)
1. supabase.com → New project.
2. Project Settings → Database → Connection string → **Transaction pooler** adresini kopyala (port 6543). Bu `DATABASE_URL`.
3. SQL Editor'e `db/schema.sql` içeriğini yapıştırıp çalıştır (ya da yerelde `DATABASE_URL=... npm run db:migrate`).

### 2. X uygulaması
1. developer.x.com → Projects & Apps → yeni uygulama.
2. User authentication settings → **OAuth 2.0** aç, App type: **Web App**.
3. Callback URL: `https://SITE-ADRESIN/api/auth/callback/twitter`
   Website URL: `https://SITE-ADRESIN`
4. **Client ID** → `AUTH_TWITTER_ID`, **Client Secret** → `AUTH_TWITTER_SECRET`.

> X API planları ve limitleri sık değişiyor; "Sign in with X" ve `users/me` çağrısının planında açık olduğunu kontrol et.

### 3. Vercel
1. Bu klasörü bir GitHub deposuna yükle, vercel.com → Add New → Project → depoyu seç.
2. Environment Variables'a `.env.example`'daki değişkenleri gir:
   - `NEXT_PUBLIC_SITE_URL` = sitenin adresi (ör. `https://borsailk11.com`)
   - `DATABASE_URL`, `AUTH_TWITTER_ID`, `AUTH_TWITTER_SECRET`
   - `AUTH_SECRET` = `openssl rand -base64 32` çıktısı
   - `CRON_SECRET` = rastgele uzun bir metin
   - `SEASON_NAME`, `ENTRY_OPEN`, `ENTRY_CLOSE`, `SEASON_END` (Türkiye saatiyle, `+03:00` ile)
   - `MIN_ACCOUNT_AGE_DAYS` (ör. 30)
   - `DEV_LOGIN` **girme** (production'da zaten çalışmaz)
3. Deploy. Fiyatlar her iş günü 18:45'te (`vercel.json`) otomatik çekilir.

### 4. Kontrol
- Siteye gir, X ile giriş yap, kadro kur → `/k/kullaniciadi` açılmalı.
- Bağlantıyı X'in kart önizlemesinde görmek için tweet at.
- Fiyatları elle tetiklemek: `curl -H "Authorization: Bearer CRON_SECRET" https://SITE/api/cron/prices`

## Yerelde çalıştırma

```bash
npm install
cp .env.example .env.local      # AUTH_SECRET ve CRON_SECRET doldur
npm run db:local                # ayrı terminalde açık kalsın (kurulumsuz yerel Postgres)
npm run db:migrate
npm run dev                     # http://localhost:3000
```

`DEV_LOGIN=1` ile X uygulaması olmadan "Test girişi" kutusundan istediğin kullanıcı adıyla girebilirsin.
Yerel veriyi sıfırlamak için: `.localdb` klasörünü sil, `npm run db:migrate`.

## Bilinen sınırlar
- **Fiyat kaynağı:** Yahoo Finance resmi olmayan bir API'dir; bir gün çalışmazsa `price_runs.failed` alanında görünür, cron ertesi gün tüm sezonu yeniden yazar.
  Daha sağlam bir kaynak için `lib/prices.ts` içindeki `fetchYahoo` başka bir veri sağlayıcıyla değiştirilebilir.
- **Çoklu hesap:** "1 hak" X hesabı bazındadır. Yeni açılmış hesaplar `MIN_ACCOUNT_AGE_DAYS` ile engellenir, ama birden fazla eski hesabı olan biri yine katılabilir.
- **Kayıt kapandıktan sonra listeden çıkan / işlem durdurulan hisse:** fiyat bulunamazsa getirisi 0 sayılır.
- **Yatırım tavsiyesi değildir** uyarısı sayfa altında yer alır.
