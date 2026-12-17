"""Hub des services, fiches détaillées, formules web."""

from content import site
from content.domains import DOMAINS
from content.services_extra import PACKS

from . import blocks, catalog, seo
from .common import button, document, esc, external, rich, whatsapp_link

# Position de la solution « logiciel » dans la fiche de chaque domaine.
SOFTWARE_SOLUTION = {"sante": 0, "entreprise": 0}


def hub(page):
    groups = "".join(
        f'<div class="category"><h2>{esc(page.pick(label))}</h2>'
        + catalog.service_rows(page, [s for s in catalog.ORDERED if s["cat"] == cat])
        + "</div>"
        for cat, label in site.CATEGORIES
    )
    hero = blocks.section(blocks.heading(page.t("services_title"), level=1), "night")
    body = hero + blocks.section(groups) + blocks.call_to_action(page)
    description = {"fr": "Les 14 services de Dev.zak : web, logiciels, mobile, IA, design et accompagnement.",
                   "en": "Dev.zak's 14 services: web, software, mobile, AI, design and support."}[page.lang]
    return document(page, title=f"{page.pick(('Services', 'Services'))} | Dev.zak", description=description, body=body, current="services")


def hero(page, title, lead, text, service_name):
    message = f"{page.t('wa_intro')} : {service_name}"
    body = f"""<div class="heading"><h1>{rich(title)}</h1><p class="lead">{esc(lead)}</p></div>
<p class="hero__text">{esc(text)}</p>
<div class="actions">{external(page.t('start_project'), whatsapp_link(message))}{button(page.t('quote'), page.link('contact.html'), 'light')}</div>"""
    return blocks.section(body, "night")


def sheet(page, service):
    """Contenu détaillé d'un service (rédigé en français)."""
    pairs = lambda rows: [(a, b) for a, b in rows]
    parts = [
        blocks.section(blocks.heading(page.t("features")) + blocks.definition_grid(pairs(service["features"]))),
        blocks.section(
            f"""<div class="split"><div><h2>{esc(page.t('for_who'))}</h2>{blocks.plain_list(service['for_who'])}</div>
<div><h2>{esc(page.t('usecases'))}</h2>{blocks.definition_grid(pairs(service['usecases']), 'grid-two--stack')}</div></div>""",
            "mist",
        ),
        blocks.section(
            f"""<div class="split"><div><h2>{esc(page.t('deliverables'))}</h2>{blocks.plain_list(service['deliverables'])}</div>
<div><h2>{esc(page.t('tech'))}</h2><dl class="tech">{"".join(f"<dt>{esc(k)}</dt><dd>{esc(v)}</dd>" for k, v in service['tech'])}</dl>
<h2>{esc(page.t('timeline'))}</h2><p class="lead">{esc(service['timeline'])}</p></div></div>"""
        ),
        blocks.section(blocks.heading(page.t("faq")) + blocks.questions(service["faq"]), "mist"),
    ]
    return "".join(parts)


def software_sections(page):
    by_domain = [
        (page.pick(d["name"]), page.pick(d["solutions"][SOFTWARE_SOLUTION.get(d["id"], 1)][1]))
        for d in DOMAINS
    ]
    linked = "".join(f"<li><h3>{esc(page.pick(step))}</h3></li>" for step in site.LINKED_STEPS)
    head_cells = "".join(f'<th scope="col">{esc(page.t(k))}</th>' for k in ("compare_task", "compare_before", "compare_after"))
    before_label, after_label = esc(page.t("compare_before")), esc(page.t("compare_after"))
    rows = "".join(
        f'<tr><th scope="row">{esc(page.pick(task))}</th>'
        f'<td data-label="{before_label}">{esc(page.pick(before))}</td><td data-label="{after_label}">{esc(page.pick(after))}</td></tr>'
        for task, before, after in site.COMPARISON
    )
    return (
        blocks.demo(page, "commerce")
        + blocks.section(blocks.heading(page.t("soft_by_domain")) + blocks.definition_grid(by_domain))
        + blocks.section(blocks.heading(page.t("soft_linked")) + f'<ul class="path path--five">{linked}</ul>', "night")
        + blocks.section(blocks.heading(page.t("soft_compare")) + f'<table class="compare compare--stack"><thead><tr>{head_cells}</tr></thead><tbody>{rows}</tbody></table>')
    )


