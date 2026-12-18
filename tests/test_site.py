"""Vérifie les pages générées : liens, structure et règles de style du site."""

import re
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parent.parent
PAGES = sorted(p for p in ROOT.rglob("*.html") if "node_modules" not in p.parts and p.name != "googledb522d963f6779ad.html")
CSS = sorted((ROOT / "css").glob("*.css"))
SOURCES = [*CSS, *(p for p in sorted((ROOT / "js").rglob("*.js")) if not p.name.endswith(".min.js")), *sorted((ROOT / "src").rglob("*.js")), *sorted((ROOT / "tools").rglob("*.py"))]
EMOJI = re.compile("[\U0001F300-\U0001FAFF☀-➿⭐✨]")
ARROWS = re.compile("[→←↑↓➜➤▶►▸›]|&rarr;|&larr;")


class Collector(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links, self.ids, self.headings, self.tags = [], set(), [], []
        self._heading = None
        self.title = self.lang = self.canonical = self.description = None
        self._in_title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.tags.append(tag)
        if a.get("id"):
            self.ids.add(a["id"])
        for key in ("href", "src", "srcset", "action"):
            if a.get(key):
                self.links.append(a[key].split()[0] if key == "srcset" else a[key])
        if tag == "html":
            self.lang = a.get("lang")
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href")
        if tag == "meta" and a.get("name") == "description":
            self.description = a.get("content")
        if tag in ("h1", "h2", "h3"):
            self._heading = ""
        if tag == "title":
            self._in_title = True

    def handle_endtag(self, tag):
        if tag in ("h1", "h2", "h3") and self._heading is not None:
            self.headings.append(self._heading.strip())
            self._heading = None
        if tag == "title":
            self._in_title = False

    def handle_data(self, data):
        if self._heading is not None:
            self._heading += data
        if self._in_title:
            self.title = (self.title or "") + data


def parse(path):
    collector = Collector()
    collector.feed(path.read_text(encoding="utf-8"))
    return collector


def visible_text(path):
    html = path.read_text(encoding="utf-8")
    html = re.sub(r"<(script|style)\b.*?</\1>", "", html, flags=re.S)
    return re.sub(r"<[^>]+>", " ", html)


class SiteTests(unittest.TestCase):
    def test_pages_exist_in_both_languages(self):
        names = {p.relative_to(ROOT).as_posix() for p in PAGES}
        for page in ("index.html", "services/index.html", "services/logiciel-de-gestion.html", "services/boutique-en-ligne.html",
                     "a-propos.html", "contact.html", "solutions/hotel.html", "404.html", "propositions/site-web.html"):
            self.assertIn(page, names)
        for page in ("en/index.html", "en/services/index.html", "en/a-propos.html", "en/contact.html", "en/solutions/hotel.html"):
            self.assertIn(page, names)

    def test_internal_links_resolve(self):
        for path in PAGES:
            if path.name == "404.html":
                continue
            collector = parse(path)
            for link in collector.links:
                if re.match(r"^(https?:|mailto:|tel:|data:|#)", link) or link in ("", "/"):
                    continue
                target, _, fragment = link.partition("#")
                resolved = (path.parent / unquote(urlparse(target).path)).resolve()
                self.assertTrue(resolved.exists(), f"{path.relative_to(ROOT)} : lien cassé {link}")
                if fragment and resolved.suffix == ".html":
                    self.assertIn(fragment, parse(resolved).ids, f"{path.relative_to(ROOT)} : ancre absente {link}")
            for link in collector.links:
                if link.startswith("#") and len(link) > 1:
                    self.assertIn(link[1:], collector.ids, f"{path.relative_to(ROOT)} : ancre {link}")

    def test_each_page_has_title_description_language_and_canonical(self):
        for path in PAGES:
            collector = parse(path)
            where = path.relative_to(ROOT).as_posix()
            self.assertTrue(collector.title and collector.title.strip(), f"{where} : titre")
            self.assertTrue(collector.description, f"{where} : description")
            self.assertEqual(collector.lang, "en" if where.startswith("en/") else "fr", where)
            self.assertTrue(collector.canonical or where == "404.html", f"{where} : canonical")

    def test_one_h1_per_page(self):
        for path in PAGES:
            self.assertEqual(parse(path).tags.count("h1"), 1, path.relative_to(ROOT).as_posix())

    def test_headings_have_no_trailing_period(self):
        for path in PAGES:
            for heading in parse(path).headings:
                self.assertFalse(heading.endswith("."), f"{path.relative_to(ROOT)} : « {heading} »")

    def test_no_projects_section_or_github_links(self):
        """Aucune liste de projets : ni page, ni titre, ni lien vers GitHub."""
        self.assertFalse(list(ROOT.glob("**/realisations*.html")))
        for path in PAGES:
            collector = parse(path)
            html = path.read_text(encoding="utf-8").lower()
            self.assertNotIn("github.com", html, path.name)
            self.assertNotIn('id="realisations"', html, path.name)
            self.assertNotIn("portfolio.html", html, path.name)
            for heading in collector.headings:
                self.assertNotRegex(heading.lower(), r"réalisations|projets réalisés|nos projets|mes projets|our work|my projects", path.name)

    def test_banned_words_and_signs_in_visible_text(self):
        for path in PAGES:
            text = visible_text(path)
            where = path.relative_to(ROOT).as_posix()
            self.assertNotRegex(text, r"(?i)\b(simple|simples|simplement|simplicity|simply)\b", where)
            self.assertNotRegex(text, r"(?i)\b(vrai|vraie|vrais|vraies|vraiment|real|really|genuine)\b", where)
            self.assertIsNone(EMOJI.search(text), f"{where} : émoji")
            self.assertIsNone(ARROWS.search(text), f"{where} : flèche")
            self.assertNotIn("✨", text)

    def test_stylesheets_follow_the_design_rules(self):
        """Règles de style assouplies à la demande du client : dégradés, ombres, flou, coins arrondis et accents en italique serif sont permis."""
        for path in CSS:
            css = path.read_text(encoding="utf-8")
            name = path.name
            self.assertNotRegex(css, r"monospace|Instrument Serif", f"{name} : police interdite")
            self.assertNotRegex(css, r"https?://fonts\.", f"{name} : police chargée depuis un site tiers")
            self.assertNotRegex(css, r"letter-spacing:\s*-", f"{name} : lettres serrées")

    def test_topbar_does_not_trap_the_phone_menu(self):
        """Un flou (backdrop-filter), un filtre ou une transformation sur la barre enfermerait le menu fixe dans sa hauteur."""
        css = (ROOT / "css" / "base.css").read_text(encoding="utf-8")
        for selector, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
            names = [n.strip() for n in selector.split(",")]
            if any(n in (".topbar", ".topbar.is-glass") for n in names):
                self.assertNotRegex(body, r"backdrop-filter|filter:|transform:|perspective|will-change", f"{selector.strip()} : piège le menu")

    def test_animations_respect_reduced_motion(self):
        for name in ("base.css", "home.css"):
            css = (ROOT / "css" / name).read_text(encoding="utf-8")
            self.assertIn("prefers-reduced-motion", css, name)

    def test_no_literal_accent_marker_in_visible_text(self):
        """Les mots mis en valeur s'écrivent *mot* dans les textes ; la page ne doit jamais afficher l'étoile."""
        for path in PAGES:
            self.assertNotIn("*", visible_text(path), path.relative_to(ROOT).as_posix())

    def test_home_has_the_entrance_with_portrait(self):
        for page in ("index.html", "en/index.html"):
            html = (ROOT / page).read_text(encoding="utf-8")
            self.assertIn("entrance", html, page)
            self.assertIn("zak-portrait", html, page)
            match = re.search(r'<img[^>]*zak-portrait[^>]*>', html)
            self.assertIsNotNone(match, page)
            self.assertRegex(match.group(0), r'alt="[^"]{8,}"', f"{page} : texte alternatif du portrait")
            self.assertIn("js/entrance.js", html, page)
            self.assertIn('id="visite"', html, page)
        for asset in ("assets/zak-portrait.webp", "assets/zak-portrait-640.webp", "js/entrance.js", "js/universe.min.js"):
            self.assertTrue((ROOT / asset).exists(), asset)

    def test_loading_screen_only_on_the_home_pages(self):
        for path in PAGES:
            rel = path.relative_to(ROOT).as_posix()
            html = path.read_text(encoding="utf-8")
            if rel in ("index.html", "en/index.html"):
                self.assertIn('class="boot" aria-hidden="true"', html, rel)
                self.assertIn("boot__fill", html, rel)
                self.assertIn("js/boot.js", html, rel)
                self.assertIn('sessionStorage.getItem("dz-boot")', html, rel)
                self.assertIn("rel=\"modulepreload\"", html, rel)
                # Sans JavaScript, l'écran ne doit jamais bloquer la page : il n'est affiché que si la classe « booting » est posée.
                self.assertRegex(html, r"\.boot\s*\{\s*display:\s*none;?\s*\}", rel)
                self.assertRegex(html, r"html\.booting \.boot\s*\{\s*display:\s*grid", rel)
                self.assertIn("animation: boot-safety", html.replace("animation:boot-safety", "animation: boot-safety"), rel)
                self.assertEqual(html.count("<link rel=\"stylesheet\""), 0, f"{rel} : le style de l'accueil est dans la page")
            else:
                self.assertNotIn('class="boot"', html, rel)
                self.assertNotIn("booting", html, rel)
        self.assertTrue((ROOT / "js" / "boot.js").exists())

    def test_loading_screen_never_traps_the_page(self):
        js = (ROOT / "js" / "boot.js").read_text(encoding="utf-8")
        self.assertRegex(js, r"GIVE_UP\s*=\s*\d+", "délai maximum")
        self.assertRegex(js, r"MIN_SHOWN\s*=\s*\d+", "durée minimale")
        css = (ROOT / "css" / "boot.css").read_text(encoding="utf-8")
        self.assertIn("prefers-reduced-motion", css)
        # La classe de la page ne doit pas être celle de l'écran : « .boot » ne doit jamais désigner la balise html.
        self.assertNotRegex(js, r"classList\.(add|contains|remove)\('boot'")

    def test_fonts_are_self_hosted(self):
        fonts = list((ROOT / "assets" / "fonts").glob("*.woff2"))
        self.assertTrue(any("cormorant" in f.name for f in fonts), "police serif des accents")
        for path in PAGES:
            self.assertNotRegex(path.read_text(encoding="utf-8"), r"fonts\.(googleapis|gstatic)\.com", path.name)

    def test_sources_have_no_leftovers(self):
        for path in SOURCES:
            if path.suffix == ".py" and path.name == "test_site.py":
                continue
            text = path.read_text(encoding="utf-8")
            where = path.relative_to(ROOT).as_posix()
            self.assertNotRegex(text, r"console\.log|\bTODO\b|\bFIXME\b|debugger;", where)

    def test_demo_reads_json_not_inline_handlers(self):
        for path in PAGES:
            html = path.read_text(encoding="utf-8")
            self.assertNotRegex(html, r"\son(click|load|error)=", path.name)
            if 'data-demo' in html:
                self.assertIn('id="demo-data"', html, path.name)

    def test_phone_viewport_and_light_pages(self):
        for path in PAGES:
            html = path.read_text(encoding="utf-8")
            self.assertIn('name="viewport"', html, path.name)
            self.assertLess(len(html.encode()), 160_000, f"{path.name} trop lourde")

    def test_sitemap_lists_every_page_but_the_404(self):
        sitemap = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
        for path in PAGES:
            rel = path.relative_to(ROOT).as_posix()
            if rel == "404.html":
                self.assertNotIn("404.html", sitemap)
                continue
            # Les pages d'accueil se publient à l'adresse du dossier.
            address = rel[: -len("index.html")] if rel.endswith("index.html") else rel
            self.assertIn(f"/{address}</loc>", sitemap, rel)


if __name__ == "__main__":
    unittest.main()
