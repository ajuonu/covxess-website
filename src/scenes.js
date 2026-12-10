// Motion-graphic scenes of Nigerian settings, drawn as SVG so they work offline and in previews.
// Each <div class="scene" data-scene="..."> gets an illustration; if it also has data-photo
// (an Unsplash photo id), the photo is layered on top with a slow Ken Burns move and a red grade.
// When the photo can't load (offline, sandboxed preview), the illustration stays.
import { NG } from './nigeria.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const f = (n) => Math.round(n * 10) / 10;

const DEFS = (id) => `
<defs>
  <linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#070707"/><stop offset=".55" stop-color="#1c0304"/><stop offset=".78" stop-color="#4a0508"/><stop offset="1" stop-color="#160203"/>
  </linearGradient>
  <linearGradient id="${id}-red" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#FF1A1A"/><stop offset=".45" stop-color="#C40008"/><stop offset="1" stop-color="#6E0000"/>
  </linearGradient>
  <radialGradient id="${id}-glow"><stop offset="0" stop-color="#FF2A1A" stop-opacity=".55"/><stop offset="1" stop-color="#FF2A1A" stop-opacity="0"/></radialGradient>
  <linearGradient id="${id}-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A0A0A" stop-opacity="0"/><stop offset="1" stop-color="#0A0A0A"/></linearGradient>
</defs>`;

/* towers with lit windows */
function towers(r, { x0, x1, base, minH, maxH, minW = 40, maxW = 90, fill = '#0d0d0f', lit = .22, gap = 6 }) {
  let out = '', x = x0;
  while (x < x1) {
    const w = minW + r() * (maxW - minW), h = minH + r() * (maxH - minH);
    const top = base - h;
    out += `<rect x="${f(x)}" y="${f(top)}" width="${f(w)}" height="${f(h + 2)}" fill="${fill}"/>`;
    if (r() > .55) out += `<rect x="${f(x + w / 2 - 1)}" y="${f(top - 26)}" width="2" height="26" fill="${fill}"/><circle class="blink" cx="${f(x + w / 2)}" cy="${f(top - 28)}" r="3" fill="#FF2A1A" style="animation-delay:${f(r() * 3)}s"/>`;
    for (let wy = top + 12; wy < base - 14; wy += 16) {
      for (let wx = x + 7; wx < x + w - 10; wx += 11) {
        if (r() < lit) out += `<rect class="win" x="${f(wx)}" y="${f(wy)}" width="5" height="8" fill="${r() < .3 ? '#FF4B3A' : '#FFE9D6'}" style="animation-delay:${f(r() * 9)}s;opacity:${f(.35 + r() * .6)}"/>`;
      }
    }
    x += w + gap + r() * 10;
  }
  return out;
}

function people(r, n, { x0, x1, y, s = 1, fill = '#060606' }) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * (i + .5) / n + (r() - .5) * 20, k = s * (.9 + r() * .2);
    out += `<g transform="translate(${f(x)} ${f(y)}) scale(${f(k)})" fill="${fill}"><circle cx="0" cy="-62" r="17"/><path d="M-34 0 C-34 -34 -20 -42 0 -42 C20 -42 34 -34 34 0 Z"/></g>`;
  }
  return out;
}

