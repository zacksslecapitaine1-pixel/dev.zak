# -*- coding: utf-8 -*-
"""
Générateur du site Dev.zak.
Usage :  python3 tools/build.py
Produit : index.html, 404.html, services/*.html, js/i18n.js, sitemap.xml,
          et met à jour l'en-tête / pied de page des propositions historiques.
"""
import html
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from data import *  # noqa

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BY_SLUG = {s["slug"]: s for s in SERVICES}
BY_SLUG.update({s["slug"]: s for s in LEGACY})


def esc(s):
    return html.escape(s, quote=True)


def svg(name, size=20, cls="", sw=2, fill=False):
    if name == "wa":
        return f'<svg class="{cls}" width="{size}" height="{size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="{WA_PATH}"/></svg>'
    f = "currentColor" if fill else "none"
    return (f'<svg class="{cls}" width="{size}" height="{size}" viewBox="0 0 24 24" fill="{f}" stroke="currentColor" '
            f'stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICONS[name]}</svg>')


def ui(key, lang=0):
    return UI[key][lang]


def i18n(key):
    return f'data-i18n="{key}"'


def svc_url(s, base=""):
    return base + s.get("url", f"services/{s['slug']}.html")


def wa_link(text):
    from urllib.parse import quote
    return f"https://wa.me/{WA}?text={quote(text)}"


def write(path, content):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as fh:
        fh.write(content)
    print("  ✓", path)


# ─────────────────────────────────────────────────────────────────────────────
# Éléments communs
# ─────────────────────────────────────────────────────────────────────────────
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"/>'
         '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Sora:wght@300;400;500;600;700;800&display=swap"/>')


def head_icons(base):
    return (f'<link rel="icon" type="image/png" sizes="64x64" href="{base}assets/favicon-64.png"/>'
            f'<link rel="apple-touch-icon" href="{base}assets/apple-touch-icon.png"/>'
            f'<link rel="manifest" href="{base}manifest.webmanifest"/>')


def head(title, desc, path, base="", schema=None, og_title=None, noindex=False, extra_css=""):
    url = SITE + "/" + path
    og_title = og_title or title
    schema_tags = "".join(f'<script type="application/ld+json">{json.dumps(s, ensure_ascii=False, separators=(",", ":"))}</script>' for s in (schema or []))
    robots = "noindex, follow" if noindex else "index, follow, max-image-preview:large"
    return f"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}"/>
<meta name="author" content="Oumate Razakou — Dev.zak"/>
<meta name="robots" content="{robots}"/>
<meta name="theme-color" content="#0A1628"/>
<link rel="canonical" href="{url}"/>
<meta name="google-site-verification" content="googledb522d963f6779ad"/>
<meta property="og:type" content="website"/>
<meta property="og:url" content="{url}"/>
<meta property="og:title" content="{esc(og_title)}"/>
<meta property="og:description" content="{esc(desc)}"/>
<meta property="og:image" content="{SITE}/assets/og-image.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:locale" content="fr_FR"/>
<meta property="og:site_name" content="Dev.zak"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="{esc(og_title)}"/>
<meta name="twitter:description" content="{esc(desc)}"/>
<meta name="twitter:image" content="{SITE}/assets/og-image.png"/>
{head_icons(base)}
{FONTS}
<link rel="stylesheet" href="{base}css/main.css"/>
{extra_css}
<noscript><style>.reveal,.reveal-left,.reveal-right{{opacity:1!important;transform:none!important}}.dz-loader{{display:none!important}}</style></noscript>
{schema_tags}
</head>"""


def nav_services_mega(base, i18n_on):
    cols = ""
    for ck, c in CATS.items():
        items = [BY_SLUG[sl] for sl in ORDER if BY_SLUG[sl]["cat"] == ck]
        links = ""
        for s in items:
            tkey = f' data-i18n="svc_{s["slug"]}_t"' if i18n_on else ""
            links += (f'<a href="{svc_url(s, base)}"><span class="drop-icon">{svg(s["icon"], 16)}</span>'
                      f'<span{tkey}>{esc(s["fr_title"])}</span></a>')
        ck_attr = f' data-i18n="cat_{ck}"' if i18n_on else ""
        cols += f'<div class="mega-col"><div class="mega-title"{ck_attr}>{esc(c["fr"])}</div>{links}</div>'
    all_attr = ' data-i18n="nav_all_services"' if i18n_on else ""
    return (f'<div class="mega-menu" role="menu"><div class="mega-grid">{cols}</div>'
            f'<a class="mega-all" href="{base}services/index.html"><span{all_attr}>Voir tous les services</span>{svg("arrow", 14, sw=2.5)}</a></div>')


def header(base="", home=False, i18n_on=True, progress=False):
    """Barre de navigation + menu mobile."""
    def a(key, fr, href):
        at = f' data-i18n="{key}"' if i18n_on else ""
        return f'<a href="{href}"{at}>{fr}</a>'

    anchor = (lambda x: f"#{x}") if home else (lambda x: f"{base}index.html#{x}")
    home_href = "#home" if home else f"{base}index.html"
    svc_attr = ' data-i18n="nav_services"' if i18n_on else ""
    lang = ""
    if i18n_on:
        lang = ('<div class="nav-lang" role="group" aria-label="Langue"><button class="lang-btn active" data-lang="fr" type="button">FR</button>'
                '<button class="lang-btn" data-lang="en" type="button">EN</button></div>')
    cta_attr = ' data-i18n="nav_cta"' if i18n_on else ""
    mobile_links = ""
    for ck, c in CATS.items():
        mobile_links += f'<div class="mobile-nav-sep">{esc(c["fr"])}</div>'
        for sl in ORDER:
            s = BY_SLUG[sl]
            if s["cat"] == ck:
                mobile_links += f'<a href="{svc_url(s, base)}">{esc(s["fr_title"])}</a>'
    prog = '<div class="scroll-progress" aria-hidden="true"><span></span></div>' if progress else ""
    return f"""<!--NAVBAR-->
