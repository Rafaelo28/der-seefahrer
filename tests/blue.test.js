// Tests für Kapitel 9 „Der große Ausbruch“, Kapitel 10 „Das Weite Meer“ und Kapitel 11 „Das Herz des Meeres“: die dritte,
// größere Karte (Inseln, Orte, Tangwald, Piraten), der Mahlstrom (nur mit verstärktem Rumpf), Rumburg, die drei Stücke
// vom Kompass der Tiefe (Pyramide, Regatta mit Bot, Long John), der Leviathan (nicht zu entern), das fünfte Ende und
// danach die Reise zwischen allen drei Meeren mit dem Herz des Meeres.
const fs = require('fs');
const path = require('path');
const { assert, load } = require('./setup');
load('format', 'state', 'meta', 'rank', 'figure', 'gk-import', 'ships', 'world', 'trade', 'voyage', 'battle', 'pirates', 'crew', 'boarding', 'island');
SF.ui = { dialog: () => Promise.resolve(true), toast() {}, tip() {}, KLABAUTER: '<svg></svg>' };
SF.sound = { play() {} };
const tracked = [];
SF.track = name => { tracked.push(name); };
global.setTimeout = fn => fn();
load('story', 'chapter', 'finale', 'regatta');
const C = SF.chapter;
const W = SF.world;
const R = SF.regatta;
const V = SF.voyage;
let played = null;
let credits = 0;
SF.story.play = (scenes, done) => { played = scenes; done(); };
SF.finale.credits = () => { credits++; };

SF.state = SF.createDefaultState();
SF.state.started = true;
SF.state.captain.name = 'Test';
SF.voyage.ensurePos();
const step = () => SF.story.step();
const P = W.placeById;
const calm = () => { SF.state.wind = { x: 1, y: 0, s: 0, tx: 1, ty: 0, ts: 0, next: 1e9 }; };

// ---------- Die dritte Karte: das Weite Meer ----------
{
  assert(W.MAPS.blue && W.MAPS.blue.w === 4800 && W.MAPS.blue.h === 3600, 'Das Weite Meer ist größer als die anderen Karten (4800 × 3600)');
  assert(W.MAPS.blue.w * W.MAPS.blue.h >= 2 * W.MAPS.old.w * W.MAPS.old.h, 'Mehr als doppelt so viel Fläche wie die Alte See');
  const blue = W.placesOf('blue');
  assert(blue.length === 7 && blue.every(p => p.map === 'blue' && P[p.id] === p), 'Sieben Orte im Weiten Meer');
  assert(blue.filter(p => p.harbor).map(p => p.id).sort().join() === 'leuchtfeuer,rumburg', 'Zwei Häfen: Rumburg und Leuchtfeuer');
  assert(P.whirlpool.map === 'old' && P.whirlpool.gate === 'blue' && P.whirlout.gate === 'old', 'Der Mahlstrom verbindet die Alte See mit dem Weiten Meer');
  assert(W.W === 3200 && W.H === 2400, 'Alte See: 3200 × 2400');
  const fogOld = W.FOG_W;
  W.use('blue');
  assert(W.map() === 'blue' && W.W === 4800 && W.H === 3600 && W.START.id === 'rumburg', 'Karte gewechselt: Größe und Heimathafen Rumburg');
  assert(W.FOG_W === fogOld * 1.5 && W.FOG_W * W.FOG_CELL === 4800 && W.FOG_H * W.FOG_CELL === 3600, 'Nebel passt zur neuen Größe');
  W.reveal(4700, 3500);
  assert(W.knownAt(4700, 3500) && W.fogFromString(W.fogToString()) !== false && W.knownAt(4700, 3500), 'Nebel auch ganz unten rechts (Speichern und Laden)');
  blue.forEach(p => {
    assert(W.isWater(p.x, p.y), `${p.name} liegt im Wasser`);
    assert(p.id === 'rumburg' || W.route(W.START.x, W.START.y, p.x, p.y).length > 0, `${p.name} ist von Rumburg aus erreichbar`);
  });
  assert(W.ISLANDS.some(i => i.id === 'rumburg') && W.ISLANDS.some(i => i.kind === 'desert') && !W.ISLANDS.some(i => i.id === 'dublone'), 'Eigene Inseln (mit Wüste), keine der Alten See');
  assert(W.ISLANDS.length >= 50, `Viele Inseln, Eisschollen und Atolle (${W.ISLANDS.length})`);
  // Ganz am Rand ist kein Wasser mehr (die Karte hört auf)
  assert(!W.isWater(-10, 100) && !W.isWater(W.W + 10, 100), 'Außerhalb der Karte ist kein Wasser');
  // Tangwald: langsamer
  const k = P.kelpwood;
  assert(W.slowAt(2300, 2900) === W.SLOW && W.slowAt(P.rumburg.x, P.rumburg.y) === 1, 'Im Tangwald ist man langsamer, sonst nicht');
  assert(k.dive, 'Im Tangwald kann man tauchen');
  W.use('old');
  assert(W.slowAt(2300, 2900) === 1 && W.W === 3200, 'In der Alten See gibt es keinen Tang');
}

