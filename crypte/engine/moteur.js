// Moteur de Lettres & Dragons : état, actions, réducteur. Pur : aucun DOM, aucun hasard.
// jouer(niveau, config, etat, action) rend un NOUVEL état et la liste des événements
// (pour l'interface : messages, effets). L'état reçu n'est jamais modifié.

import { preparer, P, motsDeDefinition, estCaseLettre } from './niveau.js';

/** @typedef {import('./types.js').Niveau} Niveau */
/** @typedef {import('./types.js').Config} Config */
/** @typedef {import('./types.js').Etat} Etat */
/** @typedef {import('./types.js').Action} Action */
/** @typedef {import('./types.js').Evenement} Evenement */
/** @typedef {import('./types.js').Pos} Pos */
/** @typedef {import('./types.js').SelMot} SelMot */

export const VERSION_ETAT = 1;

/**
 * Nouvelle partie.
 * @param {Niveau} niveau @param {Config} config
 * @returns {Etat}
 */
export function nouvellePartie(niveau, config) {
  const R = niveau.rooms;
  return {
    v: VERSION_ETAT,
    niveau: niveau.id,
    pv: Math.min(config.coeursDepart, config.coeursMax),
    inv: { ...config.objetsDepart },
    grid: R.map(() => ({})),
    lock: R.map(() => ({})),
    solved: R.map((rm) => rm.words.map(() => false)),
    mon: R.map((rm) => rm.monster.hp),
    room: 0,
    open: 0,
    chest: R.map(() => false),
    bossT: Array(niveau.boss.answer.length).fill(''),
    erreurs: {},
    aides: 0,
    won: false,
    lost: false,
    sel: null,
  };
}

/**
 * Reprend une sauvegarde ; une sauvegarde illisible ou d'un autre niveau repart de zéro.
 * @param {unknown} brut @param {Niveau} niveau @param {Config} config
 * @returns {Etat}
 */
export function restaurer(brut, niveau, config) {
  const neuf = nouvellePartie(niveau, config);
  if (!brut || typeof brut !== 'object') return neuf;
  const s = /** @type {Partial<Etat>} */ (brut);
  // Migrations futures : if (s.v === 1) { ...; s.v = 2 }
  if (s.v !== VERSION_ETAT || s.niveau !== niveau.id) return neuf;
  if (!Array.isArray(s.grid) || s.grid.length !== niveau.rooms.length) return neuf;
  if (!Array.isArray(s.bossT) || s.bossT.length !== niveau.boss.answer.length) return neuf;
  // Un donjon refait garde son id (1.6.0 : les nouveaux gardiens ont changé huit grilles) :
  // une lettre hors des cases, ou une lettre gravée qui n'est plus la bonne, et la partie repart.
  const pr = preparer(niveau);
  if (!Array.isArray(s.lock) || s.lock.length !== niveau.rooms.length) return neuf;
  for (let k = 0; k < pr.length; k++) {
    const g = s.grid[k], l = s.lock[k];
    if (!g || typeof g !== 'object' || !l || typeof l !== 'object') return neuf;
    if (Object.keys(g).some((p) => !(p in pr[k].sol))) return neuf;
    if (Object.keys(l).some((p) => l[p] && g[p] !== pr[k].sol[p])) return neuf;
  }
  const r = /** @type {Etat} */ ({ ...neuf, ...s, sel: null });
  selBoss(niveau, r);
  return r;
}

/**
 * Devant le gardien, le curseur est déjà sur la première case vide de son nom :
 * avant, il fallait toucher une case avant de pouvoir taper (Julie, 2026-12-17).
 * @param {Niveau} niveau @param {Etat} s
 */
function selBoss(niveau, s) {
  if (s.won || s.lost || s.room !== niveau.rooms.length) return;
  if (s.sel && 'boss' in s.sel) return;
  const i = s.bossT.findIndex((x) => !x);
  s.sel = { boss: true, i: i < 0 ? 0 : i };
}

// ---------- lecture de l'état ----------

