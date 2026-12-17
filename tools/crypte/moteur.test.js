import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  nouvellePartie, jouer, restaurer, score, scoreMax, rang, gemmesRecoltees,
} from '../../crypte/engine/moteur.js';
import { preparer, P } from '../../crypte/engine/niveau.js';
import { CONFIG, configAvec } from '../../crypte/engine/config.js';

/** @typedef {import('../../crypte/engine/types.js').Etat} Etat */
/** @typedef {import('../../crypte/engine/types.js').Action} Action */
/** @typedef {import('../../crypte/engine/types.js').Evenement} Evenement */
/** @typedef {import('../../crypte/engine/types.js').Niveau} Niveau */

/** @type {Niveau} */
const N = JSON.parse(fs.readFileSync(fileURLToPath(new URL('./exemple.json', import.meta.url)), 'utf8'));

/** Petite partie pilotable : garde l'état et les derniers événements. */
function partie(config = CONFIG) {
  const t = {
    s: nouvellePartie(N, config),
    /** @type {Evenement[]} */
    ev: [],
    /** @param {Action} a */
    act(a) {
      const r = jouer(N, config, t.s, a);
      t.s = r.etat;
      t.ev = r.ev;
      return t;
    },
    /** index du mot par sa réponse dans la salle k @param {number} k @param {string} w */
    wi(k, w) {
      const i = N.rooms[k].words.findIndex((m) => m.answer === w);
      if (i < 0) throw new Error('mot absent ' + w);
      return i;
    },
    /** sélectionne le mot par sa case définition @param {number} k @param {string} w */
    choisir(k, w, confirme = false) {
      const wi = t.wi(k, w);
      const [r, c] = preparer(N)[k].mots[wi].def;
      for (let n = 0; n < 2; n++) {
        t.act({ t: 'toucherCase', k, r, c, confirme });
        const sel = t.s.sel;
        if (sel && !('boss' in sel) && sel.k === k && sel.wi === wi) return t;
      }
      throw new Error('impossible de sélectionner ' + w);
    },
    /** tape le mot sélectionné (lettres des cases libres seulement) @param {string} [texte] */
    taper(texte) {
      const sel = t.s.sel;
      if (!sel || 'boss' in sel) throw new Error('pas de mot sélectionné');
      const { k, wi } = sel;
      const m = preparer(N)[k].mots[wi];
      const mot = texte ?? m.mot.answer;
      m.cells.forEach(([r, c], i) => {
        if (!t.s.lock[k][P(r, c)]) t.act({ t: 'lettre', ch: mot[i] });
      });
      return t;
    },
    /** @param {number} k @param {string} w */
    resoudre(k, w, confirme = false) {
      return t.choisir(k, w, confirme).taper();
    },
    /** @param {string} type */
    a(type) {
      return t.ev.some((e) => e.type === type);
    },
  };
  return t;
}

/** Résout tous les mots d'une salle dans l'ordre du niveau. @param {ReturnType<typeof partie>} t @param {number} k */
function viderSalle(t, k) {
  N.rooms[k].words.forEach((w, wi) => {
    if (!t.s.solved[k][wi]) t.resoudre(k, w.answer);
  });
}