// ---------- Kapitel 9: Der große Ausbruch ----------
{
  const s = SF.state;
  s.story.step = 'done4';
  s.ship.hull = 0;
  C.migrate();
  assert(step() === 'breakout' && SF.story.goal() === 'dublone', 'Nach Kapitel 8 geht es weiter: Ausbruch, Ziel Port Dublone');
  const n = C.news();
  assert(n && n.art === 'ausbruch' && n.html.includes('Kapitel 9') && C.news() === null, 'Nachricht von Hinnerk (einmal)');
  // aus der Smaragdsee zeigt der Pfeil zum Sturmtor
  W.use('emerald');
  assert(SF.story.goal() === 'northgate', 'Aus der Smaragdsee: erst zum Sturmtor');
  W.use('old');
  const t = C.tavern('dublone');
  assert(t[0].who === 'hinnerk' && t[0].action && t[0].action.id === 'chase', 'Hinnerk erzählt vom Ausbruch');
  C.act('dublone', 'chase');
  assert(step() === 'maelstrom' && SF.story.goal() === 'whirlpool' && tracked.includes('seefahrer-kapitel9-begonnen'), 'Hinterher: Ziel Mahlstrom im Nordosten');
  assert(SF.story.goalText().includes('Werft'), 'Ohne verstärkten Rumpf: erst in die Werft');
  assert(!C.gateOpen(P.whirlpool), 'Ohne verstärkten Rumpf geht es nicht in den Mahlstrom');
  s.docked = '';
  s.pos = { x: P.whirlpool.x + 300, y: P.whirlpool.y + 300 };
  assert(C.nearby() === null, 'Weit weg: keine Warnung');
  s.pos = { x: P.whirlpool.x + 60, y: P.whirlpool.y + 60 };
  const warn = C.nearby();
  assert(warn && warn.html.includes('Rumpf') && C.nearby() === null, 'Am Mahlstrom: Warnung (einmal)');
  assert(C.tavern('dublone')[0].text.includes('Werft'), 'Hinnerk erinnert an die Werft');
  s.ship.hull = 1;
  assert(C.gateOpen(P.whirlpool) && !C.gateOpen(P.whirlout) && SF.story.goalText().includes('Folge'), 'Mit verstärktem Rumpf: hinein!');
  played = null;
  let back = false;
  assert(C.passGate(P.whirlpool, () => { back = true; }), 'Durch den Mahlstrom');
  assert(W.map() === 'blue' && s.map === 'blue' && step() === 'rumburg' && back, 'Im Weiten Meer, Ziel Rumburg');
  assert(played.length === 3 && played.map(x => x.art).join() === 'mahlstrom,nacht,weite', 'Bildergeschichte: Strudel, Dunkelheit, das Weite Meer');
  assert(Math.hypot(s.pos.x - P.whirlout.x, s.pos.y - P.whirlout.y) < 120 && W.isWater(s.pos.x, s.pos.y), 'Ankunft am Mahlstrom des Weiten Meeres');
  assert(!C.gateOpen(P.whirlout), 'Zurück geht es erst später');
  assert(tracked.includes('seefahrer-weites-meer-erreicht'), 'Besucherzählung: nur der Name des Ereignisses');
}