/** La clé de la salle k est gravée (son cadenas est tombé). */
/** @param {Niveau} niveau @param {Etat} s @param {number} k */
export const cleGravee = (niveau, s, k) => !!s.lock[k][preparer(niveau)[k].cle];
/** La porte s'ouvre quand la clé est gravée ET que le monstre, qui la garde, est vaincu. */
/** @param {Niveau} niveau @param {Etat} s @param {number} k */
export const porteOuverte = (niveau, s, k) => cleGravee(niveau, s, k) && s.mon[k] <= 0;

/**
 * Lettres des gemmes figées, dans l'ordre des salles.
 * @param {Niveau} niveau @param {Etat} s
 * @returns {string[]}
 */
export function gemmesRecoltees(niveau, s) {
  /** @type {string[]} */
  const out = [];
  const pr = preparer(niveau);
  niveau.rooms.forEach((rm, k) =>
    rm.gems.forEach(([r, c]) => {
      if (s.lock[k][P(r, c)]) out.push(pr[k].sol[P(r, c)]);
    }),
  );
  return out;
}

/**
 * @param {Niveau} niveau @param {Etat} s @param {Config} config
 */
export function score(niveau, s, config) {
  const pt = config.points;
  const mots = s.solved.flat().filter(Boolean).length;
  const coffres = s.chest.filter(Boolean).length;
  const gemmes = gemmesRecoltees(niveau, s).length;
  const monstres = niveau.rooms.reduce((a, rm, k) => a + (s.mon[k] <= 0 ? rm.monster.points : 0), 0);
  const bonus = s.won ? pt.victoire + pt.parCoeur * s.pv : 0;
  const total = mots * pt.mot + coffres * pt.coffre + gemmes * pt.gemme + monstres + bonus;
  return { mots, coffres, gemmes, monstres, bonus, total };
}

/**
 * Le meilleur score possible : tout résolu, victoire avec tous les cœurs de départ.
 * @param {Niveau} niveau @param {Config} config
 */
export function scoreMax(niveau, config) {
  const pt = config.points;
  let t = pt.victoire + pt.parCoeur * Math.min(config.coeursDepart, config.coeursMax);
  for (const rm of niveau.rooms) {
    t += rm.words.length * pt.mot + pt.coffre + rm.gems.length * pt.gemme + rm.monster.points;
  }
  return t;
}

/**
 * Nom du rang pour un total.
 * @param {Niveau} niveau @param {Config} config @param {number} total
 */
export function rang(niveau, config, total) {
  const part = total / scoreMax(niveau, config);
  const trie = [...config.rangs].sort((a, b) => b.seuil - a.seuil);
  return (trie.find((r) => part >= r.seuil) || trie[trie.length - 1]).nom;
}

// ---------- outils internes (sur l'état copié, qu'ils modifient) ----------

/** @param {Pos} a @param {Pos} b */
const meme = (a, b) => a[0] === b[0] && a[1] === b[1];

/**
 * Première case libre (non figée) du mot, à partir de `depuis` et en bouclant.
 * @param {Etat} s @param {number} k @param {Pos[]} cells @param {Pos} [depuis]
 * @returns {Pos}
 */
function premiereLibre(s, k, cells, depuis) {
  const i0 = depuis ? Math.max(0, cells.findIndex((q) => meme(q, depuis))) : 0;
  for (let j = 0; j < cells.length; j++) {
    const q = cells[(i0 + j) % cells.length];
    if (!s.lock[k][P(q[0], q[1])]) return q;
  }
  return cells[i0];
}

/**
 * Sélectionne le mot non résolu suivant de la salle, ou rien.
 * @param {Niveau} niveau @param {Etat} s @param {number} k
 */
function motSuivant(niveau, s, k) {
  const mots = preparer(niveau)[k].mots;
  const depart = s.sel && !('boss' in s.sel) && s.sel.k === k ? s.sel.wi : 0;
  for (let j = 1; j <= mots.length; j++) {
    const wi = (depart + j) % mots.length;
    if (!s.solved[k][wi]) {
      s.sel = { k, wi, cur: premiereLibre(s, k, mots[wi].cells) };
      return true;
    }
  }
  s.sel = null;
  return false;
}

