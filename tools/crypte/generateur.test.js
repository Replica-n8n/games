import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { chargerMots, REFUSES, normaliser } from './mots.mjs';
import { genererNiveau, alea, gabaritValide, emplacements, RANGS, monstreDeSalle } from './generateur.js';
import { MONSTRES as DESSINS } from '../../crypte/ui/dessins.js';
import { validerNiveau } from './valider-niveau.js';

const mots = chargerMots();
const gardiens = fs.readFileSync(new URL('./donnees/gardiens.txt', import.meta.url), 'utf8')
  .split('\n').map((l) => l.replace(/#.*/, '')).join(' ').split(/\s+/).filter(Boolean);
/** @param {number} graine @param {1|2|3|4} d */
const donjon = (graine, d) => genererNiveau({ graine, difficulte: d, mots, gardiens });

describe('listes de mots', () => {
  it('majuscules sans accents, 2 à 6 lettres, sans doublon ni mot refusé', () => {
    expect(normaliser('cœur')).toBe('COEUR');
    expect(normaliser('été')).toBe('ETE');
    const vus = new Set();
    for (const w of mots) {
      expect(w.m).toMatch(/^[A-Z]{2,6}$/);
      expect(REFUSES.has(w.m)).toBe(false);
      expect(vus.has(w.m)).toBe(false);
      vus.add(w.m);
    }
    expect(mots.length).toBeGreaterThan(5000);
  });
});

describe('gabarits', () => {
  it('refuse deux définitions intérieures côte à côte', () => {
    expect(gabaritValide(new Set([1 * 7 + 2, 1 * 7 + 3]))).toBeNull();
  });
  it('trouve les emplacements entre les définitions', () => {
    const S = emplacements(new Set([3 * 7 + 3]));
    expect(S.find((s) => s.d === 'H' && s.r === 3 && s.c === 1)?.cells).toHaveLength(2);
    expect(S.find((s) => s.d === 'H' && s.r === 3 && s.c === 4)?.cells).toHaveLength(3);
  });
});

describe('générateur', () => {
  it('le hasard à graine se rejoue', () => {
    const a = alea(7), b = alea(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('même graine, même donjon ; autre graine, autre donjon', () => {
    expect(JSON.stringify(donjon(3, 2))).toBe(JSON.stringify(donjon(3, 2)));
    expect(JSON.stringify(donjon(3, 2))).not.toBe(JSON.stringify(donjon(4, 2)));
  }, 30000); // quatre donjons : plus de 5 s quand la machine est chargée

  it('chaque donjon passe le validateur, à chaque difficulté', () => {
    for (const d of /** @type {const} */ ([1, 2, 3, 4])) {
      for (let g = 1; g <= 3; g++) {
        const N = donjon(g, d);
        expect(N).not.toBeNull();
        expect(validerNiveau(N, { brouillon: true, refuses: REFUSES })).toEqual([]);
      }
    }
  }, 60000);

  it('gemmes = lettres du gardien, deux ou trois par salle, jamais sur la clé ou le coffre', () => {
    const N = /** @type {import('../../crypte/engine/types.js').Niveau} */ (donjon(5, 3));
    const lettres = N.rooms.flatMap((rm) => rm.gems.map(([r, c]) => rm.rows[r][c]));
    expect(lettres.sort().join('')).toBe([...N.boss.answer].sort().join(''));
    for (const rm of N.rooms) {
      expect(rm.gems.length).toBeGreaterThanOrEqual(2);
      expect(rm.gems.length).toBeLessThanOrEqual(4);
      for (const g of rm.gems) {
        expect(g).not.toEqual(rm.key);
        expect(g).not.toEqual(rm.chest);
      }
    }
    expect(gardiens).toContain(N.boss.answer);
  });

  it('aucun mot du donjon n’est le nom du gardien', () => {
    const N = /** @type {import('../../crypte/engine/types.js').Niveau} */ (donjon(6, 4));
    for (const rm of N.rooms) for (const w of rm.words) expect(w.answer).not.toBe(N.boss.answer);
  });
});

describe('monstres des salles', () => {
  it('chaque monstre de salle a son dessin, et les points vont avec le rang', () => {
    RANGS.forEach((rang, k) => {
      expect(rang.length).toBeGreaterThanOrEqual(3);
      for (const m of rang) {
        expect(DESSINS).toHaveProperty([m.name]);
        expect(m.points).toBe(k + 2);
      }
    });
  });
  it('douze combinaisons sortent avant qu\'une revienne, chaque monstre sort, et la salle 1 change à chaque donjon', () => {
    const vus = new Set(), noms = new Set();
    for (let t = 0; t < 30; t++) [0, 1, 2].forEach((k) => noms.add(monstreDeSalle(k, t).name));
    expect(noms.size).toBe(RANGS.flat().length);
    for (let t = 0; t < 12; t++) {
      vus.add([0, 1, 2].map((k) => monstreDeSalle(k, t).name).join());
      expect(monstreDeSalle(0, t + 1).name).not.toBe(monstreDeSalle(0, t).name);
    }
    expect(vus.size).toBe(12);
  });
});

describe('gardiens', () => {
  it('chaque gardien du pack a son dessin, son énigme, et 6 à 10 lettres', async () => {
    const { GARDIENS } = await import('./pack.mjs');
    const enigmes = new Set(fs.readFileSync(new URL('./donnees/enigmes.tsv', import.meta.url), 'utf8')
      .split('\n').filter((l) => l.includes('\t')).map((l) => l.split('\t')[0].trim()));
    for (const g of GARDIENS) {
      const cle = g.charAt(0) + g.slice(1).toLowerCase();
      expect(DESSINS, g).toHaveProperty(cle);
      expect(enigmes.has(g), g).toBe(true);
      expect(g.length).toBeGreaterThanOrEqual(6);
      expect(g.length).toBeLessThanOrEqual(10);
    }
  });
});
