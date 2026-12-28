/* Carreau : moteur de jeu, sans affichage.
   Plateau 8x8 = deux entiers 32 bits : lo (lignes 0-3) et hi (lignes 4-7), un octet par ligne. */
(function (root) {
  const RAW = [
    // [dessin, poids]
    ['1', 1.2], ['11', 2], ['1/1', 2], ['111', 3], ['1/1/1', 3], ['1111', 2.5], ['1/1/1/1', 2.5],
    ['11111', 1.6], ['1/1/1/1/1', 1.6], ['11/11', 4], ['111/111', 2.5], ['11/11/11', 2.5], ['111/111/111', 2],
    ['10/11', 1.7], ['01/11', 1.7], ['11/10', 1.7], ['11/01', 1.7],
    ['100/111', 1.4], ['001/111', 1.4], ['111/100', 1.4], ['111/001', 1.4],
    ['10/10/11', 1.4], ['01/01/11', 1.4], ['11/10/10', 1.4], ['11/01/01', 1.4],
    ['100/100/111', 1], ['001/001/111', 1], ['111/100/100', 1], ['111/001/001', 1],
    ['010/111', 1.2], ['111/010', 1.2], ['10/11/10', 1.2], ['01/11/01', 1.2],
    ['110/011', 1.1], ['011/110', 1.1], ['10/11/01', 1.1], ['01/11/10', 1.1],
    ['10/01', 0.7], ['01/10', 0.7]
  ];
  const SHAPES = RAW.map(([d, w]) => {
    const rows = d.split('/'), cells = [];
    rows.forEach((r, y) => [...r].forEach((c, x) => c === '1' && cells.push([x, y])));
    return { cells, w: rows[0].length, h: rows.length, n: cells.length, weight: w };
  });
  // Toutes les positions possibles de chaque forme, en masques de bits
  SHAPES.forEach(s => {
    s.pos = [];
    for (let y = 0; y <= 8 - s.h; y++) for (let x = 0; x <= 8 - s.w; x++) {
      let lo = 0, hi = 0;
      for (const [cx, cy] of s.cells) {
        const b = (y + cy) * 8 + x + cx;
        if (b < 32) lo |= 1 << b; else hi |= 1 << (b - 32);
      }
      s.pos.push({ x, y, lo, hi });
    }
  });
  const TOTAL = SHAPES.reduce((a, s) => a + s.weight, 0);

  // Aléatoire rejouable : l'état tient dans un entier, donc « annuler » ne permet pas de retirer une main
  function random(st) {
    st.seed = (st.seed + 0x6D2B79F5) | 0;
    let t = Math.imul(st.seed ^ (st.seed >>> 15), 1 | st.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function pick(st) {
    let r = random(st) * TOTAL;
    for (let i = 0; i < SHAPES.length; i++) if ((r -= SHAPES[i].weight) < 0) return i;
    return 0;
  }
  const fits = (lo, hi, p) => !(lo & p.lo) && !(hi & p.hi);
  function pop(v) { v -= (v >>> 1) & 0x55555555; v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return Math.imul((v + (v >>> 4)) & 0x0F0F0F0F, 0x01010101) >>> 24; }

  // Efface lignes et colonnes pleines
  function clear(lo, hi) {
    let ml = 0, mh = 0, n = 0;
    for (let r = 0; r < 4; r++) {
      const m = 255 << (r * 8);
      if ((lo & m) === m) { ml |= m; n++; }
      if ((hi & m) === m) { mh |= m; n++; }
    }
    let c = lo & hi; c &= c >>> 16; c &= c >>> 8; c &= 255;
    for (let k = 0; k < 8; k++) if (c & (1 << k)) { const m = Math.imul(0x01010101, 1 << k); ml |= m; mh |= m; n++; }
    return { lo: lo & ~ml, hi: hi & ~mh, n };
  }

  /* Cherche un ordre et des positions qui posent toutes les pièces.
     Renvoie [{i,x,y}...] ou null. Un budget épuisé compte comme « pas de preuve ». */
  function solve(lo, hi, ids, budget) {
    const b = { n: budget || 30000 };
    const left = ids.map((s, i) => ({ s, i })).filter(o => o.s != null);
    function go(lo, hi, left) {
      if (!left.length) return [];
      const seen = new Set();
      for (const o of left) {
        if (seen.has(o.s)) continue;
        seen.add(o.s);
        const rest = left.filter(q => q !== o), quiet = [];
        for (const p of SHAPES[o.s].pos) {
          if (!fits(lo, hi, p)) continue;
          if (--b.n < 0) return null;
          const c = clear(lo | p.lo, hi | p.hi);
          if (!c.n) { quiet.push(p, c); continue; }
          const r = go(c.lo, c.hi, rest);
          if (r) return [{ i: o.i, x: p.x, y: p.y, n: c.n }, ...r];
        }
        for (let k = 0; k < quiet.length; k += 2) {
          const r = go(quiet[k + 1].lo, quiet[k + 1].hi, rest);
          if (r) return [{ i: o.i, x: quiet[k].x, y: quiet[k].y, n: 0 }, ...r];
          if (b.n < 0) return null;
        }
      }
      return null;
    }
    return go(lo, hi, left);
  }

  /* Tirage. Ne reçoit volontairement ni le score, ni le record :
     seulement le plateau, le numéro de la main et les formes récentes. */
  function deal(lo, hi, st, hand, recent) {
    const fill = (pop(lo) + pop(hi)) / 64;
    const wave = 0.5 + 0.5 * Math.sin(hand / 5 - 1.5);          // la difficulté respire
    const aim = 3.1 + 1.7 * wave - (fill > 0.5 ? 1 : 0);
    let best = null;
    for (let k = 0; k < 14; k++) {
      const ids = [pick(st), pick(st), pick(st)];
      const jitter = random(st) * 0.6;
      const sol = solve(lo, hi, ids, 4000);
      if (!sol) continue;
      const avg = ids.reduce((a, i) => a + SHAPES[i].n, 0) / 3;
      const lines = sol.reduce((a, m) => a + m.n, 0);
      const rep = ids.filter((s, i) => ids.indexOf(s) !== i || (recent || []).includes(s)).length;
      const v = jitter - Math.abs(avg - aim) * 0.7 + lines * fill * 1.4 - rep * 0.5;
      if (!best || v > best.v) best = { v, ids, sol };
    }
    if (best) return { ids: best.ids, sol: best.sol };
    // Secours : construire la main pièce par pièce sur un plateau simulé, donc jouable par construction
    const ids = [], sol = [];
    let l = lo, h = hi;
    for (let i = 0; i < 3; i++) {
      const ok = [];
      SHAPES.forEach((s, id) => { for (const p of s.pos) if (fits(l, h, p)) ok.push([id, p]); });
      const [id, p] = ok[Math.floor(random(st) * ok.length)];
      const c = clear(l | p.lo, h | p.hi);
      ids.push(id); sol.push({ i, x: p.x, y: p.y, n: c.n });
      l = c.lo; h = c.hi;
    }
    return { ids, sol, built: true };
  }

  const canPlace = (lo, hi, id) => SHAPES[id].pos.some(p => fits(lo, hi, p));
  function bits(cells) {
    let lo = 0, hi = 0;
    for (let i = 0; i < 64; i++) if (cells[i]) { if (i < 32) lo |= 1 << i; else hi |= 1 << (i - 32); }
    return [lo, hi];
  }

  /* Niveau d'aventure n : motif symétrique et gemmes, toujours identiques pour un même n */
  function level(n) {
    const st = { seed: n * 7919 + 13 };
    const cells = Array(64).fill(0), gems = Array(64).fill(0);
    const kinds = n < 4 ? 1 : n < 12 ? 2 : 3;
    const density = Math.min(0.46, 0.2 + n * 0.006);
    const flipY = random(st) < 0.5, colA = 1 + Math.floor(random(st) * 6);
    for (let y = 0; y < (flipY ? 4 : 8); y++) for (let x = 0; x < 4; x++) {
      if (random(st) >= density) continue;
      const c = 1 + (colA + y) % 6;
      for (const yy of flipY ? [y, 7 - y] : [y]) for (const xx of [x, 7 - x]) cells[yy * 8 + xx] = c;
    }
    for (let i = 0; i < 8; i++) { // jamais de ligne ou colonne déjà pleine
      if (cells.slice(i * 8, i * 8 + 8).every(Boolean)) cells[i * 8 + 3] = cells[i * 8 + 4] = 0;
      if ([0, 1, 2, 3, 4, 5, 6, 7].every(y => cells[y * 8 + i])) cells[24 + i] = cells[31 - i] = 0;
    }
    const goals = [0, 0, 0];
    const each = Math.min(18, 5 + Math.floor(n / 3));
    for (let k = 0; k < kinds; k++) goals[k] = Math.max(4, Math.round(each / (1 + k * 0.35)));
    const full = cells.map((c, i) => c ? i : -1).filter(i => i >= 0);
    let put = Math.min(full.length, Math.ceil(each * 0.7));
    while (put-- > 0) { const j = full.splice(Math.floor(random(st) * full.length), 1)[0]; gems[j] = 1 + Math.floor(random(st) * kinds); }
    return { cells, gems, goals, kinds };
  }

  const api = { SHAPES, random, pick, solve, deal, clear, fits, canPlace, bits, pop, level };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof self !== 'undefined' ? self : this);
