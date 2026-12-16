// Le combat contre le gardien (1.9.0) : démasqué, trois sceaux, et les pouvoirs.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { nouvellePartie, jouer, restaurer } from '../../crypte/engine/moteur.js';
import { CONFIG } from '../../crypte/engine/config.js';
import { GARDIENS, avecSceaux } from '../../crypte/engine/gardiens.js';

/** @typedef {import('../../crypte/engine/types.js').Niveau} Niveau */
/** @typedef {import('../../crypte/engine/types.js').Action} Action */
/** @typedef {import('../../crypte/engine/types.js').Evenement} Evenement */

/** @type {Niveau} */
const BRUT = JSON.parse(fs.readFileSync(fileURLToPath(new URL('./exemple.json', import.meta.url)), 'utf8'));
const SANS = avecSceaux(BRUT);
/** Le gardien de l'exemple (Minotaure), sans son pouvoir : le combat de base. */
const N0 = { ...SANS, boss: { ...SANS.boss, pouvoir: undefined } };

/** Une partie posée devant le gardien, son nom à trouver. @param {Niveau} N */
function devant(N, config = CONFIG) {
  const s = nouvellePartie(N, config);
  s.open = s.room = N.rooms.length;
  const t = {
    s,
    /** @type {Evenement[]} */
    ev: [],
    /** @param {Action} a */
    act(a) { const r = jouer(N, config, t.s, a); t.s = r.etat; t.ev = r.ev; return t; },
    /** @param {string} mot */
    taper(mot) { for (const ch of mot) t.act({ t: 'lettre', ch }); return t; },
    /** @param {string} type */
    a(type) { return t.ev.some((e) => e.type === type); },
  };
  t.act({ t: 'toucherBoss', i: 0 });
  return t;
}
/** Les lettres à taper pour un sceau : sa réponse sans la lettre imposée. @param {import('../../crypte/engine/types.js').Sceau} sc */
const aTaper = (sc) => [...sc.answer].filter((_, i) => !(sc.impose && sc.impose[0] === i)).join('');
/** @param {import('../../crypte/engine/types.js').Pouvoir} p */
const avec = (p) => ({ ...N0, boss: { ...N0.boss, pouvoir: p } });
const SC = /** @type {import('../../crypte/engine/types.js').Sceau[]} */ (N0.boss.sceaux);

describe('les données', () => {
  it('chaque gardien a trois sceaux, sans son nom, le dernier avec une lettre imposée juste', () => {
    for (const [nom, g] of Object.entries(GARDIENS)) {
      expect(g.sceaux.length, nom).toBe(3);
      for (const sc of g.sceaux) {
        expect(sc.answer, nom).toMatch(/^[A-Z]{5,10}$/);
        expect(sc.answer.includes(nom), nom).toBe(false);
      }
      const imp = /** @type {[number, string]} */ (g.sceaux[2].impose);
      expect(g.sceaux[2].answer[imp[0]], nom).toBe(imp[1]);
    }
  });
  it('les gardiens des donjons ont tous leurs sceaux', () => {
    for (const d of [1, 2, 3, 4]) {
      const pack = JSON.parse(fs.readFileSync(fileURLToPath(new URL(`../../crypte/niveaux/pack-${d}.json`, import.meta.url)), 'utf8'));
      for (const n of pack.niveaux || pack) expect(GARDIENS[n.boss.answer], n.boss.answer).toBeTruthy();
    }
  });
});

describe('sans sceaux (ancien combat)', () => {
  it('le nom suffit', () => {
    const t = devant(BRUT).taper(BRUT.boss.answer);
    expect(t.s.won).toBe(true);
  });
});