const S = {
  /* Abuja at dusk: Aso Rock, domes and minarets, the city, a busy road */
  abuja(id) {
    const r = rng(7);
    const minaret = (x, h) => `<rect x="${x}" y="${650 - h}" width="10" height="${h}" fill="#0b0b0c"/><path d="M${x - 3} ${650 - h}L${x + 5} ${650 - h - 30}L${x + 13} ${650 - h}Z" fill="#0b0b0c"/>`;
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${DEFS(id)}
      <rect width="1600" height="900" fill="url(#${id}-sky)"/>
      <g class="sun"><circle cx="1010" cy="560" r="260" fill="url(#${id}-glow)"/><circle cx="1010" cy="560" r="120" fill="url(#${id}-red)"/></g>
      <g class="drift-slow"><path d="M980 660 C1010 470 1100 360 1240 330 C1330 312 1420 336 1490 390 C1550 436 1590 500 1640 560 L1640 660 Z" fill="#120304"/>
        <path d="M1050 520 C1110 420 1200 370 1280 356" fill="none" stroke="#FF2A1A" stroke-opacity=".35" stroke-width="2"/></g>
      <g class="drift-mid">${towers(r, { x0: -40, x1: 1700, base: 660, minH: 60, maxH: 170, fill: '#100304', lit: .08 })}</g>
      <g class="drift-fast">
        <path d="M330 650 A100 92 0 0 1 530 650 Z" fill="#0b0b0c"/><rect x="424" y="548" width="12" height="22" fill="#0b0b0c"/><circle cx="430" cy="544" r="7" fill="url(#${id}-red)"/>
        ${minaret(300, 240)}${minaret(552, 240)}${minaret(270, 190)}${minaret(582, 190)}
        <path d="M760 650 L760 420 L800 330 L840 420 L840 650 Z" fill="#0b0b0c"/><rect x="797" y="300" width="6" height="34" fill="#0b0b0c"/><rect x="788" y="312" width="24" height="5" fill="#0b0b0c"/>
        ${towers(r, { x0: 880, x1: 1600, base: 670, minH: 120, maxH: 300, fill: '#0b0b0c' })}
        ${towers(r, { x0: -20, x1: 260, base: 670, minH: 110, maxH: 260, fill: '#0b0b0c' })}
      </g>
      <rect y="660" width="1600" height="240" fill="#070707"/>
      <path d="M0 760 C400 730 1200 730 1600 760" fill="none" stroke="#1d1d20" stroke-width="40"/>
      <path class="streak" d="M-100 752 C400 722 1200 722 1700 752" fill="none" stroke="#FF2A1A" stroke-width="3" stroke-dasharray="70 260"/>
      <path class="streak rev" d="M-100 770 C400 740 1200 740 1700 770" fill="none" stroke="#FFF2E6" stroke-width="3" stroke-dasharray="40 300"/>
      <rect y="560" width="1600" height="340" fill="url(#${id}-fade)"/>
    </svg>`;
  },

  /* Lagos: the cable-stayed bridge over the lagoon, Victoria Island towers, moving traffic */
  lagos(id) {
    const r = rng(21);
    const deck = 'M-50 640 C500 610 1100 600 1650 620';
    let cables = '';
    for (let i = 1; i <= 9; i++) {
      cables += `<line x1="1000" y1="300" x2="${1000 - i * 62}" y2="${612 + i * 1.6}" />`;
      cables += `<line x1="1000" y1="300" x2="${1000 + i * 62}" y2="${606 + i * 1.2}" />`;
    }
    let cars = '';
    if (!reduced) for (let i = 0; i < 6; i++) {
      const c = i % 2 ? '#FFF2E6' : '#FF2A1A', d = 7 + r() * 5;
      cars += `<circle r="3.2" fill="${c}"><animateMotion dur="${f(d)}s" begin="-${f(r() * d)}s" repeatCount="indefinite" path="${deck}" ${i % 2 ? 'keyPoints="1;0" keyTimes="0;1" calcMode="linear"' : ''}/></circle>`;
    }
    let shimmer = '';
    for (let i = 0; i < 26; i++) shimmer += `<rect class="shim" x="${f(r() * 1600)}" y="${f(660 + r() * 220)}" width="${f(30 + r() * 120)}" height="2" fill="${r() < .5 ? '#FF2A1A' : '#FFE9D6'}" opacity="${f(.15 + r() * .35)}" style="animation-delay:${f(r() * 6)}s"/>`;
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${DEFS(id)}
      <rect width="1600" height="900" fill="url(#${id}-sky)"/>
      <g class="sun"><circle cx="420" cy="520" r="240" fill="url(#${id}-glow)"/><circle cx="420" cy="520" r="96" fill="url(#${id}-red)"/></g>
      <g class="drift-slow">${towers(r, { x0: -20, x1: 1650, base: 600, minH: 80, maxH: 220, fill: '#120304', lit: .1 })}</g>
      <g class="drift-mid">${towers(r, { x0: 1080, x1: 1650, base: 610, minH: 160, maxH: 380, fill: '#0b0b0c', minW: 50, maxW: 100 })}${towers(r, { x0: -30, x1: 330, base: 610, minH: 120, maxH: 300, fill: '#0b0b0c' })}</g>
      <rect y="610" width="1600" height="290" fill="#0a0506"/>
      <rect y="610" width="1600" height="290" fill="url(#${id}-glow)" opacity=".35"/>
      ${shimmer}
      <g stroke="#E8E2DE" stroke-opacity=".55" stroke-width="1.4">${cables}</g>
      <path d="M985 640 L992 290 L1008 290 L1015 640 Z" fill="#141416"/><circle class="blink" cx="1000" cy="284" r="4" fill="#FF2A1A"/>
      <path d="${deck}" fill="none" stroke="#141416" stroke-width="16"/>
      <path d="${deck}" fill="none" stroke="#FF2A1A" stroke-opacity=".5" stroke-width="2" transform="translate(0 7)"/>
      ${cars}
      <g class="boat"><path d="M0 0 L60 0 L50 12 L8 12 Z" fill="#111"/><rect x="22" y="-10" width="16" height="10" fill="#111"/><circle cx="56" cy="-2" r="3" fill="#FF2A1A"/></g>
      <rect y="700" width="1600" height="200" fill="url(#${id}-fade)"/>
    </svg>`;
  },

  /* Boardroom: a strategy session, live charts on the wall, Abuja dusk through the glass */
  boardroom(id) {
    const r = rng(5);
    let bars = '';
    const hs = [70, 110, 90, 150, 130, 190, 230];
    hs.forEach((h, i) => { bars += `<rect class="grow" x="${150 + i * 40}" y="${520 - h}" width="24" height="${h}" fill="${i === hs.length - 1 ? `url(#${id}-red)` : '#3a3a40'}" style="animation-delay:${i * .12}s"/>`; });
    let glows = '';
    [[600, 690], [760, 700], [920, 700], [1080, 690]].forEach(([x, y]) => { glows += `<ellipse cx="${x}" cy="${y - 40}" rx="70" ry="40" fill="url(#${id}-glow)" class="flicker" style="animation-delay:${f(r() * 2)}s"/><path d="M${x - 26} ${y} L${x + 26} ${y} L${x + 20} ${y - 22} L${x - 20} ${y - 22} Z" fill="#1c1c20"/><rect x="${x - 20}" y="${y - 22}" width="40" height="3" fill="#FFE9D6" opacity=".5"/>`; });
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${DEFS(id)}
      <rect width="1600" height="900" fill="#0b0b0c"/>
      <g><rect x="560" y="120" width="1000" height="480" fill="url(#${id}-sky)"/>
        <g class="sun"><circle cx="1250" cy="470" r="180" fill="url(#${id}-glow)"/><circle cx="1250" cy="470" r="70" fill="url(#${id}-red)"/></g>
        <g class="drift-slow">${towers(r, { x0: 560, x1: 1560, base: 600, minH: 60, maxH: 230, fill: '#120304', lit: .14 })}</g>
        <g stroke="#0b0b0c" stroke-width="10"><line x1="810" y1="120" x2="810" y2="600"/><line x1="1060" y1="120" x2="1060" y2="600"/><line x1="1310" y1="120" x2="1310" y2="600"/><line x1="560" y1="300" x2="1560" y2="300"/></g>
        <rect x="560" y="120" width="1000" height="480" fill="none" stroke="#0b0b0c" stroke-width="14"/></g>
      <rect x="110" y="250" width="380" height="300" rx="10" fill="#121215" stroke="#2a2a30" stroke-width="2"/>
      <text x="140" y="292" fill="#FFFFFF" font-family="Lato,sans-serif" font-weight="900" font-size="22">Transformation KPIs</text>
      <text x="140" y="318" fill="#FF2A1A" font-family="Lato,sans-serif" font-weight="700" font-size="15">Q3 · on track</text>
      ${bars}
      <path class="draw" d="M150 470 L190 440 L230 452 L270 400 L310 410 L350 350 L390 320 L420 300" fill="none" stroke="#FFFFFF" stroke-width="3"/>
      <path d="M0 900 L380 690 L1220 690 L1600 900 Z" fill="#17171a"/>
      <path d="M380 690 L1220 690" stroke="#FF2A1A" stroke-opacity=".45" stroke-width="2"/>
      ${glows}
      ${people(r, 4, { x0: 480, x1: 1200, y: 690, s: 1.3 })}
      ${people(r, 3, { x0: 200, x1: 1400, y: 900, s: 2.4, fill: '#050505' })}
      <g fill="#050505" transform="translate(520 690)"><circle cx="0" cy="-232" r="22"/><path d="M-30 -200 C-30 -214 30 -214 30 -200 L36 0 L-36 0 Z"/><path d="M-24 -190 L-90 -250" stroke="#050505" stroke-width="14" stroke-linecap="round"/></g>
    </svg>`;
  },

  /* Kodex3: a training room, code scrolling on the big screen, students at laptops */
  kodex(id) {
    const r = rng(33);
    let code = '';
    for (let i = 0; i < 30; i++) {
      let x = 300 + (i % 5 === 0 ? 0 : 30 + (r() < .4 ? 30 : 0));
      const n = 2 + Math.floor(r() * 4);
      for (let j = 0; j < n; j++) {
        const w = 30 + r() * 110;
        code += `<rect x="${f(x)}" y="${i * 26}" width="${f(w)}" height="10" rx="5" fill="${r() < .25 ? '#FF2A1A' : r() < .5 ? '#FFFFFF' : '#5c5c66'}" opacity="${r() < .5 ? .9 : .6}"/>`;
        x += w + 12;
        if (x > 1250) break;
      }
    }
    let desks = '';
    [[760, 1.2, 5], [900, 1.9, 4]].forEach(([y, s, n]) => {
      for (let i = 0; i < n; i++) {
        const x = 160 + (1280) * (i + .5) / n;
        desks += `<ellipse class="flicker" cx="${f(x)}" cy="${f(y - 90 * s)}" rx="${f(60 * s)}" ry="${f(40 * s)}" fill="url(#${id}-glow)" style="animation-delay:${f(r() * 2)}s"/>`;
      }
      desks += people(r, n, { x0: 160, x1: 1440, y, s, fill: '#060606' });
      desks += `<rect x="0" y="${y - 6}" width="1600" height="12" fill="#151518"/>`;
    });
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${DEFS(id)}
      <rect width="1600" height="900" fill="#0a0a0b"/>
      <circle cx="800" cy="330" r="520" fill="url(#${id}-glow)" opacity=".5"/>
      <rect x="250" y="90" width="1100" height="480" rx="14" fill="#0f0f12" stroke="#2a2a30" stroke-width="2"/>
      <svg x="250" y="140" width="1100" height="410" viewBox="250 0 1100 410"><g class="scroll">${code}<g transform="translate(0 780)">${code}</g></g></svg>
      <rect x="250" y="90" width="1100" height="42" rx="14" fill="#16161a"/>
      <circle cx="282" cy="111" r="7" fill="#FF2A1A"/><circle cx="306" cy="111" r="7" fill="#3a3a40"/><circle cx="330" cy="111" r="7" fill="#3a3a40"/>
      <text x="1320" y="117" text-anchor="end" fill="#FFFFFF" font-family="Lato,sans-serif" font-weight="900" font-size="18">KODEX3 · LIVE BUILD</text>
      ${desks}
    </svg>`;
  },

  /* Nigeria: our four offices, linked from the Abuja head office */
  map(id) {
    const c = NG.cities;
    const arc = (a, b, bend) => { const mx = (a[0] + b[0]) / 2 + bend[0], my = (a[1] + b[1]) / 2 + bend[1]; return `M${a[0]} ${a[1]} Q${f(mx)} ${f(my)} ${b[0]} ${b[1]}`; };
    const arcs = [arc(c.abuja, c.lagos, [-20, -120]), arc(c.abuja, c.ph, [-110, 0]), arc(c.abuja, c.aba, [70, 0])];
    const pin = (p, label, hq, dx = 18, anchor = 'start') => `
      <g transform="translate(${p[0]} ${p[1]})">
        <circle class="ping" r="${hq ? 16 : 11}" fill="none" stroke="#FF2A1A" stroke-width="3"/>
        <circle r="${hq ? 13 : 9}" fill="url(#${id}-red)" stroke="#fff" stroke-width="3"/>
        <text x="${dx}" y="${hq ? -22 : 10}" text-anchor="${anchor}" fill="#fff" font-family="Lato,sans-serif" font-weight="900" font-size="${hq ? 40 : 32}">${label}</text>
        ${hq ? `<text x="${dx}" y="16" text-anchor="${anchor}" fill="#FF6A5A" font-family="Lato,sans-serif" font-weight="700" font-size="24">Head office · Guzape</text>` : ''}
      </g>`;
    return `<svg viewBox="-60 -40 1120 905" preserveAspectRatio="xMidYMid meet">${DEFS(id)}
      <defs><pattern id="${id}-dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="2.2" fill="#FFFFFF" opacity=".22"/></pattern>
      <clipPath id="${id}-clip"><path d="${NG.d}"/></clipPath></defs>
      <circle cx="${c.abuja[0]}" cy="${c.abuja[1]}" r="420" fill="url(#${id}-glow)" opacity=".7"/>
      <path d="${NG.d}" fill="#141416"/>
      <rect x="0" y="0" width="1000" height="830" fill="url(#${id}-dots)" clip-path="url(#${id}-clip)"/>
      <path d="${NG.d}" fill="none" stroke="#FF2A1A" stroke-width="2.5" stroke-opacity=".8"/>
      <g fill="none" stroke-linecap="round">${arcs.map((d) => `<path d="${d}" stroke="#FFFFFF" stroke-opacity=".25" stroke-width="2"/><path class="flow" d="${d}" stroke="#FF2A1A" stroke-width="4" stroke-dasharray="14 22"/>`).join('')}</g>
      ${pin(c.lagos, 'Lagos', false)}
      ${pin(c.ph, 'Port Harcourt', false, -18, 'end')}
      ${pin(c.aba, 'Aba', false)}
      ${pin(c.abuja, 'Abuja', true)}
    </svg>`;
  },

  /* Community at sunrise: a gathering under a big tree, solar panels, a health tent, children */
  community(id) {
    const r = rng(44);
    const person = (x, y, s, wrap, kid) => {
      const k = s * (kid ? .62 : 1);
      return `<g transform="translate(${f(x)} ${y}) scale(${f(k)})" fill="#070707">${wrap ? '<path d="M-20 -86 C-24 -112 22 -116 22 -88 C14 -96 -10 -96 -20 -86 Z"/>' : ''}<circle cx="0" cy="-78" r="15"/><path d="M-26 0 L-20 -56 C-14 -64 14 -64 20 -56 L${wrap ? 34 : 26} 0 Z"/></g>`;
    };
    let crowd = '';
    for (let i = 0; i < 9; i++) crowd += person(330 + i * 62 + (r() - .5) * 18, 712, 1 + r() * .15, i % 3 !== 2, i % 4 === 3);
    let houses = '';
    for (let i = 0; i < 7; i++) { const x = 980 + i * 92, w = 70 + r() * 20, h = 46 + r() * 20; houses += `<rect x="${f(x)}" y="${f(640 - h)}" width="${f(w)}" height="${f(h + 2)}" fill="#100304"/><path d="M${f(x - 8)} ${f(640 - h)} L${f(x + w / 2)} ${f(640 - h - 30)} L${f(x + w + 8)} ${f(640 - h)} Z" fill="#160405"/>${r() < .6 ? `<rect class="win" x="${f(x + w / 2 - 6)}" y="${f(640 - h / 2 - 6)}" width="12" height="12" fill="#FFB38A" style="animation-delay:${f(r() * 6)}s"/>` : ''}`; }
    let panels = '';
    for (let i = 0; i < 4; i++) panels += `<g transform="translate(${1060 + i * 86} 700) skewX(-22)"><rect width="70" height="34" fill="#141c2a" stroke="#3a4258" stroke-width="2"/><line x1="23" y1="0" x2="23" y2="34" stroke="#3a4258"/><line x1="47" y1="0" x2="47" y2="34" stroke="#3a4258"/><rect class="glint" width="16" height="34" fill="#fff" opacity="0" style="animation-delay:${i * .4}s"/></g><rect x="${1078 + i * 86}" y="734" width="4" height="26" fill="#0b0b0c"/>`;
    let birds = '';
    for (let i = 0; i < 6; i++) birds += `<path class="bird" d="M0 0 q8 -8 16 0 q8 -8 16 0" fill="none" stroke="#0b0b0c" stroke-width="3" transform="translate(${f(560 + r() * 500)} ${f(170 + r() * 140)})" style="animation-delay:-${f(r() * 20)}s"/>`;
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${DEFS(id)}
      <linearGradient id="${id}-dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120203"/><stop offset=".5" stop-color="#5a0a0a"/><stop offset=".72" stop-color="#C4251A"/><stop offset="1" stop-color="#2a0505"/></linearGradient>
      <rect width="1600" height="900" fill="url(#${id}-dawn)"/>
      <g class="sun"><circle cx="1120" cy="600" r="320" fill="url(#${id}-glow)"/><circle cx="1120" cy="600" r="140" fill="#FF6A3D" opacity=".9"/><circle cx="1120" cy="600" r="140" fill="url(#${id}-red)" opacity=".55"/></g>
      <g class="drift-slow">${birds}</g>
      <g class="drift-mid">${houses}</g>
      <path d="M0 650 C300 630 600 660 900 645 C1200 630 1400 650 1600 640 L1600 900 L0 900 Z" fill="#0d0405"/>
      <g fill="#060606"><path d="M250 720 C262 600 250 520 236 470 L270 470 C282 540 292 620 300 720 Z"/>
        <path class="sway" d="M60 470 C40 380 160 330 250 350 C300 300 420 300 470 350 C560 340 620 400 590 460 C620 520 520 540 470 510 C420 540 330 540 290 505 C220 540 110 540 60 470 Z"/></g>
      <g class="sway2">${crowd}</g>
      <g transform="translate(820 730)"><path d="M-90 0 L-70 -90 L70 -90 L90 0 Z" fill="#EDEAE6"/><path d="M-80 -90 L0 -140 L80 -90 Z" fill="#FFFFFF"/><rect x="-14" y="-74" width="28" height="8" fill="#E3121B"/><rect x="-4" y="-84" width="8" height="28" fill="#E3121B"/><rect x="-24" y="-40" width="48" height="40" fill="#151518"/></g>
      ${panels}
      <rect y="660" width="1600" height="240" fill="url(#${id}-fade)"/>
    </svg>`;
  },

  /* Farm at dusk: crop rows running to the horizon, a smart farmhouse with a GIS drone, cattle grazing */
  farm(id) {
    const r = rng(71);
    let rows = '';
    for (let i = 0; i < 22; i++) { const x = -400 + i * 110; rows += `<path d="M800 600 L${x} 900" stroke="${i % 2 ? '#1a0708' : '#2a0a0a'}" stroke-width="${18 + i % 3 * 6}" />`; }
    let plants = '';
    for (let i = 0; i < 70; i++) { const t = r(), lane = Math.floor(r() * 22), x0 = -400 + lane * 110, y = 610 + t * 290, x = 800 + (x0 - 800) * ((y - 600) / 300), s = .4 + t * 1.3; plants += `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})"><path d="M0 0 C-4 -18 -16 -26 -22 -30 M0 0 C4 -20 16 -28 22 -32 M0 0 L0 -36" stroke="#0a0a0a" stroke-width="5" fill="none" stroke-linecap="round"/></g>`; }
    let cows = '';
    for (let i = 0; i < 5; i++) { const x = 160 + i * 95 + (r() - .5) * 30, y = 622 + r() * 10, d = i % 2 ? -1 : 1; cows += `<g transform="translate(${f(x)} ${f(y)}) scale(${d} 1)" fill="#070707"><path d="M-30 -24 C-30 -38 26 -40 30 -26 L40 -30 C48 -28 50 -18 44 -14 L34 -16 L30 0 L24 0 L22 -12 L-18 -12 L-20 0 L-26 0 Z"/><path d="M40 -30 l4 -8 M46 -28 l6 -6" stroke="#070707" stroke-width="3"/></g>`; }
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${DEFS(id)}
      <linearGradient id="${id}-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0202"/><stop offset=".5" stop-color="#4a0708"/><stop offset=".66" stop-color="#C4251A"/><stop offset=".7" stop-color="#3a0606"/></linearGradient>
      <rect width="1600" height="900" fill="url(#${id}-dusk)"/>
      <g class="sun"><circle cx="560" cy="590" r="300" fill="url(#${id}-glow)"/><circle cx="560" cy="590" r="120" fill="#FF6A3D" opacity=".85"/></g>
      <path d="M0 590 C260 560 520 600 800 585 C1080 570 1340 595 1600 580 L1600 900 L0 900 Z" fill="#120405"/>
      ${rows}${plants}
      <g transform="translate(1130 600)"><rect x="-120" y="-120" width="240" height="122" fill="#0b0b0c"/><path d="M-140 -118 L0 -200 L140 -118 Z" fill="#141415"/><rect x="-26" y="-60" width="52" height="62" fill="#1d0405"/><rect class="win" x="-92" y="-90" width="36" height="28" fill="#FFB38A"/><rect class="win" x="56" y="-90" width="36" height="28" fill="#FFB38A" style="animation-delay:2s"/>
        <g transform="translate(-60 -190) skewX(-22)"><rect width="96" height="44" fill="#141c2a" stroke="#3a4258" stroke-width="2"/><rect class="glint" width="18" height="44" fill="#fff" opacity="0"/></g>
        <path d="M170 0 L170 -230 M150 -230 L190 -230" stroke="#0b0b0c" stroke-width="6"/><circle cx="170" cy="-236" r="6" fill="#FF2A1A" class="blink"/></g>
      <g class="float"><g transform="translate(900 330)"><rect x="-26" y="-6" width="52" height="12" rx="6" fill="#0b0b0c"/><path d="M-40 -10 h28 M12 -10 h28" stroke="#0b0b0c" stroke-width="4"/><circle cx="0" cy="8" r="4" fill="#FF2A1A"/><path d="M0 12 L-120 260 L120 260 Z" fill="#FF2A1A" opacity=".08"/></g></g>
      <g>${cows}</g>
      <rect y="700" width="1600" height="200" fill="url(#${id}-fade)"/>
    </svg>`;
  },

  /* Delivery dashboards floating in space */
  dash(id) {
    const r = rng(9);
    let line = 'M30 150', pts = [];
    for (let i = 0; i <= 10; i++) { const y = 150 - i * 10 - r() * 26; pts.push([30 + i * 34, y]); }
    line = 'M' + pts.map((p) => p.map(f).join(' ')).join('L');
    let bars = '';
    for (let i = 0; i < 8; i++) { const h = 30 + r() * 90; bars += `<rect class="grow" x="${30 + i * 34}" y="${170 - h}" width="20" height="${h}" rx="3" fill="${i === 6 ? `url(#${id}-red)` : '#34343a'}" style="animation-delay:${i * .1}s"/>`; }
    const card = (x, y, w, h, inner, cls = '') => `<g class="float ${cls}" transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="18" fill="#141417" stroke="#2c2c33" stroke-width="2"/>${inner}</g>`;
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${DEFS(id)}
      <rect width="1600" height="900" fill="#0a0a0b"/>
      <circle cx="1100" cy="380" r="560" fill="url(#${id}-glow)" opacity=".6"/>
      <g opacity=".35" stroke="#FFFFFF" stroke-opacity=".08">${Array.from({ length: 17 }, (_, i) => `<line x1="${i * 100}" y1="0" x2="${i * 100}" y2="900"/>`).join('')}${Array.from({ length: 10 }, (_, i) => `<line x1="0" y1="${i * 100}" x2="1600" y2="${i * 100}"/>`).join('')}</g>
      ${card(760, 120, 420, 230, `<text x="30" y="50" fill="#A9A9B2" font-family="Lato,sans-serif" font-size="18" font-weight="700">Facilities reporting</text><text x="30" y="120" fill="#fff" font-family="Lato,sans-serif" font-size="64" font-weight="900">7,412</text><path d="M30 170 L390 170" stroke="#2c2c33" stroke-width="10" stroke-linecap="round"/><path class="draw" d="M30 170 L330 170" stroke="#FF2A1A" stroke-width="10" stroke-linecap="round"/>`)}
      ${card(1060, 400, 420, 240, `<text x="30" y="44" fill="#A9A9B2" font-family="Lato,sans-serif" font-size="18" font-weight="700">Budget utilisation</text><g transform="translate(0 40)">${bars}</g>`, 'd2')}
      ${card(640, 420, 380, 220, `<text x="30" y="44" fill="#A9A9B2" font-family="Lato,sans-serif" font-size="18" font-weight="700">Programme health</text><g transform="translate(0 30)"><path class="draw" d="${line}" fill="none" stroke="#fff" stroke-width="3"/></g>`, 'd3')}
      ${card(1240, 150, 260, 200, `<circle cx="130" cy="100" r="58" fill="none" stroke="#2c2c33" stroke-width="18"/><circle class="draw" cx="130" cy="100" r="58" fill="none" stroke="#FF2A1A" stroke-width="18" stroke-dasharray="270 400" transform="rotate(-90 130 100)"/><text x="130" y="110" text-anchor="middle" fill="#fff" font-family="Lato,sans-serif" font-size="30" font-weight="900">74%</text>`, 'd4')}
    </svg>`;
  },
};

export function mountScenes(root = document) {
  let n = 0;
  root.querySelectorAll('.scene[data-scene]').forEach((el) => {
    const make = S[el.dataset.scene];
    if (!make || el.dataset.ready) return;
    el.dataset.ready = '1';
    const art = document.createElement('div');
    art.className = 'scene-art';
    art.innerHTML = make('sc' + (++n));
    el.prepend(art);
    const photo = el.dataset.photo;
    if (photo) {
      const img = new Image();
      img.alt = el.dataset.alt || '';
      img.className = 'scene-photo';
      img.decoding = 'async';
      img.loading = el.dataset.eager ? 'eager' : 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => el.classList.add('has-photo');
      img.onerror = () => img.remove();
      try { img.src = /^(https?:)?\/\//.test(photo) || photo.startsWith('/') ? photo : `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=1600&q=70`; } catch (e) { /* blocked */ }
      art.after(img);
    }
  });
}
