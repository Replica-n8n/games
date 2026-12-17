// Lettres & Dragons : l'écran. Toutes les règles sont dans engine/ (pur) ; ici on dessine
// l'état, on traduit les gestes en actions et les événements en effets.
import { nouvellePartie, restaurer, jouer, score, rang, gemmesRecoltees, cleGravee, nbSceaux } from './engine/moteur.js';
import { preparer, P, motsDeDefinition } from './engine/niveau.js';
import { CONFIG, configAvec } from './engine/config.js';
import { avecSceaux } from './engine/gardiens.js';
import { cleDuJour, donjonDuJour, statsVides, noterPartie, serie, texteResultat } from './engine/jour.js';
import * as D from './ui/dessins.js';

/** @typedef {import('./engine/types.js').Niveau} Niveau */
/** @typedef {import('./engine/types.js').Etat} Etat */
/** @typedef {import('./engine/types.js').Action} Action */
/** @typedef {import('./engine/types.js').Evenement} Evenement */

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
// Pages peut servir l'ancienne page avec le nouveau script : ce qui est neuf se crée ici.
/** @param {string} id @param {string} tag @param {string} cls @param {(el: HTMLElement) => void} poser */
function assurer(id, tag, cls, poser) {
  if (document.getElementById(id)) return;
  const el = document.createElement(tag);
  el.id = id;
  el.className = cls;
  poser(el);
}
assurer('niveaux', 'div', 'niveaux', (el) => $('bRegles').before(el));
assurer('bJour', 'button', 'jour principal', (el) => $('bJouer').before(el));
assurer('outils', 'div', 'outils', (el) => $('bRegles').before(el));
assurer('bStats', 'button', 'second', (el) => { el.textContent = 'Statistiques'; $('outils').append(el); });
assurer('bReglages', 'button', 'second', (el) => { el.textContent = 'Réglages'; $('outils').append(el); });
assurer('toast', 'div', 'toast', (el) => { el.setAttribute('role', 'status'); document.body.append(el); });
const CLE = 'crypte:partie';
/** La partie du donjon du jour, à part : elle ne touche pas à la campagne. */
const CLE_JOUR = 'crypte:jour';
const STATS = 'crypte:stats';
const REGLAGES = 'crypte:reglages';
const REGLES_VUES = 'crypte:regles';
/** Meilleur score de chaque donjon gagné, par id. */
const FAITS = 'crypte:faits';
const DIFS = /** @type {const} */ ([1, 2, 3, 4]);
const NOM_DIF = /** @type {Record<number, string>} */ ({ 1: 'Facile', 2: 'Moyen', 3: 'Difficile', 4: 'Expert' });
/** Les donjons du jeu, par difficulté (niveaux/pack-<d>.json). @type {Record<number, Niveau[]>} */
const PACKS = {};
const reduit = matchMedia('(prefers-reduced-motion: reduce)');

/** @type {Niveau} */
let N;
/** @type {Etat} */
let s;
/** Salle regardée ; N.rooms.length = le gardien. */
let vue = 0;
/** @type {'accueil'|'jeu'} */
let ecran = 'accueil';
/** La partie jouée : la campagne (une difficulté, un donjon) ou le donjon du jour. @type {'campagne'|'jour'} */
let mode = 'campagne';

/** @returns {any} */
const lire = (/** @type {string} */ cle, /** @type {any} */ defaut) => {
  try { const v = JSON.parse(localStorage.getItem(cle) || 'null'); return v ?? defaut; } catch { return defaut; }
};
const ecrire = (/** @type {string} */ cle, /** @type {any} */ v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* stockage plein ou refusé */ } };
/** Réglages du joueur : pénalité douce (pas de cœur perdu au premier essai raté d'un mot). Les
 * vibrations sont retirées (1.5.2, choix de Julie : son Pixel ne les rendait pas). */
const reglages = () => ({ douce: false, ...lire(REGLAGES, {}) });
const cfg = () => configAvec({ penaliteDouce: reglages().douce });
/** @returns {import('./engine/jour.js').Stats} */
const stats = () => ({ ...statsVides(), ...lire(STATS, {}) });
const aujourdhui = () => cleDuJour(new Date());

const NB = () => N.rooms.length;
const OBJETS = /** @type {const} */ (['lanterne', 'parchemin', 'potion']);
const NOM_OBJET = { lanterne: 'Lanterne', parchemin: 'Parchemin', potion: 'Potion' };
const DESSIN_OBJET = { lanterne: D.lanterne, parchemin: D.parchemin, potion: D.potion };

// ------------------------------------------------------------ sauvegarde

function sauver() {
  if (mode === 'jour') ecrire(CLE_JOUR, { date: aujourdhui(), id: N.id, etat: s, vue });
  else ecrire(CLE, { id: N.id, etat: s, vue });
}
/** Une partie rangée (campagne ou jour), si son donjon existe encore. @param {string} cle */
function lireSlot(cle) {
  const brut = lire(cle, null);
  const n = brut && typeof brut.id === 'string' ? trouver(brut.id) : undefined;
  if (!n) return null;
  if (cle === CLE_JOUR && brut.date !== aujourdhui()) return null;
  const e = restaurer(brut.etat, n, cfg());
  return { N: n, s: e, vue: Number.isInteger(brut.vue) ? Math.max(0, Math.min(brut.vue, e.open)) : e.room };
}
/** @param {'campagne'|'jour'} m */
function ouvrirSlot(m) {
  mode = m;
  const sl = lireSlot(m === 'jour' ? CLE_JOUR : CLE);
  if (sl) { N = sl.N; s = sl.s; vue = sl.vue; return; }
  choisirNiveau(m === 'jour' ? donjonDuJour(PACKS, aujourdhui()) : PACKS[1][0]);
}
/** @param {string} id */
const trouver = (id) => DIFS.flatMap((d) => PACKS[d]).find((n) => n.id === id);
/** Au démarrage : la campagne rangée (celle de la 1.x, sans id, est oubliée). */
function charger() { ouvrirSlot('campagne'); }
/** @param {Niveau} n */
function choisirNiveau(n) {
  N = n;
  s = nouvellePartie(N, cfg());
  vue = 0;
}
const enCours = (/** @type {Etat} */ e = s) => !e.won && !e.lost && (e.open > 0 || e.room > 0 || Object.keys(e.grid[0]).length > 0);
/** @returns {Record<string, number>} */
function faits() {
  try { return JSON.parse(localStorage.getItem(FAITS) || '{}') || {}; } catch { return {}; }
}
/** Le donjon à jouer dans une difficulté : le premier pas encore gagné, sinon le suivant de celui-ci. @param {number} d */
function prochain(d) {
  const f = faits(), l = PACKS[d];
  const libre = l.find((n) => !(n.id in f));
  if (libre) return libre;
  const i = l.findIndex((n) => n.id === N.id);
  return l[(i + 1) % l.length];
}
/** Les gardiens battus en campagne rejoignent les monstres des salles (idée de Julie, 1.6.0) :
 * dans chaque donjon, UNE salle, choisie par l'id du donjon, prend le nom et le dessin d'un
 * gardien vaincu (jamais celui de ce donjon). Points et vie ne changent pas : seul l'habit change.
 * @param {string} t */
const hache = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
/** @param {number} k */
function nomBete(k) {
  const base = N.rooms[k].monster.name;
  if (hache(N.id) % N.rooms.length !== k) return base;
  const pris = [...new Set(Object.keys(faits()).map((id) => trouver(id)?.boss.answer)
    .filter((g) => g && g !== N.boss.answer))].sort();
  return pris.length ? nomPropre(/** @type {string} */ (pris[hache(`${N.id}:${pris.length}`) % pris.length])) : base;
}
const numero = (/** @type {Niveau} */ n) => PACKS[n.difficulty].findIndex((x) => x.id === n.id) + 1;

// ------------------------------------------------------------ mise en page

