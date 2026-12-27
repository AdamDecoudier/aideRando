// Tout reste sur l'appareil. Une clé par rando : deux onglets ne s'écrasent pas entre eux.
import { TYPES } from './modele.js';
const PREFIXE = 'aiderando.rando.';
const REGLAGES = 'aiderando.reglages';

export const nouvelId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
const lire = (cle) => { try { return JSON.parse(localStorage.getItem(cle)); } catch { return null; } };

export const lireRando = (id) => lire(PREFIXE + id);
export function listerRandos() {
  return Object.keys(localStorage).filter((k) => k.startsWith(PREFIXE)).map(lire).filter(Boolean)
    .sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
}
export function ecrireRando(r, maj = Date.now()) { localStorage.setItem(PREFIXE + r.id, JSON.stringify({ ...r, maj })); }
export const supprimerRando = (id) => localStorage.removeItem(PREFIXE + id);

export function lireReglages() {
  const r = lire(REGLAGES) || {};
  const seuils = Object.fromEntries(Object.entries(TYPES).map(([k, t]) => [k, {
    km: Number(r.seuils?.[k]?.km) || t.km, dplus: Number(r.seuils?.[k]?.dplus) || t.dplus,
  }]));
  return { club: '', export: 0, ...r, seuils, perso: Array.isArray(r.perso) ? r.perso : [] };
}
export const ecrireReglages = (r) => localStorage.setItem(REGLAGES, JSON.stringify(r));

// Restaure sans jamais remplacer une rando plus récente sur le téléphone.
export function restaurer({ randos, reglages }) {
  let restaurees = 0;
  for (const r of randos) {
    const locale = lireRando(r.id);
    if (locale && (locale.maj || 0) >= (r.maj || 0)) continue;
    ecrireRando(r, r.maj);
    restaurees++;
  }
  if (reglages && !localStorage.getItem(REGLAGES)) ecrireReglages(reglages);
  else if (reglages?.perso) {
    const actuels = lireReglages();
    const connus = new Set(actuels.perso.map((t) => t.id));
    ecrireReglages({ ...actuels, perso: [...actuels.perso, ...reglages.perso.filter((t) => t && !connus.has(t.id))] });
  }
  return { restaurees, ignorees: randos.length - restaurees };
}
