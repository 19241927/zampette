import test from 'node:test';
import assert from 'node:assert/strict';
import { Care, STAGES, NEEDS, SKILLS } from '../src/logic.js';

test('ogni età ha bisogni diversi', () => {
  const sets = STAGES.map((s) => [...s.needs].sort().join());
  assert.equal(new Set(sets).size, 3);
  for (const s of STAGES) for (const n of s.needs) assert.ok(NEEDS[n]);
});

test('cresce da cucciolo ad adulto solo con la cura', () => {
  const c = Care.adopt('corgi', ' Pippo ', 0);
  assert.equal(c.name, 'Pippo');
  assert.equal(c.grow(), false);
  let minutes = 0;
  const at = [];
  while (c.stage < 2 && minutes < 1000) {
    c.tick(60); minutes++;
    for (const n of c.info.needs) if (c.needs[n] < 60) c.give(n, 40);
    if (c.grow()) at.push(minutes);
  }
  assert.equal(c.stage, 2);
  assert.ok(at[0] > 10 && at[0] < 60 && at[1] < 180, `minuti: ${at}`);
  assert.equal(c.progress, 1);
});

test('dare cose a un cane già sazio non lo fa crescere', () => {
  const c = Care.adopt('corgi', 'A', 0);
  c.needs.fame = 100;
  assert.equal(c.give('fame', 50), 0);
  assert.equal(c.growth, 0);
});

test('a gioco chiuso i bisogni calano, ma mai sotto la soglia', () => {
  const c = Care.adopt('corgi', 'A', 0);
  c.needs.fame = 80; c.needs.coccole = 5; c.needs.sonno = 10;
  c.away(30 * 24 * 3600e3);
  assert.equal(c.needs.fame, 15);
  assert.equal(c.needs.coccole, 5);
  assert.equal(c.needs.sonno, 100);
  c.away(0); // orologio spostato indietro
  assert.equal(c.needs.fame, 15);
});

test('il premio al momento giusto insegna, quello sbagliato confonde', () => {
  const c = new Care({ stage: 1 });
  assert.equal(c.obey('seduto', () => 0.99), 'rotola');
  assert.equal(c.praise('seduto', 'rotola'), false);
  assert.equal(c.skills.seduto, 0);
  for (let i = 0; i < 5; i++) assert.ok(c.praise('seduto', 'seduto'));
  for (let i = 0; i < 50; i++) assert.equal(c.obey('seduto'), 'seduto');
});

test('un salvataggio rovinato non rompe il gioco', () => {
  const c = new Care({ stage: 9, needs: { fame: 'x', gioco: 900 } });
  assert.equal(c.stage, 2);
  assert.equal(c.needs.fame, 55);
  assert.equal(c.needs.gioco, 100);
  assert.equal(Object.keys(c.skills).length, Object.keys(SKILLS).length);
});
