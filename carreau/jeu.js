'use strict';
/* Carreau : écran, gestes, sauvegarde. Les règles et le tirage sont dans engine.js. */
{
const $ = i => document.getElementById(i), E = self.Engine, SH = E.SHAPES;
const cv = $('cv'), ctx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NAMES = { faience: 'Faïence', nuit: 'Nuit', lagon: 'Lagon', bestioles: 'Bestioles', azulejos: 'Azulejos' };
// Pour chaque décor : fond des cases vides, puis 6 émaux
const SKINS = {
  faience: ['#4a2440', '#e2402b', '#f2a81d', '#2f62d9', '#3fb89a', '#f8e6d2', '#c58be8'],
  nuit:    ['#21123a', '#ff5d5d', '#ffc247', '#4d8dff', '#35d6b0', '#f4ecff', '#d07bff'],
  lagon:   ['#0b525c', '#ff6f59', '#ffd23f', '#3c78e8', '#7be0a3', '#f3fff9', '#f59ad0'],
  bestioles: ['#31429a', '#ff5a4e', '#ff9d1f', '#46b8ff', '#8bd93a', '#fff0d2', '#ff8ccb'],
  azulejos: ['#c3b39b', '#1f47a8', '#e9a91c', '#1f47a8', '#7ba0de', '#a8412c', '#7ba0de'] // le fond, puis les éclats
};
const GEMS = [['#ff2e6e', 'M12 2l8 8-8 12L4 10z'], ['#ffe14a', 'M12 1.5l3.1 6.9 7.4.8-5.5 5 1.5 7.3L12 17.8l-6.5 3.7L7 14.2l-5.5-5 7.4-.8z'], ['#38e1ff', 'M12 1.5C16 8 19.5 11 19.5 15a7.5 7.5 0 01-15 0C4.500 11 8 8 12 1.500z']];
const GP = GEMS.map(g => new Path2D(g[1]));

/* ---------- état et sauvegarde ---------- */
const KEY = 'carreau.v1';
let P = { best: 0, level: 1, games: {}, hands: 0, set: { skin: 'faience', sound: true, vibe: true, motif: true } };
let S = null, hist = [], busy = false, over = false;
function load() {
  let o;
  try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (o) P = { ...P, ...o, set: { ...P.set, ...o.set } };
}
function save() {
  // Un niveau gagné ne se range plus : il revenait à l'accueil comme une partie à reprendre
  if (S) { if (over && won()) delete P.games[S.mode]; else P.games[S.mode] = { S, hist }; }
  try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {}
}

/* ---------- son ---------- */
let ac;
function tone(f, t = 0, d = .12, type = 'triangle', v = .12) {
  if (!P.set.sound) return;
  try {
    ac = ac || new (self.AudioContext || self.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d);
    o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d);
  } catch (e) {}
}
const buzz = p => { if (P.set.vibe) try { navigator.vibrate?.(p); } catch (e) {} };