// ---------- Kapitel 10: Rumburg und die drei Stücke vom Kompass der Tiefe ----------
{
  const s = SF.state;
  assert(C.onArrive('leuchtfeuer') === null, 'Im Leuchtfeuer passiert noch nichts');
  const a = C.onArrive('rumburg');
  assert(a && a.art === 'rumburg' && a.html.includes('Kapitel 10') && step() === 'pieces' && C.onArrive('rumburg') === null, 'Rumburg: Kora erzählt vom Kompass der Tiefe (einmal)');
  assert(C.pieceCount() === 0 && SF.story.goal() === 'sandkrone' && SF.story.goalText().includes('Sandkrone'), 'Erstes Ziel: die Wüsteninsel');
  const t = C.tavern('rumburg');
  assert(t[0].who === 'kora' && t.some(x => x.who === 'kiel' && x.action && x.action.id === 'regatta'), 'In der Kneipe: Kora und Kapitän Kielschwein mit der Regatta');
  assert(C.tavern('leuchtfeuer').some(x => x.who === 'lotte' && x.text.includes('Sandkrone')), 'Lotte im Leuchtturm kennt die Pyramide');
  // Pyramide
  assert(SF.island.LEVELS.sandkrone && SF.island.LEVELS.sandkrone.theme === 'desert', 'Sandkrone ist eine Insel zum An-Land-Gehen (Wüste)');
  const html = C.onIsland('sandkrone');
  assert(html.includes('Kompass') && C.pieces().sand && C.pieceCount() === 1, 'Erstes Stück aus der Pyramide');
  assert(C.onIsland('sandkrone') === '' || !C.onIsland('sandkrone').includes('Kompass der Tiefe</b>!'), 'Nur einmal');
  assert(SF.story.goal() === 'rumburg', 'Nächstes Ziel: die Regatta in Rumburg');
}

// ---------- Die Regatta von Rumburg ----------
{
  const s = SF.state;
  assert(R.BUOYS.length === 9 && R.BUOYS.every(([x, y]) => (W.use('blue') || true) && W.isWater(x, y)), 'Acht Bojen und das Ziel liegen im Wasser');
  // nicht anmelden = kein Start
  assert(!R.go(), 'Ohne Anmeldung startet keine Regatta');
  C.act('rumburg', 'regatta');
  assert(R.armed() && !R.active(), 'Angemeldet');
  assert(!C.tavern('rumburg').some(x => x.action && x.action.id === 'regatta'), 'Angemeldet: kein zweites Mal');
  W.use('old');
  assert(!R.go() && R.armed(), 'In der Alten See startet sie nicht');
  W.use('blue');
  assert(R.go() && R.active() && !R.armed() && R.status().includes('Boje 1 von 8'), 'Beim Ablegen geht es los');
  assert(R.step(0.1).length === 0, 'Unterwegs: noch nichts');
  assert(R.cancel() && !R.active(), 'Anlegen bricht die Regatta ab');

  // Bot: segelt mit der Wegsuche von Boje zu Boje (Galeone ohne Ausbau, wie im Spiel: der Kurs endet an jeder Boje)
  function race(type, wind, extraTap = 0.8) {
    s.ship = { type, sails: 0, hold: 0, pantry: 0, hull: 1, hp: null, cannons: 2 };
    s.food = 10;
    V._resetClocks();
    const start = P.rumburg;
    s.pos = { x: start.x, y: start.y, dx: 0, dy: 1 };
    s.docked = '';
    s.wind = wind;
    R.arm();
    R.go();
    let waitTap = 0;
    let result = null;
    for (let t = 0; t < 400 && !result; t += 0.05) {
      if (!V.moving()) {
        waitTap += 0.05;
        if (waitTap >= extraTap) {
          waitTap = 0;
          const [bx, by] = R.next();
          const route = W.route(s.pos.x, s.pos.y, bx, by);
          V.setCourse(route.length ? route : [bx, by]);
        }
      }
      V.step(0.05);
      R.step(0.05).forEach(e => { if (e.type !== 'buoy') result = e; });
    }
    return result;
  }
  const r1 = race('galleon', { x: 1, y: 0, s: 0, tx: 1, ty: 0, ts: 0, next: 1e9 });
  assert(r1 && r1.type === 'won', `Galeone bei Windstille gewinnt (${r1 && Math.round(r1.t)} von ${R.LIMIT} Sekunden)`);
  assert(r1.t > R.LIMIT * 0.6, `Aber nicht zu leicht: der Rekord ist knapp (${Math.round(r1.t)} von ${R.LIMIT} Sekunden)`);
  const r2 = race('galleon', { x: 0, y: 1, s: 1, tx: 0, ty: 1, ts: 1, next: 1e9 });
  assert(r2 && r2.type === 'won' && R.LIMIT - r2.t >= 8, `Auch bei starkem Wind von der Seite noch Luft für einen Menschen (${Math.round(r2.t)} Sekunden)`);
  s.food = 0;
  // ohne Proviant ist man zu langsam
  const slow = (() => {
    s.ship = { type: 'galleon', sails: 0, hold: 0, pantry: 0, hull: 1, hp: null, cannons: 2 };
    V._resetClocks();
    s.pos = { x: P.rumburg.x, y: P.rumburg.y, dx: 0, dy: 1 };
    calm();
    R.arm();
    R.go();
    let res = null;
    for (let t = 0; t < 400 && !res; t += 0.05) {
      s.food = 0;
      if (!V.moving()) { const [bx, by] = R.next(); V.setCourse(W.route(s.pos.x, s.pos.y, bx, by)); }
      V.step(0.05);
      R.step(0.05).forEach(e => { if (e.type !== 'buoy') res = e; });
    }
    return res;
  })();
  assert(slow && slow.type === 'lost' && !R.active(), 'Ohne Proviant ist der Rekord nicht zu schaffen');
  const lostOut = C.onRegatta(false, slow.t);
  assert(lostOut.title.includes('langsam') && !C.pieces().regatta && C.tavern('rumburg').some(x => x.action && x.action.id === 'regatta'), 'Verloren: noch einmal anmelden');
  // Gewonnen
  s.food = 10;
  const a0 = s.amber;
  const won = C.onRegatta(true, r1.t);
  assert(won.html.includes('Kompass') && C.pieces().regatta && s.amber === a0 + 60 && C.pieceCount() === 2, 'Gewonnen: Preisgeld und zweites Stück');
  assert(R.data().best > 0 && C.tavern('rumburg').some(x => x.who === 'kiel' && x.text.includes('Bestzeit')), 'Kielschwein merkt sich die Bestzeit');
  const again = C.onRegatta(true, r1.t);
  assert(!again.html.includes('Stück vom Kompass') && C.pieceCount() === 2, 'Nochmal gewinnen: kein zweites Stück');
  assert(SF.story.goal() === 'fireteeth', 'Letztes Stück: Long John an den Feuerzähnen');
  // Kaputte Werte im Spielstand
  s.regatta = { armed: 'ja', active: 3, i: 'x', t: NaN, best: null };
  const d = R.data();
  assert(d.armed === true && d.active === true && d.i === 0 && d.t === 0 && d.best === 0, 'Kaputte Regatta-Werte werden repariert');
  R.cancel();
  // auf einer anderen Karte: Regatta endet
  R.arm(); R.go();
  W.use('old');
  const ev = R.step(0.1);
  assert(ev.length === 1 && ev[0].type === 'lost' && !R.active(), 'Auf einer anderen Karte ist die Regatta vorbei');
  W.use('blue');
}

