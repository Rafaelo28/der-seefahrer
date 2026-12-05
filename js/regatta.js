// Die Regatta von Rumburg (Kapitel 10): einmal rund um die Insel Rumburg, durch acht Bojen in der richtigen
// Reihenfolge und zurück ins Ziel vor dem Hafen – schneller als der Rekord. Man meldet sich in der Kneipe an, los geht
// es beim Ablegen. Regeln ohne Bildschirm (testbar); gezeichnet und angezeigt wird in js/sea.js.
window.SF = window.SF || {};

(function () {
  // Bojen (Karteneinheiten im Weiten Meer), gegen den Uhrzeigersinn um Rumburg; die letzte ist das Ziel
  const BUOYS = [[2400, 1660], [1975, 1475], [1790, 1050], [1975, 625], [2400, 440], [2825, 625], [3010, 1050], [2825, 1475], [2440, 1530]];
  const RADIUS = 80;       // so nah muss man an eine Boje
  const LIMIT = 100;       // Sekunden: der Rekord von Kapitän Kielschwein (Galeone ohne Ausbau bei Windstille: etwa 75)

  const st = () => SF.state;

  function data() {
    const s = st();
    if (!s.regatta || typeof s.regatta !== 'object') s.regatta = {};
    const r = s.regatta;
    r.armed = !!r.armed;
    r.active = !!r.active;
    if (typeof r.i !== 'number' || !isFinite(r.i)) r.i = 0;
    if (typeof r.t !== 'number' || !isFinite(r.t)) r.t = 0;
    if (typeof r.best !== 'number' || !isFinite(r.best)) r.best = 0;
    return r;
  }

  const armed = () => data().armed;
  const active = () => data().active;

  // In der Kneipe anmelden: los geht es beim nächsten Ablegen
  function arm() {
    const r = data();
    if (r.active) return false;
    r.armed = true;
    return true;
  }

  // Start (beim Ablegen in Rumburg)
  function go() {
    const r = data();
    if (!r.armed || !SF.world || SF.world.map() !== 'blue') return false;
    r.armed = false;
    r.active = true;
    r.i = 0;
    r.t = 0;
    return true;
  }

  // Abbrechen (z. B. beim Anlegen oder auf einer anderen Karte)
  function cancel() {
    const r = data();
    const was = r.active || r.armed;
    r.active = false;
    r.armed = false;
    return was;
  }

  // Ein Schritt: gibt Ereignisse zurück ({ type: 'buoy', n } · { type: 'won', t } · { type: 'lost' })
  function step(dt) {
    const r = data();
    const s = st();
    if (!r.active || !s.pos) return [];
    if (SF.world.map() !== 'blue') { cancel(); return [{ type: 'lost' }]; }
    const ev = [];
    r.t += dt;
    const [bx, by] = BUOYS[r.i];
    const dx = s.pos.x - bx;
    const dy = s.pos.y - by;
    if (dx * dx + dy * dy <= RADIUS * RADIUS) {
      r.i++;
      if (r.i >= BUOYS.length) {
        r.active = false;
        if (!r.best || r.t < r.best) r.best = r.t;
        if (r.t <= LIMIT) ev.push({ type: 'won', t: r.t });
        else ev.push({ type: 'lost', t: r.t });
        return ev;
      }
      ev.push({ type: 'buoy', n: r.i });
    }
    if (r.t > LIMIT) {
      r.active = false;
      ev.push({ type: 'lost', t: r.t });
    }
    return ev;
  }

  // Anzeige oben auf der Seekarte
  function status() {
    const r = data();
    const left = Math.max(0, Math.ceil(LIMIT - r.t));
    return r.i >= BUOYS.length - 1
      ? `Regatta: ab ins Ziel vor dem Hafen! Noch ${left} Sekunden.`
      : `Regatta: Boje ${r.i + 1} von ${BUOYS.length - 1} · noch ${left} Sekunden`;
  }

  const next = () => (active() ? BUOYS[data().i] : null);

  SF.regatta = { BUOYS, RADIUS, LIMIT, data, armed, active, arm, go, cancel, step, status, next };
})();