<a class="skip-link" href="#main"{' data-i18n="skip"' if i18n_on else ''}>Aller au contenu</a>
{prog}
<nav class="navbar" id="navbar" aria-label="Navigation principale">
  <a href="{home_href}" class="nav-brand" aria-label="Dev.zak — accueil">
    <img src="{base}assets/mark.webp" alt="" class="nav-logo" width="38" height="38"/>
    <span class="nav-brand-name">Dev<span>.</span>zak</span>
  </a>
  <div class="nav-links">
    {a("nav_home", "Accueil", home_href)}
    <div class="nav-dropdown">
      <button class="nav-dropdown-btn" type="button" aria-haspopup="true" aria-expanded="false"><span{svc_attr}>Services</span>{svg("down", 13, sw=2.5)}</button>
      {nav_services_mega(base, i18n_on)}
    </div>
    {a("nav_process", "Méthode", anchor("process"))}
    {a("nav_portfolio", "Réalisations", anchor("portfolio"))}
    {a("nav_about", "À propos", anchor("about"))}
    {a("nav_faq", "FAQ", anchor("faq"))}
    {a("nav_contact", "Contact", anchor("contact"))}
  </div>
  <div class="nav-right">
    {lang}
    <a href="{anchor('contact')}" class="nav-cta"{cta_attr}>Démarrer un projet</a>
    <button class="nav-hamburger" id="nav-hamburger" type="button" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="mobile-nav"><span></span><span></span><span></span></button>
  </div>
</nav>
<div class="mobile-nav" id="mobile-nav" role="dialog" aria-modal="true" aria-label="Menu">
  <button class="mobile-nav-close" id="mobile-nav-close" type="button" aria-label="Fermer le menu">{svg("close", 16, sw=2.5)}</button>
  <div class="mobile-nav-logo"><img src="{base}assets/mark.webp" alt="" width="36" height="36"/><span>Dev<b>.</b>zak</span></div>
  {a("nav_home", "Accueil", home_href)}
  {a("nav_process", "Méthode", anchor("process"))}
  {a("nav_portfolio", "Réalisations", anchor("portfolio"))}
  {a("nav_about", "À propos", anchor("about"))}
  {a("nav_faq", "FAQ", anchor("faq"))}
  {a("nav_contact", "Contact", anchor("contact"))}
  {mobile_links}
</div>
<!--/NAVBAR-->"""


def footer(base="", home=False, i18n_on=True):
    def at(k):
        return f' data-i18n="{k}"' if i18n_on else ""
    anchor = (lambda x: f"#{x}") if home else (lambda x: f"{base}index.html#{x}")
    top = ["site-web-dynamique", "site-vitrine", "boutique-en-ligne", "logiciel-de-gestion", "logiciel-entreprise", "agent-ia", "automatisation"]
    svc_links = "".join(f'<a href="{svc_url(BY_SLUG[s], base)}">{esc(BY_SLUG[s]["fr_title"])}</a>' for s in top)
    svc_links += f'<a href="{base}services/index.html">Tous les services →</a>'
    return f"""<!--FOOTER-->
<footer class="footer">
  <div class="container">
    <div class="footer-grid">
      <div>
        <div class="footer-brand"><img src="{base}assets/mark.webp" alt="" width="40" height="40"/><span class="footer-brand-name">Dev<span>.</span>zak</span></div>
        <p class="footer-desc"{at("footer_desc")}>{esc(ui("footer_desc"))}</p>
        <div class="footer-social">
          <a href="https://wa.me/{WA}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">{svg("wa", 18)}</a>
          <a href="mailto:{EMAIL}" aria-label="E-mail">{svg("mail", 18)}</a>
          <a href="https://github.com/zacksslecapitaine1-pixel" target="_blank" rel="noopener noreferrer" aria-label="GitHub">{svg("github", 18)}</a>
        </div>
      </div>
      <div>
        <div class="footer-col-title"{at("footer_nav")}>Navigation</div>
        <div class="footer-col-links">
          <a href="{'#home' if home else base + 'index.html'}"{at("nav_home")}>Accueil</a>
          <a href="{anchor('process')}"{at("nav_process")}>Méthode</a>
          <a href="{anchor('portfolio')}"{at("nav_portfolio")}>Réalisations</a>
          <a href="{anchor('about')}"{at("nav_about")}>À propos</a>
          <a href="{anchor('faq')}"{at("nav_faq")}>FAQ</a>
        </div>
      </div>
      <div>
        <div class="footer-col-title"{at("footer_services")}>Services</div>
        <div class="footer-col-links">{svc_links}</div>
      </div>
      <div>
        <div class="footer-col-title"{at("footer_contact")}>Contact</div>
        <div class="footer-col-links">
          <a href="mailto:{EMAIL}">{EMAIL}</a>
          <a href="https://wa.me/{WA}" target="_blank" rel="noopener noreferrer">{PHONE}</a>
          <a href="{anchor('contact')}">Lomé, Togo</a>
        </div>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© 2025–2026 Dev.zak — Oumate Razakou. <span{at("footer_rights")}>Tous droits réservés.</span></span>
      <span class="footer-made">Conçu et codé à Lomé</span>
    </div>
  </div>
</footer>
<a class="wa-float" href="https://wa.me/{WA}" target="_blank" rel="noopener noreferrer" aria-label="Discuter sur WhatsApp">{svg("wa", 26)}</a>
<button class="to-top" id="to-top" type="button" aria-label="Retour en haut"{' data-i18n-label="to_top"' if i18n_on else ''}>{svg("up", 18, sw=2.5)}</button>
<!--/FOOTER-->"""


# ─────────────────────────────────────────────────────────────────────────────
# Page d'accueil
# ─────────────────────────────────────────────────────────────────────────────
def service_card(s, base=""):
    g1, g2 = CATS[s["cat"]]["grad"]
    return f"""<a class="service-card reveal" href="{svc_url(s, base)}" data-cat="{s['cat']}" style="--g1:{g1};--g2:{g2}">
  <div class="service-icon">{svg(s['icon'], 22)}</div>
  <span class="service-cat" data-i18n="cat_{s['cat']}">{esc(CATS[s['cat']]['fr'])}</span>
  <h3 class="service-card-title" data-i18n="svc_{s['slug']}_t">{esc(s['fr_title'])}</h3>
  <p class="service-card-desc" data-i18n="svc_{s['slug']}_d">{esc(s['fr_short'])}</p>
  <span class="service-card-link"><span data-i18n="svc_link">Lire la documentation</span>{svg('arrow', 14, sw=2.5)}</span>