/** La taille des cases se calcule : la grille entière doit tenir avec le couloir, l'indice et le clavier. */
function mesurer() {
  const W = innerWidth, H = innerHeight;
  const paysage = matchMedia('(orientation: landscape) and (max-height: 560px)').matches;
  const root = document.documentElement.style;
  let cs, kh;
  if (paysage) {
    kh = 40;
    cs = Math.floor((H - 12 - 6 - 12) / 7);
  } else {
    kh = H < 700 ? 42 : 46;
    const clavier = 3 * kh + 2 * 5 + 10;
    const reste = H - clavier - 54 - 16 - 8 - 140;
    cs = Math.min(Math.floor((Math.min(W, 520) - 16 - 6 - 12) / 7), Math.floor((reste - 6 - 12) / 7));
  }
  cs = Math.max(30, Math.min(cs, 58));
  root.setProperty('--cs', cs + 'px');
  root.setProperty('--kh', kh + 'px');
  return cs;
}

// ------------------------------------------------------------ dessin

let cleDecor = '';
let cleBete = '';
/** Ce que montraient les flèches au dernier rendu : un cadenas ne saute qu'au moment où il tombe. */
let verrous = { vue: -1, cle: false, mob: false, libre: false };

function rendre() {
  const nb = NB();
  const cs = mesurer();
  const sc = score(N, s, cfg());

  $('coeurs').innerHTML = Array.from({ length: CONFIG.coeursMax }, (_, i) => `<span>${D.coeur(i < s.pv)}</span>`).join('');
  $('coeurs').setAttribute('aria-label', `${s.pv} cœurs sur ${CONFIG.coeursMax}${s.poison && !s.won ? ', empoisonné' : ''}`);
  $('coeurs').classList.toggle('poison', !!s.poison && !s.won && !s.lost);
  $('salles').innerHTML = Array.from({ length: nb + 1 }, (_, k) => {
    const cls = [k === nb ? 'boss' : '', k <= s.open ? 'ouverte' : '', k < s.room ? 'fait' : '', k === vue ? 'ici' : ''].filter(Boolean).join(' ');
    return `<span class="${cls}"><i></i></span>`;
  }).join('');
  $('salles').setAttribute('aria-label', vue >= nb ? 'Le gardien' : `Salle ${vue + 1} sur ${nb}`);
  $('score').textContent = String(sc.total);
  $('ceinture').innerHTML = OBJETS.map((k) =>
    `<button class="obj${s.inv[k] ? '' : ' vide'}" data-objet="${k}" aria-label="${NOM_OBJET[k]} : ${s.inv[k]}"><span class="i">${DESSIN_OBJET[k]()}</span><b>${s.inv[k]}</b></button>`).join('');

  // Le couloir : la porte du fond, le monstre de la salle regardée.
  const porte = vue >= nb ? 'aucune' : s.open > vue ? 'ouverte' : 'fermee';
  const amb = D.AMBIANCE[N.difficulty] || 'salle';
  if (porte + amb !== cleDecor) { $('decor').innerHTML = D.couloir(porte, amb); cleDecor = porte + amb; }
  fleches(nb);
  const bete = $('bete');
  if (vue < nb) {
    const mo = N.rooms[vue].monster, nom = nomBete(vue);
    const mort = s.mon[vue] <= 0;
    const cle = `${N.id}:${vue}:${nom}:${mort}`;
    if (cle !== cleBete) { poserBete(bete, nom, mort ? 'battu' : 'normal'); cleBete = cle; }
    // className entier : efface aussi « frappe » et « touche » (un vaincu ne refait pas le geste).
    bete.className = 'bete' + (mort ? ' mort' : '') + (bete.querySelector('img.peint') ? ' peinte' : '');
    $('cible').innerHTML = `<div class="nom">${nom}</div><div class="pv" role="meter" aria-valuemin="0" aria-valuemax="${mo.hp}" aria-valuenow="${Math.max(0, s.mon[vue])}" aria-label="Points de vie"><i style="width:${(100 * Math.max(0, s.mon[vue])) / mo.hp}%"></i></div>`;
  } else {
    const cle = `boss:${s.won}:${!!s.demasque}`;
    if (cle !== cleBete) { poserBete(bete, nomPropre(N.boss.answer), s.won ? 'battu' : s.demasque ? 'normal' : 'ombre'); cleBete = cle; }
    bete.className = 'bete' + (s.won ? ' revele' : s.demasque ? '' : ' ombre') + (bete.querySelector('img.peint') ? ' peinte' : '');
    const nbS = nbSceaux(N, s);
    const vie = s.won ? 0 : nbS - (s.sceau || 0);
    $('cible').innerHTML = `<div class="nom">${s.won || s.demasque ? nomPropre(N.boss.answer) : 'Le gardien'}</div>`
      + (s.demasque && !s.won ? `<div class="pv" role="meter" aria-valuemin="0" aria-valuemax="${nbS}" aria-valuenow="${vie}" aria-label="Sceaux restants"><i style="width:${(100 * vie) / nbS}%"></i></div>` : '');
  }

  if (vue < nb) $('plateau').innerHTML = grille(vue);
  else $('plateau').innerHTML = panneauBoss();
  ajusterDefinitions(cs);
  $('indice').innerHTML = indice();
  $('clavier').classList.toggle('inactif', !s.sel || s.won || s.lost);
  clavier(vue >= nb && !!s.chant && !s.won && !s.lost);
  etatClavier(vue >= nb && !!s.demasque && !s.won && !s.lost);
}

const CRAPAUD = '<svg viewBox="0 0 40 32" aria-hidden="true"><ellipse cx="20" cy="21" rx="16" ry="10" fill="#5a9a3a" stroke="#1e3a12" stroke-width="2"/><circle cx="12" cy="11" r="6" fill="#6aaa44" stroke="#1e3a12" stroke-width="2"/><circle cx="28" cy="11" r="6" fill="#6aaa44" stroke="#1e3a12" stroke-width="2"/><circle cx="12" cy="11" r="2.6" fill="#1a1a10"/><circle cx="28" cy="11" r="2.6" fill="#1a1a10"/><path d="M11 23q9 6 18 0" fill="none" stroke="#1e3a12" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="18" r="1.6" fill="#3e7a2a"/><circle cx="26" cy="25" r="1.8" fill="#3e7a2a"/></svg>';
/**
 * Ce que les pouvoirs font au clavier (1.10.0) : gel du basilic, lettre prise et crapaud de la
 * sorcière, touche Effacer collée par l'araignée, encre du kraken (calque à frotter).
 * @param {boolean} combat
 */
function etatClavier(combat) {
  const cl = $('clavier');
  const cr = combat ? s.crapaud : undefined;
  cl.classList.toggle('fige', combat && !!s.fige);
  /** @type {NodeListOf<HTMLElement>} */ (cl.querySelectorAll('.k')).forEach((b) => {
    const k = b.dataset.k;
    const pris = !!cr && k === cr.l, saute = !!cr && k === cr.sur;
    b.classList.toggle('pris', pris);
    if (saute !== b.classList.contains('crapaud')) {
      b.classList.toggle('crapaud', saute);
      b.innerHTML = saute ? CRAPAUD : k === '⌫' ? EFFACER : /** @type {string} */ (k);
      b.setAttribute('aria-label', saute ? 'Le crapaud : touchez-le' : k === '⌫' ? 'Effacer' : /** @type {string} */ (k));
    }
    if (k === '⌫') b.classList.toggle('toile', combat && !!s.toile);
  });
  const en = $('encre');
  const n = cfg().pouvoirs.encre[N.difficulty - 1];
  en.hidden = !(combat && s.encre);
  if (combat && s.encre) {
    en.className = 'tache-encre ' + (s.encre.cote ? 'droite' : 'gauche');
    en.style.opacity = String(0.35 + (0.65 * s.encre.reste) / n);
  }
}

const RANGS_CLAVIER = ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN'];
let clavierMele = '';
/**
 * Le clavier, rangé ou mélangé par le chant de la Sirène (1.9.0) : les lettres changent de
 * place, chaque touche tape ce qu'elle montre. Le mélange suit la partie (même erreur, même
 * clavier : rien ne bouge à chaque rendu).
 * @param {boolean} chant
 */
