const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'client', 'public', 'images', 'brochure');
fs.mkdirSync(dir, { recursive: true });

const INDIGO = '#342d6f', ACCENT = '#d24b25', PAPER = '#FAF9FA', MAUVE = '#666286', LAV = '#BAABC5';

const frame = (inner, bg = PAPER) => `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1215" viewBox="0 0 900 1215">
<rect width="900" height="1215" fill="${bg}"/>
${inner}
<rect x="0" y="1185" width="900" height="30" fill="${INDIGO}"/>
<text x="450" y="1205" font-family="monospace" font-size="13" letter-spacing="4" fill="${PAPER}" text-anchor="middle" opacity="0.85">NSS MMMUT · SAMVEDNA 2025–26 · NOT ME BUT YOU</text>
</svg>`;

const line = (y) => `<rect x="90" y="${y}" width="720" height="3" rx="1.5" fill="${LAV}" opacity="0.5"/>`;
const para = (y, w = 720, n = 4) => Array.from({ length: n }, (_, i) => `<rect x="90" y="${y + i * 26}" width="${i === n - 1 ? w * 0.62 : w}" height="9" rx="4.5" fill="${MAUVE}" opacity="0.35"/>`).join('');
const wingCard = (i) => {
  const col = i % 2, row = Math.floor(i / 2);
  const x = 90 + col * 370, y = 250 + row * 270;
  return `<rect x="${x}" y="${y}" width="340" height="230" rx="6" fill="#FFFFFF" stroke="${LAV}" stroke-width="2"/><circle cx="${x + 46}" cy="${y + 52}" r="24" fill="${i % 2 ? INDIGO : ACCENT}"/><rect x="${x + 86}" y="${y + 40}" width="180" height="13" rx="6.5" fill="${INDIGO}" opacity="0.85"/><rect x="${x + 28}" y="${y + 110}" width="280" height="9" rx="4.5" fill="${MAUVE}" opacity="0.4"/><rect x="${x + 28}" y="${y + 134}" width="230" height="9" rx="4.5" fill="${MAUVE}" opacity="0.4"/>`;
};
const diary = (i) => {
  const y = 250 + i * 330;
  return `<rect x="90" y="${y}" width="720" height="290" rx="6" fill="#FFFFFF" stroke="${LAV}" stroke-width="2"/><circle cx="170" cy="${y + 80}" r="40" fill="${i ? INDIGO : ACCENT}" opacity="0.15"/><rect x="240" y="${y + 50}" width="240" height="13" rx="6.5" fill="${INDIGO}" opacity="0.85"/><rect x="240" y="${y + 76}" width="170" height="10" rx="5" fill="${MAUVE}" opacity="0.5"/><rect x="120" y="${y + 140}" width="660" height="9" rx="4.5" fill="${MAUVE}" opacity="0.4"/><rect x="120" y="${y + 164}" width="620" height="9" rx="4.5" fill="${MAUVE}" opacity="0.4"/><rect x="120" y="${y + 188}" width="540" height="9" rx="4.5" fill="${MAUVE}" opacity="0.4"/>`;
};

