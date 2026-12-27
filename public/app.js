import { TYPES, FORMES, PUBLICS, AGES } from './modele.js';
import * as L from './logique.js';
import * as S from './stockage.js';

const $ = (s, racine = document) => racine.querySelector(s);
const vue = $('#vue');
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ouvertes = new Set(); // tâches dont le détail est déplié
let messageOuvert = null;

const zoneInfo = $('#info');
function info(texte) {
  // Dans le panneau ouvert, sinon le message serait caché derrière.
  ([...document.querySelectorAll('dialog[open]')].at(-1) || document.body).append(zoneInfo);
  zoneInfo.textContent = texte;
  clearTimeout(info.t);
  info.t = setTimeout(() => { zoneInfo.textContent = ''; }, 3500);
}
function sauver(action) {
  try { action(); return true; } catch {
    alert("L'enregistrement a échoué : la mémoire du téléphone est pleine ou bloquée. Fais une sauvegarde depuis les réglages.");
    return false;
  }
}
// Relit toujours la dernière version avant d'écrire, au cas où l'app est ouverte deux fois.
function modifier(id, action) {
  return sauver(() => { const r = S.lireRando(id); if (!r) return; action(r); S.ecrireRando(r); });
}
const route = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
const perso = () => S.lireReglages().perso;

/* ---------- Écrans ---------- */

const barre = (b) => `<progress max="100" value="${b.pct}" aria-label="Progression"></progress><small>${b.pct} % · ${b.faites} sur ${b.total}</small>`;
const lienTache = (r, t) => `#/r/${esc(r.id)}/${t.etape}/${esc(t.id)}`;

