/* ==== ART: original SVG characters ==== */
'use strict';
const Art = {
  hero() {
    return `<svg viewBox="0 0 120 140" class="sprite hero"><g class="bob">
      <ellipse cx="60" cy="134" rx="30" ry="5" fill="rgba(0,0,0,.25)"/>
      <path d="M38 70 L30 128 L90 128 L82 70 Z" fill="#2f7d6d"/>
      <path d="M44 72 L40 122 L80 122 L76 72 Z" fill="#f2c14e"/>
      <rect x="50" y="76" width="20" height="40" rx="6" fill="#e9eef5"/>
      <rect x="44" y="118" width="12" height="12" rx="3" fill="#5b3a29"/><rect x="64" y="118" width="12" height="12" rx="3" fill="#5b3a29"/>
      <circle cx="60" cy="52" r="22" fill="#f4c9a3"/>
      <path d="M38 50 C38 30 82 30 82 50 C76 42 64 40 60 44 C54 38 44 42 38 50 Z" fill="#3b2a20"/>
      <path d="M34 40 L60 18 L88 40 Z" fill="#c0392b"/><path d="M84 36 C98 22 104 14 108 8 C100 18 96 22 86 30 Z" fill="#f7f1e3"/>
      <circle cx="52" cy="54" r="3" fill="#222"/><circle cx="68" cy="54" r="3" fill="#222"/>
      <path d="M53 63 Q60 68 67 63" stroke="#a0522d" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <circle cx="46" cy="60" r="3.5" fill="#f19a8a" opacity=".6"/><circle cx="74" cy="60" r="3.5" fill="#f19a8a" opacity=".6"/>
      <g class="harp"><rect x="66" y="86" width="40" height="16" rx="3" fill="#3d2b6b"/>
      <rect x="69" y="89" width="34" height="10" fill="#fff"/>
      <path d="M74 89v6M80 89v6M89 89v6M95 89v6" stroke="#222" stroke-width="3"/>
      <circle cx="104" cy="84" r="4" fill="#7fe3ff" class="glow"/></g>
    </g></svg>`;
  },
  /* monsters: kind = blob | bug | toad | bat | beast | crab | golem | wyrm | king */
  monster(kind, c1, c2) {
    const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + r * 0.25}" cy="${y + r * 0.15}" r="${r * 0.5}" fill="#1b1b2f"/>`;
    const shadow = '<ellipse cx="60" cy="132" rx="38" ry="6" fill="rgba(0,0,0,.25)"/>';
    let b = '';
    if (kind === 'blob') b = `<path d="M18 124 C10 80 34 40 60 40 C86 40 110 80 102 124 Z" fill="${c1}"/><path d="M30 60 l8 -10 l6 8 l8 -12 l6 10" stroke="${c2}" stroke-width="3" fill="none"/>${eye(46, 82, 9)}${eye(74, 82, 9)}<path d="M48 104 q12 -8 24 0" stroke="#1b1b2f" stroke-width="3" fill="none"/>`;
    else if (kind === 'bug') b = `<ellipse cx="60" cy="90" rx="40" ry="34" fill="${c1}"/><path d="M60 56 V124" stroke="${c2}" stroke-width="3"/><path d="M40 60 C30 40 20 36 14 38 M80 60 C90 40 100 36 106 38" stroke="#1b1b2f" stroke-width="3" fill="none"/><ellipse cx="60" cy="64" rx="24" ry="16" fill="${c2}"/>${eye(50, 62, 6)}${eye(70, 62, 6)}<path d="M24 100 l-12 10 M96 100 l12 10 M28 116 l-10 12 M92 116 l10 12" stroke="#1b1b2f" stroke-width="4"/>`;
    else if (kind === 'toad') b = `<ellipse cx="60" cy="100" rx="46" ry="28" fill="${c1}"/><circle cx="38" cy="70" r="14" fill="${c1}"/><circle cx="82" cy="70" r="14" fill="${c1}"/>${eye(38, 68, 8)}${eye(82, 68, 8)}<path d="M30 104 q30 16 60 0" stroke="#1b1b2f" stroke-width="3" fill="${c2}"/><circle cx="40" cy="116" r="4" fill="${c2}"/><circle cx="76" cy="90" r="5" fill="${c2}"/>`;
    else if (kind === 'bat') b = `<path d="M60 70 C40 50 20 50 6 64 C20 64 22 78 30 84 C36 76 44 78 48 86 Z" fill="${c2}"/><path d="M60 70 C80 50 100 50 114 64 C100 64 98 78 90 84 C84 76 76 78 72 86 Z" fill="${c2}"/><ellipse cx="60" cy="84" rx="20" ry="22" fill="${c1}"/><path d="M44 66 l4 -14 l8 12 M76 66 l-4 -14 l-8 12" fill="${c1}"/>${eye(52, 80, 6)}${eye(68, 80, 6)}<path d="M54 94 l3 5 l3 -5 l3 5 l3 -5" stroke="#fff" stroke-width="2" fill="none"/>`;
    else if (kind === 'beast') b = `<path d="M16 124 L24 74 C30 52 90 52 96 74 L104 124 Z" fill="${c1}"/><path d="M30 64 L22 36 L46 56 Z M90 64 L98 36 L74 56 Z" fill="${c1}"/><ellipse cx="60" cy="98" rx="18" ry="12" fill="${c2}"/>${eye(44, 78, 7)}${eye(76, 78, 7)}<path d="M50 104 l4 6 l4 -6 l4 6 l4 -6 l4 6" stroke="#fff" stroke-width="2.4" fill="none"/>`;
    else if (kind === 'crab') b = `<ellipse cx="60" cy="96" rx="42" ry="26" fill="${c1}"/><path d="M20 84 C2 70 6 46 22 50 C14 58 22 66 30 62 Z M100 84 C118 70 114 46 98 50 C106 58 98 66 90 62 Z" fill="${c2}"/><path d="M48 72 V58 M72 72 V58" stroke="${c1}" stroke-width="4"/>${eye(48, 56, 6)}${eye(72, 56, 6)}<path d="M26 112 l-10 14 M40 118 l-6 12 M94 112 l10 14 M80 118 l6 12" stroke="${c1}" stroke-width="5"/>`;
    else if (kind === 'golem') b = `<path d="M24 124 L18 70 L36 46 L84 46 L102 70 L96 124 Z" fill="${c1}"/><path d="M36 46 L60 70 L84 46 M18 70 L60 70 L102 70" stroke="${c2}" stroke-width="3" fill="none"/><rect x="40" y="76" width="14" height="10" fill="#7fe3ff"/><rect x="66" y="76" width="14" height="10" fill="#7fe3ff"/><path d="M46 104 h28" stroke="#1b1b2f" stroke-width="4"/>`;
    else if (kind === 'wyrm') b = `<path d="M10 124 C20 90 40 110 50 84 C58 62 40 40 62 30 C86 22 106 40 98 60 C92 74 78 70 76 84 C74 100 96 110 104 124 Z" fill="${c1}"/><path d="M62 30 L56 14 L70 26 M84 30 L92 14 L90 32" fill="${c2}"/>${eye(70, 46, 7)}${eye(88, 48, 6)}<path d="M74 62 q10 6 20 -2" stroke="#1b1b2f" stroke-width="3" fill="none"/><path d="M30 110 q6 -8 14 -4 M60 120 q6 -8 14 -4" stroke="${c2}" stroke-width="3" fill="none"/>`;
    else if (kind === 'king') b = `<path d="M14 128 L26 68 C34 46 86 46 94 68 L106 128 Z" fill="${c1}"/><path d="M30 60 L36 28 L48 46 L60 22 L72 46 L84 28 L90 60 Z" fill="#f2c14e" stroke="#8a6d1c" stroke-width="2"/><circle cx="60" cy="38" r="4" fill="#e74c3c"/>${eye(46, 76, 9)}${eye(74, 76, 9)}<path d="M38 66 l14 6 M82 66 l-14 6" stroke="#1b1b2f" stroke-width="4"/><rect x="40" y="96" width="40" height="18" rx="4" fill="#1b1b2f"/><path d="M44 105 h4 M52 100 v10 M58 98 v14 M64 101 v8 M70 99 v12 M76 104 h2" stroke="${c2}" stroke-width="3"/>`;
    return `<svg viewBox="0 0 120 140" class="sprite mon"><g class="bob">${shadow}${b}</g></svg>`;
  },
  songstone(color) {
    return `<svg viewBox="0 0 40 40" class="stone"><path d="M20 3 L34 15 L20 37 L6 15 Z" fill="${color}" stroke="#fff" stroke-width="2"/><path d="M6 15 H34 M20 3 L14 15 L20 37 L26 15 Z" stroke="rgba(255,255,255,.6)" fill="none"/></svg>`;
  }
};