</a>"""


TECH = [("React", "#61DAFB"), ("Next.js", "#E2E8F0"), ("Node.js", "#68A063"), ("TypeScript", "#3178C6"), ("PHP / Laravel", "#FF5A4F"),
        ("Python", "#3776AB"), ("PostgreSQL", "#336791"), ("MySQL", "#00A3D9"), ("Supabase", "#3ECF8E"), ("Firebase", "#FFCA28"),
        ("n8n", "#FF6D5A"), ("OpenAI", "#10A37F"), ("Tailwind CSS", "#38BDF8"), ("Docker", "#2496ED"), ("Figma", "#F24E1E"), ("Stripe", "#6772E5")]


def build_home():
    lang_json_ld = {
        "@context": "https://schema.org", "@type": "ProfessionalService", "name": "Dev.zak",
        "description": "Création de sites web, logiciels de gestion, applications mobiles, agents IA et automatisations à Lomé, Togo.",
        "url": SITE, "logo": SITE + "/assets/logo.png", "image": SITE + "/assets/og-image.png",
        "founder": {"@type": "Person", "name": "Oumate Razakou", "jobTitle": "Développeur Full Stack & Spécialiste IA"},
        "address": {"@type": "PostalAddress", "addressLocality": "Lomé", "addressCountry": "TG"},
        "areaServed": ["TG", "Afrique de l'Ouest", "Afrique francophone"],
        "contactPoint": {"@type": "ContactPoint", "telephone": "+22892101969", "email": EMAIL, "contactType": "customer service", "availableLanguage": ["French", "English"]},
        "sameAs": [f"https://wa.me/{WA}", "https://github.com/zacksslecapitaine1-pixel"],
        "hasOfferCatalog": {"@type": "OfferCatalog", "name": "Services Dev.zak", "itemListElement": [
            {"@type": "Offer", "itemOffered": {"@type": "Service", "name": BY_SLUG[s]["fr_title"], "description": BY_SLUG[s]["fr_short"], "url": svc_url(BY_SLUG[s], SITE + "/")}} for s in ORDER]},
    }
    faq_ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, _, a, _ in FAQ]}

    # Hero cards
    hero_cards = ""
    for n, ic in enumerate(["bot", "globe", "database", "phone"], 1):
        hero_cards += (f'<div class="hero-card"><div class="hero-card-icon">{svg(ic, 26, sw=1.5)}</div>'
                       f'<div class="hero-card-title" data-i18n="hc_{n}_t">{esc(ui(f"hc_{n}_t"))}</div>'
                       f'<div class="hero-card-sub" data-i18n="hc_{n}_s">{esc(ui(f"hc_{n}_s"))}</div><div class="hero-card-dot"></div></div>')

    chips = "".join(f'<div class="tech-chip"><span class="tech-dot" style="background:{c}"></span>{esc(n)}</div>' for n, c in TECH)

    filters = '<button class="filter-btn active" type="button" data-filter="all" data-i18n="filter_all">Tous</button>'
    for ck, c in CATS.items():
        filters += f'<button class="filter-btn" type="button" data-filter="{ck}" data-i18n="cat_{ck}">{esc(c["fr"])}</button>'
    cards = "".join(service_card(BY_SLUG[s]) for s in ORDER)
    cards += f'''<a class="service-card service-card-cta reveal" href="#estimate" data-cat="cta">
  <div class="service-icon">{svg('sparkle', 22)}</div>
  <h3 class="service-card-title" data-i18n="svc_cta_t">{esc(ui('svc_cta_t'))}</h3>
  <p class="service-card-desc" data-i18n="svc_cta_d">{esc(ui('svc_cta_d'))}</p>
  <span class="service-card-link"><span data-i18n="svc_cta_l">{esc(ui('svc_cta_l'))}</span>{svg('arrow', 14, sw=2.5)}</span>
</a>'''

    steps = ""
    for n, (ft, _, fd, _) in enumerate(STEPS):
        steps += (f'<li class="step reveal"><span class="step-num">{n + 1:02d}</span><div class="step-body">'
                  f'<h3 data-i18n="step_{n}_t">{esc(ft)}</h3><p data-i18n="step_{n}_d">{esc(fd)}</p></div></li>')

    why = ""
    for n, (ic, ft, _, fd, _) in enumerate(WHY):
        why += (f'<div class="why-card reveal"><div class="why-icon">{svg(ic, 22)}</div>'
                f'<h3 data-i18n="why_{n}_t">{esc(ft)}</h3><p data-i18n="why_{n}_d">{esc(fd)}</p></div>')

    portfolio = ""
    for n, p in enumerate(PORTFOLIO):
        tags = "".join(f'<span class="tag">{esc(t)}</span>' for t in p["tags"])
        links = f'<a class="portfolio-link" href="https://github.com/zacksslecapitaine1-pixel/{p["repo"]}" target="_blank" rel="noopener noreferrer">{svg("github", 15)}<span data-i18n="portfolio_code">Voir le code</span></a>'
        if p.get("live"):
            links += f'<a class="portfolio-link" href="{p["live"]}" target="_blank" rel="noopener noreferrer">{svg("external", 15)}<span data-i18n="portfolio_live">Voir le site</span></a>'
        portfolio += f"""<article class="portfolio-card reveal">
  <div class="portfolio-thumb"><div class="portfolio-thumb-icon">{svg(p['icon'], 44, sw=1.2)}</div><span class="portfolio-num">{n + 1:02d}</span></div>
  <div class="portfolio-info">
    <div class="portfolio-tags">{tags}</div>
    <h3 class="portfolio-title" data-i18n="pf_{n}_t">{esc(p['fr_title'])}</h3>
    <p class="portfolio-desc" data-i18n="pf_{n}_d">{esc(p['fr_desc'])}</p>
    <div class="portfolio-links">{links}</div>
  </div>
</article>"""

    portfolio += f'''<article class="portfolio-card portfolio-card-cta reveal">
  <div class="portfolio-cta-inner">
    <h3 data-i18n="pf_cta_t">{esc(ui('pf_cta_t'))}</h3>
    <p data-i18n="pf_cta_d">{esc(ui('pf_cta_d'))}</p>
    <a class="btn btn-primary" href="#estimate"><span data-i18n="svc_cta_l">{esc(ui('svc_cta_l'))}</span>{svg('arrow', 16, sw=2.5)}</a>
  </div>
</article>'''

    est_chips = "".join(
        f'<label class="chip"><input type="checkbox" name="est-service" value="{v}"/><span data-i18n="opt_{v}">{esc(fr)}</span></label>'
        for v, fr, en in FORM_OPTIONS if v != "autre")
    est_times = "".join(
        f'<label class="chip"><input type="radio" name="est-time" value="{n}"{" checked" if n == 1 else ""}/><span data-i18n="est_t{n}">{esc(ui(f"est_t{n}"))}</span></label>'
        for n in range(1, 5))

    faq = ""
    for n, (q, _, a, _) in enumerate(FAQ):
        faq += (f'<details class="faq-item reveal"><summary><span data-i18n="faq_{n}_q">{esc(q)}</span>{svg("down", 18, sw=2.5)}</summary>'
                f'<div class="faq-answer"><p data-i18n="faq_{n}_a">{esc(a)}</p></div></details>')

    select_opts = f'<option value="" data-i18n="form_select">{esc(ui("form_select"))}</option>' + "".join(
        f'<option value="{v}" data-i18n="opt_{v}">{esc(fr)}</option>' for v, fr, en in FORM_OPTIONS)

    skills = ["React / Next.js", "Node.js / Express", "PHP / Laravel", "PostgreSQL / MySQL", "OpenAI / Mistral / Claude", "n8n / Automatisation", "Sécurité web", "DevOps / Déploiement"]
    skill_icons = ["code", "zap", "code", "database", "bot", "zap", "lock", "layers"]
    skills_html = "".join(f'<div class="skill-chip">{svg(ic, 14)} {esc(s)}</div>' for s, ic in zip(skills, skill_icons))

    body = f"""<body class="home">
{header(base="", home=True, i18n_on=True, progress=True)}