function clavier(chant) {
  let l = RANGS_CLAVIER.join('');
  if (chant) {
    const a = [...l];
    let g = (N.seed + 31 * (s.sceau || 0) + 7 * Object.values(s.erreurs).reduce((x, y) => x + y, 0)) % 2147483646 + 1;
    const alea = () => ((g = (g * 16807) % 2147483647) / 2147483647);
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    l = a.join('');
  }
  if (l === clavierMele) return;
  clavierMele = l;
  const cl = $('clavier');
  cl.classList.toggle('chant', chant);
  /** @type {NodeListOf<HTMLElement>} */ (cl.querySelectorAll('.k:not(.large)')).forEach((b, i) => { b.dataset.k = l[i]; b.textContent = l[i]; });
}

/**
 * La flèche de droite porte deux cadenas tant que le passage est barré : celui de la clé
 * (or) et celui du monstre (fer griffé). Chacun saute quand sa condition tombe, puis la
 * flèche apparaît. La flèche de gauche porte un cadenas quand la salle d'avant est
 * refermée sans être finie.
 * @param {number} nb
 */
function fleches(nb) {
  const av = $('avancer'), vc = $('vCle'), vm = $('vMob');
  if (!vc.firstChild) { vc.innerHTML = D.cadenas('cle'); vm.innerHTML = D.cadenas('monstre'); $('vFerme').innerHTML = D.cadenas('ferme'); }
  // Salle finie : le grand bouton « Salle N » sous la grille avance déjà (indice()) ; la flèche
  // le doublait (vu par Julie). Elle ne reste que pour passer une salle ouverte mais pas finie.
  av.hidden = vue >= nb || suiteEnBas();
  if (vue < nb) {
    const cle = cleGravee(N, s, vue), mob = s.mon[vue] <= 0, libre = s.open > vue;
    if (verrous.vue !== vue) {
      for (const el of [vc, vm]) el.classList.remove('parti', 'refus');
      av.classList.remove('arrive');
    } else {
      if (cle && !verrous.cle) partir(vc);
      if (mob && !verrous.mob) partir(vm);
      if (libre && !verrous.libre) rejouer(av, 'arrive');
    }
    verrous = { vue, cle, mob, libre };
    vc.classList.toggle('ok', cle);
    vm.classList.toggle('ok', mob);
    av.classList.toggle('verrouille', !libre);
    av.classList.toggle('libre', libre);
    av.setAttribute('aria-label', libre ? (vue + 1 >= nb ? 'Vers le gardien' : `Vers la salle ${vue + 2}`)
      : `Passage fermé : ${[cle ? '' : 'il faut la clé', mob ? '' : 'le monstre le garde'].filter(Boolean).join(', ')}`);
  } else verrous = { vue, cle: false, mob: false, libre: false };
  const re = $('reculer');
  re.hidden = vue === 0;
  const scelle = vue > 0 && !s.solved[vue - 1].every(Boolean);
  re.classList.toggle('scelle', scelle);
  re.setAttribute('aria-label', scelle ? `Salle ${vue} refermée` : 'Salle précédente');
}

/** Les noms de gardiens s'écrivent sans accents dans la grille, avec à l'écran. */
const ACCENTS = /** @type {Record<string, string>} */ ({ ARAIGNEE: 'Araignée', CERBERE: 'Cerbère', CHIMERE: 'Chimère', SORCIERE: 'Sorcière', FANTOME: 'Fantôme', MEDUSE: 'Méduse', SIRENE: 'Sirène', LEVIATHAN: 'Léviathan' });
/** @param {string} mot */
const nomPropre = (mot) => ACCENTS[mot] || mot.charAt(0) + mot.slice(1).toLowerCase();

/** Les créatures au féminin : « Méduse est vaincue ». */
const FEMININS = new Set(['Méduse', 'Sirène', 'Chimère', 'Sorcière', 'Harpie', 'Manticore', 'Araignée', 'Gelée', 'Chauve-souris', 'Gargouille']);
/** @param {string} nom @param {string} mot */
const accord = (nom, mot) => (FEMININS.has(nom) ? mot + 'e' : mot);

/** @param {{blesse?: boolean}} [o] */
function dessinGardien(o) {
  return D.monstre(nomPropre(N.boss.answer), o);
}
/**
 * Pose un monstre dans sa boîte : son image peinte s'il en a une (1.6.0), sinon son SVG. Une
 * image introuvable est remplacée par le SVG (rien de vide à l'écran).
 * @param {HTMLElement} boite @param {string} nom @param {import('./ui/dessins.js').EtatPortrait} etat
 */
function poserBete(boite, nom, etat) {
  const svg = () => D.monstre(nom, { blesse: etat === 'battu' });
  const img = D.portrait(nom, etat);
  boite.innerHTML = img || svg();
  boite.classList.toggle('peinte', !!img);
  const f = img && D.format(nom);
  boite.style.aspectRatio = f ? String(f) : '';
  const el = boite.querySelector('img.peint');
  // Un battu descend d'autant que l'objet tombé devant lui dépasse sous son corps (D.chute).
  if (el instanceof HTMLElement && etat === 'battu' && D.chute(nom)) el.style.transform = `translateY(${D.chute(nom)}%)`;
  if (el) el.addEventListener('error', () => { boite.innerHTML = svg(); boite.classList.remove('peinte'); boite.style.aspectRatio = ''; }, { once: true });
}

/** @param {number} k */
function grille(k) {
  const rm = N.rooms[k];
  const pr = preparer(N)[k];
  const sel = s.sel && !('boss' in s.sel) && s.sel.k === k ? s.sel : null;
  const motSel = sel ? pr.mots[sel.wi] : null;
  const fermee = k < s.room;
  let h = `<div class="grille${fermee ? ' fermee' : ''}" role="grid" aria-label="Salle ${k + 1}">`;
  let murs = 0; // chaque case murée d'une salle reçoit un décor différent
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const p = P(r, c);
      if (rm.rows[r][c] === '#') {
        const defs = motsDeDefinition(N, k, r, c);
        if (!defs.length) { h += `<div class="c mur" aria-hidden="true">${D.mur(k * 3 + murs++)}</div>`; continue; }
        const on = !!sel && defs.includes(sel.wi);
        h += `<button class="c df${on ? ' on' : ''}" data-r="${r}" data-c="${c}">${defs.map((wi) => {
          const m = pr.mots[wi].mot;
          return `<div class="cl ${m.d}${s.solved[k][wi] ? ' fait' : ''}"><span>${m.clue}</span></div>`;
        }).join('')}</button>`;
        continue;
      }
      const cls = ['c', 'lt'];
      if (s.lock[k][p]) cls.push('ok');
      if (motSel && motSel.cells.some(([a, b]) => a === r && b === c)) cls.push('hl');
      if (sel && sel.cur[0] === r && sel.cur[1] === c) cls.push('cur');
      let ic = '';
      let quoi = '';
      if (pr.gemmes.has(p)) { ic = D.gemme(); quoi = ', gemme'; }
      if (pr.cle === p) { ic = D.cle(); quoi = ', clé'; }
      if (pr.coffre === p) { ic = D.coffre(); quoi = ', coffre'; }
      const l = s.grid[k][p] || '';
      h += `<button class="${cls.join(' ')}" data-r="${r}" data-c="${c}" aria-label="${l || 'vide'}${quoi}">${l}${ic ? `<span class="ic">${ic}</span>` : ''}</button>`;
    }
  }
  return h + '</div>';
}