describe('saisie', () => {
  it('toucher une case lettre choisit le mot horizontal, retoucher bascule à la verticale', () => {
    const t = partie().act({ t: 'toucherCase', k: 0, r: 2, c: 2 }); // I de FINALE et de RI
    expect(t.s.sel).toEqual({ k: 0, wi: t.wi(0, 'FINALE'), cur: [2, 2] });
    t.act({ t: 'toucherCase', k: 0, r: 2, c: 2 });
    expect(t.s.sel).toMatchObject({ wi: t.wi(0, 'RI') });
    t.act({ t: 'toucherCase', k: 0, r: 2, c: 2 });
    expect(t.s.sel).toMatchObject({ wi: t.wi(0, 'FINALE') });
  });

  it('une case définition à deux définitions donne ▸ puis ▾', () => {
    // (0,1) ne porte que OFFRES ▾ ; (1,0) porte OR ▸ ; cherchons une case à deux définitions
    const pr = preparer(N)[0];
    const parCase = new Map();
    pr.mots.forEach((m, wi) => {
      const k = m.def.join(',');
      parCase.set(k, [...(parCase.get(k) || []), wi]);
    });
    const double = [...parCase.entries()].find(([, l]) => l.length === 2);
    if (!double) throw new Error('aucune case double dans la salle 1');
    const [r, c] = double[0].split(',').map(Number);
    const t = partie().act({ t: 'toucherCase', k: 0, r, c });
    const premier = t.s.sel && !('boss' in t.s.sel) ? t.s.sel.wi : -1;
    expect(N.rooms[0].words[premier].d).toBe('H');
    t.act({ t: 'toucherCase', k: 0, r, c });
    const second = t.s.sel && !('boss' in t.s.sel) ? t.s.sel.wi : -1;
    expect(N.rooms[0].words[second].d).toBe('V');
  });

  it('un mur (case définition vide) ne sélectionne rien', () => {
    const t = partie().act({ t: 'toucherCase', k: 0, r: 0, c: 0 });
    expect(t.s.sel).toBeNull();
  });

  it('les cases figées sont sautées et effacer recule d\'une case libre', () => {
    const t = partie().resoudre(0, 'OR');
    t.choisir(0, 'OFFRES'); // O déjà figé
    expect(t.s.sel).toMatchObject({ cur: [2, 1] });
    t.act({ t: 'lettre', ch: 'F' }).act({ t: 'lettre', ch: 'F' });
    expect(t.s.grid[0][P(3, 1)]).toBe('F');
    t.act({ t: 'effacer' });
    expect(t.s.grid[0][P(3, 1)]).toBeUndefined();
    t.act({ t: 'effacer' });
    expect(t.s.grid[0][P(2, 1)]).toBeUndefined();
    t.act({ t: 'effacer' }); // ne touche jamais au O figé
    expect(t.s.grid[0][P(1, 1)]).toBe('O');
  });

  it('taper sans sélection est refusé', () => {
    const t = partie().act({ t: 'lettre', ch: 'A' });
    expect(t.ev).toEqual([{ type: 'refus', raison: 'pasDeSelection' }]);
  });
});

