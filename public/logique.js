// Règles de calcul, sans affichage ni stockage : testées par tests/logique.test.js
import { ETAPES, TYPES, PUBLICS } from './modele.js';

const p2 = (n) => String(n).padStart(2, '0');
export const versISO = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const aujourdhui = () => versISO(new Date());
export function decaler(iso, jours) {
  if (!iso) return '';
  const [a, m, j] = iso.split('-').map(Number);
  return versISO(new Date(a, m - 1, j + jours));
}
export function dateFr(iso, options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!iso) return '';
  const [a, m, j] = iso.split('-').map(Number);
  return new Date(a, m - 1, j).toLocaleDateString('fr-FR', options);
}

export const dateReco2 = (r) => r.dateReco2 || decaler(r.date, -10);
export function dateEtape(r, etape) {
  if (etape.ancre === 'reco1') return r.dateReco1 || '';
  if (etape.ancre === 'reco2') return dateReco2(r);
  if (etape.ancre === 'fin') return decaler(r.date, r.forme === 'itinerance' ? Math.max(1, Number(r.jours) || 1) - 1 : 0);
  return r.date || '';
}

export function etapesDe(r, perso = []) {
  return ETAPES.map((e) => {
    const date = dateEtape(r, e);
    const ajouts = [...perso, ...(r.ajouts || [])]
      .filter((t) => t.etape === e.id)
      .map((t) => ({ ...t, groupe: 'Mes ajouts', perso: true }));
    const taches = [...e.taches.filter((t) => !t.si || t.si(r)), ...ajouts].map((t) => {
      const cle = `${e.id}.${t.id}`;
      const etat = (r.etats || {})[cle] || {};
      return { ...t, cle, etape: e.id, etat, statut: etat.statut || 'afaire', echeance: etat.echeance || decaler(date, t.j || 0) };
    });
    return { ...e, date, taches, ...progression(taches) };
  });
}

export function progression(taches) {
  const utiles = taches.filter((t) => t.statut !== 'na');
  const faites = utiles.filter((t) => t.statut === 'fait').length;
  return { faites, total: utiles.length, pct: utiles.length ? Math.floor((faites / utiles.length) * 100) : 100 };
}

export function bilan(r, perso = [], jour = aujourdhui()) {
  const etapes = etapesDe(r, perso);
  const taches = etapes.flatMap((e) => e.taches);
  return {
    etapes, taches, ...progression(taches),
    prochaine: taches.find((t) => t.statut === 'afaire') || null,
    rappels: taches.filter((t) => (t.statut === 'afaire' && t.echeance && t.echeance <= jour) || t.etat.rappeler),
  };
}

// Tâches de sécurité à signaler avant le départ d'une étape.
export function alertes(etapes, etape) {
  if (!etape.alerte) return [];
  return etapes.filter((e) => etape.alerte.includes(e.id)).flatMap((e) => e.taches)
    .filter((t) => t.securite && t.statut === 'afaire' && !['Sur le terrain', 'Au retour'].includes(t.groupe));
}

export function avertissements(r, seuils = TYPES) {
  const s = seuils[r.type] || TYPES[r.type];
  const res = [];
  if (!s) return res;
  const nom = TYPES[r.type].nom.toLowerCase();
  const parJour = r.forme === 'itinerance' ? ' par jour' : '';
  if (Number(r.distance) > s.km) res.push(`${r.distance} km : au-dessus du maximum de ${s.km} km${parJour} pour une rando «\u00a0${nom}\u00a0».`);
  if (Number(r.dplus) > s.dplus) res.push(`${r.dplus} m de montée : au-dessus du maximum de ${s.dplus} m${parJour} pour une rando «\u00a0${nom}\u00a0».`);
  if (r.public === 'debutant' && ['grande', 'tresgrande'].includes(r.type)) res.push('Rando longue pour un public non aguerri.');
  if (r.age === 'enfants' && ['grande', 'tresgrande'].includes(r.type)) res.push('Rando longue pour des enfants.');
  return res;
}

export function message(type, r, taches = []) {
  const jour = r.date ? dateFr(r.date, { weekday: 'long', day: 'numeric', month: 'long' }) : '[date]';
  const chiffres = [r.distance && `${r.distance} km`, r.dplus && `${r.dplus} m de montée`].filter(Boolean).join(', ');
  const parcours = `Parcours : ${chiffres || '[distance et dénivelé]'}`;
  const rdv = `Rendez-vous : ${r.lieu || '[parking]'}${r.depart ? ` à ${r.depart}` : ''}`;
  const incidents = (taches.find((t) => t.cle === 'fin.incidents')?.etat.note || '').trim();
  const textes = {
    annonce: [`${r.nom} - ${jour}`, r.club, rdv, parcours, `Public : ${PUBLICS[r.public] || ''}`, 'Matériel : chaussures de rando, eau, pique-nique, vêtement de pluie', 'Météo : [à compléter]'],
    confiance: [`Bonjour, je pars en rando : ${r.nom}.`, `Départ : ${r.lieu || '[lieu]'}, le [date] à ${r.depart || '[heure]'}.`, parcours, `Retour prévu : ${r.retour || '[heure]'}.`, 'Sans nouvelles de moi une heure après, appelle-moi, puis préviens le 112.'],
    retour: [`Bonjour, je suis bien rentré(e) de la rando «\u00a0${r.nom}\u00a0». Tout va bien, merci !`],
    reco: [`La reconnaissance de la rando «\u00a0${r.nom}\u00a0» (prévue le ${jour}) a été faite.`, 'Constats : [à compléter]'],
    confirmation: [`Bonjour, je vous confirme notre rando «\u00a0${r.nom}\u00a0» le ${jour}.`, rdv, 'Merci de me prévenir en cas de changement de votre côté.'],
    accueil: ['Bonjour et bienvenue à tous !', `Je suis [prénom], votre animateur${r.club ? ` pour ${r.club}` : ''}.`, `Aujourd'hui : ${r.nom}.`, parcours,
      r.retour ? `Retour prévu vers ${r.retour}.` : '', 'Nous marchons au rythme du groupe, avec des pauses régulières.', 'Restez toujours entre moi, devant, et le serre-file, derrière.',
      'Le serre-file est [prénom]. Prévenez-le si vous vous arrêtez.', "Sur la route, suivez mes consignes et marchons groupés.", 'Au moindre souci, fatigue ou douleur, dites-le tout de suite.', 'Des questions ? Bonne rando !'],
    compteRendu: [`Compte rendu - ${r.nom}, ${jour}`, r.club, parcours, 'La rando est terminée, le groupe est bien rentré.', `Incidents : ${incidents || 'aucun'}`],
  };
  return (textes[type] || []).filter(Boolean).join('\n');
}

// Contrôle d'un fichier de sauvegarde avant de l'enregistrer.
export function lireSauvegarde(texte) {
  let d;
  try { d = JSON.parse(texte); } catch { throw new Error('Ce fichier est illisible.'); }
  if (d?.app !== 'aide-rando' || !Array.isArray(d.randos)) throw new Error("Ce fichier n'est pas une sauvegarde de l'application.");
  const objet = (o) => o && typeof o === 'object' && !Array.isArray(o);
  const ok = d.randos.every((r) => objet(r) && /^[\w-]{1,64}$/.test(r.id) && typeof r.nom === 'string'
    && (!r.etats || (objet(r.etats) && Object.values(r.etats).every(objet))) && (!r.ajouts || Array.isArray(r.ajouts)));
  if (!ok) throw new Error('Cette sauvegarde est abîmée.');
  return { randos: d.randos, reglages: objet(d.reglages) ? d.reglages : null };
}