function panneauBoss() {
  const sel = s.sel && 'boss' in s.sel ? s.sel : null;
  // Le squelette relevé ajoute un sceau, court.
  const sceaux = [...(N.boss.sceaux || []), ...(s.releve && N.boss.releve ? [N.boss.releve] : [])];
  const brises = s.won ? sceaux.length : s.sceau || 0;
  const ligne = sceaux.length ? `<div class="sceaux${s.demasque || s.won ? '' : ' dorment'}" aria-label="${brises} sceaux brisés sur ${sceaux.length}">${sceaux.map((_, i) =>
    `<span class="${i < brises ? 'brise' : i === brises && s.demasque ? 'ici' : ''}">${D.sceau(i < brises ? 'brise' : i === brises && s.demasque ? 'ici' : 'intact')}</span>`).join('')}</div>` : '<div class="sceaux"></div>';
  if (s.demasque && !s.won) {
    const sc = sceaux[s.sceau || 0];
    const t = s.sceauT || [];
    const cases = t.map((l, i) => {
      const cls = ['c', 'lt'];
      const im = !s.sansOr && sc.impose && sc.impose[0] === i;
      const pierre = s.pierre && s.pierre[i];
      if (im) cls.push('imposee');
      else if (pierre) cls.push('pierre');
      else if (sel) cls.push(sel.i === i ? 'cur' : 'hl');
      // Le fantôme : la case est remplie, la lettre ne se voit plus.
      const cache = !im && !!l && !!s.invisible;
      if (cache) cls.push('fantome');
      const quoi = im ? 'lettre donnée' : pierre ? `pierre, ${pierre} coup${pierre > 1 ? 's' : ''}` : cache ? 'lettre invisible' : l || 'vide';
      return `<button class="${cls.join(' ')}" data-boss="${i}"${pierre ? ` data-reste="${Math.min(pierre, 4)}"` : ''} aria-label="Lettre ${i + 1} : ${quoi}">${pierre || cache ? '' : l}</button>`;
    }).join('');
    // La Chimère : deux définitions, la vraie à la place `fausse` (1 ou 2).
    const deux = s.fausse ? [sc.clue, sc.leurre || '…'] : null;
    if (deux && s.fausse === 2) deux.reverse();
    const enigme = deux ? `<p class="enigme deux"><span>${deux[0]}</span><span>${deux[1]}</span></p>`
      : `<p class="enigme${s.brule ? ' brule' : ''}">${s.brule ? '' : sc.clue}</p>`;
    return `<div class="boss">${ligne}${enigme}<div class="cases" id="cases" style="--n:${t.length}">${cases}</div>${basSceau(sc)}</div>`;
  }
  if (s.won && sceaux.length) {
    const der = sceaux[sceaux.length - 1].answer;
    return `<div class="boss">${ligne}<p class="enigme">${nomPropre(N.boss.answer)} est ${accord(nomPropre(N.boss.answer), 'vaincu')}</p><div class="cases" id="cases" style="--n:${der.length}">${[...der].map((l) => `<span class="c lt ok">${l}</span>`).join('')}</div><div class="bas"></div></div>`;
  }
  const n = N.boss.answer.length;
  const got = gemmesRecoltees(N, s).sort();
  const cases = s.bossT.map((l, i) => {
    const cls = ['c', 'lt'];
    if (s.won) cls.push('ok');
    if (sel) cls.push(sel.i === i ? 'cur' : 'hl');
    return `<button class="${cls.join(' ')}" data-boss="${i}" aria-label="Lettre ${i + 1} : ${l || 'vide'}">${l}</button>`;
  }).join('');
  const gemmes = got.map((l) => `<span>${l}</span>`).join('') + '<span class="manque">?</span>'.repeat(Math.max(0, n - got.length));
  return `<div class="boss">${ligne}<p class="enigme">${N.boss.clue}</p><div class="cases" id="cases" style="--n:${n}">${cases}</div><div class="bas gemmes" style="--n:${n}" aria-label="Lettres des gemmes">${gemmes}</div></div>`;
}

/** La ligne du bas pendant un sceau : ce qui pèse sur lui. @param {import('./engine/types.js').Sceau} sc */
function basSceau(sc) {
  if (N.boss.pouvoir === 'sang') {
    const pas = cfg().pouvoirs.soif[N.difficulty - 1];
    return `<div class="bas soif"><span>Soif du vampire</span><span class="jauge"><i id="soif" style="width:${(100 * Math.max(0, s.soif ?? pas)) / pas}%"></i></span></div>`;
  }
  if (s.fige) return `<div class="bas fige">Clavier gelé : ${Math.ceil(s.fige)} s</div>`;
  if (s.crapaud) return `<div class="bas crapaud">Touchez le crapaud pour rendre le ${s.crapaud.l}</div>`;
  if (s.encre) return '<div class="bas encre">Frottez l’encre pour l’essuyer</div>';
  if (s.brule) return '<div class="bas cendre">La définition est en cendres</div>';
  if (s.pierre && Object.keys(s.pierre).length) return '<div class="bas pierre">Touchez la pierre pour la briser</div>';
  if (s.fausse) return '<div class="bas fausse">Une des deux définitions ment</div>';
  if (s.invisible) return '<div class="bas invisible">Vos lettres sont invisibles</div>';
  if (s.toile) return '<div class="bas toile">La toile colle la touche Effacer</div>';
  if (s.vol !== undefined) return `<div class="bas vol">${s.vol < (s.sceau || 0) ? 'Sans erreur, la harpie rend le cœur' : 'La harpie tient votre cœur'}</div>`;
  if (s.releve && (s.sceau || 0) >= (N.boss.sceaux || []).length) return '<div class="bas releve">Il s’est relevé : un dernier sceau</div>';
  if (s.chant) return '<div class="bas chant">Le chant a mélangé le clavier</div>';
  if (s.rebours) return '<div class="bas rebours">← Le mot s’écrit à rebours</div>';
  if (s.poison) return '<div class="bas poison">Poison : la prochaine erreur coûte deux cœurs</div>';
  if (sc.impose && s.sansOr) return '<div class="bas sansor">Le griffon garde la lettre d’or</div>';
  if (sc.impose) return '<div class="bas or">La lettre d’or est donnée</div>';
  return '<div class="bas"></div>';
}

/** Les secondes passent pour le vampire (jamais en pause, menu ouvert ou téléphone en veille). */
setInterval(() => {
  if (ecran !== 'jeu' || ouverte() || document.hidden || !N || vue < NB() || !s.demasque || s.won || s.lost) return;
  if (N.boss.pouvoir !== 'sang' && !s.fige) return;
  const gele = !!s.fige;
  const r = jouer(N, cfg(), s, { t: 'temps', s: 1 });
  s = r.etat;
  if (r.ev.length || gele) { sauver(); rendre(); effets(r.ev); return; }
  const j = document.getElementById('soif');
  if (j) j.style.width = `${(100 * Math.max(0, s.soif ?? 0)) / cfg().pouvoirs.soif[N.difficulty - 1]}%`;
}, 1000);

/** Le grand bouton « Salle N » remplace la barre des définitions : salle ouverte ET finie. */
function suiteEnBas() {
  return !s.won && !s.lost && vue < NB() && vue >= s.room && s.open > vue && s.solved[vue].every(Boolean);
}

/** Un cadenas qui saute, puis qui libère sa place : sinon, tombé mais toujours là, il poussait
 *  le cadenas restant sur le côté du rond (vu par Julie). @param {HTMLElement} el */
function partir(el) {
  rejouer(el, 'parti');
  el.addEventListener('animationend', () => el.classList.remove('parti'), { once: true });
}

