// ISAT – spoločné správanie stránok: menu, video v úvode, pásy log, odpočet termínov,
// filter kontaktov a formuláre cez e-mail. Všetko funguje aj bez JavaScriptu,
// skript iba pridáva pohodlie.
(function () {
  'use strict';
  var d = document;

  // Mobilné menu
  var hlavicka = d.querySelector('.hlavicka');
  var prepinac = d.querySelector('.menu-prepinac');
  if (hlavicka && prepinac) {
    prepinac.addEventListener('click', function () {
      var otvorene = hlavicka.classList.toggle('je-otvorene');
      prepinac.setAttribute('aria-expanded', otvorene ? 'true' : 'false');
    });
  }

  // Rozcestník modulov v menu: zatvorí sa klikom mimo neho alebo klávesom Esc
  var drop = d.querySelector('.nav-drop');
  if (drop) {
    d.addEventListener('click', function (e) {
      if (drop.open && !drop.contains(e.target)) drop.open = false;
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drop.open) {
        drop.open = false;
        drop.querySelector('summary').focus();
      }
    });
  }

  // Video v úvode: spustí sa iba na väčších obrazovkách a ak návštevník
  // nemá vypnuté animácie. Inak zostane statický obrázok.
  var video = d.querySelector('.uvod-video');
  var videoPrepinac = d.querySelector('.video-prepinac');
  if (video && video.dataset.src &&
      !window.matchMedia('(max-width: 640px)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.src = video.dataset.src;
    var spustenie = video.play();
    if (spustenie && spustenie.catch) spustenie.catch(function () {});
    if (videoPrepinac) {
      var popis = videoPrepinac.querySelector('.sr');
      videoPrepinac.hidden = false;
      videoPrepinac.addEventListener('click', function () {
        var zastavit = !video.paused;
        if (zastavit) { video.pause(); } else { video.play(); }
        videoPrepinac.classList.toggle('je-zastavene', zastavit);
        if (popis) popis.textContent = zastavit ? 'Spustiť video' : 'Zastaviť video';
      });
    }
  }

  // Pásy log partnerov a klientov: tlačidlo zastaví alebo znova spustí posúvanie.
  // Bez JavaScriptu sa logá posúvajú tiež a zastavia sa pri prejdení myšou.
  var logaPrepinac = d.querySelector('.loga-prepinac');
  if (logaPrepinac && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var pasy = d.querySelectorAll('.loga-pas');
    var logaZastavene = false;
    logaPrepinac.hidden = false;
    logaPrepinac.addEventListener('click', function () {
      logaZastavene = !logaZastavene;
      pasy.forEach(function (pas) { pas.classList.toggle('je-zastavene', logaZastavene); });
      logaPrepinac.textContent = logaZastavene ? 'Spustiť posúvanie' : 'Zastaviť posúvanie';
    });
  }

  // Termíny: odpočet slovami („o 13 dní“), najbližší termín ide na začiatok
  // a ak zostáva najviac 30 dní, zvýrazní sa.
  var terminy = Array.prototype.slice.call(d.querySelectorAll('[data-termin]'));
  if (terminy.length) {
    var dnes = new Date();
    dnes.setHours(0, 0, 0, 0);
    terminy.forEach(function (el) {
      var mesiacDen = el.getAttribute('data-termin').split('-');
      var datum = new Date(dnes.getFullYear(), Number(mesiacDen[0]) - 1, Number(mesiacDen[1]));
      if (datum < dnes) datum.setFullYear(datum.getFullYear() + 1);
      var dni = Math.round((datum - dnes) / 86400000);
      el.setAttribute('data-dni', dni);
      var odpocet = el.querySelector('.odpocet');
      if (odpocet) odpocet.textContent = slovami(dni);
    });
    terminy.sort(function (a, b) { return a.getAttribute('data-dni') - b.getAttribute('data-dni'); });
    var zoznam = terminy[0].parentNode;
    terminy.forEach(function (el) { zoznam.appendChild(el); });
    if (Number(terminy[0].getAttribute('data-dni')) <= 30) terminy[0].classList.add('je-naliehavy');
  }

  function slovami(n) {
    if (n === 0) return 'Dnes';
    if (n === 1) return 'Zajtra';
    if (n >= 2 && n <= 4) return 'O ' + n + ' dni';
    return 'O ' + n + ' dní';
  }

  // Filter kontaktov podľa oblasti
  var filter = d.querySelector('.filter');
  if (filter) {
    var osoby = d.querySelectorAll('.osoba');
    var skupiny = d.querySelectorAll('.skupina-osob');
    var pocet = d.querySelector('.filter-pocet');
    filter.hidden = false;
    filter.addEventListener('click', function (e) {
      var tlacidlo = e.target.closest('button');
      if (!tlacidlo) return;
      var oblast = tlacidlo.getAttribute('data-oblast');
      var zobrazene = 0;
      filter.querySelectorAll('button').forEach(function (b) {
        b.setAttribute('aria-pressed', b === tlacidlo ? 'true' : 'false');
      });
      osoby.forEach(function (el) {
        var sedi = oblast === 'vsetci' || (' ' + el.getAttribute('data-oblasti') + ' ').indexOf(' ' + oblast + ' ') > -1;
        el.hidden = !sedi;
        if (sedi) zobrazene++;
      });
      skupiny.forEach(function (s) { s.hidden = !s.querySelector('.osoba:not([hidden])'); });
      if (pocet) pocet.textContent = 'Zobrazené kontakty: ' + zobrazene;
    });
  }

  // Žiadosť o cenovú ponuku: predvyplnenie z adresy a výber úrovne
  var ponuka = d.getElementById('cenova-ponuka');
  if (ponuka) {
    var parametre = new URLSearchParams(window.location.search);
    var vyber = function (meno, id) {
      var el = ponuka.querySelector('input[name="' + meno + '"][data-id="' + id + '"]');
      if (el) el.checked = true;
      return el;
    };
    var automaticky = [];
    var nastavUroven = function (id) {
      automaticky.forEach(function (el) { el.checked = false; });
      automaticky = [];
      ponuka.querySelectorAll('input[name="moduly"]').forEach(function (el) {
        var urovne = ' ' + (el.getAttribute('data-u') || '') + ' ';
        if (urovne.indexOf(' ' + id + ' ') > -1 && !el.checked) {
          el.checked = true;
          automaticky.push(el);
        }
      });
    };
    if (parametre.get('typ')) vyber('typ', parametre.get('typ'));
    (parametre.get('modul') || '').split(',').forEach(function (m) { if (m) vyber('moduly', m); });
    (parametre.get('sluzba') || '').split(',').forEach(function (s) { if (s) vyber('sluzby', s); });
    ponuka.querySelectorAll('input[name="uroven"]').forEach(function (r) {
      r.addEventListener('change', function () { if (r.checked) nastavUroven(r.getAttribute('data-id')); });
    });
    ponuka.querySelectorAll('input[name="moduly"]').forEach(function (el) {
      el.addEventListener('change', function () {
        automaticky = automaticky.filter(function (a) { return a !== el; });
      });
    });
    if (parametre.get('uroven')) nastavUroven(parametre.get('uroven'));
  }

  // Kontakty: predvýber predmetu správy z adresy (napr. ?predmet=zlepsenie)
  var predmet = new URLSearchParams(window.location.search).get('predmet');
  var predmetVolba = predmet && d.querySelector('#k-predmet option[data-id="' + predmet + '"]');
  if (predmetVolba) predmetVolba.selected = true;

  // Galéria screenshotov: šípky, počítadlo a potiahnutie prstom
  d.querySelectorAll('[data-galeria]').forEach(function (g) {
    var pas = g.querySelector('.galeria-pas');
    var spat = g.querySelector('.galeria-tlacidlo--spat');
    var dalej = g.querySelector('.galeria-tlacidlo--dalej');
    var pocet = g.querySelector('.galeria-pocet');
    var n = pas.children.length;
    var aktualny = function () { return Math.round(pas.scrollLeft / pas.clientWidth); };
    var obnov = function () {
      var i = aktualny();
      spat.disabled = i <= 0;
      dalej.disabled = i >= n - 1;
      if (pocet) pocet.textContent = (i + 1) + ' / ' + n;
    };
    var chod = function (i) { pas.scrollTo({ left: i * pas.clientWidth }); };
    spat.addEventListener('click', function () { chod(aktualny() - 1); });
    dalej.addEventListener('click', function () { chod(aktualny() + 1); });
    pas.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); chod(aktualny() - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); chod(aktualny() + 1); }
    });
    pas.addEventListener('scroll', obnov, { passive: true });
    obnov();
  });

  // Formuláre: z vyplnených polí zostavia prehľadný e-mail a otvoria ho
  // v e-mailovom programe návštevníka.
  d.querySelectorAll('form[data-mailto]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var riadky = [form.getAttribute('data-nadpis').toUpperCase(), ''];
      form.querySelectorAll('[data-cast]').forEach(function (cast) {
        var nazov = cast.getAttribute('data-cast');
        if (nazov) riadky.push(nazov.toUpperCase());
        cast.querySelectorAll('input, textarea, select').forEach(function (el) {
          if (el.hasAttribute('data-suhlas')) return;
          if (el.type === 'checkbox' || el.type === 'radio') {
            if (el.checked) riadky.push('  • ' + el.value);
            return;
          }
          var label = form.querySelector('label[for="' + el.id + '"]');
          var meno = label ? label.textContent.replace(/\*/g, '').trim() : el.name;
          riadky.push(meno + ': ' + (el.value.trim() || '–'));
        });
        riadky.push('');
      });
      var suhlas = form.querySelector('[data-suhlas]');
      if (suhlas && suhlas.checked) riadky.push('Súhlas so spracúvaním osobných údajov: áno');

      var predmet = form.getAttribute('data-predmet');
      var typ = form.querySelector('input[name="typ"]:checked');
      if (typ && typ.getAttribute('data-predmet')) predmet = typ.getAttribute('data-predmet');
      var polePredmetu = form.getAttribute('data-predmet-pole');
      var hodnota = polePredmetu && d.getElementById(polePredmetu);
      if (hodnota && hodnota.value.trim()) predmet += ' – ' + hodnota.value.trim();

      var stav = form.querySelector('.stav-formulara');
      var ukaz = function (sprava) { if (stav) { stav.hidden = false; stav.textContent = sprava; } };

      // Záloha: ak server formuláre ešte neprijíma, otvorí sa e-mailový program ako doteraz.
      var cezEmail = function () {
        window.location.href = 'mailto:' + form.getAttribute('data-mailto') +
          '?subject=' + encodeURIComponent(predmet) +
          '&body=' + encodeURIComponent(riadky.join('\n'));
        ukaz(form.getAttribute('data-hlaska') ||
          'Otvoril sa váš e-mailový program s vyplnenou správou. Stačí ju odoslať. ' +
          'Ak sa nič neotvorilo, napíšte nám na isat@isat.sk alebo zavolajte na +421 911 761 114.');
      };

      // Odoslanie na server: údaje sa uložia, prídu nám e-mailom a odosielateľovi príde potvrdenie.
      var email = form.querySelector('input[type="email"]');
      var tlacidlo = form.querySelector('[type="submit"]');
      if (!window.fetch || !email) { cezEmail(); return; }
      if (tlacidlo) tlacidlo.disabled = true;
      ukaz('Odosielame…');
      fetch('/api/formular', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ typ: form.getAttribute('data-typ'), email: email.value.trim(), predmet: predmet, text: riadky.join('\n') })
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; });
      }).then(function (o) {
        if (tlacidlo) tlacidlo.disabled = false;
        if (o.j.ok) {
          var adresa = email.value.trim();
          form.reset();
          ukaz(o.j.email === false
            ? 'Ďakujeme, vašu správu sme dostali.'
            : 'Ďakujeme, vašu správu sme dostali. Potvrdenie sme vám poslali na ' + adresa + '.');
        } else if (o.status === 400) {
          ukaz('Správu sa nepodarilo odoslať. Skontrolujte, prosím, e-mailovú adresu a vyplnené polia.');
        } else {
          cezEmail();
        }
      }).catch(function () {
        if (tlacidlo) tlacidlo.disabled = false;
        cezEmail();
      });
    });
  });
})();
