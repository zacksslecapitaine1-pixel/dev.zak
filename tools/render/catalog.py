"""Catalogue des services, assemblé à partir des fichiers de contenu."""

from content import site
from content.services_extra import AGENT_IA, HOTEL_TV
from content.services_growth import SERVICES_GROWTH
from content.services_software import SERVICES_SOFTWARE
from content.services_web import SERVICES_WEB

SERVICES = {s["slug"]: s for s in (*SERVICES_WEB, *SERVICES_SOFTWARE, *SERVICES_GROWTH, AGENT_IA, HOTEL_TV)}
ORDERED = [SERVICES[slug] for slug in site.SERVICE_ORDER]

# Pages disposant d'une version anglaise, grâce à leurs sections propres.
TRANSLATED_SERVICES = {"logiciel-de-gestion", "boutique-en-ligne"}


def service_path(service):
    return service.get("url", f"services/{service['slug']}.html")


def service_link(page, service):
    return page.link(service_path(service), translated=service["slug"] in TRANSLATED_SERVICES)


def service_rows(page, services, heading_level=3):
    rows = []
    for service in services:
        note = ""
        if page.lang == "en" and service["slug"] not in TRANSLATED_SERVICES:
            note = f'<span class="rows__note">{page.t("french_only")}</span>'
        rows.append(
            f"""<li><a href="{service_link(page, service)}">
  <h{heading_level}>{page.field(service, 'title').replace('&', '&amp;')}</h{heading_level}>
  <p>{page.field(service, 'short').replace('&', '&amp;')}</p>{note}
</a></li>"""
        )
    return f'<ul class="rows">{"".join(rows)}</ul>'
