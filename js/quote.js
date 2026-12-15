// Formulaire de devis : compose le message, puis ouvre WhatsApp ou la messagerie.

export function composeMessage({ intro, labels, services, when, name, business, message }) {
  const lines = [intro];
  if (services.length) lines.push('', `${labels.services} : ${services.join(', ')}`);
  if (when) lines.push(`${labels.when} : ${when}`);
  lines.push(`${labels.name} : ${name}`);
  if (business) lines.push(`${labels.business} : ${business}`);
  if (message) lines.push('', message);
  return lines.join('\n');
}

export function missingField({ name, services, message }) {
  if (!name) return 'name';
  if (!services.length && !message) return 'content';
  return null;
}

function read(form) {
  const data = new FormData(form);
  const value = (key) => String(data.get(key) ?? '').trim();
  return {
    services: data.getAll('service').map(String),
    when: value('when'),
    name: value('name'),
    business: value('business'),
    message: value('message'),
  };
}

function send(form, channel) {
  const fields = read(form);
  const status = form.querySelector('.quote__status');
  const missing = missingField(fields);
  if (missing) {
    status.textContent = missing === 'name' ? form.dataset.needName : form.dataset.needContent;
    form.querySelector(missing === 'name' ? '[name="name"]' : '[name="message"]').focus();
    return;
  }
  status.textContent = form.dataset.opening;
  const labels = {
    services: form.dataset.services, when: form.dataset.when, name: form.dataset.name, business: form.dataset.business,
  };
  const text = encodeURIComponent(composeMessage({ intro: form.dataset.intro, labels, ...fields }));
  if (channel === 'email') {
    window.location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(form.dataset.intro)}&body=${text}`;
  } else {
    window.open(`https://wa.me/${form.dataset.whatsapp}?text=${text}`, '_blank', 'noopener');
  }
}

if (typeof document !== 'undefined') {
  const form = document.querySelector('[data-quote]');
  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    send(form, event.submitter?.value ?? 'whatsapp');
  });
}