function indice() {
  if (s.won) return '<span class="vide">La crypte est libre</span>';
  if (s.lost) return '<span class="vide">Vous êtes tombé</span>';
  if (vue < NB() && vue < s.room) return '<span class="vide">Salle refermée derrière vous</span>';
  if (suiteEnBas()) {
    const ou = vue + 1 >= NB() ? 'Affronter le gardien' : `Salle ${vue + 2}`;
    return `<button class="suite" data-suite>${ou}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;
  }
  if (s.sel && 'boss' in s.sel && s.demasque) {
    const n = nbSceaux(N, s), k = s.sceau || 0;
    const quel = k === n - 1 ? 'Dernier sceau' : ['Premier sceau', 'Deuxième sceau', 'Troisième sceau'][k] || `Sceau ${k + 1}`;
    return `<span class="fl">◆</span><span>${quel}</span><span class="nb">${(s.sceauT || []).length} lettres</span>`;
  }
  if (s.sel && 'boss' in s.sel) return `<span class="fl">☠</span><span>Son nom</span><span class="nb">${N.boss.answer.length} lettres</span>`;
  if (s.sel && s.sel.k === vue) {
    const m = preparer(N)[s.sel.k].mots[s.sel.wi].mot;
    return `<span class="fl">${m.d === 'H' ? '→' : '↓'}</span><span class="def${m.long ? ' longue' : ''}">${m.long || m.clue}</span><span class="nb">${m.answer.length} lettres</span>`;
  }
  return `<span class="vide">${vue >= NB() ? 'Touchez une case de son nom' : 'Touchez une case'}</span>`;
}

/** Taille de chaque définition, mesurée une fois par texte et par taille de case. @type {Map<string, number>} */
const tailles = new Map();
/** @param {number} cs */
function ajusterDefinitions(cs) {
  for (const cl of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('#plateau .cl'))) {
    const cle = `${cs}|${cl.parentElement?.childElementCount}|${cl.textContent}`;
    const deja = tailles.get(cle);
    if (deja) { cl.style.fontSize = deja + 'px'; continue; }
    let f = Math.min(11.5, cs * 0.25);
    cl.style.fontSize = f + 'px';
    while (f > 6.5 && deborde(cl)) { f -= 0.5; cl.style.fontSize = f + 'px'; }
    tailles.set(cle, f);
  }
}
/** @param {HTMLElement} cl */
function deborde(cl) {
  const r = document.createRange();
  r.selectNodeContents(/** @type {Node} */ (cl.firstElementChild));
  const t = r.getBoundingClientRect(), c = cl.getBoundingClientRect();
  return t.left < c.left - 0.5 || t.right > c.right - 4 || t.top < c.top - 0.5 || t.bottom > c.bottom + 0.5;
}

// ------------------------------------------------------------ jouer

/** @param {Action} a */
function agir(a) {
  const pvAvant = [...s.mon];
  const r = jouer(N, cfg(), s, a);
  s = r.etat;
  const dem = r.ev.find((e) => e.type === 'demandeFermeture');
  const ent = r.ev.find((e) => e.type === 'entree');
  if (ent && ent.type === 'entree') vue = ent.k;
  sauver();
  rendre();
  effets(r.ev, pvAvant);
  if (dem && dem.type === 'demandeFermeture') demanderFermeture(dem.k, dem.restants, dem.monstreDebout, a);
}

/** @param {number} k @param {number} restants @param {boolean} debout @param {Action} a */
function demanderFermeture(k, restants, debout, a) {
  const ici = k - s.room > 1 ? 'Les salles d’avant se refermeront' : `La salle ${s.room + 1} se refermera`;
  ouvrir(`<h2>Quitter la salle ${s.room + 1} ?</h2><p>${ici} pour de bon derrière vous. Il y reste <b>${restants} mot${restants > 1 ? 's' : ''}</b>${debout ? ' et son monstre est encore debout' : ''}.</p>`,
    [['Partir', () => agir(/** @type {Action} */ ({ ...a, confirme: true }))], ['Rester', null]]);
}

let minuteBulle = 0;
/** @param {string} texte @param {''|'bien'|'mal'} [ton] */
function dire(texte, ton = '') {
  const b = $('bulle');
  b.textContent = texte;
  b.className = 'bulle vu ' + ton;
  $('cible').classList.add('cache');
  clearTimeout(minuteBulle);
  minuteBulle = window.setTimeout(() => { b.className = 'bulle ' + ton; $('cible').classList.remove('cache'); }, 2600);
}

/** @param {HTMLElement|null} el @param {string} cls */
function rejouer(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

/** @param {Evenement[]} ev @param {number[]} pv  vie des monstres AVANT le geste : un monstre battu ne prend plus de coups */
function effets(ev, pv = [...s.mon]) {
  const dits = [];
  /** Les gemmes ramassées par ce geste : dites ensemble, à la fin, pour ce qu'elles sont. @type {string[]} */
  const gemmes = [];
  let ton = /** @type {''|'bien'|'mal'} */ ('');
  for (const e of ev) {
    switch (e.type) {
      case 'motJuste': {
        const touche = pv[e.k] > 0;
        if (touche) pv[e.k]--;
        if (e.k === vue && touche) {
          rejouer($('bete'), 'touche');
          const d = $('degat');
          d.textContent = '−1';
          rejouer(d, 'vu');
        }
        if (e.k === vue) {
          for (const [r, c] of preparer(N)[e.k].mots[e.wi].cells) {
            rejouer(document.querySelector(`#plateau [data-r="${r}"][data-c="${c}"]`), 'juste');
          }
        }
        break;
      }
      case 'monstreVaincu': dits.push(`${nomBete(e.k)} est ${accord(nomBete(e.k), 'vaincu')}`); ton = 'bien'; break;
      case 'motFaux':
        rejouer(document.querySelector('#plateau .grille'), 'secoue');
        if (e.coeurPerdu) { coupRecu(); dits.push('Ce n’est pas ça. Le monstre frappe'); }
        else if (e.monstreMort) dits.push('Ce n’est pas ça');
        else dits.push('Ce n’est pas ça. Premier essai pardonné');
        ton = 'mal';
        break;
      case 'coffre': {
        dits.push(`Coffre : ${NOM_OBJET[e.item].toLowerCase()}`);
        rejouer(document.querySelector(`[data-objet="${e.item}"]`), 'gagne');
        ton = 'bien';
        break;
      }
      case 'gemme': gemmes.push(e.lettre); ton = ton || 'bien'; break;
      case 'cadenas':
        dits.push(`Clé gravée. ${nomBete(e.k)} garde encore le passage`);
        ton = 'bien';
        break;
      case 'porte': dits.push(e.boss ? 'Le passage du gardien s’ouvre' : 'Le passage s’ouvre'); ton = 'bien'; break;
      case 'salleFermee': dits.push('Cette salle est refermée'); ton = 'mal'; break;
      case 'objetUtilise':
        dits.push({ lanterne: 'La lanterne révèle une lettre', parchemin: 'Le parchemin révèle le mot', potion: 'Un cœur retrouvé' }[e.item]);
        ton = 'bien';
        break;
      case 'refus':
        dits.push({
          pasDeSelection: 'Touchez d’abord une case',
          pasDObjet: 'Il n’en reste plus',
          lanterneBoss: 'La lanterne n’éclaire pas le gardien',
          parcheminBoss: 'Le parchemin ne dit pas son nom',
          pleineForme: 'Déjà en pleine forme',
          partieFinie: 'La partie est finie',
          caseFigee: 'Cette lettre est déjà gravée',
          fige: 'Le clavier est gelé',
          crapaud: 'Le crapaud a pris cette lettre',
          toile: 'La toile colle la touche Effacer',
        }[e.raison]);
        ton = 'mal';
        break;
      case 'bossFaux':
        rejouer(document.getElementById('cases'), 'secoue');
        if (e.coeurPerdu) coupRecu();
        dits.push('Le gardien rugit : ce n’est pas son nom');
        ton = 'mal';
        break;
      case 'demasque':
        dits.push(`${nomPropre(N.boss.answer)} ${accord(nomPropre(N.boss.answer), 'démasqué')} ! Brisez ses ${N.boss.sceaux ? N.boss.sceaux.length : 3} sceaux`);
        rejouer($('bete'), 'apparait');
        ton = 'bien';
        break;
      case 'sceauBrise': {
        rejouer($('bete'), 'touche');
        const d = $('degat');
        d.textContent = '−1';
        rejouer(d, 'vu');
        rejouer(/** @type {HTMLElement|null} */ (document.querySelector('.sceaux .brise:last-of-type')), 'casse');
        if (!s.won) dits.push(e.n === 1 ? 'Premier sceau brisé' : 'Encore un sceau brisé');
        ton = 'bien';
        break;
      }
      case 'sceauFaux':
        rejouer(document.getElementById('cases'), 'secoue');
        if (e.coeurPerdu) coupRecu();
        dits.push(/** @type {Record<string, string>} */ ({
          pierre: `${nomPropre(N.boss.answer)} vous regarde : une lettre devient pierre`,
          chant: `${nomPropre(N.boss.answer)} chante : le clavier se mélange`,
          feu: `${nomPropre(N.boss.answer)} crache : la définition brûle`,
          rebours: `${nomPropre(N.boss.answer)} charge : écrivez à rebours`,
          poison: `${nomPropre(N.boss.answer)} pique : son poison coule`,
          reforge: `${nomPropre(N.boss.answer)} : une tête reforge un sceau`,
          fausse: `${nomPropre(N.boss.answer)} ment : une des deux définitions est fausse`,
          crapaud: `${nomPropre(N.boss.answer)} jette un sort : le ${s.crapaud ? s.crapaud.l : ''} devient crapaud`,
          invisible: `${nomPropre(N.boss.answer)} souffle : vos lettres s’effacent`,
          fige: `${nomPropre(N.boss.answer)} vous fixe : le clavier gèle`,
          vol: `${nomPropre(N.boss.answer)} vole un cœur ! Brisez le sceau suivant sans erreur`,
          or: `${nomPropre(N.boss.answer)} reprend la lettre d’or`,
          encre: `${nomPropre(N.boss.answer)} crache son encre : frottez pour l’essuyer`,
          releve: `${nomPropre(N.boss.answer)} vous touche : il se relèvera`,
          toile: `${nomPropre(N.boss.answer)} tisse : la touche Effacer est collée`,
        })[e.pouvoir || ''] || 'Le gardien frappe : ce n’est pas ça');
        if (e.pouvoir) rejouer($('vue'), 'pouvoir-' + e.pouvoir);
        if (e.pouvoir === 'reforge') rejouer(/** @type {HTMLElement|null} */ (document.querySelector('.sceaux .ici')), 'casse');
        ton = 'mal';
        break;
      case 'pierreFrappee': {
        const c = /** @type {HTMLElement|null} */ (document.querySelector(`#cases [data-boss="${e.i}"]`));
        rejouer(c, e.reste ? 'frappee' : 'eclate');
        if (!e.reste) dits.push('La pierre se brise');
        break;
      }
      case 'crapaudPris': dits.push(`Le crapaud rend le ${e.l}`); ton = 'bien'; break;
      case 'encreEssuyee': dits.push('L’encre est essuyée'); ton = 'bien'; break;
      case 'degel': dits.push('Le clavier dégèle'); break;
      case 'rendu': dits.push(`${nomPropre(N.boss.answer)} lâche votre cœur`); ton = 'bien'; break;
      case 'releve':
        rejouer($('bete'), 'apparait');
        rejouer($('vue'), 'pouvoir-releve');
        dits.push(`${nomPropre(N.boss.answer)} se relève ! Un dernier sceau`);
        ton = 'mal';
        break;
      case 'morsure':
        coupRecu();
        rejouer($('vue'), 'pouvoir-sang');
        dits.push(`${nomPropre(N.boss.answer)} boit un cœur`);
        ton = 'mal';
        break;
      case 'victoire':
        dits.push(`${nomPropre(N.boss.answer)} est ${accord(nomPropre(N.boss.answer), 'vaincu')}`);
        ton = 'bien';
        setTimeout(() => fin(), reduit.matches ? 200 : 1100);
        break;
      case 'defaite':
        setTimeout(() => fin(), reduit.matches ? 200 : 900);
        break;
    }
  }
  if (gemmes.length) dits.push(`${gemmes.length > 1 ? 'Lettres' : 'Lettre'} du gardien : ${gemmes.join(', ')}`);
  if (dits.length) dire(dits.join(' · '), ton);
}

