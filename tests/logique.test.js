import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ETAPES } from '../public/modele.js';
import * as L from '../public/logique.js';

const base = { id: 'a', nom: 'Test', date: '2027-03-05', type: 'moyenne', forme: 'boucle', public: 'debutant', age: 'tous' };
const cles = (r, p) => L.etapesDe(r, p).flatMap((e) => e.taches.map((t) => t.cle));

test('sept étapes, identifiants uniques, alertes valides', () => {
  assert.equal(ETAPES.length, 7);
  for (const e of ETAPES) {
    assert.equal(new Set(e.taches.map((t) => t.id)).size, e.taches.length, e.id);
    for (const a of e.alerte || []) assert.ok(ETAPES.some((x) => x.id === a));
  }
});
test('chaque message du modèle a un texte', () => {
  for (const t of ETAPES.flatMap((e) => e.taches)) if (t.message) assert.ok(L.message(t.message, base).length > 20, t.message);
});
test('2e reconnaissance 10 jours avant, y compris changement de mois et d\'heure', () => {
  assert.equal(L.dateReco2(base), '2027-02-23');
  assert.equal(L.decaler('2027-04-02', -10), '2027-03-23');
  assert.equal(L.dateReco2({ ...base, dateReco2: '2027-02-20' }), '2027-02-20');
  assert.equal(L.dateReco2({}), '');
});
test('tâches adaptées à la rando', () => {
  assert.ok(!cles(base).includes('avant1.dormir'));
  assert.ok(cles({ ...base, forme: 'itinerance' }).includes('avant1.dormir'));
  assert.ok(!cles(base).includes('jour.gpx-eclaireur'));
  assert.ok(cles({ ...base, eclaireur: true }).includes('jour.gpx-eclaireur'));
});
test('fin d\'itinérance datée du dernier jour', () => {
  assert.equal(L.etapesDe({ ...base, forme: 'itinerance', jours: '3' }).at(-1).date, '2027-03-07');
});
test('progression sans les tâches non applicables', () => {
  assert.deepEqual(L.progression([{ statut: 'fait' }, { statut: 'na' }, { statut: 'afaire' }]), { faites: 1, total: 2, pct: 50 });
  assert.equal(L.progression([{ statut: 'na' }]).pct, 100);
});
test('prochaine action et rappels', () => {
  const r = { ...base, etats: { 'avant1.itineraire': { statut: 'fait' }, 'avant1.mairie': { statut: 'fait', rappeler: true } } };
  const b = L.bilan(r, [], '2027-01-01');
  assert.equal(b.prochaine.cle, 'avant1.gpx');
  assert.deepEqual(b.rappels.map((t) => t.cle), ['avant1.mairie']);
  assert.ok(L.bilan(r, [], '2027-03-04').rappels.some((t) => t.cle === 'apres2.meteo-veille'));
});
test('alerte de sécurité avant départ', () => {
  const alerte = (r) => { const e = L.etapesDe(r); return L.alertes(e, e.find((x) => x.id === 'jour')).map((t) => t.cle); };
  assert.ok(alerte(base).includes('jour.sac-secours'));
  assert.ok(!alerte({ ...base, etats: { 'jour.sac-secours': { statut: 'fait' } } }).includes('jour.sac-secours'));
  assert.ok(!alerte(base).includes('fin.recompter'));
});
test('avertissements de distance et de public', () => {
  assert.equal(L.avertissements({ ...base, distance: '9', dplus: '200' }).length, 0);
  assert.equal(L.avertissements({ ...base, distance: '12', dplus: '400' }).length, 2);
  assert.equal(L.avertissements({ ...base, type: 'grande' }).length, 1);
});
test('tâches personnelles', () => {
  assert.ok(cles(base, [{ id: 'p-1', etape: 'fin', titre: 'X' }]).includes('fin.p-1'));
});
test('compte rendu avec les incidents', () => {
  const r = { ...base, etats: { 'fin.incidents': { note: 'Orage' } } };
  assert.match(L.message('compteRendu', r, L.etapesDe(r).flatMap((e) => e.taches)), /Incidents : Orage/);
});
test('sauvegardes invalides refusées', () => {
  assert.throws(() => L.lireSauvegarde('oups'));
  assert.throws(() => L.lireSauvegarde('{}'));
  assert.throws(() => L.lireSauvegarde(JSON.stringify({ app: 'aide-rando', randos: [{ id: '"><img', nom: 'x' }] })));
  assert.equal(L.lireSauvegarde(JSON.stringify({ app: 'aide-rando', randos: [base] })).randos.length, 1);
});
test('tous les fichiers sont disponibles hors ligne', () => {
  const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  for (const f of readdirSync(new URL('../public', import.meta.url))) if (!['sw.js', 'index.html'].includes(f)) assert.ok(sw.includes(`'/${f}'`), f);
});
