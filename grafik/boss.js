/* Abenteuerklasse – die sechs Bosse als bewegliche Figuren.
   Ursprung (0,0) am Boden in der Mitte, y nach oben negativ, Blick nach links zum Helden.
   Jeder Boss besteht aus html() (Teile mit data-b="name") und bild(z, B), das aus dem Zustand die Lage der Teile setzt.
   Zustand z: t Zeit, x/y/r/q Lage und Stauchung, b Gebrüll 0..1, weh, s Schadensstufe 0..3, v Abgang 0..1 (Ablauf der Niederlage).
   Nach außen: HK.grafik.boss(key, klasse) und HK.grafik.belebeBoss(svg). */
(function () {
  const HK = window.HK, S = HK.stift;
  const { OL, G, f1, lerp, form, eckig, kreis, zacken, flaeche, teil, linie, dunkler, zweiKnochen, lage, uhr } = S;
  const P = (p, c, s, l, w = 7) => teil(form(p), c.m, [...(s ? [[form(s), c.s]] : []), ...(l ? [[form(l), c.l]] : [])], w);
  const g = (n, html, extra = '') => `<g data-b="${n}"${extra}>${html}</g>`;
  const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), weich = (t) => { t = klemm(t); return t * t * (3 - 2 * t); };
  const schatten = (rx) => g('schatten', `<ellipse cx="0" cy="2" rx="${rx}" ry="13" fill="${OL}" opacity=".42"/>`);
  // Wurf mit Landung: Lage nach T Sekunden
  function wurf(x, y, vx, vy, vw, boden, T) {
    if (T <= 0) return [x, y, 0];
    const gr = 1500, tl = (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * gr * (boden - y)))) / gr, u = Math.min(T, tl);
    const nach = T > tl ? Math.exp(-(T - tl) * 9) * Math.abs(Math.sin((T - tl) * 16)) * 9 : 0;
    return [x + vx * u, Math.min(boden, y + vy * u + 0.5 * gr * u * u) - nach, vw * u];
  }
  const puff = (r, f = '#e8e4f2', d = '#b4aecb') => teil(form([[-r, r * 0.3], [-r * 0.85, -r * 0.5], [-r * 0.2, -r * 0.95], [r * 0.5, -r * 0.8], [r, -r * 0.1], [r * 0.75, r * 0.65], [0, r * 0.85], [-r * 0.65, r * 0.75]]), f, [[form([[-r, r * 0.2], [0, r * 0.35], [r * 0.7, -r * 0.4], [r * 1.3, 0], [r, r * 1.2], [-r, r * 1.2]]), d]], 6);
  const kringel = (x, y, r = 11) => linie(`M${x - r},${y - r * 0.7} L${x + r * 0.5},${y} L${x - r},${y + r * 0.7}`, 9);
  const kreuz = (x, y, r, f) => linie(`M${x - r},${y - r} L${x + r},${y + r} M${x + r},${y - r} L${x - r},${y + r}`, r * 0.85 + 5) + linie(`M${x - r},${y - r} L${x + r},${y + r} M${x + r},${y - r} L${x - r},${y + r}`, r * 0.45, f);
  const pflaster = (x, y, w, k = 1) => `<g transform="translate(${x},${y}) rotate(${w}) scale(${k})">${teil(form([[-20, -7], [20, -7], [23, 0], [20, 7], [-20, 7], [-23, 0]]), '#f2c79a', [[eckig([[-26, 2], [26, 2], [26, 10], [-26, 10]]), '#cf9560']], 5)}${teil(eckig([[-7, -7], [7, -7], [7, 7], [-7, 7]]), '#fff0dc', [], 2.5)}</g>`;
  const druck = `<g data-b="schall">${[0, 1, 2].map((i) => `<path data-b="welle${i}" d="${form([[-34, -52], [-52, -20], [-52, 20], [-34, 52]], false)}" fill="none" stroke="#fff3c4" stroke-width="9" stroke-linecap="round"/>`).join('')}</g>`;
  function schall(z, B, x, y, richtung = 1) {
    B.an('schall', z.b > 0.4);
    if (z.b > 0.4) [0, 1, 2].forEach((i) => { const k = (z.t * 2.2 + i / 3) % 1; B.setze('welle' + i, [x - richtung * k * 110, y, 0, richtung * (0.5 + k * 1.3), 0.5 + k * 1.3]); B.deck('welle' + i, 1 - k); });
  }

  const BOSS = {};

  /* ---------- Brüllgrimm ---------- */
  const STEIN = { l: '#c0b4c6', m: '#8f8399', s: '#5b5069', d: '#392f48' }, MOOS = { l: '#b4e05a', m: '#72ad36', s: '#3f7328' };
  const MOOS_FORM = teil(form([[-78, -214, 1], [-66, -238], [-48, -242, 1], [-38, -262], [-16, -254, 1], [2, -276], [22, -256, 1], [46, -264], [58, -240, 1], [84, -232], [92, -204, 1], [74, -206], [66, -188], [54, -210], [36, -204], [26, -222], [4, -216], [-8, -196], [-20, -220], [-40, -214], [-52, -198], [-60, -214]]), MOOS.m, [
    [form([[30, -280], [100, -250], [100, -190], [40, -196], [40, -230]]), MOOS.s], [form([[-80, -216], [-40, -226], [10, -228], [40, -216], [30, -190], [-70, -190]]), MOOS.s], [form([[-62, -230], [-46, -236], [-34, -252], [-22, -246], [-40, -234]]), MOOS.l], [form([[-6, -256], [2, -268], [12, -256], [2, -248]]), MOOS.l]], 7);
  const risse = (d) => linie(d, 9) + linie(d, 5, '#ff7a1f') + linie(d, 2, '#ffe27a');
  const TRUEMMER = [[-70, -190, 34], [-20, -205, 40], [40, -195, 38], [84, -150, 34], [-74, -120, 36], [-16, -130, 46], [46, -120, 42], [84, -80, 32], [-50, -70, 38], [14, -64, 40]];
  BOSS.bruellgrimm = {
    dauer: 2.6,
    html() {
      const block = (p, sch, li) => teil(eckig(p), STEIN.m, [...sch.map((x) => [eckig(x), STEIN.s]), ...li.map((x) => [eckig(x), STEIN.l])], 8);
      const arm = block([[-26, -24], [8, -34], [32, -12], [28, 30], [16, 62], [-14, 64], [-30, 28]], [[[8, -36], [40, -20], [36, 70], [0, 70], [12, 26]]], [[[-22, -20], [4, -28], [-4, -8], [-20, 2]]]);
      const unter = block([[-24, -14], [6, -24], [28, -8], [36, 34], [26, 66], [-26, 66], [-34, 26]], [[[10, -28], [40, -14], [44, 74], [2, 74], [16, 30]], [[-40, 48], [0, 52], [0, 74], [-40, 74]]], [[[-22, -8], [2, -17], [-8, 8], [-26, 22]]]) + risse('M-10,20 L2,32 L-6,46');
      const faust = block([[-46, -20], [-26, -42], [18, -44], [44, -24], [48, 14], [36, 34], [-38, 34], [-52, 12]], [[[20, -48], [56, -30], [56, 40], [10, 40], [26, 4]], [[-56, 18], [56, 16], [56, 40], [-56, 40]]], [[[-40, -16], [-22, -36], [8, -38], [-14, -20], [-38, 2]]]) + linie('M-28,4 L-30,32 M-8,2 L-8,33 M14,3 L15,33', 4) + linie('M-46,2 L-28,4 L-8,1 L14,3 L36,0', 4);
      const bein = block([[-28, -52], [26, -54], [34, -16], [38, 6], [-38, 6], [-34, -18]], [[[6, -58], [44, -58], [44, 10], [4, 10]], [[-44, -8], [44, -10], [44, 10], [-44, 10]]], []) + linie('M-20,-6 L-20,5 M-2,-6 L-2,5 M16,-6 L16,5', 3.5);
      const zahn = (x, y, w, h) => `<path d="M${x},${y} L${x + w},${y} L${x + w * 0.55},${y + h}Z" fill="#fff2cf" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><path d="M${x + w * 0.6},${y} L${x + w - 1},${y} L${x + w * 0.55},${y + h * 0.9}Z" fill="#d1ab78"/>`;
      const auge = (x, r) => `<path d="${eckig([[x - r - 4, -172], [x + r + 4, -172], [x + r + 2, -148], [x, -139], [x - r - 2, -148]])}" fill="${OL}" stroke="${OL}" stroke-width="7" stroke-linejoin="round"/><path d="${eckig([[x - r, -170], [x + r, -170], [x + r - 2, -150], [x, -143], [x - r + 2, -150]])}" fill="#ffd23a"/><path d="${eckig([[x - r, -170], [x + r, -170], [x + r, -162], [x - r, -162]])}" fill="#f07a1a"/><circle cx="${x - 4}" cy="-156" r="6.5" fill="${OL}"/><circle cx="${x - 7}" cy="-159" r="2.2" fill="#fff"/>`;
      const kiefer = teil(eckig([[-86, 0], [-58, -8], [24, -8], [66, -2], [78, 30], [52, 62], [-30, 68], [-76, 48], [-94, 22]]), STEIN.m, [[eckig([[30, -14], [90, -10], [90, 80], [10, 80], [40, 36]]), STEIN.s], [eckig([[-100, 34], [-40, 46], [60, 40], [60, 80], [-100, 80]]), STEIN.s], [eckig([[-84, 4], [-56, -4], [-20, -4], [-50, 8], [-80, 22]]), STEIN.l]], 9) +
        [[-76, 20, -24], [-46, 16, -17], [-20, 20, -26], [10, 16, -18], [36, 20, -24]].map(([x, w, h]) => zahn(x, -4, w, h)).join('') + risse('M20,30 L6,40 L14,54') + linie('M-60,26 L-44,34 L-48,46', 4);
      const koerper = teil(eckig([[-104, -128], [-96, -182], [-64, -224], [-22, -246], [34, -240], [82, -210], [110, -158], [112, -96], [88, -42], [30, -24], [-52, -28], [-92, -66]]), STEIN.m, [
        [eckig([[34, -250], [130, -210], [130, -20], [30, -10], [66, -70], [74, -150]]), STEIN.s], [eckig([[80, -120], [130, -140], [130, -20], [50, -10]]), STEIN.d], [eckig([[-110, -70], [-60, -50], [40, -44], [100, -70], [90, 0], [-90, 0]]), STEIN.s], [eckig([[-92, -178], [-62, -216], [-24, -236], [-40, -210], [-74, -178], [-90, -140]]), STEIN.l], [eckig([[10, -232], [36, -230], [58, -212], [28, -214]]), STEIN.l]], 9) +
        linie('M58,-206 L48,-180 L66,-160 M96,-120 L78,-112 L82,-90', 4) + risse('M88,-172 L70,-150 L84,-134 L68,-112 M56,-54 L66,-72 L58,-86') +
        teil(eckig([[-94, -124], [-60, -130], [-8, -126], [42, -128], [58, -108], [50, -44], [-70, -42], [-92, -80]]), '#3a0c14', [[eckig([[-80, -84], [44, -84], [50, -30], [-80, -30]]), '#a02a1a'], [eckig([[-60, -68], [28, -68], [40, -30], [-70, -30]]), '#ff7a1f']], 7) +
        zahn(-86, -126, 20, 26) + zahn(-62, -128, 16, 18) + zahn(-40, -127, 19, 22) + zahn(-14, -126, 16, 18) + zahn(8, -127, 22, 28) + zahn(34, -126, 15, 17) +
        g('augen', auge(-62, 17) + auge(-6, 19)) + g('augenWeh', linie('M-80,-168 L-52,-156 L-80,-144 M16,-168 L-14,-156 L16,-144', 13) + linie('M-80,-168 L-52,-156 L-80,-144 M16,-168 L-14,-156 L16,-144', 6, '#ffd23a')) +
        ['M-24,-240 L-16,-214 L-30,-200 L-12,-184', 'M106,-140 L80,-146 L70,-176 L46,-184 M30,-26 L22,-44', 'M-98,-150 L-84,-138 L-88,-120 M-70,-222 L-58,-206 L-72,-192 M10,-242 L22,-218 L8,-206'].map((d, i) => g('s' + (i + 1), risse(d))).join('') + g('moosOben', MOOS_FORM);
      const braue = teil(eckig([[-66, -20], [-30, -12], [2, -2], [30, -12], [66, -24], [70, -2], [34, 8], [2, 18], [-26, 10], [-62, 0]]), STEIN.m, [[eckig([[-70, -2], [-28, 4], [2, 11], [36, 2], [74, -8], [74, 24], [-70, 24]]), STEIN.s], [eckig([[-60, -16], [-28, -8], [0, 1], [-28, -3], [-60, -8]]), STEIN.l]], 8);
      const brocken = TRUEMMER.map(([x, y, r], i) => { const k = 6 + (i % 2), pk = Array.from({ length: k }, (_, j) => { const a = j / k * 6.283 + i, q = r * (0.8 + ((i * 7 + j * 5) % 5) * 0.09); return [Math.cos(a) * q, Math.sin(a) * q]; }); return g('truemmer' + i, block(pk, [[[4, -60], [60, -60], [60, 60], [-20, 60]]], [[[-r, -r * 0.5], [-4, -r], [-8, -r * 0.4], [-r * 0.7, 0]]]) + (i % 3 ? '' : risse('M-14,-6 L0,4 L-6,18'))); }).join('');
      return schatten(150) + g('armH', arm) + g('unterH', unter) + g('faustH', faust) + g('beinH', bein) + g('beinV', bein) + g('truemmer', brocken) + g('koerper', koerper) + g('kiefer', kiefer) + g('braue', braue) + g('armV', arm) + g('unterV', unter) + g('faustV', faust) + g('moos', `<g transform="translate(-4,206)">${MOOS_FORM}</g>`) + druck;
    },
    bild(z, B) {
      const T = z.v * this.dauer, kaputt = z.v > 0, a = Math.sin(z.t * 1.9), schwach = z.s >= 3 ? 8 : 0, rot = z.r - schwach * 0.6 + a * 0.7 - z.b * 5, by = a * 2.4 + schwach, w = rot / G;
      B.an('truemmer', kaputt); B.an('moos', kaputt); B.an('koerper', !kaputt); B.an('braue', !kaputt); B.an('augen', !z.weh); B.an('augenWeh', z.weh);
      const dreh = (u, v) => [z.x + u * Math.cos(w) - (v + 40) * Math.sin(w), by - 40 + u * Math.sin(w) + (v + 40) * Math.cos(w)];
      const L = { beinV: [-38 + z.x * 0.3, 0, 0], beinH: [46 + z.x * 0.3, 0, 0], koerper: [...dreh(0, 0), rot], kiefer: [...dreh(-14, -92 + z.b * 34), rot - z.b * 7], braue: [...dreh(-32, -178 - z.b * 8), rot] };
      const arm = (n, s, hx, hy, l) => { const k = zweiKnochen(s[0], s[1], hx, hy, l, l, n === 'V' ? 1 : -1); L['arm' + n] = [s[0], s[1], k.w1]; L['unter' + n] = [k.kx, k.ky, k.w2]; L['faust' + n] = [k.ex, k.ey, k.w2 * 0.3]; };
      const hoch = z.b * 80 + (z.weh ? 34 : 0);
      arm('V', dreh(-108, -112), -158 + z.x * 1.4 - z.b * 12, -34 - hoch + a, 58); arm('H', dreh(100, -150), 138 + z.x * 1.2 + z.b * 18, -34 - hoch - a, 74);
      if (kaputt) {
        ['kiefer', 'armV', 'unterV', 'faustV', 'armH', 'unterH', 'faustH', 'beinV', 'beinH'].forEach((n, i) => { const [x, y, d] = L[n], p = wurf(x, y, (i * 53 % 190) - 95, -140 - (i * 71 % 230), (i * 97 % 220) - 110, { kiefer: -34, faustV: -34, faustH: -34, beinV: -6, beinH: -6 }[n] ?? -24, T - (n.startsWith('bein') ? 0.35 : 0.1 + i * 0.03)); L[n] = [p[0], p[1], d + p[2]]; });
        TRUEMMER.forEach(([x, y, r], i) => B.setze('truemmer' + i, wurf(x, y, x * 1.1 + (i * 37 % 60) - 30, -80 - (i * 83 % 200), (i * 61 % 200) - 100, -r * 0.62 - (i % 3 === 1 ? 26 : 0), T - 0.1 - i * 0.025)));
        const m = wurf(6, -232, 0, -330, 0, -74, T - 0.12); B.setze('moos', [m[0], m[1], 0]);
      }
      Object.entries(L).forEach(([n, l]) => B.setze(n, l));
      schall(z, B, -120, -110);
    },
  };

  /* ---------- Schattenritter: dieselben Gelenke wie die Helden, gespiegelt ---------- */
  const LICHTER = Array.from({ length: 16 }, (_, i) => [(i * 67 % 150) - 75, -20 - (i * 41 % 200), 5 + (i % 4) * 2.4, (i * 29 % 100) / 100]);
  const FALL = { waffe: [-120, -14, -96], kopf: [-6, -44, 24], schulterV: [66, -20, -30], schulterH: [-54, -18, 20], rumpf: [8, -6, 6] };
  BOSS.schattenritter = {
    dauer: 2.8,
    html: () => schatten(105) + `<g class="schatten-dunst">${[-70, 0, 66].map((x, i) => `<ellipse cx="${x}" cy="-4" rx="${36 + i * 5}" ry="12" fill="#4a3a86" opacity=".5" style="animation-delay:${i * 0.8}s"/>`).join('')}</g><g data-b="ganz" transform="translate(6,0) scale(-1.14,1.14)"><g data-t="koerper">${HK.grafik.schattenKoerper()}</g></g>` + g('lichter', LICHTER.map((l, i) => `<path data-b="licht${i}" d="${eckig(zacken(0, 0, l[2] * 1.7, l[2] * 0.55, 4))}" fill="${i % 3 ? '#fff3b0' : '#fff'}" stroke="#ffc53a" stroke-width="2"/>`).join('')) + druck,
    start(svg, z) {
      const wurzel = svg.querySelector('[data-b="ganz"]'), f = (z.figur = HK.grafik.gelenkfigur(svg, wurzel, 'schatten', { kopf: -1, brust: 3, haende: 5 }, 'ruhe'));
      const r = f.E.rumpf, sp = (d) => linie(d, 7) + linie(d, 3, '#c69aff');
      r.insertAdjacentHTML('beforeend', [sp('M-22,-52 L-10,-42 L-18,-30'), sp('M30,-44 L18,-36 L24,-24 L12,-18'), sp('M2,-62 L-2,-46 L6,-34 M-24,-26 L-12,-20')].map((h, i) => `<g data-b="s${i + 1}">${h}</g>`).join(''));
    },
    bild(z, B, dt) {
      B.an('lichter', z.v > 0); schall(z, B, -90, -170);
      const f = z.figur; if (!f) return;
      if (z.v <= 0) { f.st.wind = z.b * 0.9; f.zeichne(dt); B.setze('ganz', [6 + z.x, z.y, z.r * 0.3, -1.14 / Math.sqrt(z.q), 1.14 * z.q]); return; }
      const T = z.v * this.dauer, aus = 1 - weich((T - 0.2) / 0.8);
      z.figur.wurzelTeile = z.figur.wurzelTeile || Object.entries(f.E).filter(([n]) => !['koerper'].includes(n));
      z.figur.wurzelTeile.forEach(([n, e]) => {
        if (!FALL[n]) { e.style.opacity = aus; return; }
        const o = f.st.o[n], z2 = FALL[n], k = klemm((T - 0.75 - (n === 'kopf' ? 0.18 : 0)) / 0.45), fall = k * k, nach = T > 1.4 ? Math.exp(-(T - 1.4) * 8) * Math.abs(Math.sin((T - 1.4) * 15)) * 6 : 0;
        e.setAttribute('transform', lage([lerp(o[0], z2[0], k), lerp(o[1], z2[1], fall) - nach, lerp(o[2], z2[2], k), o[3] || 1]));
        e.querySelectorAll('.rune').forEach((q) => (q.style.display = T > 0.5 ? 'none' : ''));
      });
      LICHTER.forEach(([x, y, r, v], i) => { const k = klemm((T - 0.2 - v * 0.9) / 1.5); B.setze('licht' + i, [x + Math.sin(k * 6 + i) * 14, y - k * 190, k * 200, k > 0 ? 1.4 - k : 0.01]); B.deck('licht' + i, k > 0 ? 1 - k * k : 0); });
    },
  };

  /* ---------- Zwietracht ---------- */
  const ROT = { l: '#ff9a6a', m: '#e0522e', s: '#9c2a22', d: '#651820' }, BLAU = { l: '#7ec8ff', m: '#3a82d8', s: '#22509c', d: '#16326a' }, BAUCH = { l: '#fff2c0', m: '#f6d684', s: '#cf9a48' }, HORN = { l: '#fff6e0', m: '#ecd8b0', s: '#ae8c60' };
  function drachenkopf(n, c) {
    const zahn = (x, y, h) => `<path d="M${x},${y} l10,1 l-6,${h}Z" fill="#fff" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>`;
    return g('kiefer' + n, P([[-2, 0], [28, 4], [56, 4], [64, 12, 1], [48, 22], [18, 24], [-6, 14]], c, [[-6, 12], [30, 14], [66, 8], [60, 30], [-6, 30]]) + zahn(48, 6, -13) + zahn(32, 6, -10)) +
      P([[-26, -40, 1], [-52, -54], [-66, -84, 1], [-38, -70], [-12, -48, 1]], HORN, [[-30, -40], [-54, -58], [-68, -86], [-46, -80], [-8, -50]].slice(0, 3).concat([[-50, -50]])) + P([[2, -44, 1], [-12, -66], [-10, -92, 1], [10, -70], [20, -44, 1]], HORN, [[10, -40], [4, -66], [-8, -94], [16, -72], [26, -40]]) +
      P([[-34, 14, 1], [-46, 4, 1], [-34, -4], [-44, -18, 1], [-32, -22], [-20, -42], [8, -50], [30, -38], [42, -26], [66, -22], [76, -10], [70, 4, 1], [30, 0], [4, 10], [-14, 20]], c, [[-40, 0], [0, -6], [40, -10], [80, -10], [72, 12], [0, 24], [-40, 24]], [[-14, -36], [6, -44], [22, -36], [6, -32], [-14, -24]]) +
      zahn(58, 1, 13) + zahn(44, 0, 10) + zahn(28, 0, 9) + `<ellipse cx="66" cy="-14" rx="3.4" ry="2.4" fill="${OL}"/>` +
      g('auge' + n, `<ellipse cx="22" cy="-26" rx="13" ry="12.5" fill="${OL}"/><ellipse cx="22.5" cy="-25.5" rx="10.5" ry="10" fill="#fff3a0"/><ellipse cx="26" cy="-24" rx="3.6" ry="7.4" fill="${OL}"/><circle cx="24" cy="-28" r="2.2" fill="#fff"/>` + flaeche(form([[4, -46, 1], [22, -38], [40, -28, 1], [40, -20, 1], [20, -30], [4, -38, 1]]), OL)) +
      g('augeWeh' + n, kringel(22, -25)) + g('augeFroh' + n, linie('M10,-22 Q22,-38 34,-22', 5.5));
  }
  BOSS.zwietracht = {
    dauer: 3.4,
    html() {
      const fluegel = (n, c) => g('fluegel' + n, P([[0, 6, 1], [-22, -46], [-60, -108], [-78, -128, 1], [-84, -94], [-122, -104, 1], [-116, -70], [-148, -58, 1], [-124, -40], [-132, -12, 1], [-88, -14], [-52, 12]], c, [[-4, 10], [-34, -30], [-80, -60], [-150, -60], [-140, 10], [-40, 30]]) + linie('M-10,-8 L-74,-116 M-14,-4 L-112,-94 M-18,0 L-136,-54 M-22,4 L-122,-16', 4) + linie('M-2,2 Q-30,-50 -76,-124', 12) + linie('M-2,2 Q-30,-50 -76,-124', 6.5, c.l));
      const fuss = (c) => P([[-34, 0], [-38, -34], [-18, -58], [14, -56], [28, -30], [26, 0]], c, [[2, -60], [34, -50], [34, 6], [0, 6], [10, -20]]) + P([[-46, 6, 1], [-42, -10], [-16, -16], [18, -14], [32, -4], [34, 6, 1]], c, [[-50, 0], [40, -2], [40, 12], [-50, 12]]) + [-34, -12, 12].map((x) => `<path d="M${x - 8},6 L${x - 2},-8 L${x + 8},6Z" fill="#fff6e0" stroke="${OL}" stroke-width="3.5" stroke-linejoin="round"/>`).join('');
      const arm = (c) => P([[-13, -6], [12, -8], [16, 16], [8, 38], [-10, 38], [-16, 14]], c, [[2, -10], [20, -10], [20, 44], [2, 44]]) + P([[-16, 36], [-6, 28], [14, 30], [20, 42], [10, 56], [-10, 56]], c, [[-18, 48], [24, 44], [20, 62], [-14, 62]]) + linie('M-4,54 L-4,46 M6,55 L7,46', 3);
      return schatten(130) + `<g data-b="ganz">` + `<g transform="scale(1,1)">${fluegel('L', ROT)}</g>` + `<g data-b="fluegelRR">${fluegel('R', BLAU)}</g>` +
        g('schwanz', P([[-6, -20], [40, -16], [86, -28], [104, -62], [96, -92, 1], [124, -104, 1], [144, -78, 1], [128, -76], [122, -36], [92, 4], [30, 8], [-6, 6]], BLAU, [[0, 0], [60, -4], [104, -30], [116, -80], [150, -80], [130, 0], [40, 16], [0, 16]])) +
        g('fussR', fuss(BLAU), '') + g('fussL', fuss(ROT)) + g('halsL', '') + g('halsR', '') +
        g('leib', teil(form([[-56, -6], [-82, -46], [-70, -100], [-40, -142], [0, -154], [40, -142], [70, -100], [82, -46], [56, -6], [0, 2]]), ROT.m, [[eckig([[0, -170], [100, -170], [100, 20], [0, 20]]), BLAU.m], [form([[44, -150], [100, -110], [100, 10], [10, 10], [50, -30], [60, -90]]), BLAU.s], [form([[-90, -40], [-60, -20], [0, -8], [0, 20], [-90, 20]]), ROT.s], [form([[-66, -84], [-46, -126], [-26, -140], [-40, -108], [-58, -66]]), ROT.l]], 9) +
          P([[-42, -14], [-50, -60], [-34, -108], [0, -126], [34, -108], [50, -60], [42, -14], [0, -4]], BAUCH, [[16, -130], [60, -100], [60, 0], [0, 0], [30, -40]], null, 6) + linie('M-36,-98 Q0,-84 36,-98 M-46,-74 Q0,-58 46,-74 M-48,-48 Q0,-32 48,-48 M-42,-24 Q0,-10 42,-24', 3, BAUCH.s) + g('s1', pflaster(-54, -62, -58)) + g('s2', pflaster(18, -86, 24)) + g('s3', pflaster(58, -40, 70) + pflaster(-14, -36, -18))) +
        g('armL', arm(ROT)) + g('armR', arm(BLAU)) + g('kopfL', drachenkopf('L', ROT)) + g('kopfR', drachenkopf('R', BLAU)) + `</g>` +
        g('zorn', teil(eckig([[-4, -26], [12, -22], [4, -8], [16, -6], [-8, 24], [-2, 4], [-14, 2]]), '#ffd23a', [[eckig([[4, -30], [20, -30], [20, 30], [-10, 30], [2, 0]]), '#f0902a']], 6)) + g('herz', teil('M0,20 C-34,-4 -18,-30 0,-11 C18,-30 34,-4 0,20Z', '#ff6b8a', [[eckig([[4, -40], [40, -40], [40, 30], [-4, 26]]), '#c0305c'], [kreis(-10, -9, 5), '#fff']], 6)) + druck;
    },
    hals(a, b, ax, bx, c) {
      // Hals als sich verjüngender Schlauch vom Rumpf zum Kopf
      const li = [], re = [], mi = [], c1 = [a[0] + ax, a[1] - 26], c2 = [b[0] + bx, b[1] + 34], pt = (t) => { const u = 1 - t; return [0, 1].map((i) => u * u * u * a[i] + 3 * u * u * t * c1[i] + 3 * u * t * t * c2[i] + t * t * t * b[i]); };
      for (let i = 0; i <= 6; i++) { const t = i / 6, p = pt(t), q = pt(Math.min(1, t + 0.02)), o = pt(Math.max(0, t - 0.02)), d = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, w = lerp(30, 19, t), nx = -(q[1] - o[1]) / d * w, ny = (q[0] - o[0]) / d * w; li.push([p[0] + nx, p[1] + ny]); re.push([p[0] - nx, p[1] - ny]); mi.push([p[0] + (b[0] < 0 ? 0.2 : -0.1) * nx, p[1] + 0.1 * ny]); }
      const d = form([...li, ...[...re].reverse()]);
      return `<path d="${d}" fill="${OL}" stroke="${OL}" stroke-width="8" stroke-linejoin="round" transform="translate(.8,1.4)"/><path d="${d}" fill="${c.m}"/><path d="${form([...mi, ...[...re].reverse()])}" fill="${c.s}"/>` + [2, 3, 4, 5].map((i) => linie(`M${f1(li[i][0])},${f1(li[i][1])} L${f1(lerp(li[i][0], re[i][0], 0.3))},${f1(lerp(li[i][1], re[i][1], 0.3) + 3)}`, 3, c.l)).join('');
    },
    bild(z, B) {
      const T = z.v * this.dauer, frieden = z.v > 0, flug = weich((T - 1.1) / 2.2), t = z.t, sL = frieden ? 0 : Math.max(0, Math.sin(t * 3.1)) ** 3, sR = frieden ? 0 : Math.max(0, Math.sin(t * 3.1 + 3.14)) ** 3, a = Math.sin(t * 2);
      const fl = flug > 0 ? Math.sin(T * 13) * 30 : a * 5 + z.b * 24;
      B.setze('ganz', [z.x + flug * 420, z.y - flug * flug * 520 + (flug > 0 ? Math.sin(T * 13) * -9 : 0), z.r * 0.6 + flug * 8, 1 / Math.sqrt(z.q), z.q]);
      B.setze('schatten', [z.x + flug * 420, 0, 0, 1 - flug * 0.7]); B.deck('schatten', 1 - flug);
      B.setze('fluegelL', [-44, -112, -fl]); B.setze('fluegelRR', [0, 0, 0, -1, 1]); B.setze('fluegelR', [-44, -112, -fl]); B.setze('schwanz', [30, -8, a * 2]);
      B.setze('fussL', [-50, -4, flug * 20]); B.setze('fussR', [52, -4, -flug * 20, -1, 1]);
      const weh = z.weh ? 1 : 0, kL = [-76 + sL * 13 - z.b * 22 + weh * 14, -208 + a * 3 + sL * 4 - z.b * 10 + weh * 14], kR = [76 - sR * 13 + weh * 22, -210 - a * 3 + sR * 4 - z.b * 4 + weh * 8];
      if (frieden) { const k = weich(T / 0.7); kL[0] = lerp(kL[0], -70, k); kR[0] = lerp(kR[0], 70, k); }
      B.html('halsL', this.hals([-34, -122], [kL[0] - 6, kL[1] + 4], -34, -20, ROT)); B.html('halsR', this.hals([34, -122], [kR[0] + 6, kR[1] + 4], 34, 20, BLAU));
      const kopf = (n, k, s, sp, richt) => { B.setze('kopf' + n, [k[0], k[1], sp * (s * 8 - (weh ? 16 : 0) - (frieden ? -4 : 0)) + (richt || 0), sp * 0.92, 0.92]); B.setze('kiefer' + n, [0, 2, 6 + s * 20 + z.b * 24]); B.an('auge' + n, !weh && !frieden); B.an('augeWeh' + n, weh); B.an('augeFroh' + n, frieden && !weh); };
      // Beim Gebrüll dreht sich der rote Kopf zum Helden
      kopf('L', kL, sL, z.b > 0.35 ? -1 : 1); kopf('R', kR, sR, -1);
      B.setze('armL', [-52, -92, 14 + a * 3 - sL * 20 - flug * 20]); B.setze('armR', [52, -92, -14 + a * 3 + sR * 20 + flug * 20]);
      B.an('zorn', !frieden && !weh && z.b < 0.3 && Math.sin(t * 6.2) > 0.2); B.setze('zorn', [0, -262, 8]);
      B.an('herz', frieden && flug < 0.5); B.setze('herz', [z.x + flug * 420, -290 - flug * 200, 0, 1 + Math.sin(T * 9) * 0.12]);
      schall(z, B, -140, -210);
    },
  };

  /* ---------- Morwen ---------- */
  const ROBE = { l: '#4fb0b4', m: '#236e7c', s: '#134652', d: '#0b2c36' }, MHAUT = { l: '#e6f0c0', m: '#b9d08c', s: '#7f9c5a' }, WEISS = { l: '#ffffff', m: '#dcdcf0', s: '#9a9cc4' }, HOLZ = { l: '#b07a4a', m: '#7c4e30', s: '#4c2c1e' }, GOLD = { l: '#ffe98a', m: '#f3b52f', s: '#bf7420' };
  const PUFFS = [[-40, -40, 44], [36, -50, 48], [-10, -110, 56], [44, -150, 40], [-50, -160, 42], [0, -210, 40], [-70, -90, 30], [70, -96, 32]];
  BOSS.morwen = {
    dauer: 2.6,
    html() {
      const aermel = P([[-14, -8], [14, -8], [18, 20], [14, 48], [-14, 48], [-18, 20]], ROBE, [[2, -12], [24, -12], [24, 54], [2, 54]]), weit = P([[-13, -6], [13, -6], [26, 34], [30, 50, 1], [0, 44], [-28, 52, 1], [-24, 32]], ROBE, [[2, -12], [34, -12], [36, 58], [4, 58]]) + linie('M-27,46 Q0,38 28,45', 5, GOLD.m);
      const hand = P([[-11, -8], [6, -11], [13, 0], [8, 12], [-8, 12], [-14, 2]], MHAUT, [[-16, 4], [16, 2], [14, 16], [-12, 16]], null, 6);
      const krallen = P([[-10, 8], [-14, -4], [-26, -20, 1], [-8, -10], [-8, -30, 1], [2, -12], [12, -28, 1], [10, -6], [22, -12, 1], [12, 8], [0, 14]], MHAUT, [[0, -10], [26, -16], [16, 20], [-6, 18]], null, 6);
      const kopf = P([[8, -20], [34, -14], [46, 20], [58, 64], [46, 104, 1], [38, 84], [28, 112, 1], [20, 80], [6, 92, 1], [4, 30]], WEISS, [[20, -10], [36, 40], [40, 110], [70, 100], [60, 0]], [[14, 0], [22, 10], [18, 60], [10, 40]]) +
        P([[-30, -14], [-32, 6], [-22, 28], [-34, 44, 1], [-12, 42], [14, 36], [28, 14], [26, -18]], MHAUT, [[-6, 46], [6, 24], [16, 4], [14, -24], [40, -20], [36, 46]]) + P([[-26, -8], [-46, 2], [-60, 20], [-54, 26, 1], [-34, 18], [-22, 16]], MHAUT, [[-60, 26], [-40, 12], [-20, 6], [-20, 24], [-50, 32]]) + `<circle cx="-44" cy="6" r="4" fill="${MHAUT.s}" stroke="${OL}" stroke-width="2.5"/>` +
        g('augen', [[-21, 8], [5, 10]].map(([x, r]) => `<ellipse cx="${x}" cy="-2" rx="${r + 2}" ry="${r + 2}" fill="${OL}"/><ellipse cx="${x}" cy="-1.5" rx="${r}" ry="${r}" fill="#ffe65a"/><circle cx="${x - 3}" cy="-1" r="${r * 0.42}" fill="${OL}"/><circle cx="${x - 5}" cy="-4" r="1.8" fill="#fff"/>`).join('') + linie('M-34,-12 L-14,-8 M-6,-9 L18,-16', 6)) + g('augenWeh', kringel(-22, -1, 9) + `<g transform="translate(6,-1) scale(-1,1)">${kringel(0, 0, 9)}</g>`) +
        g('mundZu', linie('M-26,30 Q-8,38 8,26', 4) + `<path d="M-16,33 l7,1 l-4,8Z" fill="#fff" stroke="${OL}" stroke-width="2.4" stroke-linejoin="round"/>`) + g('mundAuf', `<path d="M-26,26 Q-6,20 10,24 Q8,44 -8,44 Q-24,42 -26,26Z" fill="#4a1030" stroke="${OL}" stroke-width="4"/><path d="M-20,26 l8,-1 l-4,8Z M-4,24 l8,0 l-5,8Z" fill="#fff"/>`) +
        P([[-12, 34], [-24, 60, 1], [-40, 74, 1], [-34, 40], [-30, 24, 1]].map(([x, y]) => [x + 46, y - 30]).slice(0, 0).concat([[14, 0], [30, 6], [30, 44], [20, 66, 1], [14, 40]]), WEISS, [[24, 0], [36, 0], [36, 70], [22, 70]]);
      const hut = P([[-62, -14, 1], [-30, -24], [0, -28], [36, -26], [66, -10, 1], [40, -4], [0, -2], [-36, -2]], ROBE, [[-70, -8], [0, -12], [70, -14], [60, 6], [-60, 6]]) + P([[-34, -20], [-28, -56], [-6, -88], [18, -104], [58, -98, 1], [40, -84], [34, -56], [36, -20], [0, -14]], ROBE, [[8, -10], [18, -60], [30, -96], [70, -100], [50, -10]], [[-26, -28], [-20, -56], [0, -82], [-6, -56], [-14, -26]]) + teil(form([[-35, -34], [0, -28], [36, -34], [37, -20], [0, -13], [-36, -20]]), GOLD.m, [[eckig([[6, -40], [44, -40], [44, -6], [2, -6]]), GOLD.s]], 5) + teil(eckig([[-12, -34], [8, -34], [8, -12], [-12, -12]]), GOLD.l, [[eckig([[-7, -29], [3, -29], [3, -17], [-7, -17]]), ROBE.d]], 4.5) + teil(kreis(60, -96, 7), GOLD.m, [], 5) + g('s1', linie('M20,-86 L12,-74 L22,-66', 4)) + g('s2', pflaster(12, -52, -30, 0.8));
      const stab = teil(form([[-7, -120], [7, -122], [4, -40], [8, 30], [6, 120], [-6, 120], [-4, 30], [-8, -40]]), HOLZ.m, [[form([[1, -130], [14, -130], [14, 130], [1, 130]]), HOLZ.s], [form([[-6, -110], [-3, -110], [-4, 0], [-6, -40]]), HOLZ.l]]) + linie('M-4,-116 Q-34,-128 -28,-158 M4,-116 Q34,-128 28,-158 M0,-118 L0,-128', 15) + linie('M-4,-116 Q-34,-128 -28,-158 M4,-116 Q34,-128 28,-158', 8.5, HOLZ.m) + `<circle class="rune" cx="0" cy="-152" r="36" fill="#7df2dc" opacity=".35"/>` + teil(kreis(0, -152, 22), '#7df2dc', [[form([[-22, -146], [4, -138], [22, -162], [34, -130], [-20, -124]]), '#2fa89c'], [kreis(-8, -160, 6), '#fff']]) + g('wirbel', linie('M0,0 a4,4 0 1,1 5,3 a9,9 0 1,1 -12,-8 a14,14 0 1,1 18,14', 3.5, '#17695f'));
      return schatten(95) + `<g class="schatten-dunst">${[-74, 4, 72].map((x, i) => `<ellipse cx="${x}" cy="-8" rx="${44 + i * 4}" ry="14" fill="#cfe6ea" opacity=".6" style="animation-delay:${i * 0.8}s"/>`).join('')}</g><g data-b="ganz">` + g('armHo', aermel) + g('armHu', weit) + g('handH', krallen) + g('nebelball', `<circle r="26" fill="#cfe6ea" opacity=".5"/>` + linie('M-14,4 Q-12,-14 6,-12 Q18,-6 10,6 Q0,12 -4,2', 6, '#ffffff')) +
        g('leib', P([[-24, -150], [22, -150], [34, -110], [44, -60], [74, -8, 1], [54, -12], [40, 2, 1], [22, -10], [4, 4, 1], [-14, -10], [-34, 2, 1], [-46, -12], [-66, -4, 1], [-44, -56], [-34, -104]], ROBE, [[10, -160], [60, -150], [90, 0], [0, 10], [26, -50], [20, -100]], [[-18, -140], [-10, -142], [-18, -90], [-32, -40], [-40, -30]]) + linie('M-10,-90 Q-16,-50 -26,-14 M12,-88 Q18,-50 22,-16', 3) + teil(form([[-32, -104], [0, -98], [34, -106], [36, -92], [0, -84], [-34, -90]]), GOLD.m, [[eckig([[4, -110], [40, -110], [40, -80], [2, -80]]), GOLD.s]], 5) + S.stein(0, -94, 11, '#c457ff', '#7d1fc4') + P([[-30, -150], [0, -140], [30, -152], [26, -166], [0, -160], [-28, -166]], { l: '#fff', m: '#8a3fb8', s: '#57207c' }, [[4, -140], [34, -140], [34, -170], [6, -160]]) + g('s3', pflaster(-26, -66, -50) + linie('M30,-52 L22,-40 L34,-32', 4))) +
        g('stab', stab) + g('armVo', aermel) + g('armVu', weit) + g('handV', hand) + g('kopf', kopf) + `</g>` + g('hut', hut) + g('puffs', PUFFS.map(([x, y, r], i) => g('puff' + i, puff(r))).join('')) + druck;
    },
    bild(z, B) {
      const T = z.v * this.dauer, weg = z.v > 0, a = Math.sin(z.t * 1.7), schweb = -8 + a * 4, zu = weg ? 1 - weich((T - 0.55) / 0.3) : 1, zorn = weg ? Math.sin(T * 40) * 3 * zu : 0;
      const ganz = [z.x + zorn, z.y + schweb, z.r * 0.8, Math.max(0.01, zu) / Math.sqrt(z.q), Math.max(0.01, zu) * z.q]; B.setze('ganz', ganz); B.deck('schatten', weg ? 0.4 + zu * 0.6 : 1);
      B.setze('leib', [0, 0, a]); const kopf = [-6, -178 - z.b * 4, a * 1.6 + (z.weh ? 14 : 0) + z.b * 6]; B.setze('kopf', kopf);
      const k = zweiKnochen(-24, -136, -76, -100 + a, 44, 46, 1); B.setze('armVo', [-24, -136, k.w1]); B.setze('armVu', [k.kx, k.ky, k.w2]); B.setze('handV', [k.ex, k.ey, 0]); B.setze('stab', [k.ex, k.ey, -3 + a - z.b * 5]); B.setze('wirbel', [0, -152, z.t * 90]);
      const hx = 84 + (z.weh ? -10 : 0), hy = -172 - z.b * 24 + a * 4, h = zweiKnochen(24, -136, hx, hy, 44, 46, 1); B.setze('armHo', [24, -136, h.w1]); B.setze('armHu', [h.kx, h.ky, h.w2]); B.setze('handH', [h.ex, h.ey, 14 + a * 6]); B.setze('nebelball', [h.ex + 4, h.ey - 52 + a * 3, z.t * 60, 1 + z.b * 0.8]);
      B.an('augen', !z.weh); B.an('augenWeh', z.weh); B.an('mundAuf', z.b > 0.3 || z.weh || weg); B.an('mundZu', !(z.b > 0.3 || z.weh || weg));
      // Der Hut sitzt auf dem Kopf; beim Verpuffen fällt er als Letztes zu Boden
      const w = kopf[2] / G, c = Math.cos(ganz[2] / G), s = Math.sin(ganz[2] / G), ux = kopf[0] + 16 * Math.sin(w), uy = kopf[1] - 16 * Math.cos(w);
      let hut = [ganz[0] + (ux * c - uy * s) * ganz[3], ganz[1] + (ux * s + uy * c) * ganz[4], kopf[2] + ganz[2]];
      if (T > 0.55) { const p = klemm((T - 0.6) / 1.1); hut = [Math.sin(p * 9) * 26 * (1 - p), lerp(-205, 0, p * p), Math.sin(p * 9 + 1) * 24 * (1 - p)]; }
      B.setze('hut', hut);
      B.an('puffs', weg); PUFFS.forEach(([x, y], i) => { const p = klemm((T - 0.45 - i * 0.03) / 1.3); B.setze('puff' + i, [x * (0.4 + p), y - p * 60, p * 40, p > 0 ? 0.3 + Math.sqrt(p) * 0.9 : 0.01]); B.deck('puff' + i, p > 0 ? 1 - p ** 3 : 0); });
      schall(z, B, -90, -190);
    },
  };

  /* ---------- Vorax ---------- */
  const KROETE = { l: '#cde06a', m: '#8aa832', s: '#56721f', d: '#354a16' }, KBAUCH = { l: '#fff8d0', m: '#f0e2a0', s: '#c0a45c' }, SACK = { l: '#d8a868', m: '#a8703a', s: '#6c4222' };
  BOSS.vorax = {
    dauer: 3.6,
    html() {
      const muenze = (x, y, w = 0) => `<g transform="translate(${x},${y}) rotate(${w})">${teil(kreis(0, 0, 12, 8), '#ffcf3a', [[form([[2, -10], [16, -8], [16, 10], [-2, 10]]), '#d8902a'], [kreis(-4, -2, 3, 2), '#fff']], 5)}</g>`;
      const bein = P([[-6, 0], [-50, 4], [-66, -24], [-54, -66], [-22, -84], [10, -60], [16, -20]], KROETE, [[-10, -90], [20, -70], [24, 8], [-60, 10], [-14, -20]], [[-54, -46], [-40, -66], [-26, -72], [-38, -52]]) + P([[14, 4, 1], [6, -12], [-26, -16], [-58, -12], [-84, -10, 1], [-72, -2], [-92, 8, 1], [-66, 8], [-62, 14, 1], [-40, 8], [0, 8]], KROETE, [[-90, 2], [0, -2], [20, 14], [-90, 18]]);
      const auge = (n) => P([[-36, 20], [-38, -8], [-20, -34], [10, -36], [32, -16], [34, 18], [0, 30]], KROETE, [[8, -40], [40, -24], [40, 34], [4, 34], [16, 0]], [[-30, -6], [-16, -26], [0, -30], [-12, -16], [-22, 2]]) + g('auf' + n, `<ellipse cx="-6" cy="-3" rx="23" ry="22" fill="${OL}"/><ellipse cx="-6" cy="-2.5" rx="20" ry="19" fill="#ffe66a"/><path d="${form([[-26, 4], [-6, 8], [14, 4], [10, 14], [-6, 18], [-20, 14]])}" fill="#f0a030"/><ellipse cx="-11" cy="-2" rx="11" ry="5.5" fill="${OL}"/><circle cx="-15" cy="-5" r="2.8" fill="#fff"/>` + teil(form([[-30, -8, 1], [-24, -24], [-4, -30], [14, -22], [20, -4, 1], [-4, -10]]), KROETE.m, [[form([[-34, -8], [-4, -16], [24, -6], [24, 0], [-34, 0]]), KROETE.s]], 5)) + g('weh' + n, `<g transform="translate(-6,-2)${n === 'V' ? '' : ' scale(-1,1)'}">${kringel(0, 0, 15)}</g>`);
      return schatten(150) + g('muenzen', muenze(-150, -6) + muenze(-128, -8, 10) + muenze(-139, -18) + muenze(140, -6, -8) + muenze(160, -10)) + `<g data-b="ganz">` + g('beinH', bein) + g('beinV', bein) +
        g('leib', P([[-94, -10], [-118, -56], [-108, -118], [-66, -164], [0, -178], [70, -162], [114, -112], [120, -52], [92, -8], [0, 4]], KROETE, [[50, -180], [140, -140], [140, 10], [10, 14], [70, -40], [84, -110]], [[-98, -90], [-80, -130], [-46, -156], [-10, -164], [-50, -138], [-78, -100]], 9) + [[84, -96, 9], [96, -66, 6], [66, -138, 7], [-102, -78, 5], [30, -164, 6]].map(([x, y, r]) => teil(kreis(x, y, r), KROETE.l, [[kreis(x + r * 0.5, y + r * 0.5, r * 0.8), KROETE.s]], 4)).join('') + P([[-84, -14], [-92, -50], [-60, -74], [0, -80], [62, -72], [84, -46], [72, -12], [0, 0]], KBAUCH, [[20, -84], [96, -70], [96, 6], [0, 6], [54, -24]], null, 6) + g('s1', pflaster(74, -118, 40)) + g('s2', pflaster(-88, -112, -66)) + g('s3', pflaster(44, -30, -14)) + g('bauchweh', linie('M-20,-40 q8,-14 18,-2 q10,12 20,-2 M30,-56 q6,-10 14,-2', 5, KBAUCH.s))) +
        g('maul', teil(form([[-96, -116, 1], [-50, -104], [0, -100], [52, -104], [98, -118, 1], [82, -76], [40, -52], [0, -46], [-46, -52], [-82, -78]]), '#4a0f1c', [[form([[-70, -76], [0, -84], [70, -78], [50, -40], [-50, -40]]), '#8e2434']], 8) + g('zunge', P([[-14, -10], [16, -12], [20, 12], [6, 34], [-24, 48], [-46, 36], [-38, 22], [-16, 14]], { l: '#ffb4c4', m: '#ee6e8c', s: '#b03a5e' }, [[-50, 30], [-20, 30], [8, 14], [10, -14], [28, -14], [20, 40], [-30, 56]], [[-8, -4], [0, -6], [2, 8], [-6, 14]]) + muenze(-30, 30, -10)) + [[-84, -112], [-58, -106], [56, -106], [82, -112]].map(([x, y]) => `<path d="M${x - 8},${y - 1} L${x + 8},${y - 1} L${x},${y + 16}Z" fill="#fff6d8" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>`).join('')) + g('maulZu', linie('M-94,-112 Q-60,-86 -30,-96 Q0,-106 30,-94 Q60,-84 96,-114', 8)) +
        g('sack', muenze(-14, -52, -10) + muenze(12, -54, 14) + muenze(0, -60) + P([[-52, 0], [-58, -28], [-34, -46], [0, -50], [34, -46], [58, -28], [52, 0], [0, 6]], SACK, [[14, -56], [66, -40], [66, 10], [0, 12], [34, -14]], [[-46, -22], [-32, -38], [-14, -42], [-30, -24], [-38, -8]]) + linie('M-32,-42 Q0,-30 34,-42', 5, '#ffcf3a')) +
        g('armV', P([[-16, -8], [14, -12], [22, 14], [10, 36], [-14, 36], [-22, 12]], KROETE, [[4, -16], [28, -10], [28, 42], [0, 42]]) + P([[-20, 32], [2, 26], [24, 36], [28, 50, 1], [16, 48], [12, 58, 1], [0, 50], [-12, 58, 1], [-20, 46]], KROETE, [[-24, 44], [32, 42], [20, 64], [-20, 64]])) + g('armH', P([[-16, -8], [14, -12], [22, 14], [10, 36], [-14, 36], [-22, 12]], KROETE, [[-4, -16], [28, -10], [28, 42], [-8, 42]]) + P([[-20, 32], [2, 26], [24, 36], [28, 50, 1], [16, 48], [12, 58, 1], [0, 50], [-12, 58, 1], [-20, 46]], KROETE, [[-24, 40], [32, 38], [20, 64], [-20, 64]])) +
        g('augeH', auge('H')) + g('augeV', auge('V')) + g('krone', teil(eckig([[-28, 6], [-34, -30], [-16, -14], [0, -40], [16, -14], [34, -30], [28, 6]]), GOLD.m, [[eckig([[4, -50], [44, -40], [44, 12], [2, 12]]), GOLD.s], [eckig([[-24, 0], [-28, -20], [-18, -8], [-18, 0]]), GOLD.l]], 7) + S.stein(0, -6, 8, '#ff5a5a', '#a01c2c') + [[-34, -31], [0, -42], [34, -31]].map(([x, y]) => teil(kreis(x, y, 5), GOLD.l, [], 4)).join('')) + `</g>` + druck;
    },
    bild(z, B) {
      const T = z.v * this.dauer, satt = z.v > 0, a = Math.sin(z.t * 1.8), blaeh = satt ? weich(T / 0.6) : 0;
      // Abgang: Bauch bläht sich, dann hüpft die Kröte mit Bauchweh davon
      let x = z.x, y = z.y, q = z.q * (1 + a * 0.012);
      if (T > 1.1) { const h = (T - 1.1) / 0.62, n = Math.floor(h), u = h - n; x += (n + u) * 170; y -= Math.sin(u * Math.PI) * 90; q *= u < 0.15 || u > 0.9 ? 0.86 : 1.05; }
      B.setze('ganz', [x, y, z.r * 0.5 + (T > 1.1 ? 5 : 0), 1.17 / Math.sqrt(q), 1.17 * q]); B.setze('schatten', [x, 0, 0, 1 + y * 0.002]);
      B.setze('leib', [0, 0, 0, 1 + blaeh * 0.12, 1 + blaeh * 0.05]);
      const auf = satt ? 0 : 0.86 + a * 0.05 + z.b * 0.5; B.an('maul', !satt); B.an('maulZu', satt); B.an('bauchweh', satt); B.an('sack', !satt);
      B.setze('maul', [0, -100 * (1 - auf), 0, 1, auf]); B.setze('zunge', [-4, -72, a * 5 + z.b * 14, 1, (1 + z.b * 0.3) / auf]);
      B.setze('beinV', [-74, -2, 0]); B.setze('beinH', [78, -2, 0, -1, 1]); B.setze('sack', [0, 0, a]);
      B.setze('armV', [-76, -72, satt ? -34 : -26 + a * 3 - z.b * 24]); B.setze('armH', [78, -72, satt ? 36 : 28 - a * 3 + z.b * 24, -1, 1]);
      B.setze('augeV', [-48, -172 - z.b * 6 - blaeh * 6, -4]); B.setze('augeH', [46, -174 - z.b * 6 - blaeh * 6, 4]); ['V', 'H'].forEach((n) => { B.an('auf' + n, !z.weh && !satt); B.an('weh' + n, z.weh || satt); });
      B.setze('krone', [0, -178 - blaeh * 8 - (z.weh ? 14 : 0) - z.b * 8, -9 + a * 2 + (z.weh ? 12 : 0)]);
      schall(z, B, -130, -90);
    },
  };

  /* ---------- Irrwisch ---------- */
  const DSCH = { l: '#a4fff0', m: '#2cc0b4', s: '#157a84', d: '#0c4a58' };
  const LICHT = [['#ffe14a', '#f09a1a'], ['#6fe0ff', '#2a84d8'], ['#ff9ae0', '#c83a9c'], ['#6fe0ff', '#2a84d8'], ['#ffe14a', '#f09a1a'], ['#ff9ae0', '#c83a9c'], ['#b4ff7a', '#4aa83a']];
  BOSS.irrwisch = {
    dauer: 3.2,
    html() {
      const irr = LICHT.map(([f, d], i) => g('irr' + i, `<circle class="rune" r="25" fill="${f}" opacity=".35"/>` + teil(form([[0, -26, 1], [10, -10], [14, 4], [6, 15], [-6, 15], [-14, 4], [-8, -10]]), f, [[form([[2, -30], [20, -10], [20, 20], [-2, 20], [6, 4]]), d], [kreis(-3, 5, 5), '#fff']], 5)));
      const ober = P([[-17, -6], [16, -8], [20, 16], [12, 44], [-12, 44], [-20, 16]], DSCH, [[2, -12], [26, -12], [26, 50], [2, 50]], [[-14, 2], [-6, 0], [-8, 26], [-14, 22]]);
      const kopf = g('flamme', P([[-34, 4], [-46, -22], [-36, -54, 1], [-24, -36], [-20, -78, 1], [0, -50], [14, -92, 1], [24, -52], [46, -68, 1], [42, -28], [50, -14, 1], [34, 4]], { l: '#fff3a0', m: '#ffa62e', s: '#e8542a' }, [[14, -96], [60, -80], [60, 10], [10, 10], [22, -30]], [[-26, -8], [-22, -34], [-6, -40], [6, -56], [10, -28], [0, -8]])) +
        P([[22, 6, 1], [46, -16], [62, -26, 1], [54, 2], [30, 22]], DSCH, [[30, 10], [60, -24], [60, 20], [30, 26]], null, 6) + P([[-34, 4], [-34, -16], [-14, -30], [16, -28], [34, -10], [30, 18], [12, 36], [-10, 38], [-28, 24]], DSCH, [[8, -34], [44, -20], [40, 40], [0, 44], [16, 14]], [[-28, -4], [-18, -20], [-4, -24], [-14, -10], [-22, 6]]) + teil(kreis(34, 24, 6), GOLD.m, [], 5) +
        g('augen', [[-20, 7], [4, 8.5]].map(([x, r]) => `<ellipse cx="${x}" cy="-2" rx="${r + 2}" ry="${r + 4}" fill="${OL}"/><ellipse cx="${x}" cy="-1.5" rx="${r}" ry="${r + 2}" fill="#fff6b0"/><circle cx="${x - 2.5}" cy="0" r="4" fill="${OL}"/>`).join('') + linie('M-32,-16 L-14,-12 M-4,-14 Q8,-24 18,-18', 5.5)) + g('augenWeh', kringel(-21, -1, 9) + `<g transform="translate(6,-1) scale(-1,1)">${kringel(0, 0, 9)}</g>`) +
        g('mundZu', `<path d="M-26,14 Q-8,24 14,10 Q8,28 -8,28 Q-22,26 -26,14Z" fill="#fff" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>` + linie('M-16,19 L-15,25 M-5,20 L-5,27 M5,17 L5,24', 2)) + g('mundAuf', `<path d="M-26,12 Q-6,8 14,10 Q14,36 -6,36 Q-24,34 -26,12Z" fill="#4a1030" stroke="${OL}" stroke-width="4"/>`) + P([[-14, 34, 1], [0, 34, 1], [-4, 50], [-16, 62, 1]], { l: '#fff3a0', m: '#ffa62e', s: '#e8542a' }, null, null, 5);
      return schatten(75) + irr.slice(0, 3).join('') + `<g data-b="ganz">` + g('schweif', '') +
        g('leib', P([[-58, -196], [-28, -210], [0, -204], [30, -210], [60, -196], [54, -160], [38, -124], [0, -114], [-38, -124], [-54, -160]], DSCH, [[14, -220], [80, -210], [70, -110], [0, -106], [30, -150]], [[-50, -186], [-28, -200], [-10, -196], [-30, -182], [-44, -160]]) + linie('M-28,-140 L-4,-136 L22,-142 M-3,-150 L-4,-124', 3, DSCH.s) + teil(form([[-42, -132], [0, -122], [42, -132], [40, -112], [0, -102], [-40, -112]]), GOLD.m, [[eckig([[6, -140], [50, -140], [50, -96], [0, -96]]), GOLD.s]], 6) + S.stein(0, -114, 13, '#ff5a7a', '#a81c44') + g('s1', pflaster(-30, -176, -40, 0.9)) + g('s2', pflaster(30, -170, 36, 0.9)) + g('s3', linie('M-6,-190 L4,-178 L-6,-168', 4.5))) +
        g('oberH', ober) + g('oberV', ober) + g('unterH', '') + g('unterV', '') + g('kopf', kopf) + `</g>` + irr.slice(3).join('') + g('puffs', PUFFS.map(([x, y, r], i) => g('puff' + i, puff(r * 0.9, '#c8fff4', '#6fc8c4'))).join('')) + druck;
    },
    // Unterarm vom Ellbogen zur Hand: Armreif und Faust gehören dazu
    unterarm(a, b, vorn) {
      const w = Math.atan2(b[1] - a[1], b[0] - a[0]) * G, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return `<g transform="${lage([a[0], a[1], w])}">${P([[-12, 0], [-4, -16], [14, -17], [l - 10, -11], [l - 6, 0], [l - 10, 11], [10, 16], [-6, 14]], DSCH, [[-14, 5], [l, 3], [l, 20], [-14, 20]])}${teil(eckig([[l - 24, -13], [l - 11, -12], [l - 11, 12], [l - 24, 13]]), GOLD.m, [[eckig([[l - 26, 2], [l - 8, 2], [l - 8, 16], [l - 26, 16]]), GOLD.s]], 5)}${P([[l - 12, -8], [l, -14], [l + 14, -8], [l + 16, 5], [l + 4, 13], [l - 10, 9]], DSCH, [[l - 14, 4], [l + 20, 2], [l + 14, 18], [l - 12, 18]], null, 6)}${vorn ? linie(`M${l + 4},-10 L${l + 13},-9 M${l + 4},-3 L${l + 15},-2 M${l + 4},4 L${l + 13},5`, 2.4) : ''}</g>`;
    },
    bild(z, B) {
      const T = z.v * this.dauer, aus = z.v > 0, a = Math.sin(z.t * 1.9), zu = aus ? 1 - weich((T - 1.75) / 0.4) : 1;
      B.setze('ganz', [z.x, z.y - 6 + a * 7, z.r * 0.7 + a, Math.max(0.01, zu * 0.92) / Math.sqrt(z.q), Math.max(0.01, zu * 0.92) * z.q]); B.setze('leib', [0, 0, 0]);
      // Rauchschweif schlängelt sich zum Boden
      const li = [], re = []; for (let i = 0; i <= 7; i++) { const u = i / 7, w = lerp(38, 5, u ** 0.8), x = Math.sin(u * 5.2 + z.t * 2.2) * 26 * u + u * 14, y = lerp(-112, -4, u); li.push([x - w, y]); re.push([x + w, y]); }
      const d = form([...li, [li[7][0] + 5, 6, 1], ...[...re].reverse()]);
      B.html('schweif', `<path d="${d}" fill="${OL}" stroke="${OL}" stroke-width="8" stroke-linejoin="round"/><path d="${d}" fill="${DSCH.m}"/><path d="${form([...li.map((p, i) => [lerp(p[0], re[i][0], 0.62), p[1]]), ...[...re].reverse()])}" fill="${DSCH.s}"/>` + linie(form(li.slice(1, 6).map((p, i) => [lerp(p[0], re[i + 1][0], 0.18), p[1]]), false), 5, DSCH.l));
      // Verschränkte Arme, beim Gebrüll oder Treffer ausgebreitet
      const o = weich(z.b * 1.4) || (z.weh ? 0.55 : 0), eV = [lerp(-62, -92, o), lerp(-148, -170, o)], eH = [lerp(64, 94, o), lerp(-150, -172, o)], hV = [lerp(28, -120, o), lerp(-164, -212, o)], hH = [lerp(-30, 122, o), lerp(-150, -214, o)];
      const richt = (s, e) => [s[0], s[1], Math.atan2(e[1] - s[1], e[0] - s[0]) * G - 90, 1, Math.hypot(e[0] - s[0], e[1] - s[1]) / 42];
      B.setze('oberV', richt([-56, -188], eV)); B.setze('oberH', richt([58, -188], eH)); B.html('unterH', this.unterarm(eH, hH, true)); B.html('unterV', this.unterarm(eV, hV, true));
      B.setze('kopf', [-4, -238 + a * 1.5, a * 2 + (z.weh ? 14 : 0) - z.b * 5]); B.setze('flamme', [0, 0, a * 3, 1 + Math.sin(z.t * 9) * 0.03, 1 + Math.sin(z.t * 11) * 0.06 + z.b * 0.25]);
      B.an('augen', !z.weh); B.an('augenWeh', z.weh); B.an('mundAuf', z.b > 0.3 || z.weh || aus); B.an('mundZu', !(z.b > 0.3 || z.weh || aus));
      const R = [[-138, -230], [-146, -120], [-112, -40], [128, -250], [150, -140], [118, -46], [-80, -286]];
      LICHT.forEach((_, i) => { const p = z.t * 1.3 + i * 1.7, k = aus ? 1 - weich((T - 0.15 - i * 0.2) / 0.16) : 1; B.setze('irr' + i, [R[i][0] + Math.sin(p) * 12 + z.x * 0.3, R[i][1] + Math.cos(p * 1.3) * 11, Math.sin(p) * 10, Math.max(0.01, k * (1 + Math.sin(p * 2) * 0.08 + z.b * 0.4))]); });
      B.an('puffs', aus && T > 1.6); PUFFS.forEach(([x, y], i) => { const p = klemm((T - 1.7 - i * 0.03) / 1.2); B.setze('puff' + i, [x * (0.4 + p), y - 20 - p * 90, p * 40, p > 0 ? 0.3 + Math.sqrt(p) * 0.9 : 0.01]); B.deck('puff' + i, p > 0 ? 1 - p ** 3 : 0); }); B.deck('schatten', zu);
      schall(z, B, -100, -220);
    },
  };

  /* ---------- Anzeige ---------- */
  const NULL = { x: 0, y: 0, r: 0, q: 1, b: 0 };
  const zustand = () => ({ ...NULL, t: 0.4, weh: false, s: 0, v: 0 });
  const ZEIGT = (z, B) => { [1, 2, 3].forEach((i) => B.an('s' + i, z.s >= i)); };

  HK.grafik.bossListe = BOSS;
  HK.grafik.boss = function (key, klasse) {
    const k = BOSS[key] ? key : 'bruellgrimm', z = zustand(), attr = {}, inhalt = {};
    const a = (n) => (attr[n] = attr[n] || {});
    const B = { setze: (n, l) => (a(n).tr = lage(l)), deck: (n, o) => (a(n).op = o), an: (n, x) => (a(n).an = !!x), html: (n, h) => (inhalt[n] = h) };
    BOSS[k].bild(z, B, 0); ZEIGT(z, B);
    const html = BOSS[k].html().replace(/data-b="(\w+)"([^>]*>)/g, (m, n, rest) => { const q = attr[n] || {}; return `data-b="${n}"${q.tr ? ` transform="${q.tr}"` : ''}${q.op !== undefined ? ` opacity="${q.op}"` : ''}${q.an === false ? ' style="display:none"' : ''}${rest}${inhalt[n] || ''}`; });
    return `<svg class="boss-svg ${klasse || ''}" data-key="${k}" viewBox="-200 -310 400 322" xmlns="http://www.w3.org/2000/svg">${html}</svg>`;
  };

  const daten = new WeakMap();
  HK.grafik.belebeBoss = function (svg) {
    if (daten.has(svg)) return daten.get(svg);
    const boss = BOSS[svg.dataset.key], z = zustand(), lauf = S.ablauf(z);
    if (boss.start) boss.start(svg, z);
    const E = {}; svg.querySelectorAll('[data-b]').forEach((e) => (E[e.dataset.b] = e));
    const B = {
      setze: (n, l) => { const e = E[n]; if (!e) return; const s = lage(l); if (e._l !== s) { e._l = s; e.setAttribute('transform', s); } }, deck: (n, o) => E[n] && E[n].setAttribute('opacity', f1(o * 100) / 100),
      an: (n, x) => { if (E[n]) E[n].style.display = x ? '' : 'none'; }, html: (n, h) => { E[n]._live = true; E[n].innerHTML = h; },
    };
    let wehZeit = 0, hell = 0, warHell = false, tot = null;
    const api = {
      svg, get besiegt() { return !!tot; },
      aktiv: () => lauf.an || wehZeit > 0 || hell > 0 || (tot && z.v < 1),
      bild(dt) {
        lauf.weiter(dt); z.t += dt;
        wehZeit -= dt; hell -= dt; z.weh = wehZeit > 0;
        if (tot) { z.v = Math.min(1, z.v + dt / boss.dauer); }
        const grell = hell > 0; if (grell !== warHell) { warHell = grell; svg.style.filter = grell ? 'brightness(2.2) saturate(.4)' : ''; }
        boss.bild(z, B, dt); ZEIGT(z, B);
        if (tot && z.v >= 1 && tot.r) { tot.r(); tot.r = null; }
      },
      schaden(s) { z.s = s; },
      treffer(gross) {
        if (tot) return; wehZeit = gross ? 0.75 : 0.3; hell = 0.07;
        if (z.figur) z.figur.lauf.spiele([[0.08, z.figur.H.weh, 'aus'], [0.5, z.figur.H.ruhe, 'weich']]);
        lauf.spiele([[0.09, { x: gross ? 40 : 20, r: gross ? 13 : 7, q: 0.94, b: 0 }, 'aus'], [0.65, NULL, 'feder']]);
      },
      bruellen() {
        if (tot) return Promise.resolve();
        if (z.figur) z.figur.lauf.spiele([[0.35, z.figur.H.droh, 'aus'], [0.9, z.figur.H.droh, 'gerade'], [0.5, z.figur.H.ruhe, 'weich']]);
        return lauf.spiele([[0.35, { x: 14, r: 5, q: 0.95, b: 0 }, 'weich'], [0.14, { x: -14, r: -4, q: 1.05, b: 1 }, 'aus'], [0.8, { x: -12, r: -3, q: 1.03, b: 1 }, 'gerade'], [0.5, NULL, 'weich']]);
      },
      besiegen() {
        if (tot) return Promise.resolve();
        hell = 0.12; tot = {}; Object.assign(z, NULL);
        return new Promise((r) => { tot.r = r; setTimeout(r, boss.dauer * 1000 / uhr.tempo + 1200); });
      },
    };
    if (z.figur) { const f = z.figur; const b0 = api.bild; api.bild = (dt) => { f.lauf.weiter(dt); b0(dt); }; }
    api.bild(0); uhr.dazu(api); daten.set(svg, api);
    return api;
  };
})();