<div class="dz-loader" id="dz-loader" aria-hidden="true">
  <div class="dz-loader-inner"><img src="assets/mark.webp" alt="" width="64" height="64"/><div class="dz-loader-bar"><div class="dz-loader-fill"></div></div></div>
</div>
<div class="dz-cursor" id="dz-cursor" aria-hidden="true"><div class="dz-cursor-dot"></div><div class="dz-cursor-ring"></div></div>

<main id="main">
<!-- HERO -->
<section class="hero" id="home">
  <canvas id="particles-canvas" aria-hidden="true"></canvas>
  <div class="hero-gradient" aria-hidden="true"></div>
  <div class="hero-grid" aria-hidden="true"></div>
  <div class="container">
    <div class="hero-inner">
      <div class="hero-text">
        <div class="hero-badge" data-i18n="hero_badge">Disponible pour de nouveaux projets</div>
        <h1 class="hero-title"><span data-i18n="hero_title_1">{esc(ui('hero_title_1'))}</span><br/><span class="highlight" data-i18n="hero_title_2">{esc(ui('hero_title_2'))}</span> <span data-i18n="hero_title_3">{esc(ui('hero_title_3'))}</span></h1>
        <div class="hero-typed-row"><span id="typed-text">{esc(ui('typed')[0][0])}</span><span class="cursor-blink" aria-hidden="true"></span></div>
        <p class="hero-desc" data-i18n="hero_desc">{esc(ui('hero_desc'))}</p>
        <div class="hero-actions">
          <a href="#services" class="btn btn-primary btn-lg magnetic"><span data-i18n="hero_btn_primary">{esc(ui('hero_btn_primary'))}</span>{svg('arrow', 18, sw=2.5)}</a>
          <a href="#estimate" class="btn btn-outline btn-lg" data-i18n="hero_btn_secondary">{esc(ui('hero_btn_secondary'))}</a>
        </div>
        <div class="hero-stats">
          <div class="stat-item"><span class="stat-num" data-target="25" data-suffix="+">25+</span><span class="stat-label" data-i18n="stat_1">Projets livrés</span></div>
          <div class="stat-item"><span class="stat-num" data-target="4" data-suffix="+">4+</span><span class="stat-label" data-i18n="stat_2">Ans d'expérience</span></div>
          <div class="stat-item"><span class="stat-num" data-target="20" data-suffix="+">20+</span><span class="stat-label" data-i18n="stat_3">Clients satisfaits</span></div>
          <div class="stat-item"><span class="stat-num" data-target="{len(ORDER)}" data-suffix="">{len(ORDER)}</span><span class="stat-label" data-i18n="stat_4">Services</span></div>
        </div>
      </div>
      <div class="hero-visual" aria-hidden="true">{hero_cards}</div>
    </div>
  </div>
  <a class="scroll-hint" href="#services" aria-label="Défiler">{svg('down', 20, sw=2)}</a>
</section>

<div class="marquee-wrap" aria-hidden="true"><div class="marquee-track">{chips}{chips}</div></div>

<!-- SERVICES -->
<section class="section" id="services">
  <div class="container">
    <div class="section-header centered">
      <div class="section-tag reveal" data-i18n="services_tag">Services</div>
      <h2 class="section-title reveal reveal-delay-1"><span data-i18n="services_title">{esc(ui('services_title'))}</span> <em data-i18n="services_title_hl">{esc(ui('services_title_hl'))}</em></h2>
      <p class="section-subtitle reveal reveal-delay-2" data-i18n="services_subtitle">{esc(ui('services_subtitle'))}</p>
    </div>
    <div class="filter-bar reveal" role="tablist" aria-label="Filtrer les services">{filters}</div>
    <div class="services-grid" id="services-grid">{cards}</div>
  </div>
</section>

<!-- PROCESS -->
<section class="section section-bg" id="process">
  <div class="container">
    <div class="section-header centered">
      <div class="section-tag reveal" data-i18n="process_tag">Méthode</div>
      <h2 class="section-title reveal reveal-delay-1"><span data-i18n="process_title">{esc(ui('process_title'))}</span> <em data-i18n="process_title_hl">{esc(ui('process_title_hl'))}</em></h2>
      <p class="section-subtitle reveal reveal-delay-2" data-i18n="process_subtitle">{esc(ui('process_subtitle'))}</p>
    </div>
    <ol class="steps">{steps}</ol>
  </div>
</section>

<!-- WHY -->
<section class="section" id="why">
  <div class="container">
    <div class="section-header centered">
      <div class="section-tag reveal" data-i18n="why_tag">Pourquoi Dev.zak</div>
      <h2 class="section-title reveal reveal-delay-1"><span data-i18n="why_title">{esc(ui('why_title'))}</span> <em data-i18n="why_title_hl">{esc(ui('why_title_hl'))}</em></h2>
      <p class="section-subtitle reveal reveal-delay-2" data-i18n="why_subtitle">{esc(ui('why_subtitle'))}</p>
    </div>
    <div class="why-grid">{why}</div>
  </div>
</section>

<!-- PORTFOLIO -->
<section class="section section-bg" id="portfolio">
  <div class="container">
    <div class="section-header centered">
      <div class="section-tag reveal" data-i18n="portfolio_tag">Réalisations</div>
      <h2 class="section-title reveal reveal-delay-1"><span data-i18n="portfolio_title">{esc(ui('portfolio_title'))}</span> <em data-i18n="portfolio_title_hl">{esc(ui('portfolio_title_hl'))}</em></h2>
      <p class="section-subtitle reveal reveal-delay-2" data-i18n="portfolio_subtitle">{esc(ui('portfolio_subtitle'))}</p>
    </div>
    <div class="portfolio-grid">{portfolio}</div>
  </div>
</section>

