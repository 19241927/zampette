import test from 'node:test';
import assert from 'node:assert/strict';
import { Care, trial, swap, pupsOf, BREED_LEVEL, levelOf, isNight, STAGES, NEEDS, SKILLS } from '../src/logic.js';

test('ogni età ha gli stessi bisogni, ma con ritmi diversi', () => {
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
  assert.deepEqual(c.needs, { fame: 40, gioco: 55, coccole: 70, pulito: 55 });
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
  assert.notEqual(c.obey('seduto', () => 0.99), 'seduto');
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

test('i comandi si sbloccano con età e allenamento', () => {
  const c = Care.adopt('corgi', 'A', 0), open = () => Object.keys(SKILLS).filter((k) => !c.locked(k));
  assert.deepEqual(open(), ['seduto']);
  c.skills.seduto = 60; assert.deepEqual(open(), ['seduto', 'zampa']);
  assert.equal(c.locked('giu'), 'Da adolescente');
  c.stage = 1; assert.ok(!c.locked('giu')); assert.equal(c.locked('gira'), 'Prima Giù');
  for (const k in SKILLS) c.skills[k] = 100;
  c.stage = 2; assert.equal(open().length, Object.keys(SKILLS).length);
});

test('impara a fare la pipì fuori, e resiste sempre di più', () => {
  const c = Care.adopt('corgi', 'A', 0);
  c.tick(600); assert.ok(c.needsOut);
  const before = c.patience;
  assert.ok(c.relieve(false)); assert.equal(c.toilet, 0);
  assert.equal(c.relieve(true), false); assert.equal(c.toilet, 0); // non gli scappava
  let n = 0; while (c.toilet < 100 && n < 50) { c.bladder = 80; c.relieve(true); n++; }
  assert.equal(n, 8); assert.ok(before < 60); assert.equal(c.patience, Infinity);
  c.bladder = 99; c.away(1e6); assert.ok(!c.needsOut);
});

test('il livello sale con la cura e resta cambiando cane', () => {
  assert.deepEqual([0, 199, 200, 500, 900, 2000].map(levelOf), [1, 1, 2, 3, 4, 6]);
  const c = Care.adopt('husky', 'A', 0);
  c.needs.fame = 0; c.give('fame', 100); c.earn(120);
  assert.equal(c.level, 2); assert.ok(c.levelProgress > 0 && c.levelProgress < 1);
  assert.equal(Care.adopt('golden', 'B', 0, c.xp).level, 2);
  assert.equal(new Care({ stage: 1, growth: 200 }).xp, 950); // salvataggio di prima dei livelli
});

test('ogni tanto vuole uscire anche senza pipì', () => {
  const c = Care.adopt('husky', 'A', 0);
  assert.equal(c.wantsOut, false); for (let i = 0; i < 500; i++) c.tick(1);
  assert.equal(c.wantsOut, true); c.outing = 0; assert.equal(c.wantsOut, false);
});

test('la pensione scambia i cani senza perderne nessuno', () => {
  let c = Care.adopt('golden', 'A', 0); c.earn(300); c.skills.seduto = 100; c.stage = 2;
  c = swap(c, Care.adopt('husky', 'B', 0), 5);
  assert.deepEqual([c.name, c.xp, c.pension.map((p) => p.name)], ['B', 300, ['A']]);
  c.earn(50); c = new Care(JSON.parse(JSON.stringify(c)));
  c = swap(c, c.pension[0], 9);
  assert.deepEqual([c.name, c.xp, c.stage, c.skills.seduto, c.pension.map((p) => p.name)], ['A', 350, 2, 100, ['B']]);
  assert.equal(c.pension[0].pension, undefined);
});

test('ogni giorno tre cuccioli diversi tra loro, solo di razze sbloccate', () => {
  for (let d = 20000; d < 20100; d++) for (const l of [1, 4, 7]) {
    const p = pupsOf(d, l); assert.equal(new Set(p.map((q) => q.breed)).size, 3);
    for (const q of p) assert.ok(BREED_LEVEL[q.breed] <= l && q.name);
  }
  assert.notDeepEqual(pupsOf(20000, 7), pupsOf(20001, 7));
});

test('si cucina con quello che c\'è in frigo, e la casa resta cambiando cane', () => {
  let c = Care.adopt('golden', 'A', 0);
  assert.equal(c.restock(10), false); assert.deepEqual(c.home.food, { manzo: 2, carota: 3, piselli: 2 });
  assert.equal(c.cook('umido'), false); c.xp = 200; assert.equal(c.cook('verdure'), false); // ricette chiuse
  assert.ok(c.cook('umido', 3)); assert.equal(c.xp, 216); assert.ok(c.cook('umido')); assert.equal(c.cook('umido'), false);
  c.serve('umido'); c.serve('crocchette'); assert.equal(c.home.ready.umido, 3);
  c.home.bed = 'mare'; c = swap(c, Care.adopt('husky', 'B', 0), 5);
  assert.deepEqual([c.home.bed, c.home.ready.umido, c.pension[0].home], ['mare', 3, undefined]);
  assert.equal(c.restock(11), true); assert.deepEqual(c.home.food, { manzo: 1, carota: 3, piselli: 3 }); assert.equal(c.restock(11), false);
});

test('la modalità prova lavora su una copia', () => {
  const real = Care.adopt('beagle', 'Macchia', 0); real.earn(210); const before = JSON.stringify(real), t = trial(real, 9);
  assert.equal(t.level, 10); assert.equal(t.stage, 2); assert.ok(Object.keys(SKILLS).every((k) => !t.locked(k)));
  t.needs.fame = 1; t.home.food.manzo = 0; t.cook('umido'); assert.equal(JSON.stringify(real), before);
});

test('insegnare dà stelline all\'allenatore, non fa crescere il cane', () => {
  const c = Care.adopt('beagle', 'A', 0); c.needs.gioco = 100;
  for (let i = 0; i < 5; i++) c.praise('seduto', 'seduto');
  assert.deepEqual([c.xp, c.growth, c.skills.seduto], [100, 0, 100]);
  c.praise('seduto', 'seduto'); assert.equal(c.xp, 102); c.praise('zampa', 'seduto'); assert.equal(c.xp, 102);
  assert.equal(c.starsLeft, 10);
});