function ecranAccueil() {
  const p = perso();
  const randos = S.listerRandos().map((r) => ({ r, b: L.bilan(r, p) }));
  const reglages = S.lireReglages();
  const carte = ({ r, b }) => `<a class="carte" href="#/r/${esc(r.id)}"><strong>${esc(r.nom)}</strong>
    <small>${esc([L.dateFr(r.date) || 'Date à fixer', r.club].filter(Boolean).join(' · '))}</small>${barre(b)}
    ${b.prochaine ? `<small>À faire : ${esc(b.prochaine.titre)}</small>` : ''}</a>`;
  const enCours = randos.filter((x) => x.b.prochaine);
  const finies = randos.filter((x) => !x.b.prochaine).reverse();
  const vieux = randos.length && Date.now() - (reglages.export || 0) > 30 * 864e5;
  return ['Aide Rando', null, `
    ${randos.length ? '' : `<h2>S'adapter au groupe, sécuriser le parcours, animer la rando.</h2>
      <p>Crée ta rando : l'application te donne la liste de ce qu'il faut faire, étape par étape, jusqu'au retour.</p>`}
    <p><a class="bouton plein large" href="#/nouvelle">Créer une rando</a></p>
    ${enCours.length ? `<h2>Mes randos</h2>${enCours.map(carte).join('')}` : ''}
    ${finies.length ? `<h2>Terminées</h2>${finies.map(carte).join('')}` : ''}
    ${vieux ? '<p class="aide">Tes randos sont uniquement sur ce téléphone. Pense à faire une sauvegarde dans les réglages.</p>' : ''}
    <p><a class="bouton large" href="#/reglages">Réglages et sauvegarde</a></p>`];
}

const options = (liste, choisi) => Object.entries(liste).map(([k, v]) => `<option value="${k}"${k === choisi ? ' selected' : ''}>${esc(v.nom || v)}</option>`).join('');

function ecranFormulaire(id) {
  const r = id ? S.lireRando(id) : { club: S.lireReglages().club, type: 'moyenne', forme: 'boucle', public: 'debutant', age: 'tous' };
  if (!r) return introuvable();
  const champ = (nom, titre, attrs = '') => `<label>${titre}<input name="${nom}" value="${esc(r[nom])}" ${attrs}></label>`;
  const choix = (nom, titre, liste) => `<label>${titre}<select name="${nom}">${options(liste, r[nom])}</select></label>`;
  return [id ? 'Modifier la rando' : 'Nouvelle rando', id ? `#/r/${esc(id)}` : '#/', `
    <form id="f-rando" data-id="${esc(id || '')}">
      ${champ('nom', 'Nom de la rando', 'required maxlength="80" autocomplete="off"')}
      ${champ('club', 'Club', 'maxlength="80"')}
      ${champ('date', 'Date de la rando', 'type="date"')}
      ${choix('type', 'Type', TYPES)}
      ${choix('forme', 'Forme', FORMES)}
      <div id="c-jours"${r.forme === 'itinerance' ? '' : ' hidden'}>${champ('jours', 'Nombre de jours', 'type="number" min="1" max="60" inputmode="numeric"')}</div>
      ${choix('public', 'Public', PUBLICS)}
      ${choix('age', 'Âge', AGES)}
      <label class="oui"><input type="checkbox" name="eclaireur"${r.eclaireur ? ' checked' : ''}> Il y aura un éclaireur</label>
      <h2>À compléter quand tu le sais</h2>
      <div class="duo">${champ('distance', 'Distance (km)', 'type="number" min="0" max="200" step="0.1" inputmode="decimal"')}
      ${champ('dplus', 'Montée (m)', 'type="number" min="0" max="10000" inputmode="numeric"')}</div>
      ${champ('lieu', 'Lieu de rendez-vous, parking', 'maxlength="150"')}
      <div class="duo">${champ('depart', 'Départ', 'type="time"')}${champ('retour', 'Retour prévu', 'type="time"')}</div>
      ${champ('dateReco1', '1re reconnaissance', 'type="date"')}
      ${champ('dateReco2', '2e reconnaissance', 'type="date"')}
      <p class="aide">Si tu laisses vide, la 2e reconnaissance est fixée 10 jours avant la rando.</p>
      <div class="actions"><button class="plein large">${id ? 'Enregistrer' : 'Créer ma check-list'}</button></div>
    </form>`];
}

const introuvable = () => ['Introuvable', '#/', '<p>Cette rando n\'est pas sur ce téléphone.</p><a class="bouton" href="#/">Voir mes randos</a>'];

function blocAlerte(r, liste, titre, max = Infinity) {
  if (!liste.length) return '';
  return `<div class="alerte" role="alert"><strong>${titre}</strong><ul>${liste.slice(0, max).map((t) => `<li><a href="${lienTache(r, t)}">${esc(t.titre)}</a></li>`).join('')}</ul>
    ${liste.length > max ? `Et ${liste.length - max} de plus, marqués « Sécurité » dans les listes.` : ''}</div>`;
}

function ecranRando(id) {
  const r = S.lireRando(id);
  if (!r) return introuvable();
  const b = L.bilan(r, perso());
  const jour = L.aujourdhui();
  const avert = L.avertissements(r, S.lireReglages().seuils);
  const depart = b.etapes.find((e) => e.alerte && e.date === jour);
  const rappels = b.rappels.filter((t) => t !== b.prochaine);
  return [r.nom, '#/', `
    <p>${esc([L.dateFr(r.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) || 'Date à fixer', TYPES[r.type]?.nom, FORMES[r.forme], r.distance && `${r.distance} km`, r.dplus && `${r.dplus} m de montée`].filter(Boolean).join(' · '))}</p>
    ${barre(b)}
    ${avert.length ? `<div class="alerte"><strong>Le parcours convient-il au groupe ?</strong><ul>${avert.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>` : ''}
    ${depart ? blocAlerte(r, L.alertes(b.etapes, depart), "Départ aujourd'hui : sécurité à vérifier", 4) : ''}
    ${b.prochaine ? `<a class="carte prochaine" href="${lienTache(r, b.prochaine)}"><small>Prochaine action</small><strong>${esc(b.prochaine.titre)}</strong></a>`
      : '<p class="carte prochaine"><strong>Tout est fait. Bravo !</strong></p>'}
    ${rappels.length ? `<h2>À ne pas oublier</h2><ul>${rappels.slice(0, 5).map((t) => `<li><a href="${lienTache(r, t)}">${esc(t.titre)}</a>${t.etat.rappeler ? ' (à rappeler)' : ` (${L.dateFr(t.echeance, { day: 'numeric', month: 'short' })})`}</li>`).join('')}</ul>
      ${rappels.length > 5 ? `<p class="aide">Et ${rappels.length - 5} de plus dans les étapes.</p>` : ''}` : ''}
    <h2>Les étapes</h2>
    <ol class="frise">${b.etapes.map((e, i) => `<li><a class="${e.pct === 100 ? 'fini' : ''}" href="#/r/${esc(id)}/${e.id}">
      <span class="rond">${e.pct === 100 ? '✓' : i + 1}</span>
      <span class="texte">${e.titre}<small>${[L.dateFr(e.date), `${e.faites} sur ${e.total}`].filter(Boolean).join(' · ')}</small></span></a></li>`).join('')}</ol>
    <div class="actions">
      <a class="bouton" href="#/r/${esc(id)}/modifier">Modifier la rando</a>
      <button data-act="dupliquer">Refaire cette rando</button>
      <button class="danger" data-act="supprimer">Supprimer</button>
    </div>`];
}

const cleContact = (t) => (t.tel === 'confiance' || t.id === 'confiance' ? 'confiance' : t.cle);

function htmlTache(r, t) {
  const ouvert = ouvertes.has(t.cle);
  const c = r.contacts?.[cleContact(t)] || {};
  const infos = [t.securite && '<span class="secu">Sécurité</span>', t.statut === 'na' && 'Non applicable',
    t.statut === 'fait' && t.etat.le && `Fait le ${L.dateFr(t.etat.le, { day: 'numeric', month: 'short' })}`,
    t.statut === 'afaire' && t.echeance && `Pour le ${L.dateFr(t.echeance, { day: 'numeric', month: 'short' })}`,
    t.etat.rappeler && 'À rappeler', t.etat.note && 'Note'].filter(Boolean).join(' · ');
  return `<div class="tache ${t.statut}" data-cle="${esc(t.cle)}">
    <div class="ligne">
      <button class="coche" role="checkbox" aria-checked="${t.statut === 'fait'}" data-act="cocher"><span class="case">${t.statut === 'fait' ? '✓' : ''}</span>
        <span class="nom">${esc(t.titre)}${infos ? `<small>${infos}</small>` : ''}</span></button>
      <button class="plus" data-act="deplier" aria-expanded="${ouvert}" aria-label="Détails : ${esc(t.titre)}">${ouvert ? '▴' : '▾'}</button>
    </div>
    ${ouvert ? `<div class="detail">
      ${t.aide ? `<p class="aide">${esc(t.aide)}</p>` : ''}
      ${t.tel ? `<label>Nom du contact<input data-contact="nom" value="${esc(c.nom)}" autocomplete="off"></label>
        <label>Téléphone<input data-contact="tel" type="tel" value="${esc(c.tel)}" autocomplete="off"></label>` : ''}
      <div class="actions">
        ${t.tel ? '<button class="plein" data-act="appeler">Appeler</button>' : ''}
        ${t.message ? `<button class="plein" data-act="message">${t.message === 'accueil' ? "Message d'accueil" : 'Préparer le message'}</button>` : ''}
        ${t.position ? '<button data-act="position">Ajouter ma position</button>' : ''}
        ${t.lien ? `<a class="bouton" href="${t.lien.url}" target="_blank" rel="noopener noreferrer">${t.lien.texte}</a>` : ''}
      </div>
      ${t.tel === true && cleContact(t) !== 'confiance' ? `<label class="oui"><input type="checkbox" data-etat="rappeler"${t.etat.rappeler ? ' checked' : ''}> À rappeler</label>` : ''}
      <label>Note<textarea data-etat="note">${esc(t.etat.note)}</textarea></label>
      <label>À faire pour le<input type="date" data-etat="echeance" value="${esc(t.echeance)}"></label>
      <div class="actions"><button data-act="na">${t.statut === 'na' ? 'Remettre à faire' : 'Non applicable'}</button>
        ${t.perso ? '<button class="danger" data-act="retirer">Retirer cette tâche</button>' : ''}</div>
    </div>` : ''}
  </div>`;
}

function ecranEtape(id, etapeId, tacheId) {
  const r = S.lireRando(id);
  const etapes = r && L.etapesDe(r, perso());
  const i = etapes ? etapes.findIndex((e) => e.id === etapeId) : -1;
  if (i < 0) return introuvable();
  const e = etapes[i];
  if (tacheId) ouvertes.add(`${etapeId}.${tacheId}`);
  let groupe;
  const taches = e.taches.map((t) => {
    const titre = t.groupe && t.groupe !== groupe ? `<h3>${esc(t.groupe)}</h3>` : '';
    groupe = t.groupe;
    return titre + htmlTache(r, t);
  }).join('');
  const suite = etapes[i + 1];
  return [`${i + 1}. ${e.titre}`, `#/r/${esc(id)}`, `
    <p>${e.date ? esc(L.dateFr(e.date, { weekday: 'long', day: 'numeric', month: 'long' })) : 'Date à fixer dans « Modifier la rando »'}</p>
    ${barre(e)}
    ${blocAlerte(r, L.alertes(etapes, e), 'Avant de partir, sécurité à vérifier', 4)}
    ${taches}
    <form id="f-ajout" data-id="${esc(id)}" data-etape="${e.id}">
      <h2>Ajouter une tâche</h2>
      <label>Ce qu'il faut faire<input name="titre" required maxlength="120" autocomplete="off"></label>
      <label class="oui"><input type="checkbox" name="toujours"> L'ajouter à toutes mes randos</label>
      <div class="actions"><button>Ajouter</button></div>
    </form>
    ${suite ? `<a class="bouton plein large" href="#/r/${esc(id)}/${suite.id}">Étape suivante : ${suite.titre}</a>` : ''}`];
}

function ecranReglages() {
  const g = S.lireReglages();
  return ['Réglages', '#/', `
    <h2>Sauvegarde</h2>
    <p>Tes randos sont uniquement sur cet appareil. Si tu le perds ou si tu effaces les données du navigateur, elles disparaissent. Garde un fichier de sauvegarde ailleurs.</p>
    <p class="aide">${g.export ? `Dernière sauvegarde : ${new Date(g.export).toLocaleDateString('fr-FR')}` : 'Aucune sauvegarde pour le moment.'}</p>
    <div class="actions"><button class="plein" data-act="exporter">Sauvegarder mes randos</button><button data-act="importer">Restaurer un fichier</button></div>
    <input id="fichier" type="file" accept=".json,application/json" aria-label="Fichier de sauvegarde" hidden>
    <form id="f-reglages">
      <h2>Mes préférences</h2>
      <label>Club proposé par défaut<input name="club" value="${esc(g.club)}" maxlength="80"></label>
      <h2>Limites par type de rando</h2>
      <p class="aide">L'application t'avertit au-dessus de ces valeurs.</p>
      <div class="seuils"><span></span><strong>km max</strong><strong>montée max (m)</strong>
      ${Object.entries(TYPES).map(([k, t]) => `<span>${t.nom}</span>
        <input name="km-${k}" type="number" min="1" step="0.5" required value="${g.seuils[k].km}" aria-label="${t.nom}, km max">
        <input name="dplus-${k}" type="number" min="1" required value="${g.seuils[k].dplus}" aria-label="${t.nom}, montée max">`).join('')}</div>
      <div class="actions"><button class="plein">Enregistrer</button></div>
    </form>
    <h2>Installer sur le téléphone</h2>
    <p><strong>iPhone :</strong> dans Safari, touche Partager puis « Sur l'écran d'accueil ». Fais-le avant de créer tes randos.</p>
    <p><strong>Android :</strong> dans Chrome, ouvre le menu ⋮ puis « Installer l'application ».</p>`];
}

function afficher(nouvelEcran = false) {
  const [a, id, c, d] = route();
  const [titre, retour, html] = a === 'nouvelle' ? ecranFormulaire()
    : a === 'reglages' ? ecranReglages()
      : a === 'r' && c === 'modifier' ? ecranFormulaire(id)
        : a === 'r' && c ? ecranEtape(id, c, d && decodeURIComponent(d))
          : a === 'r' ? ecranRando(id) : ecranAccueil();
  const actif = document.activeElement;
  const garde = !nouvelEcran && actif?.dataset?.act && { act: actif.dataset.act, cle: actif.closest('[data-cle]')?.dataset.cle };
  $('#titre').textContent = titre;
  $('#retour').hidden = !retour;
  if (retour) $('#retour').setAttribute('href', retour);
  vue.innerHTML = html;
  if (garde) {
    const bloc = garde.cle ? vue.querySelector(`[data-cle="${CSS.escape(garde.cle)}"]`) : vue;
    bloc?.querySelector(`[data-act="${garde.act}"]`)?.focus({ preventScroll: true });
  }
  if (nouvelEcran) {
    const cible = a === 'r' && d && vue.querySelector(`[data-cle="${CSS.escape(`${c}.${decodeURIComponent(d)}`)}"]`);
    scrollTo(0, cible ? cible.offsetTop - $('header').offsetHeight - 8 : 0);
  }
}

/* ---------- Actions ---------- */

function lirePosition() {
  return new Promise((ok, non) => {
    if (!navigator.geolocation) return non(new Error());
    navigator.geolocation.getCurrentPosition(ok, non, { enableHighAccuracy: true, timeout: 30000, maximumAge: 10000 });
  });
}
const heure = (ms) => new Date(ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const coords = (p) => `${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}`;
async function copier(texte) {
  try { await navigator.clipboard.writeText(texte); info('Copié'); } catch { info('Copie impossible : sélectionne le texte à la main.'); }
}
const numero = (t) => String(t || '').replace(/[^\d+]/g, '');
const lienSMS = (tel, texte) => `sms:${tel}?&body=${encodeURIComponent(texte)}`; // forme acceptée par iPhone et Android

const ACTIONS = {
  cocher(id, cle) {
    modifier(id, (r) => {
      const e = ((r.etats ||= {})[cle] ||= {});
      if (e.statut === 'fait') { delete e.statut; delete e.le; } else { e.statut = 'fait'; e.le = L.aujourdhui(); }
    });
    afficher();
  },
  na(id, cle) {
    modifier(id, (r) => {
      const e = ((r.etats ||= {})[cle] ||= {});
      if (e.statut === 'na') delete e.statut; else e.statut = 'na';
      delete e.le;
    });
    afficher();
  },
  deplier(id, cle) { if (!ouvertes.delete(cle)) ouvertes.add(cle); afficher(); },
  appeler(id, cle, t) {
    const tel = numero(S.lireRando(id).contacts?.[cleContact(t)]?.tel);
    if (tel) location.href = `tel:${tel}`; else info("Note d'abord le numéro de téléphone.");
  },
  async position(id, cle) {
    info('Recherche de ta position...');
    try {
      const p = await lirePosition();
      modifier(id, (r) => {
        const e = ((r.etats ||= {})[cle] ||= {});
        e.note = `${e.note ? `${e.note}\n` : ''}Position ${coords(p)} (à ${Math.round(p.coords.accuracy)} m près, ${heure(p.timestamp)}) : `;
      });
      afficher();
      info('Position ajoutée à la note');
      const note = vue.querySelector(`[data-cle="${CSS.escape(cle)}"] textarea`);
      if (note) { note.focus(); note.setSelectionRange(note.value.length, note.value.length); }
    } catch { info('Position introuvable. Autorise la localisation et place-toi à découvert.'); }
  },
  message(id, cle, t) {
    const type = t.message;
    ouvrirMessage({ id, type, cle: ['accueil', 'annonce'].includes(type) ? type : cle, contact: t.tel ? cleContact(t) : null });
  },
  retirer(id, cle, t) {
    const commune = perso().some((x) => x.id === t.id);
    if (!confirm(commune ? 'Retirer cette tâche de toutes tes randos ?' : 'Retirer cette tâche ?')) return;
    sauver(() => {
      if (commune) { const g = S.lireReglages(); g.perso = g.perso.filter((x) => x.id !== t.id); S.ecrireReglages(g); }
    });
    modifier(id, (r) => { r.ajouts = (r.ajouts || []).filter((x) => x.id !== t.id); delete r.etats?.[cle]; });
    afficher();
  },
  supprimer(id) {
    if (!confirm('Supprimer définitivement cette rando de ce téléphone ?')) return;
    S.supprimerRando(id);
    location.replace('#/');
  },
  dupliquer(id) {
    const { etats, messages, date, dateReco1, dateReco2, ...r } = S.lireRando(id);
    const copie = { ...r, id: S.nouvelId(), date: '', cree: Date.now() };
    if (sauver(() => S.ecrireRando(copie))) { info('Copie créée : choisis la nouvelle date'); location.hash = `#/r/${copie.id}/modifier`; }
  },
  async exporter() {
    const g = S.lireReglages();
    const contenu = JSON.stringify({ app: 'aide-rando', version: 1, le: new Date().toISOString(), reglages: g, randos: S.listerRandos() });
    const fichier = new File([contenu], `aide-rando-${L.aujourdhui()}.json`, { type: 'application/json' });
    // Sur iPhone, le partage est la voie fiable ; ailleurs, téléchargement classique.
    if (navigator.canShare?.({ files: [fichier] }) && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ files: [fichier] }); } catch (e) { if (e.name === 'AbortError') return; telecharger(fichier); }
    } else telecharger(fichier);
    sauver(() => S.ecrireReglages({ ...S.lireReglages(), export: Date.now() }));
    afficher();
    info('Vérifie que le fichier est bien enregistré');
  },
  importer() { $('#fichier').click(); },
};
function telecharger(fichier) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(fichier);
  a.download = fichier.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