// ---------- Long John an den Feuerzähnen ----------
{
  const s = SF.state;
  s.docked = '';
  s.ship = { type: 'frigate', sails: 1, hold: 0, pantry: 0, hull: 1, hp: null, cannons: 6 };
  s.pos = { x: P.fireteeth.x + 600, y: P.fireteeth.y };
  assert(!C.longJohnReady(), 'Weit weg: kein Long John');
  s.pos = { x: P.fireteeth.x + 80, y: P.fireteeth.y };
  assert(C.longJohnReady(), 'An den Feuerzähnen wartet Long John');
  const ship = C.longJohnShip();
  const e = SF.pirates.enemyFor(ship);
  assert(ship.kind === 'ljship' && e.noSink && e.type === 'frigate', 'Long Johns neues Schiff: nicht zu versenken, nur zu entern');
  const b = SF.battle.create({ type: 'frigate', hp: 130, maxHp: 130, cannons: 6, speed: 68 }, e, null, 3);
  b.enemy.hp = 10; b.enemy.x = b.player.x + 80; b.enemy.y = b.player.y;
  assert(SF.battle.canBoard(b), 'Entern geht');
  assert(SF.boarding.SHIPS.ljship && SF.boarding.create('ljship', 3).enemies.some(x => x.boss), 'Auf seinem Deck bewacht Long John die Kajüte');
  // verloren: erst weg und wiederkommen
  assert(C.onBattle(ship, 'escaped').includes('weg'), 'Geflohen: er wartet');
  C.afterLongJohn('escaped');
  assert(!C.longJohnReady(), 'Nicht sofort wieder');
  s.pos = { x: P.fireteeth.x + C.LJ_LEAVE + 50, y: P.fireteeth.y };
  C.longJohnReady();
  s.pos = { x: P.fireteeth.x + 80, y: P.fireteeth.y };
  assert(C.longJohnReady(), 'Ein Stück weg gewesen: neuer Versuch');
  assert(!SF.crew.has('longjohn') && SF.crew.bountyMul() === 1, 'Noch nicht in der Crew');
  const a0 = s.amber;
  const out = SF.pirates.resolve(ship, 'boarded', 100);
  const html = C.onBattle(ship, 'boarded');
  C.afterLongJohn('boarded');
  assert(html.includes('Crew') && SF.crew.has('longjohn') && SF.crew.bountyMul() === 1.25, 'Long John wechselt die Seiten: ein Viertel mehr Kopfgeld');
  assert(out.bounty === 200 && s.amber >= a0 + 200, 'Kopfgeld für Long Johns Schiff');
  assert(C.pieceCount() === 3 && step() === 'abyss' && SF.story.goal() === 'schlund', 'Alle drei Stücke: weiter zum Schlund');
  assert(!C.longJohnReady(), 'Danach taucht er nicht mehr auf');
  // Kopfgeld mit Long John an Bord
  const r = SF.pirates.resolve({ kind: 'raider' }, 'sunk', 100);
  assert(r.amber === Math.round(SF.pirates.KINDS.raider.bounty / 2 * 1.25), `Long John kennt jeden Piraten (${r.amber} Bernstein)`);
}

