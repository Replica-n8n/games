import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cleDuJour, numeroDuJour, donjonDuJour, statsVides, noterPartie, serie, texteResultat, DIF_DU_JOUR } from '../../crypte/engine/jour.js';
import { nouvellePartie } from '../../crypte/engine/moteur.js';
import { CONFIG } from '../../crypte/engine/config.js';

/** @type {Record<number, any[]>} */
const PACKS = {};
for (const d of [1, 2, 3, 4]) PACKS[d] = JSON.parse(fs.readFileSync(fileURLToPath(new URL(`../../crypte/niveaux/pack-${d}.json`, import.meta.url)), 'utf8'));
const jourN = (/** @type {number} */ n) => { const d = new Date(Date.UTC(2026, 0, 1) + n * 86400000); return d.toISOString().slice(0, 10); };

describe('donjon du jour', () => {
  it('la date locale, et son numéro', () => {
    expect(cleDuJour(new Date(2026, 11, 14, 23, 59))).toBe('2026-12-14');
    expect(numeroDuJour('2026-01-01')).toBe(0);
    expect(numeroDuJour('2027-01-01')).toBe(365);
  });

  it('même date, même donjon ; la difficulté suit le jour de la semaine', () => {
    expect(donjonDuJour(PACKS, '2026-12-14').id).toBe(donjonDuJour(PACKS, '2026-12-14').id);
    expect(donjonDuJour(PACKS, '2026-12-14').difficulty).toBe(1); // lundi
    expect(donjonDuJour(PACKS, '2026-12-20').difficulty).toBe(4); // dimanche
    expect(DIF_DU_JOUR.length).toBe(7);
  });

  it('jamais le même donjon deux jours de suite, et tous les donjons finissent par sortir', () => {
    const vus = new Set();
    for (let n = 0; n < 400; n++) {
      const a = donjonDuJour(PACKS, jourN(n)), b = donjonDuJour(PACKS, jourN(n + 1));
      expect(a.id).not.toBe(b.id);
      vus.add(a.id);
    }
    expect(vus.size).toBe(30);
  });
});

describe('statistiques', () => {
  it('une série compte les jours gagnés d’affilée, et tient tant qu’aujourd’hui n’est pas raté', () => {
    let st = statsVides();
    st = noterPartie(st, { gagne: true, mots: 30, score: 80, jour: '2026-12-12' });
    st = noterPartie(st, { gagne: true, mots: 30, score: 70, jour: '2026-12-13' });
    expect(serie(st, '2026-12-14')).toBe(2);
    st = noterPartie(st, { gagne: true, mots: 30, score: 90, jour: '2026-12-14' });
    expect(serie(st, '2026-12-14')).toBe(3);
    expect(st.meilleure).toBe(3);
    st = noterPartie(st, { gagne: false, mots: 5, score: 12, jour: '2026-12-15' });
    expect(serie(st, '2026-12-15')).toBe(0);
    expect(st.meilleure).toBe(3);
    expect(st).toMatchObject({ jouees: 4, gagnees: 3, mots: 95 });
  });

  it('une partie de campagne ne touche pas aux jours', () => {
    const st = noterPartie(statsVides(), { gagne: true, mots: 40, score: 99 });
    expect(st.jours).toEqual({});
    expect(st.gagnees).toBe(1);
  });
});

describe('partage', () => {
  it('une ligne par salle, un carré par mot, aucune lettre', () => {
    const N = PACKS[1][0];
    const s = nouvellePartie(N, CONFIG);
    s.solved[0] = s.solved[0].map(() => true);
    s.erreurs['0:0'] = 1;
    s.mon[0] = 0;
    const t = texteResultat(N, s, { titre: 'Titre', score: 42 });
    const l = t.split('\n');
    expect(l[0]).toBe('Titre');
    expect(l[1]).toBe('🟨' + '🟩'.repeat(N.rooms[0].words.length - 1) + ' 💀');
    expect(l[2]).toBe('⬛'.repeat(N.rooms[1].words.length));
    expect(t).toContain('42 points');
    for (const rm of N.rooms) for (const w of rm.words) expect(t).not.toContain(w.answer);
  });
});
