# stats – vlastní analytika návštěv (Cloudflare Worker + D1)

- Měřicí skript na webu: `<script defer src="https://stats.<účet>.workers.dev/s.js"></script>`
- Přehled: `https://stats.<účet>.workers.dev/` (heslo = secret `DASH_PASSWORD`, jméno libovolné)
- Data: D1 databáze `stats` (EU). Bez cookies a bez IP adres; denní anonymní otisk návštěvníka se solí,
  která se každý den mění a maže (cron), takže návštěvy nejde propojit mezi dny ani weby. Boti se nezapisují.
- Uchování: záznamy návštěv starší než 24 měsíců maže denní cron (stejná doba je v zásadách ochrany údajů portfolia).
- Povolené weby: `ALLOWED_HOSTS` ve wrangler.toml (jongold83.github.io se dělí podle první složky: github:portfolio …).

Založení: `npx wrangler d1 create stats --location weur --jurisdiction eu`, ID doplnit do wrangler.toml,
`npx wrangler d1 execute stats --remote --file schema.sql`, `npx wrangler deploy`, v dashboardu nastavit secret DASH_PASSWORD.
Free úroveň: Workers 100 000 požadavků/den (sdílené s ostatními Workery účtu), D1 5 GB a 100 000 zápisů/den.
