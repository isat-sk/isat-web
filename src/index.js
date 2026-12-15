// Server webu ISAT (Cloudflare Worker).
// Statické stránky z priečinka public obsluhuje Cloudflare sám.
// Tento kód rieši len POST /api/formular: uloží odoslaný formulár do databázy D1,
// pošle ho e-mailom na adresu PRIJEMCA a odosielateľovi pošle automatickú odpoveď.
//
// Nastavenie v Cloudflare (pozri NAVOD-FORMULARE.md):
//   DB              – databáza D1 (tabuľka zo súboru src/schema.sql)
//   RESEND_API_KEY  – tajný kľúč k službe Resend
//   PRIJEMCA        – adresa, kam prídu odoslané formuláre
//   ODOSIELATEL     – adresa odosielateľa, napr. "ISAT, s.r.o. <web@isat.sk>"
// Kým niečo z toho chýba, server vráti 503 a web použije pôvodný spôsob (otvorí e-mail návštevníka).

const TYPY = {
  kontakt: 'Ďakujeme, vašu správu sme dostali. Ozveme sa vám čo najskôr.',
  ponuka: 'Ďakujeme, vašu žiadosť o cenovú ponuku sme dostali. Ozveme sa vám čo najskôr.',
  staznost: 'Ďakujeme, vašu sťažnosť sme dostali. Prečítame si ju a ozveme sa vám na tento e-mail.',
  novinky: 'Ďakujeme, vaše prihlásenie na odber noviniek od ISAT sme dostali.'
};

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

const jeEmail = s => typeof s === 'string' && s.length <= 254 && /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(s);
const text = (s, max) => (typeof s === 'string' ? s.trim().slice(0, max) : '');

async function posliEmail(env, { komu, predmet, obsah, odpovedat }) {
  const odpoved = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env.ODOSIELATEL, to: [komu], subject: predmet, text: obsah, ...(odpovedat ? { reply_to: odpovedat } : {}) })
  });
  if (!odpoved.ok) throw new Error(`E-mail sa neodoslal (${odpoved.status}): ${await odpoved.text()}`);
}

async function formular(request, env) {
  if (!env.DB || !env.RESEND_API_KEY || !env.PRIJEMCA || !env.ODOSIELATEL) return json({ ok: false, chyba: 'nenastavene' }, 503);

  let d;
  try { d = await request.json(); } catch { return json({ ok: false, chyba: 'udaje' }, 400); }

  const typ = text(d && d.typ, 20);
  const email = text(d && d.email, 254);
  const predmet = text(d && d.predmet, 200).replace(/[\r\n]+/g, ' ');
  const obsah = text(d && d.text, 20000);
  if (!TYPY[typ] || !jeEmail(email) || !predmet || !obsah) return json({ ok: false, chyba: 'udaje' }, 400);

  const cas = new Date().toISOString();
  const { meta } = await env.DB.prepare('INSERT INTO formulare (cas, typ, email, predmet, text) VALUES (?, ?, ?, ?, ?)')
    .bind(cas, typ, email, predmet, obsah).run();

  // Formulár je uložený. E-maily sa posielajú potom; ak zlyhajú, údaje ostanú v databáze.
  try {
    await posliEmail(env, { komu: env.PRIJEMCA, predmet, obsah: `${obsah}\n\nOdoslané z webu ${cas} (záznam č. ${meta && meta.last_row_id}).`, odpovedat: email });
    await posliEmail(env, {
      komu: email,
      predmet: `Potvrdenie: ${predmet}`,
      obsah: `Dobrý deň,\n\n${TYPY[typ]}\n\nS pozdravom\nISAT, s.r.o.\n+421 911 761 114 · isat@isat.sk\n\nTento e-mail bol odoslaný automaticky.`,
      odpovedat: 'isat@isat.sk'
    });
  } catch (chyba) {
    console.error(chyba);
    return json({ ok: true, ulozene: true, email: false });
  }
  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/formular') {
      if (request.method !== 'POST') return json({ ok: false }, 405);
      return formular(request, env);
    }
    return env.ASSETS.fetch(request);
  }
};
