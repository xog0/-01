// The capital seen from the presidential office. Every detail reflects the state of the country.
const BUILDINGS = [[0,150,70],[62,205,58],[126,120,76],[196,240,54],[256,170,66],[330,130,60],[806,140,62],[872,215,56],[934,165,70],[1010,250,56],[1072,180,64],[1140,130,64]];
const FAR = [[30,190,60],[110,230,44],[180,170,70],[290,250,40],[370,200,56],[450,170,50],[700,180,54],[770,240,42],[850,190,70],[960,220,48],[1050,200,60],[1130,210,50]];
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const G = 372;

/** Great projects on the horizon: finished ones stand, those under way are frames with a crane. */
const GREAT = {
  tower: `<path d="M386 ${G}V176l14-46 14 46V${G}z" fill="#e9eef0"/><path d="M400 ${G}V130l14 46V${G}z" fill="#b9c6cb"/><path d="M400 130V104" stroke="#e9eef0" stroke-width="4"/><circle cx="400" cy="102" r="5" fill="#e2492f"/>`,
  capital: `<g fill="#f4e7c8"><path d="M880 ${G}V170l26-22 26 22v202zM940 ${G}V120h34v252zM984 ${G}V196q22-34 44 0v176z"/></g><g fill="#0002"><path d="M906 ${G}V148l26 22v202zM958 ${G}V120h16v252zM1006 ${G}V180q14 0 22 16v176z"/></g>`,
  library: `<path d="M84 ${G}V286h124v86z" fill="#efe6da"/><path d="M84 286a62 54 0 0 1 124 0z" fill="#3f7f8c"/><path d="M146 232v-20" stroke="#efe6da" stroke-width="4"/><g fill="#c9b8a4"><path d="M98 300h10v72H98zM122 300h10v72h-10zM160 300h10v72h-10zM184 300h10v72h-10z"/></g>`,
  space: `<path d="M1096 ${G}V210h12v162z" fill="#8a949c"/><path d="M1120 330V196q14-46 28 0v134z" fill="#fff"/><path d="M1120 300l-16 34h16zM1148 300l16 34h-16z" fill="#e2492f"/><circle cx="1134" cy="216" r="8" fill="#3f7f8c"/><path d="M1122 334h24l-6 34h-12z" fill="#f0a93a"/>`,
  island: `<path d="M20 392q90-26 180 0z" fill="#d9c08f"/><path d="M58 384v-46h20v46zM86 384v-70h22v70zM116 384v-54h18v54zM142 384v-30h18v30z" fill="#e9eef0"/>`,
  river: '', sun: '',
};
const FRAME = { tower: 380, capital: 930, library: 120, space: 1110, island: 90, river: 230, sun: 860 };
const skyline = (done, rising) => done.map(k => GREAT[k] ?? '').join('') + rising.map(k => `<g stroke="#c98b3a" stroke-width="3" fill="none"><path d="M${FRAME[k]} ${G}V236h44v136M${FRAME[k]} 270h44M${FRAME[k]} 304h44M${FRAME[k]} 338h44"/><path d="M${FRAME[k] + 58} ${G}V206M${FRAME[k] + 20} 212h84" stroke="#e2492f"/></g>`).join('');

