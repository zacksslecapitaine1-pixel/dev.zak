"""Briques partagées : langue, chemins relatifs, en-tête et pied de page."""

import html
import json
import posixpath
import re
from pathlib import Path
from urllib.parse import quote

from content import site
from content.domains import DOMAINS

LANGS = ("fr", "en")
ROOT = Path(__file__).resolve().parent.parent.parent


def esc(value):
    return html.escape(str(value), quote=True)


def rich(value):
    """Texte de titre : les mots entre étoiles passent en écriture dorée (*mot*)."""
    return re.sub(r"\*(.+?)\*", r"<em>\1</em>", esc(value))


def plain(value):
    """Même texte sans les étoiles, pour les endroits qui n'affichent pas de mise en valeur."""
    return str(value).replace("*", "")


def pick(pair, lang):
    return pair[LANGS.index(lang)]


class Page:
    """Une page à produire : son chemin logique (sans langue) et sa langue."""

    def __init__(self, path, lang, translated=True):
        self.path = path
        self.lang = lang
        self.translated = translated
        self.output = path if lang == "fr" else posixpath.join("en", path)

    def t(self, key):
        return pick(site.TEXT[key], self.lang)

    def pick(self, pair):
        return pick(pair, self.lang)

    def field(self, record, name):
        return record[f"{self.lang}_{name}"]

    def asset(self, target):
        # Le numéro force le navigateur à reprendre la nouvelle version au lieu de celle gardée en mémoire.
        version = {"css/demo.css": "?v=2", "js/demo/main.js": "?v=2"}.get(target, "")
        return posixpath.relpath(target, posixpath.dirname(self.output) or ".") + version

    def link(self, target, translated=True):
        """Lien vers une page, dans la langue courante quand la traduction existe."""
        path, _, anchor = target.partition("#")
        if self.lang == "en" and translated:
            path = posixpath.join("en", path)
        href = self.asset(path)
        return f"{href}#{anchor}" if anchor else href

    def other_language(self):
        other = "en" if self.lang == "fr" else "fr"
        target = self.path if self.translated else "services/index.html"
        return other, self.asset(target if other == "fr" else posixpath.join("en", target))

    def url(self, lang=None):
        lang = lang or self.lang
        path = self.path if lang == "fr" else posixpath.join("en", self.path)
        if path == "index.html" or path.endswith("/index.html"):
            path = path[: -len("index.html")]
        return f"{site.SITE_URL}/{path}"


def whatsapp_link(text=""):
    suffix = f"?text={quote(text)}" if text else ""
    return f"https://wa.me/{site.WHATSAPP}{suffix}"


def button(label, href, tone="gold", attrs=""):
    return f'<a class="btn btn--{tone}" href="{esc(href)}" {attrs}>{esc(label)}</a>'


def external(label, href, tone="gold"):
    return button(label, href, tone, 'target="_blank" rel="noopener"')


def json_script(element_id, data):
    payload = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    return f'<script type="application/json" id="{element_id}">{payload}</script>'


def inline_styles(page, sheets):
    """Feuilles de style de la page d'accueil, écrites dans la page : le premier affichage n'attend aucun autre fichier."""
    prefix = page.asset("assets") + "/"
    css = ""
    for sheet in sheets:
        css += (ROOT / sheet).read_text(encoding="utf-8").replace("../assets/", prefix) + "\n"
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    css = re.sub(r"\s*\n\s*", " ", css)
    return f"<style>{css.strip()}</style>"


def boot_screen(page):
    """Écran de chargement de l'accueil : logo, phrase d'accueil, barre dorée et rideau en deux moitiés."""
    return f"""<div class="boot" aria-hidden="true">
  <div class="boot__half boot__half--top"></div>
  <div class="boot__half boot__half--bottom"></div>
  <div class="boot__glow"></div>
  <div class="boot__seam"></div>
  <div class="boot__center">
    <div class="boot__mark"><img src="{page.asset('assets/mark.webp')}" width="124" height="124" alt=""></div>
    <p class="boot__name">Dev.zak</p>
    <p class="boot__line">{esc(page.t('boot_line'))}</p>
  </div>
  <div class="boot__bar"><span class="boot__fill"></span></div>
</div>"""


BOOT_FLAG = (
    '<script>(function(){var r=document.documentElement;r.classList.add("js");'
    'try{if(/[?&]intro\\b/.test(location.search)||!sessionStorage.getItem("dz-boot"))r.classList.add("booting")}catch(e){}})()</script>'
)