const pages = [
  frame(`<rect width="900" height="1215" fill="${INDIGO}"/>
  <circle cx="820" cy="90" r="150" fill="none" stroke="#4A4190" stroke-width="26"/>
  <circle cx="80" cy="1130" r="90" fill="${ACCENT}" opacity="0.12"/>
  <rect x="90" y="300" width="200" height="4" fill="${ACCENT}"/>
  <text x="90" y="280" font-family="monospace" font-size="16" letter-spacing="6" fill="${LAV}">ANNUAL PUBLICATION · 2025–26</text>
  <text x="90" y="420" font-family="sans-serif" font-size="96" font-weight="800" fill="${PAPER}">SAMVEDNA</text>
  <text x="90" y="500" font-family="sans-serif" font-size="52" font-weight="600" fill="${ACCENT}" opacity="0.95">Magazine</text>
  <rect x="90" y="560" width="640" height="9" rx="4.5" fill="${PAPER}" opacity="0.25"/>
  <rect x="90" y="586" width="520" height="9" rx="4.5" fill="${PAPER}" opacity="0.25"/>
  <text x="90" y="760" font-family="sans-serif" font-size="26" font-weight="700" fill="${PAPER}">National Service Scheme</text>
  <text x="90" y="795" font-family="sans-serif" font-size="19" fill="${LAV}">Madan Mohan Malaviya University of Technology, Gorakhpur</text>
  <circle cx="450" cy="950" r="64" fill="${ACCENT}"/><text x="450" y="958" font-family="monospace" font-size="16" letter-spacing="3" fill="${PAPER}" text-anchor="middle">N S S</text>`, INDIGO),
  frame(`<text x="90" y="130" font-family="monospace" font-size="15" letter-spacing="5" fill="${ACCENT}">CONTENTS</text>
  <text x="90" y="190" font-family="sans-serif" font-size="46" font-weight="800" fill="${INDIGO}">Inside this issue</text>
  ${[0, 1, 2, 3, 4, 5].map((i) => `${line(260 + i * 120)}<text x="90" y="${330 + i * 120}" font-family="monospace" font-size="20" font-weight="700" fill="${ACCENT}">0${i + 1}</text><rect x="150" y="${315 + i * 120}" width="${330 - i * 18}" height="14" rx="7" fill="${INDIGO}" opacity="0.8"/><text x="810" y="${330 + i * 120}" font-family="monospace" font-size="18" fill="${MAUVE}" text-anchor="end">${[4, 7, 12, 19, 24, 28][i]}</text>`).join('')}`),
  frame(`<text x="90" y="130" font-family="monospace" font-size="15" letter-spacing="5" fill="${ACCENT}">FROM THE DESK</text>
  <text x="90" y="190" font-family="sans-serif" font-size="42" font-weight="800" fill="${INDIGO}">A message of service</text>
  <circle cx="170" cy="300" r="56" fill="${LAV}"/><circle cx="170" cy="300" r="56" fill="none" stroke="${INDIGO}" stroke-width="3"/>
  <rect x="260" y="270" width="200" height="14" rx="7" fill="${INDIGO}" opacity="0.85"/>
  <rect x="260" y="296" width="150" height="10" rx="5" fill="${MAUVE}" opacity="0.5"/>
  ${line(410)}${para(450, 720, 9)}${para(700, 720, 7)}
  <rect x="90" y="960" width="60" height="4" fill="${ACCENT}"/>
  <text x="90" y="1010" font-family="sans-serif" font-size="22" font-weight="700" fill="${INDIGO}">Programme Coordinator, NSS MMMUT</text>`),
  frame(`<text x="90" y="130" font-family="monospace" font-size="15" letter-spacing="5" fill="${ACCENT}">THE WINGS</text>
  <text x="90" y="190" font-family="sans-serif" font-size="42" font-weight="800" fill="${INDIGO}">Six wings, one mission</text>
  ${[0, 1, 2, 3, 4, 5].map(wingCard).join('')}`),
  frame(`<rect x="90" y="110" width="720" height="300" rx="6" fill="${INDIGO}"/>
  <text x="130" y="200" font-family="monospace" font-size="14" letter-spacing="5" fill="${LAV}">THE FLAGSHIP</text>
  <text x="130" y="260" font-family="sans-serif" font-size="52" font-weight="800" fill="${PAPER}">AAYANSH <tspan fill="${ACCENT}">2026</tspan></text>
  <text x="130" y="310" font-family="sans-serif" font-size="18" fill="${LAV}">A Diwali of dignity, for everyone.</text>
  <text x="90" y="500" font-family="monospace" font-size="15" letter-spacing="5" fill="${ACCENT}">THE NUMBERS</text>
  ${[0, 1, 2, 3].map((i) => { const x = 90 + i * 185; return `<text x="${x}" y="600" font-family="sans-serif" font-size="56" font-weight="800" fill="${INDIGO}">${['1.2k', '3.4k', '₹86k', '260'][i]}</text><rect x="${x}" y="625" width="120" height="9" rx="4.5" fill="${MAUVE}" opacity="0.4"/>`; }).join('')}
  ${line(720)}${para(760, 720, 8)}`),
  frame(`<text x="90" y="130" font-family="monospace" font-size="15" letter-spacing="5" fill="${ACCENT}">VOLUNTEER DIARIES</text>
  <text x="90" y="190" font-family="sans-serif" font-size="42" font-weight="800" fill="${INDIGO}">Stories of change</text>
  ${[0, 1].map(diary).join('')}`),
  frame(`<text x="90" y="130" font-family="monospace" font-size="15" letter-spacing="5" fill="${ACCENT}">FROM THE FIELD</text>
  <text x="90" y="190" font-family="sans-serif" font-size="42" font-weight="800" fill="${INDIGO}">A year in photographs</text>
  ${[0, 1, 2, 3, 4, 5].map((i) => { const col = i % 3, row = Math.floor(i / 3); const x = 90 + col * 245, y = 240 + row * 250; return `<rect x="${x}" y="${y}" width="225" height="230" rx="4" fill="${[INDIGO, ACCENT, MAUVE][i % 3]}" opacity="${0.75 - (i % 3) * 0.12}"/>`; }).join('')}
  <text x="90" y="800" font-family="sans-serif" font-size="16" fill="${MAUVE}">Camps, drives and distributions — 2025–26</text>`),
  frame(`<rect width="900" height="1215" fill="${INDIGO}"/>
  <circle cx="450" cy="430" r="110" fill="none" stroke="${ACCENT}" stroke-width="8"/>
  <circle cx="450" cy="430" r="82" fill="none" stroke="${PAPER}" stroke-width="3"/>
  <text x="450" y="438" font-family="monospace" font-size="24" letter-spacing="6" fill="${PAPER}" text-anchor="middle">N S S</text>
  <text x="450" y="650" font-family="sans-serif" font-size="64" font-weight="800" fill="${PAPER}" text-anchor="middle">Not Me But You</text>
  <text x="450" y="710" font-family="monospace" font-size="16" letter-spacing="4" fill="${LAV}" text-anchor="middle">SAMVEDNA · ANNUAL MAGAZINE · 2025–26</text>
  <text x="450" y="1010" font-family="sans-serif" font-size="17" fill="${LAV}" text-anchor="middle">nss@mmmut.ac.in · mmmut.ac.in</text>`, INDIGO),
];

pages.forEach((svg, i) => fs.writeFileSync(path.join(dir, `page-0${i + 1}.svg`), svg));
console.log('wrote', pages.length, 'pages to', dir);
