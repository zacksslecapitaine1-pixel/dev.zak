import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addToCart, cartLines, cartTotal, checkout, createState, removeFromCart, restock, status, StockError,
} from '../js/demo/logic.js';

const catalog = () => createState([
  { name: 'Sac', price: 18000, qty: 9 },
  { name: 'Montre', price: 32000, qty: 4 },
  { name: 'Parfum', price: 12500, qty: 2 },
]);

test('ajouter au panier calcule le total', () => {
  let state = addToCart(catalog(), 0);
  state = addToCart(state, 0);
  state = addToCart(state, 1);
  assert.equal(cartTotal(state), 18000 * 2 + 32000);
  assert.deepEqual(cartLines(state).map((line) => line.qty), [2, 1]);
});

test('impossible de dépasser le stock', () => {
  let state = addToCart(catalog(), 2);
  state = addToCart(state, 2);
  assert.throws(() => addToCart(state, 2), StockError);
});

test('article inconnu : erreur claire', () => {
  assert.throws(() => addToCart(catalog(), 99), /Article inconnu : 99/);
});

test('retirer du panier supprime la ligne à zéro', () => {
  const state = removeFromCart(addToCart(catalog(), 1), 1);
  assert.deepEqual(state.cart, {});
});

test('la commande baisse le stock, encaisse et journalise', () => {
  const state = checkout(addToCart(addToCart(catalog(), 0), 0));
  assert.equal(state.items[0].qty, 7);
  assert.equal(state.sales, 36000);
  assert.equal(state.orders, 1);
  assert.equal(state.log[0].type, 'order');
  assert.deepEqual(state.cart, {});
});

test('un panier vide ne change rien', () => {
  const state = catalog();
  assert.equal(checkout(state), state);
});

test('le logiciel ne modifie pas l\'état précédent', () => {
  const before = catalog();
  checkout(addToCart(before, 0));
  assert.equal(before.items[0].qty, 9);
  assert.equal(before.sales, 0);
});

test('réapprovisionner remet le stock au niveau de départ', () => {
  let state = checkout(addToCart(addToCart(catalog(), 0), 0));
  state = restock(state, 0);
  assert.equal(state.items[0].qty, 9);
  assert.deepEqual(state.log[0], { type: 'restock', name: 'Sac', added: 2 });
  assert.equal(restock(state, 0), state);
});

test('statuts : ok, bas, épuisé', () => {
  const state = catalog();
  assert.equal(status(state.items[0]), 'ok');
  assert.equal(status({ ...state.items[0], qty: 2 }), 'low');
  assert.equal(status({ ...state.items[0], qty: 0 }), 'out');
});