def head(page, title, description, schemas, styles, preload_poster, boot=False):
    links = [f'<link rel="canonical" href="{page.url()}">']
    if page.translated:
        links += [f'<link rel="alternate" hreflang="{code}" href="{page.url(code)}">' for code in LANGS]
    if preload_poster:
        for suffix, media in (("-phone", "(max-width: 899px)"), ("", "(min-width: 900px)")):
            links.append(f'<link rel="preload" as="image" href="{page.asset(f"assets/universe-poster{suffix}.webp")}" media="{media}">')
        for suffix, media in (("-640", "(max-width: 899px)"), ("", "(min-width: 900px)")):
            links.append(f'<link rel="preload" as="image" href="{page.asset(f"assets/zak-portrait{suffix}.webp")}" media="{media}">')
    if page.output == "index.html":
        links.append(f'<meta name="google-site-verification" content="{site.GOOGLE_VERIFICATION}">')
    if boot:
        links.append(f'<link rel="preload" as="image" href="{page.asset("assets/mark.webp")}">')
        links.append(f'<link rel="modulepreload" href="{page.asset("js/universe.min.js")}">')
        sheets = inline_styles(page, ("css/boot.css", "css/base.css", "css/pages.css", *styles))
    else:
        sheets = "".join(f'<link rel="stylesheet" href="{page.asset(s)}">' for s in ("css/base.css", "css/pages.css", *styles))
    scripts = "".join(f'<script type="application/ld+json">{json.dumps(s, ensure_ascii=False)}</script>' for s in schemas)
    return f"""<head>
<meta charset="utf-8">
{BOOT_FLAG if boot else '<script>document.documentElement.classList.add("js")</script>'}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(description)}">
<meta name="theme-color" content="#07182B">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Dev.zak">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(description)}">
<meta property="og:url" content="{page.url()}">
<meta property="og:image" content="{site.SITE_URL}/assets/og-image.png">
<meta name="twitter:card" content="summary_large_image">
{"".join(links)}
<link rel="icon" type="image/png" href="{page.asset('assets/favicon-64.png')}">
<link rel="apple-touch-icon" href="{page.asset('assets/apple-touch-icon.png')}">
<link rel="manifest" href="{page.asset('manifest.webmanifest')}">
<link rel="preload" href="{page.asset('assets/fonts/archivo-latin-wdth-normal.woff2')}" as="font" type="font/woff2" crossorigin>
{sheets}
{scripts}
</head>"""


def header(page, current):
    other, other_href = page.other_language()
    items = []
    for key, target, label in site.NAV:
        mark = ' aria-current="page"' if key == current else ""
        items.append(f'<li><a href="{page.link(target)}"{mark}>{esc(page.pick(label))}</a></li>')
    return f"""<a class="skip" href="#contenu">{esc(page.t('skip'))}</a>
<header class="topbar">
  <div class="progress" aria-hidden="true"></div>
  <a class="brand" href="{page.link('index.html')}">
    <img src="{page.asset('assets/mark.webp')}" width="38" height="38" alt="">
    <span>Dev.zak</span>
  </a>
  <button class="menu-button" type="button" aria-expanded="false" aria-controls="menu" data-open="{esc(page.t('menu'))}" data-close="{esc(page.t('close'))}">{esc(page.t('menu'))}</button>
  <nav class="menu" id="menu">
    <ul>{"".join(items)}</ul>
    <div class="menu__end">
      <a class="menu__lang" href="{other_href}" hreflang="{other}" lang="{other}">{esc(page.t('other_lang'))}</a>
      {button(page.t('quote'), page.link('contact.html'))}
    </div>
  </nav>
</header>"""


def footer(page):
    domains = "".join(
        f'<li><a href="{page.link("solutions/" + d["slug"] + ".html")}">{esc(page.pick(d["name"]))}</a></li>'
        for d in DOMAINS
    )
    pages = "".join(f'<li><a href="{page.link(target)}">{esc(page.pick(label))}</a></li>' for _, target, label in site.NAV[1:])
    pages += f'<li><a href="{page.link("contact.html")}">{esc(page.t("contact"))}</a></li>'
    return f"""<footer class="footer">
  <div class="wrap footer__grid">
    <div>
      <p class="footer__brand">Dev.zak</p>
      <p>Oumate Razakou<br>{esc(page.t('location'))}</p>
      <ul>
        <li><a href="{whatsapp_link()}" target="_blank" rel="noopener">WhatsApp {esc(site.PHONE)}</a></li>
        <li><a href="mailto:{site.EMAIL}">{esc(site.EMAIL)}</a></li>
      </ul>
    </div>
    <ul>{pages}</ul>
    <ul>{domains}</ul>
  </div>
  <p class="wrap footer__rights">© 2025–{site.UPDATED[:4]} Dev.zak. {esc(page.t('rights'))}</p>
</footer>"""


def document(page, *, title, description, body, current="", schemas=(), styles=(), scripts=(), preload_poster=False, boot=False):
    modules = "".join(f'<script type="module" src="{page.asset(s)}"></script>' for s in ("js/site.js", *scripts))
    return f"""<!doctype html>
<html lang="{page.lang}">
{head(page, title, description, schemas, styles, preload_poster, boot)}
<body>
{boot_screen(page) if boot else ""}
{header(page, current)}
<main id="contenu">
{body}
</main>
{footer(page)}
{modules}
</body>
</html>
"""
