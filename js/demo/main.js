// Démonstration interactive : le visiteur commande, le logiciel réagit.

import { addToCart, checkout, createState, removeFromCart, restock, StockError } from './logic.js';
import { boardView, button, el, formatter, shopView } from './view.js';

const COLORS = ['#0E9AA7', '#D9304C', '#5B5BE6', '#21925A', '#E89A00', '#0C1C2E'];

function createDemo(root, data) {
  const { texts, presets } = data;
  const money = formatter(data.locale);
  const ui = { preset: presets.find((item) => item.id === data.start), name: '', color: null, view: 'customer', unseen: 0 };
  let state = createState(ui.preset.items);

  const shop = el('div', { class: 'shop' });
  const board = el('div', { class: 'board' });
  const notice = el('p', { class: 'demo__notice', role: 'status' });
  const tabs = {};

  function render({ flash = false, fresh = false } = {}) {
    const focused = document.activeElement?.dataset.key;
    const context = { state, preset: ui.preset, texts, money, actions, flash, fresh };
    shop.replaceChildren(...shopView({ ...context, title: ui.name.trim() || ui.preset.title }));
    board.replaceChildren(...boardView(context));
    root.style.setProperty('--shop', ui.color ?? ui.preset.color);
    paintTabs();
    if (focused) root.querySelector(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
  }

  function paintTabs() {
    root.dataset.view = ui.view;
    for (const [view, tab] of Object.entries(tabs)) tab.setAttribute('aria-pressed', String(view === ui.view));
    const count = tabs.manager.querySelector('.demo__count');
    count.textContent = ui.unseen;
    count.hidden = ui.unseen === 0;
  }

  function show(view) {
    ui.view = view;
    if (view === 'manager') ui.unseen = 0;
    paintTabs();
  }

  function change(next, effects) {
    notice.textContent = '';
    state = next;
    render(effects);
  }

  const actions = {
    add(id) {
      try {
        change(addToCart(state, id));
      } catch (error) {
        if (!(error instanceof StockError)) throw error;
        notice.textContent = `${error.message} : ${texts.no_more}`;
      }
    },
    remove: (id) => change(removeFromCart(state, id)),
    checkout() {
      if (ui.view === 'customer') ui.unseen += 1;
      change(checkout(state), { flash: true, fresh: true });
    },
    restock: (id) => change(restock(state, id), { fresh: true }),
    reset() {
      ui.unseen = 0;
      change(createState(ui.preset.items));
    },
    showManager() {
      show('manager');
      board.closest('.screen').scrollIntoView({ block: 'nearest' });
    },
  };

  const trades = presets.map((preset) =>
    button(preset.name, () => {
      ui.preset = preset;
      ui.unseen = 0;
      trades.forEach((node) => node.setAttribute('aria-pressed', String(node.textContent === preset.name)));
      change(createState(preset.items));
    }, { 'aria-pressed': String(preset === ui.preset), style: `--trade:${preset.color}` }),
  );

  const nameField = el('input', { type: 'text', maxlength: '32', placeholder: texts.name_placeholder, autocomplete: 'organization' });
  nameField.addEventListener('input', () => {
    ui.name = nameField.value;
    shop.querySelector('.shop__bar').textContent = ui.name.trim() || ui.preset.title;
  });

  const swatches = COLORS.map((color, i) =>
    button('', () => {
      ui.color = color;
      swatches.forEach((node, j) => node.setAttribute('aria-pressed', String(i === j)));
      root.style.setProperty('--shop', color);
    }, { class: 'demo__swatch', style: `--swatch:${color}`, 'aria-pressed': 'false', 'aria-label': `${texts.color_choice} ${i + 1}` }),
  );

  tabs.customer = button(texts.tab_customer, () => show('customer'));
  tabs.manager = button(texts.tab_manager, () => show('manager'));
  tabs.manager.append(el('span', { class: 'demo__count', hidden: true }));

  root.replaceChildren(
    el('p', { class: 'demo__label' }, texts.pick_domain),
    el('div', { class: 'demo__trades' }, ...trades),
    el('div', { class: 'demo__identity' },
      el('label', { class: 'field' }, texts.your_name, nameField),
      el('div', {}, el('p', { class: 'demo__label' }, texts.your_color), el('div', { class: 'demo__swatches' }, ...swatches)),
    ),
    el('div', { class: 'demo__tabs' }, tabs.customer, tabs.manager),
    notice,
    el('div', { class: 'demo__screens' },
      el('div', { class: 'screen', 'data-panel': 'customer' }, el('h3', {}, texts.your_site), shop),
      el('div', { class: 'screen', 'data-panel': 'manager' }, el('h3', {}, texts.your_software), board),
    ),
    el('p', { class: 'demo__custom' }, texts.custom_note),
  );
  render();
}

const host = document.querySelector('[data-demo]');
const source = document.getElementById('demo-data');
if (host && source) createDemo(host, JSON.parse(source.textContent));
