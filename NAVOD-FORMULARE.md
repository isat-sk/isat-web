# Formuláre na webe ISAT – nastavenie pre správcu

Formuláre na webe (cenová ponuka, kontakt, sťažnosti a odber noviniek) posielajú údaje na server webu (Cloudflare Worker, súbor `src/index.js`). Server:

1. uloží formulár do databázy D1 (tabuľka `formulare`),
2. pošle ho e-mailom na adresu v premennej `PRIJEMCA` (odpoveď ide priamo odosielateľovi),
3. pošle odosielateľovi automatické potvrdenie, že sme jeho správu dostali.

Kým to nie je nastavené, formuláre fungujú ako doteraz: otvoria návštevníkovi jeho e-mailový program. Web teda nie je nikdy bez formulárov.

E-maily sa posielajú cez službu **Resend** (resend.com). Ak chcete inú službu, stačí upraviť funkciu `posliEmail` v `src/index.js`.

## 1. Resend – účet a doména isat.sk

1. Založte účet na resend.com.
2. V časti **Domains** pridajte doménu `isat.sk` (región EU).
3. Resend ukáže 2–3 záznamy DNS (SPF a DKIM, prípadne MX pre subdoménu `send`). Pridajte ich do DNS domény isat.sk u **Exohostingu**. Pri existujúcom SPF záznamu treba doplniť, nie prepísať.
4. Počkajte, kým Resend doménu overí (Verified).
5. V časti **API Keys** vytvorte kľúč s právom „Sending access“ len pre doménu isat.sk.

## 2. Cloudflare – databáza

1. Cloudflare → **Storage & Databases → D1** → **Create database**, názov napr. `isat-web-formulare`.
2. V databáze otvorte **Console** a spustite obsah súboru `src/schema.sql`.
3. Skopírujte **Database ID** a doplňte do `wrangler.json` v repozitári (alebo ho pošlite, doplníme):

```json
"d1_databases": [
  { "binding": "DB", "database_name": "isat-web-formulare", "database_id": "SEM-VLOŽTE-ID" }
]
```

Databázu treba mať v `wrangler.json`, lebo každé nasadenie z GitHubu nastavenia väzieb prepíše podľa tohto súboru.

## 3. Cloudflare – premenné workera

Workers & Pages → `isat-web` → **Settings → Variables and Secrets**:

| Názov | Typ | Hodnota |
|---|---|---|
| `RESEND_API_KEY` | Secret | kľúč z Resendu |
| `PRIJEMCA` | Text | adresa, kam majú chodiť formuláre (dostanete ju od Žofie) |
| `ODOSIELATEL` | Text | napr. `ISAT, s.r.o. <web@isat.sk>` (adresa musí byť na overenej doméne) |

Vo `wrangler.json` je `"keep_vars": true`, takže nasadenie z GitHubu tieto premenné nezmaže.

## 4. Skúška

Na webe odošlite kontaktný formulár so svojím e-mailom. Má prísť správa na adresu `PRIJEMCA` aj potvrdenie na váš e-mail a vo formulári sa ukáže „Ďakujeme, vašu správu sme dostali…“.

Uložené formuláre si pozriete v D1 → Console:

```sql
SELECT * FROM formulare ORDER BY id DESC;
```

## Odporúčanie

Server posiela potvrdenie na adresu, ktorú návštevník zadá. Aby ho roboty nemohli zneužiť na posielanie e-mailov cudzím ľuďom, oplatí sa neskôr pridať ochranu Cloudflare Turnstile alebo obmedzenie počtu odoslaní (Rate Limiting). Zatiaľ to v kóde nie je.
