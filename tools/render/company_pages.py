"""À propos, contact et page introuvable."""

from content import company, site
from content.domains import DOMAINS

from . import blocks, catalog, seo
from .common import button, document, esc, whatsapp_link


def about_hero(page):
    portrait = f"""<div class="portrait-card"><picture>
      <source media="(max-width: 899px)" srcset="{page.asset('assets/zak-portrait-640.webp')}">
      <img src="{page.asset('assets/zak-portrait.webp')}" alt="{esc(page.t('portrait_alt'))}" width="1200" height="733" loading="eager">
    </picture></div>"""
    text = blocks.heading(page.t("about_title"), page.t("about_text"), 1) + f'<p class="hero__text">{esc(page.t("about_vision"))}</p>'
    return f'<div class="about-hero"><div>{text}</div>{portrait}</div>'


def about(page):
    questions = [(page.pick((fr_q, en_q)), page.pick((fr_a, en_a))) for fr_q, en_q, fr_a, en_a in company.FAQ]
    reasons = [(page.pick((fr, en)), page.pick((fr_text, en_text))) for _, fr, en, fr_text, en_text in company.WHY]
    body = (
        blocks.section(about_hero(page), "night")
        + blocks.section(blocks.heading(page.t("why_title")) + blocks.definition_grid(reasons))
        + blocks.section(blocks.method(page), "mist")
        + blocks.section(blocks.heading(page.t("faq")) + blocks.questions(questions))
        + blocks.call_to_action(page)
    )
    title = {"fr": "Oumate Razakou : développeur, data analyst et IA à Lomé | Dev.zak", "en": "Oumate Razakou: developer, data analyst and AI in Lomé | Dev.zak"}[page.lang]
    return document(page, title=title, description=page.t("about_text"), body=body, current="about", schemas=[seo.faq(questions), seo.business()])


def choice(name, value, label, kind="checkbox", checked=False):
    mark = " checked" if checked else ""
    return f'<label class="choice"><input type="{kind}" name="{name}" value="{esc(value)}"{mark}><span>{esc(label)}</span></label>'


def contact(page):
    services = "".join(choice("service", page.field(s, "title"), page.field(s, "title")) for s in catalog.ORDERED)
    services += choice("service", page.t("other_need"), page.t("other_need"))
    delays = "".join(
        choice("when", page.t(key), page.t(key), "radio", key == "when_open")
        for key in ("when_asap", "when_month", "when_quarter", "when_open")
    )
    form = f"""<form class="quote" data-quote novalidate
  data-whatsapp="{site.WHATSAPP}" data-email="{site.EMAIL}" data-intro="{esc(page.t('wa_intro'))}" data-services="{esc(page.t('wa_services'))}"
  data-when="{esc(page.t('when'))}" data-name="{esc(page.t('name'))}" data-business="{esc(page.t('business'))}"
  data-need-name="{esc(page.t('need_name'))}" data-need-content="{esc(page.t('need_content'))}" data-opening="{esc(page.t('opening'))}">
  <fieldset><legend>{esc(page.t('pick_services'))}</legend><div class="choices">{services}</div></fieldset>
  <fieldset><legend>{esc(page.t('when'))}</legend><div class="choices">{delays}</div></fieldset>
  <label class="field">{esc(page.t('name'))}<input name="name" autocomplete="name" required></label>
  <label class="field">{esc(page.t('business'))}<input name="business" autocomplete="organization"></label>
  <label class="field">{esc(page.t('message'))}<textarea name="message" rows="4"></textarea></label>
  <p class="quote__status" role="status"></p>
  <div class="actions">
    <button class="btn btn--gold" type="submit" value="whatsapp">{esc(page.t('send_whatsapp'))}</button>
    <button class="btn btn--dark" type="submit" value="email">{esc(page.t('send_email'))}</button>
  </div>
</form>"""
    direct = f"""<h2>{esc(page.t('direct'))}</h2>
<ul class="contact-list">
  <li><a href="{whatsapp_link()}" target="_blank" rel="noopener">WhatsApp {site.PHONE}</a></li>
  <li><a href="tel:+{site.WHATSAPP}">{site.PHONE}</a></li>
  <li><a href="mailto:{site.EMAIL}">{site.EMAIL}</a></li>
  <li>{esc(page.t('location'))}</li>
</ul>"""
    body = (
        blocks.section(blocks.heading(page.t("contact_title"), page.t("contact_text"), 1), "night")
        + blocks.section(f'<div class="contact-layout">{form}<div>{direct}</div></div>')
    )
    return document(page, title=f"Contact | Dev.zak", description=page.t("contact_text"), body=body,
                    current="contact", schemas=[seo.business()], scripts=("js/quote.js",))


def not_found(page):
    """Une seule page 404, servie à toute adresse inconnue : ses liens partent de la racine."""
    links = "".join(f'<li><a href="/solutions/{d["slug"]}.html">{esc(d["name"][0])}</a></li>' for d in DOMAINS)
    body = blocks.section(
        f"""{blocks.heading(page.t('notfound_title'), page.t('notfound_text'), 1)}
<div class="actions">{button(page.t('home'), '/')}</div><ul class="inline-links">{links}</ul>""",
        "night",
    )
    html_page = document(page, title="Page introuvable | Dev.zak", description=page.t("notfound_text"), body=body)
    return html_page.replace("<head>", '<head>\n<base href="/">\n<meta name="robots" content="noindex">')