/**
 * Fige un mot juste, blesse le monstre, puis valide en cascade les mots croisés
 * que cela complète correctement.
 * @param {Niveau} niveau @param {Etat} s @param {number} k @param {number} wi
 * @param {Evenement[]} ev @param {boolean} cascade
 */
function resoudre(niveau, s, k, wi, ev, cascade) {
  if (s.solved[k][wi]) return;
  const pr = preparer(niveau)[k];
  const m = pr.mots[wi];
  s.solved[k][wi] = true;
  for (const [r, c] of m.cells) {
    s.lock[k][P(r, c)] = true;
    s.grid[k][P(r, c)] = pr.sol[P(r, c)];
  }
  ev.push({ type: 'motJuste', k, wi, answer: m.mot.answer, cascade });
  blesserMonstre(niveau, s, k, ev);
  verifierCroises(niveau, s, k, m.cells, wi, ev);
}

/**
 * @param {Niveau} niveau @param {Etat} s @param {number} k @param {Evenement[]} ev
 */
function blesserMonstre(niveau, s, k, ev) {
  if (s.mon[k] <= 0) return;
  s.mon[k]--;
  if (s.mon[k] === 0) {
    const mo = niveau.rooms[k].monster;
    ev.push({ type: 'monstreVaincu', k, name: mo.name, points: mo.points });
  }
}

/**
 * Valide les mots qui passent par ces cases et sont désormais justes et complets.
 * @param {Niveau} niveau @param {Etat} s @param {number} k @param {Pos[]} cells
 * @param {number} sauf @param {Evenement[]} ev
 */
function verifierCroises(niveau, s, k, cells, sauf, ev) {
  const pr = preparer(niveau)[k];
  for (const [r, c] of cells) {
    for (const x of pr.motsDe[P(r, c)] || []) {
      if (x === sauf || s.solved[k][x]) continue;
      if (pr.mots[x].cells.every(([a, b]) => s.grid[k][P(a, b)] === pr.sol[P(a, b)])) {
        resoudre(niveau, s, k, x, ev, true);
      }
    }
  }
}

/**
 * Après tout ce qui fige des cases : gemmes, coffre, porte, salle terminée.
 * @param {Niveau} niveau @param {Etat} s @param {number} k @param {Evenement[]} ev
 * @param {Record<string, true>} avant  cases figées avant le geste
 */
function apresFige(niveau, s, k, ev, avant) {
  const pr = preparer(niveau)[k];
  const rm = niveau.rooms[k];
  for (const [r, c] of rm.gems) {
    const p = P(r, c);
    if (s.lock[k][p] && !avant[p]) ev.push({ type: 'gemme', k, lettre: pr.sol[p] });
  }
  if (!s.chest[k] && s.lock[k][pr.coffre]) {
    s.chest[k] = true;
    s.inv[rm.item]++;
    ev.push({ type: 'coffre', k, item: rm.item });
  }
  const cadenas = s.lock[k][pr.cle] && !avant[pr.cle];
  if (cadenas && s.mon[k] > 0) ev.push({ type: 'cadenas', k });
  if (porteOuverte(niveau, s, k) && s.open === k) {
    s.open = k + 1;
    ev.push({ type: 'porte', k, boss: k + 1 >= niveau.rooms.length });
  }
  if (s.solved[k].every(Boolean) && ev.some((e) => e.type === 'motJuste')) {
    ev.push({ type: 'salleTerminee', k });
  }
}

/**
 * Le joueur perd un cœur, sauf pénalité douce et première erreur sur ce mot, et sauf
 * si le monstre de la salle est déjà vaincu : c'est lui qui frappe, un mort ne frappe
 * plus (avant la 1.4.1 il frappait encore). L'erreur compte quand même (partage).
 * @param {Etat} s @param {Config} config @param {string} cle @param {boolean} [personne]
 * @returns {boolean} un cœur a-t-il été perdu
 */