vue.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]');
  if (!b) return;
  const [a, id] = route();
  const cle = b.closest('[data-cle]')?.dataset.cle;
  const t = cle && a === 'r' && L.etapesDe(S.lireRando(id), perso()).flatMap((e) => e.taches).find((x) => x.cle === cle);
  ACTIONS[b.dataset.act](id, cle, t);
});

// Enregistrement à chaque frappe : rien n'est perdu si le téléphone s'éteint.
vue.addEventListener('input', (ev) => {
  const el = ev.target;
  const cle = el.closest('[data-cle]')?.dataset.cle;
  const [, id, etape] = route();
  if (el.name === 'forme') $('#c-jours').hidden = el.value !== 'itinerance';
  if (!cle) return;
  if (el.dataset.etat) {
    modifier(id, (r) => { ((r.etats ||= {})[cle] ||= {})[el.dataset.etat] = el.type === 'checkbox' ? el.checked : el.value; });
  } else if (el.dataset.contact) {
    const t = L.etapesDe(S.lireRando(id), perso()).find((e) => e.id === etape).taches.find((x) => x.cle === cle);
    modifier(id, (r) => { ((r.contacts ||= {})[cleContact(t)] ||= {})[el.dataset.contact] = el.value; });
  }
});

vue.addEventListener('change', async (ev) => {
  if (ev.target.id !== 'fichier' || !ev.target.files[0]) return;
  try {
    const { restaurees, ignorees } = S.restaurer(L.lireSauvegarde(await ev.target.files[0].text()));
    afficher();
    alert(`${restaurees} rando(s) restaurée(s).${ignorees ? ` ${ignorees} déjà à jour sur ce téléphone.` : ''}`);
  } catch (e) { alert(`Restauration impossible. ${e.message}`); ev.target.value = ''; }
});

