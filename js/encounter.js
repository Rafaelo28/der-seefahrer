// Begegnungen auf See: Ab und zu passiert unterwegs etwas – ein Schiffbrüchiger auf einem Floß, Delfine, ein Händler
// im Kanu, ein Sturm, eine Meerjungfrau, eine Flaschenpost mit einem Rätsel, Irrlichter, ein Wal, eine Riesenschildkröte
// oder eine freche Möwe. Jede Begegnung hat ein Bild (js/art.js) und zwei oder drei Antworten mit kleinen Folgen.
// Regeln ohne Bildschirm (testbar); das Fenster zeigt js/sea.js.
window.SF = window.SF || {};

(function () {
  const FIRST = 150;          // Sekunden Fahrt bis zur ersten Begegnung
  const GAP = [110, 190];     // danach so viele Sekunden Fahrt (zufällig dazwischen)
  const QUIET = ['new', 'prolog', 'lastday', 'evening']; // während der Einleitung passiert nichts

  const st = () => SF.state;

  function data() {
    const s = st();
    if (!s.encounters || typeof s.encounters !== 'object') s.encounters = {};
    const e = s.encounters;
    if (typeof e.clock !== 'number' || !isFinite(e.clock)) e.clock = 0;
    if (typeof e.next !== 'number' || !isFinite(e.next)) e.next = FIRST;
    if (!Array.isArray(e.last)) e.last = [];
    if (!e.seen || typeof e.seen !== 'object') e.seen = {};
    if (typeof e.riddle !== 'number' || !isFinite(e.riddle)) e.riddle = 0;
    return e;
  }

  // ---------- kleine Folgen ----------

  const pearls = n => {
    const s = st();
    s.pearls = (s.pearls || 0) + n;
    s.stats.pearls = (s.stats.pearls || 0) + n;
  };
  const food = n => { st().food = Math.max(0, (st().food || 0) + n); };
  const maxHull = () => (SF.battle ? SF.battle.maxHull() : 60);
  const hull = n => {
    const s = st();
    const now = s.ship.hp == null ? maxHull() : s.ship.hp;
    s.ship.hp = Math.max(1, Math.min(maxHull(), Math.round(now + n)));
  };
  const freeHold = () => (SF.ships && SF.ships.freeHold ? SF.ships.freeHold() : 0);
  const crate = (rnd, n = 1) => {
    const s = st();
    const got = {};
    for (let i = 0; i < n && freeHold() > 0; i++) {
      const g = SF.trade.GOODS[Math.floor(rnd() * SF.trade.GOODS.length)];
      s.cargo[g.id] = (s.cargo[g.id] || 0) + 1;
      got[g.id] = (got[g.id] || 0) + 1;
    }
    return Object.entries(got).map(([g, k]) => `${k}× ${SF.icon(SF.trade.byId[g].icon)} ${SF.trade.byId[g].name}`).join(', ');
  };

  // ---------- Rätsel in der Flaschenpost ----------

  const RIDDLES = [
    { q: 'Ich habe Zähne, aber ich beiße nicht. Was bin ich?', a: ['Ein Kamm', 'Ein Hai', 'Ein Anker'], ok: 0 },
    { q: 'Je mehr man davon wegnimmt, desto größer wird es. Was ist das?', a: ['Ein Berg', 'Ein Loch', 'Ein Schiff'], ok: 1 },
    { q: 'Was wird nass, wenn es trocknet?', a: ['Ein Segel', 'Ein Fisch', 'Ein Handtuch'], ok: 2 },
    { q: 'Es läuft und läuft, hat aber keine Beine. Was ist das?', a: ['Eine Uhr', 'Eine Krabbe', 'Ein Pirat'], ok: 0 },
    { q: 'Ich habe ein Auge, kann aber nichts sehen. Was bin ich?', a: ['Ein Papagei', 'Eine Nadel', 'Ein Fernrohr'], ok: 1 },
    { q: 'Was hat einen Hals, aber keinen Kopf?', a: ['Eine Flasche', 'Eine Möwe', 'Ein Mast'], ok: 0 },
    { q: 'Ich bin voller Löcher und halte trotzdem Wasser fest. Was bin ich?', a: ['Ein Eimer', 'Ein Schwamm', 'Ein Netz'], ok: 1 },
  ];
  const riddle = () => RIDDLES[data().riddle % RIDDLES.length];

  // ---------- Die Begegnungen ----------
  // when(s): kann sie jetzt passieren? · choices(): [{ id, label, ok }] (ok: false = gerade nicht möglich)
  // apply(choice, rnd): Folgen anwenden, gibt HTML für das Fenster zurück

  const EVENTS = [
    {
      id: 'floss', art: 'floss', title: 'Ein Floß!',
      text: () => '<p>Auf einem Floß aus ein paar Planken winkt ein Mann mit seinem Hemd. Um das Floß zieht eine <b>Haifischflosse</b> ihre Kreise!</p>',
      choices: () => [
        { id: 'rescue', label: 'An Bord holen' },
        { id: 'barrel', label: 'Ein Fass Proviant zuwerfen', ok: st().food >= 1 },
      ],
      apply(c) {
        if (c === 'rescue') {
          food(-0.5);
          const n = SF.amber.add(20);
          return `<p>Es ist <b>Taucher-Toni</b>, seit drei Tagen auf See. Er isst für zwei – aber zum Dank drückt er dir seinen Beutel in die Hand:
            ${SF.amberHTML(n)}. „Mehr hab ich nicht, Käpt’n. Aber das hast du dir verdient!“</p>`;
        }
        food(-1);
        return '<p>Das Fass klatscht neben das Floß. Toni klammert sich daran und paddelt los, der Hai gibt auf. „Das vergesse ich dir nie!“, ruft er dir nach.</p>';
      },
    },
    {
      id: 'delfine', art: 'delfine', title: 'Delfine!',
      text: () => '<p>Eine Gruppe <b>Delfine</b> springt neben dem Bug aus dem Wasser. Sie schnattern, als wollten sie dir etwas zeigen.</p>',
      choices: () => [
        { id: 'follow', label: 'Ihnen folgen' },
        { id: 'swim', label: 'Mit ihnen schwimmen' },
      ],
      apply(c) {
        const s = st();
        if (c === 'follow') {
          let dx = s.pos && typeof s.pos.dx === 'number' ? s.pos.dx : 1;
          let dy = s.pos && typeof s.pos.dy === 'number' ? s.pos.dy : 0;
          if (!dx && !dy) dx = 1;
          const l = Math.sqrt(dx * dx + dy * dy);
          s.wind = { x: dx / l, y: dy / l, s: 0.8 };
          return '<p>Die Delfine führen dich in eine warme Strömung – und auf einmal bläst der Wind genau von hinten. <b>Rückenwind!</b></p>';
        }
        pearls(1);
        return `<p>Du springst ins Wasser. Ein kleiner Delfin taucht ab und bringt dir etwas Glänzendes: <b>eine Perle</b> ${SF.icon('pearl')}!</p>`;
      },
    },
    {
      id: 'haendler', art: 'haendler', title: 'Ein Händler im Kanu',
      text: () => '<p>„Ahoi! Frische Ware, direkt vom Kanu!“ Ein Händler paddelt längsseits. Unter seinem gestreiften Sonnendach stapeln sich Kisten.</p>',
      choices: () => [
        { id: 'buy', label: `2 Kisten für ${SF.amberHTML(25)}`, ok: SF.amber.can(25) && freeHold() >= 2 },
        { id: 'trade', label: `1 Kiste Fisch gegen 1 Perle`, ok: (st().cargo.fish || 0) >= 1 },
        { id: 'no', label: 'Nein danke' },
      ],
      apply(c, rnd) {
        if (c === 'buy' && SF.amber.spend(25)) return `<p>Der Händler reicht dir zwei Kisten herüber: ${crate(rnd, 2)}. „Beehren Sie mich bald wieder!“</p>`;
        if (c === 'trade' && (st().cargo.fish || 0) >= 1) {
          st().cargo.fish -= 1;
          if (!st().cargo.fish) delete st().cargo.fish;
          pearls(1);
          return `<p>„Frischer Fisch! Genau, was ich brauche.“ Er gibt dir dafür <b>eine Perle</b> ${SF.icon('pearl')}.</p>`;
        }
        return '<p>Der Händler zuckt mit den Schultern und paddelt weiter. „Ihr Verlust, Käpt’n!“</p>';
      },
    },
    {
      id: 'sturm', art: 'sturm', title: 'Ein Sturm zieht auf!',
      text: () => '<p>Der Himmel wird schwarz, Blitze zucken, die Wellen türmen sich. Mitten im Sturm treibt etwas auf dem Wasser – eine <b>Truhe</b>?</p>',
      choices: () => [
        { id: 'through', label: 'Mitten hindurch!' },
        { id: 'wait', label: 'Abwarten (kostet Proviant)', ok: st().food >= 1 },
      ],
      apply(c) {
        if (c === 'through') {
          hull(-12);
          const n = SF.amber.add(35);
          return `<p>Die Wellen schlagen über das Deck, eine Planke kracht – aber du fischst die Truhe heraus: ${SF.amberHTML(n)}!
            <span class="muted small">Der Rumpf hat etwas abbekommen.</span></p>`;
        }
        food(-1);
        return '<p>Du refft die Segel und wartest. Nach einer langen Nacht ist der Sturm vorbei – und die Truhe weg. Aber das Schiff ist heil.</p>';
      },
    },
    {
      id: 'meerjungfrau', art: 'meerjungfrau', title: 'Ein Lied über dem Wasser',
      text: () => '<p>Auf einem Felsen sitzt eine <b>Meerjungfrau</b> und singt so schön, dass die Crew alles stehen und liegen lässt …</p>',
      choices: () => [
        { id: 'listen', label: 'Zuhören' },
        { id: 'wax', label: 'Wachs in die Ohren!' },
      ],
      apply(c) {
        if (c === 'listen') {
          pearls(2);
          hull(-6);
          return `<p>Das Schiff treibt immer näher heran – <b>krrrk</b>, schrammt am Felsen! Die Meerjungfrau lacht und wirft dir zur Entschädigung
            <b>2 Perlen</b> ${SF.icon('pearl')} zu.</p>`;
        }
        return '<p>Mit Wachs in den Ohren segelt die Crew sicher vorbei. Die Meerjungfrau schmollt und taucht ab. Vielleicht beim nächsten Mal …</p>';
      },
    },
    {
      id: 'flaschenpost', art: 'flaschenpost', title: 'Flaschenpost!',
      text: () => `<p>Eine Flasche schaukelt neben dem Schiff. Darin ein Zettel: <i>„Wer mein Rätsel löst, bekommt meinen Schatz. ${riddle().q}“</i></p>`,
      choices: () => riddle().a.map((a, i) => ({ id: 'a' + i, label: a })),
      apply(c) {
        const r = riddle();
        data().riddle++;
        if (c === 'a' + r.ok) {
          const n = SF.amber.add(25);
          return `<p>„${r.a[r.ok]}“ – richtig! Unter dem Zettel klebt eine kleine Karte. Auf der nächsten Sandbank gräbst du ${SF.amberHTML(n)} aus.</p>`;
        }
        return `<p>Hm … das war es wohl nicht. Auf der Rückseite steht die Lösung: <b>${r.a[r.ok]}</b>. Beim nächsten Rätsel klappt es bestimmt!</p>`;
      },
    },
    {
      id: 'irrlicht', art: 'irrlicht', title: 'Irrlichter',
      text: () => '<p>Über dem Wasser tanzen grüne <b>Irrlichter</b>. Dahinter ragt das Gerippe eines alten Wracks aus dem Meer.</p>',
      choices: () => [
        { id: 'follow', label: 'Den Lichtern folgen' },
        { id: 'ignore', label: 'Lieber nicht' },
      ],
      apply(c, rnd) {
        if (c === 'follow') {
          hull(-4);
          const n = SF.amber.add(10);
          const got = crate(rnd, 1);
          return `<p>Die Lichter führen dich zum Wrack – und über ein Riff, das kratzt am Rumpf. Im Laderaum des Wracks findest du ${SF.amberHTML(n)}${got ? ` und ${got}` : ''}.</p>`;
        }
        return '<p>„Irrlichtern folgt man nicht“, brummt der Klabautermann zufrieden. „Die führen dich nur aufs Riff.“</p>';
      },
    },
    {
      id: 'wal', art: 'wal', title: 'Ein Wal!',
      text: () => '<p>Ein riesiger <b>Wal</b> taucht neben dem Schiff auf und bläst eine Fontäne in die Luft. Er schwimmt ganz ruhig voraus.</p>',
      choices: () => [
        { id: 'close', label: 'Nah heranfahren' },
        { id: 'away', label: 'Abstand halten' },
      ],
      apply(c) {
        const s = st();
        if (c === 'close' && s.pos && SF.world) {
          SF.world.reveal(s.pos.x, s.pos.y, 700);
          s.fog = SF.world.fogToString();
          return '<p>Der Wal schwimmt eine große Runde um dich herum – und du siehst dabei weit übers Meer. <b>Ein großes Stück der Seekarte ist aufgedeckt!</b></p>';
        }
        return '<p>Der Wal schlägt zum Abschied mit der Schwanzflosse aufs Wasser. Die Crew ist klitschnass – und lacht.</p>';
      },
    },
    {
      id: 'schildkroete', art: 'schildkroete', title: 'Eine Riesenschildkröte', map: 'emerald',
      text: () => '<p>Eine <b>Riesenschildkröte</b>, so groß wie ein Beiboot, schwimmt neben dem Schiff her. Sie schaut dich mit uralten Augen an.</p>',
      choices: () => [
        { id: 'follow', label: 'Ihr folgen' },
        { id: 'feed', label: '1 Kiste Fisch schenken', ok: (st().cargo.fish || 0) >= 1 },
        { id: 'wave', label: 'Zuwinken' },
      ],
      apply(c) {
        if (c === 'wave') return '<p>Die Schildkröte nickt dir ganz langsam zu – mindestens hundert Jahre alt muss sie sein – und taucht in die Tiefe.</p>';
        if (c === 'feed' && (st().cargo.fish || 0) >= 1) {
          st().cargo.fish -= 1;
          if (!st().cargo.fish) delete st().cargo.fish;
          pearls(4);
          return `<p>Die Schildkröte schmatzt zufrieden und führt dich zu einer Muschelbank. Du tauchst <b>4 Perlen</b> ${SF.icon('pearl')} heraus!</p>`;
        }
        pearls(2);
        return `<p>Die Schildkröte führt dich zu einer flachen Stelle voller Muscheln. <b>2 Perlen</b> ${SF.icon('pearl')}!</p>`;
      },
    },
    {
      id: 'moewe', art: 'moewe', title: 'Eine freche Möwe',
      text: () => '<p>Eine <b>Möwe</b> landet auf der Reling und schielt auf euren Proviant. In ihrem Schnabel glänzt etwas Gelbes …</p>',
      choices: () => [
        { id: 'feed', label: 'Ein Stück Brot geben', ok: st().food >= 0.2 },
        { id: 'shoo', label: 'Verscheuchen' },
      ],
      apply(c) {
        if (c === 'feed') {
          food(-0.2);
          const n = SF.amber.add(6);
          return `<p>Die Möwe schnappt sich das Brot – und lässt dafür fallen, was sie im Schnabel hatte: ${SF.amberHTML(n)}. Ein fairer Tausch!</p>`;
        }
        return '<p>Die Möwe flattert empört davon. Was sie wohl im Schnabel hatte?</p>';
      },
    },
  ];
  const byId = Object.fromEntries(EVENTS.map(e => [e.id, e]));

  // Was kann gerade passieren? (Karte, nicht dieselbe Begegnung wie die letzten drei)
  function possible() {
    const e = data();
    const map = SF.world && SF.world.map ? SF.world.map() : 'old';
    return EVENTS.filter(ev => (!ev.map || ev.map === map) && !e.last.includes(ev.id));
  }

  function pick(rnd = Math.random) {
    const list = possible();
    if (!list.length) return null;
    const ev = list[Math.floor(rnd() * list.length)];
    const e = data();
    e.last.push(ev.id);
    if (e.last.length > 3) e.last.shift();
    e.seen[ev.id] = (e.seen[ev.id] || 0) + 1;
    return ev;
  }

  // Ein Schritt Fahrt: gibt eine Begegnung zurück, wenn es soweit ist (sonst null)
  function tick(dt, moving, rnd = Math.random) {
    const s = st();
    if (!moving || s.docked || QUIET.includes(s.story.step)) return null;
    const e = data();
    e.clock += dt;
    if (e.clock < e.next) return null;
    e.clock = 0;
    e.next = GAP[0] + rnd() * (GAP[1] - GAP[0]);
    return pick(rnd);
  }

  // Antworten, die gerade möglich sind (mindestens eine)
  function choices(id) {
    const ev = byId[id];
    if (!ev) return [];
    const all = ev.choices();
    const ok = all.filter(c => c.ok !== false);
    return ok.length ? ok : all.slice(-1);
  }

  // Antwort anwenden; gibt HTML für das Fenster zurück ('' bei unbekannter oder nicht möglicher Antwort)
  function resolve(id, choice, rnd = Math.random) {
    const ev = byId[id];
    if (!ev || !choices(id).some(c => c.id === choice)) return '';
    const html = ev.apply(choice, rnd);
    if (SF.story && SF.story.log) SF.story.log(`Begegnung: ${ev.title.replace(/!$/, '')}.`);
    return html;
  }

  SF.encounter = { FIRST, GAP, EVENTS, RIDDLES, byId, data, possible, pick, tick, choices, resolve, riddle };
})();
