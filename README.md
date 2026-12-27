# Aide Animateur Rando

La check-list de l'animateur de randonnée, de la préparation au retour. Sans compte, utilisable hors ligne.

**Toutes les données restent sur le téléphone.** Le VPS distribue seulement l'application : il ne reçoit ni les randos, ni les notes, ni les contacts. Plusieurs clubs peuvent donc utiliser la même adresse, et chacun ne voit que ses propres randos.

## Publier sur GitHub Pages (sans VPS)

1. Rends le dépôt public : **Settings**, **General**, tout en bas **Change visibility**. Un abonnement GitHub payant permet de le garder privé ; retire alors la ligne `if` de `.github/workflows/pages.yml`.
2. **Settings**, **Pages**, **Source** : choisis **GitHub Actions**.
3. **Actions**, **Publier sur GitHub Pages**, **Run workflow**.

L'application est ensuite à l'adresse <https://adamdecoudier.github.io/aideRando/>. Chaque modification envoyée sur la branche par défaut est publiée automatiquement, si les tests passent.

## Installer sur le VPS

Il faut un nom de domaine (ou sous-domaine) dont l'enregistrement DNS `A` pointe vers le VPS, ainsi que Git et Docker avec Docker Compose. Pour installer Docker, suis la [documentation officielle](https://docs.docker.com/engine/install/).

Vérifie d'abord si un site occupe déjà les ports web :

```sh
sudo ss -ltnp | grep -E ':(80|443) '
```

Récupère l'application :

```sh
git clone https://github.com/AdamDecoudier/aideRando.git
cd aideRando
```

Si le dépôt est privé, GitHub demande ton identifiant et un jeton d'accès.

### Cas A : la commande n'affiche rien

Remplace `rando.exemple.fr` par ton domaine :

```sh
echo "DOMAINE=rando.exemple.fr" > .env
docker compose up -d --build
```

Les ports 80 et 443 doivent être ouverts dans le pare-feu. Le certificat HTTPS est obtenu et renouvelé automatiquement auprès de Let's Encrypt.

### Cas B : un serveur web tourne déjà

L'application écoute alors sur le port 8080 du VPS, sans être exposée à Internet :

```sh
docker compose -f compose.proxy.yaml up -d --build
```

Si le port 8080 est pris, ajoute `PORT=8090` dans un fichier `.env`. Puis renvoie ton domaine vers ce port. Exemple avec Nginx, dans `/etc/nginx/sites-available/rando` :

```nginx
server {
    listen 80;
    server_name rando.exemple.fr;
    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
    }
}
```

```sh
sudo ln -s /etc/nginx/sites-available/rando /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d rando.exemple.fr
```

Le HTTPS est indispensable : sans lui, ni le mode hors ligne ni la position GPS ne fonctionnent.

### Mettre à jour

```sh
git pull
docker compose up -d --build                           # cas A
docker compose -f compose.proxy.yaml up -d --build     # cas B
```

Les téléphones proposent ensuite « Mettre à jour ». Les randos sont conservées.

**Ne change pas de domaine** sans prévenir : les données sont liées à l'adresse. Chacun doit d'abord faire une sauvegarde, puis la restaurer à la nouvelle adresse.

## Sauvegarder et restaurer

Rien n'est à sauvegarder sur le VPS. Sur le téléphone : **Réglages et sauvegarde**, puis **Sauvegarder mes randos**. Garde le fichier ailleurs que sur le téléphone. **Restaurer un fichier** sert aussi à changer de téléphone. Une rando plus récente sur l'appareil n'est jamais remplacée.

## À vérifier sur Android et iPhone

- [ ] Installer l'application sur l'écran d'accueil, puis l'ouvrir depuis son icône
- [ ] Créer une rando et cocher des tâches
- [ ] Passer en mode avion, fermer l'application, la rouvrir : tout est encore là
- [ ] En mode avion, cocher et écrire une note, fermer, rouvrir : rien n'est perdu
- [ ] Bouton Secours : la position s'affiche dehors. Toucher 112 doit demander une confirmation. **Annule, ne lance pas l'appel.**
- [ ] « Appeler » ouvre le téléphone avec le bon numéro
- [ ] « Envoyer par SMS » ouvre un message prérempli
- [ ] Sauvegarder, supprimer la rando, restaurer le fichier
- [ ] Lire l'écran en plein soleil

## Modifier les check-lists

Les tâches sont dans `public/modele.js`. Ne renomme jamais un `id` existant : les coches déjà faites seraient perdues.

## Tests

```sh
npm test                    # règles de calcul
npm install && npx playwright install chromium
npm run e2e                 # parcours complet dans un navigateur
```
