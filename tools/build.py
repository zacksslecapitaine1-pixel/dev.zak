"""Génère toutes les pages du site à partir du dossier content/."""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT), str(ROOT / "tools")]

from content.domains import DOMAINS  # noqa: E402
from render import catalog, company_pages, home, seo, services, solutions  # noqa: E402
from render.common import LANGS, Page  # noqa: E402


def planned_pages():
    """Couples (page, fonction de rendu) pour les deux langues."""
    for lang in LANGS:
        yield Page("index.html", lang), home.build
        yield Page("services/index.html", lang), services.hub
        for slug in catalog.TRANSLATED_SERVICES if lang == "en" else catalog.SERVICES:
            record = catalog.SERVICES[slug]
            page = Page(catalog.service_path(record), lang, slug in catalog.TRANSLATED_SERVICES)
            yield page, lambda p, r=record: services.detail(p, r)
        for domain in DOMAINS:
            yield Page(f"solutions/{domain['slug']}.html", lang), lambda p, d=domain: solutions.build(p, d)
        yield Page("a-propos.html", lang), company_pages.about
        yield Page("contact.html", lang), company_pages.contact
    yield Page("propositions/site-web.html", "fr", False), services.packs


def write(relative, text):
    target = ROOT / relative
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(text, encoding="utf-8")


def main():
    pages = []
    for page, render in planned_pages():
        write(page.output, render(page))
        pages.append(page)
    write("404.html", company_pages.not_found(Page("404.html", "fr", False)))
    write("sitemap.xml", seo.sitemap(sorted(pages, key=lambda p: p.url())))
    write("robots.txt", seo.robots())
    print(f"{len(pages) + 1} pages générées")


if __name__ == "__main__":
    main()
