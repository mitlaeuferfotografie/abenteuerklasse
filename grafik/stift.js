/* Abenteuerklasse – Zeichenhilfen für den Comic-Stil und die gemeinsame Bewegungsuhr. */
(function () {
  const HK = (window.HK = window.HK || {});
  HK.grafik = HK.grafik || {};
  const OL = '#17121f', G = 180 / Math.PI;
  let nr = 0;
  const f1 = (n) => String(Math.round(n * 10) / 10);
  const lerp = (a, b, t) => a + (b - a) * t;

  // Form durch Punkte: [x,y] = weich, [x,y,1] = Ecke
  function form(p, zu = true) {
    const n = p.length, at = (i) => (zu ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
    let d = `M${f1(p[0][0])},${f1(p[0][1])}`;
    for (let i = 0; i < (zu ? n : n - 1); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2), k = 1 / 6;
      const c1 = b[2] ? [b[0] + (c[0] - b[0]) / 3, b[1] + (c[1] - b[1]) / 3] : [b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k];
      const c2 = c[2] ? [c[0] - (c[0] - b[0]) / 3, c[1] - (c[1] - b[1]) / 3] : [c[0] - (e[0] - b[0]) * k, c[1] - (e[1] - b[1]) * k];
      d += ` C${f1(c1[0])},${f1(c1[1])} ${f1(c2[0])},${f1(c2[1])} ${f1(c[0])},${f1(c[1])}`;
    }
    return d + (zu ? 'Z' : '');
  }
  const eckig = (p) => 'M' + p.map((q) => f1(q[0]) + ',' + f1(q[1])).join(' L') + 'Z';
  const kreis = (x, y, r, ry = r) => `M${f1(x - r)},${f1(y)} a${f1(r)},${f1(ry)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(ry)} 0 1,0 ${f1(-2 * r)},0Z`;
  const vieleck = (x, y, r, n, dreh = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832 + dreh; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
  const zacken = (x, y, r, r2, n, dreh = -1.5708) => Array.from({ length: n * 2 }, (_, i) => { const a = i / n * 3.14159 + dreh, k = i % 2 ? r2 : r; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; });
  const flaeche = (d, f, o) => `<path d="${d}" fill="${f}"${o ? ` opacity="${o}"` : ''}/>`;
  // Teil mit kräftigem Umriss (unten rechts dicker) und harten Schatten- und Lichtflächen
  function teil(d, farbe, innen = [], w = 6.5) {
    const id = 'hkc' + ++nr;
    return `<path d="${d}" fill="${OL}" stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" transform="translate(.8,1.4)"/><path d="${d}" fill="${farbe}"/>` +
      (innen.length ? `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${innen.map(([x, f, o]) => flaeche(x, f, o)).join('')}</g>` : '');
  }
  const linie = (d, w = 2.4, f = OL) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  function stein(x, y, r, f = '#c457ff', s = '#7d1fc4') {
    return teil(eckig([[x, y - r], [x + r * 0.85, y], [x, y + r], [x - r * 0.85, y]]), f, [[eckig([[x, y - r], [x + r, y], [x, y + r]]), s], [eckig([[x - r * 0.45, y - r * 0.1], [x, y - r * 0.7], [x, y - r * 0.1]]), '#fff']], 4);
  }
  // Farbton abdunkeln (hintere Körperseite)
  const dunkler = (c, k = 0.76) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * k + (i === 5 ? 8 : 0)).toString(16).padStart(2, '0')).join('');
  const hinten = (m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, dunkler(v)]));

  // Zwei Knochen von a nach b. seite 1/-1 = Beugerichtung, dazwischen zeigt das Gelenk zum Betrachter (Knochen wirken verkürzt).
  function zweiKnochen(ax, ay, bx, by, l1, l2, seite, fest, anteil = 0) {
    const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 0.01, m = Math.min(d, l1 + l2 - 0.4);
    const ux = dx / d, uy = dy / d, p = Math.max(-l1, Math.min(l1, (l1 * l1 + m * m - l2 * l2) / (2 * m))), h = Math.sqrt(Math.max(0, l1 * l1 - p * p)) * seite;
    let kx = ax + ux * p - uy * h, ky = ay + uy * p + ux * h;
    if (anteil) { kx = lerp(kx, fest[0], anteil); ky = lerp(ky, fest[1], anteil); }
    const ex = ax + ux * m, ey = ay + uy * m;
    return { kx, ky, ex, ey, zuWeit: Math.max(0, d - m), w1: Math.atan2(ky - ay, kx - ax) * G - 90, w2: Math.atan2(ey - ky, ex - kx) * G - 90, s1: Math.max(0.5, Math.hypot(kx - ax, ky - ay) / l1), s2: Math.max(0.5, Math.hypot(ex - kx, ey - ky) / l2) };
  }
  const lage = ([x, y, w = 0, sx = 1, sy = sx]) => `translate(${f1(x)},${f1(y)}) rotate(${f1(w)})${sx === 1 && sy === 1 ? '' : ` scale(${sx.toFixed(3)},${sy.toFixed(3)})`}`;
  const KURVE = {
    aus: (t) => 1 - Math.pow(1 - t, 3), ein: (t) => t * t * t, weich: (t) => t * t * (3 - 2 * t), gerade: (t) => t,
  };
  KURVE.feder = (t) => (t >= 1 ? 1 : 1 + Math.pow(2, -9 * t) * Math.sin((t * 8 - 0.75) * 2.094));

  /* Bewegungsuhr: treibt alle belebten Figuren an, die noch auf der Seite stehen.
     In Ruhe reichen 30 Bilder pro Sekunde, das schont ältere Tafelrechner. */
  const figuren = new Set();
  let letzte = 0, laeuft = false, stopp = 0;
  const ruhig = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)').matches : false;
  const uhr = {
    tempo: 1,
    dazu(f) { figuren.add(f); if (!laeuft) { laeuft = true; letzte = performance.now(); requestAnimationFrame(schlag); } },
    halt(s) { stopp = Math.max(stopp, s); }, // kurzes Einfrieren beim Treffer
  };
  // Was in einem Bereich mit der Klasse "ruht" steht, ist gerade verdeckt und kostet keine Rechenzeit
  const verdeckt = (e) => !!e.closest('.ruht');
  function schlag(jetzt) {
    figuren.forEach((f) => { if (!f.svg.isConnected) { figuren.delete(f); if (f.weg) f.weg(); } });
    if (!figuren.size) { laeuft = false; nebenherFrei(); return; }
    requestAnimationFrame(schlag);
    const wach = [...figuren].filter((f) => !verdeckt(f.svg) && (!f.svg._backt || f.aktiv())), aktiv = wach.some((f) => f.aktiv());
    if (!aktiv && jetzt - letzte < 30) return;
    let dt = Math.min(0.05, Math.max(0, (jetzt - letzte) / 1000)) * uhr.tempo;
    letzte = jetzt;
    if (uhr.nebenAus) nebenherFrei(); else nebenher(jetzt);
    if (stopp > 0) { stopp -= dt; return; }
    wach.forEach((f) => { if (!ruhig || f.aktiv()) f.bild(dt); });
  }

  /* Endlose Kleinbewegungen (Wolken, Aura, Leuchtsteine): der Browser würde dafür 60-mal pro Sekunde alles neu malen.
     Hier laufen sie im Takt der Uhr mit: Figuren 30-mal, der Hintergrund 15-mal pro Sekunde. */
  const NEBEN = '.held-svg, .boss-svg, .szene-svg', neben = new Map();
  let gesucht = -1e9, nebenZeit = 0, runde = 0;
  function nebenher(jetzt) {
    if (ruhig || !document.getAnimations || jetzt - nebenZeit < 30) return;
    nebenZeit = jetzt; runde++;
    if (jetzt - gesucht > 400) {
      gesucht = jetzt;
      document.getAnimations().forEach((a) => {
        const e = a.effect && a.effect.target;
        if (!a.animationName || a.playState !== 'running' || !e || !e.closest) return;
        const svg = e.closest(NEBEN);
        if (!svg || a.effect.getTiming().iterations !== Infinity) return;
        const zeit = a.currentTime || 0;
        a.pause();
        neben.set(a, { e, start: jetzt - zeit, szene: svg.matches('.szene-svg') });
      });
      neben.forEach((n, a) => { if (!n.e.isConnected || a.playState === 'idle') neben.delete(a); });
    }
    neben.forEach((n, a) => { if (n.szene && runde % 2) return; if (!verdeckt(n.e)) a.currentTime = Math.max(0, jetzt - n.start); });
  }
  // Ohne Figuren steht die Uhr: dann bewegt der Browser den Hintergrund wieder selbst
  function nebenherFrei() { neben.forEach((n, a) => { if (n.e.isConnected && a.playState === 'paused') a.play(); }); neben.clear(); gesucht = -1e9; }

  // Ablauf aus Schritten [Dauer, Zielwerte, Kurve, Aktion]. Läuft auch zu Ende, wenn das Fenster im Hintergrund ruht.
  function ablauf(werte) {
    let f = null;
    const naechster = () => {
      f.i++; f.t = 0;
      if (f.i >= f.schritte.length) { const g = f; f = null; clearTimeout(g.not); g.r(); return; }
      const s = f.schritte[f.i]; if (s[3]) s[3](); f.von = { ...werte };
    };
    return {
      get an() { return !!f; },
      spiele(schritte) {
        if (f) { clearTimeout(f.not); const r = f.r; f = null; r(); }
        return new Promise((r) => {
          const ms = schritte.reduce((a, s) => a + s[0], 0) * 1000 / uhr.tempo;
          f = { schritte, i: -1, t: 0, r }; const ich = f;
          f.not = setTimeout(() => { while (f === ich) { const s = f.schritte[f.i]; Object.assign(werte, s[1]); naechster(); } }, ms + 1500);
          naechster();
        });
      },
      weiter(dt) {
        if (!f) return;
        const s = f.schritte[f.i]; f.t += dt;
        const k = KURVE[s[2] || 'weich'](Math.min(1, f.t / s[0]));
        Object.keys(s[1]).forEach((n) => { if (typeof s[1][n] === 'number') werte[n] = lerp(f.von[n] ?? s[1][n], s[1][n], k); });
        if (f.t >= s[0]) naechster();
      },
    };
  }

  /* Vorrendern: wandelt die unbeweglichen Zeichnungen in jedem Körperteil einmal in ein Bild um.
     Danach muss der Rechner beim Bewegen nur noch fertige Bilder verschieben (wichtig für schwächere Tafelrechner).
     Teile, deren Inhalt sich ständig ändert, tragen e._live und bleiben Vektoren. Klappt etwas nicht, bleibt die Zeichnung einfach stehen. */
  const NS = 'http://www.w3.org/2000/svg', gebacken = new Map(), BEWEGT = '[data-t],[data-b],.rune,.flamme,.schweif,.fluegel-l,.fluegel-r,.begl,.begl-flug,.aura,.strahlen,.funken,.schatten-dunst';
  let messfeld = null;
  const luft = () => new Promise((r) => { let da = false; const f = () => { if (!da) { da = true; r(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 60); }); // ein Bild abwarten, im Hintergrund kurz
  // Das Verpacken der fertigen Bilder übernimmt ein eigener Rechenfaden, damit die Bewegung weiterläuft
  let packer = null, packNr = 0;
  const pakete = new Map();
  try {
    if (window.Worker && window.OffscreenCanvas && window.createImageBitmap) {
      packer = new Worker(URL.createObjectURL(new Blob(['onmessage=async(e)=>{const{n,b}=e.data;try{const c=new OffscreenCanvas(b.width,b.height);c.getContext("2d",{willReadFrequently:true}).drawImage(b,0,0);b.close();postMessage({n,d:await c.convertToBlob()})}catch(x){postMessage({n})}}'], { type: 'text/javascript' })));
      packer.onmessage = (e) => { const p = pakete.get(e.data.n); pakete.delete(e.data.n); if (p) p(e.data.d); };
      packer.onerror = () => { packer = null; pakete.forEach((p) => p()); pakete.clear(); };
    }
  } catch (e) { packer = null; }
  async function verpackt(img, w, h) {
    if (packer) {
      const n = ++packNr, b = await createImageBitmap(img); // zeichnet nebenher statt am Stück
      const d = await new Promise((r) => { pakete.set(n, r); setTimeout(() => { pakete.delete(n); r(); }, 4000); packer.postMessage({ n, b }, [b]); });
      if (d) return URL.createObjectURL(d);
    }
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, w, h);
    return c.toDataURL();
  }
  async function backe(svg) {
    const px = svg.getScreenCTM ? svg.getScreenCTM() : null;
    if (!px || !px.a) return;
    // in halben Stufen, damit fast gleich große Figuren dieselben Bilder nutzen
    const k = Math.min(4, Math.max(1, Math.ceil(Math.hypot(px.a, px.b) * (window.devicePixelRatio || 1) * 2) / 2));
    if (!messfeld) { messfeld = document.createElementNS(NS, 'svg'); messfeld.setAttribute('style', 'position:absolute;width:10px;height:10px;left:-999px;top:0;visibility:hidden'); document.body.appendChild(messfeld); }
    const laeufe = [];
    (function suche(e) {
      if (e._live) return;
      let lauf = [];
      const schluss = () => { if (lauf.some((n) => n.querySelector('clipPath') || n.tagName === 'clipPath') || lauf.length > 3) laeufe.push(lauf); lauf = []; };
      [...e.children].forEach((c) => {
        if (c.tagName === 'defs' || c.tagName === 'image') { schluss(); return; }
        if (c.matches(BEWEGT) || c.querySelector(BEWEGT) || c.dataset.t || c.dataset.b) { schluss(); if (!c.matches('.rune,.aura,.strahlen,.funken,.schatten-dunst')) suche(c); } else lauf.push(c);
      });
      schluss();
    })(svg);
    // Erst alle neuen Teile gemeinsam ausmessen, dann in kleinen Happen umwandeln: so stockt keine laufende Bewegung
    const offen = laeufe.map((lauf) => { const html = lauf.map((n) => n.outerHTML).join(''); return { lauf, html, schluessel: k + html.replace(/hkc\d+/g, 'c') }; });
    const neu = offen.filter((t) => !gebacken.has(t.schluessel));
    if (neu.length) {
      messfeld.innerHTML = neu.map((t) => `<g>${t.html}</g>`).join('');
      [...messfeld.children].forEach((g, i) => { const b = g.getBBox(); neu[i].b = { x: b.x, y: b.y, width: b.width, height: b.height }; });
      messfeld.innerHTML = '';
    }
    // Alle Bilder nebeneinander laden, dann der Reihe nach zeichnen (höchstens 8 Millisekunden am Stück)
    neu.forEach((t) => {
      const rand = 12, x = t.b.x - rand, y = t.b.y - rand, w = t.b.width + 2 * rand, h = t.b.height + 2 * rand;
      if (!t.b.width || !t.b.height || w * h * k * k > 4e6) return;
      t.mass = { x, y, w, h };
      t.img = new Image();
      t.img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="${NS}" viewBox="${x} ${y} ${w} ${h}" width="${Math.ceil(w * k)}" height="${Math.ceil(h * k)}" preserveAspectRatio="none">${t.html}</svg>`);
      t.fertig = t.img.decode().then(() => true, () => false);
    });
    const tausche = (lauf, bild) => new Promise((r) => {
      if (!svg.isConnected || !lauf[0].parentNode) { r(); return; }
      const e = document.createElementNS(NS, 'image');
      Object.entries({ x: bild.x, y: bild.y, width: bild.w, height: bild.h, preserveAspectRatio: 'none', opacity: 0 }).forEach(([n, v]) => e.setAttribute(n, v));
      e.onload = () => { e.removeAttribute('opacity'); lauf.forEach((n) => n.remove()); r(); };
      e.onerror = () => { e.remove(); r(); };
      e.setAttribute('href', bild.url);
      lauf[0].parentNode.insertBefore(e, lauf[0]);
    });
    svg._backt = true;
    const alle = [];
    let seit = performance.now();
    for (const t of offen) {
      const da = gebacken.get(t.schluessel);
      if (da) { alle.push(da.then((bild) => bild && tausche(t.lauf, bild))); continue; }
      if (!t.img || !(await t.fertig)) continue;
      if (performance.now() - seit > 8) { await luft(); seit = performance.now(); }
      if (!svg.isConnected) break;
      const { x, y, w, h } = t.mass;
      const p = verpackt(t.img, Math.ceil(w * k), Math.ceil(h * k)).then((url) => ({ x, y, w, h, url }), () => { gebacken.delete(t.schluessel); return null; });
      if (gebacken.size > 600) gebacken.clear();
      gebacken.set(t.schluessel, p);
      alle.push(p.then((bild) => bild && tausche(t.lauf, bild)));
    }
    await Promise.race([Promise.all(alle), new Promise((r) => setTimeout(r, 2500))]);
    svg._backt = false;
  }

  HK.stift = { OL, G, f1, lerp, form, eckig, kreis, vieleck, zacken, flaeche, teil, linie, stein, dunkler, hinten, zweiKnochen, lage, backe, KURVE, uhr, ablauf };
})();
