# Dev.zak — Site officiel d'Oumate Razakou

Site de **Dev.zak** (Oumate Razakou, alias Zackss), développeur Full Stack et spécialiste de l'automatisation par l'IA à Lomé, Togo : sites web dynamiques et vitrines, boutiques en ligne, logiciels de gestion et d'entreprise, applications mobiles, agents IA, automatisation n8n, design, SEO et maintenance.

**Site principal :** https://dev-zak.netlify.app
**Miroir GitHub Pages :** https://zacksslecapitaine1-pixel.github.io/dev.zak/

## Contenu

- **Accueil** : hero animé, 14 services filtrables, méthode en 6 étapes, atouts, réalisations, configurateur de projet (envoi WhatsApp), FAQ, contact. Bilingue FR / EN.
- **14 services documentés** : chaque service a sa page (présentation, fonctionnalités, cas d'usage, livrables, technologies, délais, FAQ) dans `services/` ; l'agent IA, le streaming et les packs Web gardent leurs pages dans `propositions/`.
- **SEO** : données structurées schema.org (ProfessionalService, Service, FAQPage, BreadcrumbList), Open Graph, sitemap, robots.
- **Performance et accessibilité** : polices en `preconnect`, images WebP, animations coupées si `prefers-reduced-motion`, lien d'évitement, navigation clavier, curseur personnalisé réservé aux souris.

## Stack technique

HTML · CSS · JavaScript (sans framework ni dépendance) · schema.org · Netlify · GitHub Pages

## Architecture

```
dev.zak/
├── index.html              Accueil (généré)
├── 404.html                Page d'erreur (générée)
├── services/               Hub + 12 pages de documentation (générées)
├── propositions/           Agent IA, streaming, packs Web
├── css/                    main.css (site), docs.css (pages de documentation)
├── js/                     main.js (comportements), docs.js (sommaire), i18n.js (traductions, généré)
├── assets/                 logo, badge, favicon, image de partage
├── tools/
│   ├── data.py             Contenu : services, FAQ, étapes, traductions
│   └── build.py            Générateur des pages, du sitemap et de i18n.js
├── netlify.toml            En-têtes de sécurité et cache
├── manifest.webmanifest
├── sitemap.xml
└── robots.txt
```

## Modifier le contenu

Les pages d'accueil et de services sont **générées** à partir de `tools/data.py`. Pour ajouter ou modifier un service, une question de la FAQ ou un texte :

```bash
# 1. éditer tools/data.py
# 2. régénérer le site
python3 tools/build.py
# 3. tester en local
python3 -m http.server 8000
```

Ne modifiez pas à la main `index.html`, `services/*.html` ni `js/i18n.js` : ils seraient écrasés à la prochaine génération.

## Déploiement

Site statique : aucune compilation côté hébergeur. Chaque envoi sur la branche `master` publie sur GitHub Pages ; Netlify sert le domaine principal.

## Auteur

**Zackss (Oumate Razakou)** — Full Stack Developer & AI Automation, Lomé, Togo.
Email : zacksslecapitaine.1@gmail.com · WhatsApp : +228 92 10 19 69
