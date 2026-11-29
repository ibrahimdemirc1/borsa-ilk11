# Borsa İlk 11

Kullanıcılar X hesabıyla giriş yapıp 11 BIST hissesinden "ilk 11" kurar, kadrosunu X'te paylaşır.
Kayıt 10 gün açık kalır, sonra kadrolar kilitlenir; her ay getiriler lig tablosunda açıklanır, yıl sonunda şampiyon belli olur.

Tamamen **ücretsiz** planlarla çalışır: Cloudflare Workers (site) + Neon (veritabanı) + GitHub Actions (günlük fiyat güncellemesi).

## Nasıl çalışır

```
Kullanıcı ──► Cloudflare Worker (Next.js) ──► Neon Postgres  ◄── GitHub Actions (her iş günü 18:45)
                    │                                              Yahoo Finance'ten fiyat çeker,
                    └──► Cloudflare KV (kadro görselleri)          aylık sıralamayı hesaplar
```

- **Kadro görseli** kullanıcının tarayıcısında çizilir (`lib/draw.ts`). Kayıt anında 1200×630 JPEG olarak KV'ye yüklenir,
  `/k/kullanici/kart.jpg` adresinden X kartı olarak sunulur. (Cloudflare'in ücretsiz planı sunucuda görsel çizmeye yetmez.)
- **Fiyatlar ve sıralama** sitede hesaplanmaz; GitHub Actions'taki `scripts/update.ts` her iş günü hesaplayıp `standings` tablosuna yazar.
  Site yalnızca hazır tabloyu okur.

| Parça | Dosya |
|---|---|
| X ile giriş (Auth.js, OAuth 2.0) | `auth.ts` |
| Kadro kurma ekranı | `app/Builder.tsx`, `app/page.tsx` |
| Kayıt (hesap başına 1 hak, yalnızca kayıt döneminde) | `app/api/portfolio/route.ts` |
| Kadro görseli (tarayıcıda) / KV'de saklama | `lib/draw.ts`, `lib/cards.ts` |
| Kişisel sayfa `/k/kullaniciadi` | `app/k/[username]/` |
| Lig tablosu `/lig?ay=2027-03` | `app/lig/page.tsx` |
| Günlük fiyat + sıralama | `scripts/update.ts`, `.github/workflows/update.yml` |
| Diziliş ve mevki ağırlıkları | `lib/formations.ts` |
| Sezon takvimi | `lib/season.ts` + ortam değişkenleri |
| Hisse listesi (630 BIST hissesi) | `lib/tickers.ts` |

**Getiri kuralı:** Her hisse, kayıtların kapandığı günün kapanışından alınmış sayılır (al-tut).
Portföy getirisi = Σ (mevki ağırlığı × hisse getirisi). Mevki puanları: forvet 1,5 · orta saha 1,0 · defans 0,8 · kaleci 0,5.
Fiyatlar Yahoo Finance'ın temettü ve bedelsize göre düzeltilmiş kapanışlarıdır.

---

## Yayına alma (bir kerelik, ~30 dk)

Gerekenler: **GitHub**, **Cloudflare**, **Neon** ve **X Developer** hesapları (hepsi ücretsiz).
Bilgisayarda Node.js 24+ kurulu olmalı. Önce proje klasöründe: `npm install`

### 1. Veritabanı (Neon)
1. neon.tech → Sign up (GitHub ile) → New project (bölge: **Europe (Frankfurt)**).
2. Dashboard → **Connect** → bağlantı adresini kopyala (`postgresql://...neon.tech/...?sslmode=require`). Bu `DATABASE_URL`.
3. Sol menü **SQL Editor** → `db/schema.sql` dosyasının içeriğini yapıştır → **Run**.

### 2. Cloudflare
```bash
npx wrangler login
```
Tarayıcıda açılan sayfada izin ver. Sonra görseller için bir KV alanı oluştur:
```bash
npx wrangler kv namespace create CARDS
```
Çıktıdaki `id` değerini `wrangler.jsonc` dosyasında `BURAYA_KV_ID` yerine yaz.

İlk yayın (site adresini öğrenmek için):
```bash
npm run deploy
```
Çıktıda `https://borsa-ilk11.<hesabın>.workers.dev` gibi bir adres görünür. Bu **site adresin**.

### 3. X uygulaması
1. developer.x.com → Projects & Apps → yeni uygulama.
2. User authentication settings → **OAuth 2.0** aç, App type: **Web App**.
3. Callback URL: `https://SITE-ADRESIN/api/auth/callback/twitter`
   Website URL: `https://SITE-ADRESIN`
4. **Client ID** ve **Client Secret** değerlerini bir kenara not et.

> X API planları ve limitleri sık değişiyor; "Sign in with X" ve `users/me` çağrısının planında açık olduğunu kontrol et.

### 4. Canlı ayarları Cloudflare'e gir
Her komut değeri sorar; yapıştırıp Enter'a bas:
```bash
npx wrangler secret put DATABASE_URL
npx wrangler secret put AUTH_SECRET          # değer: `openssl rand -base64 32` çıktısı
npx wrangler secret put AUTH_TWITTER_ID
npx wrangler secret put AUTH_TWITTER_SECRET
npx wrangler secret put SITE_URL             # ör. https://borsa-ilk11.hesabin.workers.dev
npx wrangler secret put SEASON_NAME          # ör. 2027
npx wrangler secret put ENTRY_OPEN           # ör. 2026-12-20T00:00:00+03:00
npx wrangler secret put ENTRY_CLOSE          # ör. 2026-12-30T23:59:59+03:00
npx wrangler secret put SEASON_END           # ör. 2027-12-31
npx wrangler secret put MIN_ACCOUNT_AGE_DAYS # ör. 30
```
Sonra tekrar yayınla: `npm run deploy`

### 5. Günlük güncelleme (GitHub Actions)
1. Projeyi GitHub'a yükle (private depo olabilir).
2. Depo → Settings → Secrets and variables → Actions:
   - **Secrets** sekmesi → `DATABASE_URL` (Neon adresi)
   - **Variables** sekmesi → `SEASON_NAME`, `ENTRY_OPEN`, `ENTRY_CLOSE`, `SEASON_END` (Cloudflare'dekiyle **aynı** değerler)
3. Actions sekmesi → "Günlük güncelleme" → **Run workflow** ile bir kez elle çalıştırıp yeşil olduğunu gör.
   Sonrasında her iş günü 18:45'te kendiliğinden çalışır.

> GitHub, 60 gün hiç değişiklik olmayan depolarda zamanlanmış görevleri durdurur. Sezon boyunca Actions sekmesinden
> uyarı gelirse "Enable workflow" demen yeterli.

### 6. Kontrol
- Siteye gir, X ile giriş yap, kadro kur → `/k/kullaniciadi` açılmalı.
- Tweet at; bağlantının altında kadro görseli kart olarak görünmeli.

---

## Yerelde çalıştırma

```bash
npm install
cp .env.example .env.development.local   # AUTH_SECRET'i doldur
npm run db:local                         # ayrı terminalde açık kalsın (kurulumsuz yerel Postgres)
npm run db:migrate
npm run dev                              # http://localhost:3000
npm run update                           # fiyatları çekip sıralamayı hesaplar (kayıt dönemi bittiyse)
```

`DEV_LOGIN=1` ile X uygulaması olmadan "Test girişi" kutusundan istediğin kullanıcı adıyla girebilirsin.
Yerel veriyi sıfırlamak için `.localdb` klasörünü sil ve `npm run db:migrate` çalıştır.

Cloudflare ortamında denemek için: `.env.development.local` dosyasını `.dev.vars` adıyla kopyala, sonuna `NEXTJS_ENV=development` ekle,
`npx opennextjs-cloudflare build && npx wrangler dev`.

## Yönetim

Uygunsuz bir kadroyu/görseli kaldırmak için:
```bash
npx wrangler kv key delete --binding CARDS --remote "card:kullaniciadi"
```
ve Neon SQL Editor'de: `delete from portfolios where username = 'kullaniciadi';`

## Ücretsiz plan sınırları
- **Cloudflare Workers:** günde 100.000 istek. **KV:** günde 1.000 yazma → günde en fazla ~1.000 yeni kadro görseli
  (sınır aşılırsa kadro yine kaydedilir, X kartında genel görsel görünür). 1 GB depolama (~10.000 görsel).
- **Neon:** 0,5 GB veritabanı — on binlerce kadroya yeter.
- **GitHub Actions:** private depoda ayda 2.000 dakika; günlük güncelleme birkaç dakika sürer.

## Bilinen sınırlar
- **Fiyat kaynağı:** Yahoo Finance resmi olmayan bir API'dir. Fiyatı Yahoo'da bulunmayan 25 hisse listeden çıkarıldı
  (`lib/tickers.ts` → `NO_PRICE`). Güncelleme bir gün başarısız olursa ertesi gün tüm sezon yeniden yazılır.
- **Çoklu hesap:** "1 hak" X hesabı bazındadır. Yeni açılmış hesaplar `MIN_ACCOUNT_AGE_DAYS` ile engellenir,
  ama birden fazla eski hesabı olan biri yine katılabilir.
- **Görsel tarayıcıda üretildiği için** teknik bilgisi olan biri kendi kartına farklı bir görsel yükleyebilir
  (boyut ve biçim kontrol edilir). Böyle bir durumda "Yönetim" bölümündeki komutla kaldırılabilir.
- **Yatırım tavsiyesi değildir** uyarısı sayfa altında yer alır.
