// Démonstration interactive : chaque métier a sa scène. Le visiteur agit, le logiciel enchaîne.

import { SCENES } from './scenes.js';
import { button, el, formatter } from './view.js';

const COLORS = ['#0E9AA7', '#D9304C', '#5B5BE6', '#21925A', '#E89A00', '#0C1C2E'];

function createDemo(root, data) {
  const { texts, presets } = data;
  const t = (fr, en) => (data.locale === 'fr' ? fr : en);
  const money = formatter(data.locale);
  const ui = { preset: presets.find((item) => item.id === data.start), name: '', color: null, view: 'customer', unseen: 0 };
  let scene;
  let state;

  const stage = el('div', { class: 'demo__stage' });
  const notice = el('p', { class: 'demo__notice', role: 'status' });

  function reset() {
    scene = SCENES[ui.preset.id];
    state = { ...scene.init(t, ui.preset), done: new Set(), feed: [] };
    ui.unseen = 0;
    ui.view = 'customer';
    ui.warn = '';
    render();
    stage.classList.add('is-new');
  }

  function run(name, ...args) {
    const before = state.done.size;
    const fromCustomer = ui.view === 'customer';
    const result = scene.acts[name](state, t, ...args, money);
    ui.warn = result.warn ?? '';
    if (!result.warn) {
      state.feed = [...result, ...state.feed].slice(0, 6);
      if (fromCustomer) ui.unseen += result.length;
    }
    render(result.warn ? 0 : result.length, state.done.size > before);
  }

  function show(view) {
    // En arrivant côté gestion, on rejoue ce qui vient de changer.
    const fresh = view === 'manager' ? ui.unseen : 0;
    ui.view = view;
    ui.warn = '';
    if (view === 'manager') ui.unseen = 0;
    render(fresh);
  }

  const title = () => ui.name.trim() || ui.preset.title;

  function render(fresh = 0, progressed = false) {
    const focused = document.activeElement?.dataset.key;
    const context = { s: state, t, money, run, preset: ui.preset };
    const [client, manager] = scene.roles.map((role) => t(...role));
    const finished = state.done.size === scene.steps.length;
    const current = scene.steps.findIndex((_, i) => !state.done.has(i));
    stage.classList.remove('is-new');
    stage.classList.toggle('is-live', fresh > 0);
    root.dataset.view = ui.view;
    root.dataset.trade = ui.preset.id;
    root.style.setProperty('--shop', ui.color ?? ui.preset.color);

    const tab = (view, label) => button(label, () => show(view), { 'aria-pressed': String(ui.view === view), 'data-key': `tab-${view}` });
    const managerTab = tab('manager', texts.tab_manager);
    if (ui.unseen) managerTab.append(el('span', { class: 'demo__count' }, String(ui.unseen)));

    // Sur téléphone, un seul écran est visible : on invite à aller voir ce que le logiciel vient de faire.
    const peek = () => {
      show('manager');
      stage.querySelector('.demo__tabs').scrollIntoView({ block: 'start', behavior: 'smooth' });
    };
    if (ui.warn) notice.replaceChildren(el('span', { class: 'demo__warn' }, ui.warn));
    else if (ui.unseen && ui.view === 'customer') notice.replaceChildren(button(t(`Le logiciel a agi seul (${ui.unseen})\u00a0: voir`, `The software acted on its own (${ui.unseen}): see`), peek, { class: 'demo__peek' }));
    else notice.replaceChildren();

    stage.replaceChildren(
      el('p', { class: 'demo__pain' }, el('strong', {}, t('Le problème : ', 'The problem: ')), t(...scene.pain)),
      el('ol', { class: `demo__mission${progressed ? ' is-fresh' : ''}` }, ...scene.steps.map((step, i) =>
        el('li', { class: state.done.has(i) ? 'is-done' : i === current ? 'is-next' : '' }, t(...step)))),
      el('div', { class: 'demo__tabs' }, tab('customer', texts.tab_customer), managerTab),
      el('div', { class: 'demo__screens' },
        el('div', { class: 'screen', 'data-panel': 'customer' }, el('h3', {}, client), el('div', { class: 'shop' }, el('div', { class: 'shop__bar' }, title()), el('div', { class: 'sc' }, ...scene.client(context)))),
        el('div', { class: 'screen', 'data-panel': 'manager' }, el('h3', {}, manager), el('div', { class: 'board' }, el('div', { class: 'sc' }, ...scene.manager(context)),
          el('div', { class: 'auto-feed' },
            el('h4', {}, t('Fait tout seul par le logiciel', 'Done by the software on its own')),
            state.feed.length
              ? el('ul', {}, ...state.feed.map((line, i) => el('li', { class: i < fresh ? 'is-fresh' : '' }, line)))
              : el('p', { class: 'sc-empty' }, t('Agissez côté client et regardez.', 'Act on the client side and watch.')))))),
      el('div', { class: 'demo__after' },
        finished ? el('p', {}, el('strong', {}, t('Tout cela en quelques touches, et ce n’était qu’un aperçu.', 'All that in a few taps, and this was only the preview.'))) : null,
        el('a', { class: finished ? 'btn btn--gold' : 'demo__want', href: ui.preset.link, target: '_blank', rel: 'noopener' }, t('Je veux ce logiciel pour mon activité', 'I want this for my business')),
        button(texts.reset, reset, { class: 'demo__reset', 'data-key': 'reset' })),
    );
    if (focused) root.querySelector(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
  }

  const trades = presets.map((preset) =>
    button(preset.name, () => {
      ui.preset = preset;
      trades.forEach((node) => node.setAttribute('aria-pressed', String(node.textContent === preset.name)));
      reset();
    }, { 'aria-pressed': String(preset === ui.preset), style: `--trade:${preset.color}` }),
  );

  const nameField = el('input', { type: 'text', maxlength: '32', placeholder: texts.name_placeholder, autocomplete: 'organization' });
  nameField.addEventListener('input', () => {
    ui.name = nameField.value;
    stage.querySelector('.shop__bar').textContent = title();
  });

  const swatches = COLORS.map((color, i) =>
    button('', () => {
      ui.color = color;
      swatches.forEach((node, j) => node.setAttribute('aria-pressed', String(i === j)));
      root.style.setProperty('--shop', color);
    }, { class: 'demo__swatch', style: `--swatch:${color}`, 'aria-pressed': 'false', 'aria-label': `${texts.color_choice} ${i + 1}` }),
  );

  root.replaceChildren(
    el('p', { class: 'demo__label' }, texts.pick_domain),
    el('div', { class: 'demo__trades' }, ...trades),
    el('div', { class: 'demo__identity' },
      el('label', { class: 'field' }, texts.your_name, nameField),
      el('div', {}, el('p', { class: 'demo__label' }, texts.your_color), el('div', { class: 'demo__swatches' }, ...swatches)),
    ),
    stage,
    notice,
    el('p', { class: 'demo__custom' }, texts.custom_note),
  );
  reset();
}

const host = document.querySelector('[data-demo]');
const source = document.getElementById('demo-data');
if (host && source) createDemo(host, JSON.parse(source.textContent));