// ---------- Kapitel 11: Der Leviathan und das Herz des Meeres ----------
{
  const s = SF.state;
  assert(C.tavern('rumburg')[0].text.includes('Schlund') && C.tavern('leuchtfeuer')[0].text.includes('Schlund'), 'In den Kneipen spricht man vom Schlund');
  s.pos = { x: P.schlund.x + 700, y: P.schlund.y - 400 };
  assert(!C.leviathanReady(), 'Weit weg: Ruhe');
  s.pos = { x: P.schlund.x - 80, y: P.schlund.y };
  assert(C.leviathanReady(), 'Am Schlund erwacht der Leviathan');
  const e = SF.pirates.enemyFor(C.leviathanShip());
  assert(e.skin === 'serpent' && !e.noSink && e.hp === 420, 'Leviathan: eine Seeschlange, kann vertrieben (versenkt) werden');
  const b = SF.battle.create({ type: 'frigate', hp: 130, maxHp: 130, cannons: 6, speed: 68 }, e, null, 3);
  b.enemy.hp = 20; b.enemy.x = b.player.x + 80; b.enemy.y = b.player.y;
  assert(!SF.battle.canBoard(b), 'Entern geht nicht – sie hat kein Deck');
  C.afterLeviathan('lost');
  assert(!C.leviathanReady(), 'Nach einer Niederlage nicht sofort wieder');
  s.pos = { x: P.schlund.x - C.LEVI_LEAVE - 60, y: P.schlund.y };
  C.leviathanReady();
  s.pos = { x: P.schlund.x - 80, y: P.schlund.y };
  assert(C.leviathanReady(), 'Ein Stück weg gewesen: neuer Versuch');
  const out = SF.pirates.resolve(C.leviathanShip(), 'sunk', 80);
  C.afterLeviathan('sunk');
  credits = 0;
  const a0 = s.amber;
  C.ending5();
  assert(step() === 'done5' && credits === 1 && SF.meta.get('finished5') === true && s.amber === a0 + 300, 'Fünftes Ende: Belohnung und Abspann');
  assert(out.amber > 0 && played.length === 5 && played.map(x => x.art).join() === 'leviathan,herz,baroninsel,rumburg,klabauter', 'Bildergeschichte: Leviathan, Herz des Meeres, Baron auf der Insel, Fest in Rumburg');
  assert(played[3].text.includes('Long John'), 'Long John feiert mit');
  assert(tracked.includes('seefahrer-herz-des-meeres'), 'Besucherzählung: nur der Name des Ereignisses');
  assert(SF.story.goalText() === '' && !C.leviathanReady() && SF.story.reached('done4'), 'Danach freies Segeln');
  C.migrate();
  assert(step() === 'done5', 'Ganz durchgespielt bleibt ganz durchgespielt');
  assert(C.gateOpen(P.whirlout) && C.gateOpen(P.whirlpool), 'Der Mahlstrom ist jetzt in beide Richtungen offen');
  assert(C.tavern('rumburg')[0].text.includes('Long John'), 'Kora erzählt von Long John');
}