vue.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const f = ev.target;
  const d = Object.fromEntries(new FormData(f));
  if (f.id === 'f-rando') {
    d.nom = d.nom.trim();
    if (!d.nom) return info('Donne un nom à la rando.');
    d.eclaireur = 'eclaireur' in d;
    const id = f.dataset.id || S.nouvelId();
    const base = S.lireRando(id) || { id, cree: Date.now() };
    if (!sauver(() => {
      S.ecrireRando({ ...base, ...d });
      const g = S.lireReglages();
      if (!g.club && d.club) S.ecrireReglages({ ...g, club: d.club });
    })) return;
    navigator.storage?.persist?.().catch(() => {}); // demande au navigateur de ne pas effacer les données
    location.replace(`#/r/${id}`);
  } else if (f.id === 'f-ajout') {
    const titre = d.titre.trim();
    if (!titre) return;
    const t = { id: `p-${S.nouvelId()}`, etape: f.dataset.etape, titre };
    if ('toujours' in d) sauver(() => { const g = S.lireReglages(); g.perso.push(t); S.ecrireReglages(g); });
    else modifier(f.dataset.id, (r) => { (r.ajouts ||= []).push(t); });
    afficher();
    info('Tâche ajoutée');
  } else if (f.id === 'f-reglages') {
    const g = S.lireReglages();
    g.club = d.club.trim();
    for (const k of Object.keys(TYPES)) g.seuils[k] = { km: Number(d[`km-${k}`]), dplus: Number(d[`dplus-${k}`]) };
    if (sauver(() => S.ecrireReglages(g))) info('Réglages enregistrés');
  }
});

