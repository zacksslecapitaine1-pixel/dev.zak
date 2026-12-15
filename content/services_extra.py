"""Agent IA, écran d'accueil pour hôtels et packs web."""

AGENT_IA = {
    "slug": "agent-ia", "url": "propositions/agent-ia.html", "cat": "ia",
    "fr_title": "Agent IA sur mesure", "en_title": "Custom AI agent",
    "fr_short": "Un assistant qui répond à vos clients, prépare vos documents et suit vos demandes à toute heure.",
    "en_short": "An assistant that answers your customers, prepares documents and follows up requests at any hour.",
    "tagline": "Chaque client reçoit une réponse, même quand votre équipe dort",
    "intro": "Un agent IA est un assistant branché sur vos propres outils. Il lit les demandes reçues sur WhatsApp, par e-mail ou sur votre site, répond avec vos tarifs et vos disponibilités, enregistre la demande et prévient votre équipe. Vous décidez de ce qu'il peut faire seul et de ce qui attend votre accord.",
    "for_who": ["Restaurants, hôtels, résidences et auberges", "Salons, cabinets et prestataires sur rendez-vous", "Boutiques physiques et en ligne", "Équipes débordées par les messages et les appels", "Dirigeants qui veulent des chiffres sans les calculer à la main"],
    "features": [
        ("Réponses à toute heure", "Disponibilités, tarifs et conditions envoyés sur WhatsApp, par e-mail ou dans la discussion du site."),
        ("Réservations et commandes", "La demande est enregistrée, le planning est mis à jour et l'équipe est prévenue."),
        ("Rappels et relances", "Rappel avant un rendez-vous, relance d'un devis ou d'un paiement, message après la visite."),
        ("Documents préparés", "Devis, factures, reçus et contrats générés à partir de la demande, puis classés."),
        ("E-mails résumés et rédigés", "Les messages importants sont résumés, les réponses sont proposées et vous validez avant l'envoi."),
        ("Appels téléphoniques", "Possible avec un service vocal : prise de demande et transfert au responsable si le cas est délicat."),
        ("Rapports réguliers", "Le point du jour ou de la semaine : demandes reçues, ventes, réservations et messages en attente."),
        ("Contrôle humain", "Les actions sensibles restent bloquées tant que le responsable n'a pas dit oui."),
    ],
    "usecases": [
        ("Hôtel ou résidence", "Un message arrive à 23 h pour vendredi : l'agent vérifie les chambres, répond et prépare la réservation."),
        ("Restaurant", "Prise de réservation, confirmation et rappel, avec la liste du soir envoyée à l'équipe."),
        ("Boutique", "Réponses sur le stock et les prix, prise de commande et suivi de la livraison."),
        ("Cabinet", "Prise de rendez-vous, envoi des pièces à fournir et relance des dossiers incomplets."),
    ],
    "deliverables": ["Agent configuré avec vos informations", "Canaux connectés (WhatsApp, e-mail, site)", "Règles de validation écrites avec vous", "Tableau de suivi des conversations", "Formation du responsable", "Suivi pendant la mise en route"],
    "tech": [("Modèles", "Claude, OpenAI, Mistral"), ("Orchestration", "n8n, webhooks, API"), ("Canaux", "WhatsApp Business, e-mail, site web"), ("Données", "PostgreSQL, Google Sheets, CRM")],
    "timeline": "Un premier agent en 2 à 4 semaines selon les canaux et les outils à relier.",
    "faq": [
        ("L'agent peut-il se tromper ?", "Oui, comme tout assistant. C'est pourquoi on limite ce qu'il peut affirmer, on teste avec vos cas et on garde votre validation sur les actions importantes."),
        ("Faut-il changer de numéro WhatsApp ?", "Cela dépend de votre compte actuel et des règles de WhatsApp Business. On le vérifie au début du projet."),
        ("Combien ça coûte ?", "Le devis dépend des canaux, des tâches confiées et du volume de messages. Les frais d'usage des services d'IA sont indiqués à part."),
    ],
}

