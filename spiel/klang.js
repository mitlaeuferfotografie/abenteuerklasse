/* Heldenklasse – Klänge, synthetisch erzeugt (keine Dateien nötig). Standardmäßig aus. */
(function () {
  const HK = (window.HK = window.HK || {});
  let ctx = null;
  const an = () => HK.zustand && HK.zustand.ton;
  const laut = () => (HK.zustand ? HK.zustand.lautstaerke : 0.6);

  function c() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      ctx = new A();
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
    o.connect(g).connect(a.destination);
    o.start(t0);
    o.stop(t0 + dauer + 0.05);
  }
  const HOEHE = { willenskraft: 660, mut: 784, fokus: 880, teamgeist: 988 };

  HK.klang = {
    punkt(wert) { if (!an()) return; const f = HOEHE[wert] || 880; ton(f, 0, 0.18, 'sine', 0.18); ton(f * 1.5, 0.06, 0.2, 'sine', 0.1); },
    krone() { if (!an()) return; [1047, 1319, 1568].forEach((f, i) => ton(f, i * 0.06, 0.25, 'triangle', 0.12)); },
    zaehl() { if (!an()) return; ton(1200, 0, 0.05, 'square', 0.04); },
    wuerfel() { if (!an()) return; for (let i = 0; i < 8; i++) ton(300 + Math.random() * 300, i * 0.07, 0.04, 'square', 0.05); },
    treffer() { if (!an()) return; ton(180, 0, 0.3, 'sawtooth', 0.2, 60); ton(90, 0, 0.35, 'sine', 0.3, 40); },
    zauber() { if (!an()) return; ton(220, 0, 0.8, 'sine', 0.16, 880); [1175, 1397, 1760].forEach((f, i) => ton(f, 0.35 + i * 0.12, 0.25, 'sine', 0.08)); },
    pfeil() { if (!an()) return; ton(1400, 0, 0.16, 'triangle', 0.14, 300); ton(160, 0, 0.12, 'square', 0.06); },
    licht() { if (!an()) return; [523, 659, 784, 1047, 1319].forEach((f, i) => ton(f, i * 0.1, 0.7, 'sine', 0.1)); },
    laute() { if (!an()) return; [392, 494, 587, 784, 587, 784].forEach((f, i) => { ton(f, i * 0.13, 0.4, 'triangle', 0.18); ton(f * 2, i * 0.13, 0.2, 'sine', 0.05); }); },
    fanfare() { if (!an()) return; [[523, 0], [659, 0.14], [784, 0.28], [1047, 0.42]].forEach(([f, t]) => { ton(f, t, 0.3, 'triangle', 0.2); ton(f / 2, t, 0.3, 'square', 0.05); }); ton(1047, 0.56, 0.7, 'triangle', 0.22); },
    truhe() { if (!an()) return; for (let i = 0; i < 10; i++) ton(900 + i * 140, i * 0.045, 0.2, 'sine', 0.1); },
    sieg() { if (!an()) return; [[392, 0], [523, 0.18], [659, 0.36], [784, 0.54], [659, 0.72], [784, 0.86]].forEach(([f, t]) => ton(f, t, 0.35, 'triangle', 0.22)); ton(1047, 1.0, 1.0, 'triangle', 0.25); },
    dunkel() { if (!an()) return; ton(110, 0, 1.2, 'sawtooth', 0.12, 70); },
    klick() { if (!an()) return; ton(700, 0, 0.05, 'sine', 0.08); },
    test() { const v = HK.zustand.ton; HK.zustand.ton = true; this.punkt('fokus'); HK.zustand.ton = v; },
  };
})();