/* ---------- Messages : l'animateur envoie lui-même ---------- */

const dMessage = $('#d-message');
function texteDefaut({ id, type }) {
  const r = S.lireRando(id);
  return L.message(type, r, L.etapesDe(r, perso()).flatMap((e) => e.taches));
}
function ouvrirMessage(m) {
  messageOuvert = m;
  const texte = S.lireRando(m.id).messages?.[m.cle] ?? texteDefaut(m);
  dMessage.innerHTML = `<h2>${m.type === 'accueil' ? "Message d'accueil" : 'Message'}</h2>
    <p class="aide">Relis et complète les [crochets].</p>
    <textarea aria-label="Texte du message"></textarea>
    <div class="actions">
      ${m.type === 'accueil' ? '<button class="plein" data-m="grand">Afficher en grand</button>' : '<button class="plein" data-m="sms">Envoyer par SMS</button>'}
      ${navigator.share ? '<button data-m="partager">Partager</button>' : ''}
      <button data-m="copier">Copier</button><button data-m="refaire">Texte de départ</button><button data-m="fermer">Fermer</button></div>`;
  $('textarea', dMessage).value = texte;
  dMessage.showModal();
}
dMessage.addEventListener('input', (e) => modifier(messageOuvert.id, (r) => { (r.messages ||= {})[messageOuvert.cle] = e.target.value; }));
dMessage.addEventListener('click', (e) => {
  const act = e.target.dataset.m;
  const zone = $('textarea', dMessage);
  if (act === 'fermer') dMessage.close();
  if (act === 'copier') copier(zone.value);
  if (act === 'partager') navigator.share({ text: zone.value }).catch(() => {});
  if (act === 'sms') location.href = lienSMS(numero(S.lireRando(messageOuvert.id).contacts?.[messageOuvert.contact]?.tel), zone.value);
  if (act === 'refaire' && confirm('Remplacer ton texte par le texte de départ ?')) {
    modifier(messageOuvert.id, (r) => { delete r.messages?.[messageOuvert.cle]; });
    zone.value = texteDefaut(messageOuvert);
  }
  if (act === 'grand') {
    const d = $('#d-grand');
    d.innerHTML = '<div id="grand-texte"></div><div class="actions"><button class="plein large">Fermer</button></div>';
    $('#grand-texte').textContent = zone.value;
    $('button', d).onclick = () => d.close();
    d.showModal();
    d.scrollTop = 0;
  }
});

