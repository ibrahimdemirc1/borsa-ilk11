-- Borsa İlk 11 veritabanı şeması (Postgres). `npm run db:migrate` ile uygulanır.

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

-- Günlük düzeltilmiş kapanışlar (temettü ve bedelsiz için düzeltilmiş)
create table if not exists prices (
  ticker text not null,
  day    date not null,
  close  double precision not null,
  primary key (ticker, day)
);
create index if not exists prices_day_idx on prices (day);

-- Son fiyat güncellemesinin özeti (sayfada "son güncelleme" göstermek için)
create table if not exists price_runs (
  id         serial primary key,
  ran_at     timestamptz not null default now(),
  tickers    int not null,
  failed     text[] not null default '{}'
);