describe('vérification immédiate', () => {
  it('mot juste : figé, monstre blessé, mot suivant sélectionné', () => {
    const t = partie().resoudre(0, 'BAR');
    const wi = t.wi(0, 'BAR');
    expect(t.s.solved[0][wi]).toBe(true);
    expect(t.s.lock[0][P(1, 4)]).toBe(true);
    expect(t.s.mon[0]).toBe(N.rooms[0].monster.hp - 1);
    expect(t.s.sel).not.toBeNull();
  });

  it('cascade : un mot croisé que cela complète correctement est validé', () => {
    const t = partie().resoudre(0, 'OR').resoudre(0, 'FINALE');
    // RI = R de OR + I de FINALE
    expect(t.s.solved[0][t.wi(0, 'RI')]).toBe(true);
    expect(t.ev.filter((e) => e.type === 'motJuste').map((e) => 'answer' in e && e.answer)).toEqual(['FINALE', 'RI']);
    expect(t.s.mon[0]).toBe(N.rooms[0].monster.hp - 3);
  });

  it('mot faux : -1 cœur, lettres non figées effacées, lettres figées gardées', () => {
    const t = partie().resoudre(0, 'OR').choisir(0, 'OFFRES').taper('OXXXXX');
    expect(t.s.pv).toBe(4);
    expect(t.ev[0]).toMatchObject({ type: 'motFaux', saisie: 'OXXXXX', coeurPerdu: true });
    expect(t.s.grid[0][P(1, 1)]).toBe('O');
    for (let r = 2; r <= 6; r++) expect(t.s.grid[0][P(r, 1)]).toBeUndefined();
    expect(t.s.sel).toMatchObject({ cur: [2, 1] });
  });

  it('monstre vaincu : une erreur ne coûte plus de cœur (personne ne frappe), mais elle compte', () => {
    const t = partie();
    for (const m of N.rooms[0].words) {
      if (t.s.mon[0] <= 0) break;
      t.resoudre(0, m.answer);
    }
    expect(t.s.mon[0]).toBeLessThanOrEqual(0);
    const reste = N.rooms[0].words.find((m) => !t.s.solved[0][t.wi(0, m.answer)]);
    expect(reste).toBeDefined();
    const faux = (/** @type {any} */ (reste)).answer.replace(/./g, (/** @type {string} */ c) => (c === 'Z' ? 'Y' : 'Z'));
    t.choisir(0, (/** @type {any} */ (reste)).answer).taper(faux);
    expect(t.ev[0]).toMatchObject({ type: 'motFaux', coeurPerdu: false, monstreMort: true });
    expect(t.s.pv).toBe(5);
    expect(t.s.erreurs[`0:${t.wi(0, (/** @type {any} */ (reste)).answer)}`]).toBe(1);
  });

  it('pénalité douce : la première erreur de chaque mot est gratuite', () => {
    const t = partie(configAvec({ penaliteDouce: true }));
    t.choisir(0, 'BAR').taper('BOX');
    expect(t.s.pv).toBe(5);
    expect(t.ev[0]).toMatchObject({ type: 'motFaux', coeurPerdu: false });
    t.taper('BOX');
    expect(t.s.pv).toBe(4);
    t.choisir(0, 'AIL').taper('AXE'); // autre mot : de nouveau gratuit
    expect(t.s.pv).toBe(4);
  });

  it('à 0 cœur, c\'est la défaite et plus rien ne bouge', () => {
    const t = partie().choisir(0, 'BAR');
    for (let i = 0; i < 5; i++) t.taper('BOX');
    expect(t.s.pv).toBe(0);
    expect(t.s.lost).toBe(true);
    expect(t.a('defaite')).toBe(true);
    const avant = t.s;
    t.act({ t: 'lettre', ch: 'A' });
    expect(t.s).toBe(avant);
    expect(t.ev).toEqual([{ type: 'refus', raison: 'partieFinie' }]);
  });
});

describe('monstre, clé, coffre, gemmes', () => {
  it('le monstre est vaincu quand ses PV tombent à 0, une seule fois', () => {
    const t = partie();
    viderSalle(t, 0);
    expect(t.s.mon[0]).toBe(0);
    expect(score(N, t.s, CONFIG).monstres).toBe(N.rooms[0].monster.points);
  });

  it('la clé fait tomber le cadenas, mais le monstre debout garde la porte', () => {
    const t = partie();
    expect(t.s.open).toBe(0);
    t.act({ t: 'toucherCase', k: 1, r: 1, c: 2 });
    expect(t.s.sel).toBeNull(); // salle 2 encore cachée
    t.resoudre(0, 'ELLE'); // clé en (3,6)
    expect(t.a('cadenas')).toBe(true);
    expect(t.a('porte')).toBe(false);
    expect(t.s.open).toBe(0);
    // Le monstre tombe : la porte s'ouvre, dans le même geste.
    for (const m of N.rooms[0].words) {
      if (t.s.mon[0] <= 0) break;
      if (!t.s.solved[0][t.wi(0, m.answer)]) t.resoudre(0, m.answer);
    }
    expect(t.s.mon[0]).toBe(0);
    expect(t.a('monstreVaincu')).toBe(true);
    expect(t.a('porte')).toBe(true);
    expect(t.s.open).toBe(1);
  });

  it('monstre vaincu d’abord : la clé ouvre la porte d’un coup, sans cadenas à part', () => {
    const t = partie();
    for (const m of N.rooms[0].words) {
      if (t.s.mon[0] <= 0) break;
      if (m.answer !== 'ELLE' && m.answer !== 'FINALE' && m.answer !== 'RE' && m.answer !== 'AIL' && m.answer !== 'ES' && !t.s.solved[0][t.wi(0, m.answer)]) t.resoudre(0, m.answer);
    }
    expect(t.s.mon[0]).toBe(0);
    expect(t.s.open).toBe(0);
    t.resoudre(0, 'ELLE');
    expect(t.a('porte')).toBe(true);
    expect(t.a('cadenas')).toBe(false);
    expect(t.s.open).toBe(1);
  });

  it('le coffre donne l\'objet de la salle', () => {
    const t = partie().resoudre(0, 'BAR'); // coffre (1,6)
    expect(t.a('coffre')).toBe(true);
    expect(t.s.inv.lanterne).toBe(2);
    expect(t.s.chest[0]).toBe(true);
  });

  it('chaque gemme figée donne sa lettre', () => {
    const t = partie().resoudre(0, 'ETUDES'); // gemmes (5,2) T et (5,3) U
    expect(gemmesRecoltees(N, t.s).sort()).toEqual(['T', 'U']);
    expect(t.ev.filter((e) => e.type === 'gemme')).toHaveLength(2);
  });
});