function coupRecu() {
  rejouer($('vue'), 'blesse');
  rejouer($('vue'), 'secoue');
  rejouer($('bete'), 'frappe');
  const perdu = $('coeurs').children[s.pv];
  if (perdu) rejouer(/** @type {HTMLElement} */ (perdu), 'perdu');
}

// ------------------------------------------------------------ fenêtres

/** @type {null|(() => void)} */
let auRefus = null;
/** @param {string} html @param {[string, null|(() => void)][]} boutons @param {() => void} [refus] */
function ouvrir(html, boutons, refus) {
  const carte = $('carte');
  carte.innerHTML = html + `<div class="btns">${boutons.map(([t], i) => `<button class="${i ? 'second' : 'principal'}" data-b="${i}">${t}</button>`).join('')}</div>`;
  $('voile').hidden = false;
  auRefus = refus || null;
  carte.querySelectorAll('[data-b]').forEach((b) => {
    b.addEventListener('click', () => {
      const f = boutons[Number(/** @type {HTMLElement} */ (b).dataset.b)][1];
      fermer(true);
      if (f) f();
    });
  });
  /** @type {HTMLElement|null} */ (carte.querySelector('[data-b="0"]'))?.focus();
}
const ouverte = () => !$('voile').hidden;
function fermer(parBouton = false) {
  $('voile').hidden = true;
  const f = auRefus;
  auRefus = null;
  if (!parBouton && f) f();
}

/** @param {() => void} [apres] */
function regles(apres) {
  const ic = (/** @type {string} */ svg) => `<span class="ic-l">${svg}</span>`;
  ouvrir(`<h2>Comment jouer</h2><ul>
<li>Chaque salle est une grille de mots fléchés. La flèche ▸ ou ▾ donne le sens du mot.</li>
<li>Touchez une case ou une définition, puis tapez. Touchez encore la case pour changer de sens.</li>
<li>Mot juste : il se grave et blesse le monstre. Mot faux : le monstre frappe, un cœur de moins. Vaincu, il ne frappe plus.</li>
<li>Deux cadenas ferment la flèche ▸ : ${ic(D.cle())} gravez la clé, et battez le monstre. Avancer referme la salle derrière vous.</li>
<li>${ic(D.coffre())} donne un objet : ${ic(D.lanterne())} une lettre, ${ic(D.parchemin())} un mot, ${ic(D.potion())} un cœur.</li>
<li>${ic(D.gemme())} Les gemmes donnent les lettres du nom du gardien.</li></ul>`, [['C’est parti', apres || null]], apres);
}

function ouvrirStats() {
  const st = stats();
  const f = faits();
  const tuile = (/** @type {string|number} */ v, /** @type {string} */ l) => `<div class="tuile"><b>${v}</b><span>${l}</span></div>`;
  const jours = Object.values(st.jours);
  ouvrir(`<h2>Statistiques</h2><div class="tuiles">
${tuile(st.jouees, 'parties')}
${tuile(st.jouees ? Math.round((100 * st.gagnees) / st.jouees) + ' %' : '-', 'victoires')}
${tuile(st.mots, 'mots gravés')}
${tuile(jours.filter((x) => x > 0).length, 'donjons du jour gagnés')}
${tuile(serie(st, aujourdhui()), 'jours d’affilée')}
${tuile(st.meilleure, 'meilleure série')}
</div><h3>Donjons gagnés</h3>${DIFS.map((d) => {
    const n = PACKS[d].filter((x) => x.id in f).length;
    const best = PACKS[d].reduce((a, x) => Math.max(a, f[x.id] || 0), 0);
    return `<div class="ligne"><span>${NOM_DIF[d]}</span><b>${n} / ${PACKS[d].length}${best ? ` · record ${best}` : ''}</b></div>`;
  }).join('')}`, [['Fermer', null]]);
}

/** @param {() => void} [apres] */
function ouvrirReglages(apres) {
  const r = reglages();
  const bascule = (/** @type {string} */ cle, /** @type {string} */ titre, /** @type {string} */ aide, /** @type {boolean} */ on) =>
    `<label class="bascule"><span><b>${titre}</b><small>${aide}</small></span><input type="checkbox" data-reglage="${cle}"${on ? ' checked' : ''}></label>`;
  ouvrir(`<h2>Réglages</h2>
${bascule('douce', 'Pénalité douce', 'Le premier essai raté d’un mot ne coûte pas de cœur', r.douce)}`, [['Fermer', apres || null]], apres);
  for (const i of /** @type {NodeListOf<HTMLInputElement>} */ (document.querySelectorAll('[data-reglage]'))) {
    i.addEventListener('change', () => ecrire(REGLAGES, { ...reglages(), [/** @type {string} */ (i.dataset.reglage)]: i.checked }));
  }
}

function pause() {
  ouvrir('<h2>Pause</h2>', [
    ['Reprendre', null],
    ['Comment jouer', () => regles()],
    ['Réglages', () => ouvrirReglages(pause)],
    ...(mode === 'jour' ? [] : /** @type {[string, () => void][]} */ ([['Recommencer', () => ouvrir('<h2>Recommencer ?</h2><p>La partie en cours sera effacée.</p>', [['Recommencer', nouvelle], ['Annuler', null]])]])),
    ['Accueil', accueil],
  ]);
}