function erreur(s, config, cle, personne = false) {
  const n = (s.erreurs[cle] || 0) + 1;
  s.erreurs[cle] = n;
  if (personne) return false;
  if (config.penaliteDouce && n === 1) return false;
  s.pv = Math.max(0, s.pv - 1);
  if (s.pv === 0) s.lost = true;
  return true;
}

/**
 * Entrer dans la salle k (k = nombre de salles : le boss). Referme les précédentes.
 * Rend false s'il faut d'abord la confirmation du joueur (événement ajouté).
 * @param {Niveau} niveau @param {Etat} s @param {number} k @param {boolean} confirme
 * @param {Evenement[]} ev
 */
function entrer(niveau, s, k, confirme, ev) {
  if (k < s.room) {
    ev.push({ type: 'salleFermee' });
    return false;
  }
  if (k === s.room) return true;
  let restants = 0;
  let monstreDebout = false;
  for (let j = s.room; j < k; j++) {
    restants += s.solved[j].filter((x) => !x).length;
    if (s.mon[j] > 0) monstreDebout = true;
  }
  if (restants > 0 && !confirme) {
    ev.push({ type: 'demandeFermeture', k, restants, monstreDebout });
    return false;
  }
  s.room = k;
  return true;
}

/**
 * Vérifie un mot dont toutes les cases sont remplies.
 * @param {Niveau} niveau @param {Config} config @param {Etat} s @param {number} k
 * @param {number} wi @param {Evenement[]} ev
 */
function verifierMot(niveau, config, s, k, wi, ev) {
  const pr = preparer(niveau)[k];
  const m = pr.mots[wi];
  const avant = { ...s.lock[k] };
  if (m.cells.every(([r, c]) => s.grid[k][P(r, c)] === pr.sol[P(r, c)])) {
    resoudre(niveau, s, k, wi, ev, false);
    apresFige(niveau, s, k, ev, avant);
    motSuivant(niveau, s, k);
  } else {
    const saisie = m.cells.map(([r, c]) => s.grid[k][P(r, c)]).join('');
    const monstreMort = s.mon[k] <= 0;
    const coeurPerdu = erreur(s, config, k + ':' + wi, monstreMort);
    for (const [r, c] of m.cells) if (!s.lock[k][P(r, c)]) delete s.grid[k][P(r, c)];
    s.sel = { k, wi, cur: premiereLibre(s, k, m.cells) };
    ev.push({ type: 'motFaux', k, wi, saisie, coeurPerdu, monstreMort });
    if (s.lost) ev.push({ type: 'defaite' });
  }
}

// ---------- actions ----------

/**
 * @param {Niveau} niveau @param {Etat} s @param {number} k @param {number} r @param {number} c
 * @param {boolean} confirme @param {Evenement[]} ev
 */
function toucherCase(niveau, s, k, r, c, confirme, ev) {
  if (k < 0 || k >= niveau.rooms.length || k > s.open) return;
  const pr = preparer(niveau)[k];
  if (estCaseLettre(niveau, k, r, c)) {
    const ws = pr.motsDe[P(r, c)] || [];
    if (!ws.length) return;
    if (!entrer(niveau, s, k, confirme, ev)) return;
    const sel = s.sel && !('boss' in s.sel) ? s.sel : null;
    const memeCase = !!sel && sel.k === k && meme(sel.cur, [r, c]);
    /** @type {number} */
    let wi;
    if (memeCase && sel && ws.length > 1 && ws.includes(sel.wi)) {
      wi = /** @type {number} */ (ws.find((x) => x !== sel.wi));
    } else {
      wi =
        ws.find((x) => !s.solved[k][x] && pr.mots[x].mot.d === 'H') ??
        ws.find((x) => !s.solved[k][x]) ??
        ws[0];
    }
    /** @type {Pos} */
    const ici = [r, c];
    s.sel = { k, wi, cur: s.lock[k][P(r, c)] ? premiereLibre(s, k, pr.mots[wi].cells, ici) : ici };
    return;
  }
  const defs = motsDeDefinition(niveau, k, r, c);
  if (!defs.length) return;
  if (!entrer(niveau, s, k, confirme, ev)) return;
  const sel = s.sel && !('boss' in s.sel) ? s.sel : null;
  let wi = defs[0];
  if (defs.length > 1 && sel && sel.k === k && sel.wi === defs[0]) wi = defs[1];
  s.sel = { k, wi, cur: premiereLibre(s, k, pr.mots[wi].cells) };
}