<!-- ABOUT -->
<section class="section" id="about">
  <div class="container">
    <div class="about-grid">
      <div class="about-img-col reveal reveal-left">
        <div class="about-card"><img src="assets/logo.webp" alt="Logo Dev.zak" width="640" height="757" loading="lazy"/></div>
        <div class="about-badge"><span class="about-badge-num">4+</span><span class="about-badge-text" data-i18n="stat_2">Ans d'expérience</span></div>
      </div>
      <div class="reveal reveal-right">
        <div class="section-tag" data-i18n="about_tag">À propos</div>
        <h2 class="section-title" data-i18n="about_title">{esc(ui('about_title'))}</h2>
        <p class="about-p" data-i18n="about_desc">{esc(ui('about_desc'))}</p>
        <p class="about-p muted" data-i18n="about_vision">{esc(ui('about_vision'))}</p>
        <div class="skills-grid">{skills_html}</div>
      </div>
    </div>
  </div>
</section>

<!-- ESTIMATE -->
<section class="section section-bg" id="estimate">
  <div class="container">
    <div class="section-header centered">
      <div class="section-tag reveal" data-i18n="est_tag">Configurateur</div>
      <h2 class="section-title reveal reveal-delay-1"><span data-i18n="est_title">{esc(ui('est_title'))}</span> <em data-i18n="est_title_hl">{esc(ui('est_title_hl'))}</em></h2>
      <p class="section-subtitle reveal reveal-delay-2" data-i18n="est_subtitle">{esc(ui('est_subtitle'))}</p>
    </div>
    <div class="est-wrap reveal">
      <form class="est-form" id="est-form" novalidate>
        <fieldset><legend data-i18n="est_q1">{esc(ui('est_q1'))}</legend><div class="chips">{est_chips}</div></fieldset>
        <fieldset><legend data-i18n="est_q2">{esc(ui('est_q2'))}</legend><div class="chips">{est_times}</div></fieldset>
        <fieldset><legend data-i18n="est_q3">{esc(ui('est_q3'))}</legend><input type="text" id="est-org" class="est-input" data-i18n-ph="est_ph_org" placeholder="{esc(ui('est_ph_org'))}" autocomplete="organization"/></fieldset>
      </form>
      <aside class="est-summary" aria-live="polite">
        <div class="est-summary-title">{svg('sparkle', 18)}<span data-i18n="est_summary">{esc(ui('est_summary'))}</span></div>
        <ul id="est-list"></ul>
        <p class="est-empty" id="est-empty" data-i18n="est_empty">{esc(ui('est_empty'))}</p>
        <a class="btn btn-primary btn-full btn-lg" id="est-send" href="https://wa.me/{WA}" target="_blank" rel="noopener noreferrer">{svg('wa', 18)}<span data-i18n="est_send">{esc(ui('est_send'))}</span></a>
      </aside>
    </div>
  </div>
</section>

<!-- FAQ -->
<section class="section" id="faq">
  <div class="container narrow">
    <div class="section-header centered">
      <div class="section-tag reveal" data-i18n="faq_tag">FAQ</div>
      <h2 class="section-title reveal reveal-delay-1"><span data-i18n="faq_title">{esc(ui('faq_title'))}</span> <em data-i18n="faq_title_hl">{esc(ui('faq_title_hl'))}</em></h2>
    </div>
    <div class="faq-list">{faq}</div>
  </div>
</section>

<!-- CTA -->
<section class="section cta-section">
  <div class="cta-wrap"><div class="cta-banner"><div class="cta-inner">
    <h2 class="cta-title" data-i18n="cta_title">{esc(ui('cta_title'))}</h2>
    <p class="cta-sub" data-i18n="cta_sub">{esc(ui('cta_sub'))}</p>
    <a href="https://wa.me/{WA}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-lg magnetic">{svg('wa', 18)}<span data-i18n="cta_btn">{esc(ui('cta_btn'))}</span></a>
  </div></div></div>
</section>

<!-- CONTACT -->
<section class="section" id="contact">
  <div class="container">
    <div class="section-header centered">
      <div class="section-tag reveal" data-i18n="contact_tag">Contact</div>
      <h2 class="section-title reveal reveal-delay-1"><span data-i18n="contact_title">{esc(ui('contact_title'))}</span> <em data-i18n="contact_title_hl">{esc(ui('contact_title_hl'))}</em></h2>
      <p class="section-subtitle reveal reveal-delay-2" data-i18n="contact_subtitle">{esc(ui('contact_subtitle'))}</p>
    </div>
    <div class="contact-grid">
      <div class="contact-card-info reveal reveal-left">
        <img src="assets/mark.webp" alt="" class="contact-logo" width="56" height="56" loading="lazy"/>
        <div class="contact-info-name">Dev.zak</div>
        <div class="contact-info-role"><span>Oumate Razakou</span> — <span data-i18n="contact_role">{esc(ui('contact_role'))}</span></div>
        <div class="contact-items">
          <a class="contact-item" href="mailto:{EMAIL}"><div class="contact-item-ico">{svg('mail', 17)}</div><div><div class="contact-item-lbl">E-mail</div><div class="contact-item-val">{EMAIL}</div></div></a>
          <a class="contact-item" href="https://wa.me/{WA}" target="_blank" rel="noopener noreferrer"><div class="contact-item-ico">{svg('wa', 17)}</div><div><div class="contact-item-lbl">WhatsApp</div><div class="contact-item-val">{PHONE}</div></div></a>
          <div class="contact-item"><div class="contact-item-ico">{svg('pin', 17)}</div><div><div class="contact-item-lbl" data-i18n="contact_loc">Localisation</div><div class="contact-item-val">Lomé, Togo</div></div></div>
        </div>
        <div class="contact-wa"><a href="https://wa.me/{WA}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-full">{svg('wa', 17)}<span data-i18n="contact_wa">WhatsApp direct</span></a></div>
      </div>
      <div class="contact-form-wrap reveal reveal-right">
        <form id="contact-form" novalidate>
          <div class="form-row">
            <div class="form-group"><label for="f-name" data-i18n="form_name">Nom complet</label><input id="f-name" type="text" name="name" data-i18n-ph="form_ph_name" placeholder="Votre nom" autocomplete="name" required/></div>
            <div class="form-group"><label for="f-email" data-i18n="form_email">Adresse e-mail</label><input id="f-email" type="email" name="email" data-i18n-ph="form_ph_email" placeholder="votre@email.com" autocomplete="email" required/></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label for="f-phone" data-i18n="form_phone">Téléphone / WhatsApp</label><input id="f-phone" type="tel" name="phone" data-i18n-ph="form_ph_phone" placeholder="+228 XX XX XX XX" autocomplete="tel"/></div>
            <div class="form-group"><label for="f-service" data-i18n="form_service">Service souhaité</label><select id="f-service" name="service">{select_opts}</select></div>
          </div>
          <div class="form-group"><label for="f-message" data-i18n="form_message">Décrivez votre projet</label><textarea id="f-message" name="message" rows="5" data-i18n-ph="form_ph_message" placeholder="Décrivez votre projet, vos besoins, votre échéance…" required></textarea></div>
          <button type="submit" class="btn btn-primary btn-full btn-lg" data-i18n="form_submit">Envoyer le message</button>
        </form>
      </div>
    </div>
  </div>
