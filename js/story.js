// Story: Bildergeschichten (SVG-Bilder mit Text, Antippen = weiter), Story-Schritte mit Ziel und das Logbuch.
// Die Schritte aller Kapitel stehen in STEPS (in der Reihenfolge der Geschichte, siehe SF.story.reached).
// Stufe 1: Prolog „Der Raub“, „Der letzte Tag der Dublone“ (js/lastday.js), Abend in Port Dublone und die erste
// Spur des Diebes: Bernsteinbucht → Schmugglerinsel → Vulkaninsel.
window.SF = window.SF || {};

(function () {
  // ---------- Story-Schritte ----------

  // goal: Ort, zu dem man segeln soll (Markierung auf der Karte) · text: Anzeige oben auf der Seekarte
  const STEPS = {
    new: {},
    prolog: {},
    lastday: {},
    evening: {},
    'find-amberbay': { goal: 'amberbay', text: 'Segle zur Bernsteinbucht im Nordosten und frag in der Kneipe nach dem Dieb.' },
    'find-smuggler': { goal: 'smuggler', text: 'Segle zur Schmugglerinsel im Südosten. Dort hat jemand das schwarze Schiff gesehen.' },
    'salt-quest': { goal: 'smuggler', text: 'Einauge Ede will 3 Kisten Salz, dann erzählt er mehr. Bring sie ihm in die Kneipe der Schmugglerinsel.' },
    'find-volcano': { goal: 'volcano', text: 'Das schwarze Schiff ist zur Vulkaninsel gesegelt. Folge ihm!' },
    end1: { text: 'Die Spur führt ins Eismeer …' }, // alte Spielstände: wird zu 'hire-cook' (SF.chapter.migrate)
    'hire-cook': { goal: 'dublone', text: 'Im Eismeer erfriert man ohne warmes Essen. In der Kneipe von Port Dublone sucht ein Schiffskoch Arbeit.' },
    'find-ice': { goal: 'ice', text: 'Folge der Karte mit dem Kreuz ins Eismeer im Norden und geh dort an Land.' },
    traitor: { text: () => `Jemand an Bord verrät deinen Kurs an Long John! Hinweise: ${SF.chapter ? SF.chapter.clueCount() : 0} von 3 – frag in den Kneipen herum. Anklagen kannst du in der Kajüte.` },
    'find-dragon': { goal: 'dragon', text: 'Fiete hat geredet: Long Johns Versteck liegt an der Drachenküste im Südosten. Geh dort an Land!' },
    finale: { goal: 'mist', text: 'Long John ist mit dem Fliegenden Holländer ins Nebelmeer im Osten geflohen. Segle hinterher!' },
    done: { text: '' }, // Long John besiegt – geht gleich mit Kapitel 4 weiter (SF.chapter.migrate)
    // Kapitel 4 „Der Auftraggeber“ und Kapitel 5 „Die Bernsteinfestung“ (js/chapter.js)
    jail: { goal: 'dublone', text: 'Post aus Port Dublone: Long John sitzt im Hafenkerker und will auspacken. Besuch ihn – der Kerker liegt gleich neben der Kneipe.' },
    couriers: { text: () => `Der Bernstein-Baron steckt hinter allem! Seine Kuriere mit den goldenen Segeln kreuzen mitten auf der See, weit östlich von Port Dublone. Entere sie und erbeute ihre Briefe: ${SF.chapter ? SF.chapter.letters() : 0} von 3.` },
    decode: { goal: 'smuggler', text: 'Die Briefe des Barons sind in Geheimschrift geschrieben. Einauge Ede auf der Schmugglerinsel kennt sich mit so etwas aus.' },
    codebook: { goal: 'reef', text: 'Das Codebuch des Barons liegt in einem gesunkenen Kurierschiff am Korallenriff. Tauche danach und komm heil wieder hoch!' },
    'find-fort': { goal: 'fort', text: 'Die Briefe sind entschlüsselt: Der Baron sitzt in der Bernsteinfestung im Nordwesten. Segle hin und geh an Land!' },
    baron: { goal: 'fort', text: () => (SF.chapter && SF.chapter.baronWaiting()
      ? 'Die „Goldene Gier“ hat sich in den Hafen der Festung zurückgezogen. Fahr vor die Bernsteinfestung und tippe auf „Goldene Gier herausfordern“!'
      : 'Der Bernstein-Baron flieht mit seinem Flaggschiff „Goldene Gier“! Stell ihn vor der Festung – und entere ihn.') },
    done2: { text: '' }, // Baron besiegt – geht gleich mit Kapitel 6 weiter (SF.chapter.migrate)
    // Kapitel 6 „Der lange Winter“ (Alte See) und Kapitel 7 „Die Smaragdsee“ (neue Karte)
    winter: { goal: 'dublone', text: 'Das Eis kommt! Das Eismeer wächst nach Süden, bald friert Port Dublone zu. Hafenmeister Hinnerk hat einen Plan – besuch ihn in der Kneipe.' },
    supplies: { goal: 'dublone', text: () => {
      const n = SF.chapter ? SF.chapter.supplies() : { fish: 0, cloth: 0 };
      return `Die Flotte braucht Vorräte für die große Fahrt. Bring sie in die Kneipe von Port Dublone: Fisch ${n.fish} von 6, Tuch ${n.cloth} von 4.`;
    } },
    exodus: { goal: 'stormgate', text: 'Die Flotte von Port Dublone ist bereit. Führe sie zum Sturmtor ganz im Süden – dahinter soll eine warme See liegen. Es gibt kein schnelles Zurück!' },
    landfall: { goal: 'haven', text: 'Die Smaragdsee! Im Süden liegt eine grüne Insel mit einer geschützten Bucht. Bring die Flotte dorthin und geh vor Anker.' },
    water: { goal: 'spring', text: 'Neu-Dublone braucht Trinkwasser. Auf der Quelleninsel im Südwesten soll es eine Quelle geben – geh dort an Land.' },
    kraken: { goal: 'krakenlair', text: 'Die Fischer trauen sich nicht hinaus: Am Krakengrund im Nordwesten haust der Krakenkönig. Stell dich ihm – entern kann man ihn nicht, nur versenken!' },
    done3: { text: '' }, // Krakenkönig besiegt – geht gleich mit Kapitel 8 weiter (SF.chapter.migrate)
    // Kapitel 8 „Die versunkene Stadt“
    crown: { goal: 'pearlport', text: 'Die Krone des Krakenkönigs leuchtet und zeigt eine versunkene Stadt: Alt-Dublone. Perlentaucherin Mira im Perlenhafen kennt die alten Geschichten.' },
    seals: { goal: () => (SF.chapter ? SF.chapter.sealGoal() : ''), text: () => (SF.chapter ? SF.chapter.sealText() : '') },
    city: { goal: 'lagoon', text: 'Alle drei Muschelsiegel leuchten! Segle zur Türkislagune in der Smaragdsee – dort liegt das Tor von Alt-Dublone.' },
    done4: { text: '' }, // Kapitel 8 geschafft – geht gleich mit Kapitel 9 weiter (SF.chapter.migrate)
    // Kapitel 9 „Der große Ausbruch“, Kapitel 10 „Das Weite Meer“, Kapitel 11 „Das Herz des Meeres“ (dritte Karte)
    breakout: { goal: 'dublone', text: 'Long John und der Bernstein-Baron sind aus dem Hafenkerker ausgebrochen! Hafenmeister Hinnerk wartet in der Kneipe von Port Dublone.' },
    maelstrom: { goal: 'whirlpool', text: () => `Die beiden sind durch den Mahlstrom ganz im Nordosten der Alten See geflohen. ${
      SF.chapter && !SF.chapter.hullOk() ? 'Ohne verstärkten Rumpf zerreißt dich der Strudel – erst in die Werft!' : 'Folge ihnen hinein!'}` },
    rumburg: { goal: 'rumburg', text: 'Das Weite Meer! In seiner Mitte soll eine Stadt nur für Piraten liegen: Rumburg. Dort fragt man nach Long John und dem Baron.' },
    pieces: { goal: () => (SF.chapter ? SF.chapter.pieceGoal() : ''), text: () => (SF.chapter ? SF.chapter.pieceText() : '') },
    abyss: { goal: 'schlund', text: 'Der Kompass der Tiefe ist ganz! Seine Nadel zeigt zum Schlund ganz im Südosten. Dort sucht der Baron das Herz des Meeres.' },
    done5: { text: '' }, // ganz durchgespielt: freie Fahrt zwischen allen drei Meeren, Geheimnisse für 100 %
  };
  const ORDER = Object.keys(STEPS);

  const step = () => SF.state.story.step;
  // Ist die Story schon bei diesem Schritt angekommen (oder weiter)?
  const reached = id => ORDER.indexOf(step()) >= ORDER.indexOf(id);
  const goal = () => {
    const raw = (STEPS[step()] || {}).goal || '';
    const g = typeof raw === 'function' ? raw() : raw;
    // Ziel in einem anderen Meer: erst zum Tor (Sturmtor oder Mahlstrom), das dorthin führt
    const p = g && SF.world && SF.world.placeById ? SF.world.placeById[g] : null;
    if (p && p.map && SF.world.map && p.map !== SF.world.map()) {
      const gate = SF.world.PLACES.find(q => q.gate === p.map) || SF.world.PLACES.find(q => q.gate);
      return gate ? gate.id : '';
    }
    return g;
  };
  const goalText = () => {
    const t = (STEPS[step()] || {}).text || '';
    return typeof t === 'function' ? t() : t;
  };

  function setStep(id, logText) {
    SF.state.story.step = id;
    if (logText) log(logText);
    SF.save();
  }

  // Eintrag ins Logbuch (neueste zuerst angezeigt, höchstens 60)
  function log(text) {
    const list = SF.state.story.log;
    list.push({ day: day(), text });
    if (list.length > 60) list.splice(0, list.length - 60);
  }

  // Tag auf See: alle 2 Minuten Segelzeit ein neuer Tag
  const day = () => 1 + Math.floor((SF.state.seaTime || 0) / 120);

  const flag = id => !!SF.state.story.flags[id];
  const setFlag = (id, value = true) => { SF.state.story.flags[id] = value; };

  // ---------- Bilder ----------

  // Die Bilder selbst stehen in js/art.js (SF.art.SCENES)
  const ART = SF.art.SCENES;

  // ---------- Bildergeschichte abspielen ----------

  let queue = [];
  let index = 0;
  let onDone = null;

  // scenes: [{ art: 'hafen', text: 'HTML' }] – done wird nach dem letzten Bild (oder Überspringen) aufgerufen
  function play(scenes, done) {
    queue = scenes;
    index = 0;
    onDone = done;
    SF.ui.show('story');
    render();
  }

  function render() {
    const scene = queue[index];
    const pic = SF.ui.$('story-picture');
    const text = SF.ui.$('story-text');
    pic.innerHTML = (ART[scene.art] || ART.hafen)();
    text.innerHTML = scene.text;
    SF.ui.$('story-count').textContent = `${index + 1} / ${queue.length}`;
    SF.ui.$('story-next').textContent = index === queue.length - 1 ? (scene.last || 'Weiter') : 'Weiter ›';
    const box = SF.ui.$('story-card');
    box.classList.remove('turn');
    void box.offsetWidth;
    box.classList.add('turn');
    if (scene.sound && SF.sound) SF.sound.play(scene.sound);
  }

  function next() {
    if (!queue.length) return;
    SF.sound.play('page');
    if (index < queue.length - 1) {
      index++;
      render();
    } else {
      finish();
    }
  }

  function finish() {
    const done = onDone;
    queue = [];
    onDone = null;
    if (done) done();
  }

  function bind() {
    SF.ui.$('story-next').addEventListener('click', e => { e.stopPropagation(); next(); });
    SF.ui.$('story-picture').addEventListener('click', next);
    SF.ui.$('story-skip').addEventListener('click', e => {
      e.stopPropagation();
      SF.sound.play('tap');
      finish();
    });
  }

  // ---------- Texte des Prologs ----------

  function prologScenes() {
    const gk = SF.state.gk;
    const name = SF.escape(SF.state.captain.name || 'Kapitän');
    const scenes = [
      { art: 'hafen', sound: 'bell', text: `<p><b>Port Dublone</b> – der reichste Hafen aller Meere. Seit dem großen Dublonen-Urknall hat hier jeder
        Septilliarden in der Tasche.</p>` + (gk
        ? `<p>Auch du, <b>${name}</b>: <b>${SF.formatLong(gk.money)}</b> Dublonen!</p>`
        : '<p>Nur du nicht: Du bist gerade erst angekommen, mit <b>10.000 Dublonen</b> Erspartem.</p>') },
      { art: 'tresor', text: '<p>Im Tresor der Hafenbank liegt die <b>Goldene Dublone</b>. Solange sie dort liegt, ist jede Dublone etwas wert.</p>' },
      { art: 'nacht', sound: 'sinister', text: '<p>Doch in einer nebligen Nacht gleitet ein Schiff mit <b>schwarzen Segeln</b> in den Hafen. Ein Schatten schleicht in den Tresor …</p>' },
      { art: 'morgen', sound: 'sinister', text: '<p>Am Morgen ist der Tresor leer. <b>Die Goldene Dublone ist gestohlen!</b></p>' + (gk && gk.ships.length
        ? `<p>Und noch schlimmer: Deine Flotte – ${gk.ships.map(SF.gk.shipName).join(', ')} – ist auch verschwunden!</p>` : '') },
      { art: 'inflation', text: `<p>Ohne die Goldene Dublone ist das Geld nichts mehr wert. Die Preise <b>verdoppeln sich alle paar Sekunden</b>.
        Ein Brot kostet schon eine Sextilliarde! Kinder bauen Türme aus Geldsäcken.</p>` },
      { art: 'klabauter', last: 'Los geht’s!', text: `<p>„Psst! Ich bin der <b>Klabautermann</b>. Ich wohne auf jedem guten Schiff – bald auf deinem!
        Kauf schnell ein Schiff und Vorräte, solange deine Dublonen noch etwas wert sind. Dann holen wir uns die Goldene Dublone zurück!“</p>` },
    ];
    return scenes;
  }

  function eveningScenes(result) {
    const rest = result.leftover > 0 ? `<p>Übrig sind ${SF.dublonenHTML(result.leftover)} – damit kannst du deine Kajüte tapezieren.</p>` : '';
    return [
      { art: 'abend', sound: 'bell', text: `<p>Am Abend sind die alten Dublonen nur noch Papier. Die Hafenbank tauscht:
        <b>1 Billion Dublonen gegen 1 Bernstein</b> – höchstens 25 pro Person. Ab jetzt zählt <b>Bernstein</b>, das Gold des Nordens.</p>
        <p>Du bekommst ${SF.amberHTML(result.exchange)} aus dem Umtausch und ${SF.amberHTML(result.amber - result.exchange)} Notgroschen vom Klabautermann.</p>${rest}` },
      { art: 'ablegen', sound: 'horn', last: 'Leinen los!', text: `<p>„Der Dieb ist mit schwarzen Segeln nach <b>Nordosten</b> gesegelt“, flüstert der Klabautermann.
        „In der <b>Bernsteinbucht</b> hat ihn vielleicht jemand gesehen. Leinen los!“</p>` },
    ];
  }

  SF.story = { STEPS, step, reached, goal, goalText, setStep, log, day, flag, setFlag, play, next, bind, prologScenes, eveningScenes, ART };
})();
