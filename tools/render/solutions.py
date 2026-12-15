"""Une page par domaine de l'univers."""

from . import blocks, catalog, seo
from .common import button, document, esc, external, whatsapp_link


def build(page, domain):
    name = page.pick(domain["name"])
    message = f"{page.t('wa_intro')} : {name}"
    hero = f"""<section class="band band--domain" style="--domain:{domain['color']}"><div class="wrap domain-hero">
  <div>
    <h1>{esc(name)}</h1>
    <p class="lead">{esc(page.pick(domain['headline']))}</p>
    <p class="hero__text">{esc(page.pick(domain['text']))}</p>
    <div class="actions">{button(page.t('try_demo'), '#demo')}{external(page.t('whatsapp'), whatsapp_link(message), 'light')}</div>
  </div>
  <img src="{page.asset('assets/domains/' + domain['slug'] + '.webp')}" width="900" height="720" alt="{esc(name)}">
</div></section>"""
    solutions = "".join(
        f"<li><h3>{esc(page.pick(title))}</h3><p>{esc(page.pick(text))}</p></li>" for title, text in domain["solutions"]
    )
    services = "".join(
        f'<li><a href="{catalog.service_link(page, catalog.SERVICES[slug])}">{esc(page.field(catalog.SERVICES[slug], "title"))}</a></li>'
        for slug in domain["services"]
    )
    body = (
        hero
        + blocks.section(blocks.heading(page.t("solutions_for")) + f'<ul class="stack">{solutions}</ul>'
                         + f'<h2 class="spaced">{esc(page.t("services_for"))}</h2><ul class="inline-links">{services}</ul>')
        + blocks.demo(page, domain["id"])
        + blocks.section(blocks.heading(page.t("other_domains")) + blocks.domain_rows(page, exclude=domain["id"]))
        + blocks.call_to_action(page, message)
    )
    title = f"{name} : site et logiciel à Lomé | Dev.zak" if page.lang == "fr" else f"{name}: website and software in Lomé | Dev.zak"
    return document(
        page,
        title=title,
        description=page.pick(domain["text"]),
        body=body,
        current="domains",
        schemas=[seo.breadcrumbs(page, name)],
        styles=("css/demo.css",),
        scripts=("js/demo/main.js",),
    )