</section>
</main>

{footer(base="", home=True, i18n_on=True)}

<script src="js/i18n.js"></script>
<script src="js/main.js"></script>
</body>
</html>"""
    title = "Dev.zak — Sites web, logiciels de gestion, applications & agents IA | Lomé, Togo"
    desc = ("Dev.zak (Oumate Razakou) crée à Lomé, Togo : sites web dynamiques, boutiques en ligne, logiciels de gestion et d'entreprise, "
            "applications mobiles, agents IA et automatisations n8n. Devis gratuit sous 48h.")
    write("index.html", head(title, desc, "", "", [lang_json_ld, faq_ld]) + "\n" + body)


# ─────────────────────────────────────────────────────────────────────────────
# Pages de services (documentation)
# ─────────────────────────────────────────────────────────────────────────────
def related(s, n=3):
    same = [BY_SLUG[x] for x in ORDER if x != s["slug"] and BY_SLUG[x]["cat"] == s["cat"]]
    rest = [BY_SLUG[x] for x in ORDER if x != s["slug"] and BY_SLUG[x]["cat"] != s["cat"]]
    return (same + rest)[:n]


def build_service(s):
    g1, g2 = CATS[s["cat"]]["grad"]
    title = f"{s['fr_title']} à Lomé, Togo — Dev.zak"
    desc = f"{s['fr_short']} Documentation complète : fonctionnalités, cas d'usage, technologies, délais et FAQ. Devis gratuit."
    path = f"services/{s['slug']}.html"
    schema = [
        {"@context": "https://schema.org", "@type": "Service", "name": s["fr_title"], "description": s["fr_short"],
         "provider": {"@type": "ProfessionalService", "name": "Dev.zak", "url": SITE},
         "areaServed": ["TG", "Afrique francophone"], "url": f"{SITE}/{path}"},
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Accueil", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "Services", "item": SITE + "/services/index.html"},
            {"@type": "ListItem", "position": 3, "name": s["fr_title"], "item": f"{SITE}/{path}"}]},
        {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in s["faq"]]},
    ]
    msg = f"Bonjour Dev.zak, je suis intéressé(e) par votre service « {s['fr_title']} ». Pouvons-nous en discuter ?"

    sections = [("intro", "Présentation"), ("features", "Fonctionnalités"), ("usecases", "Cas d'usage"),
                ("deliverables", "Ce que vous recevez"), ("tech", "Technologies"), ("timeline", "Délais"), ("faq", "Questions fréquentes"), ("action", "Passer à l'action")]
    side_links = "".join(f'<a class="docs-nav-link{" active" if i == 0 else ""}" data-section="{sid}" href="#{sid}">{esc(lbl)}</a>' for i, (sid, lbl) in enumerate(sections))
    other = "".join(f'<a class="docs-nav-link" href="{svc_url(o, "../")}">{esc(o["fr_title"])}</a>' for o in related(s, 5))

    features = "".join(f'<div class="feature-card"><div class="feature-check">{svg("check", 15, sw=3)}</div><div><h3>{esc(t)}</h3><p>{esc(d)}</p></div></div>' for t, d in s["features"])
    usecases = "".join(f'<div class="docs-module"><div class="docs-module-header" style="background:linear-gradient(135deg,{g1},{g2})"><div class="docs-module-header-icon">{svg("layers", 18)}</div><div class="docs-module-header-title">{esc(t)}</div></div><div class="docs-module-body"><p>{esc(d)}</p></div></div>' for t, d in s["usecases"])
    for_who = "".join(f"<li>{esc(x)}</li>" for x in s["for_who"])
    deliverables = "".join(f"<li>{esc(x)}</li>" for x in s["deliverables"])
    tech_rows = "".join(f"<tr><td><strong>{esc(a)}</strong></td><td>{esc(b)}</td></tr>" for a, b in s["tech"])
    faq = "".join(f'<details class="faq-item"><summary><span>{esc(q)}</span>{svg("down", 18, sw=2.5)}</summary><div class="faq-answer"><p>{esc(a)}</p></div></details>' for q, a in s["faq"])
    rel = "".join(service_card(o, "../") .replace(" reveal", "") for o in related(s))
    packs_callout = ""
    if s["cat"] == "web":
        packs_callout = ('<div class="docs-callout"><div class="docs-callout-title">Offres packagées</div>'
                         '<p>Vous préférez une offre clé en main ? Découvrez les packs <strong>Essentiel</strong>, <strong>Professionnel</strong> et <strong>E-commerce</strong> '
                         f'avec leurs contenus et leurs délais : <a href="../{PACKS_PAGE["url"]}"><strong>voir les packs Web →</strong></a></p></div>')

    body = f"""<body class="service-page" data-i18n-off>
{header(base="../", home=False, i18n_on=False)}
<header class="page-header" style="--g1:{g1};--g2:{g2}">
  <div class="page-header-inner">
    <nav class="breadcrumb" aria-label="Fil d'Ariane"><a href="../index.html">Accueil</a><span class="sep">/</span><a href="index.html">Services</a><span class="sep">/</span><span>{esc(s['fr_title'])}</span></nav>
    <div class="page-header-icon">{svg(s['icon'], 30, sw=1.6)}</div>
    <h1>{esc(s['fr_title'])}</h1>
    <p>{esc(s['tagline'])}</p>
    <div class="page-header-actions">
      <a class="btn btn-primary btn-lg" href="{wa_link(msg)}" target="_blank" rel="noopener noreferrer">{svg('wa', 18)}Demander un devis gratuit</a>
      <a class="btn btn-outline btn-lg" href="#features">Voir les fonctionnalités</a>
    </div>
  </div>
