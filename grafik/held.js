/* Heldenklasse – Ritter als Puppe aus Ebenen.
   Koordinaten: Ursprung (0,0) zwischen den Füßen, y nach oben negativ.
   Jeder Platz (Kopf, Brust, Beine, Füße, Hände, Begleiter) hat Stufe -1 (nichts) bis 5.
   Die Stufen folgen festen Regeln: Material -> Umriss -> Details -> Effekte (nur Stufe 5).
   Diese Datei kann später durch gezeichnete Grafiken ersetzt werden, solange
   HK.grafik.held(), HK.grafik.schwert() und HK.grafik.itemVorschau() erhalten bleiben. */
(function () {
  const HK = (window.HK = window.HK || {});
  HK.grafik = HK.grafik || {};
  const OL = '#1b1b22';

  // Materialien in steigender Stufe
  const MAT = [
    { m: '#8b5a33', d: '#6b4426', l: '#b07a4c', t: '#3b2a1a', g: '#c9853a' }, // 0 Leder
    { m: '#8a8f9b', d: '#666c78', l: '#b4b9c3', t: '#4f5360', g: '#9aa1ad' }, // 1 Eisen
    { m: '#c9d3e1', d: '#97a3b6', l: '#eef3f9', t: '#2f55a8', g: '#5fc6ff' }, // 2 Stahl
    { m: '#e0b23c', d: '#b38a1c', l: '#f7dc7f', t: '#7a2a8c', g: '#c04ce0' }, // 3 Gold
    { m: '#86d8f2', d: '#4fa3cc', l: '#dcf8ff', t: '#5a3aa8', g: '#f07cff' }, // 4 Kristall
    { m: '#3d3378', d: '#251d52', l: '#7a6cd0', t: '#ffcf5a', g: '#9ff3ff' }, // 5 Sternenmetall
  ];
  const BASIS = { m: '#d8c9a3', d: '#b3a079', l: '#efe4c8', t: '#6b4426', g: '#b08a3e' };
  const HAUT = [
    { m: '#f1c7a5', d: '#d6a47f' },
    { m: '#d9a073', d: '#b98055' },
    { m: '#9a6440', d: '#7a4a2c' },
  ];
  const HAAR = ['#4a3020', '#b8612a', '#e2c15a', '#1e1c24'];
  HK.grafik.HAUT = HAUT;
  HK.grafik.HAAR = HAAR;

  const mat = (t) => (t < 0 ? BASIS : MAT[t]);

  function glied(d, farbe, w) {
    return (
      `<path d="${d}" fill="none" stroke="${OL}" stroke-width="${w + 6}" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
    );
  }
  const kreis = (x, y, r, f, cls = 'o') => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;

  /* ---------- Umhang (gehört zur Brust) ---------- */
  function umhang(t) {
    const i = t + 1; // 0..6
    const farbe = ['#7a4a30', '#a33a2e', '#a33a2e', '#2f55a8', '#6a2a8c', '#2f7fb8', '#1f1848'][i];
    const dunkel = ['#5a3420', '#7a2820', '#7a2820', '#203d7e', '#4a1a66', '#1f5a88', '#120e30'][i];
    const L = [0.55, 0.7, 0.8, 0.95, 1.05, 1.12, 1.22][i] * 168;
    const W = [0.8, 0.88, 0.95, 1.05, 1.12, 1.2, 1.32][i];
    const y0 = -194, yb = y0 + L, dx = -8;
    const X = (x) => (x + dx).toFixed(1);
    const unten = `Q${X(-40 * W)},${yb - 12} ${X(-22 * W)},${yb - 2} Q${X(-4 * W)},${yb - 14} ${X(14 * W)},${yb - 2} Q${X(32 * W)},${yb - 14} ${X(50 * W)},${yb}`;
    let s = `<g class="umhang">`;
    s += `<path class="o" d="M${X(-30)},${y0} C${X(-46 * W)},${y0 + L * 0.35} ${X(-56 * W)},${y0 + L * 0.7} ${X(-62 * W)},${yb} ${unten} C${X(46 * W)},${y0 + L * 0.6} ${X(40)},${y0 + L * 0.3} ${X(28)},${y0} Z" fill="${farbe}"/>`;
    s += `<path d="M${X(-26)},${y0 + 10} C${X(-40 * W)},${y0 + L * 0.4} ${X(-48 * W)},${y0 + L * 0.7} ${X(-52 * W)},${yb - 8} Q${X(-44 * W)},${yb - 12} ${X(-36 * W)},${yb - 8} C${X(-34 * W)},${y0 + L * 0.6} ${X(-26)},${y0 + L * 0.35} ${X(-16)},${y0 + 10} Z" fill="${dunkel}"/>`;
    if (i >= 3) {
      const saum = i === 6 ? '#ffcf5a' : i === 5 ? '#dcf8ff' : '#e0b23c';
      s += `<path d="M${X(-62 * W)},${yb} ${unten}" fill="none" stroke="${saum}" stroke-width="${i >= 5 ? 4 : 3}"/>`;
    }
    if (i === 6) {
      // Sternenumhang: Sterne und rauchiger Saum
      for (let k = 0; k < 7; k++) {
        const sx = -40 + k * 13 + (k % 2) * 4, sy = y0 + 40 + ((k * 37) % (L - 60));
        s += `<circle class="funkeln" cx="${X(sx * W * 0.8)}" cy="${sy}" r="${1.4 + (k % 3) * 0.5}" fill="#dfe6ff" style="animation-delay:${k * 0.4}s"/>`;
      }
      s += `<g class="rauch"><ellipse cx="${X(-44 * W)}" cy="${yb + 4}" rx="16" ry="6" fill="#3d3378" opacity=".55"/><ellipse cx="${X(-6 * W)}" cy="${yb + 6}" rx="18" ry="6" fill="#3d3378" opacity=".45"/><ellipse cx="${X(34 * W)}" cy="${yb + 4}" rx="16" ry="5" fill="#3d3378" opacity=".5"/></g>`;
    }
    return s + `</g>`;
  }

  /* ---------- Beine ---------- */
  // Platte entlang eines Beinabschnitts (von x1,y1 nach x2,y2), Breite w1 -> w2
  function quad(x1, y1, x2, y2, w1, w2, f, cls = 'o') {
    const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), px = -dy / l, py = dx / l;
    const P = (x, y, w, sg) => `${(x + px * w * sg).toFixed(1)},${(y + py * w * sg).toFixed(1)}`;
    return `<path class="${cls}" d="M${P(x1, y1, w1, 1)} L${P(x2, y2, w2, 1)} L${P(x2, y2, w2, -1)} L${P(x1, y1, w1, -1)} Z" fill="${f}"/>`;
  }
  function beine(t) {
    const c = t < 0 ? { m: '#5b4a3a', d: '#463829', l: '#6f5c49' } : mat(t);
    // Hose bzw. Grundbein
    const hose = t <= 0 ? (t < 0 ? '#5b4a3a' : '#7a5232') : '#4a4048';
    let s = glied('M13,-112 L22,-62 L32,-18', t < 0 ? '#4c3d30' : t === 0 ? '#5f3f26' : '#3a3238', 14);
    s += glied('M-13,-112 L-24,-60 L-36,-18', hose, 15);
    if (t < 0) return s;
    // vorderes Bein: Oberschenkel (-13,-112)->(-24,-60), Schienbein (-24,-60)->(-36,-18)
    // hinteres Bein: (13,-112)->(22,-62), (22,-62)->(32,-18)
    if (t === 0) {
      // Lederhose mit Kniestück und gekreuzten Wickelbändern
      s += `<ellipse class="o" cx="-24" cy="-62" rx="9" ry="8" fill="${c.d}" style="stroke-width:2.5"/>`;
      s += `<ellipse cx="-24" cy="-62" rx="6" ry="5" fill="none" stroke="#e8d4a8" stroke-width="1.4" stroke-dasharray="2.5 2"/>`;
      for (let i = 0; i < 3; i++) {
        const y = -50 + i * 10, x = -27 - i * 3;
        s += `<path d="M${x - 7},${y - 3} L${x + 6},${y + 5} M${x + 6},${y - 3} L${x - 7},${y + 5}" stroke="#d9c49a" stroke-width="2.4" stroke-linecap="round"/>`;
      }
      s += `<path d="M18,-44 L28,-40 M20,-34 L30,-30" stroke="#c9b48a" stroke-width="2.4" stroke-linecap="round"/>`;
      return s;
    }
    // ab Eisen: Beinschienen
    s += quad(22, -62, 32, -20, 7, 6.5, c.d);
    s += quad(-24, -60, -36, -20, 8.5, 7.5, c.m);
    if (t >= 2) {
      // Oberschenkelplatten
      s += quad(13, -108, 22, -66, 8, 7, c.d);
      s += quad(-13, -108, -24, -64, 9.5, 8.5, c.m);
      s += `<path d="M-14,-104 L-23,-68" stroke="${c.l}" stroke-width="2.5" opacity=".8"/>`;
    }
    // Grat auf dem Schienbein
    s += `<path d="M-25,-54 L-35,-22" stroke="${t >= 3 ? c.t : c.l}" stroke-width="${t >= 3 ? 3 : 2.2}" ${t === 5 ? 'class="rune"' : ''}/>`;
    if (t === 1) s += kreis(-30, -40, 1.6, c.l, '') + kreis(-34, -27, 1.6, c.l, '') + kreis(-26, -52, 1.6, c.l, '');
    if (t >= 3) s += `<path d="M-15,-98 q-6,6 -2,12 M-18,-86 q-6,6 -2,12" fill="none" stroke="${c.t}" stroke-width="2"/>`;
    if (t === 4) {
      // Kristallsplitter am Schienbein
      s += `<path class="o" d="M-34,-42 L-48,-48 L-36,-34 Z M-37,-30 L-50,-32 L-38,-24 Z" fill="${c.l}"/>`;
    }
    // Kniekacheln, ab Stahl mit seitlichem Fächer
    const r = 7 + t * 1.1;
    if (t >= 2) {
      s += `<path class="o" d="M-24,-62 L${-24 - r - 6 - t},${-62 - r * 0.6} Q${-24 - r - 9 - t},-58 ${-24 - r - 6 - t},${-54 + r * 0.4} Z" fill="${c.d}"/>`;
    }
    s += `<ellipse class="o" cx="22" cy="-62" rx="${r * 0.8}" ry="${r * 0.75}" fill="${c.l}"/>`;
    s += `<ellipse class="o" cx="-24" cy="-60" rx="${r}" ry="${r * 0.85}" fill="${c.l}"/>`;
    if (t >= 2 && t < 5) s += kreis(-24, -60, 2.6 + t * 0.4, t >= 3 ? c.g : c.t, t === 4 ? 'o rune' : 'o');
    if (t === 5) s += `<path class="o rune" d="M-24,-68 L-21.5,-62.5 L-15.5,-62 L-20,-58 L-18.5,-52 L-24,-55 L-29.5,-52 L-28,-58 L-32.5,-62 L-26.5,-62.5 Z" fill="${c.t}"/>`;
    if (t >= 4) {
      // Kniedorn
      s += `<path class="o" d="M${-24 - r * 0.6},-64 L${-24 - r - 12},-74 L${-24 - r * 0.6},-54 Z" fill="${t === 5 ? c.t : c.l}"/>`;
      s += `<path class="o" d="M${22 + r * 0.5},-66 L${22 + r * 0.8 + 9},-74 L${22 + r * 0.5},-58 Z" fill="${c.d}"/>`;
    }
    return s;
  }

  /* ---------- Füße ---------- */
  function stiefel(t) {
    if (t < 0) {
      return (
        `<path class="o" d="M24,-2 L25,-17 L40,-17 L50,-7 L53,-2 Z" fill="#3b2a1a"/>` +
        `<path class="o" d="M-46,-2 L-45,-17 L-29,-18 L-19,-7 L-15,-2 Z" fill="#4a3424"/>`
      );
    }
    const c = mat(t);
    const h = 26 + t * 1.5;
    const flare = t * 1.2;
    const fuss = (x, gross) => {
      const k = gross ? 1 : 0.92;
      const a = x - 10 * k, b = x + 7 * k;
      let s = `<path class="o" d="M${a},-2 L${a + 1},${-h} L${b},${-h} L${b + 2},-14 L${b + 13 * k},-7 L${b + 15 * k},-2 Z" fill="${gross ? c.m : c.d}"/>`;
      s += `<path d="M${a},-2 L${b + 15 * k},-2 L${b + 14 * k},-6 L${a},-6 Z" fill="${OL}" opacity=".55"/>`;
      // Stulpe wird mit jeder Stufe ausladender
      s += `<path class="o" d="M${a - 1 - flare},${-h - 4 - flare} L${b + 1 + flare},${-h - 4 - flare} L${b + 1},${-h + 4} L${a},${-h + 4} Z" fill="${t >= 2 ? c.t : c.l}"/>`;
      if (t === 0) s += `<path d="M${a + 1},${-h} L${b},${-h}" stroke="#e8d4a8" stroke-width="1.4" stroke-dasharray="2 2"/>`;
      if (t === 0) {
        // Schnürung und umgeschlagener Schaft
        s += `<path d="M${b + 2},-15 L${b + 8},-10 M${b + 6},-16 L${b + 2},-9" stroke="#e8d4a8" stroke-width="1.6"/>`;
      }
      if (t === 1) s += `<path d="M${b + 4},-14 L${b + 3},-4 M${b + 9},-11 L${b + 9},-4" stroke="${c.d}" stroke-width="2"/>`;
      if (t >= 2) {
        // spitze Eisenschuhe mit Sporn
        s += `<path class="o" d="M${b + 13 * k},-7 L${b + 15 * k + 7 + t},-3 L${b + 15 * k},-2 Z" fill="${c.l}"/>`;
        const sx = a - 5, sy = -10;
        s += `<path d="M${a},${sy} L${sx},${sy}" stroke="${OL}" stroke-width="2.5"/>`;
        s += t >= 3 ? `<path class="o${t === 5 ? ' rune' : ''}" d="M${sx},${sy - 5} L${sx + 1.5},${sy - 1.5} L${sx + 5},${sy} L${sx + 1.5},${sy + 1.5} L${sx},${sy + 5} L${sx - 1.5},${sy + 1.5} L${sx - 5},${sy} L${sx - 1.5},${sy - 1.5} Z" fill="${t === 5 ? c.g : c.t}" style="stroke-width:1.5"/>` : kreis(sx, sy, 2.6, c.l);
      }
      if (t >= 1) s += kreis(b + 8 * k, -9, 1.6, c.l, '');
      if (t === 4) s += `<path class="o" d="M${b + 2},-14 L${b + 9},-22 L${b + 10},-12 Z" fill="${c.l}"/>`;
      if (t >= 3) s += `<path d="M${a + 3},${-h + 10} L${b - 1},${-h + 10}" stroke="${c.l}" stroke-width="2.5"/>`;
      if (t === 4) s += `<path class="o" d="M${a - 2},${-h - 6} L${a - 8},${-h - 16} L${a + 4},${-h - 6} Z" fill="${c.l}"/>`;
      if (t === 5) s += `<path class="o rune" d="M${a},${-h + 2} C${a - 12},${-h - 4} ${a - 18},${-h + 6} ${a - 20},${-h + 14} C${a - 12},${-h + 10} ${a - 6},${-h + 12} ${a},${-h + 10} Z" fill="${c.g}"/>`;
      return s;
    };
    return fuss(33, false) + fuss(-35, true);
  }

  /* ---------- Schwert (Hände) ---------- */
  // lokal: Griffmitte im Ursprung, Klinge zeigt nach oben (negativ y)
  function schwertLokal(t) {
    const L = [80, 94, 110, 126, 130, 136, 142][t + 1];
    const bw = [12, 13, 9, 10, 11, 14, 18][t + 1] / 2;
    const gw = [14, 11, 20, 22, 26, 34, 40][t + 1];
    const klinge = ['#c08a58', '#a9a196', '#c9ced8', '#e8f1fb', '#fff6dc', '#c8f4ff', '#2a2456'][t + 1];
    const parier = ['#8a5a30', '#6b4426', '#4f5360', '#2f55a8', '#e0b23c', '#5a3aa8', '#ffcf5a'][t + 1];
    const griff = ['#7a5230', '#3b2a1a', '#3b2a1a', '#2b1f3d', '#5a1a1a', '#2b1f3d', '#120e30'][t + 1];
    let s = '';
    // Leuchten hinter der Klinge
    if (t === 5) s += `<path class="rune" d="M${-bw - 7},-6 L${bw + 7},-6 L${bw + 7},${-L} L0,${-L - 26} L${-bw - 7},${-L} Z" fill="#9ff3ff" opacity=".35"/>`;
    if (t === 4) s += `<path class="rune" d="M${-bw - 5},-6 L${bw + 5},-6 L${bw + 5},${-L} L0,${-L - 20} L${-bw - 5},${-L} Z" fill="#f07cff" opacity=".22"/>`;
    // Klinge
    if (t === 4) {
      // Kristallklinge mit gezackten Kanten
      let li = '', re = '';
      for (let y = -8, k = 0; y > -L; y -= 15, k++) {
        const z = k % 2 ? 3 : 0;
        re += ` L${bw + z},${y}`;
        li = ` L${-bw - z},${y}` + li;
      }
      s += `<path class="o" d="M${-bw},-8${re} L${bw},${-L} L0,${-L - 18} L${-bw},${-L}${li} Z" fill="${klinge}"/>`;
      s += `<path d="M0,-10 L${bw},-34 L0,${-L} L${-bw},-58 Z" fill="#fff" opacity=".6"/><path d="M0,-10 L0,${-L - 14}" stroke="#4fa3cc" stroke-width="1.6"/>`;
    } else if (t === 0) {
      s += `<path class="o" d="M${-bw},-8 Q${-bw - 3},${-L * 0.6} ${-bw + 1},${-L} L0,${-L - 14} L${bw - 1},${-L} Q${bw + 3},${-L * 0.6} ${bw},-8 Z" fill="${klinge}"/>`;
    } else {
      const spitze = t < 0 ? `Q0,${-L - 8} ${-bw},${-L}` : `L0,${-L - (t >= 3 ? 16 : 12)} L${-bw},${-L}`;
      s += `<path class="o" d="M${-bw},-8 L${bw},-8 L${bw},${-L} ${spitze} Z" fill="${klinge}"/>`;
    }
    if (t === -1) {
      // Holzmaserung und Astloch
      s += `<path d="M-2,-14 Q-4,${-L * 0.5} -1,${-L + 4} M3,-20 Q5,${-L * 0.45} 2,${-L + 14}" fill="none" stroke="#8a5a30" stroke-width="1.6" opacity=".8"/>`;
      s += `<ellipse cx="1" cy="${-L * 0.55}" rx="2" ry="3" fill="#8a5a30"/>`;
    }
    if (t === 0) {
      // Scharten in der Klinge
      s += `<path d="M${bw + 1.5},${-L * 0.35} l-3,2 l3,2 M${-bw - 1.5},${-L * 0.65} l3,2 l-3,2" fill="${klinge}" stroke="${OL}" stroke-width="1.5"/>`;
    }
    if (t === 1) s += `<path d="M-1.2,-14 L1.2,-14 L1.2,${-L + 6} L-1.2,${-L + 6} Z" fill="#5f6470"/>`;
    if (t === 2) s += `<path d="M${-bw + 2},-14 L${-bw + 2},${-L + 4}" stroke="#fff" stroke-width="2" opacity=".9"/>`;
    if (t >= 0 && t <= 3) s += `<path d="M1,-12 L${bw},-12 L${bw},${-L} L1,${-L - 6} Z" fill="#000" opacity=".12"/>`;
    if (t >= 2 && t <= 3) s += `<path d="M-1,-14 L1,-14 L1,${-L + 10} L-1,${-L + 10} Z" fill="${t === 2 ? '#5fc6ff' : '#e0b23c'}"/>`;
    if (t === 3) {
      // eingravierte Ranken
      s += `<path d="M-2,-30 q-4,6 0,12 M-2,-58 q-4,6 0,12 M-2,-86 q-4,6 0,12" fill="none" stroke="#b38a1c" stroke-width="1.6"/>`;
    }
    if (t === 5) {
      s += `<path class="rune" d="M${-bw + 2},-12 L${-bw + 2},${-L} L0,${-L - 8} L${bw - 2},${-L} L${bw - 2},-12" fill="none" stroke="#9ff3ff" stroke-width="2.5"/>`;
      for (let k = 0; k < 5; k++) s += `<path class="rune" d="M-3,${-30 - k * 22} L3,${-37 - k * 22} M-3,${-37 - k * 22} L3,${-30 - k * 22}" stroke="#9ff3ff" stroke-width="1.8"/>`;
      for (let k = 0; k < 3; k++) s += `<circle class="funkeln" cx="${k % 2 ? 4 : -4}" cy="${-50 - k * 34}" r="1.6" fill="#fff" style="animation-delay:${k * 0.5}s"/>`;
    }
    // Parierstange: wird ausladender
    if (t === 5) {
      // Sichelförmig nach oben geschwungen
      s += `<path class="o" d="M${-gw},-34 Q${-gw + 6},-4 0,-4 Q${gw - 6},-4 ${gw},-34 Q${gw - 14},-14 0,-14 Q${-gw + 14},-14 ${-gw},-34 Z" fill="${parier}"/>`;
      s += `<path class="o rune" d="M0,-20 L3,-12 L11,-11 L5,-6 L7,2 L0,-2 L-7,2 L-5,-6 L-11,-11 L-3,-12 Z" fill="#9ff3ff"/>`;
    } else if (t === 4) {
      // Kristallsplitter
      s += `<path class="o" d="M-4,-4 L${-gw},-24 L${-gw + 12},-4 Z M4,-4 L${gw},-24 L${gw - 12},-4 Z" fill="#86d8f2"/>`;
      s += `<path class="o" d="M-6,-6 L${-gw + 8},-34 L-2,-12 Z M6,-6 L${gw - 8},-34 L2,-12 Z" fill="#dcf8ff"/>`;
      s += `<rect class="o" x="-14" y="-10" width="28" height="9" rx="3" fill="${parier}"/>`;
    } else if (t === 3) {
      s += `<path class="o" d="M${-gw},-2 Q${-gw - 8},-18 ${-gw + 4},-24 Q${-gw / 2},-10 0,-12 Q${gw / 2},-10 ${gw - 4},-24 Q${gw + 8},-18 ${gw},-2 Z" fill="${parier}"/>`;
    } else if (t === 2) {
      // nach unten geschwungene Enden
      s += `<path class="o" d="M${-gw},2 Q${-gw + 2},-10 -6,-10 L6,-10 Q${gw - 2},-10 ${gw},2 Q${gw - 6},-3 6,-3 L-6,-3 Q${-gw + 6},-3 ${-gw},2 Z" fill="${parier}"/>`;
    } else if (t === 1) {
      s += `<rect class="o" x="${-gw}" y="-9" width="${gw * 2}" height="7" rx="2" fill="${parier}"/>`;
      s += kreis(-gw - 2, -5.5, 4, parier) + kreis(gw + 2, -5.5, 4, parier);
    } else if (t === 0) {
      s += `<rect class="o" x="${-gw}" y="-10" width="${gw * 2}" height="9" rx="4" fill="${parier}"/>`;
    } else {
      // Holz, mit Schnur zusammengebunden
      s += `<rect class="o" x="${-gw}" y="-10" width="${gw * 2}" height="8" rx="3" fill="${parier}"/>`;
      s += `<path d="M-4,-10 L4,-2 M4,-10 L-4,-2" stroke="#e8d4a8" stroke-width="2"/>`;
    }
    if (t >= 2 && t <= 4) s += kreis(0, -6, t >= 3 ? 4.5 : 3.5, t === 2 ? '#5fc6ff' : t === 3 ? '#c04ce0' : '#f07cff', t === 4 ? 'o rune' : 'o');
    // Griff und Knauf
    s += `<rect class="o" x="-3" y="-2" width="6" height="15" fill="${griff}"/>`;
    if (t >= 3) s += `<path d="M-3,2 L3,5 M-3,7 L3,10" stroke="${parier}" stroke-width="1.6"/>`;
    if (t <= 0) s += `<path d="M-3,1 L3,3 M-3,5 L3,7 M-3,9 L3,11" stroke="${t < 0 ? '#e8d4a8' : '#a87a4a'}" stroke-width="1.6"/>`;
    s += kreis(0, 17, 4 + Math.max(0, t) * 0.6, parier);
    if (t === 5) s += kreis(0, 17, 2.5, '#9ff3ff', 'rune');
    return s;
  }

  /* ---------- Klassenwaffen (lokal: Griff im Ursprung, Waffe zeigt nach oben) ---------- */
  const holzFarbe = (t) => ['#a8794a', '#8b5a33', '#5a3a24'][t + 1];
  function herz(cx, cy, r, f, cls = 'o') {
    return `<path class="${cls}" d="M${cx},${cy + r} C${cx - r * 1.6},${cy - r * 0.2} ${cx - r * 0.8},${cy - r * 1.5} ${cx},${cy - r * 0.6} C${cx + r * 0.8},${cy - r * 1.5} ${cx + r * 1.6},${cy - r * 0.2} ${cx},${cy + r} Z" fill="${f}"/>`;
  }
  // Zauberstab (Magier) und Heilstab (Heiler). H = Länge unterhalb der Hand
  function stab(t, art, H) {
    const T = [70, 78, 86, 94, 102, 110, 118][t + 1];
    const c = t >= 2 ? mat(t) : null;
    const w = 3.2 + Math.max(0, t) * 0.35;
    const schaft = t <= 1 ? holzFarbe(t) : t === 2 ? c.d : c.m;
    const magier = art === 'magier';
    let s = '';
    if (t >= 4) s += `<circle class="rune" cx="0" cy="${-T - 18}" r="${26 + (t - 4) * 8}" fill="${magier ? (t === 5 ? '#9ff3ff' : '#f07cff') : (t === 5 ? '#fff3a0' : '#bfffd0')}" opacity=".35"/>`;
    s += `<rect class="o" x="${-w}" y="${-T}" width="${w * 2}" height="${T + H}" rx="${w}" fill="${schaft}"/>`;
    if (t <= 0) s += `<path d="M${-w + 1.5},${-T + 10} L${-w + 1.5},${H - 10}" stroke="#000" stroke-width="1.4" opacity=".2"/>`;
    if (t >= 1) {
      const band = t === 1 ? '#8a8f9b' : t === 5 ? '#ffcf5a' : c.l;
      for (let y = -T + 16; y < H - 10; y += 34) s += `<rect class="o" x="${-w - 1.5}" y="${y}" width="${w * 2 + 3}" height="5" fill="${band}" style="stroke-width:2"/>`;
      s += `<rect class="o" x="${-w - 1}" y="${H - 8}" width="${w * 2 + 2}" height="8" fill="${band}" style="stroke-width:2"/>`;
    }
    if (t >= 0) s += `<rect class="o" x="${-w - 1}" y="-9" width="${w * 2 + 2}" height="18" rx="2" fill="${t >= 3 ? mat(t).t : '#6b4426'}" style="stroke-width:2"/>`;
    const y = -T;
    const vorKopf = s.length;
    if (magier) {
      const orb = [null, null, '#5fc6ff', '#5fc6ff', '#c04ce0', '#f07cff', '#9ff3ff'][t + 1];
      const r = [0, 0, 7, 9, 10, 10, 12][t + 1];
      const oy = y - r - 4;
      if (t === -1) s += `<ellipse class="o" cx="0" cy="${y - 2}" rx="${w + 3}" ry="6" fill="${holzFarbe(0)}"/>`;
      if (t === 0) s += glied(`M0,${y + 2} C-16,${y - 2} -14,${y - 24} 0,${y - 22} C10,${y - 20} 8,${y - 8} 0,${y - 10}`, holzFarbe(0), 5);
      if (t === 1) s += glied(`M-1,${y} L-9,${y - 14} M1,${y} L9,${y - 14}`, '#8a8f9b', 3.5);
      if (t === 2) s += glied(`M0,${y} Q-14,${y - 8} -8,${y - 22} M0,${y} Q14,${y - 8} 8,${y - 22} M0,${y} L0,${y - 6}`, c.l, 3.5);
      if (t === 3) s += `<path class="o" d="M-4,${y + 2} Q-24,${y - 12} -14,${y - 36} Q-13,${y - 18} 0,${y - 8} Q13,${y - 18} 14,${y - 36} Q24,${y - 12} 4,${y + 2} Z" fill="${c.m}"/>`;
      if (t === 4) {
        s += `<path class="o" d="M-3,${y} L-16,${y - 34} L-6,${y - 18} Z" fill="${c.l}"/><path class="o" d="M3,${y} L16,${y - 34} L6,${y - 18} Z" fill="${c.l}"/>`;
        s += `<path class="o" d="M-4,${y - 22} L0,${y - 50} L4,${y - 22} Z" fill="${c.l}"/>`;
      }
      if (t >= 1) {
        if (t === 5) s += `<ellipse cx="0" cy="${oy}" rx="${r + 10}" ry="5" fill="none" stroke="#ffcf5a" stroke-width="2.5" transform="rotate(-20 0 ${oy})"/>`;
        s += `<circle class="o${t >= 4 ? ' rune' : ''}" cx="0" cy="${oy}" r="${r}" fill="${orb}"/>`;
        s += `<circle cx="${-r * 0.35}" cy="${oy - r * 0.35}" r="${r * 0.3}" fill="#fff" opacity=".75"/>`;
        if (t === 5) {
          s += `<path class="o" d="M0,${oy - r - 14} L2.5,${oy - r - 7} L9,${oy - r - 6} L4,${oy - r - 2} L5.5,${oy - r + 5} L0,${oy - r + 1} L-5.5,${oy - r + 5} L-4,${oy - r - 2} L-9,${oy - r - 6} L-2.5,${oy - r - 7} Z" fill="#ffcf5a" style="stroke-width:2"/>`;
          for (let k = 0; k < 3; k++) s += `<circle class="funkeln" cx="${[-18, 17, -10][k]}" cy="${oy + [-6, 4, 14][k]}" r="2" fill="#fff" style="animation-delay:${k * 0.4}s"/>`;
        }
      }
    } else {
      const gruen = '#4caf50', gruenH = '#8fdc7a';
      if (t === -1) {
        s += glied(`M0,${y + 4} L-8,${y - 10} M0,${y + 2} L6,${y - 8}`, holzFarbe(0), 3);
        s += `<ellipse class="o" cx="-11" cy="${y - 14}" rx="4" ry="7" fill="${gruen}" transform="rotate(-30 -11 ${y - 14})" style="stroke-width:2"/>`;
      }
      if (t === 0) {
        [[-10, -8, -40], [0, -14, 0], [10, -8, 40]].forEach(([dx, dy, rot]) => {
          s += `<ellipse class="o" cx="${dx}" cy="${y + dy}" rx="5" ry="10" fill="${gruen}" transform="rotate(${rot} ${dx} ${y + dy})" style="stroke-width:2"/>`;
        });
      }
      if (t === 1) {
        s += `<circle cx="0" cy="${y - 12}" r="10" fill="none" stroke="${OL}" stroke-width="8"/><circle cx="0" cy="${y - 12}" r="10" fill="none" stroke="#8a8f9b" stroke-width="4"/>`;
        s += kreis(0, y - 12, 4, gruenH);
      }
      if (t === 2) {
        s += `<path d="M0,${y - 2} C-22,${y - 14} -12,${y - 36} 0,${y - 24} C12,${y - 36} 22,${y - 14} 0,${y - 2} Z" fill="none" stroke="${OL}" stroke-width="8"/><path d="M0,${y - 2} C-22,${y - 14} -12,${y - 36} 0,${y - 24} C12,${y - 36} 22,${y - 14} 0,${y - 2} Z" fill="none" stroke="${c.l}" stroke-width="4"/>`;
        s += kreis(0, y - 16, 5, gruenH);
      }
      if (t === 3) {
        s += `<path class="o" d="M-6,${y - 10} Q-26,${y - 30} -36,${y - 18} Q-28,${y - 16} -30,${y - 8} Q-20,${y - 10} -6,${y - 4} Z" fill="#fff6dc"/>`;
        s += `<path class="o" d="M6,${y - 10} Q26,${y - 30} 36,${y - 18} Q28,${y - 16} 30,${y - 8} Q20,${y - 10} 6,${y - 4} Z" fill="#fff6dc"/>`;
        s += herz(0, y - 12, 10, '#ff6b8a');
      }
      if (t === 4) {
        for (let k = 0; k < 5; k++) {
          const a = -90 + (k - 2) * 36;
          s += `<ellipse class="o" cx="0" cy="${y - 22}" rx="6" ry="14" fill="${c.l}" transform="rotate(${a + 90} 0 ${y - 8})" style="stroke-width:2"/>`;
        }
        s += kreis(0, y - 14, 6, '#f07cff', 'o rune');
      }
      if (t === 5) {
        let strahl = '';
        for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; strahl += `M${(Math.cos(a) * 12).toFixed(1)},${(y - 20 + Math.sin(a) * 12).toFixed(1)} L${(Math.cos(a) * 21).toFixed(1)},${(y - 20 + Math.sin(a) * 21).toFixed(1)} `; }
        s += `<path class="rune" d="${strahl}" stroke="#ffcf5a" stroke-width="3" stroke-linecap="round"/>`;
        s += `<path class="o" d="M-12,${y - 14} Q-34,${y - 40} -44,${y - 24} Q-34,${y - 20} -36,${y - 10} Q-24,${y - 10} -10,${y - 6} Z" fill="#fff6dc"/>`;
        s += `<path class="o" d="M12,${y - 14} Q34,${y - 40} 44,${y - 24} Q34,${y - 20} 36,${y - 10} Q24,${y - 10} 10,${y - 6} Z" fill="#fff6dc"/>`;
        s += kreis(0, y - 20, 12, '#ffcf5a') + herz(0, y - 20, 6, '#ff6b8a', '');
      }
    }
    const gr = 1.35 + Math.max(0, t) * 0.05;
    s = s.slice(0, vorKopf) + `<g transform="translate(0,${y}) scale(${gr.toFixed(2)}) translate(0,${-y})">` + s.slice(vorKopf) + '</g>';
    return s;
  }

  // Bogen (Bogenschütze): senkrecht, Griff im Ursprung, Bauch zeigt nach links
  function bogen(t, zug = 0) {
    const B = [56, 62, 68, 74, 80, 86, 92][t + 1];
    const c = t >= 2 ? mat(t) : null;
    const holz = t <= 1 ? holzFarbe(t) : t === 5 ? c.l : c.m;
    const bauch = B * 0.55;
    let s = '';
    const limb = t >= 2
      ? `M10,${-B - 4} Q2,${-B + 2} 0,${-B + 6} Q${-bauch},${-B * 0.4} -6,0 Q${-bauch},${B * 0.4} 0,${B - 6} Q2,${B - 2} 10,${B + 4}`
      : `M3,${-B} Q${-bauch},${-B * 0.45} -6,0 Q${-bauch},${B * 0.45} 3,${B}`;
    if (t >= 4) s += `<path class="rune" d="${limb}" fill="none" stroke="${t === 5 ? '#9ff3ff' : '#f07cff'}" stroke-width="16" stroke-linecap="round" opacity=".3"/>`;
    const sy = t >= 2 ? B - 6 : B;
    s += `<path ${t === 5 ? 'class="rune" ' : ''}d="M${t >= 2 ? 0 : 3},${-sy} L${(t >= 2 ? 0 : 3) + zug},0 L${t >= 2 ? 0 : 3},${sy}" fill="none" stroke="${t === 5 ? '#9ff3ff' : '#efe6cc'}" stroke-width="${t === 5 ? 2.4 : 1.6}"/>`;
    s += glied(limb, holz, 5 + Math.max(0, t) * 0.5);
    if (t === 1) s += kreis(3, -B, 3, '#8a8f9b') + kreis(3, B, 3, '#8a8f9b');
    if (t === 3) {
      s += `<path class="o" d="M-10,-10 Q-30,-24 -38,-12 Q-30,-10 -32,-4 Q-22,-6 -10,-2 Z" fill="#fff6dc"/>`;
      s += `<path class="o" d="M-10,10 Q-30,24 -38,12 Q-30,10 -32,4 Q-22,6 -10,2 Z" fill="#fff6dc"/>`;
    }
    if (t === 4) {
      s += `<path class="o" d="M${-bauch * 0.55},${-B * 0.45} L${-bauch * 0.55 - 14},${-B * 0.5} L${-bauch * 0.55 - 2},${-B * 0.36} Z" fill="${c.l}"/>`;
      s += `<path class="o" d="M${-bauch * 0.55},${B * 0.45} L${-bauch * 0.55 - 14},${B * 0.5} L${-bauch * 0.55 - 2},${B * 0.36} Z" fill="${c.l}"/>`;
    }
    if (t === 5) {
      [-1, 1].forEach((sg) => { s += `<path class="o rune" d="M10,${sg * (B + 4) - 7} L12,${sg * (B + 4) - 2} L17,${sg * (B + 4)} L12,${sg * (B + 4) + 2} L10,${sg * (B + 4) + 7} L8,${sg * (B + 4) + 2} L3,${sg * (B + 4)} L8,${sg * (B + 4) - 2} Z" fill="#ffcf5a" style="stroke-width:1.5"/>`; });
    }
    s += `<rect class="o" x="-11" y="-9" width="9" height="18" rx="2" fill="${t >= 3 ? c.t : '#6b4426'}" style="stroke-width:2"/>`;
    return s;
  }

  // Laute (Barde): Hals im Ursprung, Körper zeigt nach oben
  function laute(t) {
    const c = t >= 2 ? mat(t) : null;
    const holz = t < 0 ? '#c9955e' : t === 0 ? '#b07a4c' : t === 1 ? '#8b5a33' : t === 2 ? '#9a6a3a' : c.m;
    const k = 1 + Math.max(0, t) * 0.07;
    const rx = 19 * k, ry = 24 * k, cy = -46 - ry;
    let s = '';
    if (t >= 4) s += `<ellipse class="rune" cx="0" cy="${cy}" rx="${rx + 12}" ry="${ry + 12}" fill="${t === 5 ? '#9ff3ff' : '#f07cff'}" opacity=".3"/>`;
    // Wirbelkasten und Hals
    s += `<path class="o" d="M-5,30 L5,30 L10,46 L0,48 Z" fill="#5a3a20"/>`;
    s += kreis(9, 36, 2, '#e8d4a8', '') + kreis(10, 42, 2, '#e8d4a8', '');
    s += `<rect class="o" x="-4.5" y="${cy + ry - 6}" width="9" height="${36 - (cy + ry - 6)}" fill="${t >= 3 ? mat(t).d : '#5a3a20'}"/>`;
    // Körper
    s += `<path class="o" d="M0,${cy - ry} C${rx * 1.35},${cy - ry} ${rx * 1.15},${cy + ry * 0.85} 0,${cy + ry} C${-rx * 1.15},${cy + ry * 0.85} ${-rx * 1.35},${cy - ry} 0,${cy - ry} Z" fill="${holz}"/>`;
    s += `<path d="M${-rx * 0.6},${cy - ry * 0.75} C${-rx * 1.05},${cy - ry * 0.2} ${-rx * 0.9},${cy + ry * 0.55} ${-rx * 0.2},${cy + ry * 0.85}" fill="none" stroke="#000" stroke-width="4" opacity=".15"/>`;
    if (t >= 2) s += `<path d="M0,${cy - ry + 3} C${rx * 1.25},${cy - ry + 3} ${rx * 1.05},${cy + ry * 0.8} 0,${cy + ry - 3} C${-rx * 1.05},${cy + ry * 0.8} ${-rx * 1.25},${cy - ry + 3} 0,${cy - ry + 3} Z" fill="none" stroke="${t === 2 ? '#5fc6ff' : c.t}" stroke-width="2.5" ${t === 5 ? 'class="rune"' : ''}/>`;
    // Schallloch mit Rosette
    const sl = cy + ry * 0.25;
    s += kreis(0, sl, 6 * k, '#2a1a10');
    if (t >= 0) s += `<circle cx="0" cy="${sl}" r="${8.5 * k}" fill="none" stroke="${t >= 3 ? c.t : '#e8d4a8'}" stroke-width="1.8" stroke-dasharray="2.5 2"/>`;
    // Steg und Saiten
    s += `<rect class="o" x="-9" y="${cy - ry * 0.55}" width="18" height="4" fill="#3b2a1a" style="stroke-width:1.5"/>`;
    s += `<path d="M-2,32 L-2,${cy - ry * 0.5} M0,32 L0,${cy - ry * 0.5} M2,32 L2,${cy - ry * 0.5}" stroke="${t === 5 ? '#9ff3ff' : '#f4ecd6'}" stroke-width=".9"/>`;
    if (t === 1) s += kreis(0, cy - ry + 4, 3, '#8a8f9b');
    if (t >= 3) s += `<path class="o" d="M0,${cy - ry - 8} L4,${cy - ry - 1} L0,${cy - ry + 4} L-4,${cy - ry - 1} Z" fill="${c.g}" style="stroke-width:2"/>`;
    if (t >= 3) {
      // schwebende Noten
      const note = (x, y2, d) => `<g class="funkeln" style="animation-delay:${d}s"><ellipse cx="${x}" cy="${y2}" rx="4" ry="3" fill="${t === 5 ? '#9ff3ff' : '#ffcf5a'}" stroke="${OL}" stroke-width="1.5" transform="rotate(-20 ${x} ${y2})"/><path d="M${x + 3.5},${y2 - 1} L${x + 3.5},${y2 - 14} L${x + 9},${y2 - 11}" fill="none" stroke="${OL}" stroke-width="2"/></g>`;
      s += note(rx + 14, cy - 6, 0) + note(-rx - 12, cy - 18, 0.6) + (t >= 4 ? note(rx + 6, cy - ry - 8, 1.1) : '');
    }
    return s;
  }

  function waffeLokal(kl, t, H) {
    if (kl === 'magier' || kl === 'heiler') return stab(t, kl, H);
    if (kl === 'bogenschuetze') return bogen(t);
    if (kl === 'barde') return laute(t);
    return schwertLokal(t);
  }

  /* ---------- Rumpf (Brust) ---------- */
  function rumpf(t) {
    const c = mat(t);
    let s = '';
    s += `<path class="o" d="M-31,-194 L-19,-197 L-17,-110 L-27,-110 Z" fill="${c.d}"/>`;
    s += `<path class="o" d="M-19,-197 L31,-197 L27,-110 L-17,-110 Z" fill="${c.m}"/>`;
    s += `<path d="M-13,-192 L-5,-192 L-5,-116 L-12,-116 Z" fill="${c.l}" opacity="${t >= 4 ? 0.8 : 0.45}"/>`;
    if (t < 0) {
      s += `<path class="o" d="M-2,-197 L6,-184 L14,-197 Z" fill="#e3ad86"/>`;
      s += `<path d="M10,-180 Q16,-150 12,-124" fill="none" stroke="${c.d}" stroke-width="2.5"/>`;
    } else if (t === 0) {
      // Lederwams mit Nieten und Schultergurt samt Tasche
      s += `<path d="M6,-190 L6,-126" stroke="${c.t}" stroke-width="2"/>`;
      s += `<path d="M1,-186 L11,-178 M11,-186 L1,-178 M1,-174 L11,-166 M11,-174 L1,-166 M1,-162 L11,-154 M11,-162 L1,-154" stroke="#e8d4a8" stroke-width="2"/>`;
      for (let y = -186; y <= -130; y += 11) s += kreis(-12, y, 1.6, '#c9a46a', '') + kreis(24, y, 1.6, '#c9a46a', '');
      s += `<path class="o" d="M-26,-196 L-17,-197 L29,-126 L21,-121 Z" fill="#5a3a20" style="stroke-width:2.5"/>`;
      s += `<rect class="o" x="2" y="-166" width="8" height="8" fill="#c9a46a" style="stroke-width:2"/>`;
      s += `<path class="o" d="M16,-136 L32,-136 L31,-118 L17,-118 Z" fill="${c.l}" style="stroke-width:2.5"/><path d="M16,-136 L32,-136 L30,-128 L18,-128 Z" fill="${c.d}"/>`;
    } else if (t === 1) {
      // Kettenhemd mit rotem Wappenrock
      let k = '';
      for (let y = -188; y <= -128; y += 8) {
        k += `M-16,${y}`;
        for (let x = 0; x < 9; x++) k += ' q2.5,3.5 5,0';
      }
      s += `<path d="${k}" fill="none" stroke="${c.d}" stroke-width="1.6"/>`;
      s += `<path class="o" d="M-10,-197 L22,-197 L24,-98 L17,-90 L6,-98 L-5,-90 L-11,-98 Z" fill="#a33a2e"/>`;
      s += `<path d="M-10,-197 L-2,-197 L-3,-96 L-5,-90 L-11,-98 Z" fill="#7a2820"/>`;
      s += `<path class="o" d="M-2,-182 L16,-182 L16,-168 Q7,-156 -2,-168 Z" fill="#e0b23c" style="stroke-width:2.5"/>`;
      s += `<path d="M7,-180 L7,-162 M0,-174 L14,-174" stroke="#a33a2e" stroke-width="2.5"/>`;
    } else {
      // Plattenpanzer: Silhouette wird mit jeder Stufe breiter
      const w = [0, 0, 2, 5, 7, 9][t];
      s += `<path class="o" d="M${-33 - w},-201 L${33 + w},-201 L${30 + w},-152 Q6,${-136 + w} ${-30 - w},-152 Z" fill="${c.m}"/>`;
      s += `<path d="M${-33 - w},-201 L-6,-201 L-8,${-139 + w * 0.5} Q-20,-144 ${-30 - w},-152 Z" fill="${c.d}"/>`;
      // Bauchreifen
      const reifen = t >= 4 ? 3 : 2;
      for (let i = 0; i < reifen; i++) {
        const y = -146 + i * (24 / reifen);
        s += `<path class="o" d="M${-26 - w * 0.5},${y} L${26 + w * 0.5},${y} L${25 + w * 0.5},${y + 24 / reifen} L${-25 - w * 0.5},${y + 24 / reifen} Z" fill="${i % 2 ? c.m : c.d}" style="stroke-width:2.5"/>`;
      }
      if (t === 2) {
        s += `<path d="M6,-199 L6,-142" stroke="${c.l}" stroke-width="3"/>`;
        s += `<path class="o" d="M6,-186 L15,-172 L6,-158 L-3,-172 Z" fill="${c.t}"/>`;
        s += kreis(-24, -194, 2, c.d, '') + kreis(30, -194, 2, c.d, '') + kreis(-24, -156, 2, c.d, '') + kreis(28, -156, 2, c.d, '');
      }
      if (t === 3) {
        // Brustmuskeln und Sonnenwappen
        s += `<path d="M-24,-186 Q-10,-170 6,-178 Q22,-170 34,-186" fill="none" stroke="${c.d}" stroke-width="3"/>`;
        let st = '';
        for (let k = 0; k < 8; k++) {
          const a1 = (k / 8) * Math.PI * 2, a2 = a1 + 0.2, a3 = a1 - 0.2;
          st += `M${(6 + Math.cos(a2) * 9).toFixed(1)},${(-168 + Math.sin(a2) * 9).toFixed(1)} L${(6 + Math.cos(a1) * 18).toFixed(1)},${(-168 + Math.sin(a1) * 18).toFixed(1)} L${(6 + Math.cos(a3) * 9).toFixed(1)},${(-168 + Math.sin(a3) * 9).toFixed(1)} Z `;
        }
        s += `<path class="o" d="${st}" fill="${c.l}" style="stroke-width:2"/>`;
        s += kreis(6, -168, 9, c.g);
        s += `<circle cx="3" cy="-171" r="2.5" fill="#fff" opacity=".7"/>`;
      }
      if (t === 4) {
        s += `<path d="M${-33 - w},-201 L6,-170 L${33 + w},-201 Z" fill="${c.l}" opacity=".7"/><path d="M${-30 - w},-152 L6,-170 L${30 + w},-152 Z" fill="${c.d}" opacity=".5"/>`;
        s += `<path class="o" d="M6,-190 L19,-170 L6,-146 L-7,-170 Z" fill="${c.g}"/><path d="M6,-188 L12,-173 L6,-170 Z" fill="#fff" opacity=".7"/>`;
        s += `<path class="o" d="M${-28 - w},-199 L${-34 - w},-214 L${-20 - w},-199 Z M${30 + w},-199 L${38 + w},-214 L${24 + w},-199 Z" fill="${c.l}"/>`;
      }
      if (t === 5) {
        s += `<path class="rune" d="M${-31 - w},-199 L${-28 - w},-152 Q6,${-136 + w} ${28 + w},-152 L${31 + w},-199" fill="none" stroke="${c.t}" stroke-width="3"/>`;
        s += `<g class="rune"><circle cx="6" cy="-172" r="17" fill="${c.g}" opacity=".3"/></g>`;
        s += `<path class="o rune" d="M6,-192 L10,-177 L24,-175 L13,-166 L17,-151 L6,-160 L-5,-151 L-1,-166 L-12,-175 L2,-177 Z" fill="${c.t}"/>`;
      }
    }
    // Gürtel
    const guertel = t >= 3 ? c.t : '#3b2a1a';
    s += `<rect class="o" x="-29" y="-121" width="58" height="10" fill="${guertel}"/>`;
    s += `<rect class="o" x="0" y="-122" width="13" height="12" fill="${t >= 2 ? (t === 5 ? '#ffcf5a' : '#e0b23c') : '#b08a3e'}"/>`;
    // Beintaschen (ab Stahl)
    if (t >= 2) {
      const lang = 14 + t * 2 + Math.max(0, t - 2) * 4;
      s += `<path class="o" d="M-27,-111 L-25,${-111 + lang} L-8,${-109 + lang} L-5,-111 Z" fill="${c.m}"/>`;
      s += `<path class="o" d="M4,-111 L6,${-109 + lang} L23,${-111 + lang} L26,-111 Z" fill="${c.d}"/>`;
      if (t >= 3) s += `<path d="M-25,${-115 + lang} L-8,${-113 + lang}" stroke="${c.t}" stroke-width="2.5"/>`;
    }
    return s;
  }

  function schultern(t) {
    if (t < 0) return '';
    if (t === 0) {
      const c0 = mat(0);
      return `<path class="o" d="M-50,-186 Q-48,-204 -30,-202 Q-18,-200 -16,-190 Q-30,-196 -50,-186 Z" fill="${c0.d}"/>` +
        `<path d="M-44,-192 Q-32,-198 -22,-194" fill="none" stroke="#e8d4a8" stroke-width="1.6" stroke-dasharray="3 2.5"/>`;
    }
    const c = mat(t);
    const g = [0, 10, 14, 20, 25, 29][t];
    let s = '';
    // seite: +1 rechte Schulter (nach außen rechts), -1 linke
    const platte = (x, y, k, seite) => {
      const G = g * k;
      const X = (dx) => (x + seite * dx).toFixed(1), Y = (dy) => (y + dy).toFixed(1);
      let p = '';
      // Aufbauten hinter der Kuppel
      if (t === 3) {
        p += `<path class="o" d="M${X(-G * 0.55)},${Y(-G * 0.25)} Q${X(G * 0.1)},${Y(-G * 1.35)} ${X(G * 1.1)},${Y(-G * 0.75)} L${X(G * 0.8)},${Y(-G * 0.15)} Z" fill="${c.d}"/>`;
        p += `<path d="M${X(-G * 0.35)},${Y(-G * 0.45)} Q${X(G * 0.15)},${Y(-G * 1.15)} ${X(G * 0.9)},${Y(-G * 0.7)}" fill="none" stroke="${c.l}" stroke-width="2.5"/>`;
      }
      if (t === 4) {
        [[-0.15, 1.75, -0.2], [0.35, 1.5, 0.15], [0.8, 1.1, 0.5]].forEach(([dx, h, schief]) => {
          p += `<path class="o" d="M${X(G * dx - G * 0.2)},${Y(-G * 0.3)} L${X(G * (dx + schief))},${Y(-G * h)} L${X(G * dx + G * 0.22)},${Y(-G * 0.3)} Z" fill="${c.l}"/>`;
          p += `<path d="M${X(G * dx)},${Y(-G * 0.35)} L${X(G * (dx + schief))},${Y(-G * h + 3)}" stroke="#fff" stroke-width="1.6" opacity=".85"/>`;
        });
      }
      if (t === 5) {
        p += `<path class="o" d="M${X(-G * 0.2)},${Y(-G * 0.35)} Q${X(G * 0.2)},${Y(-G * 1.7)} ${X(G * 1.25)},${Y(-G * 2.0)} Q${X(G * 0.75)},${Y(-G * 1.3)} ${X(G * 0.75)},${Y(-G * 0.25)} Z" fill="${c.d}"/>`;
        p += `<path class="o" d="M${X(G * 0.55)},${Y(-G * 0.2)} Q${X(G * 0.9)},${Y(-G * 0.95)} ${X(G * 1.55)},${Y(-G * 1.05)} Q${X(G * 1.1)},${Y(-G * 0.6)} ${X(G * 1.0)},${Y(G * 0.05)} Z" fill="${c.d}"/>`;
        p += `<path class="rune" d="M${X(-G * 0.05)},${Y(-G * 0.5)} Q${X(G * 0.3)},${Y(-G * 1.55)} ${X(G * 1.1)},${Y(-G * 1.85)}" fill="none" stroke="${c.g}" stroke-width="2.5" stroke-linecap="round"/>`;
      }
      // Lamellen unter der Kuppel
      const lam = t >= 4 ? 3 : t >= 3 ? 2 : t >= 2 ? 1 : 0;
      for (let i = lam; i >= 1; i--) {
        p += `<ellipse class="o" cx="${X(G * 0.12 * i)}" cy="${Y(G * 0.34 * i)}" rx="${(G * (0.95 - 0.07 * i)).toFixed(1)}" ry="${(G * 0.42).toFixed(1)}" fill="${i % 2 ? c.d : c.m}"/>`;
        if (t >= 3) p += `<path d="M${X(-G * 0.7 + G * 0.12 * i)},${Y(G * 0.34 * i + G * 0.2)} Q${X(G * 0.12 * i)},${Y(G * 0.34 * i + G * 0.5)} ${X(G * 0.8 + G * 0.12 * i)},${Y(G * 0.34 * i + G * 0.2)}" fill="none" stroke="${c.t}" stroke-width="2"/>`;
      }
      // Kuppel
      p += `<ellipse class="o" cx="${x}" cy="${y}" rx="${G.toFixed(1)}" ry="${(G * 0.72).toFixed(1)}" fill="${c.m}"/>`;
      p += `<path d="M${X(-G * 0.5)},${Y(-G * 0.35)} Q${X(-G * 0.1)},${Y(-G * 0.62)} ${X(G * 0.35)},${Y(-G * 0.5)}" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>`;
      if (t >= 2) p += `<path ${t === 5 ? 'class="rune" ' : ''}d="M${X(-G * 0.8)},${y} Q${x},${Y(-G * 0.9)} ${X(G * 0.8)},${y}" fill="none" stroke="${t === 5 ? c.t : c.l}" stroke-width="${t >= 3 ? 3.5 : 2.5}"/>`;
      if (t >= 3) p += kreis(x, (y + G * 0.05).toFixed(1), (2.5 + t * 0.7).toFixed(1), c.g, t >= 4 ? 'o rune' : 'o');
      return p;
    };
    s += platte(30 + g * 0.35, -190 - g * 0.1, 0.82, 1);
    s += platte(-31 - g * 0.4, -188 - g * 0.1, 1, -1);
    // hoher Kragen ab Gold
    if (t >= 3) {
      s += `<path class="o" d="M-20,-206 Q3,-196 28,-206 L30,-194 Q3,-184 -22,-194 Z" fill="${c.d}"/>`;
      s += `<path d="M-16,-199 Q3,-190 24,-199" fill="none" stroke="${t === 5 ? c.g : c.l}" stroke-width="2" ${t === 5 ? 'class="rune"' : ''}/>`;
    }
    return s;
  }

  /* ---------- Schwert in der Scheide (kurze Schwerter, Grundpose) ---------- */
  function scheide(t) {
    const L = [80, 94, 110, 118][t + 1];
    const bw = [12, 13, 9, 10][t + 1] / 2 + 3;
    const farbe = ['#7a5232', '#5a3a20', '#4a3424', '#203d7e'][t + 1];
    const beschlag = ['#7a5232', '#a87a4a', '#8a8f9b', '#c9d3e1'][t + 1];
    let s = `<path d="M-6,-121 Q-12,-112 -16,-108" fill="none" stroke="${OL}" stroke-width="4"/>`;
    s += `<g transform="translate(-14,-112) rotate(205)">`;
    s += schwertLokal(t);
    s += `<path class="o" d="M${-bw},-11 L${bw},-11 L${bw - 1},${-L} Q0,${-L - 12} ${-bw + 1},${-L} Z" fill="${farbe}"/>`;
    s += `<path d="M${-bw + 2},-14 L${-bw + 2},${-L + 2}" stroke="#fff" stroke-width="2" opacity=".18"/>`;
    if (t >= 0) {
      s += `<path class="o" d="M${-bw},-11 L${bw},-11 L${bw},-18 L${-bw},-18 Z" fill="${beschlag}" style="stroke-width:2.5"/>`;
      s += `<path class="o" d="M${-bw + 1},${-L + 4} L${bw - 1},${-L + 4} L${bw - 1},${-L} Q0,${-L - 12} ${-bw + 1},${-L} Z" fill="${beschlag}" style="stroke-width:2.5"/>`;
    }
    if (t === 2) s += kreis(0, -L * 0.5, 3, '#5fc6ff');
    return s + `</g>`;
  }

  /* ---------- Arme ---------- */
  function arme(t, pose, haut, schwertT, kl = 'ritter') {
    const c = mat(t);
    const aermel = t < 0 ? BASIS.m : c.m;
    const hand = t <= 0 ? haut.m : c.l;
    let s = '';
    const sw = (tr) => (schwertT >= -1 ? `<g transform="${tr}">${schwertLokal(schwertT)}</g>` : '');
    const hinten = t < 0 ? BASIS.d : c.d;
    const wf = (tr, H) => (schwertT >= -1 ? `<g transform="${tr}">${waffeLokal(kl, schwertT, H)}</g>` : '');
    if (kl !== 'ritter' && pose !== 'triumph') {
      if (kl === 'magier' || kl === 'heiler') {
        s += wf('translate(56,-133)', 133);
        s += glied('M27,-190 Q62,-168 55,-136', hinten, 12) + kreis(56, -134, 7, hand);
        s += glied('M-29,-188 Q-58,-156 -30,-124', aermel, 13) + kreis(-31, -124, 7.5, hand);
      } else if (kl === 'bogenschuetze' && pose === 'schuss') {
        // gespannter Bogen, Pfeil zeigt zum Boss
        s += `<g transform="translate(84,-184) scale(-1,1)">${bogen(Math.max(-1, schwertT), 46)}</g>`;
        s += `<g class="pfeil-auf"><path d="M36,-184 L104,-184" stroke="${OL}" stroke-width="6" stroke-linecap="round"/><path d="M36,-184 L104,-184" stroke="#e8d4a8" stroke-width="2.6"/><path class="o" d="M100,-191 L116,-184 L100,-177 Z" fill="#dfe6ee" style="stroke-width:2"/></g>`;
        s += glied('M27,-190 L56,-188 L80,-184', hinten, 12) + kreis(82, -184, 7, hand);
        s += glied('M-29,-188 Q-40,-172 -8,-172 L32,-183', aermel, 13) + kreis(35, -184, 7.5, hand);
      } else if (kl === 'bogenschuetze') {
        s += glied('M27,-188 Q52,-160 30,-124', hinten, 12) + kreis(31, -124, 7, hand);
        s += wf('translate(-62,-134)', 0);
        s += glied('M-29,-188 Q-64,-166 -61,-136', aermel, 13) + kreis(-61, -134, 7.5, hand);
      } else {
        s += glied('M27,-190 Q50,-158 27,-128', hinten, 12);
        s += wf('translate(-18,-170) rotate(135)', 0);
        s += kreis(27, -128, 7, hand);
        s += glied('M-29,-188 Q-48,-172 -20,-170', aermel, 13) + kreis(-19, -170, 7.5, hand);
      }
      return s;
    }
    if (pose === 'triumph') {
      s += glied('M27,-190 L42,-226 L35,-260', t < 0 ? BASIS.d : c.d, 12);
      s += kl === 'ritter' ? sw('translate(35,-263) rotate(-6)') : wf(kl === 'magier' || kl === 'heiler' ? 'translate(39,-222) rotate(-6)' : `translate(35,-263) rotate(${kl === 'barde' ? -10 : -6})`, 70);
      s += kreis(35, -262, 7.5, hand);
      s += glied('M-29,-188 Q-62,-156 -27,-124', aermel, 13);
      s += kreis(-25, -124, 7.5, hand);
    } else if (schwertT >= -1 && schwertT <= 1) {
      // Kurzes Schwert reicht nicht bis zum Boden: steckt in der Scheide am Gürtel, Fäuste in die Hüften
      s += glied('M27,-188 Q52,-160 30,-124', t < 0 ? BASIS.d : c.d, 12);
      s += scheide(schwertT);
      s += glied('M-29,-188 Q-58,-156 -30,-124', aermel, 13);
      s += kreis(31, -124, 7, hand) + kreis(-31, -124, 7.5, hand);
    } else {
      s += sw('translate(6,-141) rotate(180)');
      s += glied('M27,-188 Q44,-162 14,-142', t < 0 ? BASIS.d : c.d, 12);
      s += glied('M-29,-188 Q-46,-158 -3,-142', aermel, 13);
      s += kreis(13, -142, 7, hand) + kreis(-2, -142, 7, hand);
    }
    return s;
  }

  /* ---------- Kopf ---------- */
  function kopf(look, t, pose) {
    const haut = HAUT[look.haut] || HAUT[0];
    const haar = HAAR[look.haar] || HAAR[0];
    let s = '<g class="kopf-g">';
    // Haare hinten (wehen)
    if (look.geschlecht === 'heldin') {
      s += `<path class="o haar" d="M-10,-240 Q-32,-228 -30,-198 Q-29,-180 -40,-164 Q-20,-168 -13,-186 Q-6,-204 -2,-230 Z" fill="${haar}"/>`;
    } else {
      s += `<path class="o haar" d="M-12,-238 Q-26,-234 -28,-222 Q-20,-226 -13,-224 Z" fill="${haar}"/>`;
    }
    s += `<rect class="o" x="-4" y="-207" width="14" height="13" fill="${haut.d}"/>`;
    s += `<ellipse class="o" cx="3" cy="-221" rx="17" ry="21" fill="${haut.m}"/>`;
    s += `<path d="M-8,-238 Q-16,-226 -12,-204 Q-6,-202 -2,-201 Q-12,-215 -8,-238 Z" fill="${haut.d}"/>`;
    s += `<ellipse class="o" cx="-11" cy="-218" rx="3.6" ry="5.5" fill="${haut.m}"/>`;
    // Gesicht, leicht nach rechts gedreht
    s += `<path d="M-5,-227 L3,-224 M9,-224 L16,-227" stroke="${OL}" stroke-width="2.8" stroke-linecap="round"/>`;
    s += kreis(-1, -219, 2.3, OL, '') + kreis(12, -219, 2, OL, '');
    s += `<g class="augenglanz"><circle cx="-1" cy="-219" r="5" fill="#fff3b0" opacity=".55"/><circle cx="12" cy="-219" r="4.5" fill="#fff3b0" opacity=".55"/><circle cx="0" cy="-220" r="1" fill="#fff"/><circle cx="12.7" cy="-220" r=".9" fill="#fff"/></g>`;
    s += `<path d="M17,-220 L21,-212 L16,-211" fill="none" stroke="${OL}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (pose === 'triumph') s += `<path class="o" d="M3,-208 Q9,-199 16,-208 Z" fill="#7a2a2a" style="stroke-width:2"/>`;
    else s += `<path d="M4,-206 L14,-207" stroke="${OL}" stroke-width="2.2" stroke-linecap="round"/>`;
    // Haare oben
    if (t < 0 || t === 0) {
      s += `<path class="o" d="M-15,-226 Q-16,-248 4,-247 Q22,-246 21,-229 Q14,-237 6,-233 Q-2,-239 -8,-232 Q-12,-230 -15,-226 Z" fill="${haar}"/>`;
    }
    s += helm(t);
    return s + '</g>';
  }

  function helm(t) {
    if (t < 0) return '';
    const c = mat(t);
    let s = '';
    const kuppel = `<path class="o" d="M-19,-226 Q-18,-253 3,-254 Q24,-253 23,-226 Z" fill="${c.m}"/><path d="M-12,-250 Q-18,-240 -17,-227 L-9,-227 Q-10,-240 -6,-251 Z" fill="${c.d}"/>`;
    const rand = `<rect class="o" x="-21" y="-229" width="46" height="6" rx="2" fill="${c.d}"/>`;
    const nase = `<rect class="o" x="11" y="-226" width="5" height="15" fill="${c.d}"/>`;
    if (t === 0) {
      s += `<path class="o" d="M-18,-228 Q-17,-251 3,-252 Q23,-251 22,-228 Z" fill="${c.m}"/>`;
      s += `<path d="M3,-251 L3,-229 M-9,-248 Q-14,-238 -13,-229" fill="none" stroke="${c.l}" stroke-width="1.6" stroke-dasharray="3 3"/>`;
      s += `<path class="o" d="M-19,-232 L-21,-210 Q-15,-203 -8,-210 L-7,-231 Z" fill="${c.d}"/>`;
      s += `<path d="M-14,-208 Q-10,-200 -4,-199" fill="none" stroke="#3b2a1a" stroke-width="1.6"/>`;
      s += `<path class="o" d="M-19,-231 L22,-231 Q30,-230 32,-224 L-19,-226 Z" fill="${c.d}"/>`;
      s += kreis(3, -253, 3, c.d);
      return s;
    }
    if (t === 2) {
      s += `<g class="busch"><path class="o" d="M2,-252 C-4,-292 -52,-298 -66,-258 C-46,-272 -20,-266 -4,-246 Z" fill="${c.t}"/><path d="M-4,-258 C-12,-282 -40,-286 -54,-266" fill="none" stroke="#5f8ae0" stroke-width="3"/></g>`;
      s += `<path class="o" d="M-21,-230 L-26,-204 L-10,-201 L-10,-228 Z" fill="${c.d}"/>`;
    }
    if (t === 3) {
      // große Flügel
      s += `<path class="o" d="M-14,-236 C-44,-246 -66,-270 -64,-302 C-54,-286 -46,-282 -40,-284 C-42,-274 -38,-266 -30,-262 C-34,-256 -28,-250 -10,-246 Z" fill="#f4f1e6"/>`;
      s += `<path d="M-24,-252 C-38,-260 -48,-272 -52,-286 M-20,-246 C-32,-250 -40,-258 -44,-266" fill="none" stroke="#c9c2ad" stroke-width="2"/>`;
      s += `<path class="o" d="M20,-238 C40,-248 54,-268 52,-292 C44,-278 38,-276 34,-276 C34,-268 30,-260 16,-248 Z" fill="#e4e0d2"/>`;
    }
    if (t === 5) {
      // Hörner und ein Kamm aus Sternenlicht
      s += `<path class="o" d="M-14,-240 Q-50,-244 -62,-290 Q-44,-268 -12,-254 Z" fill="${c.t}"/>`;
      s += `<path class="o" d="M20,-242 Q48,-252 52,-288 Q38,-266 16,-254 Z" fill="#e0a83a"/>`;
      s += `<g class="busch"><path class="o" d="M-6,-252 C-16,-286 2,-300 -4,-334 C16,-306 26,-282 14,-252 Z" fill="${c.g}"/><path d="M0,-256 C-6,-280 4,-294 2,-316 C12,-296 16,-278 10,-256 Z" fill="#fff" opacity=".6"/></g>`;
    }
    if (t === 1) {
      // Spangenhelm: spitz zulaufend, mit Nieten und langem Nasal
      s += `<path class="o" d="M-19,-226 Q-17,-248 3,-270 Q23,-248 23,-226 Z" fill="${c.m}"/>`;
      s += `<path d="M-12,-245 Q-17,-236 -17,-227 L-9,-227 Q-9,-240 -2,-258 Z" fill="${c.d}"/>`;
      s += `<path d="M3,-268 L3,-229 M-8,-250 L-11,-229 M14,-250 L17,-229" stroke="${c.d}" stroke-width="2.5"/>`;
      s += rand + `<rect class="o" x="11" y="-226" width="5" height="20" rx="1.5" fill="${c.d}"/>`;
      for (let x = -16; x <= 22; x += 6.5) s += kreis(x, -226, 1.4, c.l, '');
      return s;
    }
    s += kuppel + rand;
    if (t === 2) {
      s += `<path class="o" d="M-19,-226 L-19,-208 L-9,-205 L-8,-226 Z" fill="${c.m}"/>`;
      // hochgeklapptes Visier mit Sehschlitzen
      s += `<path class="o" d="M-17,-234 Q4,-244 28,-238 L34,-248 Q6,-258 -14,-246 Z" fill="${c.l}"/>`;
      s += `<path d="M-6,-244 L22,-245 M-4,-249 L24,-250" stroke="${OL}" stroke-width="2" stroke-linecap="round"/>`;
      s += kreis(-15, -238, 3, c.d);
    }
    if (t === 3) s += nase + `<path d="M-14,-240 Q3,-250 20,-240" fill="none" stroke="${c.d}" stroke-width="2"/>` + kreis(12, -240, 3.5, c.g);
    if (t === 4) {
      // Krone aus Kristallzacken
      s += `<path class="o" d="M-18,-240 L-34,-272 L-10,-248 Z" fill="${c.d}"/><path class="o" d="M22,-242 L36,-270 L16,-250 Z" fill="${c.d}"/>`;
      s += `<path class="o" d="M-10,-250 L-10,-290 L0,-252 Z" fill="${c.l}"/><path class="o" d="M-1,-253 L7,-318 L15,-252 Z" fill="${c.l}"/><path class="o" d="M11,-251 L22,-290 L22,-247 Z" fill="${c.l}"/>`;
      s += `<path d="M6,-256 L7,-308 M-7,-254 L-9,-282" stroke="#fff" stroke-width="1.8" opacity=".85"/>`;
      s += nase + kreis(13, -240, 4, c.g, 'o rune');
    }
    if (t === 5) {
      s += `<path d="M-19,-229 L25,-229" stroke="${c.t}" stroke-width="2.5"/>`;
      s += `<path class="o rune" d="M12,-250 L14,-243 L21,-242 L15,-238 L17,-231 L12,-235 L7,-231 L9,-238 L3,-242 L10,-243 Z" fill="${c.t}"/>`;
      s += `<rect class="o" x="11" y="-226" width="5" height="15" fill="${c.t}"/>`;
    }
    return s;
  }

  /* ---------- Begleiter ---------- */
  function begleiter(t) {
    if (t < 0) return '';
    // Begleiter wachsen mit der Stufe; Phönix und Drache schweben frei
    const k = [0.95, 1.05, 1.15, 1.3, 1.3, 1.35][t];
    const fliegt = t >= 4;
    const dy = fliegt ? -40 : 18 * (k - 1);
    let s = `<g transform="translate(${fliegt ? -96 : -104},0)">`;
    if (fliegt) {
      s += `<ellipse cx="0" cy="-2" rx="${16 * k}" ry="4" fill="#000" opacity=".22"/>`;
    } else {
      s += `<path class="o" d="M-26,0 L-21,-14 L-5,-19 L15,-16 L23,0 Z" fill="#6c6f7d"/><path d="M-5,-19 L15,-16 L10,-10 L-4,-12 Z" fill="#8a8d9b"/>`;
    }
    s += `<g class="${fliegt ? 'begl-flug' : 'begl'}"><g transform="translate(0,${dy.toFixed(1)}) scale(${k})">`;
    if (t === 0) {
      // Spatz
      s += `<path class="o" d="M-12,-30 L-24,-26 L-12,-22 Z" fill="#6b4426"/>`;
      s += `<ellipse class="o" cx="0" cy="-30" rx="13" ry="11" fill="#9a6a3a"/><ellipse cx="3" cy="-26" rx="8" ry="6" fill="#e3c99a"/>`;
      s += kreis(8, -42, 8, '#9a6a3a') + `<path class="o" d="M15,-44 L22,-41 L15,-39 Z" fill="#f0a030" style="stroke-width:2"/>`;
      s += kreis(10, -44, 1.8, OL, '') + `<path class="o" d="M-8,-34 Q0,-26 6,-32 Q-2,-36 -8,-34 Z" fill="#6b4426" style="stroke-width:2"/>`;
    } else if (t === 1) {
      // Hase
      s += `<ellipse class="o" cx="0" cy="-30" rx="14" ry="13" fill="#ece6da"/>`;
      s += `<ellipse class="o" cx="2" cy="-66" rx="4.5" ry="14" fill="#ece6da" transform="rotate(-12 2 -66)"/><ellipse class="o" cx="12" cy="-64" rx="4.5" ry="13" fill="#ece6da" transform="rotate(14 12 -64)"/>`;
      s += `<ellipse cx="2" cy="-66" rx="2" ry="9" fill="#f2b6c0" transform="rotate(-12 2 -66)"/>`;
      s += kreis(7, -47, 10, '#ece6da') + kreis(10, -49, 1.9, OL, '') + kreis(16, -45, 1.8, '#e88a9a', '');
      s += kreis(-13, -24, 4, '#fff');
    } else if (t === 2) {
      // Eule (aus dem Stiltest)
      s += `<ellipse class="o" cx="0" cy="-34" rx="13" ry="16" fill="#8a6440"/><path d="M-7,-28 Q0,-20 7,-28 Q0,-24 -7,-28 Z" fill="#c9a77a"/>`;
      s += `<path class="o" d="M-11,-46 L-8,-56 L-3,-47 Z" fill="#8a6440"/><path class="o" d="M11,-46 L8,-56 L3,-47 Z" fill="#8a6440"/>`;
      s += kreis(-5, -40, 4.5, '#f6d35a') + kreis(5, -40, 4.5, '#f6d35a') + kreis(-5, -40, 1.8, OL, '') + kreis(5, -40, 1.8, OL, '');
      s += `<path class="o" d="M-2,-35 L0,-31 L2,-35 Z" fill="#e0b23c" style="stroke-width:1.5"/>`;
    } else if (t === 3) {
      // Fuchs
      s += `<path class="o" d="M-10,-20 C-30,-20 -40,-34 -30,-46 C-26,-36 -18,-32 -8,-30 Z" fill="#e07a2e"/><path d="M-30,-46 C-34,-40 -33,-35 -28,-32 C-30,-38 -29,-42 -30,-46 Z" fill="#fff"/>`;
      s += `<path class="o" d="M-10,-16 Q-12,-40 2,-44 Q14,-40 12,-16 Z" fill="#e07a2e"/><path d="M-2,-18 Q-4,-34 4,-38 Q8,-30 6,-18 Z" fill="#fff4e4"/>`;
      s += `<path class="o" d="M-6,-50 L-6,-66 L2,-56 L10,-66 L12,-50 Q20,-46 24,-44 Q16,-38 4,-40 Q-6,-42 -6,-50 Z" fill="#e07a2e"/>`;
      s += `<path d="M12,-46 Q20,-45 24,-44 Q16,-40 10,-41 Z" fill="#fff4e4"/>` + kreis(24, -44, 2.2, OL, '') + kreis(7, -51, 1.9, OL, '');
    } else if (t === 4) {
      // Phönix mit Flammenflügeln
      s += `<path class="o" d="M-10,-26 Q-40,-14 -56,-2 Q-38,-8 -30,-6 Q-46,6 -52,16 Q-30,2 -12,-18 Z" fill="#ff8a2e"/>`;
      s += `<path d="M-14,-24 Q-36,-12 -46,-2" fill="none" stroke="#fff3a0" stroke-width="2"/>`;
      s += `<g class="fluegel-r"><path class="o" d="M4,-36 Q18,-74 44,-82 Q34,-66 46,-62 Q30,-54 40,-44 Q22,-42 8,-28 Z" fill="#ffb02e"/><path d="M8,-36 Q20,-62 36,-72" fill="none" stroke="#fff3a0" stroke-width="2.5"/></g>`;
      s += `<g class="fluegel-l"><path class="o" d="M-4,-36 Q-22,-70 -46,-76 Q-36,-62 -48,-56 Q-32,-50 -40,-40 Q-22,-40 -8,-28 Z" fill="#e8452e"/></g>`;
      s += `<g class="flamme"><path class="o" d="M-2,-50 L-8,-68 L0,-60 L4,-74 L8,-58 L16,-66 L12,-48 Z" fill="#ffb02e"/><path d="M2,-52 L4,-64 L8,-54 Z" fill="#fff3a0"/></g>`;
      s += `<path class="o" d="M-12,-30 L-28,-34 L-22,-26 L-30,-20 L-12,-22 Z" fill="#ffb02e"/>`;
      s += `<ellipse class="o" cx="0" cy="-30" rx="13" ry="12" fill="#e8452e"/>` + kreis(6, -44, 9, '#e8452e');
      s += `<path class="o" d="M14,-46 L22,-43 L14,-40 Z" fill="#ffd24a" style="stroke-width:2"/>` + kreis(8, -46, 2, OL, '');
      s += `<path class="o" d="M-8,-34 Q2,-22 8,-30 Q0,-38 -8,-34 Z" fill="#ffb02e" style="stroke-width:2"/>`;
      s += kreis(-16, -50, 1.8, '#ffd24a', 'funkeln') + kreis(20, -58, 1.5, '#ffd24a', 'funkeln');
    } else {
      // Drachenküken
      s += `<path class="o" d="M-10,-20 Q-30,-18 -36,-30 L-30,-28 L-34,-36 Q-22,-26 -8,-28 Z" fill="#6a4ab8"/>`;
      s += `<g class="fluegel-l"><path class="o" d="M-6,-40 Q-30,-84 -56,-82 L-48,-70 L-60,-64 L-46,-56 L-54,-46 L-38,-44 Q-22,-36 -6,-32 Z" fill="#8d6fe0"/><path d="M-8,-38 L-50,-76 M-10,-36 L-52,-60 M-12,-34 L-44,-46" stroke="#5a3fa8" stroke-width="1.6"/></g>`;
      s += `<g class="fluegel-r"><path class="o" d="M6,-40 Q22,-80 44,-86 L40,-72 L52,-70 L42,-60 L50,-52 L34,-50 Q20,-40 8,-34 Z" fill="#7a5cd0"/></g>`;
      s += `<ellipse class="o" cx="0" cy="-30" rx="13" ry="13" fill="#6a4ab8"/><ellipse cx="3" cy="-26" rx="7" ry="8" fill="#f0d070"/>`;
      s += `<path class="o" d="M-2,-46 Q6,-58 18,-52 Q26,-50 26,-44 Q20,-38 6,-40 Q-4,-40 -2,-46 Z" fill="#6a4ab8"/>`;
      s += `<path class="o" d="M2,-54 L-2,-64 L6,-56 Z M10,-55 L10,-66 L14,-55 Z" fill="#f0d070" style="stroke-width:2"/>`;
      s += kreis(12, -48, 2.6, '#9ff3ff', 'o rune');
      s += `<g class="flamme"><path class="o" d="M26,-45 Q36,-52 46,-44 Q40,-44 44,-38 Q36,-40 34,-34 Q30,-42 26,-41 Z" fill="#9ff3ff" style="stroke-width:2"/><path d="M30,-44 Q36,-46 40,-43" fill="none" stroke="#fff" stroke-width="1.6"/></g>`;
    }
    return s + `</g></g></g>`;
  }

  /* ---------- Effekte für den Heldenglanz ---------- */
  function effekteHinten(id) {
    let strahlen = '';
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2, b = a + 0.12;
      const r = 260;
      strahlen += `<path d="M0,0 L${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)} L${(Math.cos(b) * r).toFixed(1)},${(Math.sin(b) * r).toFixed(1)} Z"/>`;
    }
    return (
      `<defs><radialGradient id="${id}-aura"><stop offset="0" stop-color="#fff3b0" stop-opacity=".95"/><stop offset=".45" stop-color="#ffd24a" stop-opacity=".55"/><stop offset="1" stop-color="#ffb02e" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="${id}-strahl"><stop offset="0" stop-color="#fff6c8" stop-opacity=".9"/><stop offset="1" stop-color="#ffd24a" stop-opacity="0"/></radialGradient></defs>` +
      `<g class="strahlen" transform="translate(0,-170)"><g class="strahlen-dreh" fill="url(#${id}-strahl)">${strahlen}</g></g>` +
      `<ellipse class="aura" cx="0" cy="-150" rx="130" ry="185" fill="url(#${id}-aura)"/>`
    );
  }
  function effekteVorne() {
    let f = '<g class="funken">';
    const pos = [[-60, -40], [-40, -120], [52, -60], [70, -150], [-70, -190], [30, -10], [-20, -230], [60, -230], [-55, -90], [44, -120]];
    pos.forEach(([x, y], k) => {
      f += `<circle cx="${x}" cy="${y}" r="${2 + (k % 3)}" fill="${k % 2 ? '#ffcf5a' : '#fff3b0'}" style="animation-delay:${(k * 0.37).toFixed(2)}s"/>`;
    });
    return f + '</g>';
  }

  /* ---------- Zusammensetzen ---------- */
  // opts: { look:{geschlecht,haut,haar}, ausr:{kopf,brust,beine,fuesse,haende,begleiter}, pose:'grund'|'triumph', id, viewBox, effekte }
  HK.grafik.held = function (opts) {
    const look = opts.look || { geschlecht: 'held', haut: 0, haar: 0 };
    const a = Object.assign({ kopf: -1, brust: -1, beine: -1, fuesse: -1, haende: -1, begleiter: -1 }, opts.ausr || {});
    const pose = opts.pose || 'grund';
    const kl = opts.heldenKlasse || 'ritter';
    const id = opts.id || 'held';
    const vb = opts.viewBox || '-175 -400 350 410';
    const haut = HAUT[look.haut] || HAUT[0];
    let s = `<svg class="held-svg ${opts.klasse || ''}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">`;
    if (opts.effekte !== false) s += effekteHinten(id);
    s += `<ellipse cx="-6" cy="0" rx="70" ry="9" fill="#000" opacity=".28"/>`;
    s += begleiter(a.begleiter);
    s += `<g class="koerper">`;
    s += umhang(a.brust);
    s += beine(a.beine) + stiefel(a.fuesse);
    s += `<g class="atmen">`;
    s += rumpf(a.brust);
    s += kopf(look, a.kopf, pose);
    s += arme(a.brust, pose, haut, a.haende, kl);
    s += schultern(a.brust);
    s += `</g></g>`;
    if (opts.effekte !== false) s += effekteVorne();
    return s + `</svg>`;
  };

  HK.grafik.waffe = function (t, kl) {
    if (!kl || kl === 'ritter') return HK.grafik.schwert(t);
    if (kl === 'bogenschuetze') return `<svg viewBox="-62 -102 84 204" xmlns="http://www.w3.org/2000/svg">${bogen(t)}</svg>`;
    if (kl === 'barde') return `<svg viewBox="-50 -125 100 180" xmlns="http://www.w3.org/2000/svg">${laute(t)}</svg>`;
    return `<svg viewBox="-55 -185 110 215" xmlns="http://www.w3.org/2000/svg">${stab(t, kl, 22)}</svg>`;
  };
  HK.grafik.schwert = function (t) {
    return `<svg viewBox="-50 -165 100 195" xmlns="http://www.w3.org/2000/svg"><g transform="translate(0,6)">${schwertLokal(t)}</g></svg>`;
  };

  // Ausschnitt des Helden für die Truhe, auf den Platz des neuen Gegenstands gezoomt
  const AUSSCHNITT = {
    kopf: '-100 -345 200 160',
    brust: '-100 -240 200 165',
    beine: '-70 -130 140 125',
    fuesse: '-70 -52 140 58',
    begleiter: '-185 -175 170 182',
  };
  HK.grafik.itemVorschau = function (slot, tier, look, kl) {
    if (slot === 'haende') return HK.grafik.waffe(tier, kl);
    if (slot === 'begleiter') return `<svg viewBox="${tier >= 4 ? '-175 -150 150 158' : '-152 -108 96 114'}" xmlns="http://www.w3.org/2000/svg">${begleiter(tier)}</svg>`;
    const ausr = { kopf: -1, brust: -1, beine: -1, fuesse: -1, haende: -1, begleiter: -1 };
    ausr[slot] = tier;
    if (slot === 'brust') ausr.haende = -2; // kein Schwert im Weg
    return HK.grafik.held({ look, ausr, effekte: false, viewBox: AUSSCHNITT[slot], id: 'vorschau', heldenKlasse: kl });
  };
})();