/* ---------- partie ---------- */
function newGame(mode, lvl) {
  if (S && S.mode === 'classic') P.best = Math.max(P.best, S.score);
  const L = mode === 'adv' ? E.level(lvl) : null;
  S = { mode, lvl, cells: L ? L.cells : Array(64).fill(0), gems: L ? L.gems : Array(64).fill(0), goals: L ? L.goals : null, kinds: L ? L.kinds : 0,
    hand: [], score: 0, combo: 0, dry: 0, hands: 0, recent: [], undo: 3, hint: 3, bomb: 1, zap: 1, seed: (Math.random() * 2 ** 32) | 0 };
  hist = []; deal(); begin();
}
function begin() {
  fx = []; busy = false; over = false; drag = cur = tool = null; replay = null;
  $('lost').hidden = $('home').hidden = $('settings').hidden = true;
  $('game').inert = false; say(''); save(); hud(); layout(); check();
}
function open(mode) {
  const g = P.games[mode];
  if (g && g.S) { S = g.S; hist = g.hist || []; begin(); } else newGame(mode, P.level);
}
function deal() {
  const [lo, hi] = E.bits(S.cells), d = E.deal(lo, hi, S, S.hands, S.recent);
  S.recent = d.ids; S.hands++; P.hands++;
  S.hand = d.ids.map(s => {
    const p = { s, c: 1 + Math.floor(E.random(S) * 6), g: {} };
    if (S.goals) { // les gemmes manquantes arrivent aussi sur les pièces
      const want = S.goals.map((n, k) => n > 0 ? k + 1 : 0).filter(Boolean);
      if (want.length && E.random(S) < .6) for (let k = 0; k < 1 + (SH[s].n > 3); k++) p.g[Math.floor(E.random(S) * SH[s].n)] = want[Math.floor(E.random(S) * want.length)];
    }
    return p;
  });
  S.start = { cells: S.cells.slice(), pid: S.pid && S.pid.slice(), hand: S.hand.map(p => ({ ...p })), sol: d.sol };
  born = now();
}
const fitsAt = (s, x, y) => SH[s].cells.every(([a, b]) => { const X = x + a, Y = y + b; return X >= 0 && Y >= 0 && X < 8 && Y < 8 && !S.cells[Y * 8 + X]; });
function linesOf(cells) {
  const out = [];
  for (let k = 0; k < 8; k++) {
    const r = [], c = [];
    for (let j = 0; j < 8; j++) { r.push(k * 8 + j); c.push(j * 8 + k); }
    if (r.every(i => cells[i])) out.push(r);
    if (c.every(i => cells[i])) out.push(c);
  }
  return out;
}
function remember() { hist.push(JSON.stringify(S)); if (hist.length > 24) hist.shift(); }
function undo() {
  if (!hist.length || busy || (S.mode === 'classic' && S.undo < 1)) return;
  const u = S.undo - 1, h = S.hint; S = JSON.parse(hist.pop());
  if (S.mode === 'classic') S.undo = u; S.hint = Math.min(S.hint, h);
  over = false; drag = cur = tool = ghostHint = null; $('lost').hidden = true; tone(260); say('Coup annulé'); save(); hud(); dirty();
}
function wipe(set, ox, oy) { // efface des cases, compte les gemmes, lance l'animation
  const t = now();
  set.forEach(i => {
    const x = i % 8, y = i >> 3, c = S.cells[i], g = S.gems[i];
    if (!c) return;
    const wait = Math.hypot(x - ox, y - oy) * 32;
    fx.push({ t: t + wait, d: 260, cell: 1, x, y, c, g });
    if (!calm) for (let k = 0; k < 4; k++) fx.push({ t: t + wait + 60, d: 520, bit: 1, x: x + .5, y: y + .5, vx: (Math.random() - .5) * 5, vy: -Math.random() * 4, c });
    if (g && S.goals) S.goals[g - 1] = Math.max(0, S.goals[g - 1] - 1);
    S.cells[i] = 0; S.gems[i] = 0; if (S.pid) S.pid[i] = 0;
  });
}
function place(i, x, y) {
  const p = S.hand[i];
  if (!p || busy || over || !fitsAt(p.s, x, y)) return false;
  remember(); ghostHint = null; cur = null; say('');
  SH[p.s].cells.forEach(([a, b], k) => { const j = (y + b) * 8 + x + a; S.cells[j] = p.c; (S.pid ??= Array(64).fill(0))[j] = S.hands * 3 + i + 1; S.gems[j] = p.g[k] || 0; });
  S.hand[i] = null; S.score += SH[p.s].n;
  const L = linesOf(S.cells);
  if (L.length) {
    S.combo = Math.min(10, S.combo + 1); S.dry = 0;
    const all = new Set(L.flat()); L.flat().forEach(j => S.cells[j] = p.c);
    wipe(all, x + (SH[p.s].w - 1) / 2, y + (SH[p.s].h - 1) / 2);
    const empty = !S.cells.some(Boolean);
    const pts = (10 * L.length * (L.length + 1) / 2) * S.combo + (empty ? 300 : 0);
    S.score += pts;
    const word = empty ? 'Plateau net !' : ['', '', 'Joli !', 'Superbe !', 'Magistral !'][Math.min(4, L.length)];
    fx.push({ t: now() + 80, d: 1100, text: '+' + pts, sub: word + (S.combo > 1 ? '  combo ×' + S.combo : ''), x: Math.min(6, Math.max(2, x + SH[p.s].w / 2)), y: Math.min(7, Math.max(1.6, y + SH[p.s].h / 2)) });
    [0, 4, 7, 12].slice(0, L.length + 1).forEach((n, k) => tone(392 * 2 ** ((n + S.combo) / 12), k * .06, .22));
    buzz(L.length > 1 ? [20, 30, 40] : 25);
  } else {
    if (S.combo && ++S.dry >= 3) S.combo = 0; // un combo survit à deux poses sans ligne
    tone(170, 0, .08, 'sine', .25); buzz(8);
  }
  if (!S.hand.some(Boolean) && !won()) deal();
  save(); hud(); check(); dirty();
  return true;
}
const won = () => S.goals && S.goals.every(n => n < 1);
function check() {
  if (won()) {
    over = true;
    if (S.lvl >= P.level) P.level = S.lvl + 1;
    save();
    [0, 4, 7, 12, 16].forEach((n, k) => tone(440 * 2 ** (n / 12), .3 + k * .09, .3));
    return end('Niveau ' + S.lvl + ' réussi', 'Score : ' + fmt(S.score) + '. Toutes les gemmes sont récoltées.', 'Niveau suivant', true);
  }
  const [lo, hi] = E.bits(S.cells);
  // Fin seulement si AUCUNE pièce restante ne rentre, et si aucun bonus ne peut débloquer
  if (S.hand.some(p => p && E.canPlace(lo, hi, p.s))) return;
  if (S.goals && (S.bomb || S.zap)) return say('Plus de place : bombe ou éclair !');
  over = true;
  const rec = S.mode === 'classic' && S.score > P.best;
  if (S.mode === 'classic') P.best = Math.max(P.best, S.score);
  save(); tone(200, .1, .3); tone(150, .3, .5);
  end(rec ? 'Nouveau record !' : 'Plus de place', 'Score : ' + fmt(S.score) + (S.mode === 'classic' ? ', record : ' + fmt(P.best) : '') + '. La dernière main était jouable : tu peux revoir comment.', 'Rejouer', false);
}
function end(t, x, next, win) {
  const me = S;
  setTimeout(() => {
    if (S !== me || !over) return;
    $('lTitle').textContent = t; $('lText').textContent = x; $('lNextT').textContent = next;
    $('lSol').hidden = win; $('lUndo').hidden = win || !hist.length || (S.mode === 'classic' && S.undo < 1);
    $('lUndo').textContent = S.mode === 'classic' ? 'Annuler (reste ' + S.undo + ')' : 'Annuler le coup';
    $('lost').hidden = false; $('lNext').focus({ preventScroll: true });
  }, calm ? 0 : 700);
}
$('lNext').onclick = () => won() ? newGame('adv', S.lvl + 1) : newGame(S.mode, S.lvl);
$('lUndo').onclick = undo;
$('lSol').onclick = () => { // rejoue la solution calculée au moment du tirage
  if (busy) return;
  const st = S.start, me = S; let cells = st.cells.slice(), k = 0;
  busy = true; $('lost').hidden = true;
  replay = { cells, pid: st.pid ? st.pid.slice() : Array(64).fill(0), left: st.hand.slice(), show: null };
  const step = () => {
    if (S !== me || !busy) return;
    if (k >= st.sol.length) return setTimeout(() => { if (S === me) { busy = false; replay = null; $('lost').hidden = false; dirty(); } }, 1100);
    const m = st.sol[k++], p = st.hand[m.i];
    replay.show = { p, x: m.x, y: m.y }; replay.left[m.i] = null; say('Solution, pose ' + k + ' sur 3'); dirty();
    setTimeout(() => {
      if (S !== me || !busy) return;
      SH[p.s].cells.forEach(([a, b]) => { const j = (m.y + b) * 8 + m.x + a; cells[j] = p.c; replay.pid[j] = -m.i - 1; });
      linesOf(cells).flat().forEach(j => cells[j] = 0);
      replay.show = null; tone(300 + k * 60); dirty(); setTimeout(step, 350);
    }, 850);
  };
  dirty(); setTimeout(step, 500);
};

/* ---------- bonus ---------- */
let tool = null, ghostHint = null, replay = null;
function hint() {
  if (busy || over || S.hint < 1) return;
  const [lo, hi] = E.bits(S.cells), sol = E.solve(lo, hi, S.hand.map(p => p && p.s));
  if (!sol) return say('Ça ne passe plus : annule un coup');
  S.hint--; ghostHint = sol[0]; tone(660); save(); hud(); dirty();
}
function arm(t) { if (busy || over || !S[t]) return; tool = tool === t ? null : t; cur = null; if (tool) say(t === 'bomb' ? 'Touche le centre de l’explosion' : 'Touche la croisée ligne et colonne'); hud(); dirty(); }
function blast(x, y) {
  const set = new Set();
  for (let i = 0; i < 64; i++) { const a = i % 8, b = i >> 3; if (tool === 'bomb' ? Math.abs(a - x) < 2 && Math.abs(b - y) < 2 : a === x || b === y) if (S.cells[i]) set.add(i); }
  if (!set.size) return say('Rien à effacer ici');
  remember(); S[tool]--; tool = null; ghostHint = null; wipe(set, x, y); tone(90, 0, .35, 'sawtooth', .12); buzz(50); save(); hud(); check(); dirty();
}