describe('démasqué', () => {
  it('le nom trouvé le démasque, sans le vaincre', () => {
    const t = devant(N0).taper(N0.boss.answer);
    expect(t.a('demasque')).toBe(true);
    expect(t.s.won).toBe(false);
    expect(t.s.demasque).toBe(true);
    expect(t.s.sceau).toBe(0);
    expect(t.s.sceauT).toEqual(Array(SC[0].answer.length).fill(''));
    expect(t.s.sel).toEqual({ boss: true, i: 0 });
  });

  it('trois sceaux brisés : victoire ; la lettre imposée est déjà là et se saute', () => {
    const t = devant(N0).taper(N0.boss.answer);
    t.taper(SC[0].answer);
    expect(t.ev).toContainEqual({ type: 'sceauBrise', n: 1 });
    t.taper(SC[1].answer);
    expect(t.s.sceau).toBe(2);
    const [pos, l] = /** @type {[number, string]} */ (SC[2].impose);
    expect((t.s.sceauT || [])[pos]).toBe(l);
    t.taper(aTaper(SC[2]));
    expect(t.s.won).toBe(true);
    expect(t.a('victoire')).toBe(true);
  });

  it('une erreur coûte un cœur et efface le sceau, sauf la lettre imposée', () => {
    const t = devant(N0).taper(N0.boss.answer).taper(SC[0].answer).taper(SC[1].answer);
    t.taper('Z'.repeat(aTaper(SC[2]).length));
    expect(t.ev[0]).toMatchObject({ type: 'sceauFaux', coeurPerdu: true });
    expect(t.s.pv).toBe(4);
    const [pos, l] = /** @type {[number, string]} */ (SC[2].impose);
    expect((t.s.sceauT || []).filter(Boolean)).toEqual([l]);
    expect((t.s.sceauT || [])[pos]).toBe(l);
    expect(t.s.sel).toEqual({ boss: true, i: pos === 0 ? 1 : 0 });
  });

  it('effacer ne touche pas à la lettre imposée', () => {
    const t = devant(N0).taper(N0.boss.answer).taper(SC[0].answer).taper(SC[1].answer);
    const [pos] = /** @type {[number, string]} */ (SC[2].impose);
    t.taper(SC[2].answer.slice(0, pos));
    for (let i = 0; i < 6; i++) t.act({ t: 'effacer' });
    expect((t.s.sceauT || [])[pos]).toBe(SC[2].answer[pos]);
    expect((t.s.sceauT || []).filter(Boolean).length).toBe(1);
  });

  it('la sauvegarde garde le combat', () => {
    const t = devant(N0).taper(N0.boss.answer).taper(SC[0].answer);
    const r = restaurer(JSON.parse(JSON.stringify(t.s)), N0, CONFIG);
    expect(r.demasque).toBe(true);
    expect(r.sceau).toBe(1);
  });
});

