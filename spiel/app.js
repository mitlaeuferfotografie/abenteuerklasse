/* Abenteuerklasse – Oberfläche und Ablauf an der Tafel. */
(function () {
  const HK = window.HK, L = HK.logik, R = HK.REGELN, G = HK.grafik;
  const Z = (HK.zustand = L.laden());
  const $ = (s, w = document) => w.querySelector(s);

  // modus: 'ruhe' | 'menu' | 'vorbereitung' | 'stunde' | 'rueckschau'
  let modus = 'ruhe';
  let aktivId = null;
  let letzteEingabe = Date.now();
  let undo = null;
  let skip = false;

  const gruppe = () => Z.gruppen.find((g) => g.id === aktivId);
  const speichern = () => { if (!L.speichern(Z)) console.warn('Speichern im Browser nicht möglich'); };
  const pause = (ms) => new Promise((r) => setTimeout(r, skip ? 0 : ms));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mischen = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Höhe der festen Bühne in Bildpunkten (nicht des Fensters)
  const hoehe = () => $('#app').clientHeight;
  const schaerfe = () => Math.ceil((hoehe() * (window.devicePixelRatio || 1)) / 120); // ändert sich das, werden Figuren neu und scharf gezeichnet
  const formatSetzen = () => { document.documentElement.dataset.format = Z.format === '4:3' ? '4:3' : '16:9'; };
  const neuStarten = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); };

  /* ---------- Modal-Helfer ---------- */
  function modal(html, opt = {}) {
    const m = $('#modal');
    m.classList.remove('versteckt');
    m.classList.toggle('dunkel', !!opt.dunkel);
    const k = $('#modalKarte');
    k.innerHTML = html;
    k.onclick = null;
    return k;
  }
  function modalZu() { $('#modal').classList.add('versteckt'); $('#modalKarte').innerHTML = ''; }
  function hinweis(titel, html, knopf = 'OK') {
    return new Promise((res) => {
      const k = modal(`<h2>${titel}</h2>${html}<div class="zeile"><button class="knopf blau" id="hOk">${knopf}</button></div>`);
      $('#hOk', k).onclick = () => { modalZu(); res(); };
    });
  }
  function frage(titel, html, ja = 'Ja', nein = 'Abbrechen') {
    return new Promise((res) => {
      const k = modal(`<h2>${titel}</h2>${html}<div class="zeile"><button class="knopf zweit" id="fNein">${nein}</button><button class="knopf rot" id="fJa">${ja}</button></div>`);
      $('#fJa', k).onclick = () => { modalZu(); res(true); };
      $('#fNein', k).onclick = () => { modalZu(); res(false); };
    });
  }
  function banner(gross, unter, ms = 2300, oben = false) {
    const b = $('#banner');
    b.classList.toggle('oben', oben); // klein unter der Kopfleiste, damit die Figuren frei bleiben
    b.innerHTML = `<div class="gross">${gross}</div>${unter ? `<div class="unter">${unter}</div>` : ''}`;
    b.classList.remove('versteckt');
    return pause(ms).then(() => b.classList.add('versteckt'));
  }

  /* ---------- Würfel-Grafik ---------- */
  // Jede Würfelseite zeigt ein Ereignis: die vier Eigenschaften, die Vier-Werte-Probe, den Glückstag
  const KLEE = `<svg viewBox="0 0 64 64"><g stroke="#17121f" stroke-width="3" fill="#3aa35a"><circle cx="22" cy="22" r="12"/><circle cx="42" cy="22" r="12"/><circle cx="22" cy="40" r="12"/><circle cx="42" cy="40" r="12"/></g><path d="M32,32 Q36,48 46,58" fill="none" stroke="#17121f" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="31" r="5" fill="#ffcf3a" stroke="#17121f" stroke-width="2.5"/></svg>`;
  function wuerfelSeite(i) {
    const ev = HK.EREIGNISSE[i];
    if (ev.wert) { const w = HK.wert(ev.wert); return G.symbol(w.id, w.farbe); }
    if (ev.id === 'vier') return `<div class="vier">${HK.WERTE.map((w) => G.symbol(w.id, w.farbe)).join('')}</div>`;
    return KLEE;
  }
  const miniWuerfel = (i) => `<div class="mini-wuerfel">${wuerfelSeite(i)}</div>`;

  /* ---------- Schauplatz ---------- */
  let ortJetzt = null;
  function setzeOrt(klasse) {
    if (ortJetzt === klasse) return;
    ortJetzt = klasse;
    $('#szene').innerHTML = G.szene(klasse);
  }

  /* ---------- Start ---------- */
  function init() {
    formatSetzen();
    window.addEventListener('resize', groesseGeaendert);
    setzeOrt('ritter');
    $('#ruheWappen').innerHTML = G.wappen();
    $('#werte').innerHTML = HK.WERTE.map((w) => `<div class="wert-kachel" role="button" tabindex="0" aria-label="${w.name}: Was bedeutet das?" data-wert="${w.id}" style="--wf:${w.farbe}">${G.symbol(w.id, w.farbe)}<b>0</b></div>`).join('');
    $('#lehrerRand').innerHTML =
      HK.WERTE.map((w) => `<button class="lk" data-wert="${w.id}" style="--wf:${w.farbe}" aria-label="${w.name}">${G.symbol(w.id, w.farbe)}</button>`).join('') +
      `<button id="endeKnopf" aria-label="Stunde beenden"><span>Stunde<br>beenden<br><small>halten</small></span></button>`;

    $('#lehrerRand').addEventListener('pointerdown', (e) => {
      if (e.target.closest('.undo')) { e.preventDefault(); rueckgaengig(); return; }
      const b = e.target.closest('.lk');
      if (b) { e.preventDefault(); punkt(b.dataset.wert, b); }
    });

    tippsAn();

    const ende = $('#endeKnopf');
    ende.addEventListener('pointerdown', (e) => { e.preventDefault(); ende.classList.add('haelt'); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => ende.addEventListener(t, () => ende.classList.remove('haelt')));
    ende.addEventListener('animationend', () => { ende.classList.remove('haelt'); if (modus === 'stunde') stundeBeenden(); });

    const ecke = $('#ecke');
    let eckeTimer = null;
    ecke.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      ecke.classList.add('laedt');
      eckeTimer = setTimeout(() => { ecke.classList.remove('laedt'); eckeAktion(); }, 1200);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => ecke.addEventListener(t, () => { clearTimeout(eckeTimer); ecke.classList.remove('laedt'); }));

    document.addEventListener('pointerdown', () => { letzteEingabe = Date.now(); }, true);
    document.addEventListener('keydown', () => { letzteEingabe = Date.now(); }, true);
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    $('#rsSkip').onclick = () => { skip = true; };
    $('#rsWeg').onclick = () => rsZeigen(false);
    $('#rsHer').onclick = () => rsZeigen(true);
    setInterval(waechter, 5000);

    zeigeRuhe();
    if (!MIT_CODE) {
      $('#ruheHinweis').textContent = 'Tippe auf den Bildschirm, um zu starten';
      $('#ruhe').addEventListener('click', () => { if (modus === 'ruhe') lehrerMenue(); });
    } else if (!Z.pin) ersteinrichtung();
    else if (new URLSearchParams(location.search).get('code') === 'neu') codeVergessen();
  }
  // Code vergessen: Adresse mit ?code=neu öffnen. Die Spielstände bleiben erhalten.
  async function codeVergessen() {
    modus = 'menu';
    history.replaceState(null, '', location.pathname);
    Z.pin = await codeFestlegen();
    speichern();
    lehrerMenue();
  }

  /* false = Testbetrieb: Dann reicht ein Tippen auf den Startbildschirm, ohne Lehrer-Code. */
  const MIT_CODE = true;

  function eckeAktion() {
    if (modus === 'ruhe' && !MIT_CODE) lehrerMenue();
    else if (modus === 'ruhe') pinAbfrage().then((ok) => ok && lehrerMenue());
    else if (modus === 'stunde') stundenMenue();
  }

  function waechter() {
    const jetzt = Date.now();
    if ((modus === 'menu' || modus === 'vorbereitung') && MIT_CODE && Z.pin && jetzt - letzteEingabe > R.sperreLeerlaufMin * 60000) sperren();
    // Rückschau bleibt nicht offen stehen, sonst käme man über „Nächste Gruppe“ ins Lehrermenü
    if (modus === 'rueckschau' && MIT_CODE && jetzt - letzteEingabe > R.sperreLeerlaufMin * 60000) { const b = $('#rsFuss [data-x=sperren]'); if (b) { modalZu(); b.click(); } }
    if (modus === 'stunde') {
      const g = gruppe();
      if (g && g.offeneStunde && jetzt - g.offeneStunde.start > R.lehrerOffenMin * 60000) sperren();
    }
  }

  function sperren() {
    modalZu();
    $('#verw').classList.add('versteckt');
    buehneRuht(false);
    undoWeg();
    modus = 'ruhe';
    aktivId = null;
    zeigeRuhe();
  }

  function zeigeRuhe() {
    setzeOrt('ritter');
    delete $('#app').dataset.klasse;
    $('#buehne').classList.add('versteckt');
    $('#ruhe').classList.remove('versteckt');
    $('#rueckschau').classList.add('versteckt');
    $('#rsHer').classList.add('versteckt');
    vorschauWeg();
    $('#banner').classList.add('versteckt');
    $('#lehrerRand').classList.add('versteckt');
    $('#szene').classList.remove('kampf');
  }

  /* ---------- Lehrer-Code ---------- */
  function pinEingabe(titel, abbrechbar = true) {
    return new Promise((res) => {
      let eingabe = '';
      const ziffern = mischen([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
      const k = modal(
        `<h2>${titel}</h2><div class="pin-punkte">${'<i></i>'.repeat(4)}</div><div class="pin-feld">` +
        ziffern.slice(0, 9).map((z) => `<button data-z="${z}">${z}</button>`).join('') +
        `<button class="neben" data-x="abbr" ${abbrechbar ? '' : 'style="visibility:hidden"'}>Abbrechen</button>` +
        `<button data-z="${ziffern[9]}">${ziffern[9]}</button><button class="neben" data-x="weg">Löschen</button></div>`
      );
      const punkte = () => k.querySelectorAll('.pin-punkte i').forEach((p, i) => p.classList.toggle('voll', i < eingabe.length));
      k.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b || !k.contains(b)) return;
        if (b.dataset.x === 'abbr') { modalZu(); res(null); return; }
        if (b.dataset.x === 'weg') { eingabe = eingabe.slice(0, -1); punkte(); return; }
        eingabe += b.dataset.z;
        punkte();
        if (eingabe.length === 4) setTimeout(() => res(eingabe), 120);
      };
    });
  }
  async function pinAbfrage() {
    let titel = 'Lehrer-Code';
    for (;;) {
      const c = await pinEingabe(titel);
      if (c === null) return false;
      if (c === Z.pin) { modalZu(); return true; }
      titel = 'Falscher Code, noch einmal';
      neuStarten($('#modalKarte'), 'wackeln');
    }
  }
  async function codeFestlegen() {
    let titel = 'Neuer Lehrer-Code';
    for (;;) {
      const a = await pinEingabe(titel, false);
      const b = await pinEingabe('Code wiederholen', false);
      if (a === b) { modalZu(); return a; }
      titel = 'Nicht gleich. Bitte neu festlegen';
    }
  }
  async function ersteinrichtung() {
    modus = 'menu';
    await hinweis('Willkommen bei Abenteuerklasse!',
      `<p>Lege zuerst einen 4-stelligen Lehrer-Code fest.</p><p>So entsperrst du die App später:<br><b>Lange in die linke obere Ecke drücken</b>, dann den Code eingeben.</p><p class="hinweistext">Die Ziffern stehen jedes Mal an anderer Stelle, damit die Kinder den Code nicht abschauen können.</p>`,
      'Code festlegen');
    Z.pin = await codeFestlegen();
    speichern();
    lehrerMenue();
  }

  /* ---------- Lehrer-Menü ---------- */
  function gruppenKarten(zusatz) {
    return `<div class="gruppen">${Z.gruppen.map((g, i) =>
      `<button data-id="${g.id}" data-klasse="${esc(g.held.klasse)}"><span class="portrait">${G.held({ look: g.held.look, ausr: g.ausr, id: 'gk' + i, effekte: false, viewBox: '-72 -262 144 144', heldenKlasse: g.held.klasse })}</span>` +
      `<span class="text">${esc(g.name)}<em>${esc(g.held.name)}<br>${HK.klassenName(g.held.klasse, g.held.look)} · Level ${g.level}</em>${zusatz(g)}</span></button>`).join('')}</div>`;
  }
  function lehrerMenue() {
    modus = 'menu';
    const liste = Z.gruppen.length
      ? gruppenKarten((g) => (g.offeneStunde ? '<small>Rückschau offen</small>' : ''))
      : `<p>Noch keine Gruppe angelegt. Lege mit „Neue Gruppe“ eure erste Figur an.</p>`;
    const k = modal(
      `<h2>Welche Gruppe ist jetzt dran?</h2>${liste}<div class="zeile">` +
      `<button class="knopf blau" data-x="neu">+ Neue Gruppe</button>${Z.gruppen.length ? '<button class="knopf zweit" data-x="ausr">Ausrüstung</button><button class="knopf zweit" data-x="buch">Abenteuerbuch</button>' : ''}<button class="knopf zweit" data-x="einst">Einstellungen</button>` +
      `<button class="knopf zweit" data-x="voll">Vollbild</button><button class="knopf zweit" data-x="sperren">Sperren</button></div>`
    );
    k.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || !k.contains(b)) return;
      if (b.dataset.id) stundeStarten(b.dataset.id);
      else if (b.dataset.x === 'neu') gruppeFormular();
      else if (b.dataset.x === 'ausr') gruppenWahl('Wessen Ausrüstung?', ausruestungKammer);
      else if (b.dataset.x === 'buch') gruppenWahl('Wessen Abenteuerbuch?', (g) => heldenbuch(g, lehrerMenue));
      else if (b.dataset.x === 'einst') einstellungen();
      else if (b.dataset.x === 'voll') { const d = document.documentElement; (d.requestFullscreen || d.webkitRequestFullscreen || (() => {})).call(d); }
      else if (b.dataset.x === 'sperren') sperren();
    };
  }

  function stundenMenue() {
    const g = gruppe();
    const k = modal(
      `<h2>Stunde läuft: ${esc(g.name)}</h2><div class="zeile">` +
      `<button class="knopf blau" data-x="weiter">Weiter</button><button class="knopf zweit" data-x="ton">Ton: ${Z.ton ? 'an' : 'aus'}</button>` +
      `<button class="knopf zweit" data-x="pause">Pausieren und sperren</button></div>` +
      `<p class="hinweistext">Beim Pausieren bleibt die Stunde offen. Die Rückschau wird nachgeholt, sobald du diese Gruppe wieder auswählst.</p>`
    );
    k.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || !k.contains(b)) return;
      if (b.dataset.x === 'ton') { Z.ton = !Z.ton; speichern(); b.textContent = `Ton: ${Z.ton ? 'an' : 'aus'}`; HK.klang.klick(); }
      else if (b.dataset.x === 'pause') sperren();
      else if (b.dataset.x === 'weiter') modalZu();
    };
  }

  function gruppenWahl(titel, dann) {
    if (Z.gruppen.length === 1) return dann(Z.gruppen[0]);
    const k = modal(
      `<h2>${titel}</h2>${gruppenKarten(() => '')}` +
      `<div class="zeile"><button class="knopf zweit" data-x="zurueck">Zurück</button></div>`
    );
    k.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || !k.contains(b)) return;
      if (b.dataset.id) dann(Z.gruppen.find((g) => g.id === b.dataset.id));
      else lehrerMenue();
    };
  }

  /* ---------- Ausrüstungskammer ---------- */
  const kurzBonus = (b) => (b.art === 'wert' ? `+1 ${HK.wert(b.wert).name}` : b.art === 'schaden' ? `+${b.n} Schaden` : 'Truhenglück');
  function ausruestungKammer(g) {
    if (g.offeneStunde) {
      return hinweis('Erst die Rückschau', `<p>Bei ${esc(g.name)} ist noch eine Stunde offen. Umziehen geht erst nach der Rückschau.</p>`).then(lehrerMenue);
    }
    let platz = (HK.PLAETZE.find((pl) => L.gefunden(g, pl.id).length > 1) || HK.PLAETZE[0]).id;
    const zeichne = () => {
      const look = g.held.look;
      // aktive Boni
      const boni = [];
      HK.PLAETZE.forEach((pl) => {
        const t = g.ausr[pl.id];
        if (t >= 0) { const it = HK.item(pl.id, t, g.held.klasse); if (it.bonus) boni.push(kurzBonus(it.bonus)); }
      });
      const setTeile = HK.SET.plaetze.filter((s) => g.ausr[s] >= HK.SET.stufe).length;
      const setGefunden = HK.SET.plaetze.filter((s) => L.besteStufe(g, s) >= HK.SET.stufe).length;
      if (setGefunden > 0) boni.push(setTeile === HK.SET.plaetze.length ? `${HK.SET.name} komplett: +${HK.SET.bonus}` : `${HK.SET.name}: ${setTeile} von ${HK.SET.plaetze.length} Teilen`);
      const reiter = HK.PLAETZE.map((pl) => {
        const t = g.ausr[pl.id], n = L.gefunden(g, pl.id).length;
        return `<button class="kammer-reiter${pl.id === platz ? ' an' : ''}" data-platz="${pl.id}"><div class="bild">${t >= 0 ? G.itemVorschau(pl.id, t, look, g.held.klasse) : ''}</div><span>${pl.name}</span><small>${n} gefunden</small></button>`;
      }).join('');
      const stufen = L.gefunden(g, platz);
      const teile = stufen.length
        ? stufen.map((t) => {
          const it = HK.item(platz, t, g.held.klasse), sel = it.seltenheit;
          return `<button class="kammer-teil${g.ausr[platz] === t ? ' an' : ''}" data-t="${t}" style="--selt:${sel.farbe}">` +
            `<div class="selt" style="color:${sel.id === 'gewoehnlich' ? '#777' : sel.farbe}">${sel.name}</div>` +
            `<div class="bild">${G.itemVorschau(platz, t, look, g.held.klasse)}</div><span>${esc(it.name)}</span><small>${it.bonus ? HK.bonusText(it.bonus) : 'nur Aussehen'}</small></button>`;
        }).join('')
        : `<div class="kammer-leer">Für diesen Platz wurde noch nichts gefunden.</div>`;
      const k = modal(
        `<h2>Ausrüstung: ${esc(g.held.name)}</h2>` +
        `<div class="kammer"><div class="kammer-held">${G.szene(g.held.klasse, 'kas')}${G.held({ look, ausr: g.ausr, id: 'kammer', effekte: false, viewBox: '-175 -350 300 362', heldenKlasse: g.held.klasse })}</div>` +
        `<div class="kammer-rechts"><div class="kammer-reiterleiste">${reiter}</div><div class="kammer-teile">${teile}</div>` +
        `<div class="kammer-boni"><b>Aktive Boni:</b> ${boni.length ? boni.join(' · ') : 'noch keine'}</div></div></div>` +
        `<div class="zeile" style="margin-top:calc(var(--h) * 1.6)"><button class="knopf blau" data-x="fertig">Fertig</button></div>`
      );
      G.belebe($('.kammer-held .held-svg', k));
      HK.stift.backe($('.kammer-held .held-svg', k));
      k.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b || !k.contains(b)) return;
        if (b.dataset.platz) { platz = b.dataset.platz; HK.klang.klick(); zeichne(); }
        else if (b.dataset.t !== undefined) {
          const t = +b.dataset.t;
          if (g.ausr[platz] === t) return;
          g.ausr[platz] = t;
          speichern();
          HK.klang.klick();
          zeichne();
        } else if (b.dataset.x === 'fertig') lehrerMenue();
      };
    };
    zeichne();
  }

  /* ---------- Abenteuerbuch: Sammelalbum einer Gruppe ---------- */
  const BUCH = `<svg viewBox="0 0 64 64"><g stroke="#17121f" stroke-width="3.4" stroke-linejoin="round"><path d="M32,16 Q20,8 6,12 V50 Q20,46 32,54 Q44,46 58,50 V12 Q44,8 32,16Z" fill="#b5482f"/><path d="M32,17 Q22,11 11,14 V45 Q22,42 32,49 Q42,42 53,45 V14 Q42,11 32,17Z" fill="#fff6dc"/><path d="M32,17 V49" fill="none"/></g><path d="M21,20 l2.6,5.4 5.9,.8 -4.3,4.1 1.1,5.9 -5.3,-2.8 -5.3,2.8 1.1,-5.9 -4.3,-4.1 5.9,-.8Z" fill="#ffc53a" stroke="#17121f" stroke-width="2"/><path d="M38,24 L48,22 M38,31 L48,29 M38,38 L48,36" stroke="#a08a66" stroke-width="3" stroke-linecap="round"/></svg>`;
  function heldenbuch(g, zu, neu = {}) {
    const kl = g.held.klasse, siege = L.besiegteBosse(g), sterne = g.sterne || L.leerePunkte(), neuTeile = neu.teile || [];
    const ruestung = HK.PLAETZE.filter((p) => p.id !== 'begleiter');
    const da = {};
    HK.PLAETZE.forEach((p) => { da[p.id] = L.gefunden(g, p.id); });
    const seiten = {
      bosse: { name: 'Bosse', n: siege.length, von: HK.BOSS_POOL.length },
      ausr: { name: 'Ausrüstung', n: ruestung.reduce((a, p) => a + da[p.id].length, 0), von: ruestung.length * 6 },
      tiere: { name: 'Begleiter', n: da.begleiter.length, von: 6 },
      sterne: { name: 'Sterne', n: L.summe(sterne) },
    };
    let seite = neu.boss ? 'bosse' : neuTeile.length && neuTeile.every((i) => i.slot === 'begleiter') ? 'tiere' : neuTeile.length ? 'ausr' : neu.stern ? 'sterne' : 'bosse';
    const teil = (slot, t) => {
      const hat = da[slot].includes(t), frisch = neuTeile.some((i) => i.slot === slot && i.tier === t);
      return `<button class="buch-teil${slot === 'haende' && kl !== 'barde' ? ' lang' : ''}${hat ? '' : ' schatten'}${frisch ? ' neu' : ''}" data-slot="${slot}" data-t="${t}" style="--selt:${HK.SELTENHEIT[t].farbe}" aria-label="${hat ? esc(HK.item(slot, t, kl).name) : 'Noch nicht gefunden'}">${G.itemVorschau(slot, t, g.held.look, kl)}</button>`;
    };
    const inhalt = {
      bosse: () => `<div class="buch-karten">${HK.BOSS_POOL.map((key) => {
        const d = HK.BOSSE[key], hat = siege.includes(key), jetzt = g.boss && g.boss.key === key;
        return `<div class="buch-karte${hat ? '' : ' schatten'}${neu.boss === key ? ' neu' : ''}"><div class="bild">${G.boss(key)}</div><b>${hat || jetzt ? d.name : '???'}</b><small>${jetzt ? 'Kämpft gerade gegen euch' : hat ? d.titel : 'Noch nicht besiegt'}</small></div>`;
      }).join('')}</div>`,
      ausr: () => `<div class="buch-reihen">${ruestung.map((p) => `<span>${p.name}</span>${[0, 1, 2, 3, 4, 5].map((t) => teil(p.id, t)).join('')}`).join('')}</div>`,
      tiere: () => `<div class="buch-karten">${[0, 1, 2, 3, 4, 5].map((t) => {
        const hat = da.begleiter.includes(t), it = HK.item('begleiter', t, kl);
        return `<div class="buch-karte${hat ? '' : ' schatten'}${neuTeile.some((i) => i.slot === 'begleiter' && i.tier === t) ? ' neu' : ''}"><div class="bild">${G.itemVorschau('begleiter', t, g.held.look, kl)}</div><b>${hat ? it.name : '???'}</b><small>${hat ? it.seltenheit.name : 'Noch nicht gefunden'}</small></div>`;
      }).join('')}</div>`,
    };
    // Je Wert eine Reihe Sterne; ist sie voll, zählt nur noch die Zahl weiter
    inhalt.sterne = () => `<div class="buch-sterne">${HK.WERTE.map((w) => {
      const n = sterne[w.id];
      return `<div class="buch-wert${neu.stern === w.id ? ' neu' : ''}" style="--wf:${w.farbe}">${G.symbol(w.id, w.farbe)}<b>${w.name}</b><div class="zsterne">${sternReihe(n, 10)}</div><strong>${n}</strong></div>`;
    }).join('')}</div>`;
    const fuss = () => {
      if (seite === 'sterne') return seiten.sterne.n ? 'Für jedes geschaffte Stundenziel gibt es einen Stern.' : 'Wählt am Anfang der Stunde ein Ziel und holt euch den ersten Stern!';
      const s = seiten[seite], frueher = Math.min(HK.BOSS_POOL.length, g.bosseBesiegt) - siege.length;
      if (s.n >= s.von) return 'Seite komplett! Ihr habt alles gefunden.';
      if (seite === 'bosse') return frueher > 0 ? `Dazu ${frueher === 1 ? 'kommt 1 Sieg' : `kommen ${frueher} Siege`} von früher.` : 'Wer verbirgt sich wohl in den Schatten?';
      return seite === 'ausr' ? 'Tippt auf ein Teil, um mehr zu erfahren.' : 'Wer begleitet euch als Nächstes?';
    };
    const zeichne = () => {
      const k = modal(
        `<div class="buch"><div class="buch-kopf"><h2>Abenteuerbuch<small>${esc(g.held.name)}</small></h2><div class="buch-reiter">` +
        Object.entries(seiten).map(([id, s]) => `<button class="${id === seite ? 'an' : ''}" data-seite="${id}">${s.name}<small>${s.von ? `${s.n} von ${s.von}` : `${s.n} gesammelt`}</small></button>`).join('') +
        `</div></div><div class="buch-seite">${inhalt[seite]()}</div>` +
        `<div class="buch-fuss"><p id="buchInfo">${fuss()}</p><button class="knopf blau" data-x="zu">Zuklappen</button></div></div>`
      );
      k.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b || !k.contains(b)) return;
        if (b.dataset.seite) { if (b.dataset.seite !== seite) { seite = b.dataset.seite; HK.klang.klick(); zeichne(); } }
        else if (b.dataset.slot) {
          const it = HK.item(b.dataset.slot, +b.dataset.t, kl), hat = !b.classList.contains('schatten');
          k.querySelectorAll('.buch-teil').forEach((x) => x.classList.toggle('an', x === b));
          $('#buchInfo', k).innerHTML = hat ? `<b>${esc(it.name)}</b> · ${it.seltenheit.name} · ${HK.bonusText(it.bonus)}` : `Noch nicht gefunden · ${it.seltenheit.name}`;
        } else if (b.dataset.x === 'zu') zu();
      };
    };
    zeichne();
  }

  /* ---------- Vorschau am Stundenende: ein Grund, sich aufs nächste Mal zu freuen ---------- */
  function vorschauZeigen(g, bossBesiegt) {
    const v = $('#vorschau');
    let text = '', bild = '';
    if (bossBesiegt) {
      bild = `<div class="schatten">${G.boss(L.naechsterBoss(g))}</div>`;
      speichern();
      text = 'Wer kommt wohl als Nächstes?';
    } else if (g.boss && g.boss.leben <= R.grundMax) text = `${HK.BOSSE[g.boss.key].name} ist fast besiegt!`;
    else if (g.level < R.levelMax) {
      const n = Math.max(1, L.levelKosten(g.level, g.stunden) - g.xp);
      const allesDa = HK.PLAETZE.every((p) => L.gefunden(g, p.id).length === 6); // dann ist keine Truhe mehr zu erwarten
      text = `Noch ${n} ${n === 1 ? 'Punkt' : 'Punkte'} bis ${allesDa ? `Level ${g.level + 1}` : 'zur nächsten Truhe'}`;
    }
    v.innerHTML = (text ? `<p>${text}</p>` : '') + bild;
    v.classList.remove('versteckt');
  }
  function vorschauWeg() { $('#vorschau').classList.add('versteckt'); $('#vorschau').innerHTML = ''; $('#buchKnopf').classList.add('versteckt'); }

  /* ---------- Neue Gruppe ---------- */
  function gruppeFormular() {
    const f = { look: { geschlecht: 'held', haut: 0, haar: 0 }, stunden: 1, klasse: 'ritter' };
    const k = modal(
      `<h2>Neue Figur erschaffen</h2><div class="formular"><div>` +
      `<label>Name der Lerngruppe</label><input id="fName" type="text" maxlength="24" placeholder="z. B. Musik 3/4 b">` +
      `<label>Name der Figur (von der Gruppe gewählt)</label><input id="fHeld" type="text" maxlength="22" placeholder="z. B. Mira Mondlicht">` +
      `<label>Klasse</label><div class="wahl" id="fKlasse">${HK.KLASSEN.map((c, i) => `<button data-v="${c.id}" ${c.aktiv ? (i === 0 ? 'class="an"' : '') : 'disabled'}>${HK.klassenName(c.id, f.look)}${c.aktiv ? '' : ' <small>(bald)</small>'}</button>`).join('')}</div><div class="hinweistext" id="fKlasseInfo"></div>` +
      `<div class="nebeneinander"><div><label>Held oder Heldin</label><div class="wahl" id="fGeschl"><button data-v="held" class="an">Held</button><button data-v="heldin">Heldin</button></div></div>` +
      `<div><label>Hautfarbe</label><div class="wahl" id="fHaut">${G.HAUT.map((h, i) => `<button class="farbe${i === 0 ? ' an' : ''}" data-v="${i}" style="background:${h.m}" aria-label="Hautfarbe ${i + 1}"></button>`).join('')}</div></div>` +
      `<div><label>Haarfarbe</label><div class="wahl" id="fHaar">${G.HAAR.map((h, i) => `<button class="farbe${i === 0 ? ' an' : ''}" data-v="${i}" style="background:${h}" aria-label="Haarfarbe ${i + 1}"></button>`).join('')}</div></div></div>` +
      `<label>Stunden pro Woche mit dieser Gruppe</label><div class="zaehler" id="fStd"><button data-d="-1">−</button><span>1</span><button data-d="1">+</button></div>` +
      `<p class="hinweistext">Danach richtet sich, wie schnell die Figur aufsteigt und wie lange ein Bosskampf dauert.</p>` +
      `<p class="hinweistext" id="fFehler" style="color:#c0281e"></p>` +
      `</div><div class="vorschau" id="fVorschau"></div></div>` +
      `<div class="zeile"><button class="knopf zweit" id="fZurueck">Zurück</button><button class="knopf blau" id="fOk">Figur erschaffen</button></div>`
    );
    const vorschau = () => {
      $('#fVorschau', k).innerHTML = G.szene(f.klasse, 'fvs') + G.held({ look: f.look, ausr: {}, id: 'fv', viewBox: '-130 -290 250 302', heldenKlasse: f.klasse });
      G.belebe($('#fVorschau .held-svg', k));
      $('#fVorschau .held-svg', k).classList.add('g1', 'g2');
    };
    const wahl = (id, setze) => {
      const box = $(id, k);
      box.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        box.querySelectorAll('button').forEach((x) => x.classList.toggle('an', x === b));
        setze(b.dataset.v);
        vorschau();
      };
    };
    const klasseInfo = () => { const c = HK.KLASSEN.find((x) => x.id === f.klasse); $('#fKlasseInfo', k).textContent = c.lieblingswert === 'harmonie' ? 'Lieblingswert: Harmonie (+3, wenn alle vier Werte Punkte bekommen)' : `Lieblingswert: ${HK.wert(c.lieblingswert).name}`; $('#fKlasseInfo', k).innerHTML += ` · <b>${c.kraft.name}:</b> ${c.kraft.text}`; };
    wahl('#fKlasse', (v) => { f.klasse = v; klasseInfo(); });
    klasseInfo();
    wahl('#fGeschl', (v) => { f.look.geschlecht = v; k.querySelectorAll('#fKlasse button').forEach((b) => { b.firstChild.data = HK.klassenName(b.dataset.v, f.look); }); });
    wahl('#fHaut', (v) => { f.look.haut = +v; });
    wahl('#fHaar', (v) => { f.look.haar = +v; });
    $('#fStd', k).onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      f.stunden = Math.max(1, Math.min(25, f.stunden + +b.dataset.d));
      $('#fStd span', k).textContent = f.stunden;
    };
    $('#fZurueck', k).onclick = lehrerMenue;
    $('#fOk', k).onclick = () => {
      const name = $('#fName', k).value.trim(), heldName = $('#fHeld', k).value.trim();
      if (!name || !heldName) { $('#fFehler', k).textContent = 'Bitte Gruppenname und Heldenname eintragen.'; return; }
      Z.gruppen.push(L.neueGruppe({ name, heldName, look: f.look, stunden: f.stunden, klasse: f.klasse }));
      speichern();
      lehrerMenue();
    };
    vorschau();
  }

  /* ---------- Einstellungen ---------- */
  function einstellungen() {
    modus = 'menu';
    const k = modal(
      `<h2>Einstellungen</h2><div class="einst">` +
      `<h3>Klang</h3><div class="reihe"><button class="knopf klein ${Z.ton ? 'blau' : 'zweit'}" id="eTon">Ton: ${Z.ton ? 'an' : 'aus'}</button>` +
      `<span>Lautstärke</span><input type="range" id="eLaut" min="0.05" max="1" step="0.05" value="${Z.lautstaerke}"><button class="knopf klein zweit" id="eTest">Probeton</button></div>` +
      `<h3>Bildformat</h3><div class="reihe">${['16:9', '4:3'].map((f) => `<button class="knopf klein ${(Z.format || '16:9') === f ? 'blau' : 'zweit'}" data-format="${f}">${f === '16:9' ? 'Breit (16:9)' : 'Ältere Tafel (4:3)'}</button>`).join('')}</div>` +
      `<h3>Gruppen</h3>` +
      (Z.gruppen.length ? Z.gruppen.map((g) => `<div class="reihe"><span class="n">${esc(g.name)} · ${esc(g.held.name)}</span><button class="knopf klein zweit" data-code="${g.id}">Abenteuercode</button><button class="knopf klein rot" data-weg="${g.id}">Löschen</button></div>`).join('') : '<p class="hinweistext">Noch keine Gruppen.</p>') +
      `<h3>Sicherung</h3><div class="reihe"><button class="knopf klein zweit" id="eSichern">Spielstände sichern (Datei)</button><button class="knopf klein zweit" id="eLaden">Spielstände laden (Datei)</button>` +
      `<button class="knopf klein zweit" id="eCode">Figur aus Abenteuercode wiederherstellen</button><input type="file" id="eDatei" accept=".json,application/json" class="versteckt"></div>` +
      `<p class="hinweistext">Tipp: Nach jeder Rückschau steht der Abenteuercode unten in der Ecke. Fotografiere ihn ab und zu mit dem Handy.</p>` +
      (!MIT_CODE ? '' : `<h3>Lehrer-Code</h3><div class="reihe"><button class="knopf klein zweit" id="ePin">Lehrer-Code ändern</button></div>`) +
      `</div><div class="zeile unten-fest"><button class="knopf blau" id="eZurueck">Zurück</button></div>`
    );
    k.querySelectorAll('[data-format]').forEach((b) => (b.onclick = () => { Z.format = b.dataset.format; formatSetzen(); speichern(); einstellungen(); }));
    $('#eTon', k).onclick = () => { Z.ton = !Z.ton; speichern(); einstellungen(); };
    $('#eLaut', k).oninput = (e) => { Z.lautstaerke = +e.target.value; speichern(); };
    $('#eTest', k).onclick = () => HK.klang.test();
    k.querySelectorAll('[data-code]').forEach((b) => (b.onclick = () => zeigeCode(Z.gruppen.find((g) => g.id === b.dataset.code))));
    k.querySelectorAll('[data-weg]').forEach((b) => (b.onclick = async () => {
      const g = Z.gruppen.find((x) => x.id === b.dataset.weg);
      const ok = await frage('Gruppe löschen?', `<p><b>${esc(g.name)}</b> mit der Figur <b>${esc(g.held.name)}</b> wird gelöscht. Das lässt sich nicht rückgängig machen.</p><p class="hinweistext">Wer sicher gehen will, fotografiert vorher den Abenteuercode ab.</p>`, 'Löschen');
      if (ok) { Z.gruppen = Z.gruppen.filter((x) => x !== g); speichern(); }
      einstellungen();
    }));
    $('#eSichern', k).onclick = sichernDatei;
    $('#eLaden', k).onclick = () => $('#eDatei', k).click();
    $('#eDatei', k).onchange = (e) => ladenDatei(e.target.files[0]);
    $('#eCode', k).onclick = ausCodeFormular;
    if (MIT_CODE) $('#ePin', k).onclick = async () => {
      if (await pinAbfrage()) { Z.pin = await codeFestlegen(); speichern(); await hinweis('Gespeichert', '<p>Der neue Lehrer-Code gilt ab sofort.</p>'); }
      einstellungen();
    };
    $('#eZurueck', k).onclick = lehrerMenue;
  }

  function zeigeCode(g) {
    const k = modal(
      `<h2>Abenteuercode</h2><p><b>${esc(g.name)}</b> · ${esc(g.held.name)}</p>` +
      `<p style="font-family:Consolas,'Courier New',monospace;font-size:calc(var(--h) * 4.6);letter-spacing:.08em;white-space:nowrap;margin:calc(var(--h) * 3) 0"><b>${L.heldencode(g)}</b></p>` +
      `<p class="hinweistext">Mit dem Handy abfotografieren. Damit lässt sich die Figur jederzeit wiederherstellen,<br>z. B. wenn der Tafel-Browser seinen Speicher verliert. Namen sind nicht im Code enthalten.</p>` +
      `<div class="zeile"><button class="knopf blau" id="cZ">Zurück</button></div>`
    );
    $('#cZ', k).onclick = einstellungen;
  }

  function ausCodeFormular() {
    const k = modal(
      `<h2>Figur aus Abenteuercode wiederherstellen</h2><div class="einst">` +
      `<div class="reihe"><span class="n">Name der Lerngruppe</span></div><input id="wName" type="text" style="width:100%;font-size:calc(var(--h) * 2.8);padding:calc(var(--h) * 1)">` +
      `<div class="reihe"><span class="n">Name der Figur</span></div><input id="wHeld" type="text" style="width:100%;font-size:calc(var(--h) * 2.8);padding:calc(var(--h) * 1)">` +
      `<div class="reihe"><span class="n">Abenteuercode (30 Zeichen)</span></div><input id="wCode" type="text" placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" style="width:100%;font-size:calc(var(--h) * 3.4);padding:calc(var(--h) * 1);font-family:Consolas,monospace;text-transform:uppercase">` +
      `<p class="hinweistext" id="wFehler" style="color:#c0281e"></p></div>` +
      `<div class="zeile"><button class="knopf zweit" id="wZ">Zurück</button><button class="knopf blau" id="wOk">Wiederherstellen</button></div>`
    );
    $('#wZ', k).onclick = einstellungen;
    $('#wOk', k).onclick = async () => {
      const name = $('#wName', k).value.trim(), held = $('#wHeld', k).value.trim();
      if (!name || !held) { $('#wFehler', k).textContent = 'Bitte beide Namen eintragen.'; return; }
      try {
        const g = L.ausHeldencode($('#wCode', k).value, name, held);
        Z.gruppen.push(g);
        speichern();
        await hinweis('Geschafft!', `<p><b>${esc(held)}</b> ist zurück, auf Level ${g.level}.</p>`);
        einstellungen();
      } catch (err) {
        $('#wFehler', k).textContent = err.message;
      }
    };
  }

  function sichernDatei() {
    const daten = { version: 1, gesichert: new Date().toISOString(), gruppen: Z.gruppen };
    const blob = new Blob([JSON.stringify(daten, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `abenteuerklasse-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function ladenDatei(datei) {
    if (!datei) return;
    const r = new FileReader();
    r.onload = async () => {
      try {
        const d = JSON.parse(r.result);
        if (d.version !== 1 || !Array.isArray(d.gruppen)) throw new Error();
        const ok = await frage('Sicherung laden?', `<p>Die Datei enthält ${d.gruppen.length} Gruppe(n). Die Gruppen, die jetzt in der App sind, werden dabei ersetzt.</p>`, 'Laden');
        if (ok) { Z.gruppen = d.gruppen; speichern(); }
      } catch (e) {
        await hinweis('Das hat nicht geklappt', '<p>Die Datei ist keine Abenteuerklasse-Sicherung.</p>');
      }
      einstellungen();
    };
    r.readAsText(datei);
  }

  /* ---------- Stunde ---------- */
  async function stundeStarten(id) {
    aktivId = id;
    const g = gruppe();
    modalZu();
    modus = 'vorbereitung';
    zeigeBuehne(g);
    if (g.offeneStunde) {
      await rueckschau(g, true);
      modus = 'vorbereitung';
      zeigeBuehne(g);
    }
    if (!g.boss) await bossEnthuellung(g);
    const { ev, ziel } = await stundenStart();
    g.offeneStunde = { punkte: L.leerePunkte(), ereignis: ev, start: Date.now() };
    if (ziel) g.offeneStunde.ziel = ziel;
    if (ev === 'glueck') g.glueck = true;
    speichern();
    modus = 'stunde';
    zeigeBuehne(g);
  }

  async function stundeBeenden() {
    const g = gruppe();
    const wahl = await rueckschau(g, false);
    sperren();
    if (wahl === 'menu') lehrerMenue();
  }

  function zeigeBuehne(g) {
    setzeOrt(g.held.klasse);
    $('#app').dataset.klasse = g.held.klasse;
    $('#ruhe').classList.add('versteckt');
    $('#buehne').classList.remove('versteckt');
    $('#werte').classList.remove('versteckt');
    $('#heldTitel .name').textContent = g.held.name;
    $('#heldTitel .gruppe').textContent = g.name;
    zeichneKraft(g);
    $('#levelZahl').textContent = g.level;
    setzeXP(g.level >= R.levelMax ? 1 : g.xp / L.levelKosten(g.level, g.stunden), false);
    const p = g.offeneStunde ? g.offeneStunde.punkte : L.leerePunkte();
    zeichneHeld(g, L.glanzStufe(p), true);
    zeichneEreignis(g.offeneStunde && g.offeneStunde.ereignis, g.offeneStunde && g.offeneStunde.ziel);
    zeichneWerte(p);
    zeichneBoss(g);
    $('#lehrerRand').classList.toggle('versteckt', modus !== 'stunde');
  }

  const BLITZ = '<svg viewBox="0 0 40 64"><path d="M25,3 L5,36 H17 L13,61 L36,25 H23Z" stroke="#17121f" stroke-width="5" stroke-linejoin="round"/></svg>';
  const kraftReihe = (n) => Array.from({ length: R.kraftStunden }, (_, i) => `<i class="${i < n ? 'an' : ''}">${BLITZ}</i>`).join('');
  function zeichneKraft(g) {
    const n = g.kraft || 0, el = $('#kraft');
    el.innerHTML = kraftReihe(n);
    el.classList.toggle('voll', n >= R.kraftStunden);
    el.title = `${HK.kraft(g.held.klasse).name}: ${n >= R.kraftStunden ? 'bereit' : `${n} von ${R.kraftStunden} geladen`}`;
  }
  // Am Stundenende: Fähigkeit einsetzen oder aufsparen?
  function kraftFrage(g, stunde) {
    const f = HK.kraft(g.held.klasse), ohne = L.auswerten(g, stunde), mit = L.auswerten(g, stunde, true);
    let info = '';
    if (g.boss && ohne.schadenGesamt >= g.boss.leben) info = `${HK.BOSSE[g.boss.key].name} besiegt ihr heute auch ohne Fähigkeit.`;
    else if (mit.schadenGesamt > ohne.schadenGesamt) info = `Heute: ${mit.schadenGesamt} statt ${ohne.schadenGesamt} Schaden`;
    if (mit.stern && !ohne.stern) info = 'Damit schafft ihr euer Stundenziel!';
    return new Promise((res) => {
      const k = modal(
        `<h2>${f.name} ist bereit!</h2><div class="kraftbild">${BLITZ}</div><p class="krafttext">${f.text}</p>${info ? `<p class="kraftinfo">${info}</p>` : ''}` +
        `<div class="zeile"><button class="knopf zweit" id="kSparen">Aufsparen</button><button class="knopf blau" id="kLos">Einsetzen!</button></div>`
      );
      HK.klang.krone();
      $('#kSparen', k).onclick = () => { HK.klang.klick(); modalZu(); res(false); };
      $('#kLos', k).onclick = () => { modalZu(); res(true); };
    });
  }

  function setzeXP(anteil, animiert = true) {
    const f = $('#xpFuell');
    if (!animiert) f.style.transition = 'none';
    f.style.width = Math.max(0, Math.min(1, anteil)) * 100 + '%';
    if (!animiert) { void f.offsetWidth; f.style.transition = ''; }
  }

  function zeichneHeld(g, stufe, neu, haltung) {
    const triumph = haltung === 'triumph' || stufe >= 5;
    let svg = $('#heldBox svg');
    // Steht genau dieser Held schon da, bleibt er stehen (neu zeichnen kostet Zeit)
    const steckbrief = JSON.stringify([schaerfe(), g.id, g.held.look, g.held.klasse, HK.PLAETZE.map((p) => g.ausr[p.id])]);
    if (!svg || (neu && svg._steckbrief !== steckbrief)) {
      $('#heldBox').innerHTML = G.held({ look: g.held.look, ausr: g.ausr, viewBox: '-205 -345 350 355', heldenKlasse: g.held.klasse });
      svg = $('#heldBox svg');
      svg._steckbrief = steckbrief;
      G.belebe(svg);
      HK.stift.backe(svg);
    }
    const f = G.belebe(svg);
    f.miene(triumph ? 'froh' : stufe >= 2 ? 'stolz' : 'ruhig');
    f.wind(stufe >= 3 ? 0.1 : 0);
    f.haltung(triumph ? 'jubel' : 'ruhe');
    for (let k = 1; k <= 5; k++) svg.classList.toggle('g' + k, k <= stufe);
  }

  function zeichneWerte(p) {
    HK.WERTE.forEach((w) => {
      const k = $(`.wert-kachel[data-wert="${w.id}"]`);
      $('b', k).textContent = p[w.id];
      k.classList.toggle('erfuellt', p[w.id] > 0);
    });
    zeichneZiel(p);
    const voll = L.summe(p) >= R.grundMax;
    let krone = $('#werte .krone');
    if (voll && !krone) {
      krone = document.createElement('div');
      krone.className = 'krone';
      krone.innerHTML = G.krone();
      $('#werte').appendChild(krone);
    } else if (!voll && krone) krone.remove();
  }

  const figurHeld = () => G.belebe($('#heldBox svg'));
  const figurBoss = () => G.belebeBoss($('#bossBox svg'));
  const schadensStufe = (leben, max) => (leben > max * 0.75 ? 0 : leben > max * 0.5 ? 1 : leben > max * 0.25 ? 2 : 3);
  function zeichneBoss(g, still) {
    const box = $('#bossBereich');
    if (!g.boss) { box.classList.add('versteckt'); $('#szene').classList.remove('kampf'); return; }
    const d = HK.BOSSE[g.boss.key], sw = HK.wert(d.schwaeche);
    box.classList.remove('versteckt');
    $('#szene').classList.add('kampf');
    $('#bossName').textContent = d.name;
    $('#bossSchwaeche').innerHTML = `${G.symbol(sw.id, sw.farbe)} Schwachstelle: ${sw.name}`;
    const f = $('#bossFuell');
    f.style.transition = 'none';
    f.style.width = (g.boss.leben / g.boss.max) * 100 + '%';
    void f.offsetWidth;
    f.style.transition = '';
    bossKey = g.boss.key;
    const da = $('#bossBox svg');
    if (!da || da.dataset.key !== bossKey || da._schaerfe !== schaerfe() || figurBoss().besiegt) {
      $('#bossBox').innerHTML = G.boss(bossKey);
      $('#bossBox svg')._schaerfe = schaerfe();
      HK.stift.backe($('#bossBox svg'));
    }
    figurBoss().schaden(schadensStufe(g.boss.leben, g.boss.max));
    if (!still) setTimeout(() => { if ($('#bossBox svg')) { figurBoss().bruellen(); HK.klang.ruf(bossKey, true); } }, 900);
  }

  // Fenster größer oder kleiner gezogen: Figuren in der neuen Größe scharf zeichnen
  let groesseUhr = null;
  function groesseGeaendert() {
    clearTimeout(groesseUhr);
    groesseUhr = setTimeout(() => {
      if (modus !== 'stunde') return;
      const g = gruppe();
      zeichneHeld(g, L.glanzStufe(g.offeneStunde.punkte), true);
      zeichneBoss(g, true);
    }, 350);
  }

  let bossKey = ''; // gezeichneter Boss; beim letzten Treffer ist g.boss schon leer
  let ereignisJetzt = null;
  let zielJetzt = null; // gewählter Wert des gemeinsamen Stundenziels
  const STERN = `<svg class="zstern" viewBox="0 0 64 64"><path d="M32,5 L40.5,23 60,25.500 45.500,39 49.500,58.500 32,48.500 14.500,58.500 18.500,39 4,25.500 23.500,23Z" stroke="#17121f" stroke-width="4.500" stroke-linejoin="round"/></svg>`;
  const sternReihe = (n, von) => Array.from({ length: von }, (_, i) => `<i class="${i < n ? 'an' : ''}">${STERN}</i>`).join('');
  function zeichneZiel(p) {
    const box = $('#ereignisBox .ziel');
    if (!zielJetzt || !box) return;
    const n = Math.min(R.zielPunkte, p[zielJetzt]);
    if (+box.dataset.n === n) return;
    box.dataset.n = n;
    box.classList.toggle('geschafft', n >= R.zielPunkte);
    $('.zsterne', box).innerHTML = sternReihe(n, R.zielPunkte);
    $('.ztext', box).textContent = n >= R.zielPunkte ? 'Ziel geschafft!' : `Unser Ziel: ${HK.wert(zielJetzt).name}`;
  }
  function zeichneEreignis(id, ziel) {
    zielJetzt = ziel || null;
    ereignisJetzt = HK.EREIGNISSE.find((e) => e.id === id) || null;
    HK.WERTE.forEach((w) => {
      const doppelt = !!ereignisJetzt && ereignisJetzt.wert === w.id;
      $(`.lk[data-wert="${w.id}"]`).classList.toggle('doppelt', doppelt);
      $(`.wert-kachel[data-wert="${w.id}"]`).classList.toggle('doppelt', doppelt);
      $(`.wert-kachel[data-wert="${w.id}"]`).classList.toggle('probe', !!ereignisJetzt && ereignisJetzt.id === 'vier');
    });
    const i = HK.EREIGNISSE.findIndex((e) => e.id === id);
    HK.WERTE.forEach((w) => $(`.wert-kachel[data-wert="${w.id}"]`).classList.toggle('zielwert', w.id === zielJetzt));
    if (zielJetzt) {
      const w = HK.wert(zielJetzt);
      $('#ereignisBox').innerHTML = `<div class="ev ziel"><div class="mini-wuerfel">${G.symbol(w.id, w.farbe)}</div><div><div class="ztext"></div><div class="zsterne"></div></div></div>`;
      return;
    }
    $('#ereignisBox').innerHTML = i < 0 ? '' : `<div class="ev">${miniWuerfel(i)}<div>${HK.EREIGNISSE[i].titel}</div></div>`;
  }

  /* ---------- Erklärung der vier Werte ---------- */
  // Tafel: Kachel unten antippen. Maus: auf Kachel oder Punkteknopf zeigen (ein Klick auf den Knopf vergibt weiterhin sofort den Punkt).
  function tippsAn() {
    const tipp = $('#tipp');
    let fuer = null, uhr = null, fest = false;
    const zu = () => { clearTimeout(uhr); fuer = null; fest = false; tipp.classList.add('versteckt'); };
    const auf = (el, bleibt) => {
      clearTimeout(uhr);
      const w = HK.wert(el.dataset.wert), app = $('#app').getBoundingClientRect(), r = el.getBoundingClientRect(), rand = hoehe() * 0.015;
      fuer = el; fest = bleibt;
      tipp.style.setProperty('--wf', w.farbe);
      tipp.innerHTML = `<h3>${G.symbol(w.id, w.farbe)}${w.name}</h3><p>${w.tipp}</p><p class="satz">„${w.satz}“</p>`;
      tipp.classList.toggle('links', el.classList.contains('lk'));
      tipp.classList.remove('versteckt');
      const b = tipp.offsetWidth, h = tipp.offsetHeight, mitte = r.left + r.width / 2;
      const x = el.classList.contains('lk') ? r.left - b - rand * 1.6 : Math.max(rand, Math.min(app.right - b - rand, mitte - b / 2));
      const y = el.classList.contains('lk') ? Math.max(rand, r.top + r.height / 2 - h / 2) : r.top - h - rand * 1.6;
      tipp.style.left = x - app.left + 'px';
      tipp.style.top = y - app.top + 'px';
      tipp.style.setProperty('--px', mitte - x + 'px');
      tipp.style.setProperty('--py', r.top + r.height / 2 - y + 'px');
      if (bleibt) uhr = setTimeout(zu, 9000);
    };
    const ziel = (e) => e.target.closest && e.target.closest('.wert-kachel, .lk');
    document.addEventListener('pointerdown', (e) => {
      const el = ziel(e), schonFest = fest && fuer === el;
      zu();
      if (el && el.classList.contains('wert-kachel') && !schonFest) auf(el, true);
    });
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse' || fest) return;
      const el = ziel(e);
      if (el === fuer) return;
      zu();
      if (el) { uhr = setTimeout(() => auf(el, false), 350); }
    });
    $('#werte').addEventListener('keydown', (e) => { const el = ziel(e); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (fuer === el) zu(); else auf(el, true); } });
  }

  /* ---------- Punkte ---------- */
  function punkt(wert, knopf) {
    if (modus !== 'stunde') return;
    const g = gruppe(), s = g.offeneStunde;
    const voll = L.summe(s.punkte) >= R.grundMax;
    const w = HK.wert(wert);
    funke(knopf, w.farbe, $('#heldBox'), () => {
      neuStarten($('#heldBox'), 'blitz');
      zeichneWerte(s.punkte);
      zeichneHeld(g, L.glanzStufe(s.punkte));
      figurHeld().freue();
      if (!voll) neuStarten($(`.wert-kachel[data-wert="${wert}"]`), 'bump');
      else neuStarten($('#werte .krone'), 'bump');
    });
    if (voll) { HK.klang.krone(); return; } // Lob zählt weiter, die Zahl bleibt stehen
    const vorher = L.zielGeschafft(s);
    s.punkte[wert] += 1;
    speichern();
    HK.klang.punkt(wert);
    if (!vorher && L.zielGeschafft(s)) setTimeout(() => { neuStarten($('#ereignisBox .ziel'), 'jubel'); HK.klang.krone(); }, 650);
    zeigeUndo(wert, knopf);
  }

  function zeigeUndo(wert, knopf) {
    undoWeg();
    const el = document.createElement('div');
    el.className = 'undo';
    el.innerHTML = `Zurück<i style="animation-duration:${R.rueckgaengigSek}s"></i>`;
    knopf.appendChild(el);
    undo = { wert, el, timer: setTimeout(undoWeg, R.rueckgaengigSek * 1000) };
  }
  function undoWeg() {
    if (!undo) return;
    clearTimeout(undo.timer);
    undo.el.remove();
    undo = null;
  }
  // still: ohne Ton, ohne Animation
  function rueckgaengig() {
    if (!undo || modus !== 'stunde') return;
    const g = gruppe(), s = g.offeneStunde;
    s.punkte[undo.wert] = Math.max(0, s.punkte[undo.wert] - 1);
    speichern();
    undoWeg();
    zeichneWerte(s.punkte);
    zeichneHeld(g, L.glanzStufe(s.punkte));
  }

  function funke(von, farbe, ziel, fertig, dauer = 650) {
    const a = von.getBoundingClientRect(), h = ziel.getBoundingClientRect();
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2;
    const x1 = h.left + h.width * 0.5, y1 = h.top + h.height * 0.5;
    const f = document.createElement('div');
    f.className = 'funke';
    f.style.color = farbe;
    f.style.left = x0 + 'px';
    f.style.top = y0 + 'px';
    $('#fx').appendChild(f);
    const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - hoehe() * 0.15;
    const an = f.animate(
      [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${mx - x0}px,${my - y0}px) scale(1.4)` }, { transform: `translate(${x1 - x0}px,${y1 - y0}px) scale(.6)` }],
      { duration: dauer, easing: 'ease-in' }
    );
    an.onfinish = () => { f.remove(); if (fertig) fertig(); };
  }

  /* ---------- Stundenstart: entweder würfeln oder gemeinsam ein Ziel wählen ---------- */
  async function stundenStart() {
    for (;;) {
      const wahl = await new Promise((res) => {
        const k = modal(
          `<h2>Wie startet ihr heute?</h2><div class="startwahl">` +
          `<button data-start="wuerfel"><div class="bild"><div class="wuerfel">${wuerfelSeite(1)}</div></div><b>Würfeln</b><span>Der Zufall entscheidet, was heute zählt.</span></button>` +
          `<button data-start="ziel"><div class="bild">${STERN}</div><b>Ziel wählen</b><span>Ihr nehmt euch etwas vor und holt einen Stern.</span></button></div>`
        );
        k.querySelectorAll('[data-start]').forEach((b) => (b.onclick = () => { HK.klang.klick(); res(b.dataset.start); }));
      });
      if (wahl === 'wuerfel') return { ev: await wuerfeln() };
      const ziel = await zielWaehlen();
      if (ziel) return { ev: 'ziel', ziel };
    }
  }
  function zielWaehlen() {
    return new Promise((res) => {
      let ziel = null;
      const k = modal(
        `<h2>Worauf achtet ihr heute besonders?</h2><div class="zielwahl">` +
        HK.WERTE.map((w) => `<button data-ziel="${w.id}" style="--wf:${w.farbe}">${G.symbol(w.id, w.farbe)}<b>${w.name}</b><span>${w.tipp}</span></button>`).join('') +
        `</div><p class="zielinfo" id="zInfo">Sprecht euch ab und tippt auf euer Ziel.</p>` +
        `<div class="zeile"><button class="knopf zweit" id="zZurueck">Zurück</button><button class="knopf blau" id="zLos" disabled>Das schaffen wir!</button></div>`
      );
      k.querySelectorAll('[data-ziel]').forEach((b) => (b.onclick = () => {
        ziel = b.dataset.ziel;
        k.querySelectorAll('[data-ziel]').forEach((x) => x.classList.toggle('an', x === b));
        $('#zInfo', k).innerHTML = `Sammelt <b>${R.zielPunkte} Punkte in ${HK.wert(ziel).name}</b>. Dafür gibt es +${R.zielBonus} Bonus und einen Stern im Abenteuerbuch.`;
        $('#zLos', k).disabled = false;
        HK.klang.punkt(ziel);
      }));
      $('#zZurueck', k).onclick = () => res(null);
      $('#zLos', k).onclick = () => { if (!ziel) return; HK.klang.krone(); modalZu(); res(ziel); };
    });
  }

  /* ---------- Würfel-Ereignis ---------- */
  function wuerfeln() {
    return new Promise((res) => {
      const k = modal(`<h2>Würfel-Ereignis</h2><p>Wer würfelt heute? Tippe auf den Würfel!</p><div class="wuerfel warten" id="wf">${wuerfelSeite(0)}</div><div id="wfErg"></div>`);
      const wf = $('#wf', k);
      let gewuerfelt = false;
      let letzte = 0;
      const zeige = (i) => { wf.innerHTML = wuerfelSeite(i); letzte = i; };
      let start = 0;
      const vorlauf = setInterval(() => { if (!gewuerfelt) zeige((start = (start + 1) % 6)); }, 900);
      wf.onclick = () => {
        if (gewuerfelt) return;
        gewuerfelt = true;
        wf.classList.remove('warten');
        wf.classList.add('rollt');
        HK.klang.wuerfel();
        let n = 0;
        const iv = setInterval(() => {
          zeige((letzte + 1 + Math.floor(Math.random() * 5)) % 6);
          if (++n < 10) return;
          clearInterval(iv);
          const z = Math.floor(Math.random() * 6);
          clearInterval(vorlauf);
          zeige(z);
          wf.classList.remove('rollt');
          HK.klang.krone();
          const ev = HK.EREIGNISSE[z];
          setTimeout(() => {
            $('#wfErg', k).innerHTML = `<div class="ereigniskarte"><h3>${ev.titel}</h3><p>${ev.text}</p><div class="zeile"><button class="knopf blau" id="wfLos">Los geht's!</button></div></div>`;
            $('#wfLos', k).onclick = () => { modalZu(); res(ev.id); };
          }, 350);
        }, 110);
      };
    });
  }

  /* ---------- Boss-Enthüllung ---------- */
  function bossEnthuellung(g) {
    return new Promise((res) => {
      const b = L.neuerBoss(g);
      const zurueck = L.besiegteBosse(g).includes(b.key);
      speichern();
      const d = HK.BOSSE[b.key], sw = HK.wert(d.schwaeche);
      HK.klang.dunkel();
      const k = modal(
        `<h2 style="color:#ffe27a">${zurueck ? 'Ein alter Bekannter …' : 'Ein Boss erscheint …'}</h2>` +
        `<div class="bosskarte" id="bk"><div class="innen"><div class="seite rueck">?</div><div class="seite vorn">` +
        `<div class="bild">${G.boss(b.key)}</div><h3>${d.name}${zurueck ? ' ist zurück!' : ''}</h3>${d.titel && !zurueck ? `<div class="titel">${d.titel}</div>` : ''}<p>„${d.spruch}“</p>` +
        `<div class="sw">${G.symbol(sw.id, sw.farbe)} Schwachstelle: ${sw.name}</div></div></div></div>` +
        `<p id="bkHinweis">Tippe auf die Karte!</p><div class="zeile versteckt" id="bkWeiter"><button class="knopf">Wir nehmen den Kampf auf!</button></div>`,
        { dunkel: true }
      );
      const bk = $('#bk', k);
      bk.onclick = () => {
        if (bk.classList.contains('offen')) return;
        bk.classList.add('offen');
        HK.klang.treffer();
        const boss = G.belebeBoss($('.boss-svg', bk));
        HK.stift.backe($('.boss-svg', bk));
        setTimeout(() => { boss.bruellen(); HK.klang.ruf(b.key); }, 700);
        $('#bkHinweis', k).classList.add('versteckt');
        setTimeout(() => $('#bkWeiter', k).classList.remove('versteckt'), 900);
      };
      $('#bkWeiter button', k).onclick = () => { modalZu(); zeichneBoss(g); res(); };
    });
  }

  /* ---------- Truhe ---------- */
  function truheOeffnen(g, gross, titel) {
    return new Promise((res) => {
      const vorher = { ...g.ausr };
      const item = L.truheZiehen(g, gross);
      speichern();
      if (!item) { res(null); return; }
      if (skip) { zeichneHeld(g, 0, true); res(item); return; }
      const zeigeVerwandlung = item.sammel ? null : verwandlungVorbereiten(g, vorher, item); // zeichnet schon, während die Truhe zu sehen ist
      const k = modal(`<h2>${titel}</h2><div class="truhe-gross zu" id="tr">${G.truhe(gross, false)}</div><p>Tippe auf die Truhe!</p>`);
      $('#tr', k).onclick = () => {
        HK.klang.truhe();
        const s = item.seltenheit;
        const platz = HK.PLAETZE.find((p) => p.id === item.slot).name;
        k.innerHTML =
          `<h2>${titel}</h2><div class="truhe-gross" style="height:calc(var(--h) * 15)">${G.truhe(gross, true, s.farbe)}</div>` +
          `<div class="item-karte" style="border-color:${s.farbe}"><div class="selt" style="color:${s.id === 'gewoehnlich' ? '#777' : s.farbe}">${s.name}</div>` +
          `<div class="bild">${G.itemVorschau(item.slot, item.tier, g.held.look, g.held.klasse)}</div><h3>${esc(item.name)}</h3><p>${platz} · ${HK.bonusText(item.bonus)}</p></div>` +
          `<div class="zeile"><button class="knopf blau" id="trAn">${item.sammel ? 'Ab ins Abenteuerbuch!' : 'Anlegen!'}</button></div>`;
        $('#trAn', k).onclick = () => {
          modalZu();
          if (item.sammel) { res(item); return; }
          zeigeVerwandlung().then(() => { neuStarten($('#heldBox'), 'blitz'); res(item); });
        };
      };
    });
  }

  /* ---------- Verwandlung: das alte Teil fliegt weg, das neue schlägt ein ---------- */
  const VW_BOX = [-205, -345, 350, 355]; // Bildausschnitt des Helden
  const buehneRuht = (an) => ['#szene', '#buehne', '#rueckschau', '#rsHer'].forEach((s) => $(s).classList.toggle('ruht', an));
  function verwandlungVorbereiten(g, vorher, item) {
    let bereit = null, bilder = null;
    const los = () => new Promise((res) => {
      const v = $('#verw'), b = $('#vwBuehne'), slot = item.slot, auf = item.tier, von = vorher[slot], look = g.held.look, kl = g.held.klasse;
      const farbe = auf === 3 ? '#ffcf3a' : item.seltenheit.farbe, [mx, my] = G.teilMitte(slot, kl);
      let eilig = ruhig, zu = false, wecken = null;
      const laufend = new Set();
      const w = (ms) => (eilig || zu ? Promise.resolve() : new Promise((r) => { wecken = r; setTimeout(r, ms); }));
      const an = (e, bilder, ms, kurve = 'ease-out') => {
        const a = e.animate(bilder, { duration: ms, easing: kurve, fill: 'both' });
        laufend.add(a); a.finished.catch(() => {}).then(() => laufend.delete(a));
        if (eilig) a.finish();
        return Promise.race([a.finished.catch(() => {}), new Promise((r) => setTimeout(r, ms + 250))]);
      };
      // Bilder liegen fertig übereinander, gezeigt wird immer nur eines
      const zeige = (name) => {
        ['vorher', 'ohne', 'neu'].forEach((n) => bilder[n] && bilder[n].classList.toggle('ruht', n !== name));
        return G.belebe(bilder[name]);
      };
      const teil = (name) => { bilder[name].classList.remove('ruht'); return bilder[name]; };
      const funkeln = (n) => {
        if (eilig) return;
        const r = b.getBoundingClientRect(), o = v.getBoundingClientRect(), x = r.left - o.left + ((mx - VW_BOX[0]) / VW_BOX[2]) * r.width, y = r.top - o.top + ((my - VW_BOX[1]) / VW_BOX[3]) * r.height;
        const neu = (cls) => { const e = document.createElement('div'); e.className = cls; e.style.left = x + 'px'; e.style.top = y + 'px'; v.appendChild(e); return e; };
        const ring = neu('vw-ring');
        an(ring, [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(5)', opacity: 0 }], 650).then(() => ring.remove());
        for (let i = 0; i < n; i++) {
          const e = neu('vw-stern'), a = (i / n) * 6.28 + Math.random() * 0.3, d = hoehe() * (0.25 + Math.random() * 0.35);
          an(e, [{ transform: 'scale(1.8)' }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) rotate(300deg) scale(0)` }], 700 + Math.random() * 500, 'cubic-bezier(.1,.7,.3,1)').then(() => e.remove());
        }
      };
      const setKomplett = auf >= HK.SET.stufe && HK.SET.plaetze.includes(slot) && HK.SET.plaetze.every((s) => g.ausr[s] >= HK.SET.stufe);
      v.style.setProperty('--f', farbe);
      $('#vwTitel').innerHTML = `<small>${setKomplett ? HK.SET.name + ' komplett!' : item.seltenheit.name}</small>${esc(item.name)}!`;
      const spaeter = [$('#vwTitel'), $('#vwAlt'), $('#vwNeu'), $('#vwZu')];
      spaeter.forEach((e) => { e.getAnimations().forEach((a) => a.cancel()); e.style.visibility = 'hidden'; });
      const her = (e, bilder, ms, kurve) => { e.style.visibility = ''; return an(e, bilder, ms, kurve); };
      v.classList.remove('versteckt', 'hell', 'ruht');
      buehneRuht(true);
      // Wer nicht warten möchte, tippt: alles springt zum Ergebnis
      v.onpointerdown = (e) => { if (e.target.closest('#vwZu')) return; eilig = true; laufend.forEach((a) => a.finish()); if (wecken) wecken(); };
      $('#vwZu').onclick = () => {
        zu = true;
        v.classList.add('versteckt');
        buehneRuht(false);
        v.querySelectorAll('.vw-stern,.vw-ring').forEach((e) => e.remove());
        // Der fertig gezeichnete Held zieht auf die Bühne um
        const neu = bilder.neu;
        neu.classList.remove('ruht');
        neu._steckbrief = '';
        $('#heldBox').replaceChildren(neu);
        zeichneHeld(g, 0);
        b.innerHTML = '';
        res();
      };

      (async () => {
        const weiss = 'brightness(0) invert(1)';
        await bereit;
        if (zu) return;
        zeige('vorher');
        await w(650);
        // 1. Das alte Teil fliegt weg
        if (von >= 0) {
          zeige('ohne').miene('mutig');
          const alt = teil('alt');
          HK.klang.hieb();
          an(alt, [{ transform: 'none' }, { transform: 'translate(calc(var(--h) * -14),calc(var(--h) * -12)) rotate(-60deg)', offset: 0.35 }, { transform: 'translate(calc(var(--h) * -80),calc(var(--h) * 50)) rotate(-400deg)' }], 750, 'ease-in').then(() => alt.remove());
        }
        await w(von >= 0 ? 500 : 100);
        // 2. Das neue Teil erscheint als leuchtender Umriss, je besser, desto länger
        v.classList.add('hell');
        const neu = teil('teil'), ms = [750, 750, 1100, 1500, 1800, 2000][auf];
        if (auf >= 2) HK.klang.licht();
        await an(neu, [{ transform: 'translateY(calc(var(--h) * -34)) scale(.2)', opacity: 0, filter: weiss }, { transform: 'translateY(calc(var(--h) * -20)) scale(1.15)', opacity: 1, filter: weiss, offset: 0.5 }, { transform: 'translateY(calc(var(--h) * -24)) scale(1.3)', opacity: 1, filter: weiss }], ms);
        // 3. Einschlag
        await an(neu, [{ transform: 'translateY(calc(var(--h) * -24)) scale(1.3)', filter: weiss }, { transform: 'none', filter: 'none' }], 190, 'cubic-bezier(.7,0,1,1)');
        if (zu) return;
        HK.klang.treffer(auf >= 3 ? 'magier' : 'ritter');
        neu.remove();
        const f = zeige('neu'), q = hoehe() * (0.004 + auf * 0.0025);
        funkeln(14 + auf * 5);
        if (!eilig) {
          an($('#vwBlitz'), [{ opacity: auf >= 3 ? 0.9 : 0.55 }, { opacity: 0 }], auf >= 3 ? 450 : 260);
          an(b, [[0, 0], [-q, q], [q, -q], [-q, -q / 2], [q / 2, q / 2], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}px,${y}px)` })), 340);
        }
        HK.klang.anlegen();
        await w(330);
        if (zu) return;
        // 4. Jubel, danach Vorher und Jetzt nebeneinander
        f.miene('froh');
        f.haltung('jubel');
        if (auf >= 3) HK.klang.fanfare(); else HK.klang.krone();
        const feder = 'cubic-bezier(.3,1.5,.5,1)';
        her($('#vwTitel'), [{ opacity: 0, transform: 'scale(2.2)' }, { opacity: 1, transform: 'scale(1)' }], 320, feder);
        await w(450);
        her($('#vwAlt'), [{ opacity: 0, transform: 'translateX(calc(var(--h) * -20))' }, { opacity: 1, transform: 'none' }], 350);
        await w(250);
        her($('#vwNeu'), [{ opacity: 0, transform: 'translateX(calc(var(--h) * 20)) scale(.8)' }, { opacity: 1, transform: 'scale(1.12)' }], 400, feder);
        await w(400);
        her($('#vwZu'), [{ opacity: 0 }, { opacity: 1 }], 200);
      })();
    });
    // Zeichnen in kleinen Schritten, unsichtbar hinter der Truhe
    bereit = (async () => {
      const v = $('#verw'), b = $('#vwBuehne'), slot = item.slot, von = vorher[slot], look = g.held.look, kl = g.held.klasse, fertige = {};
      const luft = () => new Promise((r) => setTimeout(r, 30));
      b.innerHTML = '';
      v.classList.add('ruht');
      v.classList.remove('versteckt');
      const dazu = async (name, svg) => { svg.classList.add('ruht'); b.appendChild(svg); fertige[name] = svg; if (!name.startsWith('t') && name !== 'alt') G.belebe(svg); await luft(); await HK.stift.backe(svg); await luft(); };
      const figur = (ausr) => { const d = document.createElement('div'); d.innerHTML = G.held({ look, ausr, viewBox: VW_BOX.join(' '), heldenKlasse: kl }); return d.firstElementChild; };
      const einzeln = (t) => {
        const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), [mx, my] = G.teilMitte(slot, kl);
        s.setAttribute('viewBox', VW_BOX.join(' '));
        s.setAttribute('class', 'standbild');
        s.innerHTML = G.einzelteil(slot, t, look, kl);
        s.style.transformOrigin = `${((mx - VW_BOX[0]) / VW_BOX[2]) * 100}% ${((my - VW_BOX[1]) / VW_BOX[3]) * 100}%`;
        return s;
      };
      const karte = async (feld, t, wort) => {
        $(feld).innerHTML = `<div class="bild standbild">${t < 0 ? '' : G.itemVorschau(slot, t, look, kl)}</div><small>${wort}</small>${t < 0 ? 'noch nichts' : esc(HK.item(slot, t, kl).name)}`;
        await luft();
        if (t >= 0) await HK.stift.backe($(feld + ' svg'));
      };
      await luft();
      await dazu('vorher', figur(vorher));
      if (von >= 0) { await dazu('ohne', figur({ ...vorher, [slot]: -1 })); await dazu('alt', einzeln(von)); }
      await dazu('neu', figur({ ...vorher, [slot]: item.tier }));
      await dazu('teil', einzeln(item.tier));
      await karte('#vwAlt', von, 'Vorher');
      await karte('#vwNeu', item.tier, 'Jetzt');
      bilder = fertige;
    })();
    return los;
  }

  /* ---------- Rückschau ---------- */
  // Ausgeblendet läuft alles normal weiter, unten bleibt nur ein kleiner Knopf zum Zurückholen
  function rsZeigen(an) {
    $('#rueckschau').classList.toggle('weg', !an);
    $('#rsHer').classList.toggle('versteckt', an);
  }
  async function rueckschau(g, nachgeholt) {
    modus = 'rueckschau';
    skip = false;
    undoWeg();
    $('#lehrerRand').classList.add('versteckt');
    const stunde = g.offeneStunde;
    const einsetzen = L.kraftBereit(g, stunde) && await kraftFrage(g, stunde);
    const kraftVorher = g.kraft || 0;
    const erg = L.auswerten(g, stunde, einsetzen);
    const bossVorher = g.boss ? { key: g.boss.key, max: g.boss.max } : null;
    const res = L.anwenden(g, erg);
    g.offeneStunde = null;
    speichern(); // sofort sichern, falls die Tafel mitten in der Rückschau ausgeht

    const panel = $('#rueckschau');
    panel.classList.remove('versteckt');
    rsZeigen(true);
    $('#rsHer').classList.remove('fertig');
    panel.classList.remove('fertig');
    $('#buehne').classList.add('mit-leiste'); // Held steht etwas höher, damit die Schuhe frei sind
    $('#werte').classList.add('versteckt'); // die Punkte stehen jetzt in der Rückschau
    $('#rsTitel').innerHTML = nachgeholt ? '<small>Rückschau der</small>letzten Stunde' : '';
    $('#rsSkip').classList.remove('versteckt');
    const liste = $('#rsListe');
    $('#rsFuss').innerHTML = '';
    const p = stunde.punkte;

    // Takt 1: Punkte auf einen Blick, Boni in einer Zeile (Details auf Tipp)
    const details = [];
    erg.boni.forEach((b) => details.push(`<div>+${b.n} ${b.text}</div>`));
    if (erg.extra) details.push(`<div>+${erg.extra.n} ${erg.extra.text}</div>`);
    if (erg.bonusGekappt) details.push(`<div>Höchstens +${R.bonusMax} Bonus pro Stunde</div>`);
    erg.schaden.forEach((x) => details.push(`<div class="rot">+${x.n} Schaden: ${x.text}</div>`));
    liste.innerHTML =
      `<div class="rs-werte">${HK.WERTE.map((w) => `<div class="rs-wert" style="--wf:${w.farbe}">${G.symbol(w.id, w.farbe)}<b>${p[w.id]}</b></div>`).join('')}</div>` +
      (erg.grund === 0
        ? `<div class="rs-gross klein">Heute noch keine Punkte. Nächstes Mal schafft ihr das!</div>`
        : `<div class="rs-gross"><span>${erg.grund} Punkte</span>` +
          (erg.xp > erg.grund ? `<button class="bonus-chip" id="rsBonus">+${erg.xp - erg.grund} Bonus</button>` : '') +
          `</div>`) +
      `<div id="rsDetails" class="versteckt">${details.join('')}</div>` +
      `<div class="rs-gross treffer versteckt" id="rsTreffer"></div>`;
    const chip = $('#rsBonus');
    if (chip) chip.onclick = () => $('#rsDetails').classList.toggle('versteckt');
    HK.klang.zaehl();
    if (erg.kraft) {
      HK.klang.zauber();
      neuStarten($('#heldBox'), 'blitz');
      figurHeld().freue();
      zeichneKraft(g);
      await banner(`${HK.kraft(g.held.klasse).name}!`, g.held.klasse === 'magier' ? 'Wirkt auf eure nächste Truhe' : erg.extra ? `+${erg.extra.n} Punkte extra` : 'Dieser Angriff wird gewaltig', 1800, true);
    }
    if (erg.stern && !L.zielGeschafft(stunde)) zeichneZiel({ ...p, [stunde.ziel]: R.zielPunkte }); // Heilende Hand hat den fehlenden Punkt geschenkt
    if (erg.stern) await banner('Ziel geschafft!', 'Ein Stern für euer Abenteuerbuch', 2200, true);
    else await pause(2200);

    // Takt 2: ein Angriff auf den Boss
    if (bossVorher && erg.schadenGesamt > 0) {
      $('#rsDetails').classList.add('versteckt');
      await angriff(g, erg.schadenGesamt, erg.kraft ? 5 : L.glanzStufe(p));
      $('#bossFuell').style.width = ((g.boss ? g.boss.leben : 0) / bossVorher.max) * 100 + '%';
      const t = $('#rsTreffer');
      t.textContent = `${erg.schadenGesamt} Schaden!`;
      t.classList.remove('versteckt');
      await pause(1100);
      if (res.bossBesiegt) {
        await sieg(g, res.bossKey);
      }
    }

    // Takt 3: Der Glanz fließt in den XP-Balken
    if (erg.xp > 0) await glanzInXp(g, res);
    else zeichneHeld(g, 0);

    // 5. Truhen
    const neu = [];
    if (res.levelUp) {
      const it = await truheOeffnen(g, false, `Level ${g.level}! Eine Truhe!`);
      if (it) neu.push(it);
    }
    if (res.bossBesiegt) {
      const it = await truheOeffnen(g, true, 'Die große Siegertruhe!');
      if (it) neu.push(it);
      if (res.extraTruhe) {
        const it2 = await truheOeffnen(g, true, 'Extra-Truhe: Ihr wart blitzschnell!');
        if (it2) neu.push(it2);
      }
    }

    // 6. Abschluss mit Abenteuercode
    $('#rsSkip').classList.add('versteckt');
    panel.classList.add('fertig');
    const knoepfe = nachgeholt
      ? `<button class="knopf blau" data-x="weiter">Weiter</button>`
      : `<button class="knopf zweit" data-x="sperren">Sperren</button><button class="knopf blau" data-x="menu">Nächste Gruppe</button>`;
    $('#rsFuss').innerHTML = `<div class="rs-text">${neu.length ? `<div class="rs-neu">Neu: ${neu.map((i) => esc(i.name)).join(', ')}</div>` : ''}<div class="code">Code: <b>${L.heldencode(g)}</b></div></div><div class="zeile" style="margin:0">${knoepfe}</div>`;
    skip = false;
    $('#rsHer').classList.add('fertig');
    vorschauZeigen(g, res.bossBesiegt);
    if (!erg.kraft && erg.grund > 0) zeichneKraft(g);
    if (kraftVorher < R.kraftStunden && g.kraft >= R.kraftStunden) $('#vorschau').insertAdjacentHTML('afterbegin', `<p class="kraftneu">${BLITZ}${HK.kraft(g.held.klasse).name} ist aufgeladen!</p>`);
    const buch = $('#buchKnopf');
    buch.innerHTML = BUCH + '<span>Buch</span>';
    buch.classList.toggle('neu', neu.length > 0 || res.bossBesiegt || !!erg.stern);
    buch.classList.remove('versteckt');
    buch.onclick = () => { HK.klang.klick(); buch.classList.remove('neu'); heldenbuch(g, modalZu, { teile: neu, boss: res.bossBesiegt ? res.bossKey : null, stern: erg.stern }); };
    const wahl = await new Promise((r) => { $('#rsFuss').onclick = (e) => { const b = e.target.closest('button'); if (b) r(b.dataset.x); }; });
    panel.classList.add('versteckt');
    vorschauWeg();
    $('#buehne').classList.remove('mit-leiste');
    $('#rsHer').classList.add('versteckt');
    return wahl;
  }

  /* ---------- Angriffe: jede Klasse kämpft auf ihre Art ---------- */
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const warte = (ms) => new Promise((r) => setTimeout(r, skip ? 0 : ms));
  // Animationen ruhen, wenn das Fenster im Hintergrund ist: nie länger als vorgesehen darauf warten
  const fertig = (an, ms) => Promise.race([an.finished.catch(() => {}), new Promise((r) => setTimeout(r, ms + 250))]);
  // Punkt im Heldenbild (SVG-Koordinaten) als Bildschirmpunkt
  function heldPunkt(x, y) {
    const svg = $('#heldBox svg'), p = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
    return { x: p.x, y: p.y };
  }
  function fxTeil(cls, x, y, html = '') {
    const e = document.createElement('div');
    e.className = cls;
    e.style.left = x + 'px';
    e.style.top = y + 'px';
    e.innerHTML = html;
    $('#fx').appendChild(e);
    return e;
  }
  // Lässt ein Teil auf einem Bogen fliegen; drehen = zeigt in Flugrichtung
  function flug(e, x1, y1, dauer, bogen = 0, drehen = false) {
    const x0 = parseFloat(e.style.left), y0 = parseFloat(e.style.top), n = 12, bilder = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, dx = (x1 - x0) * t, dy = (y1 - y0) * t - Math.sin(t * Math.PI) * bogen;
      const w = drehen ? Math.atan2(y1 - y0 - Math.cos(t * Math.PI) * Math.PI * bogen, x1 - x0) : 0;
      bilder.push({ transform: `translate(${dx}px,${dy}px) rotate(${w}rad)` });
    }
    const ms = skip ? 1 : dauer;
    return fertig(e.animate(bilder, { duration: ms, easing: 'ease-in', fill: 'forwards' }), ms).then(() => e.remove());
  }
  function splitter(x, y, farben, n = 14) {
    if (ruhig || skip) return;
    for (let i = 0; i < n; i++) {
      const e = fxTeil('splitter', x, y);
      e.style.background = farben[i % farben.length];
      const w = (i / n) * Math.PI * 2 + Math.random() * 0.4, r = hoehe() * (0.1 + Math.random() * 0.14);
      e.animate(
        [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${Math.cos(w) * r}px,${Math.sin(w) * r + hoehe() * 0.05}px) rotate(260deg) scale(0)` }],
        { duration: 550 + Math.random() * 350, easing: 'cubic-bezier(.1,.7,.4,1)' }
      ).onfinish = () => e.remove();
    }
  }
  // Gezackter Aufprallstern im Comic-Strich
  function stern(x, y, groesse) {
    if (skip) return;
    const z = 11, k = (m) => Array.from({ length: z * 2 }, (_, i) => { const a = i / z * Math.PI, q = m * (i % 2 ? 40 : 72 + ((i * 37) % 26)); return `${(100 + Math.cos(a) * q).toFixed(0)},${(100 + Math.sin(a) * q).toFixed(0)}`; }).join(' ');
    const e = fxTeil('stern', x, y, `<svg viewBox="0 0 200 200"><polygon points="${k(1)}" fill="#ffc53a" stroke="#17121f" stroke-width="7" stroke-linejoin="round"/><polygon points="${k(0.62)}" fill="#fff"/></svg>`);
    e.style.setProperty('--s', groesse + 'vh');
    setTimeout(() => e.remove(), 320);
  }
  function beben() {
    if (ruhig || skip) return;
    const h = hoehe() * 0.008;
    $('#buehne').animate([[0, 0], [-h, h], [h, -h], [-h, -h / 2], [h / 2, h / 2], [0, 0]].map(([a, b]) => ({ transform: `translate(${a}px,${b}px)` })), { duration: 320 });
  }
  function konfetti(n, um) {
    if (ruhig || skip) return;
    const b = um ? um.getBoundingClientRect() : $('#app').getBoundingClientRect();
    const oben = $('#app').getBoundingClientRect().top;
    const farben = ['#ffcf3a', '#ff7d5a', '#7fd6ff', '#9ce07a', '#f07cff', '#fff'];
    for (let i = 0; i < n; i++) {
      const e = fxTeil('konfetti', b.left + Math.random() * b.width, oben - hoehe() * 0.04);
      e.style.background = farben[i % farben.length];
      const quer = (Math.random() - 0.5) * hoehe() * 0.3, dreh = 400 + Math.random() * 700;
      e.animate(
        [{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${quer}px,${hoehe() * 1.1}px) rotate(${dreh}deg) rotateX(${dreh}deg)` }],
        { duration: 1900 + Math.random() * 1500, delay: Math.random() * 700, easing: 'cubic-bezier(.3,.2,.7,1)', fill: 'backwards' }
      ).onfinish = () => e.remove();
    }
  }
  function lichtsaeule() {
    if (skip) return;
    const b = $('#heldBox').getBoundingClientRect();
    const oben = $('#app').getBoundingClientRect().top, e = fxTeil('lichtsaeule', b.left + b.width / 2, oben);
    e.style.height = b.bottom - oben + 'px';
    setTimeout(() => e.remove(), 1700);
  }

  const PFEIL = `<svg viewBox="0 0 100 24" style="overflow:visible"><path d="M12,12 L84,12" stroke="#17121f" stroke-width="8" stroke-linecap="round"/><path d="M12,12 L84,12" stroke="#e8d4a8" stroke-width="4"/><path d="M80,3 L98,12 L80,21 Z" fill="#dfe6ee" stroke="#17121f" stroke-width="3" stroke-linejoin="round"/><path d="M2,3 L14,3 L22,12 L14,21 L2,21 L10,12 Z" fill="#d8432e" stroke="#17121f" stroke-width="3" stroke-linejoin="round"/></svg>`;
  const NOTE = (f) => `<svg viewBox="0 0 60 70"><path d="M20,54 L20,12 L50,5 L50,46" fill="none" stroke="#17121f" stroke-width="11" stroke-linejoin="round"/><path d="M20,54 L20,12 L50,5 L50,46" fill="none" stroke="${f}" stroke-width="5"/><ellipse cx="13" cy="56" rx="11" ry="9" fill="${f}" stroke="#17121f" stroke-width="3.5"/><ellipse cx="43" cy="48" rx="11" ry="9" fill="${f}" stroke="#17121f" stroke-width="3.5"/></svg>`;

  // Bildschirmpunkt in Koordinaten des Heldenbilds
  function inHeld(x, y) {
    const svg = $('#heldBox svg');
    return new DOMPoint(x, y).matrixTransform(svg.getScreenCTM().inverse());
  }
  const muendung = () => heldPunkt(...figurHeld().muendung());
  function staub(x, y, n = 5) {
    if (ruhig || skip) return;
    for (let i = 0; i < n; i++) {
      const e = fxTeil('staub', x, y), q = (i - (n - 1) / 2) * hoehe() * 0.05;
      e.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 }, { transform: `translate(calc(-50% + ${q}px), calc(-50% - ${hoehe() * (0.02 + Math.random() * 0.04)}px)) scale(1.3)`, opacity: 0 }], { duration: 420 + Math.random() * 260, easing: 'ease-out', fill: 'forwards' });
      setTimeout(() => e.remove(), 750);
    }
  }
  // Kugel klebt an der Waffenspitze, bis sie losfliegt
  function anSpitze(k) {
    let an = true;
    (function folge() { if (!an || !k.isConnected) return; const p = muendung(); k.style.left = p.x + 'px'; k.style.top = p.y + 'px'; requestAnimationFrame(folge); })();
    return () => (an = false);
  }
  const fuss = () => heldPunkt(figurHeld().pose.x, 0);
  const kleinTreffer = (x, y, farben, ton) => { if (ton) HK.klang.einschlag(); figurBoss().treffer(false); stern(x, y, 9); splitter(x, y, farben, 6); };

  /* Jede Klasse kämpft auf ihre Art. "danach" ist die Rückkehr des Helden in seine Grundhaltung. */
  const ANGRIFF = {
    async ritter(ziel) {
      const f = figurHeld(), H = f.H, x = inHeld(ziel.x, ziel.y).x - 165, box = $('#heldBox');
      box.style.zIndex = 3;
      let hieb;
      const getroffen = new Promise((r) => (hieb = r));
      const danach = f.spiele([
        [0.42, H.ausholen, 'weich', f.setzeMiene('grimm')],
        [0.12, { ...H.ausholen, hy: H.ausholen.hy + 4 }, 'gerade'],
        [0.3, { ...H.sprung, x: x * 0.7, y: -42 }, 'aus', () => { f.setzeMiene('schrei')(); f.wisch(true); const p = fuss(); staub(p.x, p.y); }],
        [0.13, { ...H.schlag, x }, 'ein', () => HK.klang.hieb()],
        [0.12, { ...H.nach, x: x + 6 }, 'aus', hieb],
        [0.34, { ...H.nach, x: x + 6 }, 'gerade', () => { f.wisch(false); const p = fuss(); staub(p.x, p.y, 7); }],
        [0.3, { ...H.zurueck, x: x * 0.4, y: -44 }, 'aus', f.setzeMiene('mutig')],
        [0.22, { ...H.landen, x: 0, y: 0, w: H.landen.w + 360 }, 'ein'], // Klinge schwingt unten herum, nicht am Gesicht vorbei
        [0.35, f.grund, 'weich', () => { f.pose.w -= 360; const p = fuss(); staub(p.x, p.y); }],
      ]).then(() => (box.style.zIndex = ''));
      await Promise.race([getroffen, warte(1600)]);
      return { farben: ['#fff', '#ffe27a', '#ffb03a'], danach };
    },
    async magier(ziel, t) {
      const f = figurHeld(), H = f.H, farbe = t >= 5 ? '#9ff3ff' : t === 4 ? '#ff74e0' : t === 3 ? '#c67cff' : '#5fc6ff';
      const danach = f.spiele([
        [0.35, H.ausholen, 'weich', f.setzeMiene('zu')], [0.28, H.zauber, 'aus', f.setzeMiene('grimm')], [0.72, { ...H.zauber, r: 6 }, 'gerade'],
        [0.1, { ...H.zauber, r: 15, hx: 12, hhx: 84, hhy: -148, w: 34 }, 'aus', f.setzeMiene('schrei')], [0.6, { ...H.zauber, r: 13, hx: 11, hhx: 84, hhy: -148, w: 32 }, 'gerade'], [0.45, f.grund, 'weich'],
      ]);
      f.wind(0.3);
      HK.klang.zauber();
      await warte(640);
      const p = muendung(), k = fxTeil('kugel', p.x, p.y);
      k.style.setProperty('--f', farbe);
      k.style.setProperty('--g', 7 + Math.max(0, t) * 1.2 + 'vh');
      const los = anSpitze(k);
      await warte(750);
      los();
      f.wind(0);
      await flug(k, ziel.x, ziel.y, 420, hoehe() * 0.06);
      return { farben: [farbe, '#fff', '#7f8cff'], ring: farbe, danach };
    },
    async bogenschuetze(ziel) {
      const f = figurHeld(), H = f.H;
      let danach;
      for (let i = 0; i < 3; i++) {
        let los;
        const schuss = new Promise((r) => (los = r)), letzter = i === 2;
        const zug = [[i ? 0.16 : 0.32, H.anlegen, 'weich', f.setzeMiene('mutig')], [0.26, H.schuss, 'aus', f.setzeMiene('zu')], [i ? 0.06 : 0.2, H.schuss, 'gerade'], [0.12, H.los, 'aus', () => { f.loslassen(); f.setzeMiene('grimm')(); los(); }]];
        if (letzter) zug.push([0.5, { ...H.los }, 'gerade'], [0.4, f.grund, 'weich']);
        danach = f.spiele(zug);
        await Promise.race([schuss, warte(1300)]);
        const p = muendung(), y = ziel.y + (i - 1) * hoehe() * 0.06;
        HK.klang.pfeil();
        const fl = flug(fxTeil('pfeil', p.x, p.y, PFEIL), ziel.x, y, 300, hoehe() * 0.04, true);
        if (letzter) { await fl; break; }
        fl.then(() => kleinTreffer(ziel.x, y, ['#fff', '#ffe27a'], true));
        await Promise.race([danach, warte(400)]);
      }
      return { farben: ['#fff', '#ffe27a', '#9ce07a'], danach };
    },
    async heiler(ziel) {
      const f = figurHeld(), H = f.H;
      const danach = f.spiele([[0.4, H.ausholen, 'weich', f.setzeMiene('zu')], [0.18, H.oeffnen, 'weich'], [0.24, H.zauber, 'aus', f.setzeMiene('stolz')], [1.3, { ...H.zauber, hy: H.zauber.hy - 1 }, 'gerade'], [0.25, H.oeffnen, 'weich'], [0.35, f.grund, 'weich']]);
      f.wind(0.25);
      HK.klang.licht();
      await warte(840);
      const p = muendung(), k = fxTeil('kugel', p.x, p.y);
      k.style.setProperty('--f', '#ffe27a');
      k.style.setProperty('--g', 'calc(var(--h) * 8)');
      anSpitze(k);
      await warte(560);
      f.wind(0);
      k.remove();
      const e = fxTeil('lichtstrahl', ziel.x, 0);
      e.style.height = ziel.unten + 'px';
      setTimeout(() => e.remove(), 1100);
      await warte(260);
      return { farben: ['#fff', '#ffe27a', '#ffb0c4'], ring: '#fff3b0', danach };
    },
    async barde(ziel) {
      const f = figurHeld(), H = f.H;
      const danach = f.spiele([[0.25, H.links, 'weich', f.setzeMiene('froh')], [0.25, H.rechts, 'weich'], [0.25, H.links, 'weich'], [0.2, H.solo, 'aus', f.setzeMiene('schrei')], [0.9, { ...H.solo, r: H.solo.r - 1 }, 'gerade'], [0.45, f.grund, 'weich']]);
      f.schrumm(1);
      HK.klang.laute();
      const farben = ['#ffcf3a', '#7fd6ff', '#ff9fb4', '#9ce07a', '#ffcf3a'], fluege = [];
      for (let i = 0; i < 5; i++) {
        const p = muendung(), y = ziel.y + (i - 2) * hoehe() * 0.045;
        fluege.push(flug(fxTeil('note', p.x, p.y, NOTE(farben[i])), ziel.x, y, 700, hoehe() * (i % 2 ? 0.2 : 0.06)).then(() => { if (i < 4) kleinTreffer(ziel.x, y, [farben[i], '#fff']); }));
        await warte(170);
      }
      await Promise.all(fluege);
      return { farben, ring: '#ffcf3a', danach: danach.then(() => f.schrumm(0)) };
    },
  };

  async function angriff(g, schaden, stufe) {
    const b = $('#bossBox').getBoundingClientRect();
    const stand = g.boss ? schadensStufe(g.boss.leben, g.boss.max) : 3;
    if (skip) { treffer(schaden, b, {}); figurBoss().schaden(stand); return; }
    const kl = ANGRIFF[g.held.klasse] ? g.held.klasse : 'ritter';
    const ziel = { x: b.left + b.width * 0.5, y: b.top + b.height * 0.5, links: b.left + b.width * 0.25, unten: b.bottom };
    zeichneHeld(g, stufe);
    setTimeout(() => HK.klang.ruf(bossKey), 300);
    await figurBoss().bruellen();
    const art = await ANGRIFF[kl](ziel, g.ausr.haende);
    treffer(schaden, b, { ...art, klasse: kl });
    figurBoss().schaden(stand);
    await Promise.race([art.danach, warte(2600)]);
    await warte(250);
  }
  function treffer(schaden, b, art) {
    HK.klang.treffer(art.klasse);
    if (!skip) HK.stift.uhr.halt(0.09); // Wucht: alles hält einen Wimpernschlag an
    figurBoss().treffer(true);
    const x = b.left + b.width * 0.5, y = b.top + b.height * 0.45;
    const teile = [];
    if (art.farben) stern(x, y, 26);
    if (art.ring) { const r = fxTeil('druckring', x, y); r.style.borderColor = art.ring; teile.push(r); }
    if (art.farben) { splitter(x, y, art.farben, 18); beben(); }
    const z = fxTeil('schaden-zahl', x, b.top + b.height * 0.05);
    z.textContent = schaden;
    teile.push(z);
    setTimeout(() => teile.forEach((e) => e.remove()), 1700);
  }

  async function glanzInXp(g, res) {
    const quelle = $('#heldBox'), ziel = $('#xpLeiste');
    const anzahl = skip ? 0 : 12;
    for (let i = 0; i < anzahl; i++) setTimeout(() => funke(quelle, i % 2 ? '#ffcf3a' : '#fff3b0', ziel, () => HK.klang.xp(i), 800), i * 70);
    await pause(300);
    zeichneHeld(g, 0);
    await pause(700);
    if (res.levelUp) {
      setzeXP(1);
      await pause(1300);
      HK.klang.fanfare();
      $('#levelZahl').textContent = g.level;
      neuStarten($('#levelSchild'), 'hoch');
      zeichneHeld(g, 0, false, 'triumph');
      neuStarten($('#heldBox'), 'blitz');
      lichtsaeule();
      konfetti(40, $('#heldBox'));
      await banner(`Level ${g.level}!`, `${esc(g.held.name)} wird stärker!`);
      zeichneHeld(g, 0);
      setzeXP(0, false);
      setzeXP(g.level >= R.levelMax ? 1 : res.nachher.xp / res.nachher.kosten);
      await pause(900);
    } else {
      setzeXP(g.level >= R.levelMax ? 1 : res.nachher.xp / res.nachher.kosten);
      await pause(1300);
    }
  }

  async function sieg(g, key) {
    const d = HK.BOSSE[key];
    const weg = $('#bossBox svg') ? figurBoss().besiegen() : null;
    if (weg && !skip) { HK.klang.ende(key); beben(); await Promise.race([weg, warte(2200)]); }
    HK.klang.sieg();
    zeichneHeld(g, 5, false, 'triumph');
    konfetti(90);
    await banner('Sieg!', d.sieg, 3000);
    $('#bossBereich').classList.add('versteckt');
    $('#szene').classList.remove('kampf');
  }

  // Zum Ausprobieren in der Browser-Konsole
  HK.debug = { zustand: Z, gruppe, rueckschau: () => rueckschau(gruppe(), false) };

  init();
})();
