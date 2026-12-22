/* ==== ICONS: tiny pixel icons drawn from text grids, so buttons match the pixel art ====
   Each: [colours, rows]. a = outline, then b c d; '.' is empty. */
'use strict';
const INK = '#17122b';
const ICONS = {
  note: [[INK, '#3a86ff', '#7fe3ff', '#ffffff'], '.....aaaaaa.,.....addccca,.....acccbba,.....abaaaba,.....aba.aba,.....aba.aba,..aaaaba.aba,.acccbbaaaba,acddccbacbba,acdccbbacbba,abbbbbaabbba,.aaaaa..aaa.'],
  heart: [[INK, '#c22b52', '#ff5d7d', '#ffd3dd'], '............,.aaaa..aaaa.,accccaaccbba,acddccccccba,acdcccccccba,accccccccbba,.accccccbba.,..accccbba..,...accbba...,....abba....,.....aa.....,............'],
  heartOff: [[INK, '#2c2456', '#3f3672', '#5a4f94'], '............,.aaaa..aaaa.,accccaaccbba,acddccccccba,acdcccccccba,accccccccbba,.accccccbba.,..accccbba..,...accbba...,....abba....,.....aa.....,............'],
  shield: [[INK, '#2f6fc4', '#6fb6ff', '#e6f3ff'], 'aaaaaaaaaaaa,addddccbbbba,adcccccbbbba,adccddddbbba,adccddddbbba,accccddbbbba,.acccddbbba.,.acccddbbba.,..accbbbba..,...acbbba...,....abba....,.....aa.....'],
  star: [[INK, '#e08a1e', '#ffcf5c', '#fff6cc'], '.....aa.....,....adca....,....adca....,aaaaaccaaaaa,adddccccccba,.acccccccba.,..accccccb..,..accccccba.,.accbaaccba.,.acba..acba.,.aaa....aaa.,............'],
  gem: [[INK, '#1a9c9a', '#43e0c0', '#e4fffa'], '............,...aaaaaa...,..addccbba..,.addcccbbba.,adacccccbaba,acaaaaaaaaba,.addcccbbba.,..adccbbba..,...adcbba...,....acba....,.....aa.....,............'],
  gemOff: [[INK, '#2c2456', '#3f3672', '#5a4f94'], '............,...aaaaaa...,..addccbba..,.addcccbbba.,adacccccbaba,acaaaaaaaaba,.addcccbbba.,..adccbbba..,...adcbba...,....acba....,.....aa.....,............'],
  lock: [[INK, '#6b679e', '#a9a6cf', '#eeeaff'], '....aaaa....,...acddba...,..acaaaaba..,..ab....ba..,.aaaaaaaaaa.,.addccccccba.,.adccaacccba.,.acccaaccbba.,.acccaaccbba.,.abbbbbbbbba.,.aaaaaaaaaa.,............'],
  bang: [[INK, '#c01f48', '#ff4d6d', '#ffffff'], '.....aa.....,....acca....,....acca....,...accbca...,...acddca...,..accddcca..,..accddcca..,.acccddccca.,.accccccccc a,accccddcccca,abbbbddbbbba,aaaaaaaaaaaa'],
  pause: [[INK, '#b9aee0', '#f7f1ff', '#ffffff'], '............,.aaaa..aaaa.,.adcb..adcb.,.adcb..adcb.,.accb..accb.,.accb..accb.,.accb..accb.,.accb..accb.,.accb..accb.,.abbb..abbb.,.aaaa..aaaa.,............'],
  mic: [[INK, '#2fa55a', '#7ee79b', '#eafff0'], '....aaaa....,...adccba...,...adccba...,...accbba...,.a.adccba.a.,.a.accbba.a.,.a..abba..a.,.aa..aa..aa.,..aaaaaaaa..,.....aa.....,...aaaaaa...,............'],
  micOff: [['#d6383f', '#6b679e', '#a9a6cf', '#eeeaff'], 'a...bbbb....,.a.bdccbb...,..a.dccbb...,...accbbb...,.b.dacbbb.b.,.b.bcabbb.b.,.b..bbab..b.,.bb..bba.bb.,..bbbbbbab..,.....bb..a..,...bbbbbb.a.,............'],
  back: [[INK, '#b9771a', '#ffcf5c', '#fff3c4'], '............,.....aa.....,....ada.....,...adca.....,..adccaaaaaa,.adccccccccca,.accccccccbba,..abccaaaaaa,...abca.....,....aba.....,.....aa.....,............'],
  gear: [[INK, '#8d80c8', '#c9c0ee', '#ffffff'], '....aaaa....,.aa.adca.aa.,adcaaccaacba,acccccccccba,.acccaaccba.,aacca..acbaa,adca....acba,aacca..acbaa,.acccaaccba.,acccccccccba,abaaacbaaaba,.aa.abba.aa.'],
  map: [[INK, '#b9863a', '#f3e3b3', '#d6383f'], '............,aaa...aaaa..,accaaaabccaa,accabbaccbca,acccbbcccbca,accdbdcccbca,acccdcccbbca,accdbdccccca,acccbbcccbca,aaacbaaaccaa,...aaa...aaa,............'],
  book: [[INK, '#7a3ea8', '#b06ee0', '#fbf5e4'], '............,.aaaaa.aaaa.,addddbaddddba,adaadbadaadba,addddbaddddba,adaadbadaadba,addddbaddddba,adaadbadaadba,addddbaddddba,accccbaccccba,.aaaaaaaaaa.,............'],
  flame: [[INK, '#e2582c', '#ff9a2a', '#ffe58a'], '.....a......,.....aa.....,....abba....,....abba.a..,..a.abcba...,.abaabccbaa.,.abbbccccbba,abccccddccba,abccdddddcba,abccddddccba,.abccddccba.,..aaaaaaaa..'],
  crown: [[INK, '#b9771a', '#ffcf5c', '#fff6cc'], '............,.....aa.....,.a..adca..a.,ada.acca.aca,acaaccccaaba,accacccccaba,acccccccccba,addcccccccba,accccccccbba,abbbbbbbbbba,aaaaaaaaaaaa,............'],
  check: [[INK, '#198a3c', '#4ade80', '#d8ffe6'], '............,..........aa,.........adba,........adcba,.......accba.,.aa...accba..,adca.accba...,acccaccba....,.accccba.....,..accba......,...aaa.......,............'],
  cross: [[INK, '#a3202e', '#ff5a66', '#ffd0d4'], '............,.aa......aa.,adca....adba,.accaaaacba.,..accccccb..,...accccba...,...accccba...,..acccccccba.,.accbaaccba.,abba....abba,.aa......aa.,............'],
  hand: [[INK, '#c98a62', '#f4c9a3', '#fff0e0'], '.....aa.....,..aaadcaaa..,.adcadcadca.,.adcadcadcaa,.adcadcadcada,.adcccccccaca,aacccccccccca,adacccccccccba,accccccccccba.,.accccccccba.,..abbbbbbba..,...aaaaaaa...'],
  ear: [[INK, '#c98a62', '#f4c9a3', '#fff0e0'], '....aaaa....,..aaddccaa..,.adccccccca.,.adcabbbcca.,adcab..abcba,adcab.aabcba,accabaab.cba,.aaccab..aa.,...acca.....,...accba....,....abba....,.....aa.....'],
  home: [[INK, '#a33a2a', '#e5604a', '#fbf5e4'], '.....aa.....,....acca....,...accbba...,..accccbba..,.accccccbba.,accccccccbbba,aaddddddddaa,.addaadddda.,.addaaddbba.,.addaadddda.,.aaaaaaaaaa.,............']
};
function pxIcon(name) {
  const [cols, g] = ICONS[name] || ICONS.note, rows = g.replace(/ /g, '').split(','), h = rows.length, w = Math.max(...rows.map(r => r.length)); let s = '';
  rows.forEach((r, y) => { for (let x = 0; x < r.length;) { const c = r[x]; let n = 1; while (r[x + n] === c) n++; if (c !== '.') s += `<rect x="${x}" y="${y}" width="${n + 0.03}" height="1.03" fill="${cols['abcd'.indexOf(c)]}"/>`; x += n; } });
  return `<svg class="ico" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`;
}
