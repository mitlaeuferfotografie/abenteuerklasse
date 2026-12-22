/* Abenteuerklasse – Hintergründe und Symbole. */
(function () {
  const HK = (window.HK = window.HK || {});
  HK.grafik = HK.grafik || {};
  const { OL, f1, form, eckig, kreis, zacken, teil, linie, stein } = HK.stift;

  /* Ein Schauplatz je Klasse. Rechts ein dunkles Nebelfeld, das nur im Bosskampf erscheint.
     Der Held steht etwa bei x 100–600, der Boss bei x 1000–1470: Blickfang der neuen Orte liegt dazwischen. */
  // Hintergründe bekommen keine schwarzen Umrisse, sondern dunkel getönte: so stehen die Figuren klar davor
  let LN = OL, O4 = '';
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
      linie: '#4f1d44', himmel: ['#e8604a', '#f07a4a', '#f7984e', '#fcb65a', '#ffd278'], gestirn: [560, 330, 92, '#fff3c0'], wolken: '#fff0cc',
      berge: ['#c8586a', '#9c3e60'], schnee: '#ffc08a', huegel: ['#9cb23c', '#6c8f32', '#43662a', '#284020'],
      bild() {
        const T = (x, y, w, h) => `M${x},${y} L${x},${y - h} L${x - 7},${y - h} L${x - 7},${y - h - 20} L${x + w * 0.2},${y - h - 20} L${x + w * 0.2},${y - h - 11} L${x + w * 0.4},${y - h - 11} L${x + w * 0.4},${y - h - 20} L${x + w * 0.6},${y - h - 20} L${x + w * 0.6},${y - h - 11} L${x + w * 0.8},${y - h - 11} L${x + w * 0.8},${y - h - 20} L${x + w + 7},${y - h - 20} L${x + w + 7},${y - h} L${x + w},${y - h} L${x + w},${y}Z`;
        let s = `<g transform="translate(470,-40) scale(1.55)"><path d="${T(210, 480, 60, 150)} ${T(-30, 480, 62, 196)} ${T(20, 480, 200, 112)} ${T(92, 480, 64, 262)}" fill="#a2566a"/>`;
        s += `<path d="M8,480 L32,480 L32,284 L14,284Z M126,480 L156,480 L156,218 L134,218Z M250,480 L270,480 L270,330 L254,330Z M160,480 L212,480 L212,368 L176,368Z" fill="#7a3a5a"/>`;
        s += `<path d="M84,198 L124,120 L164,198Z M-40,264 L1,196 L42,264Z" fill="#d8503c"/><path d="M124,120 L164,198 L132,198Z M1,196 L42,264 L10,264Z" fill="#a2303c"/>`;
        s += `<g fill="#ffe08a"><path d="M112,250 q9,-14 18,0 v24 h-18Z M-8,310 q8,-12 16,0 v20 h-16Z M60,400 q8,-12 16,0 v20 h-16Z M170,400 q8,-12 16,0 v20 h-16Z M232,360 q7,-11 14,0 v18 h-14Z"/></g><path d="M96,480 V424 Q122,392 148,424 V480Z" fill="#4f1d44"/><path d="M104,480 V430 M116,480 V416 M128,480 V416 M140,480 V430 M97,446 H147" stroke="#8b5a4a" stroke-width="3"/>`;
        s += `<path d="M124,122 V84 M1,198 V166" stroke="#4f1d44" stroke-width="4"/><path class="fahne" d="M126,84 L166,95 L126,108Z" fill="#3667cc"/><path class="fahne" d="M3,166 L36,176 L3,186Z" fill="#3667cc"/></g>`;
        return s;
      },
    },
    // Magierturm in der Sternennacht
    magier: {
      linie: '#221a4a', himmel: ['#241c58', '#3a2a7c', '#573a9c', '#7c4eb0', '#a868ba'], gestirn: [500, 240, 74, '#fdf6ff'], wolken: '#8a62c4',
      berge: ['#5a3a94', '#40287a'], schnee: '#c9a6ee', huegel: ['#4a66a8', '#35487e', '#243260', '#161f44'],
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
      linie: '#23402c', himmel: ['#54bcc0', '#7ccfbc', '#a6e0b4', '#d0eeae', '#f4f6b0'], gestirn: [560, 240, 78, '#fffde0'], wolken: '#f6fce4',
      berge: ['#7cc094', '#58a484'], schnee: null, huegel: ['#8cc44c', '#5a9e3e', '#38742f', '#1f4a26'],
      fern() { return reihe(17, (i) => tanne(20 + i * 98, 640 + streu(i, 3, 20), 150 + streu(i, 5, 110), '#58ac74', '#3f8c64')); },
      bild() {
        let s = tanne(40, 700, 330, '#3a8a48', '#256638') + tanne(570, 690, 230, '#3a8a48', '#256638') + tanne(960, 680, 260, '#3a8a48', '#256638');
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
      linie: '#2c5a72', himmel: ['#4aa8e4', '#74c2ee', '#a0daf4', '#ceeef4', '#fff4d4'], gestirn: [810, 260, 100, '#fffdf0'], wolken: '#ffffff',
      berge: ['#8cbcdc', '#6498c4'], schnee: '#ffffff', huegel: ['#a4d874', '#6cb85e', '#3f8c50', '#24603e'],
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
        s += reihe(12, (i) => `<g transform="translate(${470 + i * 48},${720 + streu(i, 3, 40)})"><path d="M0,0 L0,18" stroke="#3f7a48" stroke-width="3"/><circle r="7" fill="${['#ff9fb4', '#ffffff', '#ffd86a'][i % 3]}" stroke="${LN}" stroke-width="2.5"/><circle r="2.5" fill="#e0a82c"/></g>`);
        return s;
      },
    },
    // Dorffest vor der Taverne
    barde: {
      linie: '#3a1c3a', himmel: ['#3c2f7c', '#743c8c', '#b44c86', '#ea6c72', '#ffa662'], gestirn: [500, 350, 80, '#ffe6b0'], wolken: '#f08a90',
      berge: ['#8c3f80', '#682c6c'], schnee: null, huegel: ['#8c9a40', '#667a34', '#465a2c', '#2a3c22'],
      bild() {
        let s = `<path d="M640,680 L640,440 L920,440 L920,680 Z" fill="#f2dcb4" ${O4}/>`;
        s += `<path d="M640,560 L920,560 M700,440 L700,560 M860,440 L860,560 M780,440 L780,560 M640,560 L700,440 M920,560 L860,440" stroke="#6e4528" stroke-width="12" fill="none"/><rect x="640" y="440" width="280" height="240" fill="none" ${O4}/>`;
        s += `<path d="M612,446 L668,320 L892,320 L948,446 Z" fill="#a8452e" ${O4}/><path d="M630,414 L930,414 M646,380 L914,380 M660,348 L900,348" stroke="#7e2f20" stroke-width="5"/>`;
        s += `<path d="M842,322 L842,270 L878,270 L878,322 Z" fill="#8a7a70" ${O4}/><g class="rauchwolke" fill="#f0dcd8" opacity=".6"><circle cx="862" cy="244" r="14"/><circle cx="876" cy="220" r="18"/></g>`;
        s += `<g fill="#ffd86a" ${O4}><rect x="712" y="474" width="52" height="56"/><rect x="796" y="474" width="52" height="56"/><rect x="664" y="592" width="56" height="50"/><rect x="842" y="592" width="56" height="50"/></g><path d="M738,474 L738,530 M822,474 L822,530 M692,592 L692,642 M870,592 L870,642" stroke="${LN}" stroke-width="4"/>`;
        s += `<path d="M748,680 L748,604 Q780,572 812,604 L812,680 Z" fill="#6e4528" ${O4}/><circle cx="800" cy="644" r="4" fill="#ffd86a"/>`;
        // Schild mit Note
        s += `<path d="M920,470 L972,470 M960,470 L960,486" ${O4}/><rect x="934" y="486" width="52" height="46" rx="6" fill="#c4935a" ${O4}/><path d="M954,520 L954,498 L970,494 L970,516" fill="none" ${O4}/><circle cx="950" cy="520" r="5" fill="${LN}"/><circle cx="966" cy="516" r="5" fill="${LN}"/>`;
        // Lichterkette
        s += `<path d="M0,250 Q300,380 660,336 M900,336 Q1240,390 1600,250" fill="none" stroke="${LN}" stroke-width="4"/>`;
        const farben = ['#ffcf3a', '#ff7d5a', '#7fd6ff', '#9ce07a'];
        const lampe = (x, y, i) => `<g class="funkeln" style="animation-duration:3s;animation-delay:-${i * 0.7}s"><circle cx="${x}" cy="${y + 14}" r="24" fill="${farben[i % 4]}" opacity=".3"/></g><circle cx="${x}" cy="${y + 14}" r="12" fill="${farben[i % 4]}" stroke="${LN}" stroke-width="3.5"/>`;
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
    const [gx, gy, gr, gf] = o.gestirn, H = o.huegel;
    LN = o.linie; O4 = `stroke="${LN}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"`;
    let s = `<svg class="szene-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">`;
    s += `<defs><linearGradient id="${id}-dunkel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a1840" stop-opacity="0"/><stop offset=".45" stop-color="#2a1840" stop-opacity=".3"/><stop offset="1" stop-color="#1a0e2a" stop-opacity=".6"/></linearGradient></defs>`;
    // Himmel in harten Farbringen um Sonne oder Mond
    s += `<rect width="1600" height="900" fill="${o.himmel[0]}"/>` + o.himmel.slice(1).map((f, i) => `<ellipse cx="${gx}" cy="${gy + 220}" rx="${1180 - i * 230}" ry="${640 - i * 118}" fill="${f}"/>`).join('');
    s += `<circle cx="${gx}" cy="${gy}" r="${gr * 1.32}" fill="${gf}" opacity=".35"/><circle cx="${gx}" cy="${gy}" r="${gr}" fill="${gf}"/>`;
    const wolke = (x, y, k) => `<g transform="translate(${x},${y}) scale(${k})"><path d="${form([[-150, 20, 1], [-120, -8], [-84, -10], [-58, -44], [-8, -50], [28, -28], [70, -36], [104, -8], [150, 20, 1]])}" fill="${o.wolken}"/><path d="${form([[-150, 20, 1], [-90, 6], [-40, 10], [20, 0], [80, 8], [150, 20, 1]])}" fill="${o.himmel[2]}" opacity=".45"/></g>`;
    s += `<g class="wolke" opacity=".85">${wolke(210, 170, 1)}${wolke(1000, 130, 0.8)}${wolke(1370, 200, 1.1)}${wolke(760, 80, 0.55)}</g>`;
    // Berge mit harter Schattenseite
    const G1 = [[0, 540], [130, 410], [230, 500], [390, 340], [540, 500], [690, 420], [850, 520], [1010, 370], [1150, 510], [1310, 400], [1470, 510], [1600, 430]];
    s += `<path d="${eckig([...G1, [1600, 720], [0, 720]])}" fill="${o.berge[0]}"/><path d="` + [[1, 2], [3, 4], [5, 6], [7, 8], [9, 10]].map(([i, j]) => eckig([G1[i], G1[j], [G1[j][0], 720], [G1[i][0] + 60, 720], [G1[i][0] + 14, G1[i][1] + 110], [G1[i][0] + 34, G1[i][1] + 60]])).join(' ') + `" fill="${o.berge[1]}"/>`;
    if (o.schnee) s += `<path d="${[3, 7, 9].map((i) => { const [x, y] = G1[i]; return eckig([[x, y], [x + 32, y + 34], [x + 16, y + 32], [x + 4, y + 56], [x - 14, y + 36], [x - 38, y + 40]]); }).join(' ')}" fill="${o.schnee}"/>`;
    if (o.fern) s += o.fern();
    if (o === ORTE.ritter) s += o.bild();
    s += `<path d="M0,660 Q300,560 640,640 Q980,560 1300,630 Q1460,600 1600,620 L1600,900 L0,900 Z" fill="${H[0]}"/><path d="M330,604 Q520,612 640,640 Q800,604 930,596 Q760,650 700,700 L420,700 Q470,640 330,604Z M1130,594 Q1240,608 1300,630 Q1400,606 1480,604 Q1380,650 1350,700 L1190,700 Q1220,640 1130,594Z" fill="${H[1]}" opacity=".55"/>`;
    if (o !== ORTE.ritter) s += o.bild();
    s += `<path d="M0,760 Q380,700 760,740 Q1180,690 1600,730 L1600,900 L0,900 Z" fill="${H[1]}"/><path d="M0,760 Q380,700 760,740 Q1180,690 1600,730 L1600,742 Q1180,704 760,754 Q380,714 0,774Z" fill="${H[0]}"/>`;
    s += `<path d="${form([[0, 822, 1], [240, 806], [620, 822], [1000, 802], [1600, 816, 1], [1600, 900, 1], [0, 900, 1]])}" fill="${H[2]}" opacity=".6"/>`;
    s += `<path d="M0,858 Q500,832 900,852 Q1300,832 1600,850 L1600,900 L0,900 Z" fill="${H[2]}"/>`;
    s += reihe(40, (i) => {
      const x = Math.round(i * 41 + streu(i, 3, 26)), vorn = i % 2, y = Math.round((vorn ? 866 : 756) + streu(i, 5, vorn ? 26 : 40)), h = 18 + streu(i, 7, 14);
      return `<path d="${eckig([[x - 14, y], [x - 19, y - h * 0.7], [x - 5, y - h * 0.3], [x + 1, y - h], [x + 7, y - h * 0.3], [x + 20, y - h * 0.62], [x + 14, y]])}" fill="${vorn ? H[3] : H[2]}"/>`;
    });
    // Dunkle Büsche rahmen das Bild vorn ein
    s += `<path d="${form([[-40, 900, 1], [-40, 800, 1], [0, 786], [34, 806], [70, 800], [96, 834], [140, 842], [156, 872], [206, 900, 1]])} ${form([[1640, 900, 1], [1640, 790, 1], [1590, 778], [1556, 804], [1520, 804], [1500, 836], [1452, 846], [1440, 874], [1400, 900, 1]])}" fill="${H[3]}"/>`;
    // Bossseite: Felsen und leichter Nebel, der den Boss nicht verschluckt
    s += `<g class="bossnebel"><rect x="700" y="0" width="900" height="900" fill="url(#${id}-dunkel)"/>`;
    s += `<path d="${eckig([[1150, 764], [1184, 640], [1262, 596], [1330, 640], [1400, 560], [1486, 604], [1540, 690], [1620, 660], [1620, 790]])}" fill="#54386a"/><path d="${eckig([[1262, 596], [1330, 640], [1322, 770], [1280, 770]])} ${eckig([[1400, 560], [1486, 604], [1540, 690], [1530, 780], [1440, 780], [1424, 650]])}" fill="#3a2450"/><path d="${eckig([[1184, 640], [1262, 596], [1240, 640], [1200, 668]])} ${eckig([[1340, 632], [1400, 560], [1396, 620], [1360, 656]])}" fill="#7a5690"/>`;
    s += `<g class="nebel" fill="#b89ad8" opacity=".32"><path d="${form([[960, 784, 1], [1080, 758], [1240, 764], [1400, 744], [1640, 764, 1], [1640, 800, 1], [1300, 796], [1100, 800]])}"/></g></g>`;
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
    const h = gross ? { l: '#c86a3a', m: '#8e3f26', s: '#5a2320' } : { l: '#c98a50', m: '#94592f', s: '#5f3420' }, m = gross ? { l: '#ffe98a', m: '#f3b52f', s: '#bf7420' } : { l: '#d8dde8', m: '#8c93a3', s: '#5d6475' };
    const band = (x, y, hh) => teil(eckig([[x, y], [x + 13, y], [x + 13, y + hh], [x, y + hh]]), m.m, [[eckig([[x + 7, y - 2], [x + 16, y - 2], [x + 16, y + hh + 2], [x + 7, y + hh + 2]]), m.s]], 4.5);
    let s = `<svg class="truhe-svg" viewBox="-80 -110 160 130" xmlns="http://www.w3.org/2000/svg">`;
    if (offen) s += `<g class="truhe-licht"><path d="M-44,-36 L-96,-110 L-52,-110 L-20,-36Z M-14,-36 L-30,-110 L30,-110 L14,-36Z M20,-36 L52,-110 L96,-110 L44,-36Z" fill="${glanz || '#fff3b0'}" opacity=".6"/><path d="M-50,-36 L-76,-110 L76,-110 L50,-36Z" fill="${glanz || '#fff3b0'}" opacity=".35"/></g>`;
    s += `<ellipse cx="0" cy="13" rx="66" ry="7" fill="${OL}" opacity=".4"/>`;
    if (offen) s += teil(form([[-62, -40, 1], [-60, -78], [-30, -92], [30, -92], [60, -78], [62, -40, 1]]), h.s, [[form([[-50, -40, 1], [-48, -70], [0, -82], [48, -70], [50, -40, 1]]), '#2a1014']], 6);
    s += teil(eckig([[-62, -40], [62, -40], [57, 11], [-57, 11]]), h.m, [[eckig([[24, -46], [70, -46], [70, 16], [14, 16]]), h.s], [eckig([[-58, -36], [16, -36], [14, -30], [-57, -30]]), h.l]], 6) + linie('M-59,-16 L59,-16', 2.6, h.s);
    if (offen) s += teil(kreis(0, -40, 56, 8), '#ffe98a', [[kreis(0, -36, 50, 6), '#f3b52f']], 5);
    s += band(-47, -40, 50) + band(34, -40, 50);
    if (!offen) s += teil(form([[-63, -38, 1], [-61, -66], [-36, -86], [0, -90], [36, -86], [61, -66], [63, -38, 1]]), h.m, [[form([[18, -100], [70, -90], [70, -30], [30, -30], [36, -64]]), h.s], [form([[-52, -58], [-34, -78], [-6, -82], [-30, -68], [-46, -46]]), h.l]], 6) + teil(eckig([[-47, -80], [-34, -86], [-34, -38], [-47, -38]]), m.m, [], 4.5) + teil(eckig([[34, -86], [47, -80], [47, -38], [34, -38]]), m.s, [], 4.5) + linie('M-62,-38 L62,-38', 5);
    s += teil(form([[-13, -52, 1], [13, -52, 1], [12, -30], [0, -20, 1], [-12, -30]]), m.l, [[eckig([[2, -60], [20, -60], [20, -10], [0, -10]]), m.s]], 5) + (gross ? stein(0, -38, 7) : `<circle cx="0" cy="-40" r="4" fill="${OL}"/><path d="M0,-40 V-30" stroke="${OL}" stroke-width="4"/>`);
    return s + `</svg>`;
  };

  /* Wappen für den Ruhebildschirm */
  HK.grafik.wappen = function () {
    const g = { l: '#ffe98a', m: '#f3b52f', s: '#bf7420' };
    return `<svg viewBox="0 0 200 230" xmlns="http://www.w3.org/2000/svg">` + teil(form([[100, 10, 1], [142, 32], [186, 38, 1], [184, 112], [156, 172], [100, 218, 1], [44, 172], [16, 112], [14, 38, 1], [58, 32]]), g.m, [[eckig([[100, 0], [200, 0], [200, 230], [100, 230]]), g.s]], 9) +
      teil(form([[100, 28, 1], [138, 46], [172, 52, 1], [170, 110], [146, 160], [100, 198, 1], [54, 160], [30, 110], [28, 52, 1], [62, 46]]), '#3667cc', [[eckig([[100, 0], [200, 0], [200, 230], [100, 230]]), '#1f408f'], [form([[36, 58], [60, 54], [52, 100], [64, 140], [42, 110]]), '#74a0f2']], 5) +
      `<g transform="translate(100,152) scale(.88)">${HK.grafik.waffe(3, 'ritter').replace(/<\/?svg[^>]*>/g, '')}</g></svg>`;
  };
})();
