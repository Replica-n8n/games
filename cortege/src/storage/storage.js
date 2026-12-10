// Records et préférences, en UNE fiche localStorage avec un numéro de schéma.
// Tout passe par des try/catch : navigation privée ou stockage plein = le jeu
// continue, sans rien retenir.

const KEY = 'cortege';
export const SCHEMA = 1;
/** Jours de défi gardés (les plus récents). */
const KEEP_DAYS = 30;

const blank = () => ({
  schema: SCHEMA,
  best: 0,
  bestWave: 0,
  /** Record du défi par date locale : { 'AAAA-MM-JJ': score } */
  daily: {},
  prefs: { sound: true, slow: false },
  /** Ce qui se MONTRE une fois au lieu de s’écrire : le geste de départ, l’échange
   * de deux héros (montré jusqu’à 3 fois, tant que le joueur ne l’a pas fait). */
  seen: { geste: false, echange: false, demos: 0 },
});

/** Remet d'aplomb une fiche lue (ancienne, abîmée ou absente). */
export function normalize(raw) {
  const d = blank();
  if (!raw || typeof raw !== 'object') return d;
  const num = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  d.best = num(raw.best);
  d.bestWave = num(raw.bestWave);
  if (raw.daily && typeof raw.daily === 'object') {
    const days = Object.keys(raw.daily).filter((k) => /^\d{4}-\d\d-\d\d$/.test(k)).sort().slice(-KEEP_DAYS);
    for (const k of days) d.daily[k] = num(raw.daily[k]);
  }
  if (raw.seen && typeof raw.seen === "object") {
    d.seen.geste = raw.seen.geste === true;
    d.seen.echange = raw.seen.echange === true;
    d.seen.demos = Math.min(9, num(raw.seen.demos));
  }
  if (raw.prefs) { d.prefs.sound = raw.prefs.sound !== false; d.prefs.slow = raw.prefs.slow === true; }
  return d;
}

let data = blank();

export function load() {
  try { data = normalize(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { data = blank(); }
  return data;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* rien à faire */ }
}

export const get = () => data;

export function setPref(k, v) { data.prefs[k] = v; save(); }

/** Retient qu’une chose a été montrée (ou faite). */
export function setSeen(k, v) { data.seen[k] = v; save(); }

/**
 * Enregistre une fin de partie. Renvoie le record précédent et s'il est battu.
 * @param {{score:number, wave:number, daily:boolean, date:string}} r
 */
export function recordGame({ score, wave, daily, date }) {
  const prev = daily ? data.daily[date] || 0 : data.best;
  const rec = score > prev;
  if (rec) {
    if (daily) data.daily[date] = score; else data.best = score;
  }
  if (wave > data.bestWave) data.bestWave = wave;
  data = normalize(data);
  save();
  return { prev, rec };
}

