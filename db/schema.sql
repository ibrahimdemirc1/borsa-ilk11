-- Borsa İlk 11 veritabanı şeması (Postgres). `npm run db:migrate` ile ya da Neon SQL Editor'de çalıştırılır.

create table if not exists portfolios (
  id               serial primary key,
  x_user_id        text not null unique,          -- X hesap kimliği: herkese 1 hak
  username         text not null unique,          -- küçük harf, sayfa adresi için
  display_username text not null,
  name             text,
  avatar_url       text,
  formation        text not null,
  tickers          text[] not null,               -- mevki sırasıyla 11 hisse
  created_at       timestamptz not null default now()
);

-- Günlük düzeltilmiş kapanışlar (temettü ve bedelsize göre düzeltilmiş)
create table if not exists prices (
  ticker text not null,
  day    date not null,
  close  double precision not null,
  primary key (ticker, day)
);

-- Aylık sıralama: GitHub Actions betiği (scripts/update.ts) her iş günü yeniden hesaplar
create table if not exists standings (
  ym           text not null,                     -- 2027-03
  portfolio_id int  not null references portfolios(id) on delete cascade,
  as_of        date not null,                     -- hesapta kullanılan fiyat günü
  total        double precision not null,         -- sezon başından toplam getiri
  month_change double precision not null,         -- o ay içindeki değişim (puan)
  rank         int  not null,
  per_ticker   double precision[] not null,       -- mevki sırasıyla hisse getirileri (fiyat yoksa null)
  primary key (ym, portfolio_id)
);
create index if not exists standings_rank_idx on standings (ym, rank);

-- Son güncelleme özeti
create table if not exists price_runs (
  id      serial primary key,
  ran_at  timestamptz not null default now(),
  tickers int not null,
  failed  text[] not null default '{}'
);
