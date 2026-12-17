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
  if (s.demasque && s.sceauT) {
    const st = s.sceauT;
    const vide = st.findIndex((x, j) => !x && libre(niveau, s, j));
    s.sel = { boss: true, i: vide < 0 ? debut(niveau, s) : libreApres(niveau, s, vide) };
    return;
  }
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
  const t = s.demasque && s.sceauT ? s.sceauT : s.bossT;
  if (s.open < nb || i < 0 || i >= t.length) return;
  if (!entrer(niveau, s, nb, confirme, ev)) return;
  if (s.demasque) {
    const pierre = s.pierre || (s.pierre = {});
    if (pierre[i]) {
      // Une lettre pétrifiée se brise à coups de doigt ; brisée, on peut y écrire.
      pierre[i]--;
      ev.push({ type: 'pierreFrappee', i, reste: pierre[i] });
      if (pierre[i] > 0) return;
      delete pierre[i];
    } else if (impose(niveau, s, i)) {
      s.sel = { boss: true, i: libreApres(niveau, s, i) };
      return;
    }
  }
  s.sel = { boss: true, i };
}

// ---------- le gardien démasqué : ses sceaux (1.9.0) ----------

/** Le sceau en cours. @param {Niveau} niveau @param {Etat} s */
const sceauIci = (niveau, s) => {
  const sx = /** @type {import('./types.js').Sceau[]} */ (niveau.boss.sceaux);
  const k = s.sceau || 0;
  return k >= sx.length && niveau.boss.releve ? niveau.boss.releve : sx[k];
};
/** Le nombre de sceaux à briser : un de plus quand le squelette s'est relevé. @param {Niveau} niveau @param {Etat} s */
export const nbSceaux = (niveau, s) => (niveau.boss.sceaux || []).length + (s.releve ? 1 : 0);
/** Le total des erreurs de la partie : sert de « hasard » sans hasard. @param {Etat} s */
const nbErreurs = (s) => Object.values(s.erreurs).reduce((a, b) => a + b, 0);
const AZERTY = 'AZERTYUIOPQSDFGHJKLMWXCVBN';
/** La case i du sceau en cours porte la lettre imposée. @param {Niveau} niveau @param {Etat} s @param {number} i */
function impose(niveau, s, i) {
  if (s.sansOr) return false;
  const im = sceauIci(niveau, s).impose;
  return !!im && im[0] === i;
}
/** On peut écrire dans la case i : ni imposée, ni pétrifiée. @param {Niveau} niveau @param {Etat} s @param {number} i */
const libre = (niveau, s, i) => !impose(niveau, s, i) && !(s.pierre && s.pierre[i]);
/** La première case libre à partir de i (en revenant au début), sinon i. @param {Niveau} niveau @param {Etat} s @param {number} i */
function libreApres(niveau, s, i) {
  const n = /** @type {string[]} */ (s.sceauT).length;
  const pas = s.rebours ? -1 : 1;
  for (let j = 0; j < n; j++) { const k = (((i + pas * j) % n) + n) % n; if (libre(niveau, s, k)) return k; }
  return i;
}
/** La première case libre du sens d'écriture : la dernière quand on écrit à rebours. @param {Niveau} niveau @param {Etat} s */
const debut = (niveau, s) => libreApres(niveau, s, s.rebours ? /** @type {string[]} */ (s.sceauT).length - 1 : 0);
/** Les cases d'un sceau neuf : vides, sauf la lettre imposée (que le griffon a pu reprendre).
 *  @param {import('./types.js').Sceau} sc @param {Etat} s */
function casesSceau(sc, s) {
  const t = Array(sc.answer.length).fill('');
  if (sc.impose && !s.sansOr) t[sc.impose[0]] = sc.impose[1];
  return t;
}
/** Un sceau neuf : ses cases, et les pouvoirs du sceau d'avant retombent. @param {Niveau} niveau @param {Config} config @param {Etat} s */
function sceauSuivant(niveau, config, s) {
  s.sceauT = casesSceau(sceauIci(niveau, s), s);
  s.pierre = {};
  s.chant = false;
  s.brule = false;
  s.rebours = false;
  s.poison = false;
  for (const p of /** @type {const} */ (['fausse', 'crapaud', 'invisible', 'fige', 'encre', 'toile'])) delete s[p];
  if (niveau.boss.pouvoir === 'sang') s.soif = config.pouvoirs.soif[niveau.difficulty - 1];
  s.sel = { boss: true, i: debut(niveau, s) };
}

/**
 * @param {Niveau} niveau @param {Config} config @param {Etat} s @param {string} ch
 * @param {Evenement[]} ev
 */