/* ---------- Secours ---------- */

const dSecours = $('#d-secours');
let suivi = null;
$('#secours').addEventListener('click', () => {
  let position = '';
  // Ouvrir ce panneau n'appelle personne : il faut choisir un numéro, puis confirmer sur le téléphone.
  dSecours.innerHTML = `<h2 id="t-secours">Secours</h2>
    <p class="aide">Rien n'est appelé tant que tu n'as pas choisi un numéro. Il faut du réseau mobile. Le 112 passe par n'importe quel opérateur disponible.</p>
    <div class="numeros"><a class="bouton" href="tel:112">112<span>Urgences</span></a>
      <a class="bouton" href="tel:15">15<span>SAMU</span></a><a class="bouton" href="tel:18">18<span>Pompiers</span></a>
      <a class="bouton" id="sms114" href="${lienSMS('114', 'URGENCE randonnée. ')}">114<span>par SMS, si tu ne peux pas parler ou entendre</span></a></div>
    <h2>Ma position</h2>
    <p id="gps">Recherche en cours...</p><p class="aide" id="gps-info">Place-toi à découvert.</p>
    <button id="gps-copier" disabled>Copier ma position</button>
    <h2>Ce qu'il faut dire</h2>
    <ol><li>Où : la position ci-dessus, la commune, le sentier.</li><li>Quoi : chute, malaise, piqûre...</li>
      <li>Combien de blessés, et leur état : conscient ? respire ? saigne ?</li><li>Ton numéro de téléphone.</li>
      <li>L'accès possible pour les secours et la météo sur place.</li><li><strong>Ne raccroche pas le premier.</strong></li></ol>
    <p>En attendant : protège le groupe, couvre le blessé, envoie quelqu'un guider les secours. Pas de réseau ? Va vers un point haut ou dégagé, à deux si possible.</p>
    <button class="large" id="secours-fermer">Fermer</button>`;
  $('#secours-fermer').onclick = () => dSecours.close();
  $('#gps-copier').onclick = () => copier(position);
  dSecours.showModal();
  dSecours.scrollTop = 0;
  if (!navigator.geolocation) { $('#gps').textContent = 'Position indisponible sur cet appareil.'; return; }
  suivi = navigator.geolocation.watchPosition((p) => {
    position = `${coords(p)} (à ${Math.round(p.coords.accuracy)} m près, relevée à ${heure(p.timestamp)})`;
    $('#gps').textContent = coords(p);
    $('#gps-info').textContent = `Latitude, longitude. À ${Math.round(p.coords.accuracy)} m près, relevée à ${heure(p.timestamp)}.`;
    $('#gps-copier').disabled = false;
    $('#sms114').href = lienSMS('114', `URGENCE randonnée. Position GPS : ${position}. `);
  }, (e) => {
    if (position) return; // garde la dernière position connue, avec son heure
    $('#gps').textContent = 'Position introuvable';
    $('#gps-info').textContent = e.code === 1 ? 'Autorise la localisation dans les réglages du téléphone.' : 'La recherche continue. Place-toi à découvert.';
  }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
});
dSecours.addEventListener('close', () => { if (suivi !== null) navigator.geolocation.clearWatch(suivi); suivi = null; });

/* ---------- Démarrage ---------- */

addEventListener('hashchange', () => { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); ouvertes.clear(); afficher(true); });
addEventListener('storage', () => { if (!vue.contains(document.activeElement)) afficher(); });
afficher(true);

if ('serviceWorker' in navigator) {
  const proposer = (sw) => {
    $('#maj').hidden = false;
    $('#maj button').onclick = () => {
      navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
      sw.postMessage('activer');
    };
  };
  navigator.serviceWorker.register('/sw.js').then((reg) => {
    if (reg.waiting && navigator.serviceWorker.controller) proposer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const sw = reg.installing;
      sw.addEventListener('statechange', () => { if (sw.state === 'installed' && navigator.serviceWorker.controller) proposer(sw); });
    });
  }).catch(() => info('Le mode hors ligne n\'a pas pu être activé.'));
}
