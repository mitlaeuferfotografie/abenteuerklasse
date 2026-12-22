/* Abenteuerklasse – Rechenregeln, Speicherung, Abenteuercode. Ohne Oberfläche. */
(function () {
  const HK = (window.HK = window.HK || {});
  const R = HK.REGELN;
  const L = (HK.logik = {});

  /* ---------- XP und Level ---------- */
  // Bei 1 Std./Woche kostet ein Level etwa eine sehr gute Stunde, sonst etwa eine gute Woche.
  // Die ersten drei Level gehen schneller.
  L.levelKosten = function (level, stunden) {
    const basis = 10 + 8 * (Math.max(1, stunden) - 1);
    const faktor = level === 1 ? 0.4 : level === 2 ? 0.6 : level === 3 ? 0.8 : 1;
    return Math.max(3, Math.round(basis * faktor));
  };
  // Ein Bosskampf soll etwa 3–4 Wochen dauern
  L.bossLeben = (stunden) => 35 * Math.max(1, stunden);

  L.summe = (p) => HK.WERTE.reduce((a, w) => a + (p[w.id] || 0), 0);
  L.leerePunkte = () => ({ willenskraft: 0, mut: 0, fokus: 0, teamgeist: 0 });
  L.glanzStufe = (p) => Math.min(5, Math.floor(L.summe(p) / 2));

  /* ---------- Rückschau auswerten ---------- */
  // Gemeinsames Stundenziel (statt Würfel): genug Punkte in dem Wert, den die Gruppe gewählt hat
  L.zielGeschafft = (stunde) => !!stunde.ziel && (stunde.punkte[stunde.ziel] || 0) >= R.zielPunkte;

  // Fähigkeit aufgeladen und heute sinnvoll?
  L.kraftBereit = function (g, stunde) {
    if ((g.kraft || 0) < R.kraftStunden || L.summe(stunde.punkte) === 0) return false;
    if (g.held.klasse !== 'magier') return true;
    return !g.zauber && HK.PLAETZE.some((pl) => L.besteStufe(g, pl.id) < 5);
  };

  // kraft: Die Gruppe setzt ihre Fähigkeit ein
  L.auswerten = function (g, stunde, kraft) {
    const p = stunde.punkte;
    const grund = Math.min(R.grundMax, L.summe(p));
    const boni = [];
    if (grund > 0) {
      const klasse = HK.KLASSEN.find((k) => k.id === g.held.klasse), klName = HK.klassenName(g.held.klasse, g.held.look);
      if (klasse && klasse.lieblingswert !== 'harmonie') {
        const n = Math.floor((p[klasse.lieblingswert] || 0) / 2);
        if (n > 0) boni.push({ text: `Klassenbonus ${klName}: ${HK.wert(klasse.lieblingswert).name}`, n, wert: klasse.lieblingswert });
      } else if (klasse && HK.WERTE.every((w) => p[w.id] > 0)) {
        boni.push({ text: `Klassenbonus ${klName}: Harmonie`, n: 3 });
      }
      const ev = HK.EREIGNISSE.find((e) => e.id === stunde.ereignis);
      if (ev && ev.wert && p[ev.wert] > 0) boni.push({ text: `Würfel: ${HK.wert(ev.wert).name} zählt doppelt`, n: p[ev.wert], wert: ev.wert });
      if (ev && ev.id === 'vier' && HK.WERTE.every((w) => p[w.id] > 0)) boni.push({ text: 'Vier-Werte-Probe geschafft', n: 3 });
      if (L.zielGeschafft(stunde)) boni.push({ text: `Stundenziel ${HK.wert(stunde.ziel).name} geschafft`, n: R.zielBonus });
      HK.PLAETZE.forEach((pl) => {
        const t = g.ausr[pl.id];
        if (t < 0) return;
        const it = HK.item(pl.id, t, g.held.klasse);
        if (it.bonus && it.bonus.art === 'wert' && p[it.bonus.wert] > 0) boni.push({ text: `durch ${it.name}`, n: 1, wert: it.bonus.wert });
      });
      if (HK.SET.plaetze.every((s) => g.ausr[s] >= HK.SET.stufe)) boni.push({ text: HK.SET.name, n: HK.SET.bonus });
    }
    const bonusRoh = boni.reduce((a, b) => a + b.n, 0);
    const bonus = Math.min(R.bonusMax, bonusRoh);
    let stern = L.zielGeschafft(stunde) ? stunde.ziel : null;
    const kl = g.held.klasse, faehig = HK.kraft(kl);
    kraft = !!kraft && grund > 0;
    let extra = null; // zählt zusätzlich, auch über die Bonusgrenze hinaus
    if (kraft && kl === 'barde') extra = { text: faehig.name, n: 3 };
    if (kraft && kl === 'heiler') {
      const rettung = stunde.ziel && !stern && p[stunde.ziel] === R.zielPunkte - 1;
      if (rettung) stern = stunde.ziel;
      extra = rettung ? { text: `${faehig.name}: Stundenziel gerettet`, n: 1 + R.zielBonus } : { text: faehig.name, n: 2 };
    }
    const xp = grund + bonus + (extra ? extra.n : 0);
    // Schaden: jeder XP-Punkt ist 1 Schaden, die Schwäche des Bosses zählt doppelt
    const schaden = [];
    if (g.boss && grund > 0) {
      const b = HK.BOSSE[g.boss.key];
      const sw = Math.min(p[b.schwaeche] || 0, grund);
      if (sw > 0) schaden.push({ text: `Schwachstelle ${HK.wert(b.schwaeche).name}`, n: sw, wert: b.schwaeche });
      HK.PLAETZE.forEach((pl) => {
        const t = g.ausr[pl.id];
        if (t < 0) return;
        const it = HK.item(pl.id, t, g.held.klasse);
        if (it.bonus && it.bonus.art === 'schaden') schaden.push({ text: `durch ${it.name}`, n: it.bonus.n });
      });
      if (kraft && kl === 'bogenschuetze') schaden.push({ text: faehig.name, n: 2 * grund - sw });
      if (kraft && kl === 'ritter') schaden.push({ text: faehig.name, n: xp + schaden.reduce((a, s) => a + s.n, 0) });
    }
    const schadenGesamt = g.boss ? xp + schaden.reduce((a, s) => a + s.n, 0) : 0;
    return { punkte: p, grund, boni, bonus, bonusGekappt: bonusRoh > bonus, xp, schaden, schadenGesamt, stern, extra, kraft };
  };

  // Wendet das Ergebnis an. Höchstens ein Level-Up pro Stunde.
  L.anwenden = function (g, erg) {
    const vorher = { level: g.level, xp: g.xp, kosten: L.levelKosten(g.level, g.stunden), bossLeben: g.boss ? g.boss.leben : 0 };
    if (erg.stern) { g.sterne = g.sterne || L.leerePunkte(); g.sterne[erg.stern] += 1; }
    if (erg.kraft) { g.kraft = 0; if (g.held.klasse === 'magier') g.zauber = true; }
    else if (erg.grund > 0) g.kraft = Math.min(R.kraftStunden, (g.kraft || 0) + 1);
    let levelUp = false;
    if (g.level < R.levelMax) {
      g.xp += erg.xp;
      const k = L.levelKosten(g.level, g.stunden);
      if (g.xp >= k) {
        g.level += 1;
        levelUp = true;
        const k2 = L.levelKosten(g.level, g.stunden);
        g.xp = g.level >= R.levelMax ? k2 : Math.min(g.xp - k, k2 - 1);
      }
    }
    const siege = L.besiegteBosse(g);
    let bossBesiegt = false, extraTruhe = false, bossKey = null;
    if (g.boss) {
      bossKey = g.boss.key;
      g.boss.leben = Math.max(0, g.boss.leben - erg.schadenGesamt);
      if (g.boss.leben === 0) {
        bossBesiegt = true;
        extraTruhe = (Date.now() - g.boss.start) / 864e5 < R.extraTruheTage;
        g.bosseBesiegt += 1;
        if (!siege.includes(bossKey)) siege.push(bossKey);
        g.boss = null;
      }
    }
    return { vorher, levelUp, bossBesiegt, extraTruhe, bossKey, nachher: { level: g.level, xp: g.xp, kosten: L.levelKosten(g.level, g.stunden) } };
  };

  /* ---------- Boss ---------- */
  // Welche Bosse die Gruppe schon besiegt hat (Abenteuerbuch). Ältere Spielstände: aus der Reihenfolge der Bosse abgeleitet.
  L.besiegteBosse = function (g) {
    if (!g.besiegt) {
      g.besiegt = g.bosseBesiegt >= HK.BOSS_POOL.length
        ? HK.BOSS_POOL.slice()
        : [...new Set(g.bossReihe || [])].filter((k) => HK.BOSS_POOL.includes(k) && !(g.boss && g.boss.key === k));
    }
    return g.besiegt;
  };
  // Legt schon am Stundenende fest, wer als Nächstes kommt, damit sein Schatten zu sehen ist
  L.naechsterBoss = function (g) {
    if (!HK.BOSS_POOL.includes(g.naechster)) {
      const reihe = g.bossReihe || [];
      let offen = HK.BOSS_POOL.filter((k) => !reihe.includes(k));
      if (!offen.length) {
        g.bossReihe = [];
        offen = HK.BOSS_POOL.filter((k) => k !== reihe[reihe.length - 1]); // nicht zweimal hintereinander derselbe
        if (!offen.length) offen = HK.BOSS_POOL.slice();
      }
      g.naechster = offen[Math.floor(Math.random() * offen.length)];
    }
    return g.naechster;
  };
  L.neuerBoss = function (g, key) {
    if (!key) key = L.naechsterBoss(g);
    delete g.naechster;
    g.bossReihe = (g.bossReihe || []).concat(key);
    const max = L.bossLeben(g.stunden);
    g.boss = { key, leben: max, max, start: Date.now() };
    return g.boss;
  };

  /* ---------- Truhe ---------- */
  // Höchste Stufe, die die Gruppe für einen Platz je gefunden hat (auch wenn gerade etwas anderes angelegt ist)
  L.besteStufe = function (g, slot) {
    let m = g.ausr[slot];
    (g.besitz || []).forEach((k) => { const [s2, t] = k.split('-'); if (s2 === slot) m = Math.max(m, +t); });
    return m;
  };
  // Alle gefundenen Stufen eines Platzes, aufsteigend
  L.gefunden = function (g, slot) {
    const set = new Set();
    (g.besitz || []).forEach((k) => { const [s2, t] = k.split('-'); if (s2 === slot) set.add(+t); });
    if (g.ausr[slot] >= 0) set.add(g.ausr[slot]);
    return [...set].sort((a, b) => a - b);
  };

  // Alles Beste ist gefunden: Dann bringen Truhen die übersprungenen Teile fürs Abenteuerbuch (sie werden nicht angelegt)
  L.sammelstueck = function (g) {
    const fehlt = [];
    HK.PLAETZE.forEach((pl) => { const da = L.gefunden(g, pl.id); for (let t = 0; t < 6; t++) if (!da.includes(t)) fehlt.push([pl.id, t]); });
    if (!fehlt.length) return null;
    const [slot, tier] = fehlt[Math.floor(Math.random() * fehlt.length)];
    g.besitz.push(`${slot}-${tier}`);
    return { ...HK.item(slot, tier, g.held.klasse), sammel: true };
  };

  L.truheZiehen = function (g, gross) {
    const glueck = g.glueck;
    g.glueck = false;
    const zauber = !!g.zauber; // Sternenzauber: eine Stufe besser als sonst
    g.zauber = false;
    let maxT = Math.min(5, 1 + Math.floor(g.level / 6) + (gross ? 1 : 0) + (zauber ? 1 : 0));
    const mindest = gross || glueck ? 2 : 0;
    const kandidaten = (grenze) =>
      HK.PLAETZE.map((pl) => ({ slot: pl.id, tier: Math.max(L.besteStufe(g, pl.id) + 1, mindest) })).filter((k) => k.tier <= grenze && k.tier <= 5);
    let k = kandidaten(maxT);
    if (!k.length) k = kandidaten(5);
    if (!k.length) return L.sammelstueck(g);
    const wahl = k[Math.floor(Math.random() * k.length)];
    // Glückssprung: mit Truhen-Boni wahrscheinlicher
    const truhenBoni = HK.PLAETZE.filter((pl) => g.ausr[pl.id] >= 0 && (HK.item(pl.id, g.ausr[pl.id], g.held.klasse).bonus || {}).art === 'truhe').length;
    if (zauber) wahl.tier = Math.min(5, wahl.tier + 1);
    else if (wahl.tier < 5 && wahl.tier < maxT && Math.random() < 0.15 + 0.1 * truhenBoni) wahl.tier += 1;
    g.ausr[wahl.slot] = wahl.tier; // das neue Teil ist besser als alles Bisherige und wird angelegt
    if (!g.besitz.includes(`${wahl.slot}-${wahl.tier}`)) g.besitz.push(`${wahl.slot}-${wahl.tier}`);
    return HK.item(wahl.slot, wahl.tier, g.held.klasse);
  };

  /* ---------- Gruppen und Speicher ---------- */
  L.neueGruppe = function ({ name, heldName, look, stunden, klasse }) {
    return {
      id: 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name, stunden: Math.max(1, Math.min(25, stunden | 0)),
      held: { name: heldName, klasse: klasse || 'ritter', look },
      level: 1, xp: 0,
      ausr: { kopf: -1, brust: -1, beine: -1, fuesse: -1, haende: -1, begleiter: -1 },
      besitz: [], boss: null, bosseBesiegt: 0, bossReihe: [], glueck: false,
      offeneStunde: null, erstellt: Date.now(),
    };
  };

  const SCHLUESSEL = 'heldenklasse.v1'; // früherer Name der App; nicht ändern, sonst sind die Spielstände weg
  L.laden = function () {
    try {
      const s = JSON.parse(localStorage.getItem(SCHLUESSEL));
      if (s && s.version === 1) {
        // Spielstände mit umbenannten Bossen weiterführen
        (s.gruppen || []).forEach((g) => {
          if (g.boss && !HK.BOSSE[g.boss.key]) g.boss.key = (HK.BOSS_ALT || {})[g.boss.key] || HK.BOSS_POOL[0];
          g.bossReihe = (g.bossReihe || []).map((k) => (HK.BOSS_ALT || {})[k] || k);
        });
        return s;
      }
    } catch (e) { /* leer */ }
    return { version: 1, pin: null, ton: false, lautstaerke: 0.6, gruppen: [] };
  };
  L.speichern = function (st) {
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify(st)); return true; } catch (e) { return false; }
  };

  /* ---------- Abenteuercode ---------- */
  // 30 Zeichen (Crockford-Base32, ohne I, L, O, U). Enthält alles außer den Namen.
  // Version 5: mit besiegten Bossen, Sternen und Fähigkeit. Ältere Codes (Version 1 bis 4) lassen sich weiter laden.
  const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const EPOCHE = Date.UTC(2026, 0, 1);
  const ALLE_ITEMS = [];
  HK.PLAETZE.forEach((pl) => { for (let t = 0; t < 6; t++) ALLE_ITEMS.push(`${pl.id}-${t}`); });

  function schreib(bits, wert, n) { for (let i = n - 1; i >= 0; i--) bits.push((wert >> i) & 1); }
  function lies(bits, pos, n) { let v = 0; for (let i = 0; i < n; i++) v = (v << 1) | bits[pos.i++]; return v; }
  function pruef(bits) { let s = 0; for (let i = 0; i < bits.length; i++) s = (s * 3 + bits[i] * (i + 7)) % 251; return s; }

  L.heldencode = function (g) {
    const b = [];
    const lk = g.held.look;
    schreib(b, 5, 3);
    schreib(b, Math.max(0, HK.KLASSEN.findIndex((k) => k.id === g.held.klasse)), 3);
    schreib(b, lk.geschlecht === 'heldin' ? 1 : 0, 1);
    schreib(b, lk.haut, 2);
    schreib(b, lk.haar, 2);
    schreib(b, g.level, 6);
    schreib(b, Math.min(255, g.xp), 8);
    schreib(b, g.stunden - 1, 5);
    HK.PLAETZE.forEach((pl) => schreib(b, g.ausr[pl.id] + 1, 3));
    ALLE_ITEMS.forEach((k) => b.push(g.besitz.includes(k) ? 1 : 0));
    const bi = g.boss ? HK.BOSS_POOL.indexOf(g.boss.key) : 7;
    schreib(b, bi < 0 ? 7 : bi, 3);
    schreib(b, g.boss ? Math.min(1023, g.boss.leben) : 0, 10);
    schreib(b, g.boss ? Math.max(0, Math.floor((g.boss.start - EPOCHE) / 864e5)) % 128 : 0, 7);
    schreib(b, Math.min(15, g.bosseBesiegt), 4);
    const siege = L.besiegteBosse(g);
    for (let i = 0; i < 6; i++) b.push(siege.includes(HK.BOSS_POOL[i]) ? 1 : 0);
    schreib(b, g.glueck ? 1 : 0, 1);
    HK.WERTE.forEach((w) => schreib(b, Math.min(63, (g.sterne || {})[w.id] || 0), 6));
    schreib(b, Math.min(3, g.kraft || 0), 2);
    schreib(b, g.zauber ? 1 : 0, 1);
    schreib(b, pruef(b), 8);
    while (b.length % 5) b.push(0);
    let s = '';
    for (let i = 0; i < b.length; i += 5) s += ALPHA[(b[i] << 4) | (b[i + 1] << 3) | (b[i + 2] << 2) | (b[i + 3] << 1) | b[i + 4]];
    return s.match(/.{1,5}/g).join('-');
  };

  L.ausHeldencode = function (code, name, heldName) {
    const roh = code.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
    if (roh.length !== 25 && roh.length !== 30) throw new Error('Der Abenteuercode muss 25 oder 30 Zeichen haben.');
    const b = [];
    for (const c of roh) {
      const v = ALPHA.indexOf(c);
      if (v < 0) throw new Error(`Unbekanntes Zeichen: ${c}`);
      schreib(b, v, 5);
    }
    const pos = { i: 0 };
    const version = lies(b, pos, 3);
    if (version < 1 || version > 5 || (version >= 4) !== (roh.length === 30)) throw new Error('Diesen Abenteuercode kennt die App nicht.');
    const klasse = version >= 2 ? (HK.KLASSEN[lies(b, pos, 3)] || HK.KLASSEN[0]).id : 'ritter';
    const look = { geschlecht: lies(b, pos, 1) ? 'heldin' : 'held', haut: lies(b, pos, 2) % 3, haar: lies(b, pos, 2) };
    const level = lies(b, pos, 6), xp = lies(b, pos, version >= 3 ? 8 : 9), stunden = lies(b, pos, 5) + 1;
    const ausr = {};
    HK.PLAETZE.forEach((pl) => { ausr[pl.id] = Math.min(5, lies(b, pos, 3) - 1); });
    const besitz = ALLE_ITEMS.filter(() => b[pos.i++] === 1);
    const bi = lies(b, pos, 3), leben = lies(b, pos, 10);
    let tage = lies(b, pos, version >= 3 ? 7 : 12);
    if (version >= 3) { // nur der Tag innerhalb von 128 Tagen steht im Code: der letzte passende Tag bis heute gilt
      const heute = Math.floor((Date.now() - EPOCHE) / 864e5);
      tage = heute - ((((heute - tage) % 128) + 128) % 128);
    }
    const besiegt = lies(b, pos, version === 5 ? 4 : 6);
    const siege = version >= 3 ? [0, 1, 2, 3, 4, 5].filter(() => b[pos.i++] === 1).map((i) => HK.BOSS_POOL[i]).filter(Boolean) : null;
    const glueck = lies(b, pos, 1) === 1;
    const sterne = L.leerePunkte();
    if (version >= 4) HK.WERTE.forEach((w) => { sterne[w.id] = lies(b, pos, 6); });
    const kraft = version === 5 ? lies(b, pos, 2) : 0, zauber = version === 5 && lies(b, pos, 1) === 1;
    const nutz = pos.i;
    const sum = lies(b, pos, 8);
    if (sum !== pruef(b.slice(0, nutz))) throw new Error('Der Abenteuercode ist nicht vollständig richtig. Bitte noch einmal genau abtippen.');
    const g = L.neueGruppe({ name, heldName, look, stunden, klasse });
    Object.assign(g, { level: Math.max(1, level), xp, ausr, besitz, bosseBesiegt: besiegt, glueck });
    if (bi < HK.BOSS_POOL.length) {
      const max = L.bossLeben(stunden);
      g.boss = { key: HK.BOSS_POOL[bi], leben: Math.min(leben, max), max, start: EPOCHE + tage * 864e5 };
    }
    if (siege) g.besiegt = siege;
    if (version >= 4) g.sterne = sterne;
    Object.assign(g, { kraft, zauber });
    g.bossReihe = (siege && siege.length < HK.BOSS_POOL.length ? siege.slice() : []).filter((k) => !g.boss || k !== g.boss.key);
    if (g.boss) g.bossReihe.push(g.boss.key);
    return g;
  };
})();