</header>
<div class="docs-progress"><div class="docs-progress-bar"></div></div>
<div class="docs-layout after-header">
  <aside class="docs-sidebar" aria-label="Sommaire">
    <div class="docs-sidebar-header">
      <div class="docs-sidebar-icon">{svg(s['icon'], 18)}</div>
      <div><div class="docs-sidebar-title">{esc(s['fr_title'])}</div><div class="docs-sidebar-sub">Documentation du service</div></div>
    </div>
    <div class="docs-nav-group"><div class="docs-nav-group-title">Sur cette page</div>{side_links}</div>
    <div class="docs-nav-group"><div class="docs-nav-group-title">Autres services</div>{other}<a class="docs-nav-link all" href="index.html">Tous les services →</a></div>
  </aside>
  <main class="docs-content" id="main">
    <section class="docs-section" id="intro">
      <div class="docs-section-tag">{esc(CATS[s['cat']]['fr'])}</div>
      <h2>Présentation</h2>
      <p>{esc(s['intro'])}</p>
      <h3>Pour qui ?</h3>
      <ul>{for_who}</ul>
    </section>
    <section class="docs-section" id="features">
      <h2>Fonctionnalités</h2>
      <p>Chaque projet est composé à partir des briques ci-dessous : vous ne payez que ce dont vous avez besoin.</p>
      <div class="feature-grid">{features}</div>
    </section>
    <section class="docs-section" id="usecases">
      <h2>Cas d'usage</h2>
      <p>Quelques exemples concrets de ce que cette solution permet de faire.</p>
      {usecases}
    </section>
    <section class="docs-section" id="deliverables">
      <h2>Ce que vous recevez</h2>
      <ul>{deliverables}</ul>
      <div class="docs-callout docs-callout-success"><div class="docs-callout-title">Engagement qualité</div><p>Aucun projet n'est livré tant qu'il n'a pas été testé sur mobile et ordinateur, et validé avec vous.</p></div>
    </section>
    <section class="docs-section" id="tech">
      <h2>Technologies</h2>
      <p>Je choisis les outils les plus adaptés à votre projet, pas ceux qui sont à la mode.</p>
      <table class="docs-table docs-table-plain"><thead><tr><th>Domaine</th><th>Outils</th></tr></thead><tbody>{tech_rows}</tbody></table>
    </section>
    <section class="docs-section" id="timeline">
      <h2>Délais</h2>
      <div class="docs-callout docs-callout-scenario"><div class="docs-callout-title">Délai indicatif</div><p>{esc(s['timeline'])}</p></div>
      <p>Le calendrier précis est fixé dans le devis, après un premier échange pour mesurer l'ampleur du projet.</p>
    </section>
    <section class="docs-section" id="faq">
      <h2>Questions fréquentes</h2>
      <div class="faq-list">{faq}</div>
    </section>
    <section class="docs-section" id="action">
      <h2>Passer à l'action</h2>
      <p>La première étape est simple, gratuite et sans engagement : on échange sur votre projet et vous recevez un devis détaillé sous 48 heures.</p>
      <div class="docs-cta">
        <a href="{wa_link(msg)}" target="_blank" rel="noopener noreferrer" class="docs-cta-card"><div class="docs-cta-label">WhatsApp / Appel</div><div class="docs-cta-value">{PHONE}</div></a>
        <a href="mailto:{EMAIL}?subject={esc(s['fr_title'])}" class="docs-cta-card"><div class="docs-cta-label">E-mail</div><div class="docs-cta-value">{EMAIL}</div></a>
      </div>
      {packs_callout}
      <h3 class="related-title">Services complémentaires</h3>
      <div class="related-grid">{rel}</div>
    </section>
  </main>
</div>
{footer(base="../", home=False, i18n_on=False)}
<script src="../js/main.js"></script>
<script src="../js/docs.js"></script>
</body>
</html>"""
    write(path, head(title, desc, path, "../", schema, og_title=f"{s['fr_title']} — Dev.zak", extra_css='<link rel="stylesheet" href="../css/docs.css"/>') + "\n" + body)


def build_hub():
    path = "services/index.html"
    title = "Tous les services — Sites web, logiciels, IA, automatisation | Dev.zak"
    desc = "Les 14 services de Dev.zak à Lomé, Togo : sites web dynamiques et vitrines, boutiques en ligne, logiciels de gestion et d'entreprise, applications mobiles, agents IA, automatisation, design, SEO et maintenance."
    groups = ""
    for ck, c in CATS.items():
        items = [BY_SLUG[sl] for sl in ORDER if BY_SLUG[sl]["cat"] == ck]
        cards = "".join(service_card(s, "../").replace(" reveal", "") for s in items)
        groups += f'<section class="hub-group"><h2 class="hub-title">{esc(c["fr"])}</h2><div class="services-grid">{cards}</div></section>'
    schema = [{"@context": "https://schema.org", "@type": "ItemList", "name": "Services Dev.zak", "itemListElement": [
        {"@type": "ListItem", "position": n + 1, "name": BY_SLUG[sl]["fr_title"], "url": svc_url(BY_SLUG[sl], SITE + "/")} for n, sl in enumerate(ORDER)]}]
    body = f"""<body class="service-page" data-i18n-off>
{header(base="../", home=False, i18n_on=False)}
<header class="page-header">
  <div class="page-header-inner">
    <nav class="breadcrumb" aria-label="Fil d'Ariane"><a href="../index.html">Accueil</a><span class="sep">/</span><span>Services</span></nav>
    <h1>Tous les services</h1>
    <p>Tout ce qui peut se créer numériquement, avec une documentation claire pour chaque service.</p>
    <div class="page-header-actions"><a class="btn btn-primary btn-lg" href="../index.html#estimate">Décrire mon projet</a></div>
  </div>
</header>
<main id="main" class="container hub">{groups}
<div class="docs-callout hub-packs"><div class="docs-callout-title">Offres packagées</div><p>Pour un site web clé en main, consultez les packs <strong>Essentiel</strong>, <strong>Professionnel</strong> et <strong>E-commerce</strong> : <a href="../{PACKS_PAGE["url"]}"><strong>voir les packs Web →</strong></a></p></div></main>
{footer(base="../", home=False, i18n_on=False)}
<script src="../js/main.js"></script>
</body>
</html>"""
    write(path, head(title, desc, path, "../", schema) + "\n" + body)


def build_404():
    body = f"""<body class="service-page" data-i18n-off>
{header(base="", home=False, i18n_on=False)}
<main id="main" class="notfound"><div class="container">
  <div class="nf-code">404</div>
  <h1>Cette page est introuvable</h1>
  <p>Le lien est peut-être incorrect ou la page a été déplacée. Retournez à l'accueil ou parcourez les services.</p>
  <div class="page-header-actions"><a class="btn btn-primary btn-lg" href="index.html">Retour à l'accueil</a><a class="btn btn-outline-dark btn-lg" href="services/index.html">Voir les services</a></div>