/* ---------- affichage DOM ---------- */
const fmt = n => n.toLocaleString('fr-FR');
let msgT;
function say(t) { $('msg').innerHTML = ''; clearTimeout(msgT); if (!t) return; const b = document.createElement('b'); b.textContent = t; $('msg').append(b); msgT = setTimeout(() => $('msg').innerHTML = '', 2400); }
function hud() {
  const adv = !!S.goals;
  $('score').hidden = adv; $('goals').hidden = !adv;
  $('score').textContent = fmt(S.score);
  $('sub').textContent = (adv ? 'Niveau ' + S.lvl + ', ' + fmt(S.score) + ' points' : 'Record ' + fmt(Math.max(P.best, S.score))) + (S.combo > 1 ? ', combo ×' + S.combo : '');
  if (adv) $('goals').innerHTML = S.goals.map((n, k) => k < S.kinds ? `<span class="${n ? '' : 'ok'}"><svg width="24" height="24" viewBox="0 0 24 24"><path d="${GEMS[k][1]}" fill="${GEMS[k][0]}" stroke="#33142b" stroke-width="1.5"/></svg>${n || '✓'}</span>` : '').join('');
  $('nUndo').textContent = adv ? '' : 'Annuler (' + S.undo + ')';
  $('bUndo').disabled = !hist.length || (!adv && S.undo < 1);
  for (const [b, k] of [['Hint', 'hint'], ['Bomb', 'bomb'], ['Zap', 'zap']]) { $('b' + b).hidden = !adv; $('n' + b).textContent = S[k]; $('b' + b).disabled = !S[k]; $('b' + b).setAttribute('aria-pressed', tool === k); }
}
function home() {
  if (S) { if (over) { delete P.games[S.mode]; S = null; } save(); } // l'oubli d'une partie finie se range aussi
  busy = false; over = false; replay = drag = cur = tool = null; S = null; $('settings').hidden = true; $('game').inert = true; $('home').hidden = false; $('lost').hidden = true;
  $('hClassic').textContent = P.games.classic ? 'Reprendre, ' + fmt(P.games.classic.S.score) : P.best ? 'Record ' + fmt(P.best) : 'Nouvelle partie';
  $('hAdv').textContent = 'Niveau ' + (P.games.adv ? P.games.adv.S.lvl : P.level);
  mural(); prendreMaj();
}
function settings() {
  $('skins').innerHTML = Object.keys(SKINS).map(k => `<button data-k="${k}" aria-pressed="${P.set.skin === k}">${NAMES[k]}</button>`).join('');
  $('flags').innerHTML = [['sound', 'Son'], ['vibe', 'Vibration'], ['motif', 'Motifs']].filter(f => f[0] === 'vibe' ? navigator.vibrate : f[0] !== 'motif' || !azul()).map(([k, n]) => `<button data-k="${k}" aria-pressed="${!!P.set[k]}">${n}</button>`).join('');
  $('fair').textContent = 'Le tirage regarde seulement ton plateau, jamais ton score ni ton record. ' + fmt(P.hands) + (P.hands > 1 ? ' mains vérifiées' : ' main vérifiée') + ' avant de t’être données.';
  sur = false; $('bRestart').textContent = 'Recommencer';
  if ($('settings').hidden) { $('settings').hidden = false; $('game').inert = true; $('bClose').focus({ preventScroll: true }); }
}
function closeSettings() { $('settings').hidden = true; $('game').inert = false; $('bSet').focus({ preventScroll: true }); }
let sur = false; // recommencer efface la partie : deux touchers
$('skins').onclick = e => { const k = e.target.dataset.k; if (k) { P.set.skin = k; skin(); settings(); save(); } };
$('flags').onclick = e => { const k = e.target.dataset.k; if (k) { P.set[k] = !P.set[k]; skin(); settings(); save(); tone(520); } };
$('bClose').onclick = closeSettings; $('bQuit').onclick = home;
$('settings').onclick = e => { if (e.target === $('settings')) closeSettings(); };
$('bRestart').onclick = () => { if (sur) return newGame(S.mode, S.lvl); sur = true; $('bRestart').textContent = 'Effacer la partie ?'; };
$('bSet').onclick = settings; $('bHome').onclick = home; $('bUndo').onclick = undo; $('bHint').onclick = hint;
$('bBomb').onclick = () => arm('bomb'); $('bZap').onclick = () => arm('zap');
$('goClassic').onclick = () => open('classic'); $('goAdv').onclick = () => open('adv');

