// Bilder für die Bildergeschichten, die Hafenbilder und die Begegnungen auf See: SVG-Szenen 400 × 240.
// Jede Szene ist eine Funktion, die ein <svg> liefert (SF.art.SCENES.name()). Gemeinsame Bausteine: Himmel, Sonne mit
// Schein, Wasser mit Spiegelung und Glitzern, Wolken, Möwen, Häuser, Laternen und ein dunkler Rand (Vignette).
// Ids von Verläufen beginnen immer mit dem Namen der Szene, damit sich Szenen nicht gegenseitig stören.
window.SF = window.SF || {};

(function () {
  const INK = '#2a1d10';
  const LINE = `stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"`;
  const svgOpen = '<svg class="scene-svg" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">';

  // ---------- Bausteine ----------

  const embed = (svg, x, y, w, h) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
  const ship = (id, x, y, w, recolor) => {
    let s = SF.ships.sideSVG(id);
    if (recolor) Object.entries(recolor).forEach(([a, b]) => { s = s.split(a).join(b); });
    return embed(s, x, y, w, w * 92 / 120);
  };
  const myShip = (x, y, w) => embed(SF.ships.sideSVG(SF.state.ship.type, SF.cosmetics ? SF.cosmetics.shipColors() : null), x, y, w, w * 92 / 120);
  const fig = (code, x, y, w) => embed(SF.figure.svg(code), x, y, w, w);
  const mine = () => (SF.figure.mine ? SF.figure.mine() : '0.1.0.0.0.0.0');
  const klabauter = (x, y, w) => embed((SF.ui && SF.ui.KLABAUTER) || '<svg></svg>', x, y, w, w * 72 / 64);

  // Verläufe
  const lin = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map((c, i) => {
    const [col, op] = Array.isArray(c) ? c : [c, 1];
    return `<stop offset="${(i / (stops.length - 1)).toFixed(2)}" stop-color="${col}" stop-opacity="${op}"/>`;
  }).join('')}</linearGradient>`;
  const rad = (id, color, op = 0.9) => `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${op}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;

  // Ganze Szene: Verläufe, Inhalt und ein dunkler Rand
  function scene(id, defs, body, vig = 0.42) {
    return `${svgOpen}<defs>${defs}<radialGradient id="${id}-vig" cx="50%" cy="46%" r="74%"><stop offset=".6" stop-color="#0a0814" stop-opacity="0"/><stop offset="1" stop-color="#0a0814" stop-opacity="${vig}"/></radialGradient></defs>
      ${body}<rect width="400" height="240" fill="url(#${id}-vig)" pointer-events="none"/></svg>`;
  }

  // Fester Zufall für Sterne, Glitzern und Konfetti (jede Szene sieht immer gleich aus)
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }

  const sun = (x, y, r, c = '#ffe9a0', glow = c) => `<circle cx="${x}" cy="${y}" r="${r * 3.2}" fill="${glow}" opacity=".09"/>
    <circle cx="${x}" cy="${y}" r="${r * 2}" fill="${glow}" opacity=".18"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const moon = (x, y, r, dark) => `<circle cx="${x}" cy="${y}" r="${r * 3}" fill="#f4f1d0" opacity=".06"/><circle cx="${x}" cy="${y}" r="${r * 1.8}" fill="#f4f1d0" opacity=".12"/>
    <circle cx="${x}" cy="${y}" r="${r}" fill="#f4f1d0"/>${dark ? `<circle cx="${x + r * 0.45}" cy="${y - r * 0.3}" r="${r * 0.9}" fill="${dark}"/>`
    : `<circle cx="${x - r * 0.3}" cy="${y - r * 0.2}" r="${r * 0.2}" fill="#dcd8b8"/><circle cx="${x + r * 0.35}" cy="${y + r * 0.3}" r="${r * 0.14}" fill="#dcd8b8"/>`}`;

  function stars(n, seed, maxY = 120, color = '#fff') {
    const r = rng(seed);
    let out = '';
    for (let i = 0; i < n; i++) {
      out += `<circle cx="${(r() * 400).toFixed(0)}" cy="${(r() * maxY).toFixed(0)}" r="${(0.7 + r() * 1.2).toFixed(1)}" fill="${color}" class="sc-twinkle" style="animation-delay:${(r() * 3).toFixed(1)}s"/>`;
    }
    return out;
  }

  // Glitzern auf dem Wasser (kurze helle Striche, unten länger)
  function shimmer(y0, y1, color = 'rgba(255,255,255,.4)', seed = 3, n = 26) {
    const r = rng(seed);
    let d = '';
    for (let i = 0; i < n; i++) {
      const y = y0 + r() * (y1 - y0);
      const w = 5 + (y - y0) / (y1 - y0) * 16;
      d += `M${(r() * 400).toFixed(0)} ${y.toFixed(0)} h${w.toFixed(0)} `;
    }
    return `<path d="${d}" stroke="${color}" stroke-width="1.6" stroke-linecap="round" class="sc-twinkle"/>`;
  }

  // Spiegelung einer Lichtquelle im Wasser (Säule aus waagerechten Strichen)
  function glint(x, y0, y1, color = '#ffd27a', w0 = 26) {
    let out = '';
    for (let k = 0; k < 7; k++) {
      const y = y0 + k * (y1 - y0) / 6;
      const w = w0 * (1 - k * 0.1);
      out += `<ellipse cx="${x + (k % 2 ? 3 : -3)}" cy="${y.toFixed(0)}" rx="${w.toFixed(0)}" ry="1.8" fill="${color}" opacity="${(0.85 - k * 0.09).toFixed(2)}" class="sc-twinkle" style="animation-delay:${k * 0.25}s"/>`;
    }
    return out;
  }

  const waves = (y, color = 'rgba(255,255,255,.35)') => {
    let d = '';
    for (let row = 0; row < 3; row++) {
      for (let x = -20 + row * 23; x < 420; x += 70) d += `M${x} ${y + row * 18} q8 -6 16 0 `;
    }
    return `<g class="sc-bob"><path d="${d}" stroke="${color}" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
  };

  const clouds = (list, color = '#ffffff', op = 0.85) => list.map(([x, y, k]) => `<g class="sc-drift" opacity="${op}" fill="${color}">
      <ellipse cx="${x}" cy="${y}" rx="${22 * k}" ry="${9 * k}"/><ellipse cx="${x - 10 * k}" cy="${y - 6 * k}" rx="${11 * k}" ry="${8 * k}"/><ellipse cx="${x + 8 * k}" cy="${y - 8 * k}" rx="${13 * k}" ry="${10 * k}"/></g>`).join('');
  const gulls = (list, color = INK) => `<g class="sc-bob" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round">${list.map(([x, y]) => `<path d="M${x} ${y} q5 -6 10 0 q5 -6 10 0"/>`).join('')}</g>`;

  const coin = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f5c542" stroke="#8a6508" stroke-width="${r / 8}"/>
    <circle cx="${x}" cy="${y}" r="${r * 0.72}" fill="none" stroke="#c38d12" stroke-width="${r / 14}"/>
    <text x="${x}" y="${y + r * 0.36}" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="900" font-size="${r}" fill="#8a6508">D</text>
    <path d="M${x - r * 0.55} ${y - r * 0.35} a${r * 0.7} ${r * 0.7} 0 0 1 ${r * 0.45} -${r * 0.35}" stroke="#fff6c8" stroke-width="${r / 8}" fill="none" stroke-linecap="round"/>`;

  // Strahlen (z. B. Sonnenaufgang, Glanz der Dublone)
  function rays(x, y, n, len, color, op = 0.18, w = 0.09) {
    let out = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const ax = x + Math.cos(a - w) * len;
      const ay = y + Math.sin(a - w) * len;
      const bx = x + Math.cos(a + w) * len;
      const by = y + Math.sin(a + w) * len;
      out += `M${x} ${y} L${ax.toFixed(0)} ${ay.toFixed(0)} L${bx.toFixed(0)} ${by.toFixed(0)} Z `;
    }
    return `<path d="${out}" fill="${color}" opacity="${op}" class="sc-glow"/>`;
  }

  // Laterne auf einem Pfahl mit Lichtschein (lampId: radialer Verlauf in den defs)
  const lantern = (x, y, lampId) => `<circle cx="${x}" cy="${y - 30}" r="22" fill="url(#${lampId})" class="sc-glow"/>
    <path d="M${x} ${y} V${y - 26}" stroke="${INK}" stroke-width="3"/><rect x="${x - 4.5}" y="${y - 36}" width="9" height="11" rx="2" fill="#ffd27a" ${LINE}/>
    <path d="M${x - 5.5} ${y - 36} h11" stroke="${INK}" stroke-width="2.5"/>`;

  function houses(y, gold) {
    const list = [[0, 50, 46], [44, 38, 60], [78, 46, 40], [262, 44, 52], [302, 40, 38], [338, 62, 56]];
    return list.map(([x, w, h], i) => `<rect x="${x + w * 0.68}" y="${y - h - 22}" width="7" height="16" fill="#5a4a42" ${LINE}/>
      <rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${['#8a5444', '#66788a', '#9a7852', '#7a5678', '#56786a', '#8a6844'][i]}" ${LINE}/>
      <rect x="${x + w - 8}" y="${y - h}" width="8" height="${h}" fill="rgba(0,0,0,.18)"/>
      <path d="M${x - 4} ${y - h} L${x + w / 2} ${y - h - 19} L${x + w + 4} ${y - h} Z" fill="${gold ? '#d4a017' : '#6a3420'}" ${LINE}/>
      <rect x="${x + 6}" y="${y - h + 9}" width="11" height="11" fill="#ffd27a" ${LINE} class="flicker" style="animation-delay:${i * 0.4}s"/>
      <path d="M${x + 11.5} ${y - h + 9} v11 M${x + 6} ${y - h + 14.5} h11" stroke="${INK}" stroke-width="1"/>
      <rect x="${x + w - 17}" y="${y - 17}" width="10" height="17" rx="2" fill="#4a2d14" ${LINE}/>`).join('');
  }

  // Hafenbank mit Säulen und der Dublone auf dem Giebel
  const bank = (x, y, w, h, label = 'HAFENBANK') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e6d3a8" ${LINE}/>
    <path d="M${x - 8} ${y} L${x + w / 2} ${y - 32} L${x + w + 8} ${y} Z" fill="#d4a017" ${LINE}/>
    ${[0, 1, 2, 3, 4].map(i => `<rect x="${x + 10 + i * (w - 30) / 4}" y="${y + 8}" width="10" height="${h - 10}" fill="#f4ead0" stroke="#b8a070"/>`).join('')}
    <rect x="${x - 4}" y="${y + h - 4}" width="${w + 8}" height="6" fill="#c8b48a" ${LINE}/>
    ${coin(x + w / 2, y - 12, 12)}
    <text x="${x + w / 2}" y="${y + 22}" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="9" font-weight="700" fill="#5a3a10">${label}</text>`;

  // Kleine Sterne, die um einen Kopf kreisen (benommen)
  const dizzy = (x, y) => `<g class="sc-bob">${[0, 1, 2].map(i => `<path d="M${x + (i - 1) * 14} ${y - (i === 1 ? 6 : 0)} l2 4 4 .6 -3 2.8 .8 4.2 -3.8 -2 -3.8 2 .8 -4.2 -3 -2.8 4 -.6 z" fill="#ffd24a" stroke="${INK}" stroke-width=".8"/>`).join('')}</g>`;

  // Meerjungfrau: Oberkörper als Figur, darunter ein Fischschwanz
  const mermaid = (x, y, w) => `<path d="M${x + w * 0.32} ${y + w * 0.86} C${x + w * 0.2} ${y + w * 1.15} ${x + w * 0.5} ${y + w * 1.3} ${x + w * 0.9} ${y + w * 1.22}
      l${w * 0.16} -${w * 0.14} l-${w * 0.02} ${w * 0.24} l-${w * 0.18} -${w * 0.04} C${x + w * 0.5} ${y + w * 1.42} ${x + w * 0.1} ${y + w * 1.3} ${x + w * 0.2} ${y + w * 0.86} Z"
      fill="#2aa8a0" ${LINE}/><path d="M${x + w * 0.3} ${y + w * 1.04} q${w * 0.1} ${w * 0.06} ${w * 0.2} 0 M${x + w * 0.42} ${y + w * 1.16} q${w * 0.1} ${w * 0.06} ${w * 0.2} 0" stroke="#167a72" stroke-width="1.2" fill="none"/>
    ${fig('1.10.6.0.4.8.0', x, y, w)}`;

  // ---------- Szenen ----------

  const SCENES = {
    // Port Dublone am Abend (Hafenbild: Streifen y 86 bis 182)
    hafen: () => scene('hafen', lin('hafen-sky', ['#2b2350', '#7a3e78', '#e0705a', '#f6b25e']) + lin('hafen-sea', ['#2f5f86', '#142a44']) + rad('hafen-lamp', '#ffd27a', 0.6), `
      <rect width="400" height="240" fill="url(#hafen-sky)"/>
      ${sun(232, 70, 16, '#ffd27a')}
      ${clouds([[70, 44, 1.1], [300, 30, 0.8], [180, 24, 0.6]], '#f6b8a0', 0.55)}
      ${gulls([[110, 70], [140, 56], [330, 80]])}
      <path d="M0 150 Q60 120 120 140 T240 132 T400 128 V176 H0 Z" fill="#4a3060" opacity=".55"/>
      ${houses(172, true)}
      ${bank(140, 104, 120, 68)}
      <rect x="0" y="168" width="400" height="10" fill="#7a5632" ${LINE}/>
      ${[30, 92, 300, 362].map(x => `<rect x="${x}" y="160" width="8" height="10" rx="2" fill="#4a2d14" ${LINE}/>`).join('')}
      ${lantern(124, 168, 'hafen-lamp')}${lantern(276, 168, 'hafen-lamp')}
      <rect x="0" y="178" width="400" height="62" fill="url(#hafen-sea)"/>
      ${glint(232, 184, 232, '#ffd27a', 30)}${glint(124, 182, 210, '#ffd27a', 10)}${glint(276, 182, 210, '#ffd27a', 10)}
      ${shimmer(182, 236, 'rgba(255,220,170,.35)', 5)}
      ${waves(192)}
      <g class="sc-bob" style="animation-delay:-1s">${ship('brig', 10, 106, 112)}</g>
      <g class="sc-bob" style="animation-delay:-2s">${ship('galleon', 284, 110, 110)}</g>`),

    // Die Goldene Dublone im Tresor der Hafenbank
    tresor: () => scene('tresor', lin('tresor-wall', ['#4a4036', '#241e19']) + rad('tresor-glow', '#ffe58a', 0.95) + lin('tresor-beam', [['#fff3c0', 0.35], ['#fff3c0', 0]]) +
      lin('tresor-door', ['#8a857e', '#4a4640'], 1, 1) + lin('tresor-floor', ['#3a312a', '#1a1512']), `
      <rect width="400" height="240" fill="url(#tresor-wall)"/>
      ${[0, 1, 2, 3, 4].map(r => `<path d="M0 ${r * 40} H400" stroke="#1a1612" stroke-width="2"/>${[0, 1, 2, 3, 4, 5].map(c => `<path d="M${c * 80 + (r % 2) * 40} ${r * 40} V${r * 40 + 40}" stroke="#1a1612" stroke-width="2"/>`).join('')}`).join('')}
      <rect x="0" y="196" width="400" height="44" fill="url(#tresor-floor)"/>
      ${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${200 + (i - 3) * 30} 196 L${200 + (i - 3) * 90} 240" stroke="#120e0b" stroke-width="1.5"/>`).join('')}
      <circle cx="58" cy="120" r="62" fill="#1a1612"/>
      <circle cx="58" cy="120" r="54" fill="url(#tresor-door)" ${LINE} stroke-width="3"/>
      <circle cx="58" cy="120" r="36" fill="none" stroke="#3d3a35" stroke-width="4"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<circle cx="${(58 + 46 * Math.cos(i * Math.PI / 4)).toFixed(1)}" cy="${(120 + 46 * Math.sin(i * Math.PI / 4)).toFixed(1)}" r="3.5" fill="#c8c2b8" stroke="#3d3a35"/>`).join('')}
      <path d="M58 96 V144 M34 120 H82 M41 103 L75 137 M75 103 L41 137" stroke="#a8a29a" stroke-width="5" stroke-linecap="round"/>
      <circle cx="58" cy="120" r="8" fill="#d4a017" ${LINE}/>
      <path d="M300 92 h80 v104 h-80 z" fill="#2a2018" ${LINE}/>
      ${[0, 1].map(r => `<path d="M300 ${130 + r * 36} h80" stroke="#5a4230" stroke-width="4"/>`).join('')}
      ${[[310, 126], [328, 126], [346, 120], [312, 160], [338, 162], [360, 158]].map(([x, y]) => `<rect x="${x}" y="${y}" width="16" height="${130 + (y > 140 ? 36 : 0) - y}" rx="2" fill="#f0c040" stroke="#8a6508"/>`).join('')}
      ${[[352, 190], [368, 188]].map(([x, y]) => `<path d="M${x} ${y} l8 -10 h10 l-8 10 z" fill="#f5c542" stroke="#8a6508"/>`).join('')}
      <path d="M200 0 L140 196 L260 196 Z" fill="url(#tresor-beam)"/>
      <circle cx="200" cy="124" r="78" fill="url(#tresor-glow)" class="sc-glow"/>
      ${rays(200, 124, 14, 74, '#ffe58a', 0.14)}
      <rect x="176" y="168" width="48" height="40" fill="#8a7a6a" ${LINE}/><rect x="168" y="160" width="64" height="10" rx="2" fill="#a89888" ${LINE}/><rect x="166" y="206" width="68" height="8" fill="#6a5a4a" ${LINE}/>
      <ellipse cx="200" cy="156" rx="30" ry="8" fill="#a01e2e" ${LINE}/><ellipse cx="194" cy="153" rx="12" ry="2.5" fill="rgba(255,255,255,.25)"/>
      <g class="sc-bob">${coin(200, 124, 26)}</g>
      ${[[150, 100], [252, 96], [176, 70], [230, 150]].map(([x, y], i) => `<path d="M${x} ${y - 6} l1.6 4.4 4.4 1.6 -4.4 1.6 -1.6 4.4 -1.6 -4.4 -4.4 -1.6 4.4 -1.6 z" fill="#fff6c8" class="sc-twinkle" style="animation-delay:${i * 0.5}s"/>`).join('')}
      ${[118, 282].map(x => `<rect x="${x - 3}" y="176" width="6" height="34" fill="#d4a017" ${LINE}/><circle cx="${x}" cy="174" r="5" fill="#f5c542" ${LINE}/>`).join('')}
      <path d="M121 182 Q160 200 200 192 Q240 200 279 182" stroke="#a01e2e" stroke-width="4" fill="none" stroke-linecap="round"/>`),

    // Nacht: das Schiff mit den schwarzen Segeln schleicht in den Hafen
    nacht: () => scene('nacht', lin('nacht-sky', ['#03050c', '#0f1a33', '#1d3152']) + lin('nacht-sea', ['#0d2236', '#040a14']) + rad('nacht-lamp', '#ffd27a', 0.7), `
      <rect width="400" height="240" fill="url(#nacht-sky)"/>
      ${stars(34, 11, 110)}
      ${moon(330, 46, 18, '#0d1830')}
      <g class="sc-drift" opacity=".5"><ellipse cx="90" cy="70" rx="70" ry="6" fill="#33445e"/><ellipse cx="250" cy="96" rx="90" ry="5" fill="#33445e"/></g>
      ${houses(176, false)}
      <rect x="0" y="100" width="400" height="76" fill="rgba(4,10,26,.42)"/>
      <rect x="0" y="176" width="400" height="64" fill="url(#nacht-sea)"/>
      ${glint(326, 182, 236, '#e8e4c0', 18)}
      ${shimmer(182, 236, 'rgba(170,200,255,.28)', 9)}
      <g class="sc-bob">${ship('frigate', 214, 92, 158, { '#ece4cc': '#141418', '#3b2a1a': '#101014', '#16181d': '#c0392b', '#ffd27a': '#3a3a30' })}</g>
      <g class="sc-drift"><ellipse cx="120" cy="152" rx="150" ry="13" fill="#cfd8e8" opacity=".14"/><ellipse cx="300" cy="172" rx="130" ry="10" fill="#cfd8e8" opacity=".13"/><ellipse cx="200" cy="196" rx="200" ry="8" fill="#cfd8e8" opacity=".1"/></g>
      <circle cx="166" cy="168" r="26" fill="url(#nacht-lamp)" class="sc-glow"/>
      ${glint(166, 196, 222, '#ffd27a', 8)}
      <path d="M116 186 L176 186 L168 197 L124 197 Z" fill="#2a1a0c" ${LINE}/>
      <path d="M138 186 C136 170 140 160 147 157 C154 160 157 170 155 186 Z" fill="#050505"/>
      <path d="M140 160 C142 148 152 148 154 160 Z" fill="#050505"/><circle cx="147" cy="153" r="6.5" fill="#050505"/>
      <path d="M126 186 L106 200 M168 186 L190 172" stroke="#3a2a1a" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M162 162 v6" stroke="#3a2a1a" stroke-width="1.5"/><rect x="159" y="167" width="7" height="8" rx="1.5" fill="#ffd27a" ${LINE} class="flicker"/>`),

    // Morgen: Die Goldene Dublone ist weg – in der Schalterhalle der Hafenbank
    morgen: () => scene('morgen', lin('morgen-wall', ['#7a6c5c', '#4e443a']) + lin('morgen-beam', [['#fff6d0', 0.4], ['#fff6d0', 0]]) + lin('morgen-col', ['#e8dcc0', '#b8a888'], 1, 0), `
      <rect width="400" height="240" fill="url(#morgen-wall)"/>
      <path d="M170 0 h60 v70 a30 30 0 0 1 -60 0 z" fill="#bcd6e8" ${LINE}/><path d="M200 0 v100 M170 40 h60" stroke="${INK}" stroke-width="2"/>
      <path d="M170 60 L120 182 L280 182 L230 60 Z" fill="url(#morgen-beam)"/>
      ${[16, 78, 298, 360].map(x => `<rect x="${x}" y="18" width="26" height="158" fill="url(#morgen-col)" ${LINE}/><rect x="${x - 5}" y="12" width="36" height="10" fill="#d8ccb0" ${LINE}/><rect x="${x - 5}" y="172" width="36" height="8" fill="#d8ccb0" ${LINE}/>`).join('')}
      <rect x="0" y="180" width="400" height="60" fill="#6a5a48"/>
      ${[0, 1, 2, 3].map(r => `<path d="M0 ${186 + r * 14} H400" stroke="#4a3e32" stroke-width="1.5"/>`).join('')}
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<path d="M${200 + (i - 4) * 30} 180 L${200 + (i - 4) * 70} 240" stroke="#4a3e32" stroke-width="1.5"/>`).join('')}
      <rect x="176" y="132" width="48" height="46" fill="#8a7a6a" ${LINE}/><rect x="168" y="124" width="64" height="10" rx="2" fill="#a89888" ${LINE}/>
      <ellipse cx="200" cy="121" rx="28" ry="7" fill="#a01e2e" ${LINE}/><ellipse cx="200" cy="120" rx="12" ry="3" fill="#7a1622"/>
      <path d="M176 118 L170 96 M224 118 L232 98 M188 116 L184 92" stroke="#bfe3f2" stroke-width="2" opacity=".8"/>
      <path d="M158 182 l10 -6 M248 180 l-8 -7 M236 186 l12 -2" stroke="#bfe3f2" stroke-width="2" opacity=".7"/>
      <text x="200" y="88" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="900" font-size="46" fill="#f5c542" stroke="${INK}" stroke-width="1.5" class="sc-bob">?</text>
      <path d="M122 214 L150 196" stroke="#d4a017" stroke-width="6" stroke-linecap="round"/><circle cx="152" cy="195" r="5" fill="#f5c542" ${LINE}/>
      ${[['0.1.1.2.2.1.1', 4], ['4.2.0.1.0.0.3', 82], ['5.5.6.0.1.2.7', 250], ['1.6.3.6.3.8.5', 326]].map(([c, x]) => fig(c, x, 168, 70)).join('')}
      ${fig(mine(), 165, 166, 72)}
      ${[40, 120, 280, 360].map((x, i) => `<text x="${x}" y="166" text-anchor="middle" font-size="22" font-weight="900" fill="#ff6b5a" stroke="${INK}" stroke-width=".8" class="sc-twinkle" style="animation-delay:${i * 0.2}s">!</text>`).join('')}`),

    // Hyperinflation: Bäckerei, Preistafel, Türme aus Geldbündeln, Scheine regnen
    inflation: () => scene('inflation', lin('inflation-sky', ['#8fc3e8', '#e8e0c8']), `
      <rect width="400" height="240" fill="url(#inflation-sky)"/>
      <path d="M220 60 h40 v150 h-40 z M262 80 h34 v130 h-34 z M330 50 h70 v160 h-70 z" fill="#b8a48a" opacity=".55"/>
      <rect x="20" y="60" width="200" height="150" fill="#8a5a3a" ${LINE}/>
      <path d="M14 60 h212 l-10 20 h-192 z" fill="#c0392b" ${LINE}/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${24 + i * 32} 60 h16 l-4 20 h-16 z" fill="#fff6ea"/>`).join('')}
      <rect x="40" y="86" width="160" height="22" fill="#f4ead0" ${LINE}/>
      <text x="120" y="102" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="900" font-size="15" fill="#5a2a1a">BÄCKEREI</text>
      <rect x="40" y="114" width="84" height="58" fill="#ffe9b0" ${LINE}/>
      ${[0, 1, 2].map(i => `<ellipse cx="${58 + i * 24}" cy="156" rx="11" ry="7" fill="#c8862a" ${LINE}/><path d="M${52 + i * 24} 154 l4 -3 M${58 + i * 24} 155 l4 -3" stroke="#f0c070" stroke-width="1.5"/>`).join('')}
      <rect x="134" y="112" width="74" height="72" fill="#26302a" stroke="#6b4a2a" stroke-width="4"/>
      <text x="171" y="128" text-anchor="middle" font-size="10" fill="#fff" font-weight="700">BROT</text>
      <text x="171" y="142" text-anchor="middle" font-size="8" fill="#cfd" text-decoration="line-through">1 Milliarde</text>
      <text x="171" y="154" text-anchor="middle" font-size="8" fill="#cfd" text-decoration="line-through">1 Billion</text>
      <text x="171" y="170" text-anchor="middle" font-size="8.5" fill="#ffe58a" font-weight="700" class="sc-twinkle">1 Sextilliarde</text>
      <rect x="0" y="206" width="400" height="34" fill="#9a8a72"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<path d="M${i * 44 - 10} 206 v34 M${i * 44 + 12} 218 h30 M${i * 44 - 10} 230 h30" stroke="#7a6a54" stroke-width="1.5"/>`).join('')}
      ${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${262 + (i % 2) * 4}" y="${192 - i * 20}" width="56" height="18" rx="3" fill="#a8c890" ${LINE}/><rect x="${286 + (i % 2) * 4}" y="${192 - i * 20}" width="8" height="18" fill="#e8d9a8"/>`).join('')}
      ${fig('3.0.0.0.1.4.4', 322, 154, 62)}${fig('5.5.6.0.1.2.7', 222, 158, 56)}
      <g class="sc-drift">${[[300, 30, -18], [350, 70, 14], [240, 20, 30], [120, 30, -10], [60, 20, 22]].map(([x, y, a]) => `<rect x="${x}" y="${y}" width="30" height="16" fill="#b9d3a0" ${LINE} transform="rotate(${a} ${x + 15} ${y + 8})"/>`).join('')}</g>`),

    // Der Klabautermann erscheint – in der Kajüte, bei Kerzenlicht
    klabauter: () => scene('klabauter', lin('klabauter-wall', ['#5a3a24', '#2e1d12']) + rad('klabauter-lamp', '#ffd25e', 0.7) + lin('klabauter-port', ['#14223e', '#3a5a7a']), `
      <rect width="400" height="240" fill="url(#klabauter-wall)"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<path d="M${i * 48 + 10} 0 V176" stroke="#24160c" stroke-width="2"/>`).join('')}
      <rect x="0" y="0" width="400" height="16" fill="#3a2414" ${LINE}/>
      <circle cx="322" cy="78" r="36" fill="#d4a017" ${LINE}/><circle cx="322" cy="78" r="28" fill="url(#klabauter-port)" ${LINE}/>
      ${moon(332, 66, 7)}<path d="M294 92 q14 -6 28 0 t28 0" stroke="rgba(200,220,255,.5)" stroke-width="2" fill="none"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${(322 + 32 * Math.cos(i * 1.047)).toFixed(1)}" cy="${(78 + 32 * Math.sin(i * 1.047)).toFixed(1)}" r="2.2" fill="#8a6508"/>`).join('')}
      <rect x="20" y="70" width="70" height="8" fill="#4a2d14" ${LINE}/>
      ${[[24, '#2e8b57'], [36, '#8a3a2a'], [48, '#2c5d8a'], [62, '#d4a017']].map(([x, c], i) => `<rect x="${x}" y="${48 + (i % 2) * 6}" width="10" height="${22 - (i % 2) * 6}" rx="2" fill="${c}" ${LINE}/>`).join('')}
      <path d="M96 0 V28" stroke="${INK}" stroke-width="2"/>
      <circle cx="96" cy="44" r="40" fill="url(#klabauter-lamp)" class="sc-glow"/>
      <rect x="88" y="28" width="16" height="22" rx="3" fill="#ffd25e" ${LINE} class="flicker"/><path d="M86 28 h20 M86 50 h20" stroke="${INK}" stroke-width="3"/>
      <rect x="0" y="176" width="400" height="64" fill="#4a2d18"/>
      ${[0, 1, 2, 3].map(i => `<path d="M0 ${186 + i * 14} H400" stroke="#2e1c0e" stroke-width="2"/>`).join('')}
      <path d="M100 172 h220 l14 14 h-248 z" fill="#7a4a24" ${LINE}/>
      <rect x="114" y="186" width="10" height="44" fill="#5a3418" ${LINE}/><rect x="296" y="186" width="10" height="44" fill="#5a3418" ${LINE}/>
      <path d="M132 168 l70 -6 l40 10 l-60 6 z" fill="#f3e6c4" ${LINE}/>
      <path d="M150 168 q14 -8 26 -2 t24 -2" stroke="#c0392b" stroke-width="1.6" stroke-dasharray="3 3" fill="none"/>
      <path d="M204 160 l6 6 M210 160 l-6 6" stroke="#c0392b" stroke-width="2.2"/>
      <circle cx="280" cy="150" r="30" fill="url(#klabauter-lamp)" class="sc-glow"/>
      <rect x="275" y="152" width="10" height="20" fill="#f4ead0" ${LINE}/><path d="M280 150 q-4 -6 0 -12 q4 6 0 12 z" fill="#ffb030" class="flicker"/>
      <circle cx="210" cy="104" r="80" fill="url(#klabauter-lamp)" class="sc-glow" opacity=".7"/>
      <g class="sc-bob">${klabauter(160, 48, 110)}</g>`),

    // Abend: Umtausch in der Hafenbank, die Leute stehen Schlange
    abend: () => scene('abend', lin('abend-sky', ['#2a2050', '#8a4a7a', '#f0905a']) + rad('abend-lamp', '#ffd27a', 0.6), `
      <rect width="400" height="240" fill="url(#abend-sky)"/>
      ${sun(70, 120, 18, '#ffcf7a')}
      ${clouds([[120, 40, 1], [320, 30, 1.2]], '#f6b8a0', 0.45)}
      ${houses(180, true)}
      ${bank(130, 100, 140, 80, '')}
      <rect x="146" y="110" width="108" height="40" fill="#f4ead0" ${LINE}/>
      <text x="200" y="126" text-anchor="middle" font-size="10" font-weight="800" fill="#5a3a10">UMTAUSCH</text>
      <text x="200" y="141" text-anchor="middle" font-size="8.5" fill="#5a3a10">1 Billion D = 1 Bernstein</text>
      <rect x="0" y="180" width="400" height="60" fill="#c8a870"/>
      ${[0, 1, 2, 3].map(i => `<path d="M0 ${190 + i * 13} H400" stroke="#b09058" stroke-width="1.2"/>`).join('')}
      ${lantern(118, 182, 'abend-lamp')}${lantern(282, 182, 'abend-lamp')}
      ${[['0.3.7.3.7.0.5', 158], ['2.10.0.0.4.7.0', 196], ['1.6.0.1.0.7.0', 234]].map(([c, x]) => fig(c, x, 170, 50)).join('')}
      ${[[60, 206], [96, 222], [310, 212], [344, 200], [250, 226]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="6" fill="#f0a030" stroke="#a05a10" stroke-width="1.5" class="sc-twinkle" style="animation-delay:${i * 0.3}s"/>`).join('')}
      ${[0, 1, 2, 3].map(i => `<rect x="${30 + i * 90}" y="${222 + (i % 2) * 6}" width="22" height="12" fill="#b9d3a0" stroke="#7a9a6a" transform="rotate(${i * 9 - 12} ${41 + i * 90} ${228 + (i % 2) * 6})"/>`).join('')}`),

    // Bernsteinbucht: Fischerdorf am Strand (Hafenbild: Streifen y 106 bis 202)
    fischer: () => scene('fischer', lin('fischer-sky', ['#4a82c8', '#a8c8e0', '#f4c890']) + lin('fischer-sea', ['#2f7aa0', '#1a5070']), `
      <rect width="400" height="240" fill="url(#fischer-sky)"/>
      ${sun(320, 120, 22, '#ffe0a0')}
      ${clouds([[80, 50, 1.2], [220, 34, 0.9]])}
      ${gulls([[150, 84], [185, 72], [60, 100]])}
      <rect x="0" y="150" width="400" height="90" fill="url(#fischer-sea)"/>
      ${glint(320, 154, 196, '#ffe0a0', 26)}${shimmer(154, 200, 'rgba(255,255,255,.35)', 7, 18)}
      ${waves(166)}
      <path d="M0 196 C90 170 200 178 400 204 L400 240 L0 240 Z" fill="#e8d39a" ${LINE}/>
      <path d="M0 204 C90 180 200 188 400 212" stroke="#f6e8bc" stroke-width="3" fill="none"/>
      ${[[30, 44, '#7a4a3a'], [86, 36, '#5d6b7a'], [130, 40, '#8a6a4a']].map(([x, h, c]) => `<rect x="${x}" y="${190 - h}" width="40" height="${h}" fill="${c}" ${LINE}/>
        <path d="M${x - 4} ${190 - h} L${x + 20} ${170 - h} L${x + 44} ${190 - h} Z" fill="#b8402e" ${LINE}/>
        <rect x="${x + 6}" y="${198 - h}" width="10" height="10" fill="#ffe9a8" ${LINE}/>
        <rect x="${x + 24}" y="174" width="9" height="16" rx="2" fill="#4a2d14" ${LINE}/>`).join('')}
      <path d="M196 188 V156 M256 192 V158 M196 160 Q226 176 256 162" stroke="#6b4a2a" stroke-width="3" fill="none"/>
      <path d="M200 164 l52 0 M204 172 l46 0 M210 180 l40 0 M210 162 v20 M222 164 v20 M234 166 v18 M246 164 v18" stroke="#c8b48a" stroke-width="1.2"/>
      <g class="sc-bob">${ship('sloop', 280, 120, 80)}</g>
      <path d="M330 206 q18 8 36 0 l-4 8 h-28 z" fill="#8a5a2b" ${LINE}/>
      ${[[60, 214], [150, 222], [240, 216], [330, 226]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="5" fill="#f0a030" stroke="#a05a10" stroke-width="1.5" class="sc-twinkle" style="animation-delay:${i * 0.4}s"/>`).join('')}`),

    // Schmugglerinsel: Hütten auf Pfählen bei Nacht (Hafenbild: Streifen y 100 bis 196)
    schmuggler: () => scene('schmuggler', lin('schmuggler-sky', ['#0a1024', '#2a3a5c']) + lin('schmuggler-sea', ['#14304a', '#081626']) + rad('schmuggler-lamp', '#ffd25e', 0.7), `
      <rect width="400" height="240" fill="url(#schmuggler-sky)"/>
      ${stars(22, 21, 90)}
      ${moon(70, 56, 15)}
      <path d="M250 162 C280 90 330 70 400 80 L400 170 Z" fill="#1a2a22" ${LINE}/>
      ${[[300, 100], [340, 90], [370, 104]].map(([x, y]) => `<path d="M${x} ${y + 40} q2 -24 -2 -36" stroke="#2a3a2a" stroke-width="4" fill="none"/><path d="M${x - 2} ${y + 4} q-12 -6 -22 2 M${x - 2} ${y + 4} q10 -10 22 -4 M${x - 2} ${y + 4} q-4 -12 -14 -14" stroke="#24402e" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}
      <rect x="0" y="160" width="400" height="80" fill="url(#schmuggler-sea)"/>
      ${glint(70, 166, 214, '#e8e4c0', 14)}${shimmer(166, 236, 'rgba(160,200,255,.25)', 13, 16)}
      ${waves(178, 'rgba(160,200,255,.25)')}
      ${[[40, 120], [120, 110], [200, 124]].map(([x, y]) => `<path d="M${x + 6} ${y + 30} V176 M${x + 44} ${y + 30} V176" stroke="#3a2a1a" stroke-width="4"/>
        <rect x="${x}" y="${y}" width="50" height="32" fill="#5a3a22" ${LINE}/><path d="M${x - 6} ${y} L${x + 25} ${y - 20} L${x + 56} ${y} Z" fill="#3a2a1a" ${LINE}/>
        <circle cx="${x + 24}" cy="${y + 16}" r="16" fill="url(#schmuggler-lamp)" class="sc-glow"/>
        <rect x="${x + 18}" y="${y + 10}" width="12" height="12" fill="#ffd25e" ${LINE} class="flicker"/>`).join('')}
      <path d="M30 150 H250" stroke="#4a3520" stroke-width="5"/>
      <g class="sc-bob">${ship('brig', 290, 110, 90, { '#f4efe0': '#4a4a4a' })}</g>
      ${[90, 170].map(x => `<path d="M${x} 132 v14" stroke="#4a3520" stroke-width="2"/><circle cx="${x}" cy="130" r="18" fill="url(#schmuggler-lamp)" class="sc-glow"/><circle cx="${x}" cy="130" r="5" fill="#ffd25e" class="flicker"/>${glint(x, 182, 210, '#ffd27a', 6)}`).join('')}
      <g class="sc-drift"><ellipse cx="200" cy="176" rx="200" ry="7" fill="#cfd8e8" opacity=".1"/></g>`),

    // Sieg: Morgengrauen auf dem Deck des Holländers – Long John sitzt benommen da, die Dublone glänzt
    sieg: () => scene('sieg', lin('sieg-sky', ['#24304a', '#6a7a96', '#f0c088']) + rad('sieg-glow', '#ffe58a', 0.95) + lin('sieg-deck', ['#5a6470', '#2e353c']), `
      <rect width="400" height="240" fill="url(#sieg-sky)"/>
      ${rays(300, 150, 16, 260, '#ffe9b0', 0.07)}
      ${sun(300, 152, 22, '#ffe0a0')}
      <g class="sc-drift"><ellipse cx="100" cy="80" rx="170" ry="16" fill="#e8eef8" opacity=".16"/><ellipse cx="320" cy="110" rx="150" ry="12" fill="#e8eef8" opacity=".14"/></g>
      <rect x="338" y="0" width="14" height="160" fill="#3a444e" ${LINE}/>
      <path d="M262 14 Q330 30 392 18 L386 70 L370 60 L356 82 L340 64 L322 86 L306 66 L288 84 L268 74 Z" fill="#b8cce0" opacity=".7" ${LINE}/>
      <path d="M58 160 L62 100 L70 92 L66 108 L76 96 L70 160 Z" fill="#3a444e" ${LINE}/>
      <path d="M0 150 H400" stroke="#2a3038" stroke-width="5"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<rect x="${i * 50 + 4}" y="128" width="6" height="22" fill="#3a444e"/>`).join('')}
      <path d="M0 124 H400" stroke="#4a545e" stroke-width="5"/>
      <path d="M0 150 H400 V240 H0 Z" fill="url(#sieg-deck)"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<path d="M${200 + (i - 5) * 24} 150 L${200 + (i - 5) * 70} 240" stroke="#262c32" stroke-width="1.5"/>`).join('')}
      ${[0, 1, 2].map(i => `<path d="M0 ${168 + i * 24} H400" stroke="#262c32" stroke-width="1"/>`).join('')}
      ${fig('1.1.3.3.2.4.1', 34, 140, 84)}${dizzy(76, 140)}
      <path d="M120 222 L150 200" stroke="#c4c8ce" stroke-width="4" stroke-linecap="round"/><path d="M118 224 l6 -2" stroke="#d4a017" stroke-width="5" stroke-linecap="round"/>
      ${fig(mine(), 170, 104, 112)}
      <circle cx="262" cy="92" r="56" fill="url(#sieg-glow)" class="sc-glow"/>
      ${rays(262, 92, 12, 54, '#fff3b0', 0.3)}
      <path d="M238 150 Q246 120 258 108" stroke="#f2c9a0" stroke-width="8" stroke-linecap="round" fill="none"/>
      <g class="sc-bob">${coin(262, 92, 20)}</g>`),

    // Fest in Port Dublone: Feuerwerk, Lichterketten, Wimpel
    fest: () => scene('fest', lin('fest-sky', ['#0a0f2a', '#24285a', '#4a3a6a']) + rad('fest-lamp', '#ffd27a', 0.7), `
      <rect width="400" height="240" fill="url(#fest-sky)"/>
      ${stars(18, 31, 90)}
      ${[[80, 54, '#f5c542', 26], [200, 36, '#e86a7a', 30], [322, 58, '#6ad0e8', 26], [140, 92, '#9ae86a', 18], [272, 96, '#f0a030', 20]].map(([x, y, c, r], i) => `<g class="sc-twinkle" style="animation-delay:${i * 0.35}s">
        ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(k => {
          const a = k * Math.PI / 6;
          return `<circle cx="${(x + Math.cos(a) * r).toFixed(1)}" cy="${(y + Math.sin(a) * r).toFixed(1)}" r="2.4" fill="${c}"/><circle cx="${(x + Math.cos(a + 0.26) * r * 0.6).toFixed(1)}" cy="${(y + Math.sin(a + 0.26) * r * 0.6).toFixed(1)}" r="1.6" fill="#fff6d0"/>`;
        }).join('')}<circle cx="${x}" cy="${y}" r="${r * 0.9}" fill="${c}" opacity=".12"/></g>`).join('')}
      <path d="M160 240 Q170 160 200 40" stroke="rgba(255,230,160,.35)" stroke-width="2" fill="none" stroke-dasharray="3 5"/>
      ${houses(176, true)}
      ${bank(140, 108, 120, 68)}
      <path d="M0 92 Q100 120 200 96 T400 92" stroke="${INK}" stroke-width="1.2" fill="none"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(i => {
        const x = 14 + i * 28;
        const y = 92 + Math.sin(i / 13 * Math.PI * 2) * 8 + (i < 7 ? 10 * Math.sin(i / 7 * Math.PI) : 0);
        return `<path d="M${x - 6} ${y.toFixed(1)} h12 l-6 11 z" fill="${['#c0392b', '#f5c542', '#2c5d8a', '#2e8b57'][i % 4]}" ${LINE}/>`;
      }).join('')}
      <path d="M0 156 Q200 186 400 156" stroke="${INK}" stroke-width="1.2" fill="none"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => {
        const x = 20 + i * 45;
        const y = 156 + Math.sin(i / 8 * Math.PI) * 15;
        return `<circle cx="${x}" cy="${(y + 6).toFixed(1)}" r="12" fill="url(#fest-lamp)" class="sc-glow"/><circle cx="${x}" cy="${(y + 6).toFixed(1)}" r="4.5" fill="${['#ffd27a', '#ff9a7a', '#a8e0ff'][i % 3]}" ${LINE}/>`;
      }).join('')}
      <rect x="0" y="176" width="400" height="64" fill="#1d4e6e"/>
      ${shimmer(180, 236, 'rgba(255,220,160,.3)', 17, 18)}
      ${(() => { const r = rng(41); let o = ''; for (let i = 0; i < 30; i++) o += `<rect x="${(r() * 400).toFixed(0)}" y="${(r() * 150).toFixed(0)}" width="4" height="6" fill="${['#f5c542', '#e86a7a', '#6ad0e8', '#9ae86a'][i % 4]}" transform="rotate(${(r() * 90).toFixed(0)})" class="sc-twinkle" style="animation-delay:${(r() * 2).toFixed(1)}s"/>`; return `<g class="sc-drift">${o}</g>`; })()}
      ${[['0.3.7.3.7.0.5', 20], ['2.10.0.0.4.7.0', 90], ['1.6.0.1.0.7.0', 250], ['1.2.0.0.0.8.0', 320]].map(([c, x]) => fig(c, x, 172, 66)).join('')}
      ${fig(mine(), 160, 160, 80)}`),

    // Ablegen: Sonnenaufgang, Port Dublone am Horizont, das eigene Schiff mit dem Klabautermann am Bug
    ablegen: () => scene('ablegen', lin('ablegen-sky', ['#3a6aa8', '#e8a87a', '#ffe2a8']) + lin('ablegen-sea', ['#2a6a8e', '#123a58']), `
      <rect width="400" height="240" fill="url(#ablegen-sky)"/>
      ${rays(70, 150, 14, 240, '#fff3c0', 0.12)}
      ${sun(70, 150, 24, '#ffe9a0')}
      ${clouds([[200, 50, 1.1], [330, 80, 0.9]], '#ffd8c8', 0.6)}
      <path d="M0 150 V138 h14 v-6 h10 v6 h8 v-10 h12 v10 h10 v-14 l4 -6 l4 6 v14 h12 v12 Z" fill="#5a4a6a" opacity=".7"/>
      ${gulls([[150, 64], [176, 52], [240, 90]])}
      <rect x="0" y="150" width="400" height="90" fill="url(#ablegen-sea)"/>
      ${glint(70, 156, 214, '#ffe0a0', 30)}${shimmer(156, 236, 'rgba(255,255,255,.35)', 23)}
      ${waves(172)}
      <g class="sc-bob">${myShip(120, 72, 170)}${klabauter(270, 118, 30)}</g>
      <path d="M126 200 q20 6 40 0 M300 196 q16 6 32 0" stroke="rgba(255,255,255,.7)" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <g transform="translate(350 60)"><circle r="32" fill="#f4ead0" ${LINE} stroke-width="2"/><circle r="26" fill="none" stroke="#c8b48a" stroke-width="1.5"/>
        <path d="M0 -26 L5 0 L0 26 L-5 0 Z" fill="#5a3a10"/><path d="M-26 0 L0 -5 L26 0 L0 5 Z" fill="#8a6a4a"/>
        <path d="M0 0 L17 -17" stroke="#c0392b" stroke-width="4" stroke-linecap="round" class="sc-twinkle"/><circle r="3" fill="#d4a017" ${LINE}/>
        <text y="-34" text-anchor="middle" font-size="9" font-weight="700" fill="#5a3a10">N</text></g>`),

    // Kapitel 6: Port Dublone friert zu
    eis: () => scene('eis', lin('eis-sky', ['#5f7896', '#dfeaf2']) + lin('eis-sea', ['#8ab4d0', '#5a8aac']), `
      <rect width="400" height="240" fill="url(#eis-sky)"/>
      ${sun(200, 60, 14, '#ffffff', '#e8f4ff')}
      ${clouds([[70, 40, 1.3], [210, 28, 1], [330, 46, 1.2]], '#eef4f8', 0.8)}
      ${houses(172, false)}
      ${[[0, 50, 46], [44, 38, 60], [78, 46, 40], [262, 44, 52], [302, 40, 38], [338, 62, 56]].map(([x, w, h]) => `<path d="M${x - 4} ${172 - h} L${x + w / 2} ${172 - h - 19} L${x + w + 4} ${172 - h} Q${x + w / 2} ${172 - h - 6} ${x - 4} ${172 - h} Z" fill="#ffffff" ${LINE}/>
        <path d="M${x + 2} ${172 - h} v6 M${x + w - 4} ${172 - h} v8 M${x + w / 2} ${172 - h} v5" stroke="#cfe6f4" stroke-width="2" stroke-linecap="round"/>`).join('')}
      <rect x="0" y="172" width="400" height="68" fill="url(#eis-sea)"/>
      <rect x="120" y="168" width="160" height="8" fill="#6b4a2a" ${LINE}/>
      ${[[20, 190, 70], [110, 206, 90], [230, 192, 80], [320, 212, 70], [60, 224, 80], [200, 226, 100]].map(([x, y, w]) => `<path d="M${x} ${y} l${w * 0.3} -7 l${w * 0.5} 3 l${w * 0.2} 8 l-${w * 0.4} 6 l-${w * 0.5} -3 Z" fill="#f4faff" stroke="#9fc0d6" stroke-width="1.5"/>`).join('')}
      <g>${ship('brig', 150, 108, 104)}</g>
      <path d="M150 184 q52 -8 104 0 l-6 6 q-46 -5 -92 0 Z" fill="#ffffff" stroke="#9fc0d6" stroke-width="1.5"/>
      ${(() => { const r = rng(51); let o = ''; for (let i = 0; i < 40; i++) o += `<circle cx="${(r() * 400).toFixed(0)}" cy="${(r() * 230).toFixed(0)}" r="${(1.2 + r() * 1.8).toFixed(1)}" fill="#fff" opacity=".9"/>`; return `<g class="sc-drift">${o}</g>`; })()}`),

    // Kapitel 7: Ankunft in der Smaragdsee (Hafenbild: Streifen y 110 bis 206)
    smaragd: () => scene('smaragd', lin('smaragd-sky', ['#2f90d4', '#8fd0e8', '#d8f4e0']) + lin('smaragd-sea', ['#3cc4bc', '#1a8a94']), `
      <rect width="400" height="240" fill="url(#smaragd-sky)"/>
      ${sun(80, 70, 22, '#fff6c2')}
      ${clouds([[230, 40, 1.2], [340, 64, 0.9]])}
      ${gulls([[150, 60], [185, 46]])}
      <path d="M150 150 Q210 70 270 120 Q320 60 400 110 L400 160 L150 160 Z" fill="#3f9a5a" ${LINE}/>
      <path d="M220 150 Q280 96 340 132 Q370 110 400 128 L400 160 L220 160 Z" fill="#57b46a"/>
      <path d="M262 106 l3 -20 M268 104 l12 -14" stroke="#e8f8f0" stroke-width="3" stroke-linecap="round" opacity=".6"/>
      <rect x="0" y="150" width="400" height="90" fill="url(#smaragd-sea)"/>
      ${glint(80, 156, 200, '#fff6c2', 24)}${shimmer(156, 236, 'rgba(255,255,255,.45)', 29)}
      <path d="M130 240 C200 176 300 170 400 168 L400 240 Z" fill="#f2dfa8" ${LINE}/>
      <path d="M150 234 C210 186 300 180 400 178" stroke="#fff6d8" stroke-width="3" fill="none"/>
      ${waves(166, 'rgba(255,255,255,.5)')}
      ${[[300, 176, 1], [350, 172, 0.8], [250, 190, 0.9]].map(([x, y, k]) => `<path d="M${x} ${y} q${6 * k} -${24 * k} ${2 * k} -${46 * k}" stroke="#7a5a34" stroke-width="${4 * k}" fill="none" stroke-linecap="round"/>
        <path d="M${x + 2 * k} ${y - 46 * k} q-${14 * k} -${10 * k} -${26 * k} ${2 * k} M${x + 2 * k} ${y - 46 * k} q${14 * k} -${12 * k} ${26 * k} 0 M${x + 2 * k} ${y - 46 * k} q-${6 * k} -${16 * k} -${18 * k} -${14 * k} M${x + 2 * k} ${y - 46 * k} q${8 * k} -${16 * k} ${20 * k} -${12 * k}" stroke="#2f8f4a" stroke-width="${5 * k}" fill="none" stroke-linecap="round"/>`).join('')}
      <g class="sc-bob">${ship('frigate', 40, 96, 120)}</g>
      <g class="sc-bob" style="animation-delay:-1.4s">${ship('sloop', 150, 124, 60)}</g>`),

    // Long John im Hafenkerker von Port Dublone
    kerker: () => scene('kerker', lin('kerker-wall', ['#4e4842', '#26221e']) + rad('kerker-lamp', '#ffb84a', 0.7) + lin('kerker-beam', [['#cfe0ff', 0.28], ['#cfe0ff', 0]]), `
      <rect width="400" height="240" fill="url(#kerker-wall)"/>
      ${[0, 1, 2, 3, 4, 5].map(r => `<path d="M0 ${r * 36} H400" stroke="#1a1714" stroke-width="2"/>${[0, 1, 2, 3, 4, 5, 6].map(c => `<path d="M${c * 64 + (r % 2) * 32} ${r * 36} V${r * 36 + 36}" stroke="#1a1714" stroke-width="2"/>`).join('')}`).join('')}
      <rect x="236" y="30" width="54" height="40" fill="#1a2a44" ${LINE}/>${moon(266, 46, 6)}
      ${[248, 262, 276].map(x => `<path d="M${x} 30 V70" stroke="#3a3a3a" stroke-width="3"/>`).join('')}
      <path d="M236 70 L150 196 L250 196 L290 70 Z" fill="url(#kerker-beam)"/>
      <rect x="0" y="196" width="400" height="44" fill="#3a3028"/>
      ${(() => { const r = rng(61); let o = ''; for (let i = 0; i < 26; i++) { const x = 120 + r() * 200; const y = 198 + r() * 18; o += `M${x.toFixed(0)} ${y.toFixed(0)} l${(r() * 14 - 7).toFixed(0)} -4 `; } return `<path d="${o}" stroke="#c8a85a" stroke-width="1.5"/>`; })()}
      ${fig('1.1.3.3.2.4.1', 150, 84, 112)}
      <rect x="252" y="176" width="8" height="22" rx="2" fill="#6a3a1a" ${LINE}/><rect x="264" y="182" width="8" height="16" rx="2" fill="#6a3a1a" ${LINE} transform="rotate(70 268 190)"/>
      <circle cx="56" cy="92" r="44" fill="url(#kerker-lamp)" class="sc-glow"/>
      <path d="M48 110 h16 l-4 16 h-8 z" fill="#4a3a2a" ${LINE}/><path d="M56 104 q-8 -10 0 -22 q8 12 0 22 z" fill="#ffb030" class="flicker"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<rect x="${104 + i * 26}" y="0" width="7" height="200" fill="#2a2a2e" ${LINE}/><rect x="${105 + i * 26}" y="0" width="2" height="200" fill="rgba(255,255,255,.18)"/>`).join('')}
      <rect x="96" y="40" width="226" height="8" fill="#2a2a2e" ${LINE}/><rect x="96" y="150" width="226" height="8" fill="#2a2a2e" ${LINE}/>
      <rect x="300" y="88" width="16" height="22" rx="3" fill="#5a5a60" ${LINE}/><circle cx="308" cy="96" r="3" fill="${INK}"/>`),

    // Kapitel 8: die versunkene Stadt Alt-Dublone in der Türkislagune
    altdublone: () => scene('altdublone', lin('altdublone-sea', ['#58d4d0', '#1a8a9c', '#083a50']) + rad('altdublone-glow', '#9ff8e8', 0.9) + lin('altdublone-ray', [['#ffffff', 0.25], ['#ffffff', 0]]), `
      <rect width="400" height="240" fill="url(#altdublone-sea)"/>
      ${[40, 130, 230, 330].map((x, i) => `<path d="M${x} 0 L${x + 40} 0 L${x - 30 + i * 10} 200 L${x - 70 + i * 10} 200 Z" fill="url(#altdublone-ray)" class="sc-glow" style="animation-delay:${i * 0.6}s"/>`).join('')}
      <path d="M0 150 L20 110 h14 v-30 l8 -10 l8 10 v30 h20 l10 -20 l12 20 v40 Z M330 150 v-56 l12 -14 l12 14 v20 h20 v-30 l10 -12 l10 12 v66 Z" fill="#0e4a5e" opacity=".7"/>
      <path d="M100 184 h200 l-12 -14 h-176 z" fill="#5a8a8a" ${LINE}/><path d="M112 170 h176 l-10 -12 h-156 z" fill="#6a9a98" ${LINE}/>
      ${[128, 160, 240, 272].map(x => `<rect x="${x - 7}" y="88" width="14" height="70" fill="#8ab8b0" ${LINE}/><rect x="${x - 10}" y="82" width="20" height="8" fill="#9ac8c0" ${LINE}/>`).join('')}
      <path d="M112 82 h176 l-16 -14 h-144 z" fill="#7aaaa4" ${LINE}/>
      <path d="M140 68 Q200 10 260 68 Z" fill="#6a9a98" ${LINE}/>
      <path d="M200 14 v-8" stroke="#d4a017" stroke-width="3"/>${coin(200, 4, 5)}
      <circle cx="200" cy="124" r="56" fill="url(#altdublone-glow)" class="sc-glow"/>
      <path d="M174 158 v-40 a26 26 0 0 1 52 0 v40 z" fill="#0a2a34" ${LINE}/>
      ${[[186, 128], [200, 116], [214, 128]].map(([x, y], i) => `<path d="M${x - 7} ${y + 5} Q${x} ${y - 9} ${x + 7} ${y + 5} Z" fill="#f2b8c8" ${LINE} class="sc-twinkle" style="animation-delay:${i * 0.4}s"/>`).join('')}
      <path d="M0 210 Q100 192 200 204 T400 200 V240 H0 Z" fill="#d8c08a" ${LINE}/>
      ${[[40, 206, '#f0707e'], [330, 202, '#f0a030'], [370, 206, '#b866d8']].map(([x, y, c]) => `<path d="M${x} ${y} v-24 M${x} ${y - 14} l-10 -10 M${x} ${y - 18} l10 -12" stroke="${c}" stroke-width="5" stroke-linecap="round" fill="none"/>`).join('')}
      ${[[70, 70, 1], [300, 50, -1], [330, 130, -1], [60, 140, 1]].map(([x, y, d], i) => `<g class="sc-drift" style="animation-delay:${i * -2}s"><path d="M${x} ${y} q${8 * d} -6 ${16 * d} 0 q${-8 * d} 6 ${-16 * d} 0 z M${x} ${y} l${-6 * d} -4 v8 z" fill="${['#ffb347', '#ffe066', '#9ad8f0', '#ff8a70'][i]}" stroke="${INK}" stroke-width=".8"/></g>`).join('')}
      ${(() => { const r = rng(71); let o = ''; for (let i = 0; i < 16; i++) o += `<circle cx="${(r() * 400).toFixed(0)}" cy="${(r() * 200).toFixed(0)}" r="${(1.5 + r() * 3).toFixed(1)}" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="1.2"/>`; return `<g class="sc-drift">${o}</g>`; })()}`),

    // Kapitel 8: Der Klabautermann erzählt seine Geschichte – über der leuchtenden Lagune
    geist: () => scene('geist', lin('geist-sky', ['#04101c', '#0e2a3a', '#1a4a50']) + lin('geist-sea', ['#0e4a54', '#04161e']) + rad('geist-glow', '#8ff0e0', 0.6), `
      <rect width="400" height="240" fill="url(#geist-sky)"/>
      ${stars(30, 81, 120)}
      ${moon(340, 40, 14)}
      <rect x="0" y="164" width="400" height="76" fill="url(#geist-sea)"/>
      <ellipse cx="220" cy="200" rx="120" ry="20" fill="#8ff0e0" opacity=".22" class="sc-glow"/>
      ${shimmer(168, 236, 'rgba(160,255,240,.3)', 37)}
      <circle cx="230" cy="96" r="100" fill="url(#geist-glow)" class="sc-glow"/>
      <g opacity=".6" class="sc-bob">${klabauter(150, 4, 160)}
        <path d="M186 38 Q230 10 274 38 Q258 30 230 32 Q202 30 186 38 Z" fill="#1a2430" stroke="#8ff0e0" stroke-width="1.5"/></g>
      ${[[150, 120], [310, 70], [120, 60], [330, 130]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="3" fill="#bff8f0" class="sc-twinkle" style="animation-delay:${i * 0.5}s"/>`).join('')}
      <g class="sc-bob" style="animation-delay:-1s">${myShip(10, 108, 140)}${klabauter(126, 150, 22)}</g>`),

    // Kapitel 8: die Korsarenkönigin und ihr Schiff mit grünen Segeln
    koenigin: () => scene('koenigin', lin('koenigin-sky', ['#3a2a5a', '#d0605a', '#f8b860']) + lin('koenigin-sea', ['#2a7a8e', '#0e3a4e']), `
      <rect width="400" height="240" fill="url(#koenigin-sky)"/>
      ${sun(300, 140, 26, '#ffd27a')}
      ${clouds([[90, 40, 1.2], [230, 30, 0.9]], '#f8b8a0', 0.5)}
      <rect x="0" y="150" width="400" height="90" fill="url(#koenigin-sea)"/>
      ${glint(300, 156, 214, '#ffd27a', 32)}${shimmer(156, 236, 'rgba(255,220,170,.35)', 43)}
      ${waves(170)}
      <g class="sc-bob">${ship('galleon', 196, 56, 200, { '#c0392b': '#1f8a5a', '#16181d': '#16181d' })}</g>
      <path d="M0 240 L0 176 Q40 150 90 160 Q130 168 150 200 L170 240 Z" fill="#3a3040" ${LINE}/>
      ${fig('1.4.1.0.2.2.3', 14, 84, 120)}`),

    // Kapitel 8, Ende A: der Schatz von Alt-Dublone
    schatz: () => scene('schatz', lin('schatz-wall', ['#2a3a40', '#121a1e']) + rad('schatz-glow', '#ffd860', 0.85), `
      <rect width="400" height="240" fill="url(#schatz-wall)"/>
      ${[60, 340].map(x => `<rect x="${x - 12}" y="10" width="24" height="200" fill="#5a7a78" ${LINE}/>`).join('')}
      <circle cx="200" cy="150" r="150" fill="url(#schatz-glow)" class="sc-glow"/>
      ${(() => {
        const r = rng(91);
        let o = '';
        for (let i = 0; i < 90; i++) {
          const x = 20 + r() * 360;
          const top = 240 - (100 - Math.abs(x - 200) * 0.45);
          const y = top + r() * (240 - top);
          o += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="7" ry="3.5" fill="${r() < 0.2 ? '#f0a030' : '#f5c542'}" stroke="#8a6508" stroke-width="1"/>`;
        }
        return o;
      })()}
      ${[[90, 196], [290, 190]].map(([x, y]) => `<rect x="${x - 26}" y="${y - 20}" width="52" height="30" fill="#8a5a2b" ${LINE}/><path d="M${x - 26} ${y - 20} q26 -20 52 0 z" fill="#a8742f" ${LINE}/><rect x="${x - 5}" y="${y - 16}" width="10" height="12" fill="#f5c542" ${LINE}/>`).join('')}
      <path d="M186 116 l6 -12 l8 8 l8 -8 l6 12 z" fill="#f5c542" ${LINE}/>
      ${fig(mine(), 150, 60, 100)}
      ${[[120, 90], [270, 80], [210, 50], [320, 140], [80, 150]].map(([x, y], i) => `<path d="M${x} ${y - 6} l1.6 4.4 4.4 1.6 -4.4 1.6 -1.6 4.4 -1.6 -4.4 -4.4 -1.6 4.4 -1.6 z" fill="#fff6c8" class="sc-twinkle" style="animation-delay:${i * 0.4}s"/>`).join('')}`),

    // Kapitel 8, Ende B: Die Crew von Alt-Dublone segelt erlöst zu den Sternen
    frei: () => scene('frei', lin('frei-sky', ['#060818', '#1a2050', '#3a3a7a']) + lin('frei-sea', ['#1a2a5a', '#060c20']) + rad('frei-glow', '#bfe8ff', 0.6), `
      <rect width="400" height="240" fill="url(#frei-sky)"/>
      ${stars(50, 101, 160)}
      ${moon(80, 50, 16)}
      <path d="M60 240 Q160 150 300 40" stroke="#bfe8ff" stroke-width="22" fill="none" opacity=".12" stroke-linecap="round"/>
      ${(() => { let o = ''; for (let i = 0; i < 18; i++) { const t = i / 17; const x = 60 + 240 * t + Math.sin(t * 9) * 8; const y = 240 - 200 * t - t * t * 20; o += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(2.6 - t).toFixed(1)}" fill="#e8f8ff" class="sc-twinkle" style="animation-delay:${(i * 0.15).toFixed(2)}s"/>`; } return o; })()}
      <circle cx="270" cy="58" r="60" fill="url(#frei-glow)" class="sc-glow"/>
      <g opacity=".85" class="sc-bob">${ship('ghost', 220, 20, 110)}</g>
      <rect x="0" y="170" width="400" height="70" fill="url(#frei-sea)"/>
      ${shimmer(174, 236, 'rgba(200,230,255,.3)', 53)}
      <g class="sc-bob" style="animation-delay:-1s">${myShip(30, 116, 130)}${klabauter(136, 156, 22)}</g>
      <path d="M154 152 q6 -10 2 -18" stroke="#f2c9a0" stroke-width="3" stroke-linecap="round" fill="none" class="sc-bob"/>`),

    // ---------- Begegnungen auf See (js/encounter.js) ----------

    // Ein Schiffbrüchiger auf einem Floß
    floss: () => scene('floss', seaSky('floss'), `${seaBase('floss')}
      <g class="sc-bob"><path d="M120 176 h160 l-8 12 h-144 z" fill="#8a5a2b" ${LINE}/>${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${130 + i * 26} 176 v12" stroke="${INK}" stroke-width="1.2"/>`).join('')}
        <path d="M150 176 V100" stroke="#6b4423" stroke-width="4"/><path d="M152 102 q20 4 34 -4 q-6 14 4 24 q-18 -2 -38 6 z" fill="#f4ead0" ${LINE} class="sc-drift"/>
        ${fig('0.9.0.2.4.9.0', 178, 104, 76)}</g>
      <path d="M300 196 l10 -16 l6 16 z" fill="#5a6470" ${LINE} class="sc-drift"/>`),

    // Delfine springen neben dem Schiff
    delfine: () => scene('delfine', seaSky('delfine'), `${seaBase('delfine')}
      ${[[90, 170, 1, 0], [190, 150, 1.3, -0.6], [300, 172, 1, -1.2]].map(([x, y, k, d]) => `<g class="sc-bob" style="animation-delay:${d}s"><g transform="translate(${x} ${y}) scale(${k})">
        <path d="M-34 10 Q-10 -36 30 -14 Q38 -10 42 -4 L34 -2 Q20 -10 8 -4 L12 6 L0 0 Q-16 4 -26 16 Z" fill="#5a8ab0" ${LINE}/>
        <path d="M-30 12 l-10 4 l4 -10 z" fill="#5a8ab0" ${LINE}/><path d="M-6 -18 l-4 -10 l12 8 z" fill="#4a7aa0" ${LINE}/>
        <path d="M-20 4 Q0 -14 30 -8" stroke="#cfe6f4" stroke-width="3" fill="none"/><circle cx="28" cy="-10" r="1.6" fill="${INK}"/></g></g>
        <path d="M${x - 30} ${y + 22} q-6 -8 0 -12 M${x + 30} ${y + 20} q6 -8 0 -12" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>`).join('')}`),

    // Ein Händler im Kanu
    haendler: () => scene('haendler', seaSky('haendler'), `${seaBase('haendler')}
      <g class="sc-bob"><path d="M90 178 Q200 200 310 178 L290 194 Q200 208 110 194 Z" fill="#a8742f" ${LINE}/>
        <path d="M120 178 V128 M280 178 V128" stroke="#6b4423" stroke-width="4"/>
        <path d="M108 130 h184 l-10 -12 h-164 z" fill="#c0392b" ${LINE}/>${[0, 1, 2, 3, 4].map(i => `<path d="M${122 + i * 34} 118 h16 l2 12 h-16 z" fill="#fff6ea"/>`).join('')}
        <rect x="200" y="152" width="30" height="26" fill="#c08e45" ${LINE}/><rect x="234" y="160" width="24" height="18" fill="#b8863f" ${LINE}/>
        <ellipse cx="270" cy="170" rx="10" ry="8" fill="#f0a030" ${LINE}/><ellipse cx="256" cy="150" rx="7" ry="6" fill="#e0503a" ${LINE}/>
        ${fig('2.2.0.1.0.8.0', 122, 112, 70)}</g>`),

    // Ein Sturm zieht auf
    sturm: () => scene('sturm', lin('sturm-sky', ['#14181e', '#3a4450', '#5a6470']) + lin('sturm-sea', ['#2a3a48', '#0e161e']), `
      <rect width="400" height="240" fill="url(#sturm-sky)"/>
      ${clouds([[60, 40, 2], [180, 30, 2.4], [320, 44, 2.2], [260, 70, 1.6]], '#262c34', 0.95)}
      <path d="M230 30 l-16 46 h14 l-20 50 l40 -62 h-16 l14 -34 z" fill="#fff6c8" class="sc-twinkle"/>
      <rect x="0" y="150" width="400" height="90" fill="url(#sturm-sea)"/>
      <path d="M0 170 Q40 140 80 168 T160 160 T240 170 T320 150 T400 168 V240 H0 Z" fill="#33485a" ${LINE}/>
      <path d="M60 156 q10 -8 20 0 M220 160 q10 -8 20 0 M300 146 q10 -8 20 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
      <g class="sc-bob"><g transform="rotate(-12 200 150)">${myShip(120, 64, 160)}</g></g>
      ${(() => { let d = ''; const r = rng(111); for (let i = 0; i < 60; i++) { const x = r() * 420; const y = r() * 240; d += `M${x.toFixed(0)} ${y.toFixed(0)} l-6 18 `; } return `<path d="${d}" stroke="rgba(210,225,240,.35)" stroke-width="1.6" class="sc-drift"/>`; })()}`, 0.55),

    // Eine Meerjungfrau singt auf einem Felsen
    meerjungfrau: () => scene('meerjungfrau', seaSky('meerjungfrau', ['#6a4a9a', '#e08aa0', '#ffd0a0']), `${seaBase('meerjungfrau', '#4a6aa0', '#1a2a5a', '#ffd0a0')}
      <path d="M150 196 Q170 140 210 150 Q250 138 262 196 Z" fill="#6a6470" ${LINE}/><path d="M176 160 q12 -8 28 -2" stroke="rgba(255,255,255,.25)" stroke-width="3" fill="none"/>
      ${mermaid(170, 92, 70)}
      ${[[250, 96], [276, 80], [262, 64]].map(([x, y], i) => `<g class="sc-bob" style="animation-delay:${i * 0.5}s"><circle cx="${x}" cy="${y}" r="4" fill="${INK}"/><path d="M${x + 4} ${y} v-14 l7 3" stroke="${INK}" stroke-width="2" fill="none"/></g>`).join('')}`),

    // Eine Flaschenpost treibt vorbei
    flaschenpost: () => scene('flaschenpost', seaSky('flaschenpost'), `${seaBase('flaschenpost')}
      <g class="sc-bob"><g transform="rotate(-18 200 168)">
        <path d="M150 156 h70 q20 0 30 8 h20 v12 h-20 q-10 8 -30 8 h-70 q-12 0 -12 -14 q0 -14 12 -14 z" fill="#8fd0c4" fill-opacity=".85" ${LINE}/>
        <rect x="268" y="160" width="14" height="20" rx="2" fill="#8a5a2b" ${LINE}/>
        <rect x="162" y="160" width="60" height="20" rx="3" fill="#f3e6c4" ${LINE}/><path d="M168 166 h44 M168 172 h36" stroke="#6b5434" stroke-width="1.2"/>
        <path d="M152 162 q8 -4 30 -4" stroke="rgba(255,255,255,.7)" stroke-width="3" fill="none"/></g></g>
      ${[[150, 120], [250, 110], [290, 150]].map(([x, y], i) => `<path d="M${x} ${y - 6} l1.6 4.4 4.4 1.6 -4.4 1.6 -1.6 4.4 -1.6 -4.4 -4.4 -1.6 4.4 -1.6 z" fill="#fff6c8" class="sc-twinkle" style="animation-delay:${i * 0.5}s"/>`).join('')}`),

    // Irrlichter über einem alten Wrack in der Nacht
    irrlicht: () => scene('irrlicht', lin('irrlicht-sky', ['#030810', '#0e2030']) + lin('irrlicht-sea', ['#0a2a30', '#020a0e']) + rad('irrlicht-glow', '#8ff0c0', 0.9), `
      <rect width="400" height="240" fill="url(#irrlicht-sky)"/>
      ${stars(26, 121, 110)}
      <rect x="0" y="150" width="400" height="90" fill="url(#irrlicht-sea)"/>
      <path d="M220 160 L250 92 L262 96 L240 160 Z M200 166 L330 150 L316 176 L210 180 Z" fill="#1e1610" ${LINE}/>
      <path d="M256 96 l26 10 l-6 26 l-18 -8 z" fill="#5a5448" opacity=".7" ${LINE}/>
      ${[[110, 120], [160, 96], [300, 110], [350, 80], [80, 80]].map(([x, y], i) => `<g class="sc-bob" style="animation-delay:${i * -0.7}s"><circle cx="${x}" cy="${y}" r="20" fill="url(#irrlicht-glow)" class="sc-glow"/><circle cx="${x}" cy="${y}" r="4" fill="#e8fff4"/></g>${glint(x, 160 + (i % 3) * 6, 200, '#8ff0c0', 6)}`).join('')}`, 0.55),

    // Ein Wal taucht neben dem Schiff auf
    wal: () => scene('wal', seaSky('wal'), `${seaBase('wal')}
      <g class="sc-bob"><path d="M60 186 Q110 120 220 140 Q270 150 300 176 Z" fill="#3a5a7a" ${LINE}/>
        <path d="M90 170 Q140 150 220 160" stroke="#5a7a9a" stroke-width="4" fill="none"/><circle cx="110" cy="164" r="3" fill="${INK}"/>
        <path d="M300 176 Q320 150 316 128 Q330 150 350 140 Q340 160 320 180 Z" fill="#3a5a7a" ${LINE}/></g>
      <path d="M140 132 q-6 -30 -20 -44 M140 132 q2 -34 4 -50 M140 132 q10 -28 24 -40" stroke="#e8f6ff" stroke-width="4" fill="none" stroke-linecap="round" class="sc-twinkle"/>`),

    // Eine Riesenschildkröte (nur in der Smaragdsee)
    schildkroete: () => scene('schildkroete', seaSky('schildkroete', ['#2f90d4', '#8fd0e8', '#d8f4e0']), `${seaBase('schildkroete', '#3cc4bc', '#1a8a94', '#fff6c2')}
      <g class="sc-bob"><ellipse cx="270" cy="176" rx="26" ry="16" fill="#8ab060" ${LINE}/><circle cx="276" cy="172" r="2.5" fill="${INK}"/>
        <path d="M120 190 l-20 10 l26 -2 z M240 192 l20 12 l-24 -2 z" fill="#8ab060" ${LINE}/>
        <ellipse cx="180" cy="180" rx="80" ry="34" fill="#6a8a40" ${LINE}/>
        ${[[150, 176], [180, 168], [210, 176], [165, 192], [195, 192]].map(([x, y]) => `<path d="M${x - 14} ${y} l7 -10 h14 l7 10 l-7 10 h-14 z" fill="#8aa858" ${LINE}/>`).join('')}</g>
      ${[[110, 140], [240, 120]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="5" fill="#fffaf0" ${LINE} class="sc-twinkle" style="animation-delay:${i * 0.6}s"/>`).join('')}`),

    // Eine Möwe mit einem Bernstein im Schnabel
    moewe: () => scene('moewe', seaSky('moewe'), `${seaBase('moewe')}
      <g class="sc-bob"><path d="M120 120 Q170 70 200 110 Q230 70 290 110 Q240 100 214 124 Q200 136 186 124 Q160 100 120 120 Z" fill="#f4f6f8" ${LINE}/>
        <ellipse cx="200" cy="124" rx="18" ry="11" fill="#fff" ${LINE}/><circle cx="214" cy="116" r="8" fill="#fff" ${LINE}/>
        <path d="M220 116 l12 3 l-12 3 z" fill="#f0a030" ${LINE}/><circle cx="216" cy="114" r="1.6" fill="${INK}"/>
        <ellipse cx="236" cy="121" rx="5" ry="6" fill="#f0a030" stroke="#8a4a08" stroke-width="1.2" class="sc-twinkle"/></g>`),
  };

  // Himmel und Meer für die Begegnungen (Tag)
  function seaSky(id, sky = ['#4a8ad8', '#a8d0ec', '#f4e6c8']) {
    return lin(`${id}-sky`, sky) + lin(`${id}-sea`, ['#2f7aa0', '#12405c']);
  }
  function seaBase(id, top, bottom, sunColor = '#fff2b8') {
    const seaFill = top ? `<rect x="0" y="150" width="400" height="90" fill="${bottom}"/><rect x="0" y="150" width="400" height="40" fill="${top}" opacity=".7"/>`
      : `<rect x="0" y="150" width="400" height="90" fill="url(#${id}-sea)"/>`;
    return `<rect width="400" height="240" fill="url(#${id}-sky)"/>
      ${sun(330, 60, 18, sunColor)}
      ${clouds([[80, 50, 1.1], [220, 34, 0.8]])}
      ${seaFill}${glint(330, 156, 210, sunColor, 22)}${shimmer(156, 236, 'rgba(255,255,255,.4)', id.length * 7)}${waves(170)}`;
  }

  // Szene als SVG-Text (unbekannter Name: Port Dublone)
  const draw = name => (SCENES[name] || SCENES.hafen)();

  SF.art = { SCENES, draw, INK, LINE, scene, lin, rad, sun, moon, stars, shimmer, glint, waves, clouds, gulls, coin, rays, lantern, houses, bank, ship, myShip, fig, klabauter, embed, rng };
})();
