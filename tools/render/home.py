"""Page d'accueil : l'univers en relief, puis la démonstration et les entrées du site."""

from content import site
from content.domains import DOMAINS

from . import blocks, catalog, seo
from .common import button, document, esc


def stop(name, panel, extra="", attrs=""):
    return f'<article class="stop {extra}" data-stop="{name}"{attrs}><div class="stop__panel">{panel}</div></article>'


def universe(page):
    intro = f"""<h1>{esc(page.t('hero_title'))}</h1>
<p>{esc(page.t('hero_text'))}</p>
<div class="actions">{button(page.t('try_demo'), '#demo')}{button(page.t('quote'), page.link('contact.html'), 'light')}</div>"""
    stops = [stop("overview", intro, "stop--intro")]
    for d in DOMAINS:
        panel = f"""<h2 id="visite-{d['id']}">{esc(page.pick(d['name']))}</h2>
<p class="stop__headline">{esc(page.pick(d['headline']))}</p>
<p class="stop__text">{esc(page.pick(d['text']))}</p>
{button(page.t('see_domain'), page.link('solutions/' + d['slug'] + '.html'), 'light')}"""
        attrs = f' data-label="{esc(page.pick(d["short"]))}" data-color="{d["color"]}" style="--domain:{d["color"]}"'
        stops.append(stop(d["id"], panel, "stop--domain", attrs))
    linked = f"""<h2>{esc(page.t('linked_title'))}</h2>
<p>{esc(page.t('linked_text'))}</p>
{button(page.t('try_demo'), '#demo')}"""
    stops.append(stop("linked", linked, "stop--linked", f' data-label="{esc(page.pick(site.DEMO_TEXT["your_software"]))}"'))
    return f"""<section class="universe" data-universe>
  <div class="universe__stage">
    <picture>
      <source media="(max-width: 899px)" srcset="{page.asset('assets/universe-poster-phone.webp')}">
      <img class="universe__poster" src="{page.asset('assets/universe-poster.webp')}" alt="{esc(page.t('universe_alt'))}">
    </picture>
    <canvas class="universe__canvas" aria-hidden="true"></canvas>
    <div class="universe__labels" aria-hidden="true"></div>
    <p class="universe__hint">{esc(page.t('universe_hint'))}</p>
  </div>
  <div class="universe__stops">{"".join(stops)}</div>
</section>"""


def domains(page):
    body = f"""{blocks.heading(page.t('domains_title'))}
{blocks.domain_rows(page)}
<p class="after"><a class="text-link" href="{page.link('contact.html')}">{esc(page.t('other_domain'))}</a></p>"""
    return blocks.section(body, "day", "domaines")


def two_entries(page):
    body = f"""<div class="split">
  <div>
    <h2>{esc(page.t('why_site_title'))}</h2>
    <p class="lead">{esc(page.t('sell_text'))}</p>
    {button(page.t('why_site_more'), page.link('services/boutique-en-ligne.html'))}
  </div>
  <div>
    <h2>{esc(page.t('soft_title'))}</h2>
    <p class="lead">{esc(page.t('soft_text'))}</p>
    {button(page.t('software_more'), page.link('services/logiciel-de-gestion.html'), 'light')}
  </div>
</div>"""
    return blocks.section(body, "night")


def services(page):
    groups = "".join(
        f'<div><h3>{esc(page.pick(label))}</h3><ul>'
        + "".join(
            f'<li><a href="{catalog.service_link(page, s)}">{esc(page.field(s, "title"))}</a></li>'
            for s in catalog.ORDERED
            if s["cat"] == cat
        )
        + "</ul></div>"
        for cat, label in site.CATEGORIES
    )
    body = f"""{blocks.heading(page.t('services_title'))}
<div class="index">{groups}</div>
<p class="after">{button(page.t('services_all'), page.link('services/index.html'), 'dark')}</p>"""
    return blocks.section(body, "day")


def custom(page):
    body = f"""{blocks.heading(page.t('custom_title'), page.t('custom_text'))}
<div class="actions">{button(page.t('quote'), page.link('contact.html'), 'dark')}</div>"""
    return blocks.section(body, "mango")


def build(page):
    title = {
        "fr": "Dev.zak | Sites web, logiciels de gestion, applications et IA à Lomé",
        "en": "Dev.zak | Websites, management software, apps and AI in Lomé",
    }[page.lang]
    body = universe(page) + blocks.demo(page) + domains(page) + two_entries(page) + services(page) + custom(page) + blocks.call_to_action(page)
    return document(
        page,
        title=title,
        description=page.t("hero_text").split(". ")[0] + ".",
        body=body,
        schemas=[seo.business()],
        styles=("css/home.css", "css/demo.css"),
        scripts=("js/universe.min.js", "js/demo/main.js"),
        preload_poster=True,
    )