/** La partie vient de finir : statistiques et donjons gagnés, une seule fois par partie. */
function noterFin() {
  const sc = score(N, s, cfg());
  if (mode === 'campagne' && s.won) {
    const f = faits();
    f[N.id] = Math.max(f[N.id] || 0, sc.total);
    ecrire(FAITS, f);
  }
  ecrire(STATS, noterPartie(stats(), { gagne: s.won, mots: sc.mots, score: sc.total, jour: mode === 'jour' ? aujourdhui() : undefined }));
}

/** Le texte à partager, façon Wordle. */
function resultat() {
  const [, m, j] = aujourdhui().split('-');
  const titre = mode === 'jour' ? `Lettres & Dragons · donjon du jour ${j}/${m} (${NOM_DIF[N.difficulty]})` : `Lettres & Dragons · ${NOM_DIF[N.difficulty]}, donjon ${numero(N)}`;
  return texteResultat(N, s, { titre, score: score(N, s, cfg()).total }) + '\n' + new URL('./', location.href).href;
}
function partager() {
  const texte = resultat();
  const copier = () => (navigator.clipboard ? navigator.clipboard.writeText(texte).then(() => annoncer('Résultat copié')) : Promise.reject()).catch(() => annoncer('Partage impossible ici'));
  if (navigator.share) navigator.share({ text: texte }).catch((e) => { if (e && e.name !== 'AbortError') copier(); });
  else copier();
}
let minuteToast = 0;
/** Un message bref en bas de l'écran, hors du jeu (l'accueil n'a pas de bulle). @param {string} texte */
function annoncer(texte) {
  const t = $('toast');
  t.textContent = texte;
  t.classList.add('vu');
  clearTimeout(minuteToast);
  minuteToast = window.setTimeout(() => t.classList.remove('vu'), 2200);
}

function fin(noter = true) {
  const sc = score(N, s, cfg());
  if (noter) noterFin();
  const pt = CONFIG.points;
  const l = (/** @type {string} */ t, /** @type {number} */ v) => `<div class="ligne"><span>${t}</span><b>${v}</b></div>`;
  ouvrir(`${mode === 'jour' ? '<p class="sur">Donjon du jour</p>' : ''}<h2>${s.won ? 'Victoire' : 'Vous êtes tombé'}</h2>
${l(`Mots gravés (${sc.mots})`, sc.mots * pt.mot)}
${l(`Coffres (${sc.coffres})`, sc.coffres * pt.coffre)}
${l(`Gemmes (${sc.gemmes})`, sc.gemmes * pt.gemme)}
${l('Monstres vaincus', sc.monstres)}
${s.won ? l(`Gardien et cœurs restants (${s.pv})`, sc.bonus) : ''}
<div class="ligne total"><span>Total</span><b>${sc.total}</b></div>
<p class="rang">${rang(N, cfg(), sc.total)}</p>
${s.aides ? `<p style="text-align:center;color:var(--doux)">${s.aides} aide${s.aides > 1 ? 's' : ''} utilisée${s.aides > 1 ? 's' : ''}</p>` : ''}`,
  mode === 'jour' ? [['Partager', () => { partager(); accueil(); }], ['Accueil', accueil]]
    : s.won ? [['Donjon suivant', () => lancer(prochain(N.difficulty))], ['Partager', () => { partager(); accueil(); }], ['Accueil', accueil]]
      : [['Réessayer', nouvelle], ['Accueil', accueil]]);
}

// ------------------------------------------------------------ écrans

function accueil() {
  ecran = 'accueil';
  $('jeu').hidden = true;
  $('accueil').hidden = false;
  $('titreVue').innerHTML = D.couloir('ouverte', 'salle') + '<div class="bete ombre"></div>';
  poserBete(/** @type {HTMLElement} */ ($('titreVue').querySelector('.bete')), nomPropre(N.boss.answer), 'ombre');
  const camp = lireSlot(CLE);
  const reprendre = !!camp && enCours(camp.s);
  $('bJouer').hidden = !reprendre;
  $('bJouer').className = 'second';
  if (camp) $('bJouer').innerHTML = `Reprendre<small>${NOM_DIF[camp.N.difficulty]} · donjon ${numero(camp.N)}</small>`;
  $('bNouvelle').hidden = true;
  // Le donjon du jour : à jouer, en cours, ou fini (son score, la série).
  const jr = lireSlot(CLE_JOUR);
  const nj = jr ? jr.N : donjonDuJour(PACKS, aujourdhui());
  const fini = !!jr && (jr.s.won || jr.s.lost);
  const st = stats();
  const sr = serie(st, aujourdhui());
  const etatJour = !jr || !enCours(jr.s) && !fini ? 'À jouer' : fini ? (jr.s.won ? `Gagné · ${score(jr.N, jr.s, cfg()).total} points` : 'Perdu · revenez demain') : 'En cours';
  $('bJour').className = 'jour' + (fini ? ' fait' : ' principal');
  $('bJour').innerHTML = `<span class="titre">Donjon du jour</span><small>${NOM_DIF[nj.difficulty]} · ${etatJour}${sr > 1 ? ` · ${sr} jours d’affilée` : ''}</small>`;
  const f = faits();
  $('niveaux').innerHTML = DIFS.map((d) => {
    const n = PACKS[d].filter((x) => x.id in f).length;
    return `<button class="niv" data-dif="${d}" aria-label="${NOM_DIF[d]} : ${n} donjons gagnés sur ${PACKS[d].length}"><b>${NOM_DIF[d]}</b><span class="crane">${'<i></i>'.repeat(d)}</span><small>${n} / ${PACKS[d].length}</small></button>`;
  }).join('');
  majInstaller();
  prendreMaj();
}

/** Le donjon du jour touché à l'accueil : on y entre, ou on revoit son résultat s'il est fini. */
function jour() {
  ouvrirSlot('jour');
  if (s.won || s.lost) { fin(false); return; }
  sauver();
  entrerJeu();
}

/** Une difficulté touchée à l'accueil : son prochain donjon, après confirmation s'il faut abandonner la partie en cours. @param {number} d */
function choisirDif(d) {
  ouvrirSlot('campagne');
  const n = prochain(d);
  if (enCours() && n.id !== N.id) {
    ouvrir(`<h2>Abandonner ?</h2><p>La partie en cours (${NOM_DIF[N.difficulty]}, donjon ${numero(N)}) sera perdue.</p>`, [['Abandonner', () => lancer(n)], ['Annuler', null]]);
    return;
  }
  if (n.id === N.id && enCours()) { entrerJeu(); return; }
  lancer(n);
}
/** @param {Niveau} n */
function lancer(n) {
  choisirNiveau(n);
  sauver();
  ecran = 'accueil';
  entrerJeu();
}

function entrerJeu() {
  if (s.won || s.lost) {
    if (mode === 'jour') { fin(false); return; }
    nouvelle();
    return;
  }
  ecran = 'jeu';
  $('accueil').hidden = true;
  $('jeu').hidden = false;
  cleDecor = cleBete = '';
  rendre();
  let vu = false;
  try { vu = !!localStorage.getItem(REGLES_VUES); } catch { vu = true; }
  if (!vu) {
    try { localStorage.setItem(REGLES_VUES, '1'); } catch { /* rien */ }
    regles();
  }
}

function nouvelle() {
  s = nouvellePartie(N, cfg());
  vue = 0;
  sauver();
  ecran = 'accueil';
  entrerJeu();
}

/** @param {number} k */
function regarder(k) {
  if (k < 0 || k > s.open || k > NB()) return;
  vue = k;
  sauver();
  rendre();
}

// ------------------------------------------------------------ gestes