// ---------- Mit dem Herz des Meeres in jedes Meer ----------
{
  const s = SF.state;
  R.arm(); R.go();
  assert(C.warp('emerald') === 'haven' && W.map() === 'emerald' && s.map === 'emerald' && !R.active(), 'In die Smaragdsee (nach Neu-Dublone), Regatta abgebrochen');
  assert(Math.hypot(s.pos.x - P.haven.x, s.pos.y - P.haven.y) < 1 && W.knownAt(s.pos.x, s.pos.y), 'Ankunft im Heimathafen, Nebel aufgedeckt');
  assert(C.warp('old') === 'dublone' && W.map() === 'old' && W.W === 3200, 'In die Alte See (nach Port Dublone)');
  assert(C.warp('blue') === 'rumburg' && W.map() === 'blue' && W.W === 4800, 'Ins Weite Meer (nach Rumburg)');
  assert(C.warp('blue') === 'rumburg' && C.warp('gibtsnicht') === '', 'Gleiche Karte geht, unbekannte nicht');
  s.story.step = 'pieces';
  assert(C.warp('old') === '', 'Vor dem Ende geht das noch nicht');
  s.story.step = 'done5';
  // Spielstand mit der dritten Karte laden
  const copy = JSON.parse(JSON.stringify(s));
  copy.fog = W.fogToString();
  W.use('old');
  SF.state = SF.createDefaultState();
  SF.applyData(copy);
  SF.voyage.ensurePos();
  assert(SF.state.map === 'blue' && W.map() === 'blue' && W.W === 4800 && W.knownAt(SF.state.pos.x, SF.state.pos.y), 'Geladener Spielstand: richtige Karte, richtige Größe, Nebel passt');
  // Piraten im Weiten Meer
  SF.state.seaTime = 5000;
  SF.pirates.refill();
  SF.state.seaTime += 30;
  SF.pirates.refill();
  const list = SF.pirates.list();
  assert(list.length > 0 && list.every(p => p.zone.startsWith('blue-') && W.isWater(p.x, p.y)), `Piraten nur in den Gebieten des Weiten Meeres (${list.length})`);
  assert(list.every(p => Math.hypot(p.x - P.rumburg.x, p.y - P.rumburg.y) > 600), 'Rund um Rumburg ist es sicher');
}

// ---------- Märkte, Crew und alte Spielstände ----------
{
  const M = SF.trade.MARKETS;
  assert(M.rumburg && M.leuchtfeuer && M.rumburg.rum < M.dublone.rum && M.leuchtfeuer.fish < M.dublone.fish, 'Eigene Märkte: in Rumburg ist Rum billig, im Leuchtfeuer Fisch');
  assert(SF.trade.buyPrice('rumburg', 'rum') > 0 && SF.trade.foodPrice('leuchtfeuer') > 0, 'Preise in den neuen Häfen');
  assert(SF.crew.CREW.longjohn && SF.crew.CREW.longjohn.harbor === 'rumburg', 'Long John ist ein Crew-Mitglied');
  W.use('old');
  SF.state = SF.createDefaultState();
  assert(SF.state.regatta && SF.state.regatta.armed === false && SF.state.regatta.best === 0, 'Neuer Spielstand: Regatta mit Standardwerten');
  const old = SF.createDefaultState();
  delete old.regatta;
  old.story.step = 'done4';
  SF.state = SF.createDefaultState();
  SF.applyData(JSON.parse(JSON.stringify(old)));
  assert(SF.state.regatta && SF.state.regatta.active === false, 'Alter Spielstand ohne Regatta lädt');
  C.migrate();
  assert(step() === 'breakout' && SF.state.story.flags.news === 'breakout', 'Wer Kapitel 8 schon geschafft hat, bekommt Kapitel 9');
}

// ---------- Alle Bilder, die die Geschichte braucht, gibt es ----------
{
  const used = new Set();
  ['chapter', 'battle-view', 'sea', 'harbor', 'encounter'].forEach(f => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8');
    for (const m of src.matchAll(/\b(?:art|scene): '([a-z0-9]+)'/g)) used.add(m[1]);
  });
  const missing = [...used].filter(n => !SF.art.SCENES[n]);
  assert(missing.length === 0, `Jedes Bild der Geschichte ist gezeichnet (fehlt: ${missing.join(', ') || '–'})`);
  ['ausbruch', 'mahlstrom', 'weite', 'rumburg', 'leuchtturm', 'regatta', 'feuerzaehne', 'leviathan', 'herz', 'baroninsel'].forEach(n => {
    assert(used.has(n) || n === 'leuchtturm', `Neues Bild wird benutzt: ${n}`);
    const svg = SF.art.SCENES[n]();
    assert(svg.startsWith('<svg') && svg.includes(`${n}-vig`), `Bild ${n} ist ein SVG`);
  });
}
