// Modèle des check-lists. Les identifiants sont enregistrés sur les téléphones :
// ne jamais renommer un `id` existant, sinon la coche correspondante est perdue.
//
// Champs d'une tâche : id, titre, aide, groupe, securite (alerte avant départ),
// si (condition selon la rando), j (échéance en jours par rapport à la rando),
// tel (fiche contact), message (texte prérempli), position (bouton GPS), lien.

const itinerance = (r) => r.forme === 'itinerance';
const eclaireur = (r) => r.eclaireur === true;

const METEO = { lien: { url: 'https://meteofrance.com', texte: 'Ouvrir Météo-France' } };

const sac = () => [
  { id: 'sac-vetements', titre: 'Vêtements adaptés à la saison, couche chaude et pluie' },
  { id: 'sac-chaussures', titre: 'Chaussures de rando, chaussettes de rechange' },
  { id: 'sac-eau', titre: 'Eau en quantité suffisante', aide: 'Prévois plus en cas de chaleur.', securite: true },
  { id: 'sac-nourriture', titre: 'Pique-nique et en-cas énergétiques' },
  { id: 'sac-secours', titre: 'Trousse de secours complète et à jour', securite: true },
  { id: 'sac-couverture', titre: 'Couverture de survie et sifflet', securite: true },
  { id: 'sac-gilet', titre: 'Gilet fluo et gilet de rechange', securite: true },
  { id: 'sac-telephone', titre: 'Téléphone chargé et batterie externe', securite: true },
  { id: 'sac-protection', titre: 'Protections étanches pour le téléphone et la carte' },
  { id: 'sac-boussole', titre: 'Boussole' },
  { id: 'sac-lampe', titre: 'Lampe frontale' },
  { id: 'sac-secateur', titre: 'Sécateur' },
  { id: 'sac-couteau', titre: 'Couteau et ficelle' },
  { id: 'sac-soleil', titre: 'Crème solaire, chapeau, lunettes' },
  { id: 'sac-tiques', titre: 'Tire-tique et répulsif' },
  { id: 'sac-batons', titre: 'Bâtons de marche, si besoin' },
  { id: 'sac-papiers', titre: "Pièce d'identité, licence, un peu d'argent" },
  { id: 'sac-dechets', titre: 'Sac pour les déchets' },
  { id: 'sac-nuit', titre: 'Affaires de nuit et de toilette', si: itinerance },
].map((t) => ({ ...t, groupe: 'Mon sac à dos' }));

const departReco = () => [
  { id: 'dep-equipe', titre: 'Fixer la date avec le serre-file', aide: "En comité restreint, avec l'éclaireur si possible." },
  { id: 'dep-gpx', titre: 'Enregistrer le GPX hors ligne sur le téléphone ou le GPS', aide: 'Vérifie en mode avion que le tracé s\'ouvre bien.', securite: true },
  { id: 'dep-carte', titre: 'Prendre la carte papier du secteur', securite: true },
  { id: 'dep-trace', titre: 'Prendre le tracé imprimé' },
  { id: 'dep-tableau', titre: 'Prendre le tableau de marche' },
].map((t) => ({ ...t, groupe: 'Préparer la reconnaissance' })).concat([
  { id: 'dep-meteo', titre: 'Vérifier la météo du jour de reconnaissance', groupe: 'Préparer la reconnaissance', securite: true, ...METEO },
]);

const confiance = () => ({
  id: 'confiance', titre: 'Prévenir une personne de confiance', groupe: 'Avant de partir', securite: true,
  aide: 'Trajet, horaires et heure de retour prévue.', tel: true, message: 'confiance',
});