function lettreSceau(niveau, config, s, ch, ev) {
  const sb = /** @type {import('./types.js').SelBoss} */ (s.sel);
  const t = /** @type {string[]} */ (s.sceauT);
  // Le regard du basilic gèle le clavier ; le crapaud de la sorcière a pris une lettre.
  if (s.fige) { ev.push({ type: 'refus', raison: 'fige' }); return; }
  if (s.crapaud && ch === s.crapaud.l) { ev.push({ type: 'refus', raison: 'crapaud' }); return; }
  if (!libre(niveau, s, sb.i)) sb.i = libreApres(niveau, s, sb.i);
  if (!libre(niveau, s, sb.i)) return;
  t[sb.i] = ch;
  if (s.crapaud) {
    // Il saute sur une autre touche à chaque lettre tapée (jamais sur la sienne).
    let j = (AZERTY.indexOf(s.crapaud.sur) * 7 + 11) % 26;
    if (AZERTY[j] === s.crapaud.l || AZERTY[j] === s.crapaud.sur) j = (j + 1) % 26;
    if (AZERTY[j] === s.crapaud.l) j = (j + 1) % 26;
    s.crapaud = { l: s.crapaud.l, sur: AZERTY[j] };
  }
  // Case suivante : la prochaine libre plus loin, sinon la première libre restée vide.
  let nx = -1;
  const pas = s.rebours ? -1 : 1;
  for (let j = sb.i + pas; j >= 0 && j < t.length; j += pas) if (libre(niveau, s, j)) { nx = j; break; }
  if (nx < 0) nx = t.findIndex((x, j) => !x && libre(niveau, s, j));
  if (nx >= 0) sb.i = nx;
  if (!t.every(Boolean)) return;
  const sc = sceauIci(niveau, s);
  const saisie = t.join('');
  if (saisie === sc.answer) {
    const brise = s.sceau || 0;
    s.sceau = brise + 1;
    ev.push({ type: 'sceauBrise', n: s.sceau });
    if (s.vol !== undefined && s.vol < brise) {
      // La harpie lâche le cœur volé : sceau suivant brisé sans erreur.
      delete s.vol;
      s.pv = Math.min(config.coeursMax, s.pv + 1);
      ev.push({ type: 'rendu' });
    }
    if (s.sceau >= nbSceaux(niveau, s) && niveau.boss.pouvoir === 'releve' && s.touche && !s.releve && niveau.boss.releve) {
      // Le squelette vous a touché : il se relève pour un dernier sceau, court.
      s.releve = true;
      ev.push({ type: 'releve' });
      sceauSuivant(niveau, config, s);
    } else if (s.sceau >= nbSceaux(niveau, s)) {
      s.won = true;
      s.sel = null;
      ev.push({ type: 'victoire' });
    } else sceauSuivant(niveau, config, s);
    return;
  }
  const pouvoir = niveau.boss.pouvoir;
  // Le poison de la Manticore : cette erreur coûte un cœur de plus.
  const empoisonne = pouvoir === 'poison' && s.poison;
  const coeurPerdu = erreur(s, config, 'sceau' + (s.sceau || 0));
  if (empoisonne && !s.lost) { s.pv = Math.max(0, s.pv - 1); if (s.pv === 0) s.lost = true; }
  if (pouvoir === 'reforge' && (s.sceau || 0) > 0) {
    // Cerbère : une tête reforge le sceau d'avant.
    s.sceau = (s.sceau || 0) - 1;
    s.pierre = {};
  }
  // Le griffon reprend la lettre d'or, une fois pour tout le combat.
  const orPris = pouvoir === 'or' && !s.sansOr && !!(niveau.boss.sceaux || []).some((x) => x.impose);
  if (orPris) s.sansOr = true;
  const premiereTouche = !s.touche;
  s.touche = true;
  s.sceauT = casesSceau(sceauIci(niveau, s), s);
  const sc2 = sceauIci(niveau, s);
  /** @type {{type: 'sceauFaux', saisie: string, coeurPerdu: boolean, pouvoir?: import('./types.js').Pouvoir, i?: number}} */
  const e = { type: 'sceauFaux', saisie, coeurPerdu };
  if (pouvoir === 'pierre') {
    // Une case libre devient pierre ; laquelle, sans hasard, dépend du nombre d'erreurs.
    const libres = s.sceauT.map((_, j) => j).filter((j) => libre(niveau, s, j));
    if (libres.length > 1) {
      const i = libres[(Object.values(s.erreurs).reduce((a, b) => a + b, 0) * 5 + 1) % libres.length];
      s.pierre = { ...s.pierre, [i]: config.pouvoirs.pierre[niveau.difficulty - 1] };
      e.i = i;
    }
  }
  if (pouvoir === 'chant') s.chant = true;
  if (pouvoir === 'feu') s.brule = true;
  if (pouvoir === 'rebours') s.rebours = true;
  if (pouvoir === 'poison') s.poison = true;
  if (pouvoir === 'fausse') s.fausse = nbErreurs(s) % 2 === 0 ? 1 : 2;
  if (pouvoir === 'invisible') s.invisible = true;
  if (pouvoir === 'toile') s.toile = true;
  if (pouvoir === 'fige') s.fige = config.pouvoirs.fige[niveau.difficulty - 1];
  if (pouvoir === 'encre') s.encre = { cote: nbErreurs(s) % 2, reste: config.pouvoirs.encre[niveau.difficulty - 1] };
  if (pouvoir === 'vol' && coeurPerdu && !s.lost) s.vol = s.sceau || 0;
  let crapaud = false;
  if (pouvoir === 'crapaud') {
    // Une lettre dont le sceau a besoin saute du clavier ; le crapaud s'assoit sur une autre touche.
    const besoin = [...new Set([...sc2.answer].filter((_, j) => libre(niveau, s, j)))];
    if (besoin.length) {
      const l = besoin[(nbErreurs(s) * 3) % besoin.length];
      let j = (nbErreurs(s) * 11 + 5) % 26;
      if (AZERTY[j] === l) j = (j + 1) % 26;
      s.crapaud = { l, sur: AZERTY[j] };
      crapaud = true;
    }
  }
  const montre = pouvoir === 'reforge' ? sc2 !== sc : pouvoir === 'or' ? orPris : pouvoir === 'vol' ? s.vol !== undefined
    : pouvoir === 'releve' ? premiereTouche : pouvoir === 'crapaud' ? crapaud : pouvoir !== 'sang';
  if (pouvoir && montre) e.pouvoir = pouvoir;
  ev.push(e);
  s.sel = { boss: true, i: debut(niveau, s) };
  if (s.lost) { s.sel = null; ev.push({ type: 'defaite' }); }
}

