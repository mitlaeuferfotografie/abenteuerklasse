/* Abenteuerklasse – Spieldaten. Alles, was die Lehrkraft später anpassen möchte, steht hier. */
(function () {
  const HK = (window.HK = window.HK || {});

  HK.WERTE = [
    { id: 'willenskraft', name: 'Willenskraft', farbe: '#8a4fd0', tipp: 'Rücksicht nehmen, leise sein, nicht reinrufen', satz: 'Ich möchte reinrufen, aber ich halte mich zurück.' },
    { id: 'mut', name: 'Mut', farbe: '#e0463a', tipp: 'Mitmachen, sich etwas trauen, vor anderen sprechen oder singen', satz: 'Ich probiere es, auch wenn es schwer ist.' },
    { id: 'fokus', name: 'Fokus', farbe: '#2f7fd8', tipp: 'Gut zuhören und konzentriert bei der Sache bleiben', satz: 'Augen und Ohren sind ganz bei der Sache.' },
    { id: 'teamgeist', name: 'Teamgeist', farbe: '#3aa35a', tipp: 'Einander helfen und zusammenarbeiten', satz: 'Wir schaffen es gemeinsam.' },
  ];
  HK.wert = (id) => HK.WERTE.find((w) => w.id === id);

  HK.KLASSEN = [
    { id: 'ritter', name: 'Ritter', nameW: 'Ritterin', lieblingswert: 'mut', aktiv: true, kraft: { name: 'Mutschlag', text: 'Der Angriff macht heute doppelten Schaden.' } },
    { id: 'magier', name: 'Magier', nameW: 'Magierin', lieblingswert: 'willenskraft', aktiv: true, kraft: { name: 'Sternenzauber', text: 'Das Teil aus der nächsten Truhe ist eine Stufe besser.' } },
    { id: 'bogenschuetze', name: 'Bogenschütze', nameW: 'Bogenschützin', lieblingswert: 'fokus', aktiv: true, kraft: { name: 'Meisterschuss', text: 'Alle Punkte treffen die Schwachstelle, und zwar mit dreifachem Schaden.' } },
    { id: 'heiler', name: 'Heiler', nameW: 'Heilerin', lieblingswert: 'teamgeist', aktiv: true, kraft: { name: 'Heilende Hand', text: 'Fehlt ein Punkt zum Stundenziel, wird er geschenkt. Sonst gibt es 2 Punkte extra.' } },
    { id: 'barde', name: 'Barde', nameW: 'Bardin', lieblingswert: 'harmonie', aktiv: true, kraft: { name: 'Siegeslied', text: '3 Punkte extra, auch wenn der Bonus schon voll ist.' } },
  ];

  // Fähigkeiten: eine je Klasse, die Wirkung steht in logik.js (auswerten, truheZiehen)
  HK.kraft = (id) => (HK.KLASSEN.find((x) => x.id === id) || HK.KLASSEN[0]).kraft;
  HK.klassenName = (id, look) => { const k = HK.KLASSEN.find((x) => x.id === id) || HK.KLASSEN[0]; return look && look.geschlecht === 'heldin' ? k.nameW : k.name; };

  // Richtwerte, nach der Testphase anpassen
  HK.REGELN = {
    grundMax: 10, // höchstens 10 Grundpunkte pro Stunde
    bonusMax: 4, // höchstens +4 Boni pro Stunde
    levelMax: 40,
    kraftStunden: 3, // nach so vielen Stunden mit Punkten ist die Fähigkeit aufgeladen
    zielPunkte: 3, // gemeinsames Stundenziel: so viele Punkte im gewählten Wert
    zielBonus: 2, // dafür gibt es diesen Bonus und einen Stern im Abenteuerbuch
    rueckgaengigSek: 10,
    lehrerOffenMin: 60, // Lehrermodus bleibt während der Stunde offen
    sperreLeerlaufMin: 3, // außerhalb der Stunde
    extraTruheTage: 21, // Boss in unter drei Wochen besiegt
  };

  HK.PLAETZE = [
    { id: 'kopf', name: 'Kopf' },
    { id: 'brust', name: 'Brust' },
    { id: 'beine', name: 'Beine' },
    { id: 'fuesse', name: 'Füße' },
    { id: 'haende', name: 'Hände' },
    { id: 'begleiter', name: 'Begleiter' },
  ];

  HK.SELTENHEIT = [
    { id: 'gewoehnlich', name: 'Gewöhnlich', farbe: '#d6d6d6' },
    { id: 'gewoehnlich', name: 'Gewöhnlich', farbe: '#d6d6d6' },
    { id: 'selten', name: 'Selten', farbe: '#3b8cff' },
    { id: 'episch', name: 'Episch', farbe: '#a04ce0' },
    { id: 'episch', name: 'Episch', farbe: '#a04ce0' },
    { id: 'legendaer', name: 'Legendär', farbe: '#ff8a1e' },
  ];

  // Ausrüstungsreihe Ritter. Bonus: {art:'wert', wert} = +1, wenn der Wert in der Stunde Punkte bekam
  // {art:'schaden', n} = Extra-Schaden am Boss, {art:'truhe'} = bessere Chancen in der Truhe
  const W = (wert) => ({ art: 'wert', wert });
  const S = (n) => ({ art: 'schaden', n });
  const T = { art: 'truhe' };
  HK.AUSRUESTUNG = {
    kopf: [
      ['Lederkappe'], ['Eisenhelm'], ['Stahlhelm mit Federbusch', W('fokus')], ['Goldener Flügelhelm', W('mut')],
      ['Kristallhelm des Lauschens', W('fokus')], ['Sternenhelm', W('fokus')],
    ],
    brust: [
      ['Lederwams'], ['Kettenhemd'], ['Stahlharnisch', W('mut')], ['Goldharnisch', S(2)],
      ['Kristallharnisch', W('teamgeist')], ['Sternenharnisch', W('mut')],
    ],
    beine: [
      ['Lederhose'], ['Eisenschienen'], ['Stahlbeinlinge', S(1)], ['Goldene Beinschienen', W('teamgeist')],
      ['Kristallbeinschienen', S(2)], ['Sternenbeinschienen', W('willenskraft')],
    ],
    fuesse: [
      ['Lederstiefel'], ['Eisenstiefel'], ['Stiefel der Stille', W('willenskraft')], ['Goldene Glücksstiefel', T],
      ['Kristallstiefel', W('willenskraft')], ['Sternenstiefel', W('teamgeist')],
    ],
    haende: [
      ['Knappenschwert'], ['Eisenschwert'], ['Stahlklinge', S(1)], ['Goldenes Schwert', S(2)],
      ['Kristallklinge', W('mut')], ['Sternenklinge', S(3)],
    ],
    begleiter: [
      ['Spatz Pieps'], ['Hase Hoppel'], ['Eule Nachtauge', W('fokus')], ['Fuchs Flink', T],
      ['Phönixküken', W('mut')], ['Drachenküken', S(2)],
    ],
  };
  // Klassenwaffen ersetzen beim Platz „Hände“ das Schwert des Ritters
  HK.WAFFEN = {
    magier: [['Lehrlingsstab'], ['Eisenstab'], ['Stahlstab mit Saphir', S(1)], ['Goldener Mondstab', S(2)], ['Kristallstab', W('willenskraft')], ['Sternenstab', S(3)]],
    bogenschuetze: [['Jagdbogen'], ['Eisenbogen'], ['Stahl-Reflexbogen', S(1)], ['Goldener Schwingenbogen', S(2)], ['Kristallbogen', W('fokus')], ['Sternenbogen', S(3)]],
    heiler: [['Blätterstab'], ['Eisenring-Stab'], ['Stahlstab mit Herzstein', S(1)], ['Goldener Flügelstab', S(2)], ['Kristallblütenstab', W('teamgeist')], ['Sonnenstab', S(3)]],
    barde: [['Kleine Laute'], ['Wanderlaute'], ['Stahlsaitenlaute', S(1)], ['Goldene Laute', S(2)], ['Kristalllaute', W('mut')], ['Sternenlaute', S(3)]],
  };
  // Magier und Heiler tragen Roben statt Beinschienen; die Boni bleiben gleich
  HK.ROBEN = ['Lederrobe', 'Eisenrobe', 'Stahlrobe', 'Goldrobe', 'Kristallrobe', 'Sternenrobe'];
  HK.item = (slot, tier, klasse) => {
    const e = slot === 'haende' && HK.WAFFEN[klasse] ? HK.WAFFEN[klasse][tier] : HK.AUSRUESTUNG[slot][tier];
    const robe = slot === 'beine' && (klasse === 'magier' || klasse === 'heiler');
    return { slot, tier, name: robe ? HK.ROBEN[tier] : e[0], bonus: e[1] || null, seltenheit: HK.SELTENHEIT[tier] };
  };
  HK.bonusText = (b) => {
    if (!b) return 'nur Aussehen';
    if (b.art === 'wert') return `+1 ${HK.wert(b.wert).name}, wenn ihr darin Punkte sammelt`;
    if (b.art === 'schaden') return `+${b.n} Schaden am Boss`;
    return 'bessere Chancen in der Truhe';
  };
  HK.SET = { name: 'Sternenwächter-Set', plaetze: ['kopf', 'brust', 'beine', 'fuesse', 'haende'], stufe: 5, bonus: 2 };

  // Würfel-Ereignisse: nur Herausforderungen, nie ein Verlust
  HK.EREIGNISSE = [
    { id: 'doppelt-fokus', wert: 'fokus', titel: 'Fokus zählt doppelt!', text: 'Augen und Ohren ganz bei der Sache.' },
    { id: 'doppelt-mut', wert: 'mut', titel: 'Mut zählt doppelt!', text: 'Traut euch heute etwas.' },
    { id: 'doppelt-willenskraft', wert: 'willenskraft', titel: 'Willenskraft zählt doppelt!', text: 'Wer sich zurückhält, ist heute besonders stark.' },
    { id: 'doppelt-teamgeist', wert: 'teamgeist', titel: 'Teamgeist zählt doppelt!', text: 'Helft einander.' },
    { id: 'vier', titel: 'Die Vier-Werte-Probe', text: 'Schafft ihr Punkte in allen vier Werten? Dann gibt es +3 Bonus.' },
    { id: 'glueck', titel: 'Glückstag!', text: 'Die nächste Truhe enthält mindestens etwas Seltenes.' },
  ];

  HK.BOSSE = {
    bruellgrimm: {
      name: 'Brüllgrimm',
      titel: 'der Donnerriese',
      schwaeche: 'willenskraft',
      spruch: 'HÖRT IHR MICH?! Mein Gebrüll sprengt eure Burg in Stücke!',
      sieg: 'Brüllgrimm zerfällt zu einem Haufen stiller Steine.',
    },
    schattenritter: {
      name: 'Schattenritter',
      titel: 'der Ritter der Angst',
      schwaeche: 'mut',
      spruch: 'Ihr traut euch ja doch nicht. Bleibt lieber still in eurer Ecke …',
      sieg: 'Der Schattenritter löst sich in Licht auf. Zurück bleibt nur eine leere Rüstung.',
    },
    zwietracht: {
      name: 'Zwietracht',
      titel: 'der zweiköpfige Drache',
      schwaeche: 'teamgeist',
      spruch: 'MEINS! – Nein, MEINS! – Ach, ihr streitet euch doch sowieso!',
      sieg: 'Die beiden Köpfe vertragen sich und Zwietracht fliegt friedlich davon.',
    },
    morwen: {
      name: 'Morwen',
      titel: 'die Nebelhexe',
      schwaeche: 'fokus',
      spruch: 'Seht ihr den Nebel? Da hinten … nein, da drüben! Wohin habt ihr gerade geschaut?',
      sieg: 'Der Nebel lichtet sich, und Morwen verschwindet mit einem beleidigten Puff.',
    },
    vorax: {
      name: 'Vorax',
      titel: 'der Gierschlund',
      schwaeche: 'willenskraft',
      spruch: 'Ich will ALLES. Und zwar SOFORT! Warten ist was für Schnecken.',
      sieg: 'Vorax hat sich überfressen und hüpft mit Bauchweh zurück in seinen Sumpf.',
    },
    irrwisch: {
      name: 'Irrwisch',
      titel: 'der Lichterdschinn',
      schwaeche: 'fokus',
      spruch: 'Huhu! Hier! Nein, hier! Schaut doch mal, wie hübsch meine Lichter funkeln …',
      sieg: 'Irrwischs Lichter verlöschen eins nach dem anderen, und er verpufft in einer Rauchwolke.',
    },
  };
  // Alte Boss-Namen aus früheren Versionen
  HK.BOSS_ALT = { krachkobold: 'bruellgrimm' };
  HK.BOSS_POOL = ['bruellgrimm', 'schattenritter', 'zwietracht', 'morwen', 'vorax', 'irrwisch']; // nur hinten anhängen (Abenteuercode)
})();
