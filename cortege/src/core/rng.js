// Hasard à graine : même graine, même partie. Aucun Math.random dans le cœur.

/** mulberry32 : renvoie une fonction qui donne un nombre dans [0, 1). */
export function mulberry32(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a 32 bits : transforme un texte en graine. */
export function hashText(s) {
  let h = 2166136261;
  for (const c of s) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** La date locale du joueur, au format AAAA-MM-JJ. */
export function localDate(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

/** Graine du défi du jour : la même pour tout le monde à cette date. */
export const dailySeed = (date) => hashText('cortege' + date);