describe('fermeture des salles', () => {
  it('entrer dans la salle suivante avec des mots restants demande confirmation', () => {
    const t = partie().resoudre(0, 'ELLE');
    // La porte attend que le monstre tombe : on bat le rat, sans finir la salle.
    for (const m of N.rooms[0].words) {
      if (t.s.mon[0] <= 0) break;
      if (!t.s.solved[0][t.wi(0, m.answer)]) t.resoudre(0, m.answer);
    }
    expect(t.s.open).toBe(1);
    const restants = t.s.solved[0].filter((x) => !x).length;
    expect(restants).toBeGreaterThan(0);
    const avant = t.s;
    t.act({ t: 'toucherCase', k: 1, r: 1, c: 2 });
    expect(t.ev).toEqual([{ type: 'demandeFermeture', k: 1, restants, monstreDebout: false }]);
    expect(t.s.room).toBe(0);
    expect(t.s.sel).toEqual(avant.sel);
    t.act({ t: 'toucherCase', k: 1, r: 1, c: 2, confirme: true });
    expect(t.s.room).toBe(1);
    t.act({ t: 'toucherCase', k: 0, r: 2, c: 2 });
    expect(t.ev).toEqual([{ type: 'salleFermee' }]);
    expect(t.s.sel).toMatchObject({ k: 1 });
  });

  it('la flèche prévient AVANT de quitter une salle inachevée', () => {
    const t = partie().resoudre(0, 'ELLE');
    for (const m of N.rooms[0].words) {
      if (t.s.mon[0] <= 0) break;
      if (!t.s.solved[0][t.wi(0, m.answer)]) t.resoudre(0, m.answer);
    }
    const restants = t.s.solved[0].filter((x) => !x).length;
    t.act({ t: 'entrer', k: 2 });
    expect(t.ev).toEqual([]);
    t.act({ t: 'entrer', k: 1 });
    expect(t.ev).toEqual([{ type: 'demandeFermeture', k: 1, restants, monstreDebout: false }]);
    expect(t.s.room).toBe(0);
    t.act({ t: 'entrer', k: 1, confirme: true });
    expect(t.ev).toEqual([{ type: 'entree', k: 1 }]);
    expect(t.s.room).toBe(1);
    expect(t.s.sel).toBeNull();
    t.act({ t: 'entrer', k: 0 });
    expect(t.ev).toEqual([{ type: 'entree', k: 0 }]);
    expect(t.s.room).toBe(1);
  });

  it('une salle finie se referme sans confirmation', () => {
    const t = partie();
    viderSalle(t, 0);
    t.act({ t: 'toucherCase', k: 1, r: 1, c: 2 });
    expect(t.s.room).toBe(1);
    expect(t.ev).toEqual([]);
  });
});