describe('pouvoirs', () => {
  it('Méduse pétrifie une case : on ne peut ni y écrire ni valider avant de la briser à coups de doigt', () => {
    const N = avec('pierre');
    const t = devant(N).taper(N.boss.answer);
    t.taper('Z'.repeat(SC[0].answer.length));
    const faux = /** @type {any} */ (t.ev.find((e) => e.type === 'sceauFaux'));
    expect(faux.pouvoir).toBe('pierre');
    const i = faux.i;
    expect(t.s.pierre).toEqual({ [i]: CONFIG.pouvoirs.pierre[N.difficulty - 1] });
    // On tape tout le mot : la case de pierre reste vide, rien n'est vérifié.
    t.taper([...SC[0].answer].filter((_, j) => j !== i).join(''));
    expect((t.s.sceauT || [])[i]).toBe('');
    expect(t.s.sceau).toBe(0);
    for (let n = CONFIG.pouvoirs.pierre[N.difficulty - 1]; n > 0; n--) {
      t.act({ t: 'toucherBoss', i });
      expect(t.ev).toContainEqual({ type: 'pierreFrappee', i, reste: n - 1 });
    }
    expect(t.s.pierre).toEqual({});
    expect(t.s.sel).toEqual({ boss: true, i });
    t.act({ t: 'lettre', ch: SC[0].answer[i] });
    expect(t.s.sceau).toBe(1);
  });

  it('la Sirène mélange le clavier jusqu’au prochain sceau brisé', () => {
    const N = avec('chant');
    const t = devant(N).taper(N.boss.answer).taper('Z'.repeat(SC[0].answer.length));
    expect(t.s.chant).toBe(true);
    t.taper(SC[0].answer);
    expect(t.s.chant).toBe(false);
  });

  it('le Dragon brûle la définition du sceau en cours', () => {
    const N = avec('feu');
    const t = devant(N).taper(N.boss.answer).taper('Z'.repeat(SC[0].answer.length));
    expect(t.s.brule).toBe(true);
    t.taper(SC[0].answer);
    expect(t.s.brule).toBe(false);
  });

  it('le Vampire mord à intervalle régulier, chaque sceau brisé relance le décompte', () => {
    const N = avec('sang');
    const soif = CONFIG.pouvoirs.soif[N.difficulty - 1];
    const t = devant(N);
    t.act({ t: 'temps', s: soif * 2 });
    expect(t.s.pv).toBe(5);            // pas avant d'être démasqué
    t.taper(N.boss.answer);
    expect(t.s.soif).toBe(soif);
    t.act({ t: 'temps', s: soif - 1 });
    expect(t.s.pv).toBe(5);
    t.act({ t: 'temps', s: 1 });
    expect(t.a('morsure')).toBe(true);
    expect(t.s.pv).toBe(4);
    expect(t.s.soif).toBe(soif);
    t.act({ t: 'temps', s: 10 });
    t.taper(SC[0].answer);
    expect(t.s.soif).toBe(soif);
    for (let i = 0; i < 4; i++) t.act({ t: 'temps', s: soif });
    expect(t.s.lost).toBe(true);
    expect(t.a('defaite')).toBe(true);
  });

  it('le Minotaure fait écrire à rebours jusqu’au prochain sceau brisé', () => {
    const N = avec('rebours');
    const t = devant(N).taper(N.boss.answer).taper('Z'.repeat(SC[0].answer.length));
    expect(t.s.rebours).toBe(true);
    const n = SC[0].answer.length;
    expect(t.s.sel).toEqual({ boss: true, i: n - 1 });
    t.taper([...SC[0].answer].reverse().join('').slice(0, 2));
    expect((t.s.sceauT || []).slice(n - 2)).toEqual([...SC[0].answer.slice(n - 2)]);
    expect(t.s.sel).toEqual({ boss: true, i: n - 3 });
    t.act({ t: 'effacer' });
    expect((t.s.sceauT || [])[n - 2]).toBe('');
    t.taper([...SC[0].answer].reverse().join('').slice(1));
    expect(t.s.sceau).toBe(1);
    expect(t.s.rebours).toBe(false);
  });

  it('la Manticore empoisonne : l’erreur suivante coûte deux cœurs', () => {
    const N = avec('poison');
    const t = devant(N).taper(N.boss.answer).taper('Z'.repeat(SC[0].answer.length));
    expect(t.s.pv).toBe(4);
    expect(t.s.poison).toBe(true);
    t.taper('Z'.repeat(SC[0].answer.length));
    expect(t.s.pv).toBe(2);
    expect(t.s.poison).toBe(true);
    t.taper(SC[0].answer);
    expect(t.s.poison).toBe(false);
  });

  it('Cerbère reforge le sceau d’avant sur une erreur', () => {
    const N = avec('reforge');
    const t = devant(N).taper(N.boss.answer).taper('Z'.repeat(SC[0].answer.length));
    expect(t.s.sceau).toBe(0);           // rien à reforger avant le premier sceau
    t.taper(SC[0].answer);
    expect(t.s.sceau).toBe(1);
    t.taper('Z'.repeat(SC[1].answer.length));
    expect(t.ev.find((e) => e.type === 'sceauFaux')).toMatchObject({ pouvoir: 'reforge' });
    expect(t.s.sceau).toBe(0);
    expect(t.s.sceauT).toEqual(Array(SC[0].answer.length).fill(''));
  });
});
