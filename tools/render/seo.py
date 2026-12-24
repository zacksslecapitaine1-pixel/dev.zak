"""Données structurées, plan du site et robots."""

from content import site


def business():
    return {
        "@context": "https://schema.org",
        "@type": "ProfessionalService",
        "name": "Dev.zak",
        "alternateName": ["Dev zak", "Zackss"],
        "description": "Développeur full stack et de logiciels, data analyst, spécialisé en intelligence artificielle à Lomé, Togo. Sites web, logiciels de gestion, applications et solutions numériques.",
        "url": f"{site.SITE_URL}/",
        "telephone": site.PHONE,
        "email": site.EMAIL,
        "image": f"{site.SITE_URL}/assets/og-image.png",
        "address": {"@type": "PostalAddress", "addressLocality": "Lomé", "addressCountry": "TG"},
        "founder": {
            "@type": "Person", "name": "Oumate Razakou", "alternateName": "Zackss", "jobTitle": ["Développeur full stack", "Développeur de logiciels", "Data analyst", "Spécialiste en intelligence artificielle"],
            "knowsAbout": ["Développement web", "Développement full stack", "Logiciels de gestion", "Applications mobiles",
                           "Automatisation", "Intelligence artificielle", "Analyse de données", "Big Data",
                           "Logiciels en réseau pour plusieurs utilisateurs", "Bases de données", "Solutions numériques sur mesure"],
        },
        "areaServed": ["Lomé", "Togo"],
        "knowsLanguage": ["fr", "en"],
    }


def website():
    return {"@context": "https://schema.org", "@type": "WebSite", "name": "Dev.zak", "url": f"{site.SITE_URL}/"}


def service(page, record):
    return {
        "@context": "https://schema.org",
        "@type": "Service",
        "name": page.field(record, "title"),
        "description": page.field(record, "short"),
        "provider": {"@type": "ProfessionalService", "name": "Dev.zak", "url": f"{site.SITE_URL}/"},
        "areaServed": "Togo",
    }


def faq(pairs):
    return {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in pairs],
    }


def breadcrumbs(page, name):
    home = f"{site.SITE_URL}/" if page.lang == "fr" else f"{site.SITE_URL}/en/"
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": page.t("home"), "item": home},
            {"@type": "ListItem", "position": 2, "name": name, "item": page.url()},
        ],
    }


def sitemap(pages):
    entries = "".join(f"<url><loc>{p.url()}</loc><lastmod>{site.UPDATED}</lastmod></url>\n" for p in pages)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{entries}</urlset>\n'


def robots():
    return f"User-agent: *\nAllow: /\n\nSitemap: {site.SITE_URL}/sitemap.xml\n"