/** @param {Niveau} niveau @param {Etat} s @param {Evenement[]} ev */
function effacerSceau(niveau, s, ev) {
  if (s.toile) { ev.push({ type: 'refus', raison: 'toile' }); return; }
  const sb = /** @type {import('./types.js').SelBoss} */ (s.sel);
  const t = /** @type {string[]} */ (s.sceauT);
  if (!(libre(niveau, s, sb.i) && t[sb.i])) {
    const pas = s.rebours ? 1 : -1;
    for (let j = sb.i + pas; j >= 0 && j < t.length; j += pas) if (libre(niveau, s, j)) { sb.i = j; break; }
  }
  if (libre(niveau, s, sb.i)) t[sb.i] = '';
}

/**
 * Le temps passe : le vampire boit un cœur chaque fois que sa soif tombe à zéro.
 * @param {Niveau} niveau @param {Config} config @param {Etat} s @param {number} sec @param {Evenement[]} ev
 */
function temps(niveau, config, s, sec, ev) {
  if (!s.demasque || !(sec > 0)) return;
  if (s.fige) {
    s.fige = Math.max(0, s.fige - sec);
    if (!s.fige) { delete s.fige; ev.push({ type: 'degel' }); }
  }
  if (niveau.boss.pouvoir !== 'sang') return;
  const pas = config.pouvoirs.soif[niveau.difficulty - 1];
  s.soif = (s.soif ?? pas) - sec;
  while (s.soif <= 0 && !s.lost) {
    s.soif += pas;
    s.pv = Math.max(0, s.pv - 1);
    ev.push({ type: 'morsure' });
    if (s.pv === 0) { s.lost = true; s.sel = null; ev.push({ type: 'defaite' }); }
  }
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
  if ('boss' in s.sel && s.demasque) { lettreSceau(niveau, config, s, ch, ev); return; }
  if ('boss' in s.sel) {
    const sb = s.sel;
    s.bossT[sb.i] = ch;
    sb.i = Math.min(sb.i + 1, s.bossT.length - 1);
    if (s.bossT.every(Boolean)) {
      const saisie = s.bossT.join('');
      if (saisie === niveau.boss.answer && niveau.boss.sceaux && niveau.boss.sceaux.length) {
        // Son nom le démasque ; il faut encore briser ses sceaux.
        s.demasque = true;
        s.sceau = 0;
        ev.push({ type: 'demasque' });
        sceauSuivant(niveau, config, s);
      } else if (saisie === niveau.boss.answer) {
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
 * @param {Niveau} niveau @param {Etat} s @param {Evenement[]} ev
 */
function effacer(niveau, s, ev) {
  if (!s.sel) return;
  if ('boss' in s.sel && s.demasque) { effacerSceau(niveau, s, ev); return; }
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
      effacer(niveau, s, ev);
      break;
    case 'crapaud':
      if (s.demasque && s.crapaud) { ev.push({ type: 'crapaudPris', l: s.crapaud.l }); delete s.crapaud; }
      break;
    case 'essuyer':
      if (s.demasque && s.encre) {
        s.encre = { ...s.encre, reste: s.encre.reste - 1 };
        if (s.encre.reste <= 0) { delete s.encre; ev.push({ type: 'encreEssuyee' }); }
      }
      break;
    case 'objet':
      objet(niveau, config, s, action.nom, ev);
      break;
    case 'temps':
      temps(niveau, config, s, action.s, ev);
      break;
  }
  return { etat: s, ev };
}
