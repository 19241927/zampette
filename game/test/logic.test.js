import { SPECIALS, perform } from '../src/moves.js';
import { FINDS, pickFind } from '../src/treasures.js';
import { Battle, BEAT, INTRO, PAUSE, ROUNDS, MOVES, chemistry } from '../src/battle.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Care, trial, swap, pupsOf, BREED_LEVEL, levelOf, isNight, TRAITS, STAGES, NEEDS, SKILLS, BITTEN } from '../src/logic.js';
import { PORTRAITS } from '../src/portraits.js';
import { FOODS, RECIPES, combine } from '../src/kitchen.js';
import { stockFor, GOODS } from '../src/shop.js';
import { TOYS, POSE } from '../src/toys.js';
import { SIGNS, read } from '../src/gestures.js';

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

test('provando un comando lo impara, e la razza conta', () => {
  const c = new Care({ stage: 1, breed: 'golden' });
  assert.equal(c.obey('seduto', () => 0.7), false); assert.equal(c.practise('seduto', false), false); assert.equal(c.skills.seduto, 6);
  let n = 0; while (!c.practise('seduto', true)) n++; assert.equal(n, 4);
  for (let i = 0; i < 50; i++) assert.ok(c.obey('seduto'));
  const g = new Care({ breed: 'border' }); n = 1; while (!g.practise('seduto', true)) n++; assert.equal(n, 4);
  const miss = new Care({ breed: 'golden' }); for (let i = 0; i < 60; i++) miss.practise('seduto', false); assert.equal(miss.skills.seduto, 99);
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
  assert.equal(n, 12); assert.ok(before < 30); assert.equal(c.patience, Infinity);
  c.bladder = 99; c.away(1e6); assert.ok(!c.needsOut);
});

test('con i livelli più lunghi chi giocava già resta dov\'era', () => {
  for (const [xp, level, part] of [[520, 3, 20 / 400], [9000, 13, 0], [10400, 14, 0], [10399, 13, 1399 / 1400], [150, 1, 0.75]]) {
    const c = new Care({ xp, home: { food: {}, coins: 77 } }); assert.equal(c.level, level); assert.ok(Math.abs(c.levelProgress - part) < 0.01); assert.equal(c.home.coins, 77);
    assert.equal(new Care(JSON.parse(JSON.stringify(c))).xp, c.xp); // la seconda volta non cambia più
  }
});