/* ---------- dessin ---------- */
const now = () => performance.now();
let C = 40, W = 0, H = 0, TY = 0, dpr = 1, fx = [], drag = null, cur = null, born = 0, raf = 0, sprites = {};
function skin() { document.documentElement.dataset.skin = P.set.skin; document.querySelector('meta[name=theme-color]').content = { faience: '#f3ab93', nuit: '#1c1030', lagon: '#0a767b', bestioles: '#ffd02e', azulejos: '#e9edf2' }[P.set.skin]; sprites = {}; dirty(); marquer(); if (!$('home').hidden) mural(); }
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))).join() + ')'; }
function tile(size, c) { // un carreau émaillé, mis en cache
  if (azul()) return azulejo(size, c);
  const px = Math.max(4, Math.round(size * dpr)), key = px + '.' + c;
  if (sprites[key]) return sprites[key];
  const o = document.createElement('canvas'); o.width = o.height = px;
  const g = o.getContext('2d'), col = SKINS[P.set.skin][c]; g.scale(px / 100, px / 100);
  const box = (x, y, w, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, w, r); g.fill(); };
  box(3, 3, 94, 17, shade(col, -.42)); g.fillStyle = shade(col, -.12); g.beginPath(); g.roundRect(3, 3, 94, 87, 17); g.fill();
  const gr = g.createLinearGradient(0, 5, 0, 88); gr.addColorStop(0, shade(col, .2)); gr.addColorStop(1, col);
  g.fillStyle = gr; g.beginPath(); g.roundRect(7, 6, 86, 79, 14); g.fill();
  if (P.set.motif) { // un motif par couleur : lisible aussi sans distinguer les teintes
    g.save(); g.translate(50, 46); g.fillStyle = g.strokeStyle = c === 5 ? '#c4622f' : shade(col, c === 2 ? -.38 : .62); g.lineWidth = 6; g.globalAlpha = .8;
    const ring = (n, f) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i * 2 * Math.PI / n); f(); g.restore(); } };
    const oval = (y, a, b) => { g.beginPath(); g.ellipse(0, y, a, b, 0, 0, 7); g.fill(); };
    if (c === 1) ring(4, () => oval(-15, 7, 13));
    if (c === 2) { oval(0, 9, 9); ring(8, () => g.fillRect(-2.500, -27, 5, 12)); }
    if (c === 3) { g.beginPath(); g.moveTo(0, -26); g.lineTo(26, 0); g.lineTo(0, 26); g.lineTo(-26, 0); g.closePath(); g.stroke(); oval(0, 7, 7); }
    if (c === 4) for (const y of [-14, 2, 18]) { g.beginPath(); g.moveTo(-26, y); g.quadraticCurveTo(-13, y - 14, 0, y); g.quadraticCurveTo(13, y + 14, 26, y); g.stroke(); }
    if (c === 5) { g.beginPath(); g.arc(0, 0, 21, 0, 7); g.stroke(); ring(4, () => { g.rotate(Math.PI / 4); g.fillRect(-3, -14, 6, 28); }); }
    if (c === 6) ring(4, () => { g.beginPath(); g.moveTo(0, -4); g.lineTo(-11, -26); g.lineTo(11, -26); g.closePath(); g.fill(); });
    g.restore();
  }
  g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.roundRect(15, 11, 34, 6, 3); g.fill();
  return sprites[key] = o;
}
function gem(g, k, x, y, s) {
  g.save(); g.translate(x + s * .16, y + s * .13); g.scale(s * .68 / 24, s * .68 / 24);
  g.fillStyle = GEMS[k - 1][0]; g.strokeStyle = '#33142b'; g.lineWidth = 2.2; g.lineJoin = 'round'; g.stroke(GP[k - 1]); g.fill(GP[k - 1]);
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(9.500, 9.500, 1.800, 0, 7); g.fill(); g.restore();
}
function piece(p, x, y, s, humeur) {
  if (best()) bestiole(ctx, SH[p.s].cells, x, y, s, p.c, { humeur, gemme: q => p.g && p.g[SH[p.s].cells.findIndex(([a, b]) => a === q[0] && b === q[1])] });
  SH[p.s].cells.forEach(([a, b], k) => { if (!best()) ctx.drawImage(tile(s, p.c), x + a * s, y + b * s, s, s); if (p.g && p.g[k]) gem(ctx, p.g[k], x + a * s, y + b * s, s); });
}
const slot = i => ({ x: W * (i + .5) / 3, y: TY + C * 1.35 });
function layout() {
  const r = $('stage').getBoundingClientRect(); if (!r.width || !r.height) return;
  C = Math.floor(Math.min((r.width - 12) / 8, (r.height - 14) / 11.2)); C = Math.max(20, C);
  W = C * 8 + 12; H = C * 11.2 + 14; TY = C * 8 + 18; dpr = Math.min(3, self.devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; sprites = {}; dirty();
}
function dirty() { if (!raf) raf = requestAnimationFrame(draw); }
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function target() { // où la pièce tenue va se poser
  if (drag && drag.on) return drag.at ? { p: S.hand[drag.i], ...drag.at, ok: true } : null;
  if (cur && S.hand[cur.i]) return { p: S.hand[cur.i], x: cur.x, y: cur.y, ok: fitsAt(S.hand[cur.i].s, cur.x, cur.y) };
  if (ghostHint && S.hand[ghostHint.i]) return { p: S.hand[ghostHint.i], x: ghostHint.x, y: ghostHint.y, ok: true, hint: true };
}
/* ---------- deux thèmes dessinés ----------
   Bestioles : une pièce = UNE bestiole (S.pid) ; coupée par une ligne, elle devient deux petites.
   Azulejos : quarts de motif aux coins, la rosace naît quand les carreaux se touchent. */
const best = () => P.set.skin === 'bestioles', azul = () => P.set.skin === 'azulejos';
/* ---------- azulejos : dessin sur 100 x 100, centre en 0,0 ---------- */
const AZ = { b: '#1f47a8', m: '#7ba0de', n: '#16306e', w: '#f8f6ee', o: '#e9a91c', r: '#a8412c' };
function azulejo(size, c) {
  const px = Math.max(4, Math.round(size * dpr)), key = 'az' + px + '.' + c;
  if (sprites[key]) return sprites[key];
  const o = document.createElement('canvas'); o.width = o.height = px;
  const g = o.getContext('2d'); g.scale(px / 100, px / 100);
  g.beginPath(); g.roundRect(1.5, 1.5, 97, 97, 3); g.clip(); g.translate(50, 50);
  const plein = f => { g.fillStyle = f; g.fillRect(-50, -50, 100, 100); };
  const quatre = f => { for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); f(); g.restore(); } };
  const rond = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const anneau = (x, y, r, l, f) => { g.strokeStyle = f; g.lineWidth = l; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
  // une feuille qui part de (0,0) vers le haut, longue de l
  const feuille = (l, e, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-e, -l * .35, -e, -l * .7, 0, -l); g.bezierCurveTo(e, -l * .7, e, -l * .35, 0, 0); g.fill(); };
  const coin = f => quatre(() => { g.translate(-50, -50); g.rotate(Math.PI * .75); f(); }); // l'axe « haut » vise le centre
  const eventail = (n, l, e, f) => { for (let k = 0; k < n; k++) { g.save(); g.rotate((k - (n - 1) / 2) * (Math.PI / 2) / n); feuille(l, e, f); g.restore(); } };
  // une volute d'acanthe : tige qui s'enroule, feuilles au dos ; m = miroir
  const volute = (m, f, l) => { g.save(); g.scale(m, 1); g.strokeStyle = g.fillStyle = f; g.lineCap = 'round'; g.lineWidth = l;
    g.beginPath(); g.moveTo(0, -6); g.bezierCurveTo(4, -26, 22, -36, 30, -24); g.bezierCurveTo(35, -14, 22, -8, 19, -17); g.stroke(); rond(20, -18, l * .75, f);
    for (const [x, y, t, k] of [[8, -25, .1, 13], [17, -32, .55, 12], [5, -15, -.5, 9]]) { g.save(); g.translate(x, y); g.rotate(t); feuille(k, 4, f); g.restore(); } g.restore(); };
  if (c === 1) { // quatre grands pétales dans un cercle, feuilles d'angle
    plein(AZ.w); quatre(() => { feuille(37, 15, AZ.b); g.translate(0, -12); feuille(16, 5, AZ.w); });
    quatre(() => { g.rotate(Math.PI / 4); feuille(28, 5, AZ.m); rond(0, -31, 3.5, AZ.b); });
    coin(() => { eventail(3, 24, 6, AZ.b); }); anneau(0, 0, 43, 4, AZ.b); rond(0, 0, 6, AZ.w); rond(0, 0, 3.5, AZ.b); }
  if (c === 2) { // fleur jaune, volutes marine : bleu et jaune
    plein(AZ.w); quatre(() => { g.rotate(Math.PI / 4); g.translate(0, -8); volute(1, AZ.n, 4.5); volute(-1, AZ.n, 4.5); });
    quatre(() => { feuille(40, 11, AZ.n); feuille(36, 8, AZ.o); feuille(26, 1.6, AZ.r); g.rotate(Math.PI / 4); feuille(23, 8, AZ.n); feuille(20, 5.5, AZ.o); });
    rond(0, 0, 7, AZ.n); coin(() => { eventail(3, 22, 6, AZ.o); rond(0, 0, 8, AZ.n); }); }
  if (c === 3) { // le négatif : blanc sur cobalt, ronds entrelacés
    plein(AZ.b); quatre(() => { anneau(-50, -50, 42, 5, AZ.w); anneau(-50, -50, 31, 2.5, AZ.m); });
    quatre(() => { feuille(42, 9, AZ.w); feuille(30, 3, AZ.b); g.rotate(Math.PI / 4); feuille(14, 5, AZ.m); }); rond(0, 0, 6, AZ.b); rond(0, 0, 3.5, AZ.w);
    coin(() => { eventail(3, 24, 5, AZ.w); }); }
  if (c === 4) { // médaillon à huit pans sur bleu délavé
    plein('#c9d8f0'); const pan = (r, f) => { g.fillStyle = f; g.beginPath(); for (let k = 0; k < 8; k++) g.lineTo(r * Math.sin((k + .5) * Math.PI / 4), r * Math.cos((k + .5) * Math.PI / 4)); g.fill(); };
    pan(49, AZ.b); pan(44, AZ.w); pan(39, AZ.m); pan(36, AZ.w); quatre(() => { feuille(33, 9, AZ.b); g.translate(0, -13); feuille(14, 3.5, AZ.w); });
    quatre(() => { g.rotate(Math.PI / 4); feuille(29, 7, AZ.m); feuille(20, 2.5, AZ.b); }); rond(0, 0, 5, AZ.w); coin(() => { feuille(22, 9, AZ.b); rond(0, 0, 9, AZ.b); }); }
  if (c === 5) { // « Lisboa » : rosace dentée brique, anneau ocre et bleu qui passe d'un carreau à l'autre
    plein('#f4ead6'); quatre(() => { anneau(-50, -50, 28, 11, AZ.n); anneau(-50, -50, 28, 5, AZ.o); }); coin(() => { eventail(3, 20, 5, AZ.r); rond(0, 0, 7, AZ.b); });
    for (let k = 0; k < 16; k++) { g.save(); g.rotate(k * Math.PI / 8); g.translate(0, -17); feuille(15, 4.5, AZ.r); g.restore(); }
    rond(0, 0, 21, AZ.r); rond(0, 0, 17, '#f4ead6'); quatre(() => { feuille(16, 5, AZ.b); g.rotate(Math.PI / 4); feuille(14, 4, AZ.o); }); rond(0, 0, 4, AZ.r); }
  if (c === 6) { // grandes arabesques d'acanthe, deux bleus : la rosace naît dans l'angle
    plein(AZ.w); coin(() => { g.scale(1.25, 1.25); volute(1, AZ.b, 5); volute(-1, AZ.b, 5); feuille(46, 7, AZ.m); feuille(38, 2.5, AZ.b); rond(0, 0, 9, AZ.b); });
    quatre(() => { feuille(13, 5, AZ.b); }); rond(0, 0, 3, AZ.o); }
  // émail : lumière en haut à gauche, bord cuit plus sombre
  const l = g.createLinearGradient(-50, -50, 50, 50); l.addColorStop(0, 'rgba(255,255,255,.34)'); l.addColorStop(.4, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(20,20,60,.16)');
  g.fillStyle = l; g.fillRect(-50, -50, 100, 100); g.strokeStyle = 'rgba(30,25,50,.45)'; g.lineWidth = 4; g.strokeRect(-49, -49, 98, 98);
  return sprites[key] = o;
}