const terrain = () => [
  { id: 'enregistrer', titre: "Lancer l'enregistrement GPS, ou noter l'itinéraire à la main", aide: 'Utilise ton application GPS habituelle.' },
  { id: 'horaires', titre: 'Noter les heures de passage réelles' },
  { id: 'dangers', titre: 'Repérer les dangers', aide: 'Routes, passages glissants, chiens, travaux, chasse...', position: true, securite: true },
  { id: 'obstacles', titre: 'Repérer les obstacles et le balisage manquant', position: true },
  { id: 'points', titre: "Repérer les points d'eau, toilettes et lieux de pause", position: true },
  { id: 'reseau', titre: 'Repérer les zones sans réseau et les accès pour les secours', position: true, securite: true },
  { id: 'photos', titre: 'Prendre des photos des passages délicats' },
  { id: 'arreter', titre: "Arrêter et sauvegarder l'enregistrement GPS" },
].map((t) => ({ ...t, groupe: 'Sur le terrain' })).concat([
  { id: 'retour', titre: 'Prévenir la personne de confiance du retour', groupe: 'Au retour', tel: 'confiance', message: 'retour' },
]);

export const ETAPES = [
  {
    id: 'avant1', titre: 'Avant la 1re reconnaissance', ancre: 'reco1',
    taches: [
      { id: 'itineraire', titre: "Choisir l'itinéraire", groupe: 'Le parcours', aide: 'Adapté au public, à la distance et à la forme choisis.' },
      { id: 'gpx', titre: 'Tracer le trajet et noter distance et dénivelé', groupe: 'Le parcours', aide: "Dans ton application de cartographie. Reporte les chiffres dans « Modifier la rando » pour vérifier qu'ils conviennent au public." },
      { id: 'gpx-export', titre: 'Exporter le GPX initial', groupe: 'Le parcours' },
      { id: 'carte', titre: 'Préparer la carte papier du secteur', groupe: 'Le parcours', aide: 'Surligne le tracé, les échappatoires et les points de rendez-vous.', securite: true },
      { id: 'tableau', titre: 'Créer le tableau de marche initial', groupe: 'Le parcours', aide: 'Tronçons, distance, dénivelé, temps, pauses et heures de passage.' },
      { id: 'manger', titre: 'Trouver où manger', groupe: 'Le parcours' },
      { id: 'dormir', titre: 'Trouver où dormir', groupe: 'Le parcours', tel: true, si: itinerance },
      { id: 'mairie', titre: 'Appeler la mairie', groupe: 'Les contacts', aide: 'Travaux, arrêtés, stationnement. Consulte aussi son site.', tel: true },
      { id: 'chasse', titre: "Appeler l'association de chasse", groupe: 'Les contacts', aide: 'Dates et secteurs de battue.', tel: true, securite: true },
      { id: 'asso-rando', titre: "Appeler l'association de randonnée locale", groupe: 'Les contacts', aide: 'État des sentiers et du balisage.', tel: true },
      { id: 'office', titre: "Appeler l'office de tourisme", groupe: 'Les contacts', tel: true },
      { id: 'calendrier', titre: 'Publier la rando sur le calendrier du club', groupe: 'Le club', aide: 'Distance, dénivelé, parking.', message: 'annonce' },
      ...departReco(), ...sac(), confiance(),
    ],
  },
  { id: 'reco1', titre: '1re reconnaissance', ancre: 'reco1', alerte: ['avant1'], taches: terrain() },
  {
    id: 'apres1', titre: 'Après la 1re reconnaissance', ancre: 'reco1',
    taches: [
      { id: 'notifier', titre: 'Annoncer que la reconnaissance est faite', message: 'reco' },
      { id: 'gpx', titre: 'Corriger le GPX', aide: 'Compare le tracé prévu et le tracé réel. Garde les deux fichiers.' },
      { id: 'tableau', titre: 'Corriger le tableau de marche' },
      { id: 'imprimer', titre: 'Réimprimer la carte et le tableau de marche' },
      { id: 'contacts', titre: 'Recontacter les interlocuteurs si besoin', aide: 'Selon ce que tu as constaté sur le terrain.' },
    ],
  },
  { id: 'reco2', titre: '2e reconnaissance', ancre: 'reco2', alerte: ['reco2'], taches: [...departReco(), ...sac(), confiance(), ...terrain()] },
  {
    id: 'apres2', titre: 'Après la 2e reconnaissance', ancre: 'rando',
    taches: [
      { id: 'gpx', titre: 'Finaliser le GPX', j: -7 },
      { id: 'carte', titre: 'Préparer la carte définitive', j: -7, securite: true },
      { id: 'tableau', titre: 'Établir le tableau de marche définitif', j: -7 },
      { id: 'meteo', titre: 'Vérifier la météo', aide: 'Encore peu fiable à cette distance : à revérifier la veille et le jour même.', j: -7, ...METEO },
      { id: 'annonce', titre: "Finaliser l'annonce du calendrier", aide: 'Météo, matériel particulier, autres consignes.', j: -5, message: 'annonce' },
      { id: 'confirmer', titre: 'Confirmer la rando aux personnes contactées', j: -5, message: 'confirmation' },
      { id: 'accueil', titre: "Préparer le message d'accueil", j: -2, message: 'accueil' },
      { id: 'meteo-veille', titre: 'Vérifier la météo la veille', j: -1, securite: true, ...METEO },
    ],
  },
  {
    id: 'jour', titre: 'Jour de la rando', ancre: 'rando', alerte: ['apres2', 'jour'],
    taches: [
      { id: 'meteo', titre: 'Vérifier la météo ce matin', groupe: 'Avant de partir', securite: true, ...METEO },
      { id: 'doc-carte', titre: 'Prendre la carte papier', groupe: 'Avant de partir', securite: true },
      { id: 'doc-tableau', titre: 'Prendre le tableau de marche', groupe: 'Avant de partir' },
      { id: 'doc-gpx', titre: 'GPX définitif ouvert hors ligne', groupe: 'Avant de partir', securite: true },
      { id: 'doc-liste', titre: "Prendre la liste d'appel du club", groupe: 'Avant de partir' },
      confiance(), ...sac(),
      { id: 'gpx-serre-file', titre: 'Donner le GPX au serre-file', groupe: 'Au rendez-vous', securite: true },
      { id: 'gpx-eclaireur', titre: "Donner le GPX à l'éclaireur", groupe: 'Au rendez-vous', si: eclaireur },
      { id: 'numeros', titre: 'Échanger les numéros avec le serre-file', groupe: 'Au rendez-vous', securite: true },
      { id: 'appel', titre: "Faire l'appel et compter le groupe", groupe: 'Au rendez-vous', aide: 'Sur la liste papier du club : rien n\'est enregistré ici.', securite: true },
      { id: 'accueil', titre: "Faire le message d'accueil", groupe: 'Au rendez-vous', message: 'accueil' },
      { id: 'equipement', titre: "Vérifier l'équipement des participants", groupe: 'Au rendez-vous', aide: 'Chaussures, eau, vêtements.', securite: true },
      { id: 'enregistrer', titre: "Lancer l'enregistrement GPS définitif", groupe: 'Au rendez-vous' },
    ],
  },
  {
    id: 'fin', titre: 'Fin de la rando', ancre: 'fin',
    taches: [
      { id: 'recompter', titre: 'Recompter le groupe et vérifier que tout va bien', securite: true },
      { id: 'incidents', titre: 'Noter les incidents', aide: "Sans nom ni information de santé. Cette note est reprise dans le compte rendu.", position: true },
      { id: 'gps', titre: "Arrêter et sauvegarder l'enregistrement GPS" },
      { id: 'president', titre: 'Envoyer le compte rendu au président du club', tel: true, message: 'compteRendu' },
      { id: 'confiance', titre: 'Prévenir la personne de confiance du retour', tel: 'confiance', message: 'retour' },
      { id: 'bibliotheque', titre: 'Proposer la carte à la bibliothèque du club' },
    ],
  },
];

export const TYPES = {
  sante: { nom: 'Rando santé', km: 5, dplus: 50 },
  moyenne: { nom: 'Moyenne', km: 10, dplus: 300 },
  grande: { nom: 'Grande', km: 13, dplus: 500 },
  tresgrande: { nom: 'Très grande', km: 20, dplus: 800 },
};
export const FORMES = { boucle: 'Boucle', double: 'Double boucle', itinerance: 'Itinérance (plusieurs jours)' };
export const PUBLICS = { debutant: 'Non aguerri', aguerri: 'Aguerri' };
export const AGES = { tous: 'Tous âges', enfants: 'Familles, enfants', adultes: 'Adultes', seniors: 'Seniors' };
