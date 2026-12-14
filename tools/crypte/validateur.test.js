import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validerNiveau } from './valider-niveau.js';

const brut = fs.readFileSync(fileURLToPath(new URL('../../crypte/niveaux/exemple.json', import.meta.url)), 'utf8');
/** @returns {any} une copie modifiable du niveau d'exemple */
const exemple = () => JSON.parse(brut);

/** Remplace une ligne de la salle k. @param {any} n @param {number} k @param {number} r @param {string} ligne */
const ligne = (n, k, r, ligne) => {
  n.rooms[k].rows[r] = ligne;
  return n;
};

/** @param {any} n @param {RegExp} attendu */
function refuse(n, attendu) {
  const err = validerNiveau(n);
  expect(err.some((e) => attendu.test(e)), err.join('\n') || '(aucune erreur)').toBe(true);
}

describe('validateur de niveaux', () => {
  it('accepte le niveau d\'exemple corrigé', () => {
    expect(validerNiveau(exemple())).toEqual([]);
  });

  it('refuse un mot présent deux fois (le doublon ON du POC)', () => {
    const n = exemple();
    const or = n.rooms[0].words.find((/** @type {any} */ w) => w.answer === 'OR');
    or.answer = 'ON';
    n.rooms[0].words.find((/** @type {any} */ w) => w.answer === 'RI').answer = 'NI';
    ligne(n, 0, 1, '#ON#BAR');
    refuse(n, /ON.*déjà présent/);
  });

  it('refuse une suite de lettres sans définition', () => {
    const n = exemple();
    n.rooms[0].words = n.rooms[0].words.filter((/** @type {any} */ w) => w.answer !== 'BAR');
    refuse(n, /suite horizontale qui part de 1,4/);
  });

  it('refuse une lettre qui n\'appartient à aucun mot', () => {
    const n = exemple();
    // (3,1) n'est couverte que par OFFRES
    n.rooms[0].words = n.rooms[0].words.filter((/** @type {any} */ w) => w.answer !== 'OFFRES');
    refuse(n, /3,1 n'appartient à aucun mot/);
  });

  it('refuse un croisement incohérent', () => {
    const n = exemple();
    n.rooms[0].words.find((/** @type {any} */ w) => w.answer === 'BAR').answer = 'BOR';
    refuse(n, /la case 1,5 contient A, pas O/);
  });

  it('refuse deux définitions dans le même sens sur une case', () => {
    const n = exemple();
    n.rooms[0].words.push({ d: 'H', r: 1, c: 1, answer: 'OR', clue: 'Encore' });
    refuse(n, /déjà une définition ▸/);
  });

  it('refuse un mot qui ne remplit pas toute sa suite', () => {
    const n = exemple();
    const w = n.rooms[0].words.find((/** @type {any} */ x) => x.answer === 'FINALE');
    w.answer = 'FINAL';
    refuse(n, /continue après sa dernière lettre/);
  });

  it('refuse des gemmes qui ne forment pas le mot du boss', () => {
    const n = exemple();
    n.boss.answer = 'MINOTAURES';
    refuse(n, /gemmes/);
  });

  it('refuse une clé, un coffre ou une gemme hors des cases lettres', () => {
    const n = exemple();
    n.rooms[0].chest = [0, 3];
    refuse(n, /le coffre \(0,3\) n'est pas sur une case lettre/);
  });

  it('refuse une gemme sur la case clé', () => {
    const n = exemple();
    n.rooms[0].gems[0] = n.rooms[0].key;
    refuse(n, /gemme est sur la case clé/);
  });

  it('refuse une définition trop longue pour une case', () => {
    const n = exemple();
    n.rooms[0].words[0].clue = 'Un deux trois quatre cinq six';
    refuse(n, /6 mots/);
  });

  it('refuse un monstre plus résistant que la salle n\'a de mots', () => {
    const n = exemple();
    n.rooms[1].monster.hp = 99;
    refuse(n, /99 PV/);
  });

  it('refuse un niveau mal formé (schéma)', () => {
    const n = exemple();
    n.difficulty = 7;
    n.rooms[0].rows[2] = '#finale';
    refuse(n, /schéma difficulty/);
    refuse(n, /schéma rooms\.0\.rows\.2/);
  });
});