/* ---------- bestioles ---------- */
const ENCRE = '#1a2050', PEAU = [null, '#ff5a4e', '#ff9d1f', '#46b8ff', '#8bd93a', '#fff0d2', '#ff8ccb'];
function amas(liste) { // sépare une liste [x,y,…] en morceaux d'un seul tenant
  const reste = new Map(liste.map(p => [p[0] + ',' + p[1], p])), out = [];
  while (reste.size) { const [k, p] = reste.entries().next().value; reste.delete(k); const m = [p];
    for (let i = 0; i < m.length; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (m[i][0] + a) + ',' + (m[i][1] + b); if (reste.has(q)) { m.push(reste.get(q)); reste.delete(q); } }
    out.push(m); }
  return out;
}
function bestiole(g, liste, X, Y, s, c, o = {}) { // o : humeur 'peur' | 'dodo', vers {x,y}, libre(cellule)
  const a = new Set(liste.map(p => p[0] + ',' + p[1])), la = (x, y) => a.has(x + ',' + y), col = PEAU[c];
  const forme = (h, b, l, f) => { g.fillStyle = f; g.beginPath();
    for (const [x, y] of liste) { const px = X + x * s, py = Y + y * s, d = la(x + 1, y), e = la(x, y + 1), t = la(x, y - 1);
      g.roundRect(px + l, py + h, s - 2 * l, s - h - b, s * .3);
      if (d) g.rect(px + s / 2, py + h, s, s - h - b);
      if (e) g.rect(px + l, py + s / 2, s - 2 * l, s);
      if (d && e && la(x + 1, y + 1)) g.rect(px + s / 2, py + s / 2, s, s); }
    g.fill('nonzero'); };
  const haut = liste.filter(([x, y]) => !la(x, y - 1)), k = s * .05;
  // cornes, oreilles, antennes : une par sorte, lisible sans la couleur
  const deco = (e, f) => { g.fillStyle = g.strokeStyle = f; for (const [x, y] of haut) { const cx = X + (x + .5) * s, cy = Y + (y + .1) * s;
    const tri = (dx, w, h) => { g.beginPath(); g.moveTo(cx + dx - w - e, cy + s * .12); g.lineTo(cx + dx * 1.25, cy - h - e * 1.5); g.lineTo(cx + dx + w + e, cy + s * .12); g.fill(); };
    if (c === 1) { tri(-s * .24, s * .09, s * .08); tri(s * .24, s * .09, s * .08); }
    if (c === 2) for (const d of [-.22, 0, .22]) tri(d * s, s * .1, s * .05);
    if (c === 4) for (const d of [-1, 1]) { g.lineWidth = s * .05 + 2 * e; g.beginPath(); g.moveTo(cx + d * s * .12, cy + s * .1); g.lineTo(cx + d * s * .2, cy - s * .02); g.stroke(); g.beginPath(); g.arc(cx + d * s * .2, cy - s * .03, s * .055 + e, 0, 7); g.fill(); }
    if (c === 6) for (const d of [-1, 1]) { g.beginPath(); g.ellipse(cx + d * s * .22, cy + s * .03, s * .11 + e, s * .12 + e, 0, 0, 7); g.fill(); } } };
  deco(k, ENCRE); forme(s * .03, s * .02, s * .03, ENCRE); forme(s * .08, s * .07, s * .08, shade(col, -.24)); deco(0, c === 1 ? '#fff0d2' : col); forme(s * .08, s * .16, s * .08, col);
  // taches et reflet
  for (const [x, y] of liste) { const px = X + x * s, py = Y + y * s;
    g.fillStyle = shade(col, -.13); if (P.set.motif) { if (c === 3 || c === 6) for (const [u, v, r] of [[.24, .7, .06], [.76, .34, .075]]) { g.beginPath(); g.arc(px + u * s, py + v * s, r * s, 0, 7); g.fill(); } if (c === 5 || c === 2) for (const v of [.3, .62]) { g.beginPath(); g.roundRect(px + .72 * s, py + v * s, .16 * s, .07 * s, .035 * s); g.fill(); } }
    if (!la(x, y - 1)) { g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.roundRect(px + .2 * s, py + .13 * s, .24 * s, .07 * s, .035 * s); g.fill(); } }
  // visage : sur la case la plus centrale, de préférence sans gemme
  const mx = liste.reduce((t, p) => t + p[0], 0) / liste.length, my = liste.reduce((t, p) => t + p[1], 0) / liste.length;
  const v = liste.slice().sort((p, q) => (o.gemme?.(p) ? 9 : 0) - (o.gemme?.(q) ? 9 : 0) + Math.hypot(p[0] - mx, p[1] - my) - Math.hypot(q[0] - mx, q[1] - my))[0].slice();
  const plein = [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]].every(([i, j]) => la(Math.floor(mx + .5 + i), Math.floor(my + .5 + j))) && !liste.some(p => o.gemme?.(p));
  if (plein) { v[0] = mx; v[1] = my; }
  const cx = X + (v[0] + .5) * s, cy = Y + (v[1] + .47) * s, z = s * (liste.length > 3 ? 1.12 : liste.length > 1 ? 1 : .88);
  let dx = 0, dy = .4; if (o.vers) { const d = Math.hypot(o.vers.x - cx, o.vers.y - cy) || 1; dx = (o.vers.x - cx) / d; dy = (o.vers.y - cy) / d; }
  const oeil = (x, r) => { g.fillStyle = ENCRE; g.strokeStyle = ENCRE;
    if (o.humeur === 'dodo') { g.lineWidth = z * .055; g.lineCap = 'round'; g.beginPath(); g.arc(cx + x * z, cy - .06 * z, r * z * .8, .3, 2.84); g.stroke(); return; }
    g.beginPath(); g.arc(cx + x * z, cy - .06 * z, (r + .035) * z, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + x * z, cy - .06 * z, r * z, 0, 7); g.fill();
    const q = o.humeur === 'peur' ? .32 : .52; g.fillStyle = ENCRE; g.beginPath(); g.arc(cx + (x + dx * r * .42) * z, cy + (-.06 + dy * r * .42) * z, r * q * z, 0, 7); g.fill(); };
  if (c === 2 || c === 5) oeil(0, .2); else if (c === 3) { oeil(-.24, .105); oeil(.24, .105); oeil(0, .13); } else { oeil(-.16, .135); oeil(.16, .135); }
  g.fillStyle = g.strokeStyle = ENCRE; g.lineWidth = z * .05; g.lineCap = 'round'; const by = cy + .23 * z;
  if (o.humeur === 'peur') { g.beginPath(); g.ellipse(cx, by + .03 * z, .07 * z, .085 * z, 0, 0, 7); g.fill(); }
  else if (o.humeur === 'dodo') { g.beginPath(); g.moveTo(cx - .06 * z, by); g.lineTo(cx + .06 * z, by); g.stroke(); }
  else { g.beginPath(); g.moveTo(cx - .13 * z, by - .02 * z); g.quadraticCurveTo(cx, by + .14 * z, cx + .13 * z, by - .02 * z); g.closePath(); g.fill();
    if (c === 1 || c === 4) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx - .07 * z, by - .015 * z); g.lineTo(cx - .015 * z, by - .015 * z); g.lineTo(cx - .043 * z, by + .045 * z); g.fill(); } }
}
function peuple(cells, lit, vers) { // toutes les bestioles du plateau
  const par = {}; for (let i = 0; i < 64; i++) if (cells[i]) { const n = (replay || S).pid?.[i], id = n ? 'p' + n : 'i' + i; (par[id] ??= []).push([i % 8, i >> 3]); }
  for (const l of Object.values(par)) for (const m of amas(l)) bestiole(ctx, m, 6, 6, C, cells[m[0][1] * 8 + m[0][0]], { vers, humeur: m.some(([x, y]) => lit.has(y * 8 + x)) ? 'peur' : '', gemme: ([x, y]) => !replay && S.gems[y * 8 + x] });
}
/* ---------- grande image de l'accueil ---------- */
function fresque(g, L, H) {
  if (best()) {
    g.fillStyle = '#26357c'; g.fillRect(0, 0, L, H);
    const z = L / 8, n = Math.ceil(H / z), plan = ['......cc', '..a...cc', 'aaa.e...', 'bb..e.dd', 'bbf.e.dd', 'bbfff.dd', 'ggghhhh.', 'g.iikkkk', 'jjiillmm', 'jjjnnlmm', 'oooonllm', 'oo..nl.m'];
    const teinte = { a: 1, b: 4, c: 5, d: 3, e: 2, f: 6, g: 2, h: 1, i: 5, j: 3, k: 4, l: 1, m: 6, n: 2, o: 5 };
    g.fillStyle = '#31429a'; for (let y = 0; y < n + 1; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.roundRect(x * z + 2, H - (y + 1) * z + 2, z - 4, z - 4, z * .24); g.fill(); }
    const coupe = n < plan.length ? plan[n] : '', vu = plan.slice(0, n), y0 = H - vu.length * z, par = {};
    vu.forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') (par[k] ??= []).push([x, y]); }));
    const haut = -y0 / z; for (const k in par) if (par[k].some(q => q[1] < haut) || coupe.includes(k)) delete par[k];
    for (const [k, l] of Object.entries(par)) for (const m of amas(l)) bestiole(g, m, 0, y0, z, teinte[k], { vers: { x: L / 2, y: H + 60 }, humeur: k === 'd' ? 'dodo' : '' });
  } else {
    const n = 8, z = L / n, r = Math.ceil(H / z); g.fillStyle = '#b3a188'; g.fillRect(0, 0, L, H);
    const A = [6, 1, 2, 4, 5, 6, 3, 1, 2, 4, 6, 5];
    for (let y = 0; y < r; y++) for (let x = 0; x < n; x++) {
      const by = Math.floor((r - 1 - y) / 2), bx = x >> 1, c = A[(bx + by * 5) % 12], manque = [[0, 2], [0, 3], [1, 3], [0, 6], [2, 0]].some(q => q[0] === r - 1 - y && q[1] === x);
      if (manque) { g.fillStyle = '#bfae95'; g.fillRect(x * z + 1, y * z + 1, z - 2, z - 2); g.strokeStyle = 'rgba(255,245,225,.25)'; g.lineWidth = 2; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(x * z + 5, y * z + k * z / 5); g.lineTo(x * z + z - 5, y * z + k * z / 5); g.stroke(); } }
      else g.drawImage(azulejo(z, c), x * z, y * z, z, z);
    }
    g.save(); g.translate(2.7 * z, H - .55 * z); g.rotate(-.28); g.shadowColor = 'rgba(30,20,10,.5)'; g.shadowBlur = 10 * dpr; g.shadowOffsetY = 5 * dpr; g.drawImage(azulejo(z * 1.1, 2), -z * .55, -z * .55, z * 1.1, z * 1.1); g.restore();
  }
}
function draw() {
  raf = 0; if (!S) return;
  const t = now(), O = 6; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = css('--board'); ctx.beginPath(); ctx.roundRect(0, 0, W, C * 8 + 12, best() ? 18 : azul() ? 3 : 14); ctx.fill();
  if (azul()) { ctx.fillStyle = '#a39279'; ctx.fillRect(5, 5, W - 10, C * 8 + 2); ctx.strokeStyle = '#e9a91c'; ctx.lineWidth = 1.5; ctx.strokeRect(2.6, 2.6, W - 5.2, C * 8 + 6.8); }
  if (best() || azul()) { // la réserve a son socle
    ctx.fillStyle = best() ? '#f5b800' : '#fbf9f1'; ctx.beginPath(); ctx.roundRect(1, TY - 1, W - 2, C * 2.75, best() ? 18 : 3); ctx.fill();
    if (azul()) { ctx.strokeStyle = '#1d3f94'; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  const cells = replay ? replay.cells : S.cells, hand = replay ? replay.left : S.hand;
  const tg = replay ? replay.show && { ...replay.show, ok: true } : target();
  const will = new Set(); let lit = [];
  if (tg && tg.ok) {
    const c2 = cells.slice(); SH[tg.p.s].cells.forEach(([a, b]) => { const j = (tg.y + b) * 8 + tg.x + a; will.add(j); c2[j] = tg.p.c; });
    lit = new Set(linesOf(c2).flat());
  } else lit = new Set();
  for (let i = 0; i < 64; i++) {
    const x = O + i % 8 * C, y = O + (i >> 3) * C, c = cells[i];
    ctx.fillStyle = SKINS[P.set.skin][0]; ctx.beginPath(); ctx.roundRect(x + 1.5, y + 1.5, C - 3, C - 3, C * (best() ? .24 : azul() ? .03 : .16)); ctx.fill();
    if (c && !best()) { ctx.drawImage(tile(C, lit.has(i) ? tg.p.c : c), x, y, C, C); if (!replay && S.gems[i]) gem(ctx, S.gems[i], x, y, C); }
    if (will.has(i) && !best()) { ctx.globalAlpha = tg.hint || replay ? .85 : .5; ctx.drawImage(tile(C, tg.p.c), x, y, C, C); ctx.globalAlpha = 1; }
    if (lit.has(i) && !best()) { ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.roundRect(x + 2, y + 2, C - 4, C - 4, C * .16); ctx.fill(); }
  }
  if (best()) {
    const vers = drag && drag.on ? { x: drag.px + SH[S.hand[drag.i].s].w * C / 2, y: drag.py } : tg ? { x: O + (tg.x + 1) * C, y: O + (tg.y + 1) * C } : null;
    if (tg && tg.ok) lit.forEach(i => { ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.roundRect(O + i % 8 * C + 1, O + (i >> 3) * C + 1, C - 2, C - 2, C * .24); ctx.fill(); });
    peuple(cells, lit, vers);
    if (tg && tg.ok) { ctx.globalAlpha = tg.hint || replay ? .85 : .5; bestiole(ctx, SH[tg.p.s].cells, O + tg.x * C, O + tg.y * C, C, tg.p.c); ctx.globalAlpha = 1; }
    if (!replay) S.gems.forEach((g, i) => g && gem(ctx, g, O + i % 8 * C, O + (i >> 3) * C, C));
  }
  if (tg && !tg.ok) { ctx.globalAlpha = .45; piece(tg.p, O + tg.x * C, O + tg.y * C, C); ctx.globalAlpha = 1; }
  if (cur && tg) { ctx.strokeStyle = tg.ok ? '#fff' : '#ff5d5d'; ctx.lineWidth = 3; ctx.strokeRect(O + tg.x * C, O + tg.y * C, SH[tg.p.s].w * C, SH[tg.p.s].h * C); }
  if (tool) { ctx.strokeStyle = css('--act'); ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(2, 2, W - 4, C * 8 + 8, 13); ctx.stroke(); }
  // réserve
  const [lo, hi] = E.bits(cells), grow = calm ? 1 : Math.min(1, (t - born) / 220), s = C * .5 * (.6 + .4 * grow);
  hand.forEach((p, i) => {
    if (!p || (drag && drag.on && drag.i === i)) return;
    const q = slot(i), dead = !E.canPlace(lo, hi, p.s);
    if (cur && cur.i === i) { ctx.fillStyle = css('--ink'); ctx.globalAlpha = .18; ctx.beginPath(); ctx.roundRect(W * i / 3 + 4, TY, W / 3 - 8, C * 2.7, 14); ctx.fill(); }
    ctx.globalAlpha = dead ? .35 : 1; piece(p, q.x - SH[p.s].w * s / 2, q.y - SH[p.s].h * s / 2, s, dead ? 'dodo' : ''); ctx.globalAlpha = 1;
  });
  // effets
  let more = grow < 1;
  fx = fx.filter(f => t < f.t + f.d);
  for (const f of fx) {
    more = true; const k = Math.max(0, (t - f.t) / f.d);
    if (f.cell) { const z = C * (1 - k * k) * (1 + .15 * Math.sin(k * 3)); ctx.globalAlpha = 1 - k * .5; const x = O + (f.x + .5) * C - z / 2, y = O + (f.y + .5) * C - z / 2; if (best()) bestiole(ctx, [[0, 0]], x, y, z, f.c, { humeur: 'peur' }); else ctx.drawImage(tile(C, f.c), x, y, z, z); if (f.g) gem(ctx, f.g, x, y, z); }
    else if (f.bit) { if (t < f.t) continue; ctx.globalAlpha = 1 - k; ctx.fillStyle = SKINS[P.set.skin][f.c]; const z = C * .16 * (1 - k * .5), u = k * f.d / 1000; ctx.fillRect(O + (f.x + f.vx * u) * C, O + (f.y + f.vy * u + 9 * u * u) * C, z, z); }
    else { ctx.globalAlpha = Math.min(1, (1 - k) * 2.5); ctx.textAlign = 'center'; ctx.lineJoin = 'round'; const y = O + (f.y - k * .7) * C;
      for (const [txt, z, dy] of [[f.text, .95, 0], [f.sub.trim(), .46, .62]]) { ctx.font = C * z + 'px ' + css('--titre'); ctx.strokeStyle = '#33142b'; ctx.lineWidth = C * .16; ctx.strokeText(txt, O + f.x * C, y + dy * C); ctx.fillStyle = '#fff'; ctx.fillText(txt, O + f.x * C, y + dy * C); } }
    ctx.globalAlpha = 1;
  }
  if (drag && drag.on) { const p = S.hand[drag.i]; ctx.globalAlpha = .96; piece(p, drag.px, drag.py, C); ctx.globalAlpha = 1; }
  if (more) dirty();
}
function mural() {
  const m = $('mural'), r = m.getBoundingClientRect(); if (!r.width) return;
  dpr = Math.min(3, self.devicePixelRatio || 1); m.width = r.width * dpr; m.height = r.height * dpr;
  const g = m.getContext('2d'); g.scale(dpr, dpr);
  if (best() || azul()) return fresque(g, r.width, r.height);
  const n = Math.max(8, Math.round(r.width / 62)), z = r.width / n, rows = Math.ceil(r.height / z);
  g.fillStyle = css('--board'); g.fillRect(0, 0, r.width, r.height);
  // Mur de faïence qui se termine en escalier, trois carreaux se décrochent
  for (let y = 0; y < rows; y++) for (let x = 0; x < n; x++) {
    const X = Math.abs(x - (n - 1) / 2), c = 1 + ((Math.floor(X) * 2 + y * 3 + (Math.floor(X) * y) % 4) % 6), edge = rows - 1.6 - (Math.sin(x * 2.1) + 1) * .9;
    g.fillStyle = SKINS[P.set.skin][0]; g.beginPath(); g.roundRect(x * z + 2, y * z + 2, z - 4, z - 4, z * .16); g.fill();
    if (y < edge) g.drawImage(tile(z, c), x * z, y * z, z, z);
  }
  [[.22, .8, 1, -.3], [.55, .86, 2, .25], [.8, .78, 3, .5]].forEach(([x, y, c, a]) => { g.save(); g.translate(x * r.width, y * r.height); g.rotate(a); g.drawImage(tile(z * 1.15, c), -z * .57, -z * .57, z * 1.15, z * 1.15); g.restore(); });
}

/* Le décor se choisit dès l'accueil, sur un échantillon. Créé ici et pas dans la page :
   Pages peut servir l'ancienne page avec ce script. */
const decors = document.createElement('div'); decors.id = 'decors'; decors.setAttribute('role', 'group'); decors.setAttribute('aria-label', 'Décor');
function echantillons() {
  const garde = P.set.skin; dpr = Math.min(3, self.devicePixelRatio || 1);
  for (const k of Object.keys(SKINS)) {
    const b = document.createElement('button'), o = document.createElement('canvas'), g = o.getContext('2d');
    b.dataset.k = k; b.setAttribute('aria-label', NAMES[k]); o.width = o.height = 40 * dpr; g.scale(dpr, dpr);
    P.set.skin = k; sprites = {}; if (best()) bestiole(g, [[0, 0]], 1, 2, 38, 4); else if (azul()) g.drawImage(tile(40, 2), 0, 0, 40, 40);
    else { // l'émail du décor sur SON fond : trois carreaux rouges ne se distinguaient pas
      g.fillStyle = { faience: '#f8e6d2', nuit: '#21123a', lagon: '#063c45' }[k]; g.beginPath(); g.roundRect(0, 0, 40, 40, 9); g.fill();
      g.drawImage(tile(30, { faience: 1, nuit: 6, lagon: 4 }[k]), 5, 5, 30, 30);
    }
    b.append(o); b.onclick = () => { P.set.skin = k; skin(); save(); }; decors.append(b);
  }
  P.set.skin = garde; sprites = {}; $('goAdv').after(decors);
}
function marquer() { for (const b of decors.children) b.setAttribute('aria-pressed', b.dataset.k === P.set.skin); }

/* ---------- gestes ---------- */
const at = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
cv.addEventListener('pointerdown', e => {
  if (!S || busy || over || drag) return;
  const q = at(e);
  if (q.y >= TY - 4) {
    const i = Math.min(2, Math.max(0, Math.floor(q.x / (W / 3)))); if (!S.hand[i]) return;
    tool = null; drag = { i, id: e.pointerId, sx: q.x, sy: q.y, on: false }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} hud(); return;
  }
  const x = Math.min(7, Math.max(0, Math.floor((q.x - 6) / C))), y = Math.min(7, Math.max(0, Math.floor((q.y - 6) / C)));
  if (tool) return blast(x, y);
  if (cur && S.hand[cur.i]) { // toucher : viser, puis toucher la pièce visée pour poser
    const s = SH[S.hand[cur.i].s];
    if (x >= cur.x && x < cur.x + s.w && y >= cur.y && y < cur.y + s.h && fitsAt(S.hand[cur.i].s, cur.x, cur.y)) return place(cur.i, cur.x, cur.y);
    cur.x = Math.min(8 - s.w, Math.max(0, x - (s.w >> 1))); cur.y = Math.min(8 - s.h, Math.max(0, y - (s.h >> 1))); dirty();
  }
});
cv.addEventListener('pointermove', e => {
  if (!S || !drag || e.pointerId !== drag.id) return;
  const q = at(e), s = SH[S.hand[drag.i].s];
  if (!drag.on) { if (Math.hypot(q.x - drag.sx, q.y - drag.sy) < 8) return; drag.on = true; cur = null; ghostHint = null; }
  // Au doigt, la pièce flotte ENTIÈRE au-dessus de lui et va un peu plus vite : centrée, il cachait les grandes
  const souris = e.pointerType === 'mouse', dx = q.x - drag.sx, dy = q.y - drag.sy;
  drag.px = drag.sx + dx * (souris ? 1 : 1.1) - s.w * C / 2;
  drag.py = drag.sy + (souris ? dy - s.h * C / 2 : dy * 1.25 - (s.h + .6) * C);
  // Doigt resté dans la réserve : relâcher repose la pièce, sans jouer un coup involontaire
  if (!souris && dy > -.3 * C) { drag.at = null; return dirty(); }
  const fx0 = (drag.px - 6) / C, fy0 = (drag.py - 6) / C; let b = null; // aimant : la case libre la plus proche
  for (let y = Math.floor(fy0); y <= Math.floor(fy0) + 1; y++) for (let x = Math.floor(fx0); x <= Math.floor(fx0) + 1; x++) {
    const d = Math.hypot(x - fx0, y - fy0); if (d < .85 && (!b || d < b.d) && fitsAt(S.hand[drag.i].s, x, y)) b = { x, y, d };
  }
  drag.at = b; dirty();
});
function drop(e, cancel) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  if (d.on) { if (!cancel && d.at) place(d.i, d.at.x, d.at.y); }
  else if (!cancel) choose(d.i); // un simple toucher sélectionne, il ne pose jamais
  dirty();
}
cv.addEventListener('pointerup', e => drop(e)); cv.addEventListener('pointercancel', e => drop(e, true));
function choose(i) {
  if (!S.hand[i]) return;
  if (cur && cur.i === i) { cur = null; return dirty(); }
  const s = SH[S.hand[i].s]; cur = { i, x: (8 - s.w) >> 1, y: (8 - s.h) >> 1 }; ghostHint = null; say('Vise, puis retouche pour poser'); dirty();
}
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('settings').hidden) closeSettings(); cur = tool = null; if (S) { hud(); dirty(); } return; }
  if (!S || busy || over || !$('settings').hidden || !$('home').hidden || e.ctrlKey || e.metaKey) return;
  if ('123'.includes(e.key)) return choose(+e.key - 1);
  if (e.key.toLowerCase() === 'u') return undo();
  if (!cur || !S.hand[cur.i]) return;
  const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], s = SH[S.hand[cur.i].s];
  if (m) { cur.x = Math.min(8 - s.w, Math.max(0, cur.x + m[0])); cur.y = Math.min(8 - s.h, Math.max(0, cur.y + m[1])); e.preventDefault(); dirty(); }
  else if ((e.key === 'Enter' || e.key === ' ') && e.target.tagName !== 'BUTTON') { e.preventDefault(); place(cur.i, cur.x, cur.y); }
});

