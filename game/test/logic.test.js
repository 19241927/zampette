import test from 'node:test';
import assert from 'node:assert/strict';
import { Care, isNight, STAGES, NEEDS, SKILLS } from '../src/logic.js';

test('ogni età ha gli stessi tre bisogni, ma con ritmi diversi', () => {
  assert.equal(new Set(STAGES.map((s) => JSON.stringify(s.rate))).size, 3);
  for (const s of STAGES) assert.deepEqual(Object.keys(s.rate).sort(), Object.keys(NEEDS).sort());
});

test('di notte dorme e i bisogni non calano', () => {
  assert.ok(isNight(23, 2) && isNight(3, 1) && isNight(21, 0));
  assert.ok(!isNight(21, 1) && !isNight(7, 0) && !isNight(15, 0));
  const c = Care.adopt('corgi', 'A', 0);
  c.tick(600, true);
  assert.equal(c.needs.fame, 55);
  const at = (d, h) => new Date(2026, 0, d, h).getTime();
  c.last = at(1, 23); c.away(at(2, 6));
  assert.equal(c.needs.fame, 55);
  c.away(at(2, 10));
  assert.ok(c.needs.fame < 55);
});

test('un salvataggio della prima versione si apre ancora', () => {
  const c = new Care({ breed: 'bassotto', stage: 0, growth: 300, needs: { fame: 40, sonno: 9, coccole: 70, denti: 5 } });
  assert.deepEqual(c.needs, { fame: 40, gioco: 55, coccole: 70 });
  assert.equal(c.growth, 300);
});

test('cresce da cucciolo ad adulto solo con la cura', () => {
  const c = Care.adopt('corgi', ' Pippo ', 0);
  assert.equal(c.name, 'Pippo');
  assert.equal(c.grow(), false);
  let minutes = 0;
  const at = [];
  while (c.stage < 2 && minutes < 1000) {
    c.tick(60); minutes++;
    for (const n of c.wants) if (c.needs[n] < 60) c.give(n, 40);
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
  c.needs.fame = 80; c.needs.coccole = 5;
  c.away(30 * 24 * 3600e3);
  assert.equal(c.needs.fame, 15);
  assert.equal(c.needs.coccole, 5);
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