/**
 * Passer dans la salle k par la flèche, AVANT d'y toucher quoi que ce soit : c'est ici
 * qu'on prévient que la salle quittée se referme (avant, on ne l'apprenait qu'en
 * touchant une case de la nouvelle salle).
 * @param {Niveau} niveau @param {Etat} s @param {number} k @param {boolean} confirme
 * @param {Evenement[]} ev
 */
function avancer(niveau, s, k, confirme, ev) {
  if (k < 0 || k > niveau.rooms.length || k > s.open) return;
  if (k <= s.room) {
    if (k === niveau.rooms.length) selBoss(niveau, s);
    ev.push({ type: 'entree', k });
    return;
  }
  if (!entrer(niveau, s, k, confirme, ev)) return;
  if (s.sel && !('boss' in s.sel) && s.sel.k < s.room) s.sel = null;
  if (k === niveau.rooms.length) selBoss(niveau, s);
  ev.push({ type: 'entree', k });
}

/**
 * @param {Niveau} niveau @param {Etat} s @param {number} i @param {boolean} confirme
 * @param {Evenement[]} ev
 */
function toucherBoss(niveau, s, i, confirme, ev) {
  const nb = niveau.rooms.length;
  if (s.open < nb || i < 0 || i >= s.bossT.length) return;
  if (!entrer(niveau, s, nb, confirme, ev)) return;
  s.sel = { boss: true, i };
}

/**
 * @param {Niveau} niveau @param {Config} config @param {Etat} s @param {string} ch
 * @param {Evenement[]} ev
 */
function lettre(niveau, config, s, ch, ev) {
  if (!s.sel) selBoss(niveau, s);
  if (!s.sel) {
    ev.push({ type: 'refus', raison: 'pasDeSelection' });
    return;
  }
  if ('boss' in s.sel) {
    const sb = s.sel;
    s.bossT[sb.i] = ch;
    sb.i = Math.min(sb.i + 1, s.bossT.length - 1);
    if (s.bossT.every(Boolean)) {
      const saisie = s.bossT.join('');
      if (saisie === niveau.boss.answer) {
        s.won = true;
        s.sel = null;
        ev.push({ type: 'victoire' });
      } else {
        const coeurPerdu = erreur(s, config, 'boss');
        s.bossT = s.bossT.map(() => '');
        sb.i = 0;
        ev.push({ type: 'bossFaux', saisie, coeurPerdu });
        if (s.lost) ev.push({ type: 'defaite' });
      }
    }
    return;
  }
  const { k, wi } = s.sel;
  const cells = preparer(niveau)[k].mots[wi].cells;
  const cur = s.sel.cur;
  if (!s.lock[k][P(cur[0], cur[1])]) s.grid[k][P(cur[0], cur[1])] = ch;
  const i = cells.findIndex((q) => meme(q, cur));
  /** @type {Pos|null} */
  let nx = null;
  for (let j = i + 1; j < cells.length; j++) {
    if (!s.lock[k][P(cells[j][0], cells[j][1])]) {
      nx = cells[j];
      break;
    }
  }
  if (!nx) nx = cells.find(([r, c]) => !s.lock[k][P(r, c)] && !s.grid[k][P(r, c)]) || null;
  if (nx) s.sel.cur = nx;
  if (cells.every(([r, c]) => s.grid[k][P(r, c)])) verifierMot(niveau, config, s, k, wi, ev);
}

/**
 * Efface la lettre de la case, ou recule d'une case libre et l'efface.
 * @param {Niveau} niveau @param {Etat} s
 */