/* ---------- démarrage ---------- */
new ResizeObserver(() => { layout(); if (!$('home').hidden) mural(); }).observe($('stage'));
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

/* Le geste retour d'Android : pendant une partie il ouvre les réglages (la pause),
   un second les referme ; partie finie, il ramène à l'accueil. À l'accueil, il quitte
   d'un coup. Deux entrées d'historique posées sur un TOUCHER, jamais dans `popstate`. */
{
  const niveau = () => (history.state && history.state.garde) || 0;
  let dernier = niveau();
  const poser = () => { if (!S) return; while (niveau() < 2) history.pushState({ garde: niveau() + 1 }, ''); dernier = 2; };
  addEventListener('pointerdown', poser, true); addEventListener('keydown', poser, true);
  addEventListener('click', poser); // le toucher qui LANCE la partie compte aussi
  addEventListener('popstate', () => {
    const n = niveau(), recule = n < dernier; dernier = n;
    if (!recule) return;
    if (!S) return history.go(-(n + 1));
    if (!$('settings').hidden) closeSettings(); else if (over) home(); else settings();
  });
}

/* Installer : toujours proposé tant que le jeu ne l'est pas */
let invitation = null;
const installe = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function majInstaller() { $('installer').hidden = installe(); if (installe()) $('aide').hidden = true; }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invitation = e; });
addEventListener('appinstalled', () => { invitation = null; $('installer').hidden = $('aide').hidden = true; });
$('installer').onclick = () => {
  if (invitation) { invitation.prompt(); invitation = null; return; }
  $('aide').textContent = /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'Touche Partager, puis « Sur l’écran d’accueil ».' : 'Ouvre le menu du navigateur, puis « Ajouter à l’écran d’accueil ».';
  $('aide').hidden = !$('aide').hidden;
};
for (const g of ['dblclick', 'gesturestart']) addEventListener(g, e => e.preventDefault(), { passive: false });

/* Mise à jour : prise à l'accueil seulement, jamais en pleine partie */
let majPrete = false;
function prendreMaj() { if (majPrete && !S) location.reload(); }
load(); if (!SKINS[P.set.skin]) P.set.skin = 'faience'; echantillons(); skin(); majInstaller(); home(); document.fonts?.ready.then(dirty);
if ('serviceWorker' in navigator) {
  const avait = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (avait) { majPrete = true; prendreMaj(); } });
  navigator.serviceWorker.register('./sw.js').then(reg => {
    const maj = () => reg.update().catch(() => {});
    maj(); document.addEventListener('visibilitychange', () => { if (!document.hidden) maj(); });
  }).catch(() => {});
  navigator.serviceWorker.ready.then(reg => {
    const canal = new MessageChannel();
    canal.port1.onmessage = e => { $('version').textContent = 'Version ' + String(e.data).replace('carreau-', ''); };
    reg.active.postMessage('version', [canal.port2]);
  }).catch(() => {});
}
}
