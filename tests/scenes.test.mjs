import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENES } from '../js/demo/scenes.js';

const items = [{ name: 'A', price: 100, qty: 10 }, { name: 'B', price: 200, qty: 6 }];
const t = (fr) => fr;
const money = (amount) => `${amount}`;

// Le parcours proposé au visiteur, métier par métier : ses trois étapes doivent pouvoir être réussies.
const PATHS = {
  commerce: [['add', 0], ['add', 1], ['pay'], ['restock', 0]],
  restaurant: [['pick', 0], ['send'], ['advance'], ['advance'], ['advance']],
  hotel: [['book'], ['book'], ['arrive']],
  beaute: [['care', 0], ['book', 11], ['finish']],
  ecole: [['flip', 'Ama'], ['save'], ['grade']],
  auto: [['book', 10], ['mock'], ['sign']],
  sante: [['pick', 0], ['send'], ['advance'], ['advance'], ['alert']],
  entreprise: [['ask'], ['accept'], ['advance'], ['advance']],
};

test('chaque métier a sa scène, et sa mission se termine', () => {
  assert.deepEqual(Object.keys(SCENES).sort(), Object.keys(PATHS).sort());
  for (const [id, path] of Object.entries(PATHS)) {
    const scene = SCENES[id];
    const state = { ...scene.init(t, { items }), done: new Set() };
    for (const [name, ...args] of path) {
      const result = scene.acts[name](state, t, ...args, money);
      assert.ok(Array.isArray(result), `${id}.${name} : ${result.warn}`);
    }
    assert.equal(state.done.size, scene.steps.length, id);
  }
});

test('le salon refuse un créneau déjà pris', () => {
  const state = { ...SCENES.beaute.init(), done: new Set() };
  SCENES.beaute.acts.book(state, t, 11, money);
  SCENES.beaute.acts.book(state, t, 11, money);
  assert.ok(SCENES.beaute.acts.book(state, t, 11, money).warn);
});
