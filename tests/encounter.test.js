// Tests für die Begegnungen auf See: wann sie kommen, keine Wiederholung direkt hintereinander, jede Antwort hat
// Folgen (Bernstein, Perlen, Proviant, Rumpf, Ladung, Wind, Karte), Rätsel, nur mögliche Antworten, Bilder vorhanden.
const { assert, load } = require('./setup');
load('format', 'state', 'rank', 'figure', 'ships', 'world', 'trade', 'voyage', 'battle', 'encounter');
SF.story = { log() {}, step: () => SF.state.story.step };
const E = SF.encounter;
const fresh = () => {
  SF.state = SF.createDefaultState();
  SF.state.started = true;
  SF.state.story.step = 'find-amberbay';
  SF.voyage.ensurePos();
  SF.state.amber = 100;
  SF.state.food = 5;
};
let seed = 7;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

// ---------- Wann kommt eine Begegnung? ----------
{
  fresh();
  assert(E.tick(1, false, rnd) === null && E.data().clock === 0, 'Vor Anker oder ohne Kurs: keine Begegnung');
  SF.state.story.step = 'lastday';
  assert(E.tick(500, true, rnd) === null, 'Während der Einleitung passiert nichts');
  SF.state.story.step = 'find-amberbay';
  let t = 0;
  let ev = null;
  while (!ev && t < 400) { ev = E.tick(1, true, rnd); t++; }
  assert(ev && t >= E.FIRST && t <= E.FIRST + 1, `Erste Begegnung nach ${E.FIRST} Sekunden Fahrt (${t})`);
  assert(E.data().next >= E.GAP[0] && E.data().next <= E.GAP[1] && E.data().clock === 0, 'Danach eine Pause zwischen 110 und 190 Sekunden');
  SF.state.docked = 'dublone';
  assert(E.tick(999, true, rnd) === null, 'Im Hafen: keine Begegnung');
  // keine Wiederholung unter den letzten drei
  fresh();
  const seen = [];
  for (let i = 0; i < 40; i++) seen.push(E.pick(rnd).id);
  assert(seen.every((id, i) => !seen.slice(Math.max(0, i - 3), i).includes(id)), 'Dieselbe Begegnung nicht zweimal kurz hintereinander');
  const kinds = new Set(seen);
  assert(kinds.size >= 8 && !kinds.has('schildkroete'), `Abwechslung: ${kinds.size} verschiedene Begegnungen, die Schildkröte nur in der Smaragdsee`);
  SF.world.use('emerald');
  assert(E.possible().some(ev2 => ev2.id === 'schildkroete'), 'In der Smaragdsee gibt es die Riesenschildkröte');
  SF.world.use('old');
}

// ---------- Jede Begegnung hat ein Bild, Text und Antworten ----------
{
  fresh();
  E.EVENTS.forEach(ev => {
    assert(typeof SF.art.SCENES[ev.art] === 'function' && SF.art.SCENES[ev.art]().startsWith('<svg'), `${ev.id}: Bild vorhanden`);
    assert(ev.text().length > 40 && E.choices(ev.id).length >= 2, `${ev.id}: Text und mindestens zwei Antworten`);
  });
  assert(E.resolve('floss', 'gibtsnicht') === '' && E.resolve('gibtsnicht', 'x') === '', 'Unbekannte Antworten ändern nichts');
}

