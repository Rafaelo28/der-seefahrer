// Kajüte: Kapitän mit Titel, Schiff, Trophäen aus Gamble Klicker, gestohlene Flotte, Logbuch, Statistik,
// Einstellungen und Spielstand (Code sichern und laden).
window.SF = window.SF || {};

(function () {
  const $ = id => document.getElementById(id);

  function open() {
    SF.ui.show('cabin');
    render();
  }

  function back() {
    SF.sound.play('tap');
    if (SF.state.docked) SF.harbor.open(SF.state.docked);
    else SF.sea.open();
  }

  function render() {
    const s = SF.state;
    const gk = s.gk;
    const st = SF.ships.stats();
    const t = SF.ships.type();
    const title = gk ? SF.rank.title(gk.rank) : 'Landratte';
    let trophies = '<p class="muted small">Noch keine Trophäen. In Gamble Klicker gab es sie für besiegte Bosse.</p>';
    if (gk && gk.bossLevel) {
      const tr = SF.gk.trophies(gk.bossLevel);
      trophies = `<div class="trophies">
        ${tr.kraken ? `<div class="trophy">${SF.icon('kraken')}Kraken-König${tr.kraken > 1 ? ` ×${tr.kraken}` : ''}</div>` : ''}
        ${tr.dragon ? `<div class="trophy">${SF.icon('dragon')}Seedrache${tr.dragon > 1 ? ` ×${tr.dragon}` : ''}</div>` : ''}
        <div class="trophy">${SF.icon('monster')}${SF.formatInt(tr.monsters)} Seeungeheuer</div>
      </div><p class="muted small">Aus Gamble Klicker: Boss-Stufe ${SF.formatInt(gk.bossLevel)} besiegt.</p>`;
    }
    // Alte Flotte: gestohlen oder wiedergefunden (in der Werft oder das eigene Schiff)
    const found = id => s.ship.type === id || SF.crew.fleet().some(f => f.type === id);
    const thief = s.story.flags.longjohn ? 'Long John' : 'Der Schatten';
    const fleetIds = gk ? gk.ships.slice() : [];
    SF.crew.fleet().forEach(f => { if (!fleetIds.includes(f.type)) fleetIds.push(f.type); });
    const fleet = fleetIds.length
      ? `<ul class="fleet-list">${fleetIds.map(id => `<li class="${found(id) ? 'found' : ''}">${SF.ships.sideSVG(id)}<span>${SF.gk.shipName(id)}<br>
          <span class="muted small">${found(id) ? 'wiedergefunden' : 'gestohlen'}</span></span></li>`).join('')}</ul>
        <p class="muted small">${thief} hat deine alte Flotte gestohlen. Wiedergefundene Schiffe liegen in der Werft.</p>`
      : '<p class="muted small">Du hattest keine Flotte in Gamble Klicker.</p>';
    const crew = SF.crew.members();
    const crewHTML = crew.length
      ? crew.map(id => { const c = SF.crew.CREW[id]; return `<div class="crew-member"><div class="crew-fig">${SF.figure.svg(c.fig)}</div>
          <div><b>${c.name}</b><br><span class="muted small">${c.role}</span><br><span class="small">${c.bonus}</span></div></div>`; }).join('')
      : '<p class="muted small">Noch niemand an Bord außer dem Klabautermann. In den Kneipen kannst du Leute anheuern.</p>';
    const wallpaper = s.lastDay && s.lastDay.leftover > 0
      ? `<p class="small">Die Wände sind mit alten Dublonen-Scheinen tapeziert: ${SF.dublonenHTML(s.lastDay.leftover)} – nichts mehr wert, aber hübsch.</p>` : '';
    const log = s.story.log.slice().reverse().map(e => `<li><span class="muted small">Tag ${e.day}</span> ${SF.escape(e.text)}</li>`).join('');
    const known = Math.round(SF.world.explored() * 100);
    $('cabin-body').innerHTML = `
      <div class="card cabin-captain">
        <div class="cabin-fig">${SF.figure.svg(SF.figure.mine())}</div>
        <div>
          <h2>Kapitän ${SF.escape(s.captain.name)}</h2>
          <div class="cabin-title">${title}</div>
          <div class="cabin-ship">${SF.ships.sideSVG(t.id, SF.cosmetics.shipColors())}<span><b>${t.name}</b><br>
            <span class="small">Tempo ${Math.round(st.speed)} · ${SF.icon('crate')}${SF.ships.cargoCount()}/${st.hold} · ${SF.icon('barrel')}${SF.formatDecimal(s.food, 1, 1)}/${st.food} · ${SF.icon('cannon')}${st.cannons}/${st.cannonSlots}</span></span></div>
          <div>${SF.amberHTML(s.amber)}${s.pearls ? ` · ${SF.icon('pearl')} ${SF.formatInt(s.pearls)} Perlen` : ''}</div>
          ${wallpaper}
        </div>
      </div>
      <div class="card"><h3>${SF.icon('compass')} Auftrag</h3><p>${SF.story.goalText() || 'Folge der Spur des Diebes!'}</p></div>
      ${traitorHTML()}
      <div class="cabin-grid">
        <div class="card"><h3>${SF.icon('trophy')} Trophäen</h3>${trophies}</div>
        <div class="card"><h3>${SF.icon('ship')} Alte Flotte</h3>${fleet}</div>
      </div>
      <div class="card"><h3>${SF.icon('crew')} Crew</h3><div class="crew-list">${crewHTML}</div>
      </div>
      ${SF.story.reached('done5') ? `<div class="card"><h3>${SF.icon('pearl')} Herz des Meeres</h3>
        <p class="small">Das Herz des Meeres kennt den Weg in jedes Meer. Wohin soll die Reise gehen? Du kommst im Heimathafen an.</p>
        <div class="warp-buttons">${Object.entries(SF.world.MAPS).map(([id, m]) => `<button type="button" class="btn ${SF.world.map() === id ? '' : 'btn-primary'}" data-warp="${id}">
          ${SF.icon('compass')} ${m.name} <span class="small">(${m.start.name})</span></button>`).join('')}</div></div>` : ''}
      <div class="card"><h3>${SF.icon('swords')} Seeschlacht mit Freunden</h3>
        <p class="small">Segle gegen einen Freund – jeder auf seinem eigenen Gerät mit seinem eigenen Schiff, seiner Crew und seinen Cosmetics.
          Einer öffnet einen Raum, der andere tritt mit dem Code bei. Niemand verliert etwas, es geht um die Ehre.</p>
        <div class="btn-row"><button type="button" class="btn btn-primary" id="duel-create">Raum öffnen</button>
          <button type="button" class="btn" id="duel-join">Raum beitreten</button></div>
        ${(s.stats.duels || 0) ? `<p class="muted small">Bisher: ${SF.formatInt(s.stats.duelWins || 0)} von ${SF.formatInt(s.stats.duels)} Duellen gewonnen.</p>` : ''}
        ${friendsHTML()}
      </div>
      <div class="card"><h3>${SF.icon('bottle')} Flaschenpost</h3>
        <p class="small">Teile deine Beute wie die Likedeeler: Steck Bernstein oder Perlen und eine Nachricht in eine Flasche und schick deinem
          Freund den Code. Was du einpackst, gibst du sofort ab.</p>
        <div class="btn-row"><button type="button" class="btn" id="bottle-write">Flaschenpost schreiben</button>
          <button type="button" class="btn" id="bottle-open">Flaschenpost öffnen</button></div>
      </div>
      ${secretsHTML()}
      <div class="card"><h3>${SF.icon('scroll')} Logbuch</h3><ul class="logbook">${log || '<li class="muted">Noch leer.</li>'}</ul></div>
      <div class="card"><h3>${SF.icon('chart')} Statistik</h3>
        <dl class="stats">
          <dt>Gesegelt</dt><dd>${SF.formatInt(s.stats.distance / 10)} Seemeilen</dd>
          <dt>Karte aufgedeckt</dt><dd>${known} %</dd>
          <dt>Orte entdeckt</dt><dd>${Object.keys(s.visited).length} / ${SF.world.PLACES.length}</dd>
          <dt>Handel</dt><dd>${SF.formatInt(s.stats.trades)} Kisten · Gewinn ${SF.amberHTML(s.stats.profit)}</dd>
          <dt>Treibgut</dt><dd>${SF.formatInt(s.stats.flotsam)}</dd>
          <dt>Seeschlachten</dt><dd>${SF.formatInt(s.stats.wins || 0)} gewonnen von ${SF.formatInt(s.stats.battles || 0)} · Kopfgeld ${SF.amberHTML(s.stats.bounty || 0)}</dd>
          <dt>Tauchgänge</dt><dd>${SF.formatInt(s.stats.dives || 0)} · ${SF.formatInt(s.stats.pearls || 0)} Perlen</dd>
          <dt>Inseln</dt><dd>${Object.entries(s.islands || {}).map(([id, r]) => `${SF.island.LEVELS[id].name}: Bestzeit ${SF.formatDecimal(r.best, 1, 1)} s`).join(' · ') || '–'}</dd>
          <dt>Bernstein verdient</dt><dd>${SF.amberHTML(s.stats.amberEarned)}</dd>
          <dt>Spielzeit</dt><dd>${SF.formatDuration(s.playTime)}</dd>
        </dl>
      </div>
      <div class="card"><h3>${SF.icon('wheel')} Einstellungen und Spielstand</h3>
        <label class="setting"><span>${SF.icon('sound')} Ton</span><input type="checkbox" class="switch" id="cabin-sound" ${s.settings.sound ? 'checked' : ''}></label>
        <p class="muted small">Dein Spielstand wird automatisch im Browser gespeichert. Sichere ihn ab und zu als Code –
          damit kannst du auch auf einem anderen Gerät weiterspielen.</p>
        <div class="btn-row">
          <button type="button" class="btn" id="cabin-export">Spielstand als Code</button>
          <button type="button" class="btn" id="cabin-import">Code laden</button>
          <button type="button" class="btn" id="cabin-title">Zum Titelbild</button>
        </div>
      </div>`;
    $('cabin-sound').addEventListener('change', e => SF.sound.setEnabled(e.target.checked));
    $('cabin-export').addEventListener('click', exportCode);
    $('duel-create').addEventListener('click', () => { SF.sound.play('tap'); SF.duel.createRoom(); });
    $('duel-join').addEventListener('click', () => { SF.sound.play('tap'); SF.duel.joinRoom(); });
    $('bottle-write').addEventListener('click', () => { SF.sound.play('tap'); writeBottle(); });
    $('bottle-open').addEventListener('click', () => { SF.sound.play('tap'); openBottle(); });
    $('cabin-body').querySelectorAll('[data-accuse]').forEach(b => b.addEventListener('click', () => accuse(b.dataset.accuse)));
    $('cabin-body').querySelectorAll('[data-warp]').forEach(b => b.addEventListener('click', () => {
      const h = SF.chapter.warp(b.dataset.warp);
      if (!h) return;
      SF.sound.play('discover');
      SF.save();
      SF.harbor.open(h);
    }));
    $('cabin-import').addEventListener('click', importCode);
    $('cabin-title').addEventListener('click', () => { SF.save(); SF.newgame.showTitle(); });
  }

  // Rangliste mit Freunden (aus den Online-Seeschlachten)
  function friendsHTML() {
    if (!SF.friends) return '';
    const rows = SF.friends.board();
    if (rows.length < 2) return '<p class="muted small">Nach deinem ersten Duell steht hier eine Rangliste mit deinen Freunden – mit Siegen, Bestzeiten und Geheimnissen.</p>';
    const t = id => SF.island.LEVELS[id].name;
    return `<div class="board-wrap"><table class="board">
      <thead><tr><th></th><th>Kapitän</th><th>Siege</th>${SF.friends.ISLES.map(id => `<th title="Bestzeit ${t(id)}">${t(id)}</th>`).join('')}<th>Geheimnisse</th></tr></thead>
      <tbody>${rows.map((r, i) => `<tr class="${r.me ? 'me' : ''}"><td>${i + 1}.</td>
        <td class="board-name"><span class="board-fig">${SF.figure.svg(r.fig)}</span><span>${SF.escape(r.name)}${r.me ? ' (du)' : ''}${!r.me && (r.vsWon || r.vsLost) ? `<br><span class="muted small">gegen dich: ${r.vsWon}:${r.vsLost}</span>` : ''}</span></td>
        <td>${r.wins}</td>${SF.friends.ISLES.map(id => `<td>${r.best[id] ? SF.formatDecimal(r.best[id], 1, 1) + ' s' : '–'}</td>`).join('')}<td>${r.secrets} %</td></tr>`).join('')}</tbody></table></div>`;
  }

  async function writeBottle() {
    const s = SF.state;
    const F = SF.friends;
    const res = await SF.ui.dialog({
      title: 'Flaschenpost schreiben',
      html: `<p class="small">Du hast ${SF.amberHTML(s.amber)} und ${SF.icon('pearl')} ${s.pearls || 0} Perlen. Höchstens ${F.MAX_AMBER} Bernstein
        und ${F.MAX_PEARLS} Perlen pro Flasche.</p>
        <div class="bottle-form"><label>Bernstein <input id="bottle-amber" type="number" min="0" max="${F.MAX_AMBER}" value="0" inputmode="numeric"></label>
        <label>Perlen <input id="bottle-pearls" type="number" min="0" max="${F.MAX_PEARLS}" value="0" inputmode="numeric"></label></div>
        <p class="small">Nachricht (höchstens ${F.MAX_TEXT} Zeichen):</p>`,
      input: true, rows: 2, placeholder: 'Ahoi! Viel Glück auf See …',
      buttons: [{ label: 'Abbrechen', value: false }, { label: 'Flasche verschließen', value: true, kind: 'primary' }],
      onOpen: layer => { layer.querySelector('.dialog-input').maxLength = F.MAX_TEXT; },
      collect: layer => ({ amber: layer.querySelector('#bottle-amber').value, pearls: layer.querySelector('#bottle-pearls').value }),
    });
    if (!res.value) return;
    const r = F.write(res.data.amber, res.data.pearls, res.text);
    if (r.error) {
      SF.sound.play('denied');
      SF.ui.toast(r.error, 3500);
      return;
    }
    SF.sound.play('splash');
    SF.save();
    const copied = await SF.ui.copy(r.code);
    await SF.ui.dialog({
      title: 'Flaschenpost verschlossen',
      html: `<p>${copied ? SF.icon('check') + ' Der Code ist kopiert.' : 'Kopiere diesen Code'} – schick ihn deinem Freund. Er öffnet die Flasche in seiner Kajüte.</p>`,
      input: true, value: r.code, readonly: true, rows: 4,
      buttons: [{ label: 'Fertig', value: true, kind: 'primary' }],
    });
    render();
  }

  async function openBottle() {
    const res = await SF.ui.dialog({
      title: 'Flaschenpost öffnen',
      html: '<p>Füge den Code der Flaschenpost ein:</p>',
      input: true, placeholder: 'FP…',
      buttons: [{ label: 'Abbrechen', value: false }, { label: 'Öffnen', value: true, kind: 'primary' }],
    });
    if (!res.value) return;
    const r = SF.friends.open(res.text);
    if (r.error) {
      SF.sound.play('denied');
      SF.ui.toast(r.error, 3500);
      return;
    }
    SF.sound.play('amber');
    SF.save();
    const gifts = [r.amber ? SF.amberHTML(r.amber) : '', r.pearls ? `${SF.icon('pearl')} ${r.pearls} Perlen` : ''].filter(Boolean).join(' und ');
    await SF.ui.dialog({
      title: `${SF.icon('bottle')} Flaschenpost von ${SF.escape(r.from)}`,
      html: `${r.text ? `<p class="bottle-text">„${SF.escape(r.text)}“</p>` : ''}${gifts ? `<p>In der Flasche: ${gifts}</p>` : '<p class="muted">Sonst ist die Flasche leer.</p>'}`,
      buttons: [{ label: 'Danke!', value: true, kind: 'primary' }],
    });
    render();
  }

  // Geheimnisse für 100 % (nach dem Ende besonders wichtig, vorher schon sichtbar)
  function secretsHTML() {
    if (!SF.finale) return '';
    SF.finale.check(true);
    const F = SF.finale;
    const rows = F.SECRETS.map(x => `<li class="${F.has(x.id) ? 'found' : ''}">${SF.icon(F.has(x.id) ? 'star' : 'lock')}
      <span>${F.has(x.id) ? x.name : `??? <span class="muted small">${x.hint || ''}</span>`}</span></li>`).join('');
    return `<div class="card"><h3>${SF.icon('star')} Geheimnisse – ${F.percent()} %${SF.state.hard ? ' <span class="tag tag-hard">Schwer-Modus</span>' : ''}</h3>
      <div class="secret-bar"><i style="transform:scaleX(${(F.count() / F.SECRETS.length).toFixed(3)})"></i></div>
      <ul class="clue-list secret-list">${rows}</ul></div>`;
  }

  // Kapitel 3: Hinweise und Anklage
  function traitorHTML() {
    if (SF.story.step() !== 'traitor') return '';
    const C = SF.chapter;
    const list = Object.entries(C.CLUES).map(([id, text]) => `<li class="${C.clue(id) ? 'found' : ''}">${SF.icon(C.clue(id) ? 'check' : 'lock')}
      <span>${C.clue(id) ? text : 'Noch nicht gefunden'}</span></li>`).join('');
    const sus = C.suspects().map(id => { const p = C.who(id); return `<div class="suspect"><div class="crew-fig">${SF.figure.svg(p.fig)}</div>
      <div><b>${p.name}</b><br><span class="muted small">${p.role || ''}</span></div>
      <button type="button" class="btn btn-small" data-accuse="${id}">Anklagen</button></div>`; }).join('');
    return `<div class="card traitor-card"><h3>${SF.icon('skull')} Der Verräter</h3>
      <p>Jemand an Bord verrät deinen Kurs an Long John – und plündert die Schiffskasse. Hinweise: <b>${C.clueCount()} von 3</b></p>
      <ul class="clue-list">${list}</ul>
      <div class="crew-list">${sus}</div></div>`;
  }

  async function accuse(id) {
    const C = SF.chapter;
    const p = C.who(id);
    if (C.clueCount() < 3) {
      const ok = await SF.ui.confirm(`${p.name} anklagen?`, `<p>Du hast erst <b>${C.clueCount()} von 3</b> Hinweisen. Bist du dir sicher?</p>`, 'Anklagen', 'Lieber noch suchen');
      if (!ok) return;
    }
    const r = C.accuse(id);
    SF.sound.play(r.ok ? 'fanfare' : 'denied');
    SF.save();
    await SF.ui.dialog({ title: r.ok ? `${SF.icon('check')} Erwischt!` : 'Falscher Verdacht', html: r.html, buttons: [{ label: 'Weiter', value: true, kind: 'primary' }] });
    render();
  }

  async function exportCode() {
    SF.save();
    const code = SF.exportSave();
    const copied = await SF.ui.copy(code);
    SF.ui.dialog({
      title: 'Dein Spielstand',
      html: `<p>${copied ? SF.icon('check') + ' Der Code ist kopiert.' : 'Kopiere diesen Code'} und bewahre ihn gut auf (z. B. in den Notizen).</p>`,
      input: true, value: code, readonly: true, rows: 6,
      buttons: [{ label: 'Fertig', value: true, kind: 'primary' }],
    });
  }

  async function importCode() {
    const res = await SF.ui.dialog({
      title: 'Spielstand laden',
      html: '<p>Füge einen Spielstand-Code vom Seefahrer ein. <b>Dein jetziger Spielstand wird ersetzt.</b></p>',
      input: true, placeholder: 'Code einfügen …',
      buttons: [{ label: 'Abbrechen', value: false }, { label: 'Laden', value: true, kind: 'danger' }],
    });
    if (!res.value) return;
    const r = SF.importSave(res.text);
    if (r === 'ok') {
      SF.ui.toast('Spielstand geladen!');
      SF.main.resume();
    } else {
      SF.sound.play('denied');
      SF.ui.toast(r === 'gk' ? 'Das ist ein Code aus Gamble Klicker – den gibt es nur beim neuen Abenteuer.' : 'Der Code passt nicht.');
    }
  }

  function bind() {
    $('cabin-back').addEventListener('click', back);
  }

  SF.cabin = { open, render, bind };
})();
