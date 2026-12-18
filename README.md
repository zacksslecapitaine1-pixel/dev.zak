# Dev.zak

Site de **Dev.zak** (Oumate Razakou, alias Zackss), développeur Full Stack et spécialiste de l'automatisation par l'IA à Lomé, Togo. Il présente tout ce qui peut se construire pour un métier : site web, boutique en ligne, logiciel de gestion, application mobile, agent IA.

**Site principal :** https://dev-zak.netlify.app

## Ce que contient le site

- **Accueil** : une entrée en plein écran (le portrait de Zackss, son nom en grand et une courte présentation de « notre monde »), puis un univers en relief (huit quartiers, un par métier, reliés à un logiciel central) que l'on parcourt en faisant défiler la page, un bandeau doré des services, une démonstration, la liste des métiers et celle des services.
- **Démonstration** : le visiteur passe une commande sur « son site » et voit le stock et les ventes bouger dans « son logiciel ». Il peut saisir le nom de son commerce et choisir une couleur. Les articles et les prix sont fictifs.
- **Logiciel de gestion** et **Vente en ligne** : deux pages complètes (raisons d'avoir un bon site, ce que fait le logiciel, lien avec le site, comparaison avec un cahier).
- **8 pages métiers** (`solutions/`), **14 fiches de services** (`services/`), **formules de site web** et **agent IA** (`propositions/`), **à propos**, **contact** (formulaire qui prépare un message WhatsApp ou e-mail).
- **Français et anglais** : l'anglais est sous `en/`. Les longues fiches de services restent en français, sauf le logiciel de gestion et la vente en ligne.
- **Écran de chargement** (accueil seulement) : logo, phrase d'accueil et barre dorée qui suit le vrai chargement, puis un rideau qui s'ouvre. Une seule fois par visite ; ajouter `?intro` à l'adresse pour le revoir. Le style de l'accueil est écrit dans la page elle-même (`tools/render/common.py`) pour que l'écran s'affiche tout de suite ; code dans `js/boot.js` et `css/boot.css`.
- **Style** : bleu nuit, blanc cendré et or champagne ; titres en Archivo, mots mis en valeur en Cormorant italique (écrits `*mot*` dans `content/`) ; coins arrondis, verre dépoli, dégradés et apparition douce au défilement. Les animations s'arrêtent si le visiteur demande moins de mouvement.
- **Mobile d'abord** : texte lisible sans zoom, boutons de 44 px au minimum, aucune page ne déborde. Sans WebGL ou avec le mouvement réduit, une image fixe remplace le relief.

Le site ne présente aucun projet réalisé, volontairement : chaque visiteur reste libre d'imaginer ce qui peut être construit pour lui.

## Organisation

```
content/        Textes du site (français et anglais), un fichier par sujet
tools/          Génération des pages (build.py, render/) et des images (snapshots.py)
src/universe/   Scène en relief (three.js), regroupée dans js/universe.min.js
js/             Menu et apparitions (site.js), entrée de l'accueil (entrance.js), formulaire de devis, démonstration (js/demo/)
css/            base.css (commun), pages.css, home.css, demo.css
tests/          Tests de la démonstration, du formulaire et des pages générées
assets/         Logo, portrait (zak-portrait*.webp), polices, affiches de l'univers, images des métiers
*.html          Pages générées : ne pas les modifier à la main
```

## Travailler sur le site

Il faut Python 3 et Node.js. Pour les images, Google Chrome, Playwright et Pillow.

```bash
npm install
# modifier un texte dans content/, puis :
python3 tools/build.py        # régénère toutes les pages et le plan du site
npm run bundle                # reconstruit js/universe.min.js après un changement dans src/universe/
python3 tools/snapshots.py    # refait les affiches et l'image de partage après un changement de la scène
npm test                      # tests de la démonstration, du formulaire et des pages
python3 -m http.server 8000   # voir le site sur http://localhost:8000
```

`js/universe.min.js` et les pages générées sont versionnés : l'hébergeur ne compile rien.

## Déploiement

Site statique. Netlify publie le dossier tel quel à chaque envoi sur la branche `master`. L'ancienne adresse `/propositions/streaming.html` est redirigée vers `/services/ecran-accueil-tv.html` (voir `netlify.toml`).

## Auteur

**Zackss (Oumate Razakou)** : Full Stack Developer et AI Automation, Lomé, Togo.
E-mail : zacksslecapitaine.1@gmail.com · WhatsApp : +228 92 10 19 69
