// Tests für Kapitel 8 „Die versunkene Stadt“: Die Krone leuchtet, Mira erzählt die Sage, drei Muschelsiegel (Türkislagune
// tauchen, Bermuda-Dreieck in der Alten See, Korsarenkönigin entern), das Tor von Alt-Dublone und die Entscheidung am Ende.
const { assert, load } = require('./setup');
load('format', 'state', 'meta', 'rank', 'figure', 'gk-import', 'ships', 'world', 'trade', 'voyage', 'battle', 'pirates', 'crew', 'boarding', 'island', 'cosmetics');
SF.ui = { dialog: () => Promise.resolve(true), toast() {}, tip() {}, KLABAUTER: '<svg></svg>' };
SF.sound = { play() {} };
SF.track = () => {};
global.setTimeout = fn => fn();
load('story', 'chapter', 'finale');
const C = SF.chapter;
const W = SF.world;
const P = W.placeById;
let played = [];
let credits = 0;
SF.story.play = (scenes, done) => { played.push(scenes); done(); };
SF.finale.credits = () => { credits++; };
const step = () => SF.story.step();

function start() {
  SF.state = SF.createDefaultState();
  SF.state.started = true;
  SF.state.captain.name = 'Test';
  if (W.map() !== 'emerald') W.use('emerald');
  SF.state.map = 'emerald';
  SF.voyage.ensurePos();
  SF.state.story.step = 'done3';
  C.migrate();
}

// ---------- Nach dem dritten Ende: die Krone leuchtet ----------
{
  start();
  assert(step() === 'crown' && SF.story.goal() === 'pearlport', 'Kapitel 8 beginnt: Ziel Perlenhafen');
  const n = C.news();
  assert(n && n.art === 'geist' && n.html.includes('Alt-Dublone') && C.news() === null, 'Nachricht von der leuchtenden Krone (einmal, mit Bild)');
  assert(SF.story.reached('done3') && C.gateOpen(P.northgate), 'Das Sturmtor bleibt in beide Richtungen offen');
  const t = C.tavern('pearlport');
  assert(t[0].who === 'mira' && t[0].action.id === 'mira-crown', 'Mira kennt die Sage');
  C.act('pearlport', 'mira-crown');
  assert(step() === 'seals' && C.sealCount() === 0 && SF.story.goalText().includes('0 von 3'), 'Drei Muschelsiegel suchen');
  assert(SF.story.goal() === 'lagoon', 'Erstes Ziel in der Smaragdsee: die Türkislagune');
}

// ---------- Siegel 1: Tauchen in der Türkislagune ----------
{
  assert(P.lagoon.dive && P.lagoon.map === 'emerald', 'An der Türkislagune kann man tauchen');
  assert(C.onDive('lagoon', false).includes('noch einmal') && !C.seals().lagoon, 'Ohne Luft aufgetaucht: kein Siegel');
  assert(C.onDive('reef', true) === '' && !C.seals().lagoon, 'Am Korallenriff liegt es nicht');
  const html = C.onDive('lagoon', true);
  assert(html.includes('Muschelsiegel') && C.seals().lagoon && C.sealCount() === 1, 'Siegel der Lagune gefunden');
  assert(C.onDive('lagoon', true) === '', 'Nur einmal');
  assert(SF.story.goal() === 'corsairnest', 'Nächstes Ziel in der Smaragdsee: das Korsarennest');
}

// ---------- Siegel 2: die Korsarenkönigin ----------
{
  const s = SF.state;
  const q = P.corsairnest;
  assert(q && q.map === 'emerald' && W.isWater(q.x, q.y) && W.route(P.northgate.x, P.northgate.y + 80, q.x, q.y).length > 0, 'Das Korsarennest liegt erreichbar im Wasser');
  s.pos = { x: q.x + 60, y: q.y, dx: 1, dy: 0 };
  assert(C.queenReady(), 'Am Korsarennest stellt sich die Königin');
  const e = SF.pirates.enemyFor(C.queenShip());
  assert(e.type === 'galleon' && e.noSink && e.hp === 260, 'Ihre Galeone sinkt nicht');
  const L = SF.boarding.create('queen', 3);
  const boss = L.enemies.find(x => x.boss);
  assert(boss && boss.queen && boss.lives === 3 && boss.throws && L.locked, 'Auf dem Deck: die Königin mit drei Leben, die Tür ist zu');
  assert(C.onBattle(C.queenShip(), 'fled').includes('zurück'), 'Geflohen: Hinweis, wie es weitergeht');
  C.afterQueen('fled');
  assert(!C.queenReady(), 'Nicht sofort wieder');
  s.pos = { x: q.x - 600, y: q.y };
  C.queenReady();
  s.pos = { x: q.x + 60, y: q.y };
  assert(C.queenReady(), 'Ein Stück weg gewesen: neuer Versuch');
  SF.pirates.resolve(C.queenShip(), 'boarded', 80, { amber: 10, chests: 1 });
  const html = C.onBattle(C.queenShip(), 'boarded');
  C.afterQueen('boarded');
  assert(html.includes('Muschelsiegel') && C.seals().queen && C.sealCount() === 2 && !C.queenReady(), 'Geentert: Siegel der Königin');
  assert(SF.story.goal() === 'northgate' && SF.story.goalText().includes('Bermuda'), 'Das letzte Siegel liegt in der Alten See: Ziel Sturmtor');
}