def selling_sections(page):
    reasons = [(page.pick(title), page.pick(text)) for title, text in site.REASONS]
    points = [(page.pick(title), page.pick(text)) for title, text in site.SELLING_POINTS]
    packs = f'<p class="after"><a class="text-link" href="{page.link("propositions/site-web.html", translated=False)}">{esc(page.t("packs_title"))}</a></p>'
    return (
        blocks.section(blocks.heading(page.t("why_site_title")) + blocks.definition_grid(reasons))
        + blocks.section(blocks.heading(page.t("sell_what")) + blocks.definition_grid(points) + packs, "gold")
        + blocks.demo(page, "commerce")
    )


CUSTOM_PAGES = {
    "logiciel-de-gestion": ("soft_title", "soft_text", software_sections, "software"),
    "boutique-en-ligne": ("sell_title", "sell_text", selling_sections, "selling"),
}


def related(page, service):
    others = [s for s in catalog.ORDERED if s["cat"] == service["cat"] and s["slug"] != service["slug"]]
    if len(others) < 2:
        others += [s for s in catalog.ORDERED if s["cat"] == "soft" and s["slug"] != service["slug"] and s not in others]
    links = "".join(f'<li><a href="{catalog.service_link(page, s)}">{esc(page.field(s, "title"))}</a></li>' for s in others[:4])
    back = f'<p class="after"><a class="text-link" href="{page.link("services/index.html")}">{esc(page.t("back_services"))}</a></p>'
    return blocks.section(f'<h2>{esc(page.t("related"))}</h2><ul class="inline-links">{links}</ul>{back}')


def detail(page, service):
    slug = service["slug"]
    name = page.field(service, "title")
    styles, scripts, current = (), (), "services"
    if slug in CUSTOM_PAGES:
        title_key, text_key, sections, current = CUSTOM_PAGES[slug]
        intro = service["intro"] if page.lang == "fr" else service["en_short"]
        body = hero(page, page.t(title_key), page.t(text_key), intro, name) + sections(page)
        styles, scripts = ("css/demo.css",), ("js/demo/main.js",)
        if page.lang == "fr":
            body += sheet(page, service)
        else:
            french = page.asset(catalog.service_path(service))
            body += blocks.section(f'<p><a class="text-link" href="{french}" hreflang="fr">{esc(page.t("french_only"))}</a></p>')
    else:
        body = hero(page, name, service["tagline"].rstrip("."), service["intro"], name) + sheet(page, service)
    if slug == "site-vitrine":
        offers = button(page.t("packs_title"), page.link("propositions/site-web.html", translated=False), "dark")
        body += blocks.section(blocks.heading(page.t("packs_title"), page.t("packs_text")) + offers, "gold")
    body += related(page, service) + blocks.call_to_action(page, f"{page.t('wa_intro')} : {name}")
    return document(
        page,
        title=f"{name} à Lomé | Dev.zak" if page.lang == "fr" else f"{name} in Lomé | Dev.zak",
        description=page.field(service, "short"),
        body=body,
        current=current,
        schemas=[seo.service(page, service)] + ([seo.faq(service["faq"])] if page.lang == "fr" else []),
        styles=styles,
        scripts=scripts,
    )


def packs(page):
    columns = PACKS["columns"]
    head_cells = "<th></th>" + "".join(f'<th scope="col">{esc(c)}</th>' for c in columns)
    rows = []
    for label, _, values, _ in PACKS["rows"]:
        cells = "".join(
            f'<td class="yes">{esc(page.t("included"))}</td>' if value is True
            else f'<td class="no">{esc(page.t("not_included"))}</td>' if value is False
            else f"<td>{esc(value)}</td>"
            for value in values
        )
        rows.append(f'<tr><th scope="row">{esc(label)}</th>{cells}</tr>')
    table = f'<table class="compare compare--packs"><thead><tr>{head_cells}</tr></thead><tbody>{"".join(rows)}</tbody></table>'
    body = (
        blocks.section(blocks.heading(page.t("packs_title"), page.t("packs_text"), 1), "night")
        + blocks.section(table)
        + blocks.call_to_action(page)
    )
    return document(page, title="Formules de site web à Lomé | Dev.zak", current="selling",
                    description="Site vitrine, site avancé ou boutique en ligne : ce que contient chaque formule.", body=body)