test('il livello sale con la cura e resta cambiando cane', () => {
  assert.deepEqual([0, 199, 200, 500, 908, 2000].map(levelOf), [1, 1, 2, 3, 4, 5]);
  const c = Care.adopt('husky', 'A', 0);
  c.needs.fame = 0; c.give('fame', 100); assert.deepEqual([c.growth, c.xp], [100, 100]); c.earn(120);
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

test('al canile solo razze che non hai: una per razza', () => {
  const mine = ['golden', 'husky', 'labrador']; for (let d = 20000; d < 20040; d++) for (const q of pupsOf(d, 7, mine)) assert.ok(!mine.includes(q.breed));
  assert.deepEqual(pupsOf(20000, 1, ['golden', 'husky']).map((q) => q.breed), ['bassotto']); assert.deepEqual(pupsOf(20000, 14, Object.keys(BREED_LEVEL)), []);
  let c = Care.adopt('golden', 'A', 0); for (const b of Object.keys(BREED_LEVEL)) if (b !== 'golden') c = swap(c, Care.adopt(b, b, 0), 5);
  assert.equal(c.pension.length, 15); assert.equal(new Set([c, ...c.pension].map((q) => q.breed)).size, 16);
});

test('due ingredienti giusti fanno una ricetta, a caso viene poltiglia', () => {
  assert.equal(combine(['carota', 'manzo']), 'umido'); assert.equal(combine(['piselli', 'pollo', 'carota']), 'polloverdure'); assert.equal(combine(['mela', 'salmone']), 'poltiglia'); assert.equal(combine(['salmone', 'riso', 'piselli']), 'salmoneriso'); assert.equal(combine(['salmone', 'mela', 'uovo']), 'poltiglia');
  const seen = new Map(); for (const k in RECIPES) for (const s of RECIPES[k].sets) { assert.equal(combine([...s].reverse()), k); assert.ok(s.every((f) => FOODS[f])); const id = [...s].sort().join(); assert.ok(!seen.has(id), id); seen.set(id, k); }
  for (const b in TRAITS) assert.ok(RECIPES[TRAITS[b].loves], b);
  let c = Care.adopt('golden', 'A', 0); assert.deepEqual([c.home.coins, c.home.known.length], [60, 0]);
  assert.deepEqual(c.cook(['manzo', 'carota'], 3), { dish: 'umido', fresh: true }); assert.equal(c.home.ready.umido, 3); assert.equal(c.home.food.manzo, 1);
  assert.equal(c.cook(['manzo', 'carota'], 1).fresh, false); assert.equal(c.cook(['manzo', 'carota']), null);
  c.serve('umido'); c.serve('crocchette'); assert.equal(c.home.ready.umido, 5);
  c.home.bed = 'mare'; c = swap(c, Care.adopt('husky', 'B', 0), 5); assert.deepEqual([c.home.bed, c.home.ready.umido, c.home.known, c.pension[0].home], ['mare', 5, ['umido'], undefined]);
});

test('al negozietto si compra solo la merce di oggi, e solo con le monete', () => {
  const c = Care.adopt('golden', 'A', 0), s = c.shop(100); assert.equal(s.food.length, 3); assert.equal(new Set(s.food).size, 3); assert.equal(s.goods.length, 3);
  const had = c.home.food[s.food[0]] || 0, was = c.home.coins; assert.ok(c.buy(s.food[0])); assert.equal(c.home.food[s.food[0]], had + 1); assert.equal(c.home.coins, was - FOODS[s.food[0]].price);
  c.home.coins = 1000; assert.ok(c.buy(s.food[0]) && c.buy(s.food[0])); assert.equal(c.buy(s.food[0]), false); assert.ok(c.buy(s.goods[1])); assert.ok(c.owns(s.goods[1])); assert.equal(c.buy(s.goods[1]), false); assert.equal(c.buy('head:corona'), false);
  assert.equal(c.shop(100), s); c.home.coins = 0; const t = c.shop(101); assert.ok(!t.goods.includes(s.goods[1])); assert.equal(c.buy(t.food[0]), false);
  for (let d = 0; d < 300; d++) { const q = stockFor(20000 + d, 14, []); assert.equal(new Set(q.food).size, 3); assert.notEqual(combine(q.food.slice(0, 2)), 'poltiglia'); }
  const old = new Care({ xp: 520, home: { food: { manzo: 1 }, bed: 'sole' } }); assert.ok(old.owns('color:sole') && old.owns('head:cappellino') && !old.owns('head:corona') && !old.owns('head:paglia')); assert.deepEqual(old.home.known, ['umido', 'verdure']); assert.deepEqual(old.home.food, { manzo: 1 });
});

test('la modalità prova lavora su una copia', () => {
  const real = Care.adopt('beagle', 'Macchia', 0); real.earn(210); const before = JSON.stringify(real), t = trial(real, 9);
  assert.equal(t.level, 14); assert.equal(t.stage, 2); assert.ok(Object.keys(SKILLS).every((k) => !t.locked(k)));
  t.needs.fame = 1; t.cook(['manzo', 'uovo']); t.home.coins = 0; t.home.owned.pop(); assert.equal(JSON.stringify(real), before);
});

test('insegnare dà stelline all\'allenatore, non fa crescere il cane', () => {
  const c = Care.adopt('beagle', 'A', 0); c.needs.gioco = 100;
  for (let i = 0; i < 5; i++) c.practise('seduto', true);
  assert.deepEqual([c.xp, c.growth, c.skills.seduto], [100, 0, 100]);
  c.practise('seduto', true); assert.equal(c.xp, 102); c.practise('zampa', false); assert.equal(c.xp, 102);
  assert.equal(c.starsLeft, 10);
});

test('ogni razza ha livello, carattere e figurina', () => {
  const k = Object.keys(BREED_LEVEL); assert.equal(k.length, 16); assert.deepEqual(Object.keys(TRAITS).sort(), [...k].sort()); assert.deepEqual(Object.keys(PORTRAITS).sort(), [...k].sort());
  for (let l = 1; l <= 14; l++) for (let d = 0; d < 40; d++) { const p = pupsOf(20000 + d, l); assert.equal(new Set(p.map((q) => q.breed)).size, 3); assert.ok(p.every((q) => q.name && BREED_LEVEL[q.breed] <= l)); assert.ok(l === 1 || p.some((q) => BREED_LEVEL[q.breed] === l)); }
});

test('riconosce i segni anche se tremolanti, grandi o schiacciati', () => {
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647 - 0.5; let bad = [], n = 0;
  for (const k in SIGNS) for (let t = 0; t < 200; t++) {
    const p = SIGNS[k], w = 110 + 90 * (r() + 0.5), h = w * (1 + 0.5 * r()), a = r() * 0.35, out = [];
    for (let i = 1; i < p.length; i++) { const m = k === 'rotola' ? 2 : 14; for (let j = 0; j < m; j++) { const u = j / m, x = (p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u) * w, y = (p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u) * h; out.push([100 + x * Math.cos(a) - y * Math.sin(a) + r() * 5, 300 + x * Math.sin(a) + y * Math.cos(a) + r() * 5]); } }
    n++; const got = read(out); if (got !== k) bad.push(`${k}>${got}`);
  }
  assert.ok(bad.length < n * 0.01, bad.join(' '));
  const ccw = SIGNS.rotola.map(([x, y]) => [200 - x * 120, y * 120]); assert.equal(read(ccw), 'rotola');
  assert.equal(read([[0, 0], [5, 3], [8, 4]]), null); assert.equal(read([[0, 0], [60, 60], [120, 120]]), null);
});

test('le marachelle: beccato impara, da solo combina guai, e si aggiusta', () => {
  const c = Care.adopt('husky', 'A', 0); assert.deepEqual([c.stairs, c.manners, c.reach('sotto'), c.reach('camera')], [false, 0, true, false]);
  assert.equal(c.alone(2, () => 0), null); const id = c.alone(6, () => 0); assert.equal(BITTEN[id].place, 'sotto'); assert.equal(c.home.broken[id], 1); assert.ok(c.mend(id)); assert.deepEqual(c.home.broken, {});
  for (let i = 0; i < 6; i++) c.scold(); assert.equal(c.manners, 100); assert.equal(c.temptation, 0); assert.equal(c.alone(20, () => 0), null);
  c.stairs = true; assert.ok(c.reach('camera')); assert.ok(!c.reach('bagno')); c.xp = 600; assert.ok(c.reach('bagno'));
  assert.deepEqual([0, 1, 2].map((stage) => new Care({ stage, manners: 0 }).temptation).map((v, i, l) => v < l[1] || i === 1), [true, true, true]); c.stage = 2; assert.equal(c.alone(20, () => 0), null); const big = c.alone(30, () => 0); assert.equal(c.home.broken[big], 2); c.home.coins = 1; assert.equal(c.mend(big), false); c.home.coins = 100; assert.ok(c.mend(big)); assert.ok(c.home.coins < 100);
  assert.deepEqual([0, 1, 2].map((stage) => new Care({ stage }).manners), [0, 40, 100]); const s = swap(c, Care.adopt('corgi', 'B', 0), 5); assert.equal(s.stairs, false); assert.equal(s.pension[0].stairs, true); assert.equal(new Care(s.pension[0]).stairs, true);
});

test('i giocattoli: due di partenza, gli altri dal negozietto', () => {
  const c = Care.adopt('corgi', 'A', 0); assert.deepEqual(c.toys, ['palla', 'osso']); c.home.owned.push('toy:orsetto'); c.home.toys = { orsetto: ['camera', 0.1, 0.2, 1] };
  const d = new Care(JSON.parse(JSON.stringify(c))); assert.deepEqual(d.toys, ['palla', 'osso', 'orsetto']); assert.deepEqual(d.home.toys.orsetto, ['camera', 0.1, 0.2, 1]);
  assert.deepEqual(Object.keys(TOYS).filter((k) => !TOYS[k].own).sort(), Object.keys(GOODS).filter((k) => k.startsWith('toy:')).map((k) => k.slice(4)).sort()); assert.deepEqual(Object.keys(POSE).sort(), Object.keys(TOYS).sort());
  assert.deepEqual(new Care({ stage: 0, home: { ...c.home, broken: { zerbino: 2, letto: 1 } } }).home.broken, { letto: 1 });
});

test('la passeggiata: impara il guinzaglio e tiene i tesori', () => {
  const c = Care.adopt('husky', 'A', 0); assert.deepEqual([c.leash, c.home.finds, c.home.walks], [0, {}, 0]); c.train(9); c.train(-3); assert.equal(c.leash, 6); c.train(-50); assert.equal(c.leash, 0); for (let i = 0; i < 20; i++) c.train(9); assert.equal(c.leash, 100);
  const m = c.home.coins; assert.equal(c.find('calzino'), true); assert.equal(c.find('calzino'), false); assert.equal(c.home.finds.calzino, 2); assert.ok(c.home.coins >= m + 8);
  const d = new Care(JSON.parse(JSON.stringify(c))); assert.equal(d.leash, 100); assert.equal(d.home.finds.calzino, 2); const s = swap(d, Care.adopt('corgi', 'B', 0), 5); assert.equal(s.leash, 0); assert.equal(s.home.finds.calzino, 2); assert.equal(s.pension[0].leash, 100);
  const seen = new Set(); for (let i = 0; i < 4000; i++) seen.add(pickFind({})); assert.equal(seen.size, Object.keys(FINDS).length); assert.equal(new Care({ home: { coins: 5 } }).home.wins, 0);
});

test('i tesori sono rari, ma prima o poi arrivano', () => {
  const c = Care.adopt('husky', 'A', 0); let n = 0; for (let i = 0; i < 6000; i++) if (c.lucky()) n++; assert.ok(n > 300 && n < 620, `${n}`); const d = Care.adopt('husky', 'B', 0); let k = 1; while (!d.lucky(() => 0.99)) k++; assert.equal(k, 22);
});

test('la battaglia di ballo: a tempo si vince, fermi si perde', () => {
  const play = (wins, late, wrong) => { const b = new Battle(wins); let t = 0; const used = new Set(); for (; t < 120 && b.at(t).turn !== 'fine'; t += 0.02) { b.step(t); const s = b.segs.find((q) => q.turn === 'noi' && t >= q.from * BEAT - 0.2 && t < (q.from + 4) * BEAT); if (!s || late === null) continue; for (let i = 0; i < b.times[s.r].length; i++) { const id = `${s.r}.${i}`, at = (s.from + b.times[s.r][i]) * BEAT + late; if (!used.has(id) && t >= at) { used.add(id); const k = b.rounds[s.r][i]; if (!b.over) { const got = b.tap(wrong ? Object.keys(MOVES).find((m) => m !== k) : k, at); if (got) assert.deepEqual([got.r, got.i], [s.r, i]); } } } } assert.ok(b.over, 'finisce'); assert.ok(b.rounds.length <= ROUNDS); b.time = t; return b; };
  for (const w of [0, 3, 30]) { const b = play(w, 0.05); assert.ok(b.won); assert.ok(b.his < 45, `${b.his}`); assert.ok(b.supers >= 2); assert.ok(b.time > 20 && b.time < 45, `${b.time}`); const l = play(w, 0.16); assert.ok(l.won); assert.equal(l.supers, 0); assert.ok(!play(w, null).won); assert.ok(!play(w, 0, true).won); }
  const b = new Battle(0); assert.equal(b.tap('su', 1), null); assert.equal(b.at(0).turn, 'via'); assert.equal(b.at((INTRO + 0.1) * BEAT).turn, 'lui'); assert.equal(b.at((INTRO + 4.1) * BEAT).turn, 'cambio'); assert.equal(b.at((INTRO + 4 + PAUSE + 0.1) * BEAT).turn, 'noi'); assert.equal(b.at((INTRO + 4) * BEAT + 0.01).to, 'noi');
});

test('lui fa le super mosse, e chi vince ruba una di quelle viste', () => {
  for (const wins of [0, 5]) { const b = new Battle(wins); for (let r = 1; r < ROUNDS; r++) b.open(r); const got = b.tricks.filter(Boolean); assert.equal(b.tricks[0], undefined); assert.equal(got.length, 1); assert.equal(new Set(got).size, got.length); for (let r = 1; r < ROUNDS; r++) assert.equal(!!b.tricks[r], b.segs.some((s) => s.turn === 'sua' && s.r === r)); }
  const c = Care.adopt('corgi', 'A', 0); assert.equal(c.star, 'piroetta'); assert.equal(c.dance(true, 0, 0, Math.random, [undefined, 'verme']).learned, 'verme'); assert.equal(c.star, 'verme'); c.star = 'piroetta'; assert.equal(new Care(JSON.parse(JSON.stringify(c))).star, 'piroetta'); assert.equal(new Care({ moves: ['robot'], star: 'boh' }).star, 'robot');
});

test('le mosse speciali: la prima subito, poi servono punti', () => {
  const c = Care.adopt('corgi', 'A', 0); assert.equal(c.dance(false).learned, null); assert.equal(c.moves.length, 0); assert.ok(c.dance(true).learned); assert.equal(c.moves.length, 1); assert.deepEqual(c.dance(true), { points: 1, learned: null }); assert.deepEqual([c.dance(true, 1, 90).points, c.moves.length, c.groove], [3, 2, 0]);
  let n = 0; while (c.moves.length < 7) { c.dance(true, 0, 0); n++; } assert.equal(n, 21); assert.equal(c.nextMove, 0); assert.equal(c.dance(true, 1, 100).learned, null); assert.equal(new Set(c.moves).size, 7);
  const d = new Care(JSON.parse(JSON.stringify(c))); assert.equal(d.moves.length, 7); assert.deepEqual(new Care({}).moves, []); for (const k of ['piroetta', ...Object.keys(SPECIALS)]) for (let u = 0; u <= 1; u += 0.01) { const p = perform(k, u); assert.ok(p.pose && Number.isFinite(p.rot) && Number.isFinite(p.y || 0)); }
});

test('simpatie a caso: escono tutte, e gli amici più spesso', () => {
  const n = {}; for (let i = 0; i < 1000; i++) { const k = chemistry(i / 1000); n[k] = (n[k] || 0) + 1; } assert.deepEqual(Object.keys(n).sort(), ['amico', 'cosi', 'litiga', 'offeso']); assert.ok(n.amico > n.litiga && n.litiga > n.offeso);
});

test('la ciotola dell\'acqua cala piano e si riempie', () => {
  const c = Care.adopt('husky', 'A', 0); assert.equal(c.home.water, 100); assert.equal(c.dry, false); let n = 0; while (!c.dry) { c.sip(12); n++; } assert.ok(n >= 6 && n <= 7); assert.ok(c.bladder <= 60);
  c.home.water = 5; assert.equal(c.sip(12), 5); assert.equal(c.home.water, 0);
  const day = new Date(2026, 5, 1, 9).getTime(), a = new Care({ last: day, stage: 2 }); a.away(day + 4 * 36e5); assert.ok(a.home.water < 90 && a.home.water > 60); a.away(day + 90 * 36e5); assert.equal(a.home.water, 10);
  assert.equal(new Care({ home: { water: 'x' } }).home.water, 100); assert.equal(new Care({ home: { coins: 5 } }).home.water, 100);
});

test('asciugamani e spugne: ognuno ha il suo articolo in negozio, tranne quello di casa', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../src/linen.js', import.meta.url), 'utf8');
  for (const [name, kind, own] of [['TOWELS', 'towel', 'azzurro'], ['SPONGES', 'sponge', 'classica']]) {
    const keys = [...src.match(new RegExp(`${name} = \\{(.*)\\}`))[1].matchAll(/(\w+): \[/g)].map((m) => m[1]);
    assert.deepEqual(keys.sort(), [own, ...Object.keys(GOODS).filter((k) => k.startsWith(`${kind}:`)).map((k) => k.split(':')[1])].sort());
    assert.equal(Care.adopt('golden', 'A', 0).home[kind], own);
  }
});

test('la casa: mobili, ciotola grande, distributore e porticina', () => {
  const c = Care.adopt('golden', 'A', 0); c.home.coins = 1000; c.home.shop = { day: 1, food: [], left: {}, goods: ['decor:pianta', 'up:ciotolona', 'up:dispenser'] };
  c.home.water = 50; c.sip(10); assert.equal(c.home.water, 40); assert.ok(c.buy('decor:pianta') && c.buy('up:ciotolona') && c.buy('up:dispenser')); assert.deepEqual(c.home.decor, { pianta: 'sotto' }); c.sip(10); assert.ok(c.home.water > 35);
  c.needs.fame = 80; c.away(1e9); assert.equal(c.needs.fame, 50); c.needs.fame = 20; c.away(2e9); assert.ok(c.needs.fame <= 20);
  c.home.owned.push('up:porticina'); assert.ok(!c.free && !c.canLearnFlap); c.stage = 2; assert.ok(c.canLearnFlap); c.flap = 3; assert.ok(c.free && !c.canLearnFlap);
  const old = new Care({ xp: 9000, home: { food: {} } }); assert.ok(!old.owns('decor:pianta') && !old.owns('up:porticina')); assert.deepEqual([old.flap, old.home.look, old.home.decor], [0, {}, {}]);
  for (let d = 0; d < 60; d++) assert.ok(stockFor(d, 3, []).goods.some((k) => /^(floor|decor|up|yard):/.test(k)));
});

test('chi comincia ha solo il collare; chi giocava già tiene i suoi accessori', () => {
  const worn = (c) => c.home.owned.filter((k) => /^(neck|head):/.test(k)), c = Care.adopt('golden', 'A', 0);
  assert.deepEqual(worn(c), []); assert.deepEqual(worn(new Care(JSON.parse(JSON.stringify(c)))), []); assert.ok(worn(new Care({ xp: 9000, home: { food: {} } })).length > 3);
  const mine = new Care({ xp: 9000, home: { food: {}, owned: ['neck:bandana', 'head:corona'] } }); assert.deepEqual(worn(mine), ['neck:bandana', 'head:corona']); assert.deepEqual(worn(swap(mine, Care.adopt('corgi', 'B', 0), 5)), ['neck:bandana', 'head:corona']);
});

test('il distributore c\'è solo se lo vuoi', () => {
  const c = new Care({ xp: 9000, last: 0, home: { food: {}, owned: ['up:dispenser'] } }); assert.ok(!c.feeds); c.home.feeder = true; assert.ok(c.feeds);
  assert.ok(!trial(Care.adopt('golden', 'A', 0), 0).feeds);
});

test('il piatto preferito si scopre a indizi', () => {
  const c = new Care({ breed: 'golden' }), [a] = RECIPES[c.trait.loves].sets[0], near = Object.keys(RECIPES).find((d) => d !== c.trait.loves && RECIPES[d].sets[0].includes(a));
  assert.equal(c.taste(c.trait.loves), 'ama'); assert.equal(c.taste('poltiglia'), 'ok'); assert.equal(c.taste(near), 'si');
  assert.equal(c.hint('poltiglia'), false); assert.equal(c.hint(near), true); assert.ok(c.clue.includes(a)); c.loved = true; assert.equal(c.hint(near), false);
});