describe('objets', () => {
  it('lanterne : révèle et fige la lettre sélectionnée, compte une aide', () => {
    const t = partie().choisir(0, 'BAR');
    t.act({ t: 'objet', nom: 'lanterne' });
    expect(t.s.lock[0][P(1, 4)]).toBe(true);
    expect(t.s.grid[0][P(1, 4)]).toBe('B');
    expect(t.s.inv.lanterne).toBe(0);
    expect(t.s.aides).toBe(1);
    expect(t.s.sel).toMatchObject({ cur: [1, 5] });
    t.act({ t: 'objet', nom: 'lanterne' });
    expect(t.ev).toEqual([{ type: 'refus', raison: 'pasDObjet' }]);
  });

  it('lanterne sur la dernière lettre : le mot est validé et le coffre s\'ouvre', () => {
    const t = partie().choisir(0, 'BAR');
    t.act({ t: 'lettre', ch: 'B' }).act({ t: 'lettre', ch: 'A' });
    t.act({ t: 'objet', nom: 'lanterne' });
    expect(t.s.solved[0][t.wi(0, 'BAR')]).toBe(true);
    expect(t.a('coffre')).toBe(true);
  });

  it('parchemin : révèle le mot sélectionné', () => {
    const t = partie(configAvec({ objetsDepart: { lanterne: 0, parchemin: 1, potion: 0 } }));
    t.choisir(0, 'FINALE').act({ t: 'objet', nom: 'parchemin' });
    expect(t.s.solved[0][t.wi(0, 'FINALE')]).toBe(true);
    expect(t.s.aides).toBe(1);
    expect(t.s.inv.parchemin).toBe(0);
  });

  it('potion : refusée en pleine forme, rend un cœur sinon, jamais au-delà du maximum', () => {
    const t = partie(configAvec({ objetsDepart: { lanterne: 0, parchemin: 0, potion: 2 } }));
    t.act({ t: 'objet', nom: 'potion' });
    expect(t.ev).toEqual([{ type: 'refus', raison: 'pleineForme' }]);
    t.choisir(0, 'BAR').taper('BOX');
    expect(t.s.pv).toBe(4);
    t.act({ t: 'objet', nom: 'potion' });
    expect(t.s.pv).toBe(5);
    expect(t.s.inv.potion).toBe(1);
  });
});

describe('boss', () => {
  /** @param {ReturnType<typeof partie>} t */
  function jusquAuBoss(t) {
    for (let k = 0; k < N.rooms.length; k++) viderSalle(t, k);
    expect(t.s.open).toBe(N.rooms.length);
    t.act({ t: 'toucherBoss', i: 0 });
    return t;
  }

  it('devant le gardien, on tape sans toucher de case (entrée, reprise, frappe)', () => {
    const t = partie();
    for (let k = 0; k < N.rooms.length; k++) viderSalle(t, k);
    t.act({ t: 'entrer', k: N.rooms.length, confirme: true });
    expect(t.s.sel).toEqual({ boss: true, i: 0 });
    t.act({ t: 'lettre', ch: N.boss.answer[0] });
    const repris = restaurer(JSON.parse(JSON.stringify(t.s)), N, CONFIG);
    expect(repris.sel).toEqual({ boss: true, i: 1 });
    t.s = { ...t.s, sel: null };
    t.act({ t: 'lettre', ch: N.boss.answer[1] });
    expect(t.s.bossT.slice(0, 2).join('')).toBe(N.boss.answer.slice(0, 2));
  });

  it('lanterne et parchemin n\'agissent pas sur le boss', () => {
    const t = jusquAuBoss(partie());
    t.act({ t: 'objet', nom: 'lanterne' });
    expect(t.ev).toEqual([{ type: 'refus', raison: 'lanterneBoss' }]);
  });

  it('une erreur coûte un cœur et efface la saisie', () => {
    const t = jusquAuBoss(partie());
    for (const ch of 'MINOTAURS') t.act({ t: 'lettre', ch });
    expect(t.ev[0]).toMatchObject({ type: 'bossFaux', saisie: 'MINOTAURS', coeurPerdu: true });
    expect(t.s.pv).toBe(4);
    expect(t.s.bossT.every((x) => x === '')).toBe(true);
    expect(t.s.sel).toEqual({ boss: true, i: 0 });
  });

  it('partie parfaite : victoire, score maximal et meilleur rang', () => {
    const t = jusquAuBoss(partie());
    for (const ch of N.boss.answer) t.act({ t: 'lettre', ch });
    expect(t.s.won).toBe(true);
    expect(t.a('victoire')).toBe(true);
    const sc = score(N, t.s, CONFIG);
    expect(sc.total).toBe(scoreMax(N, CONFIG));
    expect(sc.bonus).toBe(CONFIG.points.victoire + 5 * CONFIG.points.parCoeur);
    expect(rang(N, CONFIG, sc.total)).toBe('Maître de la crypte');
  });
});

