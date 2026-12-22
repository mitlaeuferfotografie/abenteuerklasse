/* Heldenklasse – Oberfläche und Ablauf an der Tafel. */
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
  function banner(gross, unter, ms = 2300) {
    const b = $('#banner');
    b.innerHTML = `<div class="gross">${gross}</div>${unter ? `<div class="unter">${unter}</div>` : ''}`;
    b.classList.remove('versteckt');
    return pause(ms).then(() => b.classList.add('versteckt'));
  }

  /* ---------- Würfel-Grafik ---------- */
  // Jede Würfelseite zeigt ein Ereignis: die vier Eigenschaften, die Vier-Werte-Probe, den Glückstag
  const KLEE = `<svg viewBox="0 0 64 64"><g stroke="#1b1b22" stroke-width="3" fill="#3aa35a"><circle cx="22" cy="22" r="12"/><circle cx="42" cy="22" r="12"/><circle cx="22" cy="40" r="12"/><circle cx="42" cy="40" r="12"/></g><path d="M32,32 Q36,48 46,58" fill="none" stroke="#1b1b22" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="31" r="5" fill="#ffcf3a" stroke="#1b1b22" stroke-width="2.5"/></svg>`;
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
    setzeOrt('ritter');
    $('#ruheWappen').innerHTML = G.wappen();
    $('#werte').innerHTML = HK.WERTE.map((w) => `<div class="wert-kachel" data-wert="${w.id}" style="--wf:${w.farbe}">${G.symbol(w.id, w.farbe)}<b>0</b></div>`).join('');
    $('#lehrerRand').innerHTML =
      HK.WERTE.map((w) => `<button class="lk" data-wert="${w.id}" style="--wf:${w.farbe}" aria-label="${w.name}">${G.symbol(w.id, w.farbe)}</button>`).join('') +
      `<button id="endeKnopf" aria-label="Stunde beenden"><span>Stunde<br>beenden<br><small>halten</small></span></button>`;

    $('#lehrerRand').addEventListener('pointerdown', (e) => {
      if (e.target.closest('.undo')) { e.preventDefault(); rueckgaengig(); return; }
      const b = e.target.closest('.lk');
      if (b) { e.preventDefault(); punkt(b.dataset.wert, b); }
    });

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
    setInterval(waechter, 5000);

    zeigeRuhe();
    if (!Z.pin) ersteinrichtung();
  }

  function eckeAktion() {
    if (modus === 'ruhe') pinAbfrage().then((ok) => ok && lehrerMenue());
    else if (modus === 'stunde') stundenMenue();
  }

  function waechter() {
    const jetzt = Date.now();
    if ((modus === 'menu' || modus === 'vorbereitung') && Z.pin && jetzt - letzteEingabe > R.sperreLeerlaufMin * 60000) sperren();
    if (modus === 'stunde') {
      const g = gruppe();
      if (g && g.offeneStunde && jetzt - g.offeneStunde.start > R.lehrerOffenMin * 60000) sperren();
    }
  }

  function sperren() {
    modalZu();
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
    await hinweis('Willkommen bei Heldenklasse!',
      `<p>Lege zuerst einen 4-stelligen Lehrer-Code fest.</p><p>So entsperrst du die App später:<br><b>Lange in die linke obere Ecke drücken</b>, dann den Code eingeben.</p><p class="hinweistext">Die Ziffern stehen jedes Mal an anderer Stelle, damit die Kinder den Code nicht abschauen können.</p>`,
      'Code festlegen');
    Z.pin = await codeFestlegen();
    speichern();
    lehrerMenue();
  }

  /* ---------- Lehrer-Menü ---------- */
  function gruppenKarten(zusatz) {
    return `<div class="gruppen">${Z.gruppen.map((g, i) =>
      `<button data-id="${g.id}" data-klasse="${esc(g.held.klasse)}"><span class="portrait">${G.held({ look: g.held.look, ausr: g.ausr, id: 'gk' + i, effekte: false, viewBox: '-75 -335 150 165', heldenKlasse: g.held.klasse })}</span>` +
      `<span class="text">${esc(g.name)}<em>${esc(g.held.name)} · Level ${g.level}</em>${zusatz(g)}</span></button>`).join('')}</div>`;
  }
  function lehrerMenue() {
    modus = 'menu';
    const liste = Z.gruppen.length
      ? gruppenKarten((g) => (g.offeneStunde ? '<small>Rückschau offen</small>' : ''))
      : `<p>Noch keine Gruppe angelegt. Lege mit „Neue Gruppe“ den ersten Helden an.</p>`;
    const k = modal(
      `<h2>Welche Gruppe ist jetzt dran?</h2>${liste}<div class="zeile">` +
      `<button class="knopf blau" data-x="neu">+ Neue Gruppe</button>${Z.gruppen.length ? '<button class="knopf zweit" data-x="ausr">Ausrüstung</button>' : ''}<button class="knopf zweit" data-x="einst">Einstellungen</button>` +
      `<button class="knopf zweit" data-x="voll">Vollbild</button><button class="knopf zweit" data-x="sperren">Sperren</button></div>`
    );
    k.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || !k.contains(b)) return;
      if (b.dataset.id) stundeStarten(b.dataset.id);
      else if (b.dataset.x === 'neu') gruppeFormular();
      else if (b.dataset.x === 'ausr') ausruestungWahl();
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

  /* ---------- Ausrüstungskammer ---------- */
  function ausruestungWahl() {
    if (Z.gruppen.length === 1) return ausruestungKammer(Z.gruppen[0]);
    const k = modal(
      `<h2>Wessen Ausrüstung?</h2>${gruppenKarten(() => '')}` +
      `<div class="zeile"><button class="knopf zweit" data-x="zurueck">Zurück</button></div>`
    );
    k.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || !k.contains(b)) return;
      if (b.dataset.id) ausruestungKammer(Z.gruppen.find((g) => g.id === b.dataset.id));
      else lehrerMenue();
    };
  }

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
        `<div class="kammer"><div class="kammer-held">${G.szene(g.held.klasse, 'kas')}${G.held({ look, ausr: g.ausr, id: 'kammer', effekte: false, viewBox: '-160 -340 310 348', heldenKlasse: g.held.klasse })}</div>` +
        `<div class="kammer-rechts"><div class="kammer-reiterleiste">${reiter}</div><div class="kammer-teile">${teile}</div>` +
        `<div class="kammer-boni"><b>Aktive Boni:</b> ${boni.length ? boni.join(' · ') : 'noch keine'}</div></div></div>` +
        `<div class="zeile" style="margin-top:1.6vh"><button class="knopf blau" data-x="fertig">Fertig</button></div>`
      );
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

  /* ---------- Neue Gruppe ---------- */
  function gruppeFormular() {
    const f = { look: { geschlecht: 'held', haut: 0, haar: 0 }, stunden: 1, klasse: 'ritter' };
    const k = modal(
      `<h2>Neuen Helden erschaffen</h2><div class="formular"><div>` +
      `<label>Name der Lerngruppe</label><input id="fName" type="text" maxlength="24" placeholder="z. B. Musik 3/4 b">` +
      `<label>Name des Helden (von der Gruppe gewählt)</label><input id="fHeld" type="text" maxlength="22" placeholder="z. B. Sir Leo der Mutige">` +
      `<label>Klasse</label><div class="wahl" id="fKlasse">${HK.KLASSEN.map((c, i) => `<button data-v="${c.id}" ${c.aktiv ? (i === 0 ? 'class="an"' : '') : 'disabled'}>${c.name}${c.aktiv ? '' : ' <small>(bald)</small>'}</button>`).join('')}</div><div class="hinweistext" id="fKlasseInfo"></div>` +
      `<label>Held oder Heldin</label><div class="wahl" id="fGeschl"><button data-v="held" class="an">Held</button><button data-v="heldin">Heldin</button></div>` +
      `<label>Hautfarbe</label><div class="wahl" id="fHaut">${G.HAUT.map((h, i) => `<button class="farbe${i === 0 ? ' an' : ''}" data-v="${i}" style="background:${h.m}" aria-label="Hautfarbe ${i + 1}"></button>`).join('')}</div>` +
      `<label>Haarfarbe</label><div class="wahl" id="fHaar">${G.HAAR.map((h, i) => `<button class="farbe${i === 0 ? ' an' : ''}" data-v="${i}" style="background:${h}" aria-label="Haarfarbe ${i + 1}"></button>`).join('')}</div>` +
      `<label>Stunden pro Woche mit dieser Gruppe</label><div class="zaehler" id="fStd"><button data-d="-1">−</button><span>1</span><button data-d="1">+</button></div>` +
      `<p class="hinweistext">Danach richtet sich, wie schnell der Held aufsteigt und wie lange ein Bosskampf dauert.</p>` +
      `<p class="hinweistext" id="fFehler" style="color:#c0281e"></p>` +
      `</div><div class="vorschau" id="fVorschau"></div></div>` +
      `<div class="zeile"><button class="knopf zweit" id="fZurueck">Zurück</button><button class="knopf blau" id="fOk">Held erschaffen</button></div>`
    );
    const vorschau = () => {
      $('#fVorschau', k).innerHTML = G.szene(f.klasse, 'fvs') + G.held({ look: f.look, ausr: {}, id: 'fv', viewBox: '-125 -300 250 312', heldenKlasse: f.klasse });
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
    const klasseInfo = () => { const c = HK.KLASSEN.find((x) => x.id === f.klasse); $('#fKlasseInfo', k).textContent = c.lieblingswert === 'harmonie' ? 'Lieblingswert: Harmonie (+3, wenn alle vier Werte Punkte bekommen)' : `Lieblingswert: ${HK.wert(c.lieblingswert).name}`; };
    wahl('#fKlasse', (v) => { f.klasse = v; klasseInfo(); });
    klasseInfo();
    wahl('#fGeschl', (v) => { f.look.geschlecht = v; });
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
      `<h3>Gruppen</h3>` +
      (Z.gruppen.length ? Z.gruppen.map((g) => `<div class="reihe"><span class="n">${esc(g.name)} · ${esc(g.held.name)}</span><button class="knopf klein zweit" data-code="${g.id}">Heldencode</button><button class="knopf klein rot" data-weg="${g.id}">Löschen</button></div>`).join('') : '<p class="hinweistext">Noch keine Gruppen.</p>') +
      `<h3>Sicherung</h3><div class="reihe"><button class="knopf klein zweit" id="eSichern">Helden sichern (Datei)</button><button class="knopf klein zweit" id="eLaden">Helden laden (Datei)</button>` +
      `<button class="knopf klein zweit" id="eCode">Held aus Heldencode wiederherstellen</button><input type="file" id="eDatei" accept=".json,application/json" class="versteckt"></div>` +
      `<p class="hinweistext">Tipp: Nach jeder Rückschau steht der Heldencode unten in der Ecke. Fotografiere ihn ab und zu mit dem Handy.</p>` +
      `<h3>Lehrer-Code</h3><div class="reihe"><button class="knopf klein zweit" id="ePin">Lehrer-Code ändern</button></div>` +
      `</div><div class="zeile"><button class="knopf blau" id="eZurueck">Zurück</button></div>`
    );
    $('#eTon', k).onclick = () => { Z.ton = !Z.ton; speichern(); einstellungen(); };
    $('#eLaut', k).oninput = (e) => { Z.lautstaerke = +e.target.value; speichern(); };
    $('#eTest', k).onclick = () => HK.klang.test();
    k.querySelectorAll('[data-code]').forEach((b) => (b.onclick = () => zeigeCode(Z.gruppen.find((g) => g.id === b.dataset.code))));
    k.querySelectorAll('[data-weg]').forEach((b) => (b.onclick = async () => {
      const g = Z.gruppen.find((x) => x.id === b.dataset.weg);
      const ok = await frage('Gruppe löschen?', `<p><b>${esc(g.name)}</b> mit dem Helden <b>${esc(g.held.name)}</b> wird gelöscht. Das lässt sich nicht rückgängig machen.</p><p class="hinweistext">Wer sicher gehen will, fotografiert vorher den Heldencode ab.</p>`, 'Löschen');
      if (ok) { Z.gruppen = Z.gruppen.filter((x) => x !== g); speichern(); }
      einstellungen();
    }));
    $('#eSichern', k).onclick = sichernDatei;
    $('#eLaden', k).onclick = () => $('#eDatei', k).click();
    $('#eDatei', k).onchange = (e) => ladenDatei(e.target.files[0]);
    $('#eCode', k).onclick = ausCodeFormular;
    $('#ePin', k).onclick = async () => {
      if (await pinAbfrage()) { Z.pin = await codeFestlegen(); speichern(); await hinweis('Gespeichert', '<p>Der neue Lehrer-Code gilt ab sofort.</p>'); }
      einstellungen();
    };
    $('#eZurueck', k).onclick = lehrerMenue;
  }

  function zeigeCode(g) {
    const k = modal(
      `<h2>Heldencode</h2><p><b>${esc(g.name)}</b> · ${esc(g.held.name)}</p>` +
      `<p style="font-family:Consolas,'Courier New',monospace;font-size:5.4vh;letter-spacing:.12em;margin:3vh 0"><b>${L.heldencode(g)}</b></p>` +
      `<p class="hinweistext">Mit dem Handy abfotografieren. Damit lässt sich der Held jederzeit wiederherstellen,<br>z. B. wenn der Tafel-Browser seinen Speicher verliert. Namen sind nicht im Code enthalten.</p>` +
      `<div class="zeile"><button class="knopf blau" id="cZ">Zurück</button></div>`
    );
    $('#cZ', k).onclick = einstellungen;
  }

  function ausCodeFormular() {
    const k = modal(
      `<h2>Held aus Heldencode wiederherstellen</h2><div class="einst">` +
      `<div class="reihe"><span class="n">Name der Lerngruppe</span></div><input id="wName" type="text" style="width:100%;font-size:2.8vh;padding:1vh">` +
      `<div class="reihe"><span class="n">Name des Helden</span></div><input id="wHeld" type="text" style="width:100%;font-size:2.8vh;padding:1vh">` +
      `<div class="reihe"><span class="n">Heldencode (25 Zeichen)</span></div><input id="wCode" type="text" placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" style="width:100%;font-size:3.4vh;padding:1vh;font-family:Consolas,monospace;text-transform:uppercase">` +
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
    a.download = `heldenklasse-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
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
        await hinweis('Das hat nicht geklappt', '<p>Die Datei ist keine Heldenklasse-Sicherung.</p>');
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
    const ev = await wuerfeln();
    g.offeneStunde = { punkte: L.leerePunkte(), ereignis: ev, start: Date.now() };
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
    $('#levelZahl').textContent = g.level;
    setzeXP(g.level >= R.levelMax ? 1 : g.xp / L.levelKosten(g.level, g.stunden), false);
    const p = g.offeneStunde ? g.offeneStunde.punkte : L.leerePunkte();
    zeichneHeld(g, L.glanzStufe(p), true);
    zeichneEreignis(g.offeneStunde && g.offeneStunde.ereignis);
    zeichneWerte(p);
    zeichneBoss(g);
    $('#lehrerRand').classList.toggle('versteckt', modus !== 'stunde');
  }

  function setzeXP(anteil, animiert = true) {
    const f = $('#xpFuell');
    if (!animiert) f.style.transition = 'none';
    f.style.width = Math.max(0, Math.min(1, anteil)) * 100 + '%';
    if (!animiert) { void f.offsetWidth; f.style.transition = ''; }
  }

  function zeichneHeld(g, stufe, neu, haltung) {
    const pose = haltung || (stufe >= 5 ? 'triumph' : 'grund');
    let svg = $('#heldBox svg');
    if (neu || !svg || svg.getAttribute('data-pose') !== pose) {
      $('#heldBox').innerHTML = G.held({ look: g.held.look, ausr: g.ausr, pose, id: 'bh', viewBox: '-140 -312 280 320', heldenKlasse: g.held.klasse });
      svg = $('#heldBox svg');
      svg.setAttribute('data-pose', pose);
    }
    for (let k = 1; k <= 5; k++) svg.classList.toggle('g' + k, k <= stufe);
  }

  function zeichneWerte(p) {
    HK.WERTE.forEach((w) => {
      const k = $(`.wert-kachel[data-wert="${w.id}"]`);
      $('b', k).textContent = p[w.id];
      k.classList.toggle('erfuellt', p[w.id] > 0);
    });
    const voll = L.summe(p) >= R.grundMax;
    let krone = $('#werte .krone');
    if (voll && !krone) {
      krone = document.createElement('div');
      krone.className = 'krone';
      krone.innerHTML = G.krone();
      $('#werte').appendChild(krone);
    } else if (!voll && krone) krone.remove();
  }

  function zeichneBoss(g) {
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
    $('#bossBox').innerHTML = G.boss(g.boss.key);
  }

  let ereignisJetzt = null;
  function zeichneEreignis(id) {
    ereignisJetzt = HK.EREIGNISSE.find((e) => e.id === id) || null;
    HK.WERTE.forEach((w) => {
      const doppelt = !!ereignisJetzt && ereignisJetzt.wert === w.id;
      $(`.lk[data-wert="${w.id}"]`).classList.toggle('doppelt', doppelt);
      $(`.wert-kachel[data-wert="${w.id}"]`).classList.toggle('doppelt', doppelt);
      $(`.wert-kachel[data-wert="${w.id}"]`).classList.toggle('probe', !!ereignisJetzt && ereignisJetzt.id === 'vier');
    });
    const i = HK.EREIGNISSE.findIndex((e) => e.id === id);
    $('#ereignisBox').innerHTML = i < 0 ? '' : `<div class="ev">${miniWuerfel(i)}<div>${HK.EREIGNISSE[i].titel}</div></div>`;
  }

  /* ---------- Punkte ---------- */
  function punkt(wert, knopf) {
    if (modus !== 'stunde') return;
    const g = gruppe(), s = g.offeneStunde;
    const voll = L.summe(s.punkte) >= R.grundMax;
    const w = HK.wert(wert);
    funke(knopf, w.farbe, $('#heldBox'), () => {
      neuStarten($('#heldBox svg'), 'blitz');
      zeichneWerte(s.punkte);
      zeichneHeld(g, L.glanzStufe(s.punkte));
      if (!voll) neuStarten($(`.wert-kachel[data-wert="${wert}"]`), 'bump');
      else neuStarten($('#werte .krone'), 'bump');
    });
    if (voll) { HK.klang.krone(); return; } // Lob zählt weiter, die Zahl bleibt stehen
    s.punkte[wert] += 1;
    speichern();
    HK.klang.punkt(wert);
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
    const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - innerHeight * 0.15;
    const an = f.animate(
      [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${mx - x0}px,${my - y0}px) scale(1.4)` }, { transform: `translate(${x1 - x0}px,${y1 - y0}px) scale(.6)` }],
      { duration: dauer, easing: 'ease-in' }
    );
    an.onfinish = () => { f.remove(); if (fertig) fertig(); };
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
      const zurueck = g.bosseBesiegt > 0;
      const b = L.neuerBoss(g);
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
        $('#bkHinweis', k).classList.add('versteckt');
        setTimeout(() => $('#bkWeiter', k).classList.remove('versteckt'), 900);
      };
      $('#bkWeiter button', k).onclick = () => { modalZu(); zeichneBoss(g); res(); };
    });
  }

  /* ---------- Truhe ---------- */
  function truheOeffnen(g, gross, titel) {
    return new Promise((res) => {
      const item = L.truheZiehen(g, gross);
      speichern();
      if (!item) { res(null); return; }
      if (skip) { zeichneHeld(g, 0, true); res(item); return; }
      const k = modal(`<h2>${titel}</h2><div class="truhe-gross zu" id="tr">${G.truhe(gross, false)}</div><p>Tippe auf die Truhe!</p>`);
      $('#tr', k).onclick = () => {
        HK.klang.truhe();
        const s = item.seltenheit;
        const platz = HK.PLAETZE.find((p) => p.id === item.slot).name;
        k.innerHTML =
          `<h2>${titel}</h2><div class="truhe-gross" style="height:15vh">${G.truhe(gross, true, s.farbe)}</div>` +
          `<div class="item-karte" style="border-color:${s.farbe}"><div class="selt" style="color:${s.id === 'gewoehnlich' ? '#777' : s.farbe}">${s.name}</div>` +
          `<div class="bild">${G.itemVorschau(item.slot, item.tier, g.held.look, g.held.klasse)}</div><h3>${esc(item.name)}</h3><p>${platz} · ${HK.bonusText(item.bonus)}</p></div>` +
          `<div class="zeile"><button class="knopf blau" id="trAn">Anlegen!</button></div>`;
        $('#trAn', k).onclick = () => {
          modalZu();
          zeichneHeld(g, 0, true);
          neuStarten($('#heldBox svg'), 'blitz');
          HK.klang.punkt('mut');
          res(item);
        };
      };
    });
  }

  /* ---------- Rückschau ---------- */
  async function rueckschau(g, nachgeholt) {
    modus = 'rueckschau';
    skip = false;
    undoWeg();
    $('#lehrerRand').classList.add('versteckt');
    const stunde = g.offeneStunde;
    const erg = L.auswerten(g, stunde);
    const bossVorher = g.boss ? { key: g.boss.key, max: g.boss.max } : null;
    const res = L.anwenden(g, erg);
    g.offeneStunde = null;
    speichern(); // sofort sichern, falls die Tafel mitten in der Rückschau ausgeht

    const panel = $('#rueckschau');
    panel.classList.remove('versteckt');
    $('#werte').classList.add('versteckt'); // die Punkte stehen jetzt in der Rückschau
    $('#rsTitel').innerHTML = nachgeholt ? 'Rückschau<small>der letzten Stunde</small>' : 'Rückschau';
    $('#rsSkip').classList.remove('versteckt');
    const liste = $('#rsListe');
    $('#rsFuss').innerHTML = '';
    const p = stunde.punkte;

    // Takt 1: Punkte auf einen Blick, Boni in einer Zeile (Details auf Tipp)
    const details = [];
    erg.boni.forEach((b) => details.push(`<div>+${b.n} ${b.text}</div>`));
    if (erg.bonusGekappt) details.push(`<div>Höchstens +${R.bonusMax} Bonus pro Stunde</div>`);
    erg.schaden.forEach((x) => details.push(`<div class="rot">+${x.n} Schaden: ${x.text}</div>`));
    liste.innerHTML =
      `<div class="rs-werte">${HK.WERTE.map((w) => `<div class="rs-wert" style="--wf:${w.farbe}">${G.symbol(w.id, w.farbe)}<b>${p[w.id]}</b></div>`).join('')}</div>` +
      (erg.grund === 0
        ? `<div class="rs-gross klein">Heute noch keine Punkte. Nächstes Mal schafft ihr das!</div>`
        : `<div class="rs-gross"><span>${erg.grund} Punkte</span>` +
          (erg.bonus > 0 ? `<button class="bonus-chip" id="rsBonus">+${erg.bonus} Bonus</button>` : '') +
          `</div>`) +
      `<div id="rsDetails" class="versteckt">${details.join('')}</div>` +
      `<div class="rs-gross treffer versteckt" id="rsTreffer"></div>`;
    const chip = $('#rsBonus');
    if (chip) chip.onclick = () => $('#rsDetails').classList.toggle('versteckt');
    HK.klang.zaehl();
    await pause(2200);

    // Takt 2: ein Angriff auf den Boss
    if (bossVorher && erg.schadenGesamt > 0) {
      panel.style.opacity = '0';
      await angriff(g, erg.schadenGesamt, L.glanzStufe(p));
      $('#bossFuell').style.width = ((g.boss ? g.boss.leben : 0) / bossVorher.max) * 100 + '%';
      panel.style.opacity = '';
      const t = $('#rsTreffer');
      t.textContent = `Treffer! ${erg.schadenGesamt} Schaden`;
      t.classList.remove('versteckt');
      await pause(1100);
      if (res.bossBesiegt) await sieg(g, res.bossKey);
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

    // 6. Abschluss mit Heldencode
    $('#rsSkip').classList.add('versteckt');
    if (neu.length) liste.insertAdjacentHTML('beforeend', `<div class="rs-neu">Neu: ${neu.map((i) => esc(i.name)).join(', ')}</div>`);
    const knoepfe = nachgeholt
      ? `<button class="knopf blau" data-x="weiter">Weiter</button>`
      : `<button class="knopf zweit" data-x="sperren">Sperren</button><button class="knopf blau" data-x="menu">Nächste Gruppe</button>`;
    $('#rsFuss').innerHTML = `<div class="code">Heldencode: <b>${L.heldencode(g)}</b></div><div class="zeile" style="margin:0">${knoepfe}</div>`;
    skip = false;
    const wahl = await new Promise((r) => { $('#rsFuss').onclick = (e) => { const b = e.target.closest('button'); if (b) r(b.dataset.x); }; });
    panel.classList.add('versteckt');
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
      const w = (i / n) * Math.PI * 2 + Math.random() * 0.4, r = innerHeight * (0.1 + Math.random() * 0.14);
      e.animate(
        [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${Math.cos(w) * r}px,${Math.sin(w) * r + innerHeight * 0.05}px) rotate(260deg) scale(0)` }],
        { duration: 550 + Math.random() * 350, easing: 'cubic-bezier(.1,.7,.4,1)' }
      ).onfinish = () => e.remove();
    }
  }
  function beben() {
    if (ruhig || skip) return;
    const h = innerHeight * 0.008;
    $('#buehne').animate([[0, 0], [-h, h], [h, -h], [-h, -h / 2], [h / 2, h / 2], [0, 0]].map(([a, b]) => ({ transform: `translate(${a}px,${b}px)` })), { duration: 320 });
  }
  function konfetti(n, um) {
    if (ruhig || skip) return;
    const b = um ? um.getBoundingClientRect() : { left: 0, width: innerWidth };
    const farben = ['#ffcf3a', '#ff7d5a', '#7fd6ff', '#9ce07a', '#f07cff', '#fff'];
    for (let i = 0; i < n; i++) {
      const e = fxTeil('konfetti', b.left + Math.random() * b.width, -innerHeight * 0.04);
      e.style.background = farben[i % farben.length];
      const quer = (Math.random() - 0.5) * innerHeight * 0.3, dreh = 400 + Math.random() * 700;
      e.animate(
        [{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${quer}px,${innerHeight * 1.1}px) rotate(${dreh}deg) rotateX(${dreh}deg)` }],
        { duration: 1900 + Math.random() * 1500, delay: Math.random() * 700, easing: 'cubic-bezier(.3,.2,.7,1)', fill: 'backwards' }
      ).onfinish = () => e.remove();
    }
  }
  function lichtsaeule() {
    if (skip) return;
    const b = $('#heldBox').getBoundingClientRect();
    const e = fxTeil('lichtsaeule', b.left + b.width / 2, 0);
    e.style.height = b.bottom + 'px';
    setTimeout(() => e.remove(), 1700);
  }

  const PFEIL = `<svg viewBox="0 0 100 24"><path d="M12,12 L84,12" stroke="#1b1b22" stroke-width="8" stroke-linecap="round"/><path d="M12,12 L84,12" stroke="#e8d4a8" stroke-width="4"/><path d="M80,3 L98,12 L80,21 Z" fill="#dfe6ee" stroke="#1b1b22" stroke-width="3" stroke-linejoin="round"/><path d="M2,3 L14,3 L22,12 L14,21 L2,21 L10,12 Z" fill="#d8432e" stroke="#1b1b22" stroke-width="3" stroke-linejoin="round"/></svg>`;
  const NOTE = (f) => `<svg viewBox="0 0 60 70"><path d="M20,54 L20,12 L50,5 L50,46" fill="none" stroke="#1b1b22" stroke-width="11" stroke-linejoin="round"/><path d="M20,54 L20,12 L50,5 L50,46" fill="none" stroke="${f}" stroke-width="5"/><ellipse cx="13" cy="56" rx="11" ry="9" fill="${f}" stroke="#1b1b22" stroke-width="3.5"/><ellipse cx="43" cy="48" rx="11" ry="9" fill="${f}" stroke="#1b1b22" stroke-width="3.5"/></svg>`;

  const ANGRIFF = {
    async ritter(ziel) {
      const hb = $('#heldBox'), a = hb.getBoundingClientRect();
      const dx = ziel.links - (a.left + a.width * 0.55);
      const an = hb.animate(
        [
          { transform: 'translateX(0)' },
          { transform: 'translateX(-3vw) rotate(-4deg)', offset: 0.25 },
          { transform: `translateX(${dx}px) rotate(12deg)`, offset: 0.55 },
          { transform: `translateX(${dx}px) rotate(5deg)`, offset: 0.68 },
          { transform: 'translateX(0)' },
        ],
        { duration: 1400, easing: 'ease-in-out' }
      );
      await warte(760);
      return { farben: ['#fff', '#ffe27a', '#ffb03a'], hieb: true, danach: fertig(an, 700) };
    },
    async magier(ziel, t) {
      const f = t >= 5 ? '#9ff3ff' : t === 4 ? '#f07cff' : t === 3 ? '#c67cff' : '#5fc6ff';
      const p = heldPunkt(27, -330);
      HK.klang.zauber();
      const k = fxTeil('kugel', p.x, p.y);
      k.style.setProperty('--f', f);
      k.style.setProperty('--g', 7 + Math.max(0, t) * 1.2 + 'vh');
      await warte(750);
      await flug(k, ziel.x, ziel.y, 480, innerHeight * 0.06);
      return { farben: [f, '#fff', '#7f8cff'], ring: f };
    },
    async bogenschuetze(ziel) {
      await warte(450);
      for (let i = 0; i < 3; i++) {
        const p = heldPunkt(70, -184);
        HK.klang.pfeil();
        const letzter = i === 2;
        const e = fxTeil('pfeil', p.x, p.y, PFEIL);
        const auf = $('#heldBox .pfeil-auf');
        if (auf) auf.style.visibility = 'hidden';
        const fl = flug(e, ziel.x, ziel.y + (i - 1) * innerHeight * 0.06, 340, innerHeight * 0.05, true);
        if (letzter) { await fl; break; }
        fl.then(() => { neuStarten($('#bossBox svg'), 'getroffen'); splitter(ziel.x, ziel.y + (i - 1) * innerHeight * 0.06, ['#fff', '#ffe27a'], 6); });
        await warte(280);
        if (auf) auf.style.visibility = '';
        await warte(140);
      }
      return { farben: ['#fff', '#ffe27a', '#9ce07a'] };
    },
    async heiler(ziel) {
      HK.klang.licht();
      const p = heldPunkt(27, -330);
      const k = fxTeil('kugel', p.x, p.y);
      k.style.setProperty('--f', '#ffe27a');
      k.style.setProperty('--g', '8vh');
      await warte(700);
      k.remove();
      const e = fxTeil('lichtstrahl', ziel.x, 0);
      e.style.height = ziel.unten + 'px';
      setTimeout(() => e.remove(), 1100);
      await warte(260);
      return { farben: ['#fff', '#ffe27a', '#ffb0c4'], ring: '#fff3b0' };
    },
    async barde(ziel) {
      HK.klang.laute();
      const hb = $('#heldBox');
      hb.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(0)' }], { duration: 450, iterations: skip ? 1 : 2 });
      const farben = ['#ffcf3a', '#7fd6ff', '#ff9fb4', '#9ce07a', '#ffcf3a'], fluege = [];
      for (let i = 0; i < 5; i++) {
        const p = heldPunkt(30, -130);
        const e = fxTeil('note', p.x, p.y, NOTE(farben[i]));
        const y = ziel.y + (i - 2) * innerHeight * 0.045;
        fluege.push(flug(e, ziel.x, y, 700, innerHeight * (i % 2 ? 0.2 : 0.06)).then(() => { if (i < 4) { neuStarten($('#bossBox svg'), 'getroffen'); splitter(ziel.x, y, [farben[i], '#fff'], 5); } }));
        await warte(150);
      }
      await Promise.all(fluege);
      return { farben, ring: '#ffcf3a' };
    },
  };

  async function angriff(g, schaden, stufe) {
    const b = $('#bossBox').getBoundingClientRect();
    if (skip) { treffer(schaden, b, {}); return; }
    const kl = ANGRIFF[g.held.klasse] ? g.held.klasse : 'ritter';
    const ziel = { x: b.left + b.width * 0.5, y: b.top + b.height * 0.5, links: b.left + b.width * 0.25, unten: b.bottom };
    zeichneHeld(g, stufe, true, { bogenschuetze: 'schuss', barde: 'grund' }[kl] || 'triumph');
    const art = await ANGRIFF[kl](ziel, g.ausr.haende);
    treffer(schaden, b, art);
    if (art.danach) await art.danach;
    await warte(700);
    zeichneHeld(g, stufe, true);
  }
  function treffer(schaden, b, art) {
    HK.klang.treffer();
    neuStarten($('#bossBox svg'), 'getroffen');
    const x = b.left + b.width * 0.5, y = b.top + b.height * 0.45;
    const teile = [];
    if (art.hieb) teile.push(fxTeil('hieb', x, y, `<svg viewBox="0 0 100 100" style="width:100%;height:100%"><path d="M8,82 Q48,8 94,16" stroke="#fff" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M14,86 Q52,22 96,26" stroke="#ffe27a" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`));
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
    for (let i = 0; i < anzahl; i++) setTimeout(() => funke(quelle, i % 2 ? '#ffcf3a' : '#fff3b0', ziel, null, 800), i * 70);
    await pause(300);
    zeichneHeld(g, 0);
    await pause(700);
    if (res.levelUp) {
      setzeXP(1);
      await pause(1300);
      HK.klang.fanfare();
      $('#levelZahl').textContent = g.level;
      neuStarten($('#levelSchild'), 'hoch');
      zeichneHeld(g, 0, true, 'triumph');
      neuStarten($('#heldBox svg'), 'blitz');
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
    const svg = $('#bossBox svg');
    if (svg) svg.classList.add('besiegt');
    HK.klang.sieg();
    zeichneHeld(g, 5, true, 'triumph');
    konfetti(90);
    await banner('Sieg!', d.sieg, 3000);
    $('#bossBereich').classList.add('versteckt');
    $('#szene').classList.remove('kampf');
  }

  // Zum Ausprobieren in der Browser-Konsole
  HK.debug = { zustand: Z, gruppe, rueckschau: () => rueckschau(gruppe(), false) };

  init();
})();