</div></main>
{footer(base="", home=False, i18n_on=False)}
<script src="js/main.js"></script>
</body>
</html>"""
    write("404.html", head("Page introuvable — Dev.zak", "Page introuvable.", "404.html", "", noindex=True) + "\n" + body)


# ─────────────────────────────────────────────────────────────────────────────
# i18n.js, sitemap, manifest, netlify.toml
# ─────────────────────────────────────────────────────────────────────────────
def build_i18n():
    out = {"fr": {}, "en": {}}
    for k, (fr, en) in UI.items():
        out["fr"][k], out["en"][k] = fr, en
    for ck, c in CATS.items():
        out["fr"][f"cat_{ck}"], out["en"][f"cat_{ck}"] = c["fr"], c["en"]
    for sl, s in BY_SLUG.items():
        out["fr"][f"svc_{sl}_t"], out["en"][f"svc_{sl}_t"] = s["fr_title"], s["en_title"]
        out["fr"][f"svc_{sl}_d"], out["en"][f"svc_{sl}_d"] = s["fr_short"], s["en_short"]
    for n, (ft, et, fd, ed) in enumerate(STEPS):
        out["fr"][f"step_{n}_t"], out["en"][f"step_{n}_t"] = ft, et
        out["fr"][f"step_{n}_d"], out["en"][f"step_{n}_d"] = fd, ed
    for n, (_, ft, et, fd, ed) in enumerate(WHY):
        out["fr"][f"why_{n}_t"], out["en"][f"why_{n}_t"] = ft, et
        out["fr"][f"why_{n}_d"], out["en"][f"why_{n}_d"] = fd, ed
    for n, p in enumerate(PORTFOLIO):
        out["fr"][f"pf_{n}_t"], out["en"][f"pf_{n}_t"] = p["fr_title"], p["en_title"]
        out["fr"][f"pf_{n}_d"], out["en"][f"pf_{n}_d"] = p["fr_desc"], p["en_desc"]
    out["fr"]["portfolio_live"], out["en"]["portfolio_live"] = "Voir le site", "View site"
    for n, (fq, eq, fa, ea) in enumerate(FAQ):
        out["fr"][f"faq_{n}_q"], out["en"][f"faq_{n}_q"] = fq, eq
        out["fr"][f"faq_{n}_a"], out["en"][f"faq_{n}_a"] = fa, ea
    for v, fr, en in FORM_OPTIONS:
        out["fr"][f"opt_{v}"], out["en"][f"opt_{v}"] = fr, en
    js = ("/* Généré par tools/build.py — ne pas modifier à la main. */\n"
          "window.DZ_I18N = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n"
          f"window.DZ_WA = \"{WA}\";\n")
    write("js/i18n.js", js)


def build_sitemap():
    urls = [("", "1.0", "weekly"), ("services/index.html", "0.9", "weekly")]
    urls += [(f"services/{s['slug']}.html", "0.8", "monthly") for s in SERVICES]
    urls += [(l["url"], "0.8", "monthly") for l in LEGACY]
    rows = "".join(f"\n  <url>\n    <loc>{SITE}/{u}</loc>\n    <lastmod>{TODAY}</lastmod>\n    <changefreq>{cf}</changefreq>\n    <priority>{p}</priority>\n  </url>\n" for u, p, cf in urls)
    write("sitemap.xml", f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{rows}\n</urlset>\n')


def build_misc():
    manifest = {"name": "Dev.zak — Oumate Razakou", "short_name": "Dev.zak", "description": "Sites web, logiciels, applications et agents IA à Lomé, Togo.",
                "start_url": "/", "display": "standalone", "background_color": "#0A1628", "theme_color": "#0A1628", "lang": "fr",
                "icons": [{"src": "assets/apple-touch-icon.png", "sizes": "180x180", "type": "image/png"}, {"src": "assets/mark.webp", "sizes": "192x192", "type": "image/webp"}]}
    write("manifest.webmanifest", json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    toml = """[build]
  publish = "."

[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options = "nosniff"
    X-Frame-Options = "SAMEORIGIN"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "camera=(), microphone=(), geolocation=()"

[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=604800"
"""
    write("netlify.toml", toml)


# ─────────────────────────────────────────────────────────────────────────────
# Mise à jour des propositions historiques (en-tête, pied, scripts)
# ─────────────────────────────────────────────────────────────────────────────
def patch_legacy():
    for l in LEGACY:
        p = os.path.join(ROOT, l["url"])
        with open(p, encoding="utf-8") as fh:
            src = fh.read()
        # icônes + polices dans <head> (idempotent)
        block = head_icons("../") + FONTS
        src = src.replace(block, "")
        src = re.sub(r'<link rel="icon"[^>]*/>', "", src)
        src = src.replace('<link rel="stylesheet" href="../css/main.css"/>', block + '\n  <link rel="stylesheet" href="../css/main.css"/>', 1)
        nav = header(base="../", home=False, i18n_on=False)
        if "<!--NAVBAR-->" in src:
            src = re.sub(r"<!--NAVBAR-->.*?<!--/NAVBAR-->", lambda m: nav, src, flags=re.S, count=1)
        else:
            src = re.sub(r"<!-- NAVBAR -->.*?(?=<div class=\"docs-progress\">)", lambda m: nav + "\n\n", src, flags=re.S, count=1)
        foot = footer(base="../", home=False, i18n_on=False)
        if "<!--FOOTER-->" in src:
            src = re.sub(r"<!--FOOTER-->.*?<!--/FOOTER-->", lambda m: foot, src, flags=re.S, count=1)
        else:
            src = re.sub(r'<footer class="footer".*?</footer>', lambda m: foot, src, flags=re.S, count=1)
        if "../js/main.js" not in src:
            src = src.replace('<script src="../js/docs.js"></script>', '<script src="../js/main.js"></script>\n<script src="../js/docs.js"></script>', 1)
        if "service-page" not in src:
            src = src.replace("<body>", '<body class="service-page" data-i18n-off>', 1)
        if 'name="description"' not in src:
            src = re.sub(r"(</title>)", lambda m: m.group(1) + '\n  <meta name="description" content="' + esc(l["fr_short"]) + ' Proposition détaillée Dev.zak, Lomé, Togo."/>\n  <meta name="robots" content="index, follow"/>\n  <link rel="canonical" href="' + SITE + "/" + l["url"] + '"/>', src, count=1)
        # <main> unique pour le lien d'évitement
        if 'id="main"' not in src:
            src = src.replace('<main class="docs-content">', '<main class="docs-content" id="main">', 1)
        with open(p, "w", encoding="utf-8") as fh:
            fh.write(src)
        print("  ✓", l["url"], "(mis à jour)")


if __name__ == "__main__":
    print("Génération du site Dev.zak…")
    build_home()
    build_hub()
    build_404()
    for s in SERVICES:
        build_service(s)
    build_i18n()
    build_sitemap()
    build_misc()
    patch_legacy()
    print("Terminé.")