describe('score', () => {
  it('1 par mot, 2 par coffre, 2 par gemme, plus les monstres vaincus', () => {
    const t = partie().resoudre(0, 'BAR').resoudre(0, 'ETUDES');
    // BAR, ETUDES, et peut-être des croisés validés en cascade
    const mots = t.s.solved[0].filter(Boolean).length;
    expect(score(N, t.s, CONFIG)).toEqual({ mots, coffres: 1, gemmes: 2, monstres: 0, bonus: 0, total: mots + 2 + 4 });
  });

  it('le rang dépend de la part du score maximal', () => {
    expect(rang(N, CONFIG, 0)).toBe('Porteur de torche');
    expect(rang(N, CONFIG, Math.ceil(scoreMax(N, CONFIG) * 0.5))).toBe('Graveur de runes');
  });
});

describe('pureté et sauvegarde', () => {
  /** @type {ReturnType<typeof partie>} */
  let t;
  beforeEach(() => {
    t = partie().resoudre(0, 'OR');
  });

  it('jouer ne modifie jamais l\'état reçu', () => {
    const avant = JSON.stringify(t.s);
    jouer(N, CONFIG, t.s, { t: 'lettre', ch: 'A' });
    jouer(N, CONFIG, t.s, { t: 'objet', nom: 'lanterne' });
    expect(JSON.stringify(t.s)).toBe(avant);
  });

  it('une sauvegarde JSON se reprend telle quelle (sans sélection)', () => {
    const repris = restaurer(JSON.parse(JSON.stringify(t.s)), N, CONFIG);
    expect(repris).toEqual({ ...t.s, sel: null });
  });

  it('une sauvegarde illisible, ancienne ou d\'un autre niveau repart de zéro', () => {
    const neuf = nouvellePartie(N, CONFIG);
    expect(restaurer(null, N, CONFIG)).toEqual(neuf);
    expect(restaurer('n\'importe quoi', N, CONFIG)).toEqual(neuf);
    expect(restaurer({ ...t.s, v: 0 }, N, CONFIG)).toEqual(neuf);
    expect(restaurer({ ...t.s, niveau: 'autre' }, N, CONFIG)).toEqual(neuf);
  });

  it('une sauvegarde d\'une grille refaite sous le même id repart de zéro', () => {
    const neuf = nouvellePartie(N, CONFIG);
    const k = t.s.lock.findIndex((l) => Object.keys(l).length > 0);
    expect(k).toBeGreaterThanOrEqual(0);
    const p = Object.keys(t.s.lock[k])[0];
    const faux = JSON.parse(JSON.stringify(t.s));
    faux.grid[k][p] = faux.grid[k][p] === 'Z' ? 'Y' : 'Z';
    expect(restaurer(faux, N, CONFIG)).toEqual(neuf);
    const dehors = JSON.parse(JSON.stringify(t.s));
    dehors.grid[0]['0,0'] = 'A';
    expect(restaurer(dehors, N, CONFIG)).toEqual(neuf);
  });

  it('la configuration règle cœurs et objets de départ', () => {
    const s = nouvellePartie(N, configAvec({ coeursDepart: 3, objetsDepart: { lanterne: 0, parchemin: 2, potion: 1 } }));
    expect(s.pv).toBe(3);
    expect(s.inv).toEqual({ lanterne: 0, parchemin: 2, potion: 1 });
  });
});