// ---------- Folgen ----------
{
  fresh();
  let html = E.resolve('floss', 'rescue', rnd);
  assert(html.includes('Toni') && SF.state.amber === 120 && SF.state.food === 4.5, 'Schiffbrüchiger an Bord: Bernstein, etwas Proviant weg');
  SF.state.food = 0.5;
  assert(E.choices('floss').every(c => c.id !== 'barrel') && E.resolve('floss', 'barrel') === '', 'Ohne Proviant kein Fass zum Zuwerfen');

  fresh();
  SF.state.pos.dx = 0; SF.state.pos.dy = -1;
  E.resolve('delfine', 'follow', rnd);
  assert(SF.state.wind.x === 0 && SF.state.wind.y === -1 && SF.state.wind.s === 0.8, 'Delfine: Rückenwind in Fahrtrichtung');
  E.resolve('delfine', 'swim', rnd);
  assert(SF.state.pearls === 1 && SF.state.stats.pearls === 1, 'Mit Delfinen schwimmen: eine Perle');

  fresh();
  const before = SF.ships.cargoCount();
  html = E.resolve('haendler', 'buy', rnd);
  assert(SF.state.amber === 75 && SF.ships.cargoCount() === before + 2, 'Händler: 2 Kisten für 25 Bernstein');
  assert(!E.choices('haendler').some(c => c.id === 'trade'), 'Tauschen nur mit Fisch an Bord');
  SF.state.cargo = { fish: 1 };
  E.resolve('haendler', 'trade', rnd);
  assert(!SF.state.cargo.fish && SF.state.pearls === 1, 'Fisch gegen Perle getauscht');
  SF.state.amber = 10;
  assert(!E.choices('haendler').some(c => c.id === 'buy'), 'Zu wenig Bernstein: kein Kauf');

  fresh();
  const max = SF.battle.maxHull();
  E.resolve('sturm', 'through', rnd);
  assert(SF.state.ship.hp === max - 12 && SF.state.amber === 135, 'Durch den Sturm: Rumpfschaden, aber eine Truhe');
  E.resolve('sturm', 'wait', rnd);
  assert(SF.state.food === 4, 'Abwarten kostet Proviant');
  SF.state.ship.hp = 3;
  E.resolve('meerjungfrau', 'listen', rnd);
  assert(SF.state.ship.hp === 1 && SF.state.pearls === 2, 'Meerjungfrau: 2 Perlen, der Rumpf sinkt nie unter 1');
  const p0 = SF.state.pearls;
  E.resolve('meerjungfrau', 'wax', rnd);
  assert(SF.state.pearls === p0, 'Wachs in den Ohren: nichts passiert');

  fresh();
  SF.state.cargo = {};
  E.resolve('irrlicht', 'follow', rnd);
  assert(SF.state.amber === 110 && SF.ships.cargoCount() === 1, 'Irrlichtern folgen: Bernstein und eine Kiste aus dem Wrack');

  fresh();
  const k0 = SF.world.explored();
  E.resolve('wal', 'close', rnd);
  assert(SF.world.explored() > k0 && SF.state.fog.length > 0, 'Wal: ein großes Stück der Karte aufgedeckt');

  fresh();
  SF.state.cargo = { fish: 2 };
  E.resolve('schildkroete', 'feed', rnd);
  assert(SF.state.cargo.fish === 1 && SF.state.pearls === 4, 'Schildkröte gefüttert: 4 Perlen');

  fresh();
  E.resolve('moewe', 'feed', rnd);
  assert(SF.state.amber === 106 && Math.abs(SF.state.food - 4.8) < 1e-9, 'Möwe gefüttert: ein Bernstein für ein Stück Brot');
}

// ---------- Rätsel ----------
{
  fresh();
  const r = E.riddle();
  assert(E.choices('flaschenpost').length === 3 && E.byId.flaschenpost.text().includes(r.q), 'Flaschenpost: Rätsel mit drei Antworten');
  E.resolve('flaschenpost', 'a' + r.ok, rnd);
  assert(SF.state.amber === 125 && E.riddle() !== r, 'Richtige Antwort: Bernstein, danach ein neues Rätsel');
  const r2 = E.riddle();
  const wrong = [0, 1, 2].find(i => i !== r2.ok);
  const html = E.resolve('flaschenpost', 'a' + wrong, rnd);
  assert(SF.state.amber === 125 && html.includes(r2.a[r2.ok]), 'Falsche Antwort: kein Bernstein, aber die Lösung steht da');
  assert(E.RIDDLES.every(x => x.a.length === 3 && x.ok >= 0 && x.ok < 3), 'Alle Rätsel haben drei Antworten und eine richtige');
}

// ---------- Alte Spielstände ----------
{
  const old = SF.createDefaultState();
  delete old.encounters;
  SF.applyData(old);
  assert(SF.state.encounters && SF.state.encounters.next === 150 && Array.isArray(SF.state.encounters.last), 'Alter Spielstand ohne Begegnungen lädt weiter');
  SF.state.encounters = 'kaputt';
  assert(E.data().clock === 0 && E.data().next === E.FIRST, 'Kaputte Werte werden ersetzt');
}
