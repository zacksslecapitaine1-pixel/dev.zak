import assert from 'node:assert/strict';
import test from 'node:test';
import { composeMessage, missingField } from '../js/quote.js';

const labels = { services: 'Projet', when: 'Échéance', name: 'Nom', business: 'Structure' };

test('le message contient chaque information donnée', () => {
  const text = composeMessage({
    intro: 'Bonjour Dev.zak', labels, services: ['Site vitrine', 'SEO'], when: 'Sous un mois',
    name: 'Ama', business: 'Chez Ama', message: 'Je veux des photos.',
  });
  assert.match(text, /^Bonjour Dev\.zak/);
  assert.match(text, /Projet : Site vitrine, SEO/);
  assert.match(text, /Échéance : Sous un mois/);
  assert.match(text, /Structure : Chez Ama/);
  assert.match(text, /Je veux des photos\./);
});

test('les lignes vides sont omises', () => {
  const text = composeMessage({ intro: 'Bonjour', labels, services: [], when: '', name: 'Ama', business: '', message: '' });
  assert.equal(text, 'Bonjour\nNom : Ama');
});

test('le nom est demandé en premier, puis un besoin', () => {
  assert.equal(missingField({ name: '', services: ['x'], message: '' }), 'name');
  assert.equal(missingField({ name: 'Ama', services: [], message: '' }), 'content');
  assert.equal(missingField({ name: 'Ama', services: [], message: 'Un site' }), null);
});
