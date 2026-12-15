// Règles de la démonstration : un catalogue, un panier, des ventes. Sans affichage.

export class StockError extends Error {}

export function createState(items) {
  return {
    items: items.map((item, index) => ({ ...item, id: index, capacity: item.qty })),
    cart: {},
    sales: 0,
    orders: 0,
    log: [],
  };
}

const findItem = (state, id) => {
  const item = state.items.find((entry) => entry.id === id);
  if (!item) throw new RangeError(`Article inconnu : ${id}`);
  return item;
};

export function addToCart(state, id) {
  const item = findItem(state, id);
  const wanted = (state.cart[id] ?? 0) + 1;
  if (wanted > item.qty) throw new StockError(item.name);
  return { ...state, cart: { ...state.cart, [id]: wanted } };
}

export function removeFromCart(state, id) {
  const cart = { ...state.cart };
  if (!cart[id]) return state;
  cart[id] -= 1;
  if (cart[id] === 0) delete cart[id];
  return { ...state, cart };
}

export function cartLines(state) {
  return Object.entries(state.cart).map(([key, qty]) => {
    const item = findItem(state, Number(key));
    return { id: item.id, name: item.name, qty, amount: item.price * qty };
  });
}

export const cartTotal = (state) => cartLines(state).reduce((sum, line) => sum + line.amount, 0);

export function checkout(state) {
  const lines = cartLines(state);
  if (lines.length === 0) return state;
  const total = cartTotal(state);
  return {
    items: state.items.map((item) => ({ ...item, qty: item.qty - (state.cart[item.id] ?? 0) })),
    cart: {},
    sales: state.sales + total,
    orders: state.orders + 1,
    log: [{ type: 'order', lines, total }, ...state.log],
  };
}

export function restock(state, id) {
  const item = findItem(state, id);
  const added = item.capacity - item.qty;
  if (added === 0) return state;
  return {
    ...state,
    items: state.items.map((entry) => (entry.id === id ? { ...entry, qty: entry.capacity } : entry)),
    log: [{ type: 'restock', name: item.name, added }, ...state.log],
  };
}

export function status(item) {
  if (item.qty === 0) return 'out';
  return item.qty <= Math.max(2, Math.ceil(item.capacity * 0.25)) ? 'low' : 'ok';
}
