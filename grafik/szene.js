/* Heldenklasse – Hintergründe und Symbole. */
(function () {
  const HK = (window.HK = window.HK || {});
  HK.grafik = HK.grafik || {};
  const OL = '#1b1b22';

  /* Ein Schauplatz je Klasse. Rechts ein dunkles Nebelfeld, das nur im Bosskampf erscheint.
     Der Held steht etwa bei x 100–600, der Boss bei x 1000–1470: Blickfang der neuen Orte liegt dazwischen. */
  const O4 = `stroke="${OL}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  const reihe = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  // gleichmäßig wirkende, aber feste Streuung (jedes Mal dasselbe Bild)
  const streu = (i, k, max) => ((i * k * 7919 + k * 104729) % 9973) / 9973 * max;

  function tanne(x, y, h, f, f2) {
    const b = h * 0.32;
    return `<path d="M${x - 5},${y} L${x - 5},${y - h * 0.2} L${x + 5},${y - h * 0.2} L${x + 5},${y} Z" fill="#4a3020"/>` +
      `<path d="M${x},${y - h} L${x + b * 0.6},${y - h * 0.62} L${x + b * 0.3},${y - h * 0.62} L${x + b * 0.85},${y - h * 0.36} L${x + b * 0.45},${y - h * 0.36} L${x + b},${y - h * 0.1} L${x - b},${y - h * 0.1} L${x - b * 0.45},${y - h * 0.36} L${x - b * 0.85},${y - h * 0.36} L${x - b * 0.3},${y - h * 0.62} L${x - b * 0.6},${y - h * 0.62} Z" fill="${f}"/>` +
      `<path d="M${x},${y - h} L${x + b * 0.6},${y - h * 0.62} L${x + b * 0.3},${y - h * 0.62} L${x + b * 0.85},${y - h * 0.36} L${x + b * 0.45},${y - h * 0.36} L${x + b},${y - h * 0.1} L${x + b * 0.1},${y - h * 0.1} Z" fill="${f2}"/>`;
  }

  const ORTE = {
    // Burg bei Abendsonne
    ritter: {
      himmel: ['#e8955a', '#f2b766', '#f6cf8e'], gestirn: [560, 300, 70, '#fff0c4'], wolken: '#fbe3b4',
      berge: '#d99a6c', schnee: '#f6dcc0', huegel: ['#7d9a3e', '#5a7630', '#4a6328'],
      bild() {
        let s = `<g fill="#b8724a" ${O4}><path d="M90,640 L90,450 L120,450 L120,430 L140,430 L140,450 L170,450 L170,380 L190,350 L210,380 L210,450 L280,450 L280,400 L300,400 L300,380 L320,380 L320,400 L340,400 L340,640 Z"/>`;
        s += `<path d="M170,380 L190,330 L210,380 Z" fill="#8c3b2e"/></g>`;
        s += `<g fill="#3b2a1a"><rect x="182" y="400" width="14" height="22" rx="7"/><rect x="300" y="430" width="12" height="18" rx="6"/><path d="M200,640 L200,560 Q225,530 250,560 L250,640 Z"/></g>`;
        s += `<rect x="186" y="404" width="6" height="10" fill="#f0b44c"/>`;
        return s + `<path d="M190,330 L190,296" ${O4}/><path class="fahne" d="M190,298 L232,306 L190,318 Z" fill="#a33a2e" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>`;
      },
    },
    // Magierturm in der Sternennacht
    magier: {
      himmel: ['#2b2560', '#5a3f94', '#b06fa8'], gestirn: [500, 230, 62, '#f4f0ff'], wolken: '#8d6bb8',
      berge: '#6a4a94', schnee: '#c9b0e0', huegel: ['#4a5a86', '#384670', '#2c3658'],
      fern() { return reihe(46, (i) => `<circle class="${i % 4 ? '' : 'funkeln'}" cx="${streu(i, 3, 1600).toFixed(0)}" cy="${streu(i, 5, 400).toFixed(0)}" r="${(1.4 + streu(i, 7, 2.2)).toFixed(1)}" fill="#fff" style="animation-delay:${(i % 7) * 0.4}s"/>`); },
      bild() {
        let s = `<path d="M660,650 Q690,560 780,560 Q870,560 900,650 Z" fill="#54467a" ${O4}/>`;
        s += `<path d="M738,590 L746,330 L814,330 L822,590 Z" fill="#8a7bb4" ${O4}/><path d="M786,332 L812,332 L820,588 L792,588 Z" fill="#6c5d98"/>`;
        s += `<path d="M722,336 L728,296 L832,296 L838,336 Z" fill="#9d8ec6" ${O4}/>`;
        s += `<path d="M714,298 Q768,240 792,120 Q800,240 846,298 Z" fill="#3a4fb0" ${O4}/><path d="M792,124 Q800,240 844,296 L796,296 Z" fill="#2b3b8a"/>`;
        s += `<path d="M826,470 L862,470 L862,430 L844,392 L826,430 Z" fill="#9d8ec6" ${O4}/><path d="M820,432 L844,376 L868,432 Z" fill="#3a4fb0" ${O4}/>`;
        s += `<g fill="#ffd86a" ${O4}><path d="M768,390 L768,370 Q780,354 792,370 L792,390 Z"/><path d="M764,480 L764,458 Q776,442 788,458 L788,480 Z"/><circle cx="780" cy="270" r="11"/></g>`;
        s += `<path d="M762,590 L762,552 Q780,528 798,552 L798,590 Z" fill="#3b2a4a" ${O4}/>`;
        s += `<path class="funkeln" d="M792,92 L797,108 L813,113 L797,118 L792,134 L787,118 L771,113 L787,108 Z" fill="#ffe27a"/>`;
        // schwebende Kristalle
        [[640, 380, 1, 0], [920, 300, 1.2, 1.1], [660, 210, 0.7, 2]].forEach(([x, y, k, d]) => {
          s += `<g transform="translate(${x},${y}) scale(${k})"><g class="schwebt" style="animation-delay:-${d}s"><path d="M0,-34 L15,-8 L0,30 L-15,-8 Z" fill="#7fd6ff" ${O4}/><path d="M0,-32 L0,28 L13,-8 Z" fill="#4a9fe0"/></g></g>`;
        });
        return s;
      },
    },
    // Lichtung mit Baumhaus
    bogenschuetze: {
      himmel: ['#8fd0c8', '#c4e4b0', '#f2eeb4'], gestirn: [720, 210, 60, '#fffbe0'], wolken: '#eef7dc',
      berge: '#8fbf96', schnee: null, huegel: ['#6fa04a', '#4c7f3a', '#3b672f'],
      fern() { return reihe(17, (i) => tanne(20 + i * 98, 640 + streu(i, 3, 20), 150 + streu(i, 5, 110), '#5f9a6a', '#528a60')); },
      bild() {
        let s = tanne(40, 700, 330, '#3f7a48', '#33673e') + tanne(570, 690, 230, '#3f7a48', '#33673e') + tanne(960, 680, 260, '#3f7a48', '#33673e');
        // großer Baum mit Baumhaus
        s += `<path d="M740,700 Q768,600 756,480 L748,380 L828,380 L822,480 Q812,600 846,700 Q820,684 800,698 Q780,684 740,700 Z" fill="#8a5a36" ${O4}/><path d="M796,400 L824,400 L818,480 Q808,600 838,692 Q812,660 800,560 Z" fill="#6e4528"/>`;
        s += `<path d="M640,350 Q600,300 650,260 Q640,190 720,180 Q760,120 830,160 Q910,150 916,220 Q970,260 926,320 Q900,380 830,356 Q780,392 730,356 Q680,380 640,350 Z" fill="#5aa04a" ${O4}/>`;
        s += `<path d="M700,250 Q720,216 758,226 M820,210 Q856,200 872,232 M690,320 Q716,338 744,322" fill="none" stroke="#86c768" stroke-width="8" stroke-linecap="round"/>`;
        s += `<path d="M716,482 L866,482 L866,496 L716,496 Z" fill="#a87844" ${O4}/><path d="M738,482 L738,410 L846,410 L846,482 Z" fill="#c4935a" ${O4}/><path d="M724,414 L792,362 L860,414 Z" fill="#a8452e" ${O4}/>`;
        s += `<path d="M756,482 L756,442 Q770,426 784,442 L784,482 Z" fill="#4a3020"/><rect x="804" y="434" width="24" height="22" fill="#ffe08a" ${O4}/>`;
        s += `<path d="M730,496 L722,690 M752,496 L746,690 M729,530 L750,530 M727,566 L749,566 M726,602 L748,602 M724,638 L747,638" ${O4} fill="none"/>`;
        // Zielscheibe
        s += `<path d="M900,720 L920,640 M960,720 L940,640" ${O4}/><circle cx="930" cy="640" r="36" fill="#fff" ${O4}/><circle cx="930" cy="640" r="24" fill="#d8432e"/><circle cx="930" cy="640" r="13" fill="#fff"/><circle cx="930" cy="640" r="6" fill="#d8432e"/>`;
        // Blätter im Wind
        s += reihe(6, (i) => `<path class="blatt" d="M0,0 Q8,-10 20,0 Q8,8 0,0 Z" fill="${i % 2 ? '#e8b84a' : '#9ccf5a'}" style="--bx:${560 + i * 70}px;animation-delay:-${i * 1.7}s"/>`);
        return s;
      },
    },
    // Lichttempel am Wasserfall
    heiler: {
      himmel: ['#7fc4e8', '#c2e6ee', '#fdeecb'], gestirn: [780, 250, 78, '#fffdf0'], wolken: '#ffffff',
      berge: '#a4c8d8', schnee: '#ffffff', huegel: ['#8fc07a', '#6aa562', '#528c50'],
      bild() {
        let s = `<path d="M560,650 L590,470 L640,420 L700,440 L700,660 Z" fill="#8fa8b4" ${O4}/><path d="M612,446 Q606,540 600,664 L652,664 Q648,540 650,430 Z" fill="#dff4fc"/><path class="wasser" d="M620,450 L614,660 M634,442 L632,660 M644,440 L644,660" stroke="#8fd0ee" stroke-width="4" stroke-dasharray="26 18" fill="none"/>`;
        s += `<ellipse cx="630" cy="668" rx="74" ry="14" fill="#a8dcf0" ${O4}/>`;
        // Stufen
        s += `<path d="M686,668 L686,650 L934,650 L934,668 Z M702,650 L702,632 L918,632 L918,650 Z M716,632 L716,616 L904,616 L904,632 Z" fill="#f2ead8" ${O4}/>`;
        s += `<rect x="736" y="452" width="148" height="164" fill="#f7d88a"/><path d="M776,616 L776,520 Q810,480 844,520 L844,616 Z" fill="#fff6d0"/>`;
        s += reihe(4, (i) => { const x = 730 + i * 46; return `<rect x="${x}" y="452" width="22" height="164" fill="#fffaf0" ${O4}/><path d="M${x + 14},456 L${x + 14},612" stroke="#d8cdb8" stroke-width="5"/><rect x="${x - 4}" y="444" width="30" height="12" fill="#e8dcc4" ${O4}/>`; });
        s += `<path d="M708,444 L708,424 L912,424 L912,444 Z" fill="#f2ead8" ${O4}/><path d="M698,424 L810,350 L922,424 Z" fill="#fffaf0" ${O4}/>`;
        s += `<path d="M810,412 C784,396 790,372 810,384 C830,372 836,396 810,412 Z" fill="#ff7d94" ${O4}/>`;
        s += `<g class="strahlen" stroke="#fff3b0" stroke-width="7" stroke-linecap="round" opacity=".8"><path d="M810,332 L810,300 M764,346 L748,318 M856,346 L872,318"/></g>`;
        s += reihe(12, (i) => `<g transform="translate(${470 + i * 48},${720 + streu(i, 3, 40)})"><path d="M0,0 L0,18" stroke="#3f7a48" stroke-width="3"/><circle r="7" fill="${['#ff9fb4', '#ffffff', '#ffd86a'][i % 3]}" stroke="${OL}" stroke-width="2.5"/><circle r="2.5" fill="#e0a82c"/></g>`);
        return s;
      },
    },
    // Dorffest vor der Taverne
    barde: {
      himmel: ['#3b3a78', '#b0608a', '#f7a868'], gestirn: [520, 330, 64, '#ffe0b0'], wolken: '#d98a98',
      berge: '#8a5684', schnee: null, huegel: ['#7a8a4a', '#5e6e3c', '#4c5a32'],
      bild() {
        let s = `<path d="M640,680 L640,440 L920,440 L920,680 Z" fill="#f2dcb4" ${O4}/>`;
        s += `<path d="M640,560 L920,560 M700,440 L700,560 M860,440 L860,560 M780,440 L780,560 M640,560 L700,440 M920,560 L860,440" stroke="#6e4528" stroke-width="12" fill="none"/><rect x="640" y="440" width="280" height="240" fill="none" ${O4}/>`;
        s += `<path d="M612,446 L668,320 L892,320 L948,446 Z" fill="#a8452e" ${O4}/><path d="M630,414 L930,414 M646,380 L914,380 M660,348 L900,348" stroke="#7e2f20" stroke-width="5"/>`;
        s += `<path d="M842,322 L842,270 L878,270 L878,322 Z" fill="#8a7a70" ${O4}/><g class="rauchwolke" fill="#f0dcd8" opacity=".6"><circle cx="862" cy="244" r="14"/><circle cx="876" cy="220" r="18"/></g>`;
        s += `<g fill="#ffd86a" ${O4}><rect x="712" y="474" width="52" height="56"/><rect x="796" y="474" width="52" height="56"/><rect x="664" y="592" width="56" height="50"/><rect x="842" y="592" width="56" height="50"/></g><path d="M738,474 L738,530 M822,474 L822,530 M692,592 L692,642 M870,592 L870,642" stroke="${OL}" stroke-width="4"/>`;
        s += `<path d="M748,680 L748,604 Q780,572 812,604 L812,680 Z" fill="#6e4528" ${O4}/><circle cx="800" cy="644" r="4" fill="#ffd86a"/>`;
        // Schild mit Note
        s += `<path d="M920,470 L972,470 M960,470 L960,486" ${O4}/><rect x="934" y="486" width="52" height="46" rx="6" fill="#c4935a" ${O4}/><path d="M954,520 L954,498 L970,494 L970,516" fill="none" ${O4}/><circle cx="950" cy="520" r="5" fill="${OL}"/><circle cx="966" cy="516" r="5" fill="${OL}"/>`;
        // Lichterkette
        s += `<path d="M0,250 Q300,380 660,336 M900,336 Q1240,390 1600,250" fill="none" stroke="${OL}" stroke-width="4"/>`;
        const farben = ['#ffcf3a', '#ff7d5a', '#7fd6ff', '#9ce07a'];
        const lampe = (x, y, i) => `<g class="funkeln" style="animation-duration:3s;animation-delay:-${i * 0.7}s"><circle cx="${x}" cy="${y + 14}" r="24" fill="${farben[i % 4]}" opacity=".3"/></g><circle cx="${x}" cy="${y + 14}" r="12" fill="${farben[i % 4]}" stroke="${OL}" stroke-width="3.5"/>`;
        s += reihe(6, (i) => { const t = (i + 0.5) / 6, u = 1 - t; return lampe((2 * u * t * 300 + t * t * 660).toFixed(0), +(u * u * 250 + 2 * u * t * 380 + t * t * 336).toFixed(0), i); });
        s += reihe(6, (i) => { const t = (i + 0.5) / 6, u = 1 - t; return lampe((u * u * 900 + 2 * u * t * 1240 + t * t * 1600).toFixed(0), +(u * u * 336 + 2 * u * t * 390 + t * t * 250).toFixed(0), i + 1); });
        // Fass
        s += `<path d="M590,700 Q578,664 590,628 L634,628 Q646,664 634,700 Z" fill="#8a5a36" ${O4}/><path d="M585,646 L639,646 M585,682 L639,682" stroke="#8a8f9b" stroke-width="7"/>`;
        return s;
      },
    },
  };

  HK.grafik.szene = function (klasse, id = 'hk') {
    const o = ORTE[klasse] || ORTE.ritter;
    const [gx, gy, gr, gf] = o.gestirn;
    let s = `<svg class="szene-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">`;
    s += `<defs><linearGradient id="${id}-himmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.himmel[0]}"/><stop offset=".45" stop-color="${o.himmel[1]}"/><stop offset=".8" stop-color="${o.himmel[2]}"/></linearGradient>`;
    s += `<radialGradient id="${id}-sonne"><stop offset="0" stop-color="${gf}"/><stop offset=".4" stop-color="${gf}" stop-opacity=".7"/><stop offset="1" stop-color="${gf}" stop-opacity="0"/></radialGradient>`;
    s += `<linearGradient id="${id}-dunkel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a1840" stop-opacity="0"/><stop offset=".35" stop-color="#2a1840" stop-opacity=".55"/><stop offset="1" stop-color="#1a0e2a" stop-opacity=".85"/></linearGradient></defs>`;
    s += `<rect width="1600" height="900" fill="url(#${id}-himmel)"/>`;
    s += `<circle cx="${gx}" cy="${gy}" r="${gr * 2.7}" fill="url(#${id}-sonne)"/><circle cx="${gx}" cy="${gy}" r="${gr}" fill="${gf}"/>`;
    s += `<g class="wolke" fill="${o.wolken}"><ellipse cx="200" cy="150" rx="110" ry="28"/><ellipse cx="270" cy="128" rx="70" ry="26"/><ellipse cx="760" cy="210" rx="90" ry="20"/><ellipse cx="1180" cy="120" rx="120" ry="26"/><ellipse cx="1250" cy="100" rx="60" ry="22"/></g>`;
    // ferne Berge
    s += `<path d="M0,560 L140,420 L250,500 L400,360 L560,500 L700,420 L860,520 L1000,400 L1160,520 L1320,430 L1480,520 L1600,460 L1600,680 L0,680 Z" fill="${o.berge}"/>`;
    if (o.schnee) s += `<path d="M400,360 L440,400 L420,404 L400,388 L380,410 L362,398 Z M1000,400 L1036,436 L1000,430 L980,446 L968,428 Z" fill="${o.schnee}"/>`;
    if (o.fern) s += o.fern();
    if (o === ORTE.ritter) s += o.bild();
    s += `<path d="M0,660 Q300,560 640,640 Q980,560 1300,630 Q1460,600 1600,620 L1600,900 L0,900 Z" fill="${o.huegel[0]}"/>`;
    if (o !== ORTE.ritter) s += o.bild();
    s += `<path d="M0,760 Q380,700 760,740 Q1180,690 1600,730 L1600,900 L0,900 Z" fill="${o.huegel[1]}"/>`;
    s += `<path d="M0,850 Q500,820 900,840 Q1300,820 1600,840 L1600,900 L0,900 Z" fill="${o.huegel[2]}"/>`;
    // Lichtkante auf den Hügeln und Gras im Vordergrund geben Tiefe
    s += `<path d="M0,760 Q380,700 760,740 Q1180,690 1600,730" fill="none" stroke="#fff" stroke-width="5" opacity=".16"/><path d="M0,850 Q500,820 900,840 Q1300,820 1600,840" fill="none" stroke="#fff" stroke-width="5" opacity=".13"/>`;
    s += `<g stroke-linecap="round" fill="none" stroke-width="5">` + reihe(34, (i) => {
      const x = (i * 48 + streu(i, 3, 30)).toFixed(0), y = (i % 3 ? 856 + streu(i, 5, 40) : 772 + streu(i, 5, 40)).toFixed(0), h = 14 + streu(i, 7, 14);
      return `<path d="M${x},${y} q-3,${(-h * 0.6).toFixed(0)} -10,${(-h).toFixed(0)} m10,${h.toFixed(0)} q0,${(-h * 0.8).toFixed(0)} 2,${(-h * 1.3).toFixed(0)} m-2,${(h * 1.3).toFixed(0)} q4,${(-h * 0.6).toFixed(0)} 12,${(-h * 0.9).toFixed(0)}" stroke="${i % 3 ? o.huegel[1] : o.huegel[0]}"/>`;
    }) + `</g>`;
    // Bossseite: Nebel und Felsen
    s += `<g class="bossnebel"><rect x="700" y="0" width="900" height="900" fill="url(#${id}-dunkel)"/>`;
    s += `<path d="M1180,760 L1210,640 L1280,600 L1360,630 L1420,580 L1500,620 L1560,700 L1600,690 L1600,780 Z" fill="#3a2a4a" ${O4}/>`;
    s += `<g class="nebel" fill="#7a5aa0" opacity=".45"><ellipse cx="1200" cy="760" rx="260" ry="40"/><ellipse cx="1450" cy="720" rx="200" ry="34"/></g></g>`;
    return s + `</svg>`;
  };

  /* Werte-Symbole (viewBox 0 0 64 64) */
  const SYMBOLE = {
    willenskraft: (f) => `<path class="o" d="M32,6 C40,18 50,24 48,40 C47,52 40,58 32,58 C22,58 15,51 16,40 C17,30 24,28 26,18 C30,24 31,28 30,34 C36,28 36,16 32,6 Z" fill="${f}"/><path d="M32,30 C37,36 40,40 39,47 C38,52 35,54 32,54 C28,54 25,51 25,47 C25,41 30,38 32,30 Z" fill="#fff" opacity=".55"/>`,
    mut: (f) => `<path class="o" d="M32,56 C14,44 6,34 6,22 C6,13 13,7 21,7 C26,7 30,10 32,14 C34,10 38,7 43,7 C51,7 58,13 58,22 C58,34 50,44 32,56 Z" fill="${f}"/><path d="M14,20 C14,15 18,12 22,12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`,
    fokus: (f) => `<path class="o" d="M4,32 C14,16 50,16 60,32 C50,48 14,48 4,32 Z" fill="#fff"/><circle class="o" cx="32" cy="32" r="13" fill="${f}"/><circle cx="32" cy="32" r="6" fill="${OL}"/><circle cx="28" cy="28" r="3" fill="#fff"/>`,
    teamgeist: (f) => `<circle class="o" cx="16" cy="22" r="8" fill="${f}"/><circle class="o" cx="48" cy="22" r="8" fill="${f}"/><path class="o" d="M4,54 C4,40 10,34 16,34 C22,34 28,40 28,54 Z" fill="${f}"/><path class="o" d="M36,54 C36,40 42,34 48,34 C54,34 60,40 60,54 Z" fill="${f}"/><circle class="o" cx="32" cy="26" r="9" fill="#fff"/><path class="o" d="M18,58 C18,44 24,38 32,38 C40,38 46,44 46,58 Z" fill="#fff"/>`,
  };
  HK.grafik.symbol = function (wert, farbe) {
    return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${SYMBOLE[wert](farbe)}</svg>`;
  };

  HK.grafik.krone = function () {
    return `<svg viewBox="0 0 64 48" xmlns="http://www.w3.org/2000/svg"><path class="o" d="M6,40 L4,12 L18,24 L32,6 L46,24 L60,12 L58,40 Z" fill="#ffcf3a"/><rect class="o" x="6" y="38" width="52" height="7" rx="2" fill="#e0a82c"/><circle class="o" cx="32" cy="26" r="4.5" fill="#e0463a"/><circle cx="18" cy="30" r="3" fill="#2f7fd8"/><circle cx="46" cy="30" r="3" fill="#3aa35a"/></svg>`;
  };

  /* Truhe: groesse 'klein'|'gross', offen true/false, glanz = Rahmenfarbe der Seltenheit */
  HK.grafik.truhe = function (gross, offen, glanz) {
    const holz = gross ? '#7a3f22' : '#8b5a33', band = gross ? '#e0b23c' : '#8a8f9b';
    let s = `<svg class="truhe-svg" viewBox="-80 -110 160 130" xmlns="http://www.w3.org/2000/svg">`;
    if (offen) s += `<g class="truhe-licht"><path d="M-50,-40 L-90,-110 L90,-110 L50,-40 Z" fill="${glanz || '#fff3b0'}" opacity=".55"/></g>`;
    s += `<ellipse cx="0" cy="12" rx="66" ry="7" fill="#000" opacity=".3"/>`;
    s += `<path class="o" d="M-60,-40 L60,-40 L56,10 L-56,10 Z" fill="${holz}"/>`;
    s += `<path d="M-56,-20 L56,-20" stroke="#000" stroke-width="2" opacity=".25"/>`;
    s += `<rect class="o" x="-44" y="-40" width="12" height="50" fill="${band}"/><rect class="o" x="32" y="-40" width="12" height="50" fill="${band}"/>`;
    if (offen) {
      s += `<path class="o" d="M-60,-40 L-56,-86 Q0,-104 56,-86 L60,-40 Q0,-56 -60,-40 Z" fill="${holz}" transform="translate(0,-16) rotate(-8 0 -40)"/>`;
      s += `<ellipse cx="0" cy="-40" rx="56" ry="8" fill="#2a1408"/>`;
    } else {
      s += `<path class="o" d="M-60,-40 Q-60,-82 0,-84 Q60,-82 60,-40 Z" fill="${holz}"/>`;
      s += `<path class="o" d="M-44,-40 Q-44,-76 -32,-80 L-32,-40 Z M44,-40 Q44,-76 32,-80 L32,-40 Z" fill="${band}"/>`;
      s += `<rect class="o" x="-10" y="-50" width="20" height="22" rx="3" fill="${band}"/><circle cx="0" cy="-42" r="3.5" fill="${OL}"/>`;
    }
    return s + `</svg>`;
  };

  /* Wappen für den Ruhebildschirm */
  HK.grafik.wappen = function () {
    return `<svg viewBox="0 0 200 230" xmlns="http://www.w3.org/2000/svg"><path class="o" d="M100,12 L184,40 Q186,150 100,216 Q14,150 16,40 Z" fill="#2f55a8" style="stroke-width:6"/><path d="M100,30 L166,52 Q166,140 100,194 Z" fill="#203d7e"/><path class="o" d="M96,44 L104,44 L106,160 L100,172 L94,160 Z" fill="#e8f1fb" style="stroke-width:4"/><rect class="o" x="66" y="150" width="68" height="12" rx="4" fill="#e0b23c" style="stroke-width:4"/><rect class="o" x="94" y="162" width="12" height="26" fill="#3b2a1a" style="stroke-width:4"/><circle class="o" cx="100" cy="194" r="8" fill="#e0b23c" style="stroke-width:4"/><path class="o" d="M54,86 L64,66 L74,86 Z M126,86 L136,66 L146,86 Z" fill="#ffcf5a" style="stroke-width:3"/></svg>`;
  };
})();
