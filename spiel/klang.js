/* Abenteuerklasse – Klänge: kurze echte Aufnahmen aus ton/. Standardmäßig aus.
   Lassen sich die Dateien nicht laden (z. B. index.html direkt geöffnet), springen die einfachen gerechneten Töne ein. */
(function () {
  const HK = (window.HK = window.HK || {});
  let ctx = null, ausgang = null;
  const an = () => HK.zustand && HK.zustand.ton;
  const laut = () => (HK.zustand ? HK.zustand.lautstaerke : 0.6);

  function c() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      ctx = new A();
      // Bremse, damit mehrere Klänge zugleich nicht übersteuern
      ausgang = ctx.createDynamicsCompressor();
      ausgang.threshold.value = -10; ausgang.ratio.value = 6; ausgang.attack.value = 0.002; ausgang.release.value = 0.2;
      ausgang.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function ton(freq, start, dauer, typ = 'sine', vol = 0.25, bis) {
    const a = c();
    if (!a) return;
    const t0 = a.currentTime + start;
    const o = a.createOscillator(), g = a.createGain();
    o.type = typ;
    o.frequency.setValueAtTime(freq, t0);
    if (bis) o.frequency.exponentialRampToValueAtTime(bis, t0 + dauer);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol * laut(), t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
    o.connect(g).connect(ausgang);
    o.start(t0);
    o.stop(t0 + dauer + 0.05);
  }
  const HOEHE = { willenskraft: 660, mut: 784, fokus: 880, teamgeist: 988 };

  const EINFACH = {
    punkt(wert) { const f = HOEHE[wert] || 880; ton(f, 0, 0.18, 'sine', 0.18); ton(f * 1.5, 0.06, 0.2, 'sine', 0.1); },
    krone() { [1047, 1319, 1568].forEach((f, i) => ton(f, i * 0.06, 0.25, 'triangle', 0.12)); },
    zaehl() { ton(1200, 0, 0.05, 'square', 0.04); },
    wuerfel() { for (let i = 0; i < 8; i++) ton(300 + Math.random() * 300, i * 0.07, 0.04, 'square', 0.05); },
    treffer() { ton(180, 0, 0.3, 'sawtooth', 0.2, 60); ton(90, 0, 0.35, 'sine', 0.3, 40); },
    zauber() { ton(220, 0, 0.8, 'sine', 0.16, 880); [1175, 1397, 1760].forEach((f, i) => ton(f, 0.35 + i * 0.12, 0.25, 'sine', 0.08)); },
    pfeil() { ton(1400, 0, 0.16, 'triangle', 0.14, 300); ton(160, 0, 0.12, 'square', 0.06); },
    licht() { [523, 659, 784, 1047, 1319].forEach((f, i) => ton(f, i * 0.1, 0.7, 'sine', 0.1)); },
    laute() { [392, 494, 587, 784, 587, 784].forEach((f, i) => { ton(f, i * 0.13, 0.4, 'triangle', 0.18); ton(f * 2, i * 0.13, 0.2, 'sine', 0.05); }); },
    fanfare() { [[523, 0], [659, 0.14], [784, 0.28], [1047, 0.42]].forEach(([f, t]) => { ton(f, t, 0.3, 'triangle', 0.2); ton(f / 2, t, 0.3, 'square', 0.05); }); ton(1047, 0.56, 0.7, 'triangle', 0.22); },
    truhe() { for (let i = 0; i < 10; i++) ton(900 + i * 140, i * 0.045, 0.2, 'sine', 0.1); },
    sieg() { [[392, 0], [523, 0.18], [659, 0.36], [784, 0.54], [659, 0.72], [784, 0.86]].forEach(([f, t]) => ton(f, t, 0.35, 'triangle', 0.22)); ton(1047, 1.0, 1.0, 'triangle', 0.25); },
    dunkel() { ton(110, 0, 1.2, 'sawtooth', 0.12, 70); },
    klick() { ton(700, 0, 0.05, 'sine', 0.08); },
  };

  /* ---------- Echte Aufnahmen ---------- */
  const DATEIEN = [
    'punkt-willenskraft', 'punkt-mut', 'punkt-fokus', 'punkt-teamgeist', 'krone', 'klick', 'zaehl', 'wuerfel', 'anlegen', 'truhe', 'xp',
    'fanfare', 'sieg', 'dunkel', 'hieb-1', 'hieb-2', 'zauber', 'pfeil-1', 'pfeil-2', 'einschlag', 'licht', 'laute',
    'treffer', 'treffer-ritter-1', 'treffer-ritter-2', 'treffer-ritter-3', 'treffer-magier', 'treffer-bogenschuetze', 'treffer-heiler', 'treffer-barde',
    ...['bruellgrimm', 'schattenritter', 'zwietracht', 'morwen', 'vorax', 'irrwisch'].flatMap((b) => ['ruf-' + b, 'ende-' + b]),
  ];
  const VERSION = (/\?v=\d+/.exec((document.currentScript || {}).src || '') || [''])[0];
  const lager = {}; // Name → fertiger Klang, null = nicht ladbar
  const unterwegs = {};
  function hole(name) {
    return (unterwegs[name] = unterwegs[name] || fetch(`ton/${name}.mp3${VERSION}`)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then((b) => c().decodeAudioData(b))
      .then((b) => (lager[name] = b), () => (lager[name] = null)));
  }
  const lade = () => { if (c()) DATEIEN.forEach(hole); };
  let xpFrei = 0;
  function abspielen(b, tempo = 1, abstand = 0) {
    const a = c(), q = a.createBufferSource(), g = a.createGain();
    q.buffer = b;
    q.playbackRate.value = tempo; // schneller = höher
    g.gain.value = 1.5 * laut();
    q.connect(g).connect(ausgang);
    // abstand: ruckelt das Bild, kommen die Funken gebündelt an; die Töne bleiben trotzdem gleichmäßig
    const t = abstand ? Math.max(a.currentTime, xpFrei) : a.currentTime;
    if (abstand) xpFrei = t + abstand;
    q.start(t);
  }
  const letzte = {};
  // name: Datei in ton/, anzahl: so viele Fassungen gibt es (nie zweimal dieselbe hintereinander), ersatz: gerechneter Ton
  function spiele(name, ersatz, anzahl, tempo, abstand) {
    if (!c()) return;
    if (anzahl) {
      const n = letzte[name] ? 1 + ((letzte[name] - 1 + 1 + Math.floor(Math.random() * (anzahl - 1))) % anzahl) : 1 + Math.floor(Math.random() * anzahl);
      letzte[name] = n;
      name += '-' + n;
    }
    if (lager[name]) { abspielen(lager[name], tempo, abstand); return; }
    const seit = performance.now();
    lade();
    hole(name).then((b) => {
      if (performance.now() - seit > 500) return; // zu spät, passt nicht mehr zum Bild
      if (b) abspielen(b, tempo, abstand); else if (ersatz) ersatz();
    });
  }
  // Browser erlauben Ton erst nach dem ersten Antippen
  addEventListener('pointerdown', () => { if (an()) lade(); }, { capture: true });

  const KLASSEN = ['ritter', 'magier', 'bogenschuetze', 'heiler', 'barde'];
  const LEITER = [-3, 0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // Halbtöne, klettert mit jedem Funken
  const wenn = (f) => (...x) => { if (an()) f(...x); };
  HK.klang = {
    punkt: wenn((wert) => spiele('punkt-' + wert, () => EINFACH.punkt(wert))),
    treffer: wenn((klasse) => spiele(KLASSEN.includes(klasse) ? 'treffer-' + klasse : 'treffer', EINFACH.treffer, klasse === 'ritter' ? 3 : 0)),
    hieb: wenn(() => spiele('hieb', null, 2)),
    pfeil: wenn(() => spiele('pfeil', EINFACH.pfeil, 2)),
    einschlag: wenn(() => spiele('einschlag')),
    anlegen: wenn(() => spiele('anlegen', () => EINFACH.punkt('mut'))),
    // nebenbei: nur, wenn er sich nicht gerade erst gemeldet hat
    ruf: wenn((boss, nebenbei) => { const t = performance.now(); if (nebenbei && t - (letzte.ruf || -1e9) < 20000) return; letzte.ruf = t; spiele('ruf-' + boss); }),
    ende: wenn((boss) => spiele('ende-' + boss)),
    xp: wenn((i) => { const t = 2 ** (LEITER[Math.min(i, LEITER.length - 1)] / 12); spiele('xp', () => ton(784 * t, 0, 0.15, 'sine', 0.08), 0, t, 0.065); }),
    test: () => spiele('fanfare', EINFACH.fanfare),
  };
  ['krone', 'zaehl', 'wuerfel', 'zauber', 'licht', 'laute', 'fanfare', 'truhe', 'sieg', 'dunkel', 'klick'].forEach((n) => (HK.klang[n] = wenn(() => spiele(n, EINFACH[n]))));
})();