export function scene({ mood = 60, economy = 50, security = 50, services = 50, threat = 30, color = '#0f766e', techs = [], building = false, port = false, war = false, crisis = false, mega = [], rising = [] } = {}) {
  const t = Math.min(1, Math.max(0, (mood - 22) / 45));
  const top = mix('#3b3340', '#1b6f86', t), low = mix('#a5787a', '#ffd9b0', t), hill = mix('#5d4a57', '#5a9aa3', t);
  const wall = mix('#2f2a38', '#134b5a', t), far = mix('#6b5663', '#4c8d99', t), ground = mix('#4a3f49', '#dcb58c', t);
  const lit = economy / 100;
  const windows = BUILDINGS.map(([x, h, w], b) => {
    let out = '';
    for (let r = 0; r < Math.floor((h - 24) / 22); r++) for (let c = 0; c < Math.floor((w - 12) / 14); c++)
      if (((b * 7 + r * 13 + c * 29) % 23) / 23 < lit) out += `<rect x="${x + 9 + c * 14}" y="${G - h + 14 + r * 22}" width="7" height="11"/>`;
    return out;
  }).join('');
  const crane = x => `<g stroke="#e2492f" stroke-width="4" fill="none"><path d="M${x} ${G}V92M${x - 34} 100H${x + 86}M${x} 74L${x + 80} 100M${x} 74L${x - 30} 100M${x} 74V100"/><path d="M${x + 62} 100V150" stroke-width="2"/></g><rect x="${x + 52}" y="150" width="20" height="12" fill="#e2492f"/>`;
  const smoke = x => `<g fill="#2b2530" opacity=".62"><circle cx="${x}" cy="150" r="17"/><circle cx="${x + 14}" cy="122" r="23"/><circle cx="${x + 36}" cy="88" r="31"/><circle cx="${x + 70}" cy="52" r="38"/></g>`;
  const crowd = n => Array.from({ length: n }, (_, i) => {
    const x = 392 + (i * 416) / n + (i % 3) * 4, y = 414 + (i % 4) * 9;
    return `<path d="M${x - 9} ${y + 32}v-13a9 9 0 0 1 18 0v13z" fill="${['#2a2230', '#51303a', '#3b3b4a'][i % 3]}"/><circle cx="${x}" cy="${y + 3}" r="7" fill="${['#c98f6b', '#a86f4f', '#dcaa86'][i % 3]}"/>`
      + (i % 5 === 1 ? `<path d="M${x + 9} ${y + 16}V${y - 26}" stroke="#2a2230" stroke-width="3"/><rect x="${x - 10}" y="${y - 44}" width="40" height="22" rx="2" fill="#fff"/><path d="M${x - 3} ${y - 36}h26M${x + 3} ${y - 30}h14" stroke="#e2492f" stroke-width="3"/>` : '');
  }).join('');
  const trees = Array.from({ length: Math.round(services / 9) }, (_, i) => {
    const x = i % 2 ? 860 + i * 28 : 340 - i * 32;
    return `<path d="M${x} 400v-24" stroke="#5b3a2c" stroke-width="5"/><circle cx="${x}" cy="364" r="19" fill="#2f7d55"/><path d="M${x} 345a19 19 0 0 1 0 38z" fill="#246345"/>`;
  }).join('');
  return `<svg viewBox="0 56 1200 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs>
<rect width="1200" height="460" fill="url(#sky)"/>${war || crisis ? '<rect width="1200" height="460" fill="#7a1f2b" opacity=".34"/>' : ''}
<circle cx="800" cy="${200 - 90 * t}" r="44" fill="${mix('#c98a80', '#fff0cf', t)}"/>
<path d="M0 262Q160 190 330 250T640 226T930 240T1200 204V400H0z" fill="${hill}"/>
<g fill="${far}">${FAR.map(([x, h, w]) => `<path d="M${x} ${G}V${G - h}h${w}V${G}z"/>`).join('')}</g>
${economy > 54 || building ? crane(250) : ''}${economy > 66 || building ? crane(1000) : ''}
<g>${BUILDINGS.map(([x, h, w]) => `<path d="M${x} ${G}V${G - h}h${w}V${G}z" fill="${wall}"/><path d="M${x} ${G}V${G - h}h7V${G}z" fill="#0004"/>`).join('')}</g>
<g fill="#ffe3a6">${windows}</g>
${skyline(mega, rising)}${techs.includes('radar') ? '<g fill="none" stroke="#fff" stroke-width="5"><path d="M900 158V136M880 116a25 25 0 0 0 42 20z" fill="#fff"/></g>' : ''}
${war ? '<g fill="#2b2530"><path d="M330 96l34 8 20-14 4 16 26 6-26 4-6 12-20-12-34 2z"/><path d="M930 70l34 8 20-14 4 16 26 6-26 4-6 12-20-12-34 2z"/></g><path d="M0 330Q120 250 210 340T430 330V372H0z" fill="#e2492f" opacity=".55"/>' : ''}${war || security < 40 ? smoke(150) : ''}${war || security < 28 ? smoke(940) : ''}
<g><path d="M452 ${G}V262h296V${G}z" fill="#f3ebe2"/><path d="M452 ${G}V262h70V${G}z" fill="#d8c8bb"/><path d="M436 262h328l-14-18H450z" fill="#fff"/>
<path d="M534 244v-22h132v22z" fill="#e6d9cd"/><path d="M540 222a60 66 0 0 1 120 0z" fill="${color}"/><path d="M540 222a60 66 0 0 1 60-66 92 92 0 0 0-26 66z" fill="#0003"/>
<path d="M600 156V84" stroke="#fff" stroke-width="4"/><path d="M602 86q22-9 42 0t38 0v34q-18 9-38 0t-42 0z" fill="${color}"/><path d="M602 98q22-9 42 0t38 0v10q-18 9-38 0t-42 0z" fill="#fff"/>
${[470, 512, 554, 632, 674, 716].map(x => `<path d="M${x} 274h16v84h-16z" fill="#fff"/><path d="M${x} 274h5v84h-5z" fill="#cbb9ab"/>`).join('')}
<path d="M586 ${G}v-58a14 14 0 0 1 28 0v58z" fill="${wall}"/><path d="M430 ${G}h340l22 14H408z" fill="#fff"/></g>
<path d="M0 ${G + 14}H1200V460H0z" fill="${ground}"/><path d="M560 ${G + 14}h80l70 74H490z" fill="#fff5"/>
${trees}
${mega.includes('river') ? '<path d="M0 404Q150 388 330 412T500 446L470 460H0z" fill="#3a9ab0"/><path d="M30 414q60-10 120 2M190 424q60-6 110 8" stroke="#bfe6ee" stroke-width="3" fill="none"/>' : ''}${mega.includes('sun') ? Array.from({ length: 9 }, (_, i) => `<path d="M${730 + i * 50} 446l10-20h34l-10 20z" fill="#17406e"/><path d="M${735 + i * 50} 436h34" stroke="#8fc3e8" stroke-width="2"/>`).join('') : ''}${port ? '<g><path d="M40 440h190l-18 20H62z" fill="#7a2230"/><path d="M66 418h40v22H66zM150 418h40v22h-40z" fill="#e2492f"/><path d="M108 418h40v22h-40zM88 396h40v22H88z" fill="#1b6f86"/><path d="M196 410h22v30h-22z" fill="#fff"/></g>' : ''}
${techs.includes('solar') ? [300, 372, 780, 852].map(x => `<path d="M${x} 428l12-26h48l-12 26z" fill="#163a63"/><path d="M${x + 6} 415h48M${x + 28} 402l-10 26" stroke="#8fc3e8" stroke-width="2"/>`).join('') : ''}
${war || threat > 58 ? [70, 1080].map(x => `<g fill="#4a5038"><rect x="${x}" y="412" width="78" height="17" rx="8"/><path d="M${x + 14} 412l8-15h34l8 15z"/><path d="M${x + 52} 401h42v5H${x + 52}z"/></g>`).join('') : ''}
${mood < 47 ? crowd(Math.round(10 + (47 - mood) * 1.4)) : ''}
</svg>`;
}
