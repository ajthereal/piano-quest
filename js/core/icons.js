/* ==== ICONS: tiny pixel icons drawn from text grids, so buttons match the pixel art ==== */
'use strict';
const ICONS = {
  note: ['#7fe3ff', '#3a86ff', '....aaaa,....aaaa,....a..a,....a..a,....a..a,.aaa.aaa,abaaabaa,.aa..aa.'],
  heart: ['#ff5d7d', '#ffc2cf', '.aa..aa.,abbaaaaa,abaaaaaa,aaaaaaaa,.aaaaaa.,..aaaa..,...aa...'],
  shield: ['#6fb6ff', '#e6f3ff', 'aaaaaaaa,abbaabba,abbaabba,aaaaaaaa,abbaabba,.abaaba.,..aaaa..,...aa...'],
  star: ['#ffd166', '#fff3c4', '...aa...,...aa...,aaabbaaa,.abbbba.,..abba..,.aaaaaa.,.aa..aa.,aa....aa'],
  gem: ['#5fe0c0', '#d8fff5', '.aaaa.,abbaaa,abaaaa,aaaaaa,.aaaa.,..aa..'],
  gemOff: ['#39407f', '#4b529a', '.aaaa.,abbaaa,abaaaa,aaaaaa,.aaaa.,..aa..'],
  lock: ['#a9a6cf', '#5a5f9c', '..aaaa..,.a....a.,.a....a.,aaaaaaaa,aaabbaaa,aaabbaaa,aaaaaaaa'],
  bang: ['#ff4d6d', '#ffffff', '...aa...,..aaaa..,..abba..,.aabbaa.,.aabbaa.,aaaaaaaa,aaabbaaa,aaaaaaaa']
};
function pxIcon(name) {
  const [a, b, g] = ICONS[name], rows = g.split(','), w = rows[0].length, h = rows.length; let s = '';
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') s += `<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${c === 'a' ? a : b}"/>`; }));
  return `<svg class="ico" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`;
}
