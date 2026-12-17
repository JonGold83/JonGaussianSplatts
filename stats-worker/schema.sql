-- Návštěvy (jeden řádek = jedno zobrazení stránky). Bez IP adres a cookies.
CREATE TABLE IF NOT EXISTS hits (
  ts INTEGER NOT NULL,      -- unixový čas (s)
  day TEXT NOT NULL,        -- YYYY-MM-DD (UTC)
  site TEXT NOT NULL,       -- např. intervideopro.cz, github:portfolio, github:JonGaussianSplatts
  path TEXT NOT NULL,
  ref TEXT,                 -- doména odkazující stránky (bez cesty), prázdné = přímý vstup
  country TEXT,
  device TEXT,              -- desktop / mobil / tablet
  browser TEXT,
  os TEXT,
  lang TEXT,
  vid TEXT                  -- denní anonymní otisk návštěvníka (hash s denně měněnou solí), mezi dny nepropojitelný
);
CREATE INDEX IF NOT EXISTS idx_hits_site_day ON hits(site, day);
CREATE TABLE IF NOT EXISTS salts (day TEXT PRIMARY KEY, salt TEXT NOT NULL);
