"""Sections réutilisées par plusieurs pages."""

from content import company, site
from content.domains import DOMAINS

from .common import button, esc, external, json_script, rich, whatsapp_link


def section(body, tone="day", ident=""):
    anchor = f' id="{ident}"' if ident else ""
    return f'<section class="band band--{tone}"{anchor}><div class="wrap">{body}</div></section>'


def heading(title, text="", level=2):
    lead = f'<p class="lead">{esc(text)}</p>' if text else ""
    return f'<div class="heading"><h{level}>{rich(title)}</h{level}>{lead}</div>'


def definition_grid(pairs, extra=""):
    items = "".join(f"<div><h3>{esc(title)}</h3><p>{esc(text)}</p></div>" for title, text in pairs)
    return f'<div class="grid-two {extra}">{items}</div>'


def plain_list(items, extra=""):
    return f'<ul class="ticks {extra}">' + "".join(f"<li>{esc(item)}</li>" for item in items) + "</ul>"


def questions(pairs):
    return '<div class="faq">' + "".join(
        f"<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>" for q, a in pairs
    ) + "</div>"


def domain_rows(page, exclude=None):
    rows = "".join(
        f"""<li style="--domain:{d['color']}">
  <a href="{page.link('solutions/' + d['slug'] + '.html')}">
    <img src="{page.asset('assets/domains/' + d['slug'] + '.webp')}" alt="" width="900" height="720" loading="lazy">
    <span class="domains__name">{esc(page.pick(d['name']))}</span>
    <span class="domains__line">{esc(page.pick(d['headline']))}</span>
  </a>
</li>"""
        for d in DOMAINS
        if d["id"] != exclude
    )
    return f'<ul class="domains">{rows}</ul>'


def demo(page, domain_id="commerce", level=2):
    """Démonstration interactive : le site du client relié au logiciel de gestion."""
    presets = [
        {
            "id": d["id"],
            "name": page.pick(d["short"]),
            "title": page.pick(d["sample"]),
            "color": d["color"],
            "verb": page.pick(d["verb"]),
            "unit": page.pick(d["unit"]),
            "items": [{"name": page.pick((fr, en)), "price": price, "qty": qty} for fr, en, price, qty in d["items"]],
            "link": whatsapp_link(page.pick((
                f"Bonjour Dev.zak, j’ai essayé la démo {d['short'][0]} et je veux un logiciel comme ça pour mon activité.",
                f"Hello Dev.zak, I tried the {d['short'][1]} demo and I want software like this for my business."))),
        }
        for d in DOMAINS
    ]
    texts = {key: page.pick(pair) for key, pair in site.DEMO_TEXT.items()}
    data = {"locale": page.lang, "start": domain_id, "texts": texts, "presets": presets}
    body = f"""{heading(page.t('demo_title'), page.t('demo_text'), level)}
<p class="demo__preview"><strong>{esc(page.t("demo_preview_title"))}</strong> {esc(page.t("demo_preview_text"))}</p>
<div class="demo" data-demo><noscript><p>{esc(page.t('demo_note'))}</p></noscript></div>
<p class="demo__note">{esc(page.t('demo_note'))}</p>
{json_script('demo-data', data)}"""
    return section(body, "mist", "demo")


def custom_made(page):
    """Ce qui fait que chaque solution est dessinée pour son client."""
    reasons = [(page.pick((fr, en)), page.pick((fr_text, en_text))) for _, fr, en, fr_text, en_text in company.WHY]
    return heading(page.t("custom_title"), page.t("custom_text")) + definition_grid(reasons)


def method(page):
    steps = "".join(
        f"<li><h3>{esc(page.pick((fr, en)))}</h3><p>{esc(page.pick((fr_text, en_text)))}</p></li>"
        for fr, en, fr_text, en_text in company.STEPS
    )
    return heading(page.t("method_title"), page.t("method_text")) + f'<ul class="path">{steps}</ul>'


def call_to_action(page, message=""):
    body = f"""{heading(page.t('cta_title'), page.t('cta_text'))}
<div class="actions">
  {external(page.t('whatsapp'), whatsapp_link(message))}
  {button(page.t('quote'), page.link('contact.html'), 'light')}
</div>"""
    return section(body, "night")