// ---------- Siegel 3: das Bermuda-Dreieck in der Alten See ----------
{
  const s = SF.state;
  C.passGate(P.northgate, () => {});
  assert(W.map() === 'old' && SF.story.goal() === 'bermuda', 'In der Alten See: Ziel Bermuda-Dreieck');
  assert(!C.queenReady() && !C.cityReady(), 'Königin und Tor gibt es nur in der Smaragdsee');
  // schon früher entdeckt: beim Hinfahren
  s.visited.bermuda = 1;
  const b = P.bermuda;
  s.pos = { x: b.x + 300, y: b.y - 200 };
  assert(C.nearby() === null, 'Zu weit weg: nichts');
  s.pos = { x: b.x + 40, y: b.y };
  const near = C.nearby();
  assert(near && near.html.includes('Muschelsiegel') && C.seals().bermuda && C.nearby() === null, 'Am Bermuda-Dreieck: Siegel des Sturms');
  assert(step() === 'city' && W.map() === 'old' && SF.story.goal() === 'stormgate', 'Alle drei Siegel: weiter zur Türkislagune – in der Alten See zeigt der Pfeil erst zum Sturmtor');
  // zum ersten Mal entdeckt: das Siegel liegt in der Truhe
  start();
  C.act('pearlport', 'mira-crown');
  C.onDive('lagoon', true);
  C.seals().queen = true;
  const html = SF.finale.onBermuda();
  assert(html.includes('10 Perlen') && html.includes('Muschelsiegel') && step() === 'city', 'Bermuda neu entdeckt: Perlen und das Siegel in der Truhe');
  assert(SF.chapter.bermudaSeal() === '', 'Nur einmal');
}

// ---------- Das Tor von Alt-Dublone: zwei Enden ----------
async function ending(choice) {
  start();
  C.act('pearlport', 'mira-crown');
  ['lagoon', 'queen', 'bermuda'].forEach(id => { C.seals()[id] = true; });
  SF.story.setStep('city');
  W.use('emerald');
  const s = SF.state;
  s.pos = { x: P.lagoon.x + 300, y: P.lagoon.y + 300 };
  assert(!C.cityReady(), `${choice}: noch nicht an der Lagune`);
  s.pos = { x: P.lagoon.x + 40, y: P.lagoon.y };
  assert(C.cityReady(), `${choice}: an der Lagune öffnet sich das Tor`);
  const a0 = s.amber;
  const p0 = s.pearls || 0;
  played = [];
  credits = 0;
  SF.ui.dialog = () => Promise.resolve(choice);
  C.openCity();
  // die Entscheidung kommt asynchron: kurz warten
  await new Promise(r => setImmediate(r));
  {
    assert(played.length === 2 && played[0].length === 4, `${choice}: die Stadt erscheint, der Klabautermann erzählt seine Geschichte`);
    assert(played[0].some(x => x.text.includes('Goldene Dublone')) && played[0].some(x => x.text.includes('Schiffsjunge')), `${choice}: das Geheimnis des Klabautermanns`);
    assert(step() === 'done4' && credits === 1 && SF.state.story.flags.ending4 === choice && SF.meta.get('finished4') === true, `${choice}: Kapitel 8 geschafft, Abspann`);
    if (choice === 'treasure') {
      assert(SF.state.amber === a0 + 400 && !SF.cosmetics.owns('sail-stars'), 'Schatz gehoben: 400 Bernstein');
      assert(played[1].some(x => x.art === 'schatz'), 'Bild vom Schatz');
    } else {
      assert(SF.state.amber === a0 + 120 && SF.state.pearls === p0 + 10 && SF.cosmetics.owns('sail-stars') && SF.cosmetics.owns('head-star'), 'Stadt erlöst: Bernstein, Perlen, Sternensegel und Goldener Stern');
      assert(played[1].some(x => x.art === 'frei'), 'Bild vom Sternenschiff');
    }
    assert(SF.story.goalText() === '' && !C.cityReady() && C.tavern('pearlport')[0].who === 'mira', `${choice}: danach freies Segeln, Mira erinnert sich`);
    C.migrate();
    assert(step() === 'breakout' && SF.state.story.flags.news === 'breakout', `${choice}: danach geht es mit Kapitel 9 weiter (Ausbruch aus dem Kerker)`);
    if (choice === 'free') W.use('old');
  }
}
(async () => { await ending('treasure'); await ending('free'); })();

// ---------- Alle Bilder der Geschichte lassen sich zeichnen ----------
{
  const names = Object.keys(SF.art.SCENES);
  assert(names.length >= 30, `Viele Bilder (${names.length})`);
  names.forEach(n => {
    const svg = SF.art.SCENES[n]();
    assert(svg.startsWith('<svg') && svg.endsWith('</svg>') && !/NaN|undefined/.test(svg), `Bild ${n} ist ein gültiges SVG`);
    assert(!/[-+]-\d/.test(svg.replace(/stroke-dasharray="[^"]*"/g, '')), `Bild ${n}: keine doppelten Vorzeichen in Pfaden`);
  });
  const ids = names.map(n => [...SF.art.SCENES[n]().matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
  assert(ids.every((list, i) => list.every(id => id.startsWith(names[i]))), 'Jede Szene benutzt eigene Ids (stören sich nicht)');
}