$('jeu').addEventListener('click', (e) => {
  const t = /** @type {HTMLElement} */ (e.target);
  const ob = /** @type {HTMLElement|null} */ (t.closest('[data-objet]'));
  if (ob) { agir({ t: 'objet', nom: /** @type {any} */ (ob.dataset.objet) }); return; }
  if (t.closest('[data-suite]')) { avancer(); return; }
  const bo = /** @type {HTMLElement|null} */ (t.closest('[data-boss]'));
  if (bo) { agir({ t: 'toucherBoss', i: Number(bo.dataset.boss) }); return; }
  const cel = /** @type {HTMLElement|null} */ (t.closest('#plateau [data-r]'));
  if (cel) { agir({ t: 'toucherCase', k: vue, r: Number(cel.dataset.r), c: Number(cel.dataset.c) }); return; }
  const k = /** @type {HTMLElement|null} */ (t.closest('[data-k]'));
  if (k && k.classList.contains('crapaud')) { agir({ t: 'crapaud' }); return; }
  if (k) { k.dataset.k === '⌫' ? agir({ t: 'effacer' }) : agir({ t: 'lettre', ch: /** @type {string} */ (k.dataset.k) }); }
});
function avancer() {
  if (vue >= NB()) return;
  if (s.open > vue) { agir({ t: 'entrer', k: vue + 1 }); return; }
  if (!cleGravee(N, s, vue)) {
    rejouer($('vCle'), 'refus');
    const [r, c] = N.rooms[vue].key;
    rejouer(document.querySelector(`#plateau [data-r="${r}"][data-c="${c}"]`), 'montre');
    dire('Il faut la clé', 'mal');
    return;
  }
  rejouer($('vMob'), 'refus');
  rejouer($('bete'), 'frappe');
  dire(`${nomBete(vue)} garde le passage`, 'mal');
}
$('avancer').addEventListener('click', avancer);
$('reculer').addEventListener('click', () => {
  if (vue > 0 && !s.solved[vue - 1].every(Boolean)) {
    rejouer($('vFerme'), 'refus');
    dire(`La salle ${vue} est refermée`, 'mal');
    return;
  }
  regarder(vue - 1);
});
$('bMenu').addEventListener('click', pause);
$('bJouer').addEventListener('click', () => { ouvrirSlot('campagne'); entrerJeu(); });
$('bJour').addEventListener('click', jour);
$('bStats').addEventListener('click', ouvrirStats);
$('bReglages').addEventListener('click', () => ouvrirReglages());
$('niveaux').addEventListener('click', (e) => {
  const b = /** @type {HTMLElement|null} */ (/** @type {HTMLElement} */ (e.target).closest('[data-dif]'));
  if (b) choisirDif(Number(b.dataset.dif));
});
$('bNouvelle').addEventListener('click', () => ouvrir('<h2>Nouvelle partie ?</h2><p>La partie en cours sera effacée.</p>', [['Recommencer', nouvelle], ['Annuler', null]]));
$('bRegles').addEventListener('click', () => regles());
$('instBtn').addEventListener('click', installer);
$('bMaj').addEventListener('click', () => location.reload());
$('voile').addEventListener('click', (e) => { if (e.target === $('voile')) fermer(); });

const EFFACER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11v14H9l-6-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9l5 6m0-6l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
$('clavier').innerHTML = ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN⌫'].map((rg) => `<div class="rang">${[...rg].map((k) =>
  k === '⌫' ? `<button class="k large" data-k="⌫" aria-label="Effacer">${EFFACER}</button>` : `<button class="k" data-k="${k}">${k}</button>`).join('')}</div>`).join('')
  + '<div id="encre" class="tache-encre" hidden aria-label="Encre du kraken : frottez pour l’essuyer"></div>';
{
  // L'encre du kraken s'essuie en frottant : un coup tous les 45 px parcourus du doigt.
  const en = $('encre');
  let x = 0, y = 0, fait = 0, tient = false;
  en.addEventListener('pointerdown', (e) => { tient = true; x = e.clientX; y = e.clientY; fait = 0; en.setPointerCapture(e.pointerId); e.preventDefault(); });
  en.addEventListener('pointermove', (e) => {
    if (!tient) return;
    fait += Math.hypot(e.clientX - x, e.clientY - y);
    x = e.clientX; y = e.clientY;
    while (fait >= 45 && s.encre) { fait -= 45; agir({ t: 'essuyer' }); }
  });
  const lacher = () => { tient = false; };
  en.addEventListener('pointerup', lacher);
  en.addEventListener('pointercancel', lacher);
}

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (ouverte()) fermer(); else if (ecran === 'jeu') pause(); return; }
  if (ecran !== 'jeu' || ouverte() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Backspace') { e.preventDefault(); agir({ t: 'effacer' }); return; }
  const ch = e.key.normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (/^[a-zA-Z]$/.test(ch)) agir({ t: 'lettre', ch: ch.toUpperCase() });
});

addEventListener('resize', () => { if (ecran === 'jeu') rendre(); });
addEventListener('dblclick', (e) => e.preventDefault());

/* Le geste retour d'Android : pendant une partie, il ouvre la pause (ou ferme la fenêtre
   ouverte), un second la referme. Hors partie, il quitte d'un coup. Deux entrées
   d'historique « gardes », posées sur un TOUCHER, jamais dans `popstate` : Chrome saute
   au retour une entrée posée sans geste. */
(function () {
  const enPartie = () => ecran === 'jeu' && !s.won && !s.lost;
  const niveau = () => (history.state && history.state.garde) || 0;
  let dernier = niveau();
  function poser() { if (!enPartie()) return; while (niveau() < 2) history.pushState({ garde: niveau() + 1 }, ''); dernier = 2; }
  addEventListener('pointerdown', poser, true);
  addEventListener('keydown', poser, true);
  addEventListener('popstate', () => {
    const n = niveau(), recule = n < dernier;
    dernier = n;
    if (!recule) return;
    if (!enPartie()) { history.go(-(n + 1)); return; }
    if (ouverte()) fermer();
    else pause();
  });
})();

// ------------------------------------------------------------ installation

/** @type {any} */
let invitation = null;
const installe = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || /** @type {any} */ (navigator).standalone === true;
function majInstaller() {
  $('instBtn').hidden = installe();
  if (installe()) $('instAide').hidden = true;
}
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invitation = e; majInstaller(); });
addEventListener('appinstalled', () => { invitation = null; majInstaller(); });
function installer() {
  if (invitation) {
    const i = invitation;
    invitation = null;
    i.prompt();
    if (i.userChoice && i.userChoice.then) i.userChoice.then(majInstaller, majInstaller);
    return;
  }
  const a = $('instAide');
  a.textContent = /iPhone|iPad|iPod/.test(navigator.userAgent)
    ? 'Touchez Partager, puis « Sur l’écran d’accueil ».'
    : 'Ouvrez le menu du navigateur, puis « Ajouter à l’écran d’accueil ».';
  a.hidden = !a.hidden;
}

// ------------------------------------------------------------ mise à jour

/* Un rechargement ne redemande pas sw.js : il faut update(). La nouvelle version ne se
   prend qu'à l'accueil, jamais en pleine partie : un bouton la propose. */
let majPrete = false;
function prendreMaj() { if (majPrete && ecran === 'accueil') $('bMaj').hidden = false; }
if ('serviceWorker' in navigator) {
  const avait = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (avait) { majPrete = true; prendreMaj(); } });
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    const maj = () => reg.update().catch(() => {});
    maj();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) maj(); });
  }).catch(() => {});
  navigator.serviceWorker.ready.then((reg) => {
    if (!reg.active) return;
    const canal = new MessageChannel();
    canal.port1.onmessage = (e) => { $('version').textContent = 'Version ' + String(e.data).replace(/^crypte-/, ''); };
    reg.active.postMessage('version', [canal.port2]);
  }).catch(() => {});
}

// ------------------------------------------------------------ départ

await Promise.all(DIFS.map(async (d) => { PACKS[d] = (await (await fetch(`niveaux/pack-${d}.json`)).json()).map(avecSceaux); }));
// Les définitions se mesurent avec la vraie police : mesurées avant, elles débordent.
if (document.fonts) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))]);
if (document.fonts) document.fonts.addEventListener('loadingdone', () => { tailles.clear(); if (ecran === 'jeu') rendre(); });
charger();
accueil();
document.body.dataset.pret = '1';
// Pour les bancs : lire l'état sans toucher au jeu.
/** @type {any} */ (window).__crypte = { etat: () => s, vue: () => vue, niveau: () => N, mode: () => mode, resultat };