HOTEL_TV = {
    "slug": "ecran-accueil-tv", "url": "services/ecran-accueil-tv.html", "cat": "soft",
    "fr_title": "Écran d'accueil TV pour hôtels", "en_title": "Hotel TV welcome screen",
    "fr_short": "Sur la télé de chaque chambre : bienvenue, services de l'hôtel, commande au restaurant et infos utiles.",
    "en_short": "On every room TV: welcome message, hotel services, restaurant orders and useful information.",
    "tagline": "La télé de la chambre devient la réception de votre client",
    "intro": "À l'arrivée, le client voit son nom, le code Wi-Fi, les horaires et les services de l'établissement. Il peut demander du linge ou commander un repas avec la télécommande, et la réception reçoit la demande. Pour ses films et séries, il utilise ses propres comptes sur la télé.",
    "for_who": ["Hôtels et résidences meublées", "Auberges et maisons d'hôtes", "Cliniques avec chambres particulières", "Salles d'attente et halls d'accueil"],
    "features": [
        ("Message de bienvenue", "Nom du client, numéro de chambre et langue choisie dès l'allumage."),
        ("Services de l'hôtel", "Ménage, linge, taxi ou réveil demandés depuis la télé."),
        ("Restaurant et bar", "Carte avec photos et commande envoyée en cuisine."),
        ("Infos pratiques", "Wi-Fi, horaires, plan, numéros utiles et lieux à visiter."),
        ("Gestion à distance", "La réception modifie les textes, les prix et les photos pour toutes les chambres."),
        ("Lien avec votre logiciel", "Les demandes et les commandes arrivent sur la note de la chambre."),
    ],
    "usecases": [
        ("Résidence meublée", "Consignes d'arrivée, Wi-Fi et contact du gardien affichés sans papier."),
        ("Hôtel avec restaurant", "Le dîner est commandé depuis la chambre et ajouté à la note."),
    ],
    "deliverables": ["Application installée sur vos téléviseurs ou boîtiers compatibles", "Espace de gestion pour la réception", "Contenus de départ mis en page", "Formation du personnel", "Maintenance après installation"],
    "tech": [("Écran", "Application web pour Android TV et boîtiers compatibles"), ("Serveur", "Node.js, Supabase"), ("Gestion", "Tableau de bord web")],
    "timeline": "3 à 6 semaines selon le nombre de chambres et les services proposés.",
    "faq": [
        ("Mes télés actuelles conviennent-elles ?", "Une télé avec port HDMI suffit en général, avec un boîtier compatible. On le vérifie sur place."),
        ("Les abonnements de films sont-ils inclus ?", "Non. Les clients se connectent à leurs propres comptes, ou l'hôtel souscrit les offres officielles prévues pour les établissements."),
    ],
}

PACKS = {
    "slug": "site-web", "url": "propositions/site-web.html",
    "columns": ("Essentiel", "Pro", "Boutique"),
    "en_columns": ("Essential", "Professional", "E-commerce"),
    "rows": [
        ("Pages sur mesure", "Custom pages", ("Jusqu'à 5", "Jusqu'à 15", "Jusqu'à 15 et le catalogue"), ("Up to 5", "Up to 15", "Up to 15 plus catalogue")),
        ("Adapté au téléphone", "Phone friendly", (True, True, True), None),
        ("Formulaire de contact", "Contact form", (True, True, True), None),
        ("Référencement de base", "Basic SEO", (True, True, True), None),
        ("Domaine et hébergement accompagnés", "Domain and hosting guidance", (True, True, True), None),
        ("Réservation ou rendez-vous", "Booking or appointments", (False, True, True), None),
        ("Actualités ou blog", "News or blog", (False, True, True), None),
        ("Statistiques de visites", "Visit statistics", (False, True, True), None),
        ("Panier et paiement en ligne", "Cart and online payment", (False, False, True), None),
        ("Stocks et commandes", "Stock and orders", (False, False, True), None),
        ("Délai indicatif", "Indicative timeline", ("1 à 2 semaines", "2 à 4 semaines", "3 à 6 semaines"), ("1 to 2 weeks", "2 to 4 weeks", "3 to 6 weeks")),
    ],
}
