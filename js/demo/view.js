// Affichage de la démonstration : le site à gauche, le logiciel à droite.

import { cartLines, cartTotal, status } from './logic.js';

export function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (name === 'onClick') node.addEventListener('click', value);
    else if (value !== false && value !== undefined) node.setAttribute(name, value === true ? '' : value);
  }
  node.append(...children.filter((child) => child !== null && child !== false));
  return node;
}

export const button = (label, onClick, attributes = {}) => el('button', { type: 'button', onClick, ...attributes }, label);

export function formatter(locale) {
  const number = new Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-GB');
  return (amount) => `${number.format(amount)} FCFA`;
}

const stockLabel = (item, preset, texts) => {
  if (status(item) === 'out') return texts.sold_out;
  return `${item.qty} ${preset.unit}`;
};

export function shopView({ state, preset, texts, title, money, actions, flash }) {
  const rows = state.items.map((item) =>
    el('li', {},
      el('div', { class: 'shop__item' }, el('strong', {}, item.name), el('span', {}, money(item.price))),
      el('span', { class: `shop__stock is-${status(item)}` }, stockLabel(item, preset, texts)),
      button(texts.add, () => actions.add(item.id), {
        class: 'shop__add', 'data-key': `add-${item.id}`, disabled: (state.cart[item.id] ?? 0) >= item.qty,
        'aria-label': `${texts.add} : ${item.name}`,
      }),
    ),
  );

  const lines = cartLines(state);
  const cart = el('div', { class: 'shop__cart' },
    el('h4', {}, texts.cart),
    lines.length
      ? el('ul', {}, ...lines.map((line) =>
        el('li', {},
          el('span', {}, `${line.qty} × ${line.name}`),
          el('span', {}, money(line.amount)),
          button(texts.remove, () => actions.remove(line.id), { class: 'shop__remove', 'data-key': `remove-${line.id}` }),
        )))
      : el('p', {}, texts.cart_empty),
    lines.length ? el('p', { class: 'shop__total' }, el('span', {}, texts.total), el('strong', {}, money(cartTotal(state)))) : null,
    lines.length ? button(preset.verb, actions.checkout, { class: 'shop__order', 'data-key': 'checkout' }) : null,
  );

  return [
    el('div', { class: 'shop__bar' }, title),
    el('ul', { class: 'shop__items' }, ...rows),
    cart,
    flash
      ? el('div', { class: 'shop__flash' }, el('strong', {}, texts.new_order), button(texts.see_manager, actions.showManager, { 'data-key': 'see' }))
      : null,
  ].filter(Boolean);
}

const logText = (entry, texts, money) =>
  entry.type === 'order'
    ? `${texts.order_line} : ${entry.lines.map((line) => `${line.qty} × ${line.name}`).join(', ')} (${money(entry.total)})`
    : `${texts.restock_line} : ${entry.name} (+${entry.added})`;

export function boardView({ state, preset, texts, money, actions, fresh }) {
  const figure = (label, value) => el('div', { class: fresh ? 'is-fresh' : false }, el('span', {}, label), el('strong', {}, value));
  const stock = state.items.map((item) =>
    el('li', { class: `is-${status(item)}` },
      el('span', { class: 'board__name' }, item.name),
      el('span', { class: 'board__qty' }, status(item) === 'low' ? `${item.qty} · ${texts.low}` : stockLabel(item, preset, texts)),
      el('span', { class: 'board__gauge', 'aria-hidden': 'true' }, el('span', { style: `width:${(item.qty / item.capacity) * 100}%` })),
      item.qty < item.capacity
        ? button(texts.restock, () => actions.restock(item.id), {
          class: 'board__restock', 'data-key': `restock-${item.id}`, 'aria-label': `${texts.restock} : ${item.name}`,
        })
        : null,
    ),
  );

  return [
    el('div', { class: 'board__figures' }, figure(texts.sales_today, money(state.sales)), figure(texts.orders, String(state.orders))),
    el('h4', {}, texts.availability),
    el('ul', { class: 'board__stock' }, ...stock),
    el('h4', {}, texts.activity),
    state.log.length
      ? el('ul', { class: 'board__log' }, ...state.log.slice(0, 4).map((entry, i) =>
        el('li', { class: fresh && i === 0 ? 'is-fresh' : false }, logText(entry, texts, money))))
      : el('p', { class: 'board__empty' }, texts.no_activity),
    button(texts.reset, actions.reset, { class: 'board__reset', 'data-key': 'reset' }),
  ];
}