function effacer(niveau, s) {
  if (!s.sel) return;
  if ('boss' in s.sel) {
    const sb = s.sel;
    if (!s.bossT[sb.i] && sb.i > 0) sb.i--;
    s.bossT[sb.i] = '';
    return;
  }
  const sel = s.sel;
  const { k, wi } = sel;
  const cells = preparer(niveau)[k].mots[wi].cells;
  const libre = (/** @type {Pos} */ q) => !s.lock[k][P(q[0], q[1])];
  let i = cells.findIndex((q) => meme(q, sel.cur));
  const q0 = cells[i];
  if (!(libre(q0) && s.grid[k][P(q0[0], q0[1])])) {
    for (let j = i - 1; j >= 0; j--) {
      if (libre(cells[j])) {
        i = j;
        break;
      }
    }
  }
  const q = cells[i];
  if (libre(q)) {
    delete s.grid[k][P(q[0], q[1])];
    sel.cur = q;
  }
}

/**
 * @param {Niveau} niveau @param {Config} config @param {Etat} s
 * @param {import('./types.js').Objet} nom @param {Evenement[]} ev
 */
function objet(niveau, config, s, nom, ev) {
  if (!s.inv[nom]) {
    ev.push({ type: 'refus', raison: 'pasDObjet' });
    return;
  }
  if (nom === 'potion') {
    if (s.pv >= config.coeursMax) {
      ev.push({ type: 'refus', raison: 'pleineForme' });
      return;
    }
    s.inv.potion--;
    s.pv++;
    ev.push({ type: 'objetUtilise', item: 'potion' });
    return;
  }
  if (!s.sel) {
    ev.push({ type: 'refus', raison: 'pasDeSelection' });
    return;
  }
  if ('boss' in s.sel) {
    ev.push({ type: 'refus', raison: nom === 'lanterne' ? 'lanterneBoss' : 'parcheminBoss' });
    return;
  }
  const { k, wi, cur } = s.sel;
  const pr = preparer(niveau)[k];
  const avant = { ...s.lock[k] };
  if (nom === 'lanterne') {
    const p = P(cur[0], cur[1]);
    if (s.lock[k][p]) {
      ev.push({ type: 'refus', raison: 'caseFigee' });
      return;
    }
    s.inv.lanterne--;
    s.aides++;
    s.grid[k][p] = pr.sol[p];
    s.lock[k][p] = true;
    ev.push({ type: 'objetUtilise', item: 'lanterne' });
    verifierCroises(niveau, s, k, [cur], -1, ev);
    apresFige(niveau, s, k, ev, avant);
    if (s.solved[k][wi]) motSuivant(niveau, s, k);
    else s.sel = { k, wi, cur: premiereLibre(s, k, pr.mots[wi].cells, cur) };
    return;
  }
  // parchemin
  s.inv.parchemin--;
  s.aides++;
  ev.push({ type: 'objetUtilise', item: 'parchemin' });
  resoudre(niveau, s, k, wi, ev, false);
  apresFige(niveau, s, k, ev, avant);
  motSuivant(niveau, s, k);
}

/**
 * Joue une action. Pur : rend un nouvel état et les événements produits.
 * @param {Niveau} niveau @param {Config} config @param {Etat} etat @param {Action} action
 * @returns {{etat: Etat, ev: Evenement[]}}
 */
export function jouer(niveau, config, etat, action) {
  /** @type {Evenement[]} */
  const ev = [];
  if (etat.won || etat.lost) {
    ev.push({ type: 'refus', raison: 'partieFinie' });
    return { etat, ev };
  }
  const s = structuredClone(etat);
  switch (action.t) {
    case 'toucherCase':
      toucherCase(niveau, s, action.k, action.r, action.c, !!action.confirme, ev);
      break;
    case 'entrer':
      avancer(niveau, s, action.k, !!action.confirme, ev);
      break;
    case 'toucherBoss':
      toucherBoss(niveau, s, action.i, !!action.confirme, ev);
      break;
    case 'lettre': {
      const ch = action.ch.toUpperCase();
      if (/^[A-Z]$/.test(ch)) lettre(niveau, config, s, ch, ev);
      break;
    }
    case 'effacer':
      effacer(niveau, s);
      break;
    case 'objet':
      objet(niveau, config, s, action.nom, ev);
      break;
  }
  return { etat: s, ev };
}
