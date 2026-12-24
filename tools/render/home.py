"""Page d'accueil : l'univers en relief, puis la démonstration et les entrées du site."""

from content import site
from content.domains import DOMAINS

from . import blocks, catalog, seo
from .common import button, document, esc, rich


def stop(name, panel, extra="", attrs=""):
    return f'<article class="stop {extra}" data-stop="{name}"{attrs}><div class="stop__panel">{panel}</div></article>'


def dust():
    """Petites particules dorées qui montent derrière le portrait."""
    seeds = [(8, 5, 13, -30, 0.0), (17, 3, 17, 24, 3.1), (26, 6, 15, -18, 6.2), (35, 4, 19, 30, 1.4), (44, 3, 14, -26, 8.3),
             (53, 5, 18, 20, 4.4), (62, 4, 16, -34, 9.6), (71, 6, 20, 26, 2.2), (80, 3, 15, -20, 5.5), (88, 5, 18, 32, 7.4),
             (13, 4, 21, 18, 10.8), (49, 3, 12, -24, 11.9), (66, 5, 22, 22, 12.7), (93, 4, 16, -28, 0.9)]
    return "".join(
        f'<i style="--x:{x}%;--s:{size}px;--d:{dur}s;--dx:{dx}px;--w:{wait}s"></i>' for x, size, dur, dx, wait in seeds
    )


def entrance(page):
    """Le grand nom et le portrait, posés sur la ville qui se construit."""
    portrait = f"""<picture>
        <source media="(max-width: 899px)" srcset="{page.asset('assets/zak-portrait-640.webp')}">
        <img src="{page.asset('assets/zak-portrait.webp')}" alt="{esc(page.t('portrait_alt'))}" width="1200" height="733" fetchpriority="high">
      </picture>"""
    return f"""<div class="entrance">
    <div class="entrance__veil"></div>
    <div class="entrance__dust" aria-hidden="true">{dust()}</div>
    <p class="entrance__word" aria-hidden="true"><span><span class="w">Dev.</span><span class="w">zak</span></span></p>
    <div class="entrance__photo"><div class="entrance__float">{portrait}</div></div>
  </div>"""


def universe(page):
    chips = "".join(f"<li>{esc(page.pick(chip))}</li>" for chip in site.ENTRANCE_CHIPS)
    first = f"""<p class="entrance__kicker">{esc(page.t('enter_kicker'))}</p>
<h1>{rich(page.t('hero_title'))}</h1>
<p>{esc(page.t('world_text'))}</p>
<ul class="entrance__chips">{chips}</ul>
<div class="actions">{button(page.t('enter_cta'), '#visite', 'gold')}{button(page.t('quote'), page.link('contact.html'), 'light')}</div>"""
    overview = f"""<h2 id="visite">{rich(page.t('overview_title'))}</h2>
<p>{esc(page.t('overview_text'))}</p>
<div class="actions">{button(page.t('try_demo'), '#demo', 'gold')}</div>"""
    stops = [stop("entrance", first, "stop--entrance"), stop("overview", overview, "stop--overview")]
    for number, d in enumerate(DOMAINS, 1):
        panel = f"""<span class="stop__index" aria-hidden="true">{number:02d}</span>
<h2 id="visite-{d['id']}">{esc(page.pick(d['name']))}</h2>
<p class="stop__headline">{esc(page.pick(d['headline']))}</p>
<p class="stop__text">{esc(page.pick(d['text']))}</p>
{button(page.t('see_domain'), page.link('solutions/' + d['slug'] + '.html'), 'light')}"""
        attrs = f' data-label="{esc(page.pick(d["short"]))}" data-color="{d["color"]}" style="--domain:{d["color"]}"'
        stops.append(stop(d["id"], panel, "stop--domain", attrs))
    linked = f"""<h2>{rich(page.t('linked_title'))}</h2>
<p>{esc(page.t('linked_text'))}</p>
{button(page.t('try_demo'), '#demo', 'gold')}"""
    stops.append(stop("linked", linked, "stop--linked", f' data-label="{esc(page.pick(site.DEMO_TEXT["your_software"]))}"'))
    return f"""<section class="universe" data-universe>
  <div class="universe__stage">
    <picture>
      <source media="(max-width: 899px)" srcset="{page.asset('assets/universe-poster-phone.webp')}">
      <img class="universe__poster" src="{page.asset('assets/universe-poster.webp')}" alt="{esc(page.t('universe_alt'))}">
    </picture>
    <canvas class="universe__canvas" aria-hidden="true"></canvas>
    {entrance(page)}
    <div class="universe__labels" aria-hidden="true"></div>
    <p class="universe__hint">{esc(page.t('universe_hint'))}</p>
  </div>
  <div class="universe__stops">{"".join(stops)}</div>
</section>"""


def ribbon(page):
    """Bandeau doré qui défile : les services en un coup d'œil."""
    names = "".join(f"<span>{esc(page.field(s, 'title'))}</span>" for s in catalog.ORDERED)
    return f"""<div class="ribbon" aria-label="{esc(page.t('services_all'))}">
  <div class="ribbon__track"><div class="ribbon__group">{names}</div><div class="ribbon__group" aria-hidden="true">{names}</div></div>
</div>"""


def domains(page):
    body = f"""{blocks.heading(page.t('domains_title'))}
{blocks.domain_rows(page)}
<p class="after"><a class="text-link" href="{page.link('contact.html')}">{esc(page.t('other_domain'))}</a></p>"""
    return blocks.section(body, "day", "domaines")


def two_entries(page):
    body = f"""<div class="split">
  <div>
    <h2>{rich(page.t('why_site_title'))}</h2>
    <p class="lead">{esc(page.t('sell_text'))}</p>
    {button(page.t('why_site_more'), page.link('services/boutique-en-ligne.html'))}
  </div>
  <div>
    <h2>{rich(page.t('soft_title'))}</h2>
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
    return blocks.section(body, "gold")


def search_questions(page):
    return [(page.pick((fr_q, en_q)), page.pick((fr_a, en_a))) for fr_q, en_q, fr_a, en_a in site.SEARCH_FAQ]


def answers(page):
    heading = blocks.heading(page.t("search_title"), page.t("search_text"))
    return blocks.section(heading + blocks.questions(search_questions(page)), "mist", "questions")


def build(page):
    title = {
        "fr": "Développeur full stack, data analyst et spécialiste IA à Lomé",
        "en": "Full stack developer, data analyst and AI specialist in Lomé",
    }[page.lang]
    body = universe(page) + ribbon(page) + blocks.demo(page) + domains(page) + two_entries(page) + services(page) + custom(page) + answers(page) + blocks.call_to_action(page)
    return document(
        page,
        title=title,
        description={
            "fr": "Oumate Razakou (Dev.zak) crée logiciels, sites web et outils numériques pour tous les métiers, jusqu’aux systèmes partagés par toute une équipe en réseau.",
            "en": "Oumate Razakou (Dev.zak) builds software, websites and digital tools for every trade, up to networked systems shared by a whole team.",
        }[page.lang],
        body=body,
        schemas=[seo.business(), seo.website(), seo.faq(search_questions(page))],
        styles=("css/home.css", "css/demo.css"),
        scripts=("js/boot.js", "js/entrance.js", "js/universe.min.js", "js/demo/main.js"),
        preload_poster=True,
        boot=True,
    )
