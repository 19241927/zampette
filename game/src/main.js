import * as THREE from 'three';
import './style.css';
import { makeBite, makeHouse, TREE, HOUSE } from './garden.js';
import { spawn, makeSplash, WORDS } from './critters.js';
import { Care, NEEDS, SKILLS, STAGES, MENUS, BREED_LEVEL, TRAITS, TOP_LEVEL, BATH_LEVEL, BITTEN, starsOf, trial, levelOf, xpFor, pupsOf, swap, isNight } from './logic.js';
import { Dog, BREEDS } from './dog.js';
import { SIGNS, HOW, read } from './gestures.js';
import { PORTRAITS } from './portraits.js';
import { gifts, confetti, prizes } from './progress.js';
import { titleOf, giftOf } from './goals.js';
import { FOODS, RECIPES, combine, dishOf } from './kitchen.js';
import { GOODS } from './shop.js';
import { PERCH, makeBedroom, makeBath, makeHall } from './upstairs.js';
import { TOYS, TOP4, POSE, makeToy } from './toys.js';
import { FLOORS, makeRoom, makeKennel, PLACES, PEN, AREA, SPOTS, DOOR, EYE, THINGS, ZOOM, COLORS, SHAPES } from './room.js';
import { makeMarket } from './market.js';
import { Walk } from './walk.js';
import { MOVES, BEAT } from './battle.js';
import { ALL, SPECIALS, perform, strike } from './moves.js';
import { FINDS, makeFind } from './finds.js';
import { Brain } from './brain.js';
import { COLLARS, NECK, HEAD } from './wardrobe.js';
import { ROOMS, SPOT as NOOK, makeDecor, dress as dressRoom, onWall } from './decor.js';
import { ICON, dishIcon } from './icons.js';
import { play, sound, unlock, rest } from './sound.js';
import { deck, load as loadDeck } from './deck.js';
import { solids, depth, exit } from './rope.js';
import { TOWELS, SPONGES, foldedTowel, makeTowel, makeSponge, makeShower } from './linen.js';
import { music, setMusic } from './music.js';

const $ = (id) => document.getElementById(id);
const KEY = 'zampette';
const store = {
  load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  live: new Set(), dead: new WeakSet(), // dopo un cambio di partita, i timer rimasti di quella vecchia non possono più scrivere
  save(v) { if (v && this.dead.has(v)) return; try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch { /* senza memoria si gioca lo stesso */ } },
};

/** La partita vera, messa da parte durante la modalità prova. */
const keep = {
  set(v) { try { if (!v) return false; localStorage.setItem(`${KEY}-vera`, v); return localStorage.getItem(`${KEY}-vera`) === v; } catch { return false; } },
  get() { try { return JSON.parse(localStorage.getItem(`${KEY}-vera`)); } catch { return null; } },
  clear() { try { localStorage.removeItem(`${KEY}-vera`); } catch { /* niente */ } },
};

/** Due partite e basta: la mia e una di prova, sempre la stessa. Quella che si gioca sta in KEY; se è la prova, la mia aspetta in «-vera», altrimenti la prova aspetta in «-prova». */
const slots = {
  read(k) { try { const v = JSON.parse(localStorage.getItem(k)); return v && BREEDS[v.breed] ? v : null; } catch { return null; } },
  put(k, v) { try { localStorage.setItem(k, v); return localStorage.getItem(k) === v; } catch { return false; } },
  real() { return keep.get() || this.read(KEY); },
  test() { return keep.get() ? this.read(KEY) : this.read(`${KEY}-prova`); },
  /** Dalla prova alla mia: la prova si mette via (la copia «tutto sbloccato» no). */
  toReal() { const mine = localStorage.getItem(`${KEY}-vera`), test = this.read(KEY); if (!keep.get()) return false; if (test && !(test.home && test.home.prova) && !this.put(`${KEY}-prova`, localStorage.getItem(KEY))) return false; if (!this.put(KEY, mine)) return false; keep.clear(); return true; },
  toTest() { const test = localStorage.getItem(`${KEY}-prova`); if (!test || !keep.set(localStorage.getItem(KEY)) || !this.put(KEY, test)) return false; localStorage.removeItem(`${KEY}-prova`); return true; },
  /** Prova da zero: prende il posto di quella di prima. */
  anew() { if (!keep.get() && !keep.set(localStorage.getItem(KEY))) return false; store.save(null); localStorage.removeItem(`${KEY}-prova`); return true; },
};

const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
// Una lampada spenta non si calcola nemmeno
{
  const draw = renderer.render.bind(renderer), ready = new WeakSet(); let was = null;
  renderer.render = (s, c) => {
    const lamp = s.userData.lamp; was = s; if (lamp) lamp.visible = lamp.intensity > 0.004;
    draw(s, c);
    // Prepara con calma l'altra versione dei colori, così accendere o spegnere la luce non fa scatti
    if (lamp && !ready.has(s)) { ready.add(s); setTimeout(() => { if (was !== s) { ready.delete(s); return; } const on = lamp.visible; lamp.visible = !on; renderer.compile(s, c); lamp.visible = on; }, 2500); }
  };
}
const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 40);
const eyeAt = new THREE.Vector3(0, 1.4, 3.3), lookAt = new THREE.Vector3(0, 0.55, 0);
let fov = 44, view = null, now = 0, wiped = false; // `wiped`: lo schermo è stato svuotato, il prossimo disegno non si salta

function resize() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; wiped = true;
}
addEventListener('resize', () => { resize(); if (view) view.frame(0); }); resize();

/** `wide`: gradi orizzontali da tenere sempre in vista, anche a schermo verticale. */
function aim(eye, at, wide, dt, k = 3.2, max = 72) {
  const u = dt ? 1 - Math.exp(-k * dt) : 1;
  eyeAt.lerp(eye, u); lookAt.lerp(at, u); fov += (wide - fov) * u;
  const v = 2 * Math.atan(Math.tan(fov * Math.PI / 360) / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(38, Math.min(max, v)); camera.position.copy(eyeAt); camera.lookAt(lookAt);
  if (titleOn && !$('slots').hidden) { const w = camera.aspect * 1000; camera.setViewOffset(w, 1000, 0, 185, w, 1000); } else if (camera.view && camera.view.enabled) camera.clearViewOffset(); // i riquadri delle partite non coprono il cane
  camera.updateProjectionMatrix();
}

// ——— effetti e messaggi ———
function float(kind, x, y, text) {
  const e = document.createElement('div'); e.className = kind; e.style.left = `${x}px`; e.style.top = `${y}px`;
  e.style.setProperty('--dx', `${(Math.random() - 0.5) * 70}px`);
  if (text) e.textContent = text; else e.innerHTML = ICON[kind];
  $('fx').append(e); setTimeout(() => e.remove(), kind === 'z' || kind === 'huh' ? 2300 : 1300); return e;
}

/** Le stelline guadagnate volano verso l'icona in alto e ci entrano dentro, una alla volta. */
function flyStars(n, from, to) {
  for (let i = 0; i < Math.min(4, n); i++) setTimeout(() => {
    const box = to.getBoundingClientRect(); if (!box.width) return; const [x, y] = from(), sx = x + (Math.random() - 0.5) * 70, sy = y - 20 - Math.random() * 20, tx = box.left + box.width / 2, ty = box.top + box.height / 2, e = document.createElement('div'); e.className = 'volo'; e.innerHTML = ICON.stella; $('fx').append(e);
    const at = (a, b, k) => `translate(${a}px,${b}px) scale(${k})`, side = (Math.random() - 0.5) * 90, path = Array.from({ length: 9 }, (_, j) => { const u = j / 8, w = u * u * (3 - 2 * u); return { offset: 0.34 + u * 0.66, transform: at(sx + (tx - sx) * w + Math.sin(u * Math.PI) * side, sy - 26 + (ty - sy + 26) * u * u, 1 - 0.55 * u) }; });
    const a = e.animate([{ offset: 0, transform: at(sx, sy, 0.2), opacity: 0 }, { offset: 0.16, transform: at(sx, sy - 26, 1.15), opacity: 1 }, ...path], { duration: 1150, easing: 'linear', fill: 'both' });
    a.onfinish = () => { e.remove(); play('pling', i); to.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.13)' }, { transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' }); };
  }, i * 170);
}

/** Che cosa dice il commesso delle cose per la casa. */
const ABOUT = {
  'decor:pianta': 'Resiste a tutto. Anche ai cani che la annusano dieci volte al giorno.', 'decor:tappeto': 'Bello rotondo, con la zampa in mezzo.', 'decor:mensola': 'Ci metti in mostra i tesori che trovate in passeggiata!', 'decor:lucine': 'Le accendi e sembra festa tutti i giorni.', 'decor:ritratto': 'Il ritratto lo faccio io. Stai fermo un attimo, bello!',
  'decor:pouf': 'Per te. Se arrivi prima del cane.', 'decor:lampada': 'Una luce calda calda, per la sera.',
  'yard:casetta': 'Legno vero e tetto colorato! Sul prato, a sinistra, ci sta benissimo.',
  'up:ciotolona': 'È più grande: la riempi molto meno spesso.', 'up:porticina': 'Quando gli scappa esce e rientra da solo. Da adulto, però: prima gli insegni.', 'up:dispenser': 'Se ha fame e tu non ci sei, ci pensa lui. Solo crocchette, però!',
};
let fakeHour = null; // solo per la modalità prova
const hourNow = () => { const h = new Date(); return fakeHour ?? h.getHours() + h.getMinutes() / 60; };
function onScreen(p) { const v = p.clone().project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
let sayTimer;
function say(t) { const e = $('say'); e.textContent = t; e.classList.add('on'); clearTimeout(sayTimer); sayTimer = setTimeout(() => e.classList.remove('on'), 4200); }
// Un doppio tocco apre un menu: il secondo tocco non deve finire su un bottone appena comparso
let modalAt = -1e9; for (const k of ['pointerdown', 'click']) $('modal').addEventListener(k, (e) => { if (e.isTrusted && performance.now() - modalAt < 380) { e.preventDefault(); e.stopPropagation(); } }, true);
function modal(html, clear) { const m = $('modal'); if (m.hidden) modalAt = performance.now(); m.classList.toggle('clear', !!clear); m.firstElementChild.innerHTML = html; m.hidden = false; return m.firstElementChild; }
const closeModal = () => { $('modal').hidden = true; };

// ——— canile ———
/** Pallini dei colori del collare. */
const dyes = (now, colors = COLLARS, what = 'Collare', lock = () => 0) => `<div class="dye">${Object.entries(colors).map(([k, c]) => `<button data-c="${k}" style="--c:${c}" aria-label="${what} ${k}${lock(k) ? ', al negozietto' : ''}" aria-disabled="${!!lock(k)}" aria-pressed="${k === now}">${lock(k) ? ICON.lucchetto : ''}</button>`).join('')}</div>`;

/** Libera la memoria della scena che si lascia. */
const drop = (scene) => scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isLight && o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } });

const today = () => { const now = Date.now(); return Math.floor((now - new Date().getTimezoneOffset() * 6e4) / 864e5); };
/** I cuccioli che oggi si possono adottare: solo razze che non hai ancora. */
const litter = (care) => pupsOf(today(), care.level, [care, ...care.pension].map((d) => d.breed));
/** Il canile: una casetta per ogni cucciolo da adottare. */
function openKennel(care, xp = 0) {
  const list = care ? litter(care) : pupsOf(today(), levelOf(xp)), scene = makeKennel(list.length);
  const pups = list.map((b, i) => { const d = new Dog(b.breed, 0); d.root.position.set(i * PEN, 0, 0.1); d.root.rotation.y = 0.15; d.next = i % 3; scene.add(d.root); return d; });
  let at = 0, down = null;
  const look = new THREE.Vector3();
  $('home').hidden = true; $('kennel').hidden = false; closeModal();
  $('ktitle').textContent = care ? 'Canile' : 'Scegli il tuo cane'; $('ktitle').classList.toggle('small', !!care); $('ktitle').classList.toggle('pickone', !care);
  $('klead').textContent = !care ? 'Guardali con le frecce, poi porta a casa quello che ti piace.' : 'Ogni giorno arrivano cuccioli nuovi.';
  $('khome').hidden = !care; $('khome').onclick = () => { play('tap'); travel('Si torna a casa', care.breed, () => { drop(scene); openHome(care, false, 'Eccovi a casa!'); }); };
  $('dots').innerHTML = list.map(() => '<i></i>').join('');
  const show = (i) => {
    at = (i + list.length) % list.length; const b = list[at];
    $('kname').textContent = b.name; $('adopt').textContent = care ? 'Adottalo' : 'Portalo a casa';
    $('ktext').textContent = `${TRAITS[b.breed].breed}. ${TRAITS[b.breed].name}: ${TRAITS[b.breed].does[0].toLowerCase()}${TRAITS[b.breed].does.slice(1)}`;
    [...$('dots').children].forEach((d, j) => d.classList.toggle('on', j === at));
    pups[at].hop = 1.2; play('tap');
  };
  $('prev').onclick = () => show(at - 1); $('next').onclick = () => show(at + 1);
  const home = (next, first) => { if (!care && keep.get()) next.home.finta = true; closeModal(); $('kennel').hidden = true; drop(scene); openHome(care ? swap(care, next, Date.now()) : next, first); };
  $('adopt').onclick = () => {
    const b = list[at], pup = pups[at];
    play('bark', 1.5); let collar = 'rosso';
    const c = modal('<h2>Come lo chiami?</h2><input id="newname" maxlength="14" autocomplete="off" aria-label="Nome del cane"><p>Scegli il collare</p>' + dyes(collar) + '<p class="stay"></p><button class="main">Andiamo a casa</button><button class="pill">Ci penso ancora</button>', true);
    const input = c.querySelector('input'), ok = c.querySelector('.main'), no = c.querySelector('.pill'); $('kennel').hidden = true;
    if (care) c.querySelector('.stay').textContent = `${care.name} resta tra i tuoi cani: puoi riportarlo a casa quando vuoi.`; else c.querySelector('.stay').remove();
    for (const q of c.querySelectorAll('[data-c]')) q.onclick = () => { collar = q.dataset.c; pup.wear({ collar }); play('tap'); for (const o of c.querySelectorAll('[data-c]')) o.setAttribute('aria-pressed', o === q); };
    input.value = b.name;
    ok.onclick = () => home(Care.adopt(b.breed, input.value, Date.now(), xp, { collar }), true);
    input.onkeydown = (e) => { if (e.key === 'Enter') ok.click(); }; no.onclick = () => { closeModal(); $('kennel').hidden = false; };
  };
  view = {
    drop: () => drop(scene),
    down: (e) => { down = e.clientX; }, move() {},
    up: (e) => { if (down !== null && Math.abs(e.clientX - down) > 40) show(at + (e.clientX < down ? 1 : -1)); down = null; },
    frame(dt) {
      const x = at * PEN;
      aim(new THREE.Vector3(x, 0.85, 3), new THREE.Vector3(x, $('modal').hidden ? 0.3 : -0.1, 0), $('modal').hidden ? 36 : 28, dt, 4); look.copy(camera.position);
      pups.forEach((d, i) => {
        const near = i === at; d.look = near ? look : null; d.joy = near ? 1 : 0.35; d.pant = near ? 1 : 0;
        if ((d.next -= dt) < 0) { d.next = 2 + Math.random() * 3; d.pose = near ? ['stand', 'sit', 'paw', 'bow'][Math.random() * 4 | 0] : ['sit', 'lie', 'sleep', 'stand'][Math.random() * 4 | 0]; d.tilt = (Math.random() - 0.5) * 0.6; }
        if (d.hop > 0) { d.hop -= dt; d.pose = 'stand'; d.next = 1; d.root.position.y = Math.abs(Math.sin(d.hop * 7.85)) * 0.09; } else d.root.position.y = 0;
        d.blob.position.y = 0.008 - d.root.position.y / d.size;
        if ((d.root.visible = Math.abs(i * PEN - camera.position.x) < 1.9)) d.update(dt); // chi è fuori dallo schermo non si disegna
      });
      renderer.render(scene, camera);
    },
    back() { if (!$('modal').hidden) { closeModal(); $('kennel').hidden = false; return true; } if (care) { $('khome').onclick(); return true; } return false; },
  };
  aim(new THREE.Vector3(0, 0.85, 3), new THREE.Vector3(0, 0.3, 0), 36, 0); show(0);
}

// ——— cameretta ———
const TOOLS = [['pappa', 'Pappa', 'fame'], ['gioca', 'Gioca', 'gioco'], ['coccole', 'Coccole', 'coccole'], ['pulisci', 'Pulisci', 'pulito']];
const VOICE = { corgi: 1.08, beagle: 1, golden: 0.86, husky: 0.92, bassotto: 1.14, labrador: 0.84, shiba: 1.1, dalmata: 0.95, carlino: 1.02, border: 1, barboncino: 1.2, pastore: 0.8, chihuahua: 1.5, bulldog: 0.88, samoiedo: 0.92, sanbernardo: 0.66 };
/** Icona di un piatto pronto. */
/** Le foto dei tuoi piatti, una per ricetta. */
let album = {};
const plateIcon = (k) => { const r = RECIPES[k]; if (album[k]) return `<img class="snap" src="${album[k]}" alt="">`; return k === 'crocchette' ? ICON.crocchette : dishIcon(dishOf(k).broth, r ? r.sets[0].map((f) => FOODS[f].color) : ['#6d6a3f', '#8f8a58']); };
const dayNow = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const purse = (care) => `<span class="purse">${ICON.moneta}${Math.floor(care.home.coins)}</span>`;
/** Il disegno del segno di un comando. */
const sign = (k) => { const p = SIGNS[k], [a, b] = p.slice(-2), t = Math.atan2(b[1] - a[1], b[0] - a[0]), tip = [2.55, -2.55].map((q) => `M${b[0]} ${b[1]}L${(b[0] + Math.cos(t + q) * 0.27).toFixed(3)} ${(b[1] + Math.sin(t + q) * 0.27).toFixed(3)}`).join(''); return [`M${p.map((q) => q.map((v) => +v.toFixed(3)).join(' ')).join('L')}`, tip]; };
const signIcon = (k) => { const [d, tip] = sign(k); return `<svg viewBox="-0.1 -0.1 1.2 1.2"><path class="sign" d="${d}${tip}"/></svg>`; };


// ——— negozietto ———
const DROP = 'M16 2.5C22 10.500 26 16 26 21.200a10 10 0 0 1-20 0C6 16 10 10.500 16 2.500z';
const LINES = {
  manzo: 'Carne tenera, è arrivata stamattina.', pollo: 'Pollo bello fresco. Le ossa non le mettiamo, mi raccomando!', salmone: 'Un salmone così non lo trovi tutti i giorni.', uovo: 'Uova del pollaio qui dietro.', riso: 'Il riso sta bene un po\' con tutto.',
  patata: 'Patate buone. Vanno sempre cotte, eh!', carota: 'Carote croccanti, dolcissime.', piselli: 'Piselli ancora nel baccello.', zucca: 'Con la zucca viene una crema favolosa.', mela: 'Mele dolci. Hai mai provato a farci un dolcetto?',
};
const any = (list) => list[Math.random() * list.length | 0];

/** Mentre si va da un posto all'altro: `go` prepara il posto nuovo dietro la schermata. */
function travel(text, breed, go) {
  const e = $('going'); if (!e.hidden) return; $('gotext').textContent = text; $('godog').src = PORTRAITS[breed]; e.classList.remove('bye'); e.hidden = false;
  setTimeout(() => { closeModal(); go(); }, 420); setTimeout(() => { e.classList.add('bye'); }, 2100); setTimeout(() => { e.hidden = true; }, 2450);
}

function openMarket(care) {
  const s = care.shop(dayNow()), dog = new Dog(care.breed, care.stage, care.coat), shop = makeMarket(s, (id) => care.owns(id), dog), ray = new THREE.Raycaster(), eye = new THREE.Vector3(0, 1.5, 2.95), clerk = new THREE.Vector3(0, 1.5, -0.7);
  dog.wear(care.outfit); dog.root.rotation.y = 0.3; dog.pose = 'sit'; for (let i = 0; i < 40; i++) dog.update(0.04);
  // Un cane grande si sdraia, così non copre le cassette
  const tall = dog.headAt().y + 0.12, rest = tall > 0.62 ? 'lie' : 'sit'; dog.pose = rest; if (rest === 'lie') { dog.root.rotation.y = 0.75; for (let i = 0; i < 60; i++) dog.update(0.04); }
  const dz = Math.max(0.86, Math.min(1.12, 2.95 - (1.5 - dog.headAt().y - 0.1) / 0.43)), dx = -0.172 * (2.95 - dz); dog.root.position.set(dx, 0, dz);
  dog.dirtU.value = Math.max(0, (68 - care.needs.pulito) / 68);
  let picked = null, text = '', shown = 0, blip = 0, next = 3, cheer = 0, leaving = false; const save = () => { care.last = Date.now(); store.save(care); };
  const tell = (t) => { text = t; shown = 0; }, priceOf = (id) => (FOODS[id] || GOODS[id]).price, nameOf = (id) => (FOODS[id] || GOODS[id]).name, wearable = (id) => id && /^(head|neck):/.test(id);
  const poor = (id) => { const n = Math.ceil(priceOf(id) - care.home.coins); return n > 0 ? `${n === 1 ? 'Ti manca una moneta' : `Ti mancano ${n} monete`}. ${FOODS[id] ? 'Fai due coccole e torna!' : 'Se vuoi, fino a stasera resta qui.'}` : ''; };
  const pitch = () => [1.8, 1.25, 0.88][care.stage] * VOICE[care.breed];
  $('home').hidden = $('kennel').hidden = true; $('shop').hidden = false;

  function draw() {
    $('spurse').innerHTML = purse(care); const id = picked && picked.id;
    $('sname').textContent = id ? nameOf(id) : 'Commesso';
    $('sbuttons').innerHTML = id ? `<button class="main">Lo prendo ${ICON.moneta}${priceOf(id)}</button><button class="pill">No, grazie</button>` : '<button class="pill">Che cosa mi consigli?</button>';
    const [a, b] = $('sbuttons').children; if (!id) { a.onclick = advise; return; } a.disabled = care.home.coins < priceOf(id); a.onclick = buy; b.onclick = () => { play('tap'); pick(null); tell(any(['Fai con calma.', 'Guarda pure!', 'Come vuoi tu.'])); };
  }
  const tags = {}; $('stags').innerHTML = '';
  for (const id in shop.things) { const e = tags[id] = document.createElement('button'); e.setAttribute('aria-label', `${nameOf(id)}, ${priceOf(id)} monete`); e.onclick = () => pick(shop.things[id]); $('stags').append(e); }
  const label = () => { for (const id in tags) { const t = shop.things[id], out = !t || (t.food && !s.left[id]); if (out && !t) { tags[id].remove(); delete tags[id]; continue; } tags[id].innerHTML = out ? 'Finito' : `${ICON.moneta}${priceOf(id)}`; tags[id].disabled = out; } };
  function pick(t) {
    if (leaving || (t && t.food && !s.left[t.id])) return; if (t === picked) t = null; const was = picked && picked.id; picked = t; if (t) play('tap');
    if (wearable(was) || (t && wearable(t.id))) { const [slot, k] = t && wearable(t.id) ? t.id.split(':') : []; dog.wear(slot ? { ...care.outfit, [slot]: k } : care.outfit); if (slot) { dog.joy = 1; cheer = 1.2; } }
    if (t) { const id = t.id, [kind] = id.split(':'), no = poor(id); tell((FOODS[id] ? LINES[id] : wearable(id) ? any([`Guarda come sta bene a ${care.name}!`, `Fatto apposta per ${care.name}!`, `Ma che eleganza, ${care.name}!`]) : kind === 'color' ? 'Con questo ci dipingi la cuccia, la ciotola e anche le pareti di casa.' : kind === 'toy' ? `${care.name} lo sta già guardando...` : kind === 'towel' ? 'Senti che morbido! È di spugna, per dopo il bagnetto.' : kind === 'sponge' ? `Fa una schiuma... ${care.name} non scapperà più dalla vasca!` : ABOUT[id] || (kind === 'floor' ? 'Legno buono: ci scivola che è un piacere.' : 'Morbidissima, ci si dorme da re.')) + (no ? ` ${no}` : '')); }
    draw();
  }
  function buy() {
    const t = picked, id = t.id; if (!care.buy(id)) { play('tap'); tell(poor(id) || 'Ne hai già il frigo pieno! Prima cucina qualcosa.'); draw(); return; }
    picked = null; play('coin'); setTimeout(() => play('bounce'), 560); shop.clerk.nod();
    if (wearable(id)) { const [slot, k] = id.split(':'); care.outfit = { ...care.outfit, [slot]: k }; delete shop.things[id]; t.item.visible = false; cheer = 1.5; dog.joy = 1; tell(`Glielo lascio addosso! ${care.name} sta benissimo.`); play('bark', pitch()); dog.yap = 0.4; }
    else { shop.take(t); tell(FOODS[id] ? any(['Ecco a te!', 'Ottima scelta.', 'Te lo metto nella borsa.', 'Buona cucina!']) : id.startsWith('toy:') ? `Te lo porto a casa io: è nella scatola dei giochi. ${care.name} impazzirà!` : id.startsWith('towel:') || id.startsWith('sponge:') ? 'Te lo porto a casa io: lo scegli quando fai il bagnetto.' : id === 'yard:casetta' ? `Te la monto io in giardino! ${care.name} la prova appena uscite.` : id.startsWith('decor:') ? 'Te lo monto io in soggiorno! Per spostarlo: menu, poi «Decora la casa».' : id.startsWith('floor:') ? 'Affare fatto! Lo scegli dal menu, in «Decora la casa».' : id === 'up:porticina' ? (care.stage === 2 ? `Te la monto io alla porta del giardino. Poi insegna a ${care.name} come si usa!` : `Te la monto io. ${care.name} imparerà a usarla da adulto.`) : id.startsWith('up:') ? 'Te lo monto io in soggiorno, vicino alle ciotole.' : 'Te lo porto a casa io. Lo trovi toccando due volte la cuccia o la ciotola.'); }
    save(); label(); draw();
  }
  let told = 0;
  function advise() {
    play('tap'); shop.clerk.nod(); const [a, b] = s.food.map((k) => FOODS[k].name.toLowerCase()), love = RECIPES[care.trait.loves].sets[0];
    tell([`Oggi prenderei ${a} e ${b}: insieme stanno proprio bene.`, care.loved ? `${care.name} ha già il suo piatto preferito, vero? Ogni tanto faglielo!` : `Ho sentito dire che a quelli come ${care.name} piace un piatto con dentro ${FOODS[love[0]].name.toLowerCase()}. E che cos'altro? Mistero.`, 'Domani mi arriva altra roba. Passa a trovarmi!'][told++ % 3]);
  }
  function home() { if (leaving) return; leaving = true; play('tap'); save(); travel('Si torna a casa', care.breed, () => { $('shop').hidden = true; drop(shop.scene); openHome(care, false, 'Eccovi a casa!'); }); }
  $('shome').onclick = home;
  view = {
    down(e) {
      ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); const hit = new THREE.Vector3(); let best = null, near = 99;
      for (const id in shop.things) { const t = shop.things[id]; if (ray.ray.intersectBox(t.box, hit) && hit.distanceTo(camera.position) < near) { near = hit.distanceTo(camera.position); best = t; } }
      if (ray.ray.intersectBox(new THREE.Box3().setFromObject(dog.root), hit) && hit.distanceTo(camera.position) < near) { play('yip', pitch()); dog.yap = 0.2; cheer = 0.8; dog.joy = 1; const [x, y] = onScreen(dog.headAt()); float('heart', x, y - 30); return; }
      if (best) pick(best); else if (ray.ray.intersectBox(new THREE.Box3(new THREE.Vector3(-0.35, 0.95, -0.95), new THREE.Vector3(0.35, 1.52, -0.5)), hit) && !picked) advise();
    },
    move() {}, up() {},
    frame(dt) {
      const wear = picked && wearable(picked.id); aim(wear ? new THREE.Vector3(dx + 0.2, 1.45, dz + 1.1 + tall * 1.7) : eye, wear ? new THREE.Vector3(dx + 0.1, tall * 0.55, dz - 0.3) : new THREE.Vector3(0, 0.52, 0), wear ? 27 : 33, dt, 3.5, 80);
      if (shown < text.length) { const was = Math.floor(shown); shown = Math.min(text.length, shown + dt * 38); if ((blip -= dt) < 0 && Math.floor(shown) > was) { blip = 0.085; if ($('going').hidden) play('talk'); } $('stext').innerHTML = ''; $('stext').append(text.slice(0, shown)); const rest = document.createElement('span'); rest.textContent = text.slice(shown); $('stext').append(rest); }
      shop.clerk.update(dt, shown < text.length, picked && picked.tag); shop.update(dt, picked);
      if ((next -= dt) < 0) { next = 2.5 + Math.random() * 3; dog.tilt = (Math.random() - 0.5) * 0.6; dog.watch = any([0, 0, 1]); }
      dog.look = picked && !wear ? picked.tag : wear || dog.watch ? camera.position : clerk; dog.pant = dog.joy > 0.5 ? 1 : 0; cheer = Math.max(0, cheer - dt); if (!cheer) dog.joy += (0.45 - dog.joy) * Math.min(1, dt); dog.pose = wear || (cheer && rest === 'sit') ? 'stand' : rest; dog.root.position.y = cheer && (wear || rest === 'sit') ? Math.abs(Math.sin(cheer * 7.85)) * 0.06 : 0; dog.update(dt);
      for (const id in tags) { const t = shop.things[id]; if (!t) continue; const [x, y] = onScreen(t.tag); tags[id].style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; tags[id].style.opacity = wear ? 0 : 1; }
      renderer.render(shop.scene, camera);
    },
    save, back() { if (picked) pick(null); else home(); return true; },
  };
  aim(eye, new THREE.Vector3(0, 0.52, 0), 33, 0); label(); draw(); tell('');
  setTimeout(() => { if (leaving) return; shop.clerk.wave(); tell(care.home.met ? any([`Ciao! E ciao anche a te, ${care.name}!`, `Rieccovi! ${care.name} sta sempre meglio.`, 'Buongiorno! Oggi ho roba buonissima.']) : `Ciao, benvenuti! E tu devi essere ${care.name}. Toccate quello che vi piace.`); care.home.met = 1; }, 1750);
  if (window.__test) Object.assign(window.__test, { shop, camera, care, pick: (id) => pick(shop.things[id]) });
}

// ——— passeggiata ———
let oddOne = 0;
/** Fotografa un tesoro: si disegna una volta sola. */
const shots = {};
/** Tante foto in una volta: la tela si ridimensiona una volta sola, così non scatta. */
let studio = false;
function shoot(ids) { const list = ids.filter((id) => !shots[id]); if (!list.length) return; const pr = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(220, 220, false); studio = true; for (const id of list) shot(id); studio = false; renderer.setPixelRatio(pr); resize(); }
function shot(id) {
  if (shots[id]) return shots[id]; if (!studio) { shoot([id]); return shots[id]; } const s = new THREE.Scene(); s.background = new THREE.Color('#f4e8d3'); const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 5), linen = id.includes(':'), g = id === 'yard:casetta' ? makeHouse() : id.startsWith('decor:') ? makeDecor(id.slice(6), {}, id === 'decor:lucine' ? 0.6 : 1) : id.startsWith('toy:') ? makeToy(id.slice(4)) : linen ? (id.startsWith('towel') ? foldedTowel(id.slice(6)) : makeSponge(id.slice(7)).root) : makeFind(id), sun = new THREE.DirectionalLight('#fff', 2.6); sun.position.set(-1, 2, 3); s.add(g, sun, new THREE.HemisphereLight('#fff', '#d8b48c', 2)); g.rotation.set(id === 'dentiera' ? 0.35 : 0.1, id === 'dentiera' ? 0 : -0.35, 0); cam.position.set(0, 0.03, 0.78); cam.lookAt(0, 0.01, 0); if (/^(toy|decor|yard):/.test(id)) { const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), k = 0.27 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y); g.scale.setScalar(k); g.rotation.set(id === 'toy:frisbee' || id === 'decor:tappeto' ? 0.9 : id.startsWith('decor') ? 0.12 : 0.25, id === 'toy:papera' || id === 'toy:riccio' ? -0.7 : -0.25, 0); g.position.copy(c).multiplyScalar(-k); } else if (linen) { const t = id.startsWith('towel'); g.rotation.set(t ? 0.75 : 0, t ? -0.4 : -0.3, 0); g.scale.setScalar(t ? 1.3 : 1.45); g.position.y = t ? -0.03 : 0.01; }
  renderer.render(s, cam); shots[id] = canvas.toDataURL(); drop(s); return shots[id];
}
function openFinds(care) {
  play('tap'); const list = Object.keys(FINDS), n = care.home.finds; shoot(list.filter((k) => n[k]));
  const c = modal(`<h2>I tesori</h2><p>Li trova annusando durante la passeggiata.</p><div class="finds">${list.map((k) => `<div class="${n[k] ? '' : 'shut'}">${n[k] ? `<img alt="" src="${shot(k)}">` : `<span>${ICON.boh}</span>`}${n[k] ? FINDS[k].name + (n[k] > 1 ? ` (${n[k]})` : '') : '???'}</div>`).join('')}</div><button class="main">Chiudi</button>`); c.querySelector('.main').onclick = closeModal;
}
function openWalk(care) {
  let leaving = false, sayT = 0, learnt = '', view0 = 0; const el = $('walk'), pitch = (stage, breed) => [1.8, 1.25, 0.88][stage] * VOICE[breed], save = () => { care.last = Date.now(); store.save(care); };
  const tell = (t) => { const e = $('wsay'); e.textContent = t; e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('on'), 4400); };
  const above = (p, dy) => { const [x, y] = onScreen(p); return [x, y + dy]; };
  const io = {
    say: tell, deck, changed() { save(); const st = starsOf(care.xp), more = st - starsSeen; starsSeen = st; if (more > 0) flyStars(more, () => above(walk.dog.headAt(), -20), $('wfar')); },
    hearts: (n) => { for (let i = 0; i < n; i++) setTimeout(() => { const [x, y] = above(walk.dog.headAt(), -20); float('heart', x + (Math.random() - 0.5) * 60, y); play('heart'); }, i * 140); },
    sound: (n) => { if (['bark', 'yip', 'wuf'].includes(n)) walk.dog.yap = n === 'bark' ? 0.4 : 0.16; play(n, pitch(care.stage, care.breed)); },
    their: (n) => { const q = walk.rival; if (!q) return; q.dog.yap = n === 'bark' ? 0.4 : 0.16; play(n, pitch(care.stage === 0 ? 1 : 2, q.breed)); },
    grr: (d) => { const [x, y] = above(d.headAt(), -34); float('grr', Math.max(50, Math.min(innerWidth - 60, x)), y, any(['Grrr!', 'Bau!', 'Uff!'])); },
    huh: () => { const [x, y] = above(walk.dog.headAt(), -50); float('huh', Math.min(innerWidth - 60, x + 30), y, '?'); },
    ring: (p, v) => { const e = $('wring'); if (!p) { e.setAttribute('hidden', ''); return; } e.removeAttribute('hidden'); e.style.setProperty('--v', v); const [x, y] = onScreen(p); e.style.transform = `translate(${Math.max(8, Math.min(innerWidth - 70, x - 31))}px,${y - 31}px)`; },
    found(id, fresh) {
      play('coin'); const c = modal(`<h2>${FINDS[id].name}</h2><img class="find" alt="" src="${shot(id)}"><p>${FINDS[id].text}</p><p><b>${fresh ? 'Nuovo tesoro! ' : ''}+${FINDS[id].coins} monete</b></p><button class="main">Grazie!</button>`); c.querySelector('.main').onclick = () => { closeModal(); walk.answer = 'ok'; };
    },
    meet(name, breed) {
      const c = modal(`<h2></h2><p></p><button class="main">Accetta la sfida!</button><button class="pill">Annusatevi e basta</button>`); c.querySelector('h2').textContent = name; c.querySelector('p').textContent = any([`${breed}. Batte la zampa a terra: è una sfida di ballo.`, `${breed}. Fissa ${care.name} e accende una radio con la zampa.`, `${breed}. Dice che questo marciapiede è suo. Si decide ballando.`]);
      const go = (a) => () => { closeModal(); walk.answer = a; }; c.querySelector('.main').onclick = go('ballo'); c.querySelector('.pill').onclick = go('ciao');
    },
    versus(name, breed) { loadDeck(); const e = $('versus'), [a, z] = e.querySelectorAll('div'); a.querySelector('img').src = PORTRAITS[care.breed]; z.querySelector('img').src = PORTRAITS[breed]; a.querySelector('b').textContent = care.name; z.querySelector('b').textContent = name; e.hidden = false; el.dataset.turn = ''; play('versus'); setTimeout(() => { e.hidden = true; }, 2250); },
    battle(b, name) { el.classList.add('dancing'); $('dance').hidden = false; const [a, z] = el.querySelectorAll('.vs b'); a.textContent = care.name; z.textContent = name; learnt = ''; },
    stage(b, w, s) {
      [$('dmine'), $('dhis')].forEach((e, i) => { e.style.setProperty('--v', Math.round(s.hp[i])); e.classList.toggle('low', s.hp[i] < 30); }); const his = w.turn === 'lui', ours = w.turn === 'noi', whose = w.to === 'noi' || w.to === 'super' ? 'ours' : w.to === 'lui' ? 'his' : ''; if (el.dataset.turn !== whose) el.dataset.turn = whose;
      const combo = b.combo > 3 && !s.end ? `Combo ${b.combo}` : ''; if ($('dcombo').textContent !== combo) { $('dcombo').textContent = combo; $('dcombo').classList.remove('pop'); void $('dcombo').offsetWidth; $('dcombo').classList.add('pop'); }
      const text = !s.end ? (w.r || w.u > 0.6 || w.turn === 'via' ? '' : w.turn === 'lui' ? `Guarda ${s.name}` : w.turn === 'cambio' ? 'Tocca a te!' : '') : b.won ? learnt || 'Avete vinto!' : `Ha vinto ${s.name}!`, title = $('dturn'); if (title.textContent !== text) { title.textContent = text; title.classList.remove('pop'); void title.offsetWidth; title.classList.add('pop'); }
      $('dlane').style.visibility = w.turn === 'super' || w.turn === 'sua' || w.turn === 'fine' ? 'hidden' : ''; lane(b, s);
    },
    learned(id) { learnt = `Nuova mossa: ${SPECIALS[id].name}!`; },
    super(id) { const e = $('burst'); e.querySelector('b').textContent = `${ALL[id].name}!`; e.hidden = false; setTimeout(() => { e.hidden = true; }, 2300); },
    hit({ how }, x) { const [px, y] = onScreen(new THREE.Vector3(x, 0.95, walk.show.z)); document.querySelectorAll('.bam').forEach((o) => { if (Math.sign(o.side) === Math.sign(x)) o.remove(); }); const e = document.createElement('div'); e.side = x; e.className = 'bam'; e.style.left = `${Math.max(80, px)}px`; e.style.top = `${y}px`; e.style.setProperty('--c', { perfetto: '#ffe27a', bene: '#bfe8c4', sbagliato: '#ffb3a3', perso: '#ffb3a3' }[how]); e.textContent = { perfetto: any(['Wow!', 'Perfetto!', 'Bam!', 'Che mossa!']), bene: 'Bene!', sbagliato: 'Ops!', perso: 'Mancata!' }[how]; $('fx').append(e); setTimeout(() => e.remove(), 850); },
    result(b, name, prize) {
      const c = modal(`<h2>${b.won ? 'Che ballerino!' : 'Per un pelo!'}</h2><p></p>${b.won ? '<p><b>+12 monete</b></p>' : ''}${prize.learned ? `<div class="gift"><div>${b.tricks.includes(prize.learned) ? `${care.name} ha rubato la mossa a ${name}` : `${care.name} ha imparato una mossa`}: ${SPECIALS[prize.learned].name}!</div></div><p>Da ora è la sua super mossa. Per cambiarla: Gioca, poi Mosse.</p>` : prize.points ? `<div class="coach"><b>Prossima mossa speciale</b><i style="--v:${care.groove / care.nextMove * 100}"></i><p>+${prize.points} ${prize.points === 1 ? 'punto' : 'punti'}${prize.points < 3 ? '. Con una super mossa e tanta energia ne prendi di più' : ': balli perfetti'}.</p></div>` : ''}<button class="main">Andiamo</button>`); c.querySelector('p').textContent = b.won ? any([`${name} si inchina e promette vendetta.`, `${name} dice che il pavimento era scivoloso.`, `${name} vuole l'autografo di ${care.name}.`]) : any([`${name} se ne va senza voltarsi. Che stile.`, `${care.name} dice che la musica era troppo alta.`]);
      c.querySelector('.main').onclick = () => { closeModal(); el.classList.remove('dancing'); $('dance').hidden = true; walk.endDance(); save(); };
    },
  };
  /** Le frecce che scorrono verso il quadrato: spuntano sfumate da destra e vanno premute quando ci arrivano sopra. Prima quelle di lui, poi le nostre. */
  const notes = {}, lane = (b, s) => {
    const box = $('dlane'), now = s.t / BEAT, W = box.clientWidth, x0 = 46, step = Math.min(98, (W - x0) / 3.1), seen = new Set(), pulse = 1 - (((now % 1) + 1) % 1); box.firstElementChild.style.scale = 1 + pulse * pulse * 0.1;
    for (const g of b.segs) if (g.turn === 'lui' || g.turn === 'noi') b.times[g.r].forEach((q, i) => {
      const id = `${g.turn}${g.r}.${i}`, d = g.from + q - now, how = g.turn === 'noi' ? b.done[`${g.r}.${i}`] : d <= 0 ? 'fatta' : ''; let n = notes[id]; if (d > 3.6 || d < -1.6) return; seen.add(id);
      if (!n) { const e = document.createElement('span'); e.className = 'nota'; box.append(e); n = notes[id] = { e, how: '', at: 0, x: 0, face: '' }; } const k = b.rounds[g.r][i], face = g.turn === 'noi' && b.hidden(g.r) && !how ? '?' : k; if (n.face !== face) { n.face = face; n.e.innerHTML = face === '?' ? '<b>?</b>' : ICON.su; n.e.dataset.m = face; }
      if (how && !n.how) { n.how = how; n.at = now; n.e.classList.add(how); if (how !== 'perso' && how !== 'sbagliato') { const c = box.firstElementChild; c.className = ''; void c.offsetWidth; c.className = how; } } const good = how && how !== 'perso' && how !== 'sbagliato', t = n.how ? (now - n.at) / 0.55 : 0; if (!good) n.x = d * step; else n.x *= 0.6;
      n.e.style.transform = `translate(${x0 + n.x}px, ${how === 'sbagliato' ? t * t * 46 : 0}px) scale(${good ? 1 + t * 0.7 : q % 1 ? 0.84 : 1})`; n.e.style.opacity = how ? Math.max(0, 1 - t) : Math.max(0, Math.min(1, (3.25 - d) / 0.9)) * (d < 0 ? Math.max(0, 1 + d * 1.2) : 1); n.e.style.zIndex = 20 - Math.round(d * 4);
    });
    for (const id in notes) if (!seen.has(id)) { notes[id].e.remove(); delete notes[id]; }
  };
  let starsSeen = starsOf(care.xp); $('wfar').innerHTML = `${ICON.stella}<b></b>`;
  const walk = new Walk(care, io, hourNow()); care.outing = 0; el.hidden = false; $('home').hidden = $('kennel').hidden = $('shop').hidden = true; $('wsay').classList.remove('on'); el.classList.remove('dancing'); $('dance').hidden = true; io.ring(null);
  $('wbravo').onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); unlock(); praise(); }; $('versus').hidden = $('burst').hidden = true;
  // Il guinzaglio: si trascina da qualunque punto dello schermo, e se lo lasci torna a riposo
  let pull = null, roll = 0, gx = 0, gy = 0, hx = innerWidth * 0.7, hy = innerHeight * 0.8; const ray = new THREE.Raycaster(), taps = {}, spot = new THREE.Vector3();
  const praise = () => { const ok = walk.good, [x, y] = above(walk.dog.headAt(), -70); if (walk.show || walk.lock) return; walk.bravo(); if (ok || walk.cheer) walk.dog.smile = 1.3; if (walk.cheer) float('good', Math.max(20, Math.min(innerWidth - 110, x - 40)), y, 'Bravo!'); else if (ok) float('good', x - 40, y, 'Bravo!'); };
  $('dpads').innerHTML = ['giro', 'giu', 'su', 'salto'].map((k) => `<button data-m="${k}" aria-label="${MOVES[k]}"><span>${ICON.su}</span></button>`).join('');
  for (const b of $('dpads').children) b.onpointerdown = (e) => { e.preventDefault(); unlock(); walk.move(b.dataset.m); b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 120); };
  function home() {
    if (leaving || walk.show || walk.lock) return; play('tap'); const m = Math.round(walk.dist);
    const c = modal(`<h2>Bella passeggiata!</h2><div class="gift"><div>${m} metri insieme</div><div>${walk.sniffs} ${walk.sniffs === 1 ? 'cosa annusata' : 'cose annusate'}${walk.found.length ? `, ${walk.found.length} ${walk.found.length === 1 ? 'tesoro' : 'tesori'}` : ''}</div></div><div class="coach"><b>Al guinzaglio</b><i style="--v:${care.leash}"></i><p>${care.leash >= 100 ? 'Cammina accanto a te che è una meraviglia.' : care.leash > 50 ? 'Tira sempre meno: sta imparando.' : 'Quando tira fermati, e premialo appena si gira.'}</p></div><button class="main">A casa</button><button class="pill">Ancora un po'</button>`);
    c.querySelector('.pill').onclick = closeModal; c.querySelector('.main').onclick = () => { leaving = true; closeModal(); if (m >= 10) care.home.walks++; care.outing = 0; save(); travel('Si torna a casa', care.breed, () => { el.hidden = true; clearTimeout(sayT); drop(walk.scene); openHome(care, false, 'Eccovi a casa!'); }); };
  }
  $('whome').onclick = home; const eye = new THREE.Vector3(), at = new THREE.Vector3();
  const look = (dt) => { const z = walk.me.z, s = walk.show; if (s) { const k = s.zoom, q = s.shake * s.shake * 0.07; eye.set(0.35 * k * s.side + s.side * 0.07 + (Math.random() - 0.5) * q, 1.0 - 0.25 * k + (Math.random() - 0.5) * q, s.z + 3.1 - 0.75 * k); at.set(0.4 * k * s.side + s.side * 0.05, 0.62 - 0.02 * k, s.z); aim(eye, at, 36, dt, 7, 80); return; } const bob = Math.sin(walk.step) * 0.014; eye.set(0.03 + (walk.tug ? Math.sin(now * 13) * 0.008 : 0), 1.95 + bob, z + 1.1); at.set(-0.02, bob, z - 1.42); if (dt) { const m = walk.v * dt; eyeAt.z -= m; lookAt.z -= m; } aim(eye, at, 25 + 9 * Math.min(1, walk.dog.size), dt, 6, 74); };
  /** La maniglia insegue il dito con un po' di ritardo; senza dito sta a riposo in basso a destra. */
  const handle = (dt) => {
    const free = pull && $('modal').hidden && !walk.lock, u = Math.min(1, dt * 14); gx += ((free ? pull.gx : 0) - gx) * u; gy += ((free ? pull.gy : 0) - gy) * u; if (!pull && Math.abs(gy) < 0.02) gx = gy = 0; walk.hold(gx, gy);
    const X = pull ? pull.px : innerWidth * 0.7, Y = pull ? pull.py - 34 : innerHeight * 0.8, v = Math.min(1, dt * (pull ? 13 : 5)); hx += (X - hx) * v; hy += (Y - hy) * v; const wob = walk.tug ? Math.sin(now * 31) * 3 : 0;
    camera.updateMatrixWorld(); ray.setFromCamera(spot.set((hx + wob) / innerWidth * 2 - 1, 1 - (hy - walk.tug * 12) / innerHeight * 2, 0), camera); const deep = 0.95 + Math.max(0, 0.62 - hy / innerHeight) * 1.1; walk.hand.copy(ray.ray.origin).addScaledVector(ray.ray.direction, deep);
    // L'asola pende dalla parte opposta alla corda, girata verso di te
    const n = walk.rope.at[4], h = walk.handle; h.position.copy(walk.hand); h.quaternion.copy(camera.quaternion); spot.copy(n).sub(walk.hand).applyQuaternion(camera.quaternion.clone().invert()); const a = Math.atan2(spot.x, -spot.y); roll += Math.atan2(Math.sin(a - roll), Math.cos(a - roll)) * Math.min(1, dt * 8); h.rotateZ(roll);
  };
  /** Il dito è (quasi) sul cane? */
  const onDog = (x, y) => { const d = walk.dog, [ax, ay] = onScreen(d.headAt()), [bx, by] = onScreen(spot.copy(d.root.position).setY(d.R * d.size)), dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - dx * k, y - ay - dy * k) < 62 + 30 * d.size; };
  const clock = () => performance.now() / 1000, REACH = () => Math.max(70, innerHeight * 0.12);
  view = {
    down(e) { if (walk.show) return; taps[e.pointerId] = { x: e.clientX, y: e.clientY, t: clock() }; if (pull) return; pull = { id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, gx: 0, gy: 0, trail: [[clock(), e.clientY]] }; },
    move(e) {
      if (!pull || e.pointerId !== pull.id) return; const R = REACH(), y = e.clientY; pull.px = e.clientX; pull.py = y;
      // Il punto di partenza si trascina dietro al dito: così basta invertire per fermarsi, senza tornare fin lì
      if (pull.y - y > R) pull.y = y + R; else if (y - pull.y > R) pull.y = y - R; pull.gx = Math.max(-1, Math.min(1, (e.clientX - pull.x) / 90)); pull.gy = (pull.y - y) / R;
      const tr = pull.trail; t = clock(); tr.push([t, y]); while (tr[1][0] < t - 0.16) tr.shift(); const top = Math.min(...tr.map((q) => q[1])); if (y - top > R * 0.55) { pull.trail = [[t, y]]; walk.yank(); }
    },
    up(e) { const q = taps[e.pointerId]; delete taps[e.pointerId]; if (pull && e.pointerId === pull.id) pull = null; if (q && e.type !== 'pointercancel' && clock() - q.t < 0.3 && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 14 && onDog(e.clientX, e.clientY)) praise(); },
    frame(dt) {
      const open = !$('modal').hidden; handle(dt); walk.update(open && !walk.show && walk.name !== 'porta' && !walk.rival ? 0 : dt); if (!open) care.tick(dt * 0.4); look(dt); renderer.render(walk.scene, camera);
      const g = walk.good, b = $('wbravo'), al = $('walert'); b.hidden = !g; if (g) { const [x, y] = onScreen(walk.dog.headAt()); b.style.setProperty('--v', (g.t / g.all).toFixed(2)); b.style.left = `${Math.max(8, Math.min(innerWidth - 124, x - 58))}px`; b.style.top = `${Math.max(150, y - 128)}px`; } al.hidden = !walk.notice; if (walk.notice) { const [x, y] = onScreen(walk.dog.headAt()); al.style.transform = `translate(${Math.max(6, Math.min(innerWidth - 52, x - 23))}px,${y - 96 - Math.abs(Math.sin(walk.notice * 7)) * 9}px)`; }
      if ((view0 -= dt) < 0) { view0 = 0.3; $('wfar').lastElementChild.textContent = `${Math.round(walk.dist)} metri`; }
    },
    mood: () => (walk.show ? '' : 'fuori'), save, back() { if (walk.show || walk.lock) return true; if (!$('modal').hidden) closeModal(); else home(); return true; },
  };
  eyeAt.set(0, 1.95, 1.1); look(0);
  // Dietro alla schermata di partenza, un pezzo alla volta
  [300, 620, 940].forEach((ms) => setTimeout(() => { if (!leaving) walk.guests.push(walk.guest()); }, ms)); setTimeout(() => { if (!leaving && !walk.show && !walk.rival) walk.warm(() => renderer.render(walk.scene, camera)); }, 1300); if (!care.home.walks || !care.home.taught7) setTimeout(() => { care.home.taught7 = 1; tell('Appoggia il dito e portalo in avanti: si cammina. Se lo alzi ti fermi, con una strattonatina indietro torna da te.'); }, 1900);
  if (window.__test) Object.assign(window.__test, { solids, depth, walk, camera, care, onScreen, renderer, view: () => view });
}

/** La schermata iniziale: il nome del gioco davanti alla scena vera, che resta ferma ad aspettare. */
let atReady = null, byeTimer = 0;
let titleOn = !window.__test || !!window.__test.title, drawn2 = 0; const atStart = [];
const whenPlaying = (f) => { if (titleOn) atStart.push(f); else f(); };
function openTitle(enter) {
  const t = $('title'); clearTimeout(byeTimer); t.hidden = false; t.classList.remove('ready', 'bye'); t.classList.toggle('dritto', !!enter); document.body.classList.add('title'); atReady = enter ? () => $('tgo').onclick() : null;
  const real = keep.get(), top = slots.real(), test = slots.test(); $('tname').textContent = top ? '' : 'Il tuo primo cane ti aspetta'; $('tver').textContent = `Versione 1.${VERSION}`;
  $('tgo').hidden = !!top; $('slots').hidden = !top; $('tgo').textContent = 'Inizia';
  if (top) {
    const card = (q, head, sub, buttons) => `<div class="slot"><img alt="" src="${PORTRAITS[q.breed]}"><span><small>${head}</small><b></b><i>${sub}</i></span>${buttons}</div>`, about = (q) => { const c = new Care(JSON.parse(JSON.stringify(q))); return `${TRAITS[c.breed].breed}, livello ${c.level}`; };
    $('slots').innerHTML = card(top, 'La mia partita', about(top), '<button class="main" data-s="mia">Gioca</button>') + (test ? card(test, test.home.prova ? 'Tutto sbloccato' : 'Partita di prova', about(test), '<div class="row"><button class="pill" data-s="prova">Continua</button><button class="pill" data-s="zero">Da zero</button></div>') : `<div class="slot vuota"><em>${ICON.zampa}</em><span><small>Partita di prova</small><b></b><i>La tua resta al sicuro</i></span><button class="pill" data-s="zero">Comincia da zero</button></div>`);
    const [a, b] = $('slots').querySelectorAll('b'); a.textContent = top.name || 'Fido'; b.textContent = test ? test.name || 'Fido' : 'Tutto da capo';
    const fail = () => { modal('<h2>Non ci riesco</h2><p>Non trovo spazio per mettere al sicuro la partita, quindi non ho toccato niente.</p><button class="main">Va bene</button>').querySelector('.main').onclick = closeModal; }, go = () => $('tgo').onclick(), jump = (ok) => { if (ok) reopen(true); else fail(); };
    const act = { mia: () => (real ? jump(slots.toReal()) : go()), prova: () => (real ? go() : jump(slots.toTest())), zero: () => { if (!test) { jump(slots.anew()); return; } const c = modal('<h2>Ricominci da zero?</h2><p></p><div class="row"><button class="pill">No</button><button class="main">Da zero</button></div>'), [no, yes] = c.querySelectorAll('button'); c.querySelector('p').textContent = `${test.home.prova ? 'La copia con tutto sbloccato si chiude' : `${test.name || 'Il cane'} della partita di prova se ne va`} e si riparte dal primo cucciolo. ${top.name || 'Il tuo cane'} e la tua partita non si toccano.`; no.onclick = closeModal; yes.onclick = () => jump(slots.anew()); } };
    for (const q of $('slots').querySelectorAll('[data-s]')) q.onclick = () => { play('tap'); act[q.dataset.s](); };
  }
  $('tgo').onclick = () => { if (!titleOn) return; unlock(); play('tap'); titleOn = false; document.body.classList.remove('title'); t.classList.add('bye'); byeTimer = setTimeout(() => { t.hidden = true; }, 450); for (const f of atStart.splice(0)) f(); };
}
/** Si costruisce la partita salvata; `show`: davanti c'è la schermata iniziale, che con `enter` si toglie da sola. */
function begin() { const saved = store.load(); if (saved && BREEDS[saved.breed]) openHome(new Care(saved), false); else openKennel(null, (saved && saved.xp) || 0); }
function start(enter) { openTitle(enter); requestAnimationFrame(() => setTimeout(begin, 60)); }
/** Cambia partita senza ricaricare la pagina: su certi telefoni ricaricarla chiude l'app. */
function reopen(enter) {
  const old = view; for (const c of store.live) store.dead.add(c); store.live.clear(); view = { frame() {}, down() {}, move() {}, up() {}, back: () => true }; if (old && old.drop) old.drop();
  atStart.length = 0; fakeHour = null; drawn2 = 0; titleOn = true; closeModal(); $('fx').innerHTML = ''; start(enter);
}
function backToReal() { if (view && view.save) view.save(); if (slots.toReal()) reopen(true); }

function openHome(care, first, greet) { store.live.add(care);
  album = care.home.photos ??= {};
  const room = makeRoom(), dog = new Dog(care.breed, care.stage, care.coat); let level = care.level, starsSeen = starsOf(care.xp), cheerIn = 0; dog.wear(care.outfit);
  room.scene.add(dog.root); dog.root.position.set(-0.2, 0, 0.4); dog.root.rotation.y = 0.2;
  const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let tool = null, open = null, love = 0, close = false, pan = 0, panTo = 0, press = null, stroke = 0, back = 0, fun = 0, heartIn = 0, task = null, saveIn = 5, growing = false, uiIn = 0, lastBrush = 0, zone = null, pot = null, tap = null, hintAt = 0;
  // Tu puoi stare in una stanza e il cane in un'altra. `moving`: stai cambiando stanza.
  let here = 'sotto', moving = false, filling = 0, lesson = false, wash = null, wasBad = false, newborn = null; const rooms = {}, wild = []; let dirt = null, apple = null;
  // Decora la casa: colori e mobili di ogni stanza
  const decked = {};
  function paintRoom(k, r) {
    const L = (q) => care.home.look[q] || {}, q = L(k); (k === 'sotto' ? room : r).look(onWall(q.wall), q.floor || null, COLORS[q.tint], [onWall(L('camera').wall), onWall(L('bagno').wall)], COLORS[q.drape], COLORS[q.frame]);
    if (decked[k]) { decked[k].removeFromParent(); drop(decked[k]); } decked[k] = dressRoom(r.scene, k, care.home, care.breed);
  }
  const at = (k) => (rooms[k] ??= (() => { const r = k === 'corridoio' ? makeHall() : k === 'camera' ? makeBedroom() : k === 'bagno' ? makeBath(care.home.towel, care.home.sponge) : { scene: room.scene, light: (h, dt) => room.light(h, dt, brain.outside) }; paintRoom(k, r); const bit = Object.keys(BITTEN).find((id) => BITTEN[id].place === k); r.bite = bit && makeBite(r.scene, bit); if (bit) r.bite.set(care.home.broken[bit] || 0); for (const t of toyList()) if (t.where === k) r.scene.add(t.g); if (k === 'camera') layShoes(r); return r; })());
  const dropHome = () => { for (const k in rooms) drop(rooms[k].scene); }, sees = () => brain.room === here && !moving && dog.root.visible;
  const pitch = () => [1.8, 1.25, 0.88][care.stage] * VOICE[care.breed];
  // I giocattoli: ognuno è nella scatola ('box'), in mano tua ('hand') o in una stanza. `by`: l'ha portato in giro il cane.
  const T = {}, flying = [], toyList = () => Object.values(T), inHand = () => toyList().filter((t) => t.where === 'hand');
  /** I quattro giochi in vista: quelli scelti da te, poi i primi che ci sono. */
  const onTop = () => { const list = toyList().filter((t) => t.where === 'box').map((t) => t.id), pick = (care.home.top || []).filter((k) => list.includes(k)); return [...pick, ...list.filter((k) => !pick.includes(k))].slice(0, 4); };
  function tidyBox() { const top = onTop(); for (const t of toyList()) if (t.where === 'box') { const i = top.indexOf(t.id); t.g.visible = i >= 0; if (i >= 0) { t.g.position.set(...TOP4[i]); t.g.rotation.set(...POSE[t.id]); } } }
  function setToy(t, where, x, z) {
    t.where = where; t.g.visible = true; t.g.scale.setScalar(1); if (t.id === 'palla' && brain.ball) brain.ball = null;
    if (where === 'hand') { t.g.removeFromParent(); return; }
    if (where === 'box') { t.by = false; room.parts.crate.add(t.g); t.g.scale.setScalar(0.92); tidyBox(); return; }
    tidyBox(); if (rooms[where]) rooms[where].scene.add(t.g); if (x !== undefined) { t.g.position.set(x, TOYS[t.id].y, z); t.g.rotation.set(0, x * 7, 0); }
  }
  const save = () => { care.last = Date.now(); care.home.toys = {}; for (const t of toyList()) if (PLACES[t.where]) care.home.toys[t.id] = [t.where, +t.g.position.x.toFixed(2), +t.g.position.z.toFixed(2), t.by ? 1 : 0]; store.save(care); };
  const hearts = (n) => { for (let i = 0; i < n; i++) setTimeout(() => { if (!sees()) return; const [x, y] = onScreen(dog.headAt()); float('heart', x + (Math.random() - 0.5) * 60, y - 20); play('heart'); }, i * 140); };
  const wow = () => { if (!sees()) return; const h = dog.headAt(); h.y += dog.H * dog.size * 1.15; const [x, y] = onScreen(h); float('huh wow', x - 12, Math.max(56, y - 78), '!'); };
  const io = { wow, camera, care, room, say: (t) => { if (!pot) say(t); }, groove() { if (sees()) deck.taste(); }, hearts, tell: (t) => { if (sees() && !zone) say(t); }, far: (n) => { if (here === 'sotto' && !sees() && !zone && !moving) play(n, pitch()); }, sound: (n) => { if (!sees()) { if (n === 'rip') play(n); return; } if (n === 'bark' || n === 'yip' || n === 'wuf') dog.yap = n === 'bark' ? 0.4 : 0.16; play(n, pitch()); }, huh: () => { const [x, y] = onScreen(dog.headAt()); float('huh', Math.min(innerWidth - 60, x + 62), Math.max(130, y - 120), '?'); }, tuft: () => { if (!sees()) return; const [x, y] = onScreen(dog.root.position.clone().setY(0.35 * dog.size)); float('tuft', x + (Math.random() - 0.5) * 80, y - 20); }, zzz: (p) => { if (!sees()) return; const [x, y] = onScreen(p); float('z', x + 14, y - 20, 'z'); }, changed: () => { ui(); save(); }, night: () => isNight(Math.floor(hourNow()), care.stage) };
  const brain = new Brain(dog, io);
  Object.assign(io, {
    sees, moved: () => { const { scene } = at(brain.room); scene.add(dog.root); const id = brain.held && brain.held.userData.toy; if (id) { T[id].where = brain.room; scene.add(brain.held); } },
    toy: (id) => T[id], toysIn: (k) => toyList().filter((t) => !t.drag && !t.fly && (t.where === k || (k === 'sotto' && t.where === 'box'))),
    grab: (t, k = brain.room) => { const by = t.by || (t.where === 'box' && brain.name !== 'gioca'); setToy(t, k); t.by = by; at(k); }, wet: (k) => at(k).scene.add(room.puddle),
    toChew: (k) => { const l = Object.keys(BITTEN).filter((id) => !care.home.broken[id] && care.reach(BITTEN[id].place, k)); return l.includes('letto') && Math.random() < 0.65 ? 'letto' : l.at(-1) || null; },
    wild: () => wild[0], critter: (kind, x, z) => { if (wild.length) return false; const met = care.home.met ??= {}, new1 = !met[kind]; met[kind] = (met[kind] || 0) + 1; wild.push(spawn(room.scene, kind, x, z, () => {}, true)); io.sound('mouse'); if (sees() && (new1 || Math.random() < 0.4)) say(WORDS[kind][new1 ? 0 : 1]); if (new1) care.gain(6); return true; },
    dig: (x, z) => { (dirt ??= makeSplash(room.scene, ['#7a5236', '#8fc46f'])).burst(x, z, 7, 0.7); io.sound('brush'); }, drops: () => { if (!apple) { apple = new THREE.Mesh(new THREE.IcosahedronGeometry(0.055, 1), new THREE.MeshStandardMaterial({ color: '#e8674f', flatShading: true })); room.scene.add(apple); } apple.visible = true; apple.position.set(dog.mouth.getWorldPosition(new THREE.Vector3()).x + 0.12, 1.6, dog.root.position.z); apple.v = 0; apple.t = 0; },
    broke: (id) => { const adult = care.stage === 2, level = adult ? 2 : 1; care.ruin(id, level); at(BITTEN[id].place).bite.set(level); say(`${care.name} ha ${adult ? 'disfatto' : 'morsicato'} ${BITTEN[id].name}! ${adult ? 'Tocca l\'imbottitura per sistemare.' : 'Strofina l\'imbottitura con il dito per rimetterla dentro.'}`); io.changed(); },
    drop: () => { if (!sees()) return; const [x, y] = onScreen(dog.root.position.clone().setY(0.4 * dog.size)); float('goccia', x + (Math.random() - 0.5) * 130, y - 20 - Math.random() * 40); play('drops'); },
    /** Il piatto come l'hai impiattato; se è di prima di questa novità si impiatta da solo. */
    plate: (k) => (care.home.plates[k] ??= room.prep.plating.auto(k === 'poltiglia' ? ['mela', 'piselli'] : RECIPES[k].sets[0], k)),
    lesson: () => { lesson = false; care.nerve++; care.gain(20); leaveZone(); save(); play('grow'); say(care.nerve === 1 ? `Prima lezione fatta! ${care.name} è salito qualche scalino. Riprovate quando volete.` : `Quasi! La prossima volta ${care.name} arriva in cima.`); ui(); },
    brave: () => { lesson = false; care.stairs = true; care.gain(60); save(); play('grow'); for (let i = 0; i < 8; i++) setTimeout(() => { float('heart', innerWidth / 2 + (Math.random() - 0.5) * 160, innerHeight * 0.35); }, i * 90); say(`Ce l'ha fatta! ${care.name} non ha più paura delle scale.`); dog.root.visible = false; setTimeout(() => visit('corridoio', { dog: true, force: true, then: () => { brain.start('near', (function* () { dog.pose = 'sit'; dog.look = camera.position; dog.pant = 1; yield* brain.wait(6); })()); say(`Eccovi di sopra! Da ora ${care.name} gira per tutta la casa.`); } }), 1300); },
  });

  function ui() {
    $('name').textContent = care.name; $('age').textContent = care.info.name;
    const f = care.face; if ($('face').dataset.f !== String(f)) { $('face').dataset.f = f; $('face').innerHTML = ICON[`face${f}`]; }
    $('face').style.setProperty('--v', Math.round(care.mood)); $('face').style.setProperty('--c', ['#e8674f', '#f4c04f', '#6fb85c'][f]);
    const stars = starsOf(care.xp), more = Math.min(6, stars - starsSeen); starsSeen = stars;
    if (more > 0) flyStars(more, () => (brain.outside || !sees() || zone ? [innerWidth / 2, innerHeight * 0.42] : onScreen(dog.headAt())), $('menu').hidden ? $('back').hidden ? $('face') : $('back') : $('menu'));
    if (care.level > level && $('modal').hidden && !growing && !brain.pour && !pot && !press && !task) { if (!cheerIn) cheerIn = now + 2.2; else if (now >= cheerIn) { cheerIn = 0; level = care.level; levelUp(); } }
    const dressing = tool === 'vesti'; $('wardrobe').hidden = !dressing; $('tools').hidden = !close || dressing || growing || brain.outside;
    const decor = (zone === 'ciotola' || (zone === 'decora' && dot)) && !filling; if (decor) $('wardrobe').hidden = false;
    $('home').classList.toggle('far', !close && !brain.pour && !decor && zone !== 'decora'); $('home').classList.toggle('info', close && !dressing); $('home').classList.toggle('dress', dressing || decor); $('home').classList.toggle('decora', zone === 'decora'); $('home').classList.toggle('stirring', !!(pot || wash)); $('home').classList.toggle('lesson', lesson); $('stir').hidden = !(pot || wash);
    $('grow').firstElementChild.style.width = `${care.progress * 100}%`;
    const n = $('needs');
    if (n.dataset.stage !== String(care.stage)) { n.dataset.stage = care.stage; n.innerHTML = care.wants.map((k) => `<div class="need" data-k="${k}"><span>${ICON[k]}</span>${NEEDS[k]}<i></i></div>`).join(''); }
    for (const e of n.children) { const v = care.needs[e.dataset.k]; e.style.setProperty('--v', v); e.classList.toggle('low', v < 35); }
    const lit = open || (tool === 'spazzola' ? 'pulisci' : tool === 'vesti' ? 'vesti' : tool ? 'gioca' : close ? 'coccole' : brain.pour ? 'pappa' : null);
    for (const e of $('tools').children) { const on = e.dataset.t === lit; e.classList.toggle('on', on); e.setAttribute('aria-pressed', on); }
    drawTricks();
    $('back').hidden = !(close || brain.pour || tool === 'palla' || zone) || growing || moving || (brain.outside && !close); $('home').classList.toggle('yard', brain.outside); $('home').classList.toggle('flap', !!brain.flap); $('back').textContent = brain.pour || wash ? 'Basta così' : dressing || decor || zone === 'decora' ? 'Fatto' : close || zone ? 'Allontanati' : 'Basta palla'; $('menu').hidden = !$('back').hidden;
    const out = (brain.yard && !brain.recall && !close) || ((brain.needy || brain.wish) && !brain.busy && !growing && !dressing && !zone && !moving); $('out').textContent = brain.outside ? 'Rientriamo' : brain.needy || brain.wish ? (care.canLearnFlap ? 'Insegnagli la porticina' : brain.needy ? 'Aprigli la porta' : 'Usciamo in giardino') : 'Usciamo in giardino'; $('out').hidden = !out; $('home').classList.toggle('out', out); $('home').classList.toggle('trick', tool === 'comandi' && !open); $('tricks').hidden = tool !== 'comandi' || !!open; drawPick();
    canvas.classList.toggle('near', close);
    if (!close && !wash) $('hand').hidden = true;
    const calm = !(brain.flap || close || zone || brain.outside || growing || moving || tool || open || brain.pour || brain.name === 'pappa'); $('whistle').hidden = !calm; const low = calm && care.dry; if (low && $('water').hidden && !care.home.taught6) { care.home.taught6 = 1; say(`L'acqua di ${care.name} sta finendo: tocca la goccia per riempire la ciotola.`); } $('water').hidden = !low; $('home').classList.toggle('low', low); const got = inHand().length; $('hold').hidden = !calm || !got; $('hold').lastElementChild.textContent = got; if (got) { const k = inHand().at(-1).id, h = $('hold').firstElementChild; if (h.dataset.k !== k) { h.dataset.k = k; h.innerHTML = `<img alt="" src="${shot(`toy:${k}`)}">`; $('hold').setAttribute('aria-label', `${TOYS[k].name}: lascialo qui`); } }
    const w = $('where'), bad = brain.naughty, far = calm && brain.room !== here, t = !far ? '' : bad ? `Corri! ${care.name} combina un guaio ${PLACES[brain.room].where}` : brain.needy ? `A ${care.name} scappa la pipì, ${PLACES[brain.room].where}` : brain.waiting ? `${care.name} non sa scendere: vallo a prendere` : `${care.name} ${brain.asleep ? 'dorme' : 'è'} ${PLACES[brain.room].where}`;
    w.hidden = !far; w.classList.toggle('alert', !!(far && (bad || brain.needy || brain.waiting))); if (w.dataset.t !== t) { w.dataset.t = t; w.innerHTML = `<span>${ICON.zampa}</span>`; w.append(t); }
  }
  // ——— la guida: un passo alla volta, si va avanti facendo ———
  const guiding = () => care.home.guide >= 0, wiggle = () => performance.now() / 1000;
  const mid = (k) => { const [, a, b] = THINGS[k]; return onScreen(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)); }, down = () => here === 'sotto' && !zone && !brain.outside;
  /** `on`: quando si vede; `done`: quando è fatto; `hand`: che gesto fa la manina e `to` dove; `lit`: il pulsante che lampeggia. */
  const STEPS = [
    { text: () => `Tocca ${care.name} per avvicinarti.`, on: down, done: () => close, hand: 'tap' },
    { text: () => 'Accarezzalo: trascina il dito su di lui.', on: down, done: () => stroke > 900, hand: 'rub', near: 1 },
    { text: () => 'Qui vedi come sta. Se una barra si svuota, pensaci tu!', on: down, ok: 'Ho capito', lit: () => $('needs'), near: 1 },
    { text: () => 'Ha fame! Tocca «Pappa».', on: down, done: () => brain.name === 'pappa', lit: () => $('tools').querySelector('[data-t=pappa]'), hand: 'lit', near: 1 },
    { text: () => 'Adesso la casa. Per avvicinarti a una cosa toccala <b>due volte</b>, veloce: prova con la cucina.', on: () => down() && !close && brain.name !== 'pappa', done: () => zone === 'cucina', hand: 'twice', to: () => mid('bancone') },
    { text: () => 'Ecco, sei in cucina! Tocca «Cuciniamo!» quando vuoi preparargli una pappa. Per tornare indietro tocca «Allontanati».', on: () => zone === 'cucina' && !pot, done: () => !zone && here === 'sotto', lit: () => $('back'), hand: 'lit' },
    { text: () => 'Ora le scale: <b>due tocchi</b> e si va di sopra.', on: () => down() && !close, done: () => here !== 'sotto', hand: 'twice', to: () => mid('scale') },
    { text: () => `Qui basta <b>un tocco</b> sulla porta. ${care.open('bagno') ? 'Una è la camera, l\'altra il bagno: entra in camera.' : `Entra in camera. L'altra porta è il bagno: si apre al livello ${BATH_LEVEL}.`}`, on: () => here === 'corridoio', done: () => here === 'camera', hand: 'tap', to: () => mid('versoCamera'), else: () => here === 'sotto' && 6 },
    { text: () => 'La camera! <b>Due tocchi</b> sul letto per dormire, sull\'armadio per vestirlo.', on: () => here === 'camera' && !zone, ok: 'Torniamo giù', act: () => visit('sotto', { dog: true, force: true }), done: () => here === 'sotto' },
    { text: () => 'La porta di casa: <b>due tocchi</b> per passeggiata, negozietto e canile. Ci andrai quando vuoi.', on: () => down() && !close, ok: 'Ho capito', hand: 'twice', to: () => mid('porta') },
    { text: () => 'E la portafinestra a destra: <b>due tocchi</b> e uscite in giardino. Prova!', on: () => down() && !close && !brain.busy, done: () => brain.outside, hand: 'twice', to: () => mid('finestra'), look: -0.42 },
    { text: () => `Qui fa la pipì e corre. Toccalo per <b>coccolarlo</b>, tocca l'albero per mandarcelo. Poi «Rientriamo».`, on: () => brain.yard && !close, done: () => !brain.outside, ok: 'Ho capito' },
    { text: () => 'Sai tutto! Se hai un dubbio, la guida è nel menu in alto a destra.', on: () => down() && !brain.busy, ok: 'Si gioca!', last: 1 },
  ];
  let guideKey = '', guideUp = 0;
  function startGuide() { if (here !== 'sotto') { visit('sotto', { dog: true, force: true, then: startGuide }); return; } if (brain.outside) { say('Prima rientrate dal giardino.'); return; } leaveZone(); tool = open = null; leave(); wake(); care.needs.fame = Math.min(care.needs.fame, 70); care.home.guide = 0; Object.assign(care.home, { taught4: 1, guide2: 1 }); store.seen = 1; stroke = 0; ui(); }
  function endGuide() { care.home.guide = -1; guideKey = ''; $('guide').hidden = $('point').hidden = true; $('home').classList.remove('guiding', 'long'); document.body.classList.remove('guida'); for (const e of document.querySelectorAll('.lit')) e.classList.remove('lit'); save(); if (newborn) { const t = newborn; newborn = null; setTimeout(() => { if ($('modal').hidden && !growing) ageCard(t); }, 700); } }
  function nextStep() { play('heart'); stroke = 0; if (++care.home.guide >= STEPS.length) endGuide(); else save(); }
  function guide() {
    if (!guiding()) { cookHand(); return; } const free1 = $('modal').hidden && !moving && !growing && !brain.pour; let n = Math.min(care.home.guide, STEPS.length - 1); if (free1 && STEPS[n].done && STEPS[n].done()) { nextStep(); if (!guiding()) return; n = care.home.guide; }
    if (STEPS[n].else && !moving && STEPS[n].else()) n = care.home.guide = STEPS[n].else();
    if (STEPS[n].near && !close) n = 0; // si è allontanato: prima ci si riavvicina
    const s = STEPS[n], on = free1 && s.on(), key = on ? String(n) : '-';
    if (!on) guideUp = now + 0.6; const show = on && now > guideUp; $('guide').hidden = !show; $('home').classList.toggle('guiding', show); $('home').classList.toggle('indoors', show && n === 5); document.body.classList.toggle('guida', show && n > 1);
    if (key !== guideKey) { guideKey = key; for (const e of document.querySelectorAll('.lit')) e.classList.remove('lit'); if (on) { $('gtext').innerHTML = s.text(); $('gstep').style.setProperty('--v', (n + 1) / STEPS.length * 100); $('gok').hidden = !s.ok; $('gok').textContent = s.ok || ''; $('gok').onclick = s.act ? () => { play('tap'); s.act(); } : nextStep; $('gno').hidden = !!s.last; $('gno').onclick = () => { play('tap'); endGuide(); }; if (s.lit) s.lit().classList.add('lit'); } }
    if (show && s.look && !press) panTo = s.look;
    const p = $('point'); if (!(show && s.hand)) { p.hidden = true; if (zone === 'cucina') cookHand(); return; } if (s.hand === 'rub' && press) { p.hidden = true; return; }
    let at; if (s.hand === 'lit') { const r = s.lit().getBoundingClientRect(); at = [r.left + r.width / 2, r.top + r.height * 0.45]; } else at = s.to ? s.to() : onScreen(dog.headAt()); gesture(s.hand === 'lit' ? 'tap' : s.hand, at);
  }
  /** La manina fa vedere il gesto, sopra a quel punto dello schermo. */
  function gesture(kind, [x, y]) {
    const p = $('point'), t = wiggle(); let k = 1; p.hidden = false; const pulse = (u) => Math.max(0, Math.sin(Math.max(0, Math.min(1, u)) * Math.PI));
    if (kind === 'rub') { x += Math.sin(t * 3) * 62; y += 14; } else if (kind === 'tap') k = 1 - 0.16 * Math.max(0, Math.sin(t * 5)); else if (kind === 'twice') { const u = t % 1.7; k = 1 - 0.2 * pulse(u / 0.2) - 0.2 * pulse((u - 0.28) / 0.2); p.classList.toggle('hit', (u > 0.05 && u < 0.17) || (u > 0.33 && u < 0.45)); }
    else if (kind === 'down') { const u = t % 1.3 / 0.9; y += -45 + 95 * Math.min(1, u * u); p.style.opacity = u > 1 ? 0.25 : 1; } else if (kind === 'round') { x += Math.cos(t * 3.6) * 34; y += Math.sin(t * 3.6) * 22; } else if (kind === 'hold') { x += Math.sin(t * 1.6) * 22; y += Math.cos(t * 1.6) * 12; k = 0.9; }
    if (kind !== 'twice') p.classList.remove('hit'); if (kind !== 'down') p.style.opacity = 1; x = Math.max(24, Math.min(innerWidth - 40, x)); y = Math.max(70, Math.min(innerHeight - 70, y)); p.style.transform = `translate(${x}px,${y}px) scale(${k})`;
  }
  // ——— in cucina manina e freccia mostrano ogni gesto la prima volta; poi solo se resti fermo ———
  const line = (d, head) => `<svg viewBox="-60 -60 120 120">${['#43302b', '#f4c04f'].map((c, i) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${i ? 8 : 14}" stroke-linecap="round"/><path d="${head}" fill="${c}" stroke="${c}" stroke-width="${i ? 1 : 7}" stroke-linejoin="round"/>`).join('')}</svg>`;
  const ARROWS = { round: line('M-32.100 -38.300A50 50 0 1 1 -43.300 25', 'M-58 24L-29 27L-46 1Z'), down: line('M0 -46V18', 'M-19 16H19L0 46Z'), side: line('M-32 0H32', 'M30 -18V18L56 0ZM-30 -18V18L-56 0Z') };
  let still = 0, cookKey = '';
  /** La freccia attorno a un punto: `size` in pixel. */
  function arrow(kind, x = 0, y = 0, size = 0) { const a = $('arrow'); a.hidden = !kind; if (!kind) return; if (a.dataset.k !== kind) { a.dataset.k = kind; a.innerHTML = ARROWS[kind]; } const t = wiggle(); a.style.width = a.style.height = `${size}px`; a.style.transform = `translate(${x - size / 2}px,${y - size / 2 + (kind === 'down' ? Math.sin(t * 5) * 6 : 0)}px) rotate(${kind === 'round' ? t * 70 % 360 : 0}deg)`; }
  function cookHand() {
    const p = $('point'), key = pot ? `${pot.at}${pot.work}` : ''; if (key !== cookKey) { cookKey = key; still = pot && !(care.home.hands ??= {})[pot.work] ? 9 : 0; } arrow();
    if (press) still = 0; else still += brain.dt || 0.016; if (!pot || pot.wait || press || still < (care.home.hands[pot.work] ? 6 : 1.6)) { p.hidden = true; return; } const w = pot.work, B = room.prep;
    const on = ([x, z]) => onScreen(B.world(x, z)); let to, how;
    if (w === 'chop') { const l = B.marksX(); if (!l.length) { p.hidden = true; return; } to = onScreen(new THREE.Vector3(...l[0])); how = 'down'; }
    else if (w === 'roll' || w === 'open') { const i = pot.spots.findIndex((v) => v < 1); to = on(BALLS[Math.max(0, i)]); how = w === 'roll' ? 'round' : 'rub'; if (how === 'rub') { p.hidden = false; arrow('side', to[0], to[1] - 48, 92); const t = wiggle(); p.style.opacity = 1; p.style.transform = `translate(${to[0] + Math.sin(t * 6) * 26}px,${to[1]}px)`; return; } }
    else if (w === 'egg') { const i = pot.spots.findIndex((v) => v < 1); to = on(EGGS[Math.max(0, i)]); how = 'twice'; } else if (w === 'rinse') { to = on([0, 0]); how = 'round'; } else if (w === 'sweep') { to = onScreen(room.potAt); to = [to[0] - 20, to[1] - innerHeight * 0.17]; how = 'down'; }
    else if (w === 'pot') { to = onScreen(room.potAt); how = 'round'; } else if (w === 'plate') { to = on([0, 0]); how = 'hold'; } else { p.hidden = true; return; }
    if (how === 'round') arrow('round', to[0], to[1], w === 'roll' ? 116 : 170); else if (how === 'down') arrow('down', to[0] + (w === 'sweep' ? 74 : 0), to[1] - (w === 'sweep' ? 0 : 84), w === 'sweep' ? 130 : 74); else if (w === 'egg') arrow('down', to[0], to[1] - 74, 62); gesture(how, to);
  }
  $('point').innerHTML = ICON.hand;
  function buildTools() {
    $('tools').innerHTML = TOOLS.map(([t, n, i]) => `<button class="tool" data-t="${t}"><span>${ICON[i]}</span>${n}</button>`).join('');
    for (const b of $('tools').children) b.onclick = () => use(b.dataset.t);
    trickKey = '';
  }
  function setHand(k) { $('hand').innerHTML = k ? ICON[k === true ? 'cloth' : k] : tool === 'spazzola' ? ICON.brush : ICON.hand; }
  function approach() {
    leaveZone(); if (close) return; if (brain.outside && (!brain.yard || brain.recall)) return; if (brain.room !== here) { if (!care.reach(here, brain.room)) { visit(brain.room, { then: approach }); return; } brain.place(here); }
    close = brain.close = true; if (!brain.outside) brain.start('near', brain.near()); setHand();
        if (!store.seen) { store.seen = 1; say('Trascina il dito sul cane per accarezzarlo. Ha un punto preferito: trovalo!'); }
  }
  // Menu sopra i pulsanti: che cosa mangiare, a che cosa giocare, come coccolarlo
  let drawn = '', trickKey = '';
  /** La lista dei comandi: quelli chiusi dicono che cosa manca. In fondo, la pipì fuori. */
  function drawTricks() {
    const key = JSON.stringify([care.skills, care.stage, Math.round(care.toilet), !!task]); if (key === trickKey) return; trickKey = key;
    $('tricks').innerHTML = Object.entries(SKILLS).map(([k, s]) => { const no = care.locked(k); return no ? `<button class="no" data-s="${k}" aria-disabled="true">${s.name}<small>${no}</small></button>` : `<button data-s="${k}" style="--v:${care.skills[k]}" aria-label="${s.name}: ${HOW[k]}">${signIcon(k)}${s.name}<i></i></button>`; }).join('')
      + `<button class="pee" style="--v:${care.toilet}">${ICON.goccia}Pipì fuori<i></i></button>`;
    for (const b of $('tricks').children) b.onclick = () => (b.dataset.s ? showSign(b.dataset.s) : say(care.toilet >= 100 ? `${care.name} sa che la pipì si fa in giardino.` : 'Questa la impara ogni volta che gli apri la porta in tempo.'));
  }
  function drawPick() {
    const kind = open, key = `${kind}${tool}`;
    $('pick').hidden = !kind; $('home').classList.toggle('open', !!kind);
    if (key === drawn) return; drawn = key; if (!kind) return;
    $('pick').innerHTML = Object.entries(MENUS[kind]).map(([k, m]) => `<button data-p="${k}" class="${k === tool ? 'on' : ''}" aria-disabled="${!!m.later}"><span>${ICON[m.later ? 'boh' : k]}</span>${m.later ? '???' : m.name}</button>`).join('');
    for (const b of $('pick').children) b.onclick = () => choose(kind, b.dataset.p);
  }
  function leave() { if (close) { close = brain.close = false; if (!brain.outside) brain.start('idle', brain.idle()); } endTask(); }
  function endTask() { task = null; if (tool === 'comandi') drawTricks(); }

  /** Sei salito di livello: una festa, e che cosa puoi fare di nuovo. */
  function levelUp() {
    play('grow'); hearts(6); confetti(); dog.joy = 1; const coins = giftOf(level); care.home.coins += coins; save();
    const c = modal(`<div class="stars"><span class="on">${ICON.stella}</span></div><h2>Livello ${level}!</h2><p class="titolo">Adesso sei: <b>${titleOf(level)}</b></p>${gifts(level, shoot, shot)}<p class="regalo">${ICON.moneta}In regalo ${coins} monete</p><button class="main">Evviva!</button>`);
    c.querySelector('.main').onclick = () => { closeModal(); play('bark'); if (!brain.busy && !brain.outside && !zone && !brain.pour) brain.start('festa', brain.festa()); };
  }
  /** Il riquadro dell'allenatore: quanto manca e che cosa arriva. */
  function coach() {
    const left = care.starsLeft, soon = care.level < TOP_LEVEL ? prizes(care.level + 1) : [];
    return `<div class="coach"><b><span>${ICON.stella}</span>Livello ${care.level}: ${titleOf(care.level)}</b><i style="--v:${care.levelProgress * 100}"></i><p>${left === 1 ? 'Ancora una stellina' : `Ancora ${left} stelline`} al livello ${care.level + 1}.${soon.length ? ` Arriva: <b class="arriva">${soon.join(', ')}</b>.` : ''}</p></div>`;
  }

  /** L'armadio della camera: ci si cambia lì davanti. */
  function openWardrobe() {
    leaveZone(); if (!free()) return; tool = open = null; leave(); zone = 'armadio'; at('camera').wardrobe(true); play('door'); ui(); const away = brain.room !== 'camera', alone = away && !care.stairs && brain.room === 'sotto';
    const c = modal(`<h2>Vuoi cambiargli l'outfit?</h2>${alone ? `<p>${care.stage ? 'Ha ancora paura delle scale' : 'È troppo piccolo per le scale'}: lo porti su tu, in braccio.</p>` : ''}<div class="row"><button class="pill">No</button><button class="main">Sì</button></div>`, true), [no, yes] = c.querySelectorAll('button'); no.onclick = () => { closeModal(); leaveZone(); ui(); };
    yes.onclick = () => { play('tap'); closeModal(); if (!free()) { leaveZone(); ui(); return; } wake(); if (away) { brain.place('camera', -0.75, 0.35); brain.awake = Math.max(brain.awake, 120); } zone = 'armadio'; tool = 'vesti'; brain.start('vestirsi', brain.dressUp()); io.sound('yip'); drawCloset(); ui(); };
  }
  function openCloset() { if (here === 'camera') openWardrobe(); else visit('camera', { then: openWardrobe }); }
  const shopOnly = (id) => { play('tap'); const g = GOODS[id]; say(`${g.name}: si compra al negozietto${g.level > care.level ? `, dal livello allenatore ${g.level}` : ' quando arriva'}.`); };
  function drawCloset() {
    const mine = (slot, items) => Object.keys(items).filter((k) => care.owns(`${slot}:${k}`)), row = (slot, items) => `<div class="shelf">${['', ...mine(slot, items), ...Object.keys(items).filter((k) => !care.owns(`${slot}:${k}`))].map((k) => { const no = k && !care.owns(`${slot}:${k}`); return `<button data-slot="${slot}" data-k="${k}" aria-pressed="${(care.outfit[slot] || '') === k}" aria-disabled="${!!no}">${k ? items[k] : 'Niente'}${no ? '<small>Negozietto</small>' : ''}</button>`; }).join('')}</div>`;
    const w = $('wardrobe'), scroll = [...w.querySelectorAll('.shelf')].map((e) => e.scrollLeft);
    w.innerHTML = dyes(care.outfit.collar) + row('neck', NECK) + row('head', HEAD); w.querySelectorAll('.shelf').forEach((e, i) => { e.scrollLeft = scroll[i] || 0; });
    const put = (slot, k) => { care.outfit = { ...care.outfit, [slot]: k || undefined }; dog.wear(care.outfit); furnish(); play('heart'); dog.joy = 1; save(); drawCloset(); };
    for (const b of w.querySelectorAll('[data-c]')) b.onclick = () => put('collar', b.dataset.c);
    for (const b of w.querySelectorAll('[data-slot]')) b.onclick = () => { const { slot, k } = b.dataset; if (b.getAttribute('aria-disabled') === 'true') shopOnly(`${slot}:${k}`); else put(slot, k); };
  }

  function wake() {
    if (brain.name !== 'sleep') return;
    say(io.night() ? `${care.name} si è svegliato per te. Tra poco tornerà a letto.` : `Hai svegliato ${care.name}.`); brain.wake();
  }
  function free() { if (growing || moving) return false; if (brain.busy) { say(`Un attimo, ${care.name} è occupato.`); return false; } return true; }

  function use(t) {
    unlock(); play('tap'); if (!free()) return;
    if (t === 'vesti') { openCloset(); return; }
    if (t === 'pappa') { open = null; endTask(); if (here === 'sotto') openFood(); else visit('sotto', { dog: true, then: openFood }); ui(); return; }
    if (t === 'coccole') {
      open = null; tool = null; endTask();
      wake(); if (close) brain.start('near', brain.near()); else approach(); setHand();
    } else open = open === t ? null : t;
    ui();
  }

  /** Una voce scelta dal menu. */
  /** Le mosse speciali: si tocca quella che si vuole vedere. */
  function openMoves() {
    const n = ['piroetta', ...care.moves], need = care.nextMove, c = modal(`<h2>Mosse speciali</h2><p>Tocca una mossa: la fa subito e diventa la sua super mossa in battaglia. Le altre si imparano vincendo.</p><div class="steps">${Object.entries(ALL).map(([k, m]) => (n.includes(k) ? `<button data-k="${k}"${k === care.star ? ' class="on"' : ''}>${m.name}${k === care.star ? ' · in battaglia' : ''}<small>${m.text}</small></button>` : '<div>???</div>')).join('')}</div>${need ? `<div class="coach"><b>Prossima mossa</b><i style="--v:${care.groove / need * 100}"></i><p>${need - care.groove === 1 ? 'Manca 1 punto' : `Mancano ${need - care.groove} punti`}. Ogni vittoria ne dà da 1 a 3: conta quanto balli bene.</p></div>` : ''}<button class="main">Chiudi</button>`);
    c.querySelector('.main').onclick = closeModal;
    for (const b of c.querySelectorAll('[data-k]')) b.onclick = () => { care.star = b.dataset.k; save(); closeModal(); open = null; endTask(); leaveZone(); if (brain.room !== here) { if (!care.reach(here, brain.room)) return; brain.place(here); } wake(); leave(); brain.start('mossa', brain.special(b.dataset.k, true), true); setHand(); ui(); };
  }
  function choose(kind, k) {
    unlock(); play('tap'); if (!free()) return;
    if (kind !== 'pappa' && MENUS[kind][k].later) { say('È ancora una sorpresa: si sbloccherà più avanti.'); return; }
    if (kind === 'pappa' && k !== 'crocchette' && !care.home.ready[k]) { say('Prima va cucinata: tocca due volte la cucina.'); return; }
    if (k === 'mosse') { openMoves(); return; }
    if (k === 'bagno') { open = null; startBath(); return; }
    if ((kind === 'pappa' || k === 'palla') && here !== 'sotto') { visit('sotto', { dog: true, then: () => choose(kind, k) }); return; }
    if ((kind === 'pappa' || k === 'palla') && brain.room !== 'sotto') brain.place('sotto', -1.0, 1.0);
    leaveZone();
    open = null; endTask();
    if (kind === 'pappa') {
      if (care.needs.fame > 92) say(`${care.name} è sazio.`);
      else { tool = null; wake(); leave(); brain.start('pappa', brain.eat(k), true); say(k === 'crocchette' ? 'Scuoti la scatola su e giù con il dito!' : 'Via la ciotola! Dalle una manata con il dito.'); }
    } else if (k === 'palla') { tool = k; wake(); leave(); say('Tocca il pavimento dove vuoi lanciarla.'); }
    else { tool = k; wake(); approach(); k === 'comandi' ? (care.skills.seduto ? say('Disegna un segno sullo schermo. Tocca un comando per rivederlo.') : showSign('seduto')) : say('Passa la spazzola su tutto il corpo.'); }
    setHand(); ui();
  }

  /** Perché un comando è ancora chiuso, detto per intero. */
  function closed(skill) {
    const no = care.locked(skill), s = SKILLS[skill]; if (!no) return false; play('tap');
    say(no.startsWith('Prima') ? `Per imparare «${s.name}» deve prima sapere bene «${SKILLS[s.after].name}».` : `«${s.name}» si sblocca quando è ${STAGES[s.stage].name.toLowerCase()}.`); return true;
  }
  let demoOff = 0;
  /** Fa vedere come si disegna il segno. */
  function showSign(skill) {
    if (closed(skill)) return; play('tap'); const [d] = sign(skill), dot = (t) => `<circle r=".075"><animateMotion dur="1.1s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".42 0 .58 1" path="${t}"/></circle>`;
    const e = $('demo'); e.innerHTML = `<path class="sign under" pathLength="1" d="${d}"/><path class="sign" pathLength="1" d="${d}"/>${dot(d)}`; e.setCurrentTime && e.setCurrentTime(0); clearTimeout(demoOff); demoOff = setTimeout(() => { e.innerHTML = ''; }, 1900);
    say(`${SKILLS[skill].name}: ${HOW[skill]}. Prova tu!`);
  }
  function ask(skill) {
    if (task || growing || closed(skill)) return; $('demo').innerHTML = '';
    const ok = care.obey(skill), mine = task = { skill }, name = SKILLS[skill].name.replace('!', ''); say(`«${care.name}, ${name.toLowerCase()}!»`);
    brain.start('trick', brain.trick(ok ? skill : null, () => {
      if (task !== mine) return; endTask(); const learnt = care.practise(skill, ok);
      if (ok) hearts(learnt ? 8 : 4);
      if (ok) dog.smile = learnt ? 2 : 1.2; if (learnt) play('grow'); say(learnt ? `${care.name} ha imparato «${name}»!` : !ok ? 'Non ha capito bene. Rifai il segno!' : care.skills[skill] >= 100 ? 'Bravissimo!' : 'Bravo! Ancora qualche volta e lo sa.'); io.changed();
    }));
  }
  const trail = (pts, how = '') => { $('trail').setAttribute('class', how); if (pts) $('trail').firstElementChild.setAttribute('points', pts.map((p) => p.join(',')).join(' ')); };
  function signDone(pts) {
    const k = read(pts); trail(null, k ? 'ok fade' : 'fade');
    if (k) ask(k); else if (pts.length > 4 && !task) { brain.start('huh', brain.puzzled()); say(`${care.name} non ha capito che cosa vuoi dirgli.`); }
  }
  $('back').onclick = () => { play('tap'); if (brain.pour) { brain.pour.stop = true; setTimeout(ui, 100); return; } if (zone === 'decora' && dot) { pickDot(null); return; } if (zone) { leaveZone(); ui(); return; } tool = open = null; leave(); ui(); };
  $('menu').onclick = menu;
  $('id').onclick = dogCard;

  // ——— due tocchi e ti avvicini a un angolo della casa ———
  /** Che cosa c'è sotto il dito. */
  function thingAt(e) {
    cast(e); let best = null, near = 99; const hit = new THREE.Vector3();
    for (const k in THINGS) { const [, a, b, room = 'sotto'] = THINGS[k]; if (room === here && ray.ray.intersectBox(new THREE.Box3(new THREE.Vector3(...a), new THREE.Vector3(...b)), hit)) { const d = hit.distanceTo(ray.ray.origin); if (d < near) { near = d; best = k; } } }
    return best;
  }
  let gear = null;
  function leaveZone() { if (pot) { pot = null; room.cooking(null); room.prep.show(null); } if (wash) { { const dirty = wash.step < 2 && !wash.flushed && (brain.inTub || brain.getOut); wash = null; at('bagno').dry(); if (dirty) { at('bagno').flush(); play('drain'); } } if (dog.dirtU.value > 0.1) dog.rinsed(0); brain.washed = true; } if (lesson) { lesson = false; brain.start('idle', brain.idle()); } if (zone === 'armadio') { if (rooms.camera) rooms.camera.wardrobe(false); if (tool === 'vesti') { tool = null; brain.start('idle', brain.idle()); } } zone = null; }

  // ——— di sopra e di sotto ———
  /** Cambi stanza. `dog`: viene anche il cane; `then`: che cosa fare appena arrivati. */
  function visit(to, { dog: both, then, force } = {}) {
    if (moving || growing || brain.pour || brain.outside) return; if (brain.busy && !brain.naughty && !force) { free(); return; }
    // Chi non sa ancora scendere lo porti in braccio, oppure resta su
    if (to === 'sotto' && both === undefined && !then && !force && brain.trapped && !brain.asleep && sees()) {
      leaveZone(); const c = modal(`<h2>Porti giù anche ${care.name.replace(/[<&]/g, '')}?</h2><p>Da solo non sa ancora scendere le scale.</p><button class="main">In braccio</button><button class="pill">Scendo da solo</button>`); c.querySelector('.main').onclick = () => visit('sotto', { dog: true }); c.querySelector('.pill').onclick = () => visit('sotto', { dog: false }); return;
    }
    const arms = to === 'sotto' && both && brain.trapped;
    leaveZone(); tool = open = null; leave(); closeModal(); moving = true; zone = here === 'sotto' ? 'scale' : here === 'corridoio' ? { sotto: 'giu', camera: 'versoCamera', bagno: 'versoBagno' }[to] : 'uscita'; ui();
    setTimeout(() => $('fade').classList.add('on'), 380);
    setTimeout(() => {
      if (to === 'corridoio' || here === 'corridoio') at('corridoio').lock(!care.open('bagno')); here = to; zone = null; pan = panTo = 0; moving = false; if (both) { brain.place(to); brain.awake = Math.max(brain.awake, 120); } at(to);
      aim(new THREE.Vector3(...EYE[to]), new THREE.Vector3(EYE[to][0], 0.7, EYE[to][2] - 3.7), 44, 0, 0, 80); $('fade').classList.remove('on'); ui(); if (arms) say(`Hai portato giù ${care.name} in braccio.`); if (then) { then(); return; }
      if (to !== 'sotto' && !guiding() && !care.home[`seen_${to}`]) { care.home[`seen_${to}`] = 1; say({ camera: 'La tua camera! Tocca due volte il letto per andare a dormire.', bagno: 'Il bagno! Tocca due volte la vasca per fare il bagnetto.', corridoio: 'Il piano di sopra! Tocca una porta per entrare, o le scale per scendere.' }[to]); }
      // A volte ti segue da solo
      if (brain.room !== to && care.reach(to, brain.room) && Math.random() < 0.45) setTimeout(() => { if (here === to && brain.room !== to && !brain.busy && !brain.asleep && !brain.naughty && !brain.outside && !brain.climbing && !moving && !close) brain.start('come', brain.come(to)); }, 2200);
    }, 720);
  }
  /** È rimasto di sopra e non sa scendere: ci vai tu. */
  function leftUp() {
    play('tap'); const c = modal(`<h2></h2><p>${care.stage ? 'Non ha ancora preso confidenza con le scale' : 'È troppo piccolo per le scale'}: da solo non riesce a scendere.</p><button class="main">Vallo a prendere</button><button class="pill">Tra un po'</button>`);
    c.querySelector('h2').textContent = `${care.name} è rimasto su!`; c.querySelector('.pill').onclick = closeModal; c.querySelector('.main').onclick = () => { play('tap'); visit('corridoio', { then: () => { if (brain.room !== 'corridoio') brain.place('corridoio', -0.5, -1.2); brain.start('su', brain.stuck()); } }); };
  }
  /** Le scale, la prima volta: il cane ha paura. Poi si sale e basta. */
  function scaredStairs() {
    const small = !care.stage, n = care.nerve, c = modal(small ? `<h2>È ancora piccolo</h2><p>Le zampine di ${care.name} non arrivano agli scalini. Imparerà da adolescente. Per ora puoi portarlo su in braccio.</p><button class="main">In braccio</button><button class="pill">Salgo da solo</button>`
      : `<h2>${n ? 'Un\'altra lezione?' : `${care.name} ha paura delle scale`}</h2><p>${n ? `${care.name} sale già ${n === 1 ? 'qualche scalino' : 'oltre metà scala'}. Ogni volta arriva più in alto.` : 'Se gli fai coraggio impara, un po\' alla volta. Quando trema, aspettalo.'}</p><div class="meters"><span>Lezioni</span><i style="--v:${n / 3 * 100}"></i></div><button class="main">Fagli coraggio</button><button class="main" id="arms">Portalo su in braccio</button><button class="pill">Salgo da solo</button>`);
    { const b = c.querySelector('#arms'); if (b) b.onclick = () => { play('tap'); closeModal(); visit('corridoio', { dog: true }); }; }
    c.querySelector('.main').onclick = small ? () => { play('tap'); closeModal(); visit('corridoio', { dog: true }); } : startLesson; c.querySelector('.pill').onclick = () => { play('tap'); closeModal(); visit('corridoio'); };
  }

  // ——— giocattoli in giro ———
  /** Il gioco sotto il dito, tra quelli a terra (o nella scatola). */
  function toyAt(e, where = here, r = 0.13) { cast(e); let best = null, near = r; const p = new THREE.Vector3(); for (const t of toyList()) if (t.where === where && t.g.visible && !t.fly && brain.held !== t.g) { const d = ray.ray.distanceToPoint(t.g.getWorldPosition(p)); if (d < near) { near = d; best = t; } } return best; }
  /** Rimette nella scatola: il gioco vola dentro con un saltello. */
  function stash(t, delay = 0) {
    const reward = t.by, from = t.where === 'hand' ? camera.position.clone().lerp(new THREE.Vector3(SPOTS.crate[0], 0.2, SPOTS.crate[1]), 0.35).setY(0.9) : t.g.position.clone(), to = room.parts.crate.localToWorld(new THREE.Vector3(...TOP4[0]));
    setToy(t, 'sotto'); t.g.position.copy(from); t.g.visible = !delay; t.by = reward; t.fly = true; flying.push({ t, from, to, u: -delay, reward });
  }
  function fly(dt) {
    for (const f of [...flying]) { f.u += dt / 0.55; const u = Math.min(1, f.u); if (u < 0) continue; const { g } = f.t; g.visible = true; g.position.lerpVectors(f.from, f.to, u); g.position.y += Math.sin(u * Math.PI) * 0.4; g.rotation.x += dt * 7;
      if (u === 1) { flying.splice(flying.indexOf(f), 1); f.t.fly = false; setToy(f.t, 'box'); play('bounce'); if (f.reward) care.gain(4); if (!flying.length) { const tidy = toyList().every((t) => t.where === 'box'); if (tidy) play('heart'); say(tidy ? 'Tutti i giochi sono a posto!' : 'Uno in meno in giro!'); save(); ui(); } } }
  }
  /** Lanciato: vola, rimbalza sulle cose e si ferma. Se il cane ha voglia lo va a prendere. */
  const tossed = [];
  function toss(t, v) { setToy(t, here); t.fly = true; t.by = false; tossed.push({ t, v, room: here, spin: 5 + Math.random() * 6 }); play('hop'); }
  function flyToys(dt) {
    for (const f of [...tossed]) {
      const { g } = f.t, p = g.position, A = PLACES[f.room].area, low = TOYS[f.t.id].y; f.v.y -= 6.5 * dt; p.addScaledVector(f.v, dt); g.rotation.x += f.spin * dt; g.rotation.y += f.spin * dt * 0.6;
      const ox = p.x, oz = p.z; brain.avoid(p, 0.07, PLACES[f.room].solid); if (Math.hypot(p.x - ox, p.z - oz) > 0.004) { f.v.x *= -0.4; f.v.z *= -0.4; }
      for (const [k, lo, hi] of [['x', A.x0 - 0.1, A.x1 + 0.15], ['z', A.z0 - 0.15, A.z1 + 0.3]]) if ((p[k] < lo && f.v[k] < 0) || (p[k] > hi && f.v[k] > 0)) { f.v[k] *= -0.45; p[k] = Math.max(lo, Math.min(hi, p[k])); play('bounce'); }
      if (p.y < low) { p.y = low; if (f.v.y < -0.7) play(TOYS[f.t.id].squeak ? 'squeak' : 'bounce'); f.v.y = f.v.y < -0.6 ? -f.v.y * 0.42 : 0; const k = f.v.y ? 0.75 : Math.exp(-dt * 6); f.v.x *= k; f.v.z *= k; f.spin *= f.v.y ? 0.6 : Math.exp(-dt * 8); if (!f.v.y) g.rotation.x += -g.rotation.x * Math.min(1, dt * 9); }
      if (p.y <= low + 0.002 && f.v.length() < 0.09) { tossed.splice(tossed.indexOf(f), 1); f.t.fly = false; const spin = g.rotation.y; setToy(f.t, f.room, p.x, p.z); g.rotation.y = spin; save(); ui(); if (idleDog() && Math.random() < 0.65) { brain.wake(); brain.start('gioca', brain.playToy(f.t.id), true); } }
    }
  }
  /** La cesta aperta: a sinistra i giochi in vista, a destra quelli in fondo. */
  function openCrate(sel) {
    if (moving || growing || brain.outside || brain.pour) return; play('tap'); shoot(toyList().map((t) => `toy:${t.id}`)); const top = onTop(), mine = toyList(), deep = mine.filter((t) => t.where === 'box' && !top.includes(t.id)).map((t) => t.id), out = mine.filter((t) => t.where !== 'box').map((t) => t.id), tile = (k, note) => `<button data-t="${k}" aria-pressed="${k === sel}"><img alt="" src="${shot(`toy:${k}`)}">${TOYS[k].name}${note ? `<small>${note}</small>` : ''}</button>`;
    const c = modal(`<h2>La cesta dei giochi</h2><div class="crate"><div><h4>In vista</h4>${top.map((k) => tile(k)).join('') || '<p>Niente</p>'}</div><div><h4>In fondo</h4>${deep.map((k) => tile(k)).join('') || '<p>Niente</p>'}</div></div>${out.length ? `<h4>In giro per casa</h4><div class="crate out"><div>${out.map((k) => tile(k, T[k].where === 'hand' ? 'in mano a te' : PLACES[T[k].where].where)).join('')}</div></div>` : ''}${sel && T[sel].where === 'box' ? `<div class="row"><button class="main" id="take">Prendilo in mano</button><button class="main" id="give">Dallo a ${care.name.replace(/[<&]/g, '')}</button></div>${mine.filter((t) => t.where === 'box').length > 4 ? `<button class="pill" id="swap">${top.includes(sel) ? 'Mettilo in fondo' : 'Mettilo in vista'}</button>` : ''}` : ''}<button class="pill" id="shut">Chiudi</button>`);
    for (const b of c.querySelectorAll('[data-t]')) b.onclick = () => { const k = b.dataset.t; if (T[k].where !== 'box') { say(T[k].where === 'hand' ? 'Ce l\'hai già in mano.' : `È ${PLACES[T[k].where].where}: trascinalo con il dito per spostarlo.`); return; } openCrate(k === sel ? null : k); };
    const on = (id, f) => { const b = c.querySelector(id); if (b) b.onclick = f; }; on('#shut', () => { closeModal(); leaveZone(); ui(); });
    on('#take', () => { closeModal(); leaveZone(); setToy(T[sel], 'hand'); play('tap'); say(`${TOYS[sel].name}: ce l'hai in mano. Portalo dove vuoi, poi tocca il gioco in basso per lasciarlo.`); ui(); });
    on('#give', () => { closeModal(); giveToy(T[sel]); });
    on('#swap', () => { const rest = top.filter((k) => k !== sel); care.home.top = top.includes(sel) ? [...rest, deep[0]] : [sel, ...top.slice(0, 3)]; tidyBox(); save(); openCrate(sel); });
  }
  // ——— toccare le cose di casa ———
  const pokes = {}; let looks = [], lookIn = 0;
  /** Il cane è qui e non sta facendo niente di importante. */
  const idleDog = () => sees() && !close && !zone && !moving && !growing && !tool && !brain.busy && !brain.asleep && !brain.naughty && !brain.needy && !brain.held && !brain.outside && !brain.slip && !brain.climbing && brain.lift === null;
  const peek = (p, near) => { if (!idleDog()) return false; lookIn = now + 5; brain.start('guarda', brain.notice(p, near)); return true; };
  /** Tocchi sparsi: dopo un paio, a volte, il cane si gira a guardare. */
  function tapAt(e) {
    cast(e); looks = [...looks.filter((t) => now - t < 5), now]; if (looks.length < 2 || now < lookIn || Math.random() > 0.55) return; const A = PLACES[here].area, q = ray.ray.intersectPlane(floor, new THREE.Vector3()), p = q && q.z > A.z0 - 0.6 && Math.abs(q.x) < 2.6 ? q : ray.ray.at(4.6, new THREE.Vector3()); p.y = Math.max(0.05, p.y); if (peek(p)) looks = [];
  }
  /** Un tocco su una cosa della stanza. Falso se non succede niente di speciale. */
  function poke(k, e) {
    const l = pokes[k] = [...(pokes[k] || []).filter((t) => now - t < 7), now], n = l.length, r = at(here), [, a, b] = THINGS[k], mid = new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), clear = () => { pokes[k] = []; };
    if (k === 'comodino' || k === 'lampadari') { const { power } = r; power.on = power.lit ? 0 : 1; power.lit = !!power.on; play('switch'); if (n > 3) peek(mid); }
    else if (k === 'tende') { cast(e); const q = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 2.3), new THREE.Vector3()); r.sway(q ? q.x : 0.72, 1.1); play('cloth'); if (n > 2) peek(mid, false); }
    else if (k === 'telo') { r.flap(); play('cloth'); }
    else if (k === 'lavandino') { if (r.trickle()) play('trickle'); if (n > 1 && Math.random() < 0.5) peek(mid); }
    else if (k === 'water') { play('tap'); if (n >= 3) { clear(); const up = r.lid(); play('clunk'); if (up) setTimeout(() => peek(mid, true), 500); } }
    else if (k === 'letto') { r.press(); play('cloth'); const sure = n > 2 || Math.random() < 0.4; setTimeout(() => { if (sure && pokes.letto.at(-1) === l.at(-1) && here === 'camera' && idleDog()) { clear(); brain.start('letto', brain.onBed()); } }, 620); }
    else if (k === 'cuccia') { play('cloth'); if (n >= 3 && idleDog()) { clear(); if (Math.random() < 0.6) brain.start('cuccia', brain.tryBed()); else peek(mid, false); } }
    else if (k === 'vasca') { r.bob(); play(n % 3 ? 'plop' : 'squeak'); if (n > 2) peek(mid, false); }
    else if (k === 'ciotola') { play('cling'); if (n > 1) peek(mid); }
    else { tapAt(e); return false; } return true;
  }
  // Le pantofole: due, si prendono e si spostano dove si vuole
  function layShoes(r) { const l = care.home.shoes || [[-0.2, -1.05, 0.25], [-0.34, -1.02, 0.05]]; r.shoes.forEach((g, i) => { g.position.set(l[i][0], l[i][0] > 0.06 && l[i][1] < -0.42 ? 0.5 : 0, l[i][1]); g.rotation.y = l[i][2]; }); }
  function shoeAt(e) { if (here !== 'camera') return null; cast(e); const p = new THREE.Vector3(); return at('camera').shoes.find((g) => ray.ray.distanceToPoint(g.getWorldPosition(p).setY(p.y + 0.04)) < 0.12) || null; }
  function dragShoe(g, e) { cast(e); const q = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.16), new THREE.Vector3()); if (!q) return; const x = Math.max(-1.45, Math.min(1.45, q.x)), z = Math.max(-2.05, Math.min(2.1, q.z)); g.rotation.z += (Math.max(-0.5, Math.min(0.5, (g.position.x - x) * 7)) - g.rotation.z) * 0.3; g.position.set(x, 0.16, z); }
  function dropShoe(g) {
    g.rotation.z = 0; const p = g.position; // sul letto si può, dentro ai mobili no
    p.y = p.x > 0.06 && p.z < -0.42 ? 0.5 : 0; if (!p.y) { if (p.x < 0.06 && p.x > -0.42 && p.z < -1.92) p.z = -1.88; brain.avoid(p, 0.1, PLACES.camera.solid); } play(p.y ? 'cloth' : 'bounce'); care.home.shoes = at('camera').shoes.map((o) => [+o.position.x.toFixed(2), +o.position.z.toFixed(2), +o.rotation.y.toFixed(2)]); save(); if (Math.random() < 0.4) peek(p.clone().setY(p.y + 0.05), !p.y);
  }
  const stashAll = () => { inHand().forEach((t, i) => stash(t, i * 0.4)); ui(); };
  function giveToy(t) {
    leaveZone(); if (t.id === 'palla') { choose('gioca', 'palla'); return; } if (!free()) { ui(); return; } if (brain.room !== 'sotto') brain.place('sotto', -1.0, 1.3);
    brain.wake(); brain.start('gioca', brain.playToy(t.id), true); say(`${care.name} arriva a prenderlo!`); ui();
  }
  $('water').innerHTML = ICON.acqua; $('water').onclick = () => { unlock(); play('tap'); const go = () => { zone = 'ciotola'; openFood(true); ui(); }; if (here === 'sotto') go(); else visit('sotto', { then: go }); };
  $('down').innerHTML = ICON.hand; $('whistle').innerHTML = ICON.fischietto; $('hold').firstElementChild.innerHTML = ICON.palla;
  $('hold').onclick = () => { unlock(); play('tap'); if (moving) return; const t = inHand().at(-1); if (!t) return; const A = PLACES[here].area, x = Math.max(A.x0, Math.min(A.x1, camera.position.x - 0.1)); setToy(t, here, x, 1); t.g.position.set(x, 0.75, 1.9); toss(t, new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.9, -1.5)); ui(); };
  $('where').onclick = () => { unlock(); play('tap'); if (brain.waiting && here !== 'corridoio') { visit('corridoio'); return; } if (brain.room !== here) visit(brain.room); };
  /** Il fischietto: il cane lascia quello che sta facendo e viene da te. */
  $('whistle').onclick = () => {
    unlock(); play('whistle'); if (moving || growing) return; if (brain.naughty && sees()) { caught(); return; } if (!brain.naughty && !free()) return;
    if (here === 'sotto' && brain.trapped) { brain.wake(); if (!brain.waiting) brain.start('su', brain.stuck()); setTimeout(() => { if (here === 'sotto' && brain.trapped && !moving && $('modal').hidden) { io.far('whine'); leftUp(); } }, 650); return; }
    if (brain.asleep) brain.wake(); setTimeout(() => { if (!close && !moving && !zone && !brain.outside && !brain.pour && !growing) { brain.awake = Math.max(brain.awake, 90); brain.start('come', brain.come(here)); ui(); } }, 420);
  };
  function startLesson() {
    play('tap'); if (!free()) { closeModal(); leaveZone(); ui(); return; } closeModal(); tool = open = null; zone = 'scale'; lesson = true; brain.wake(); brain.start('scale', brain.lesson(), true);
    say(`Trascina il dito verso l'alto, tante volte. Quando trema fermati e aspettalo!`); ui();
  }
  /** Beccato sul fatto! */
  function caught() {
    const n = brain.naughty; if (!n || !sees()) return;
    if (n.kind === 'pee') { room.puddle.visible = false; care.gain(10); brain.start('idle', brain.idle()); say('Beccato in tempo! Di corsa in giardino!'); sendOut(); return; }
    const learnt = care.scold(); play('tap'); float('good', innerWidth / 2 - 30, innerHeight * 0.36, 'No!'); brain.start('sorry', brain.sorry());
    say(learnt ? `${care.name} ha imparato: le cose di casa non si mordono!` : `Beccato! ${care.name} ha smesso subito.`); if (learnt) play('grow'); io.changed();
  }
  $('bubble').onclick = () => { unlock(); if (brain.waiting && !brain.naughty) { if (here === 'sotto') leftUp(); else if (sees()) { play('tap'); visit('sotto', { dog: true }); } return; } caught(); };

  // ——— il letto e la cuccia da aggiustare ———
  const rugAt = (e) => { if (close || zone || brain.outside || tool) return null; cast(e); const g = at(here).bite; return g && g.under(ray.ray) ? g : null; };
  function sew(g, d) {
    g.sewn = Math.min(1, (g.sewn || 0) + d * 0.0011); g.set(1, g.sewn); if (now - lastBrush > 0.2) { lastBrush = now; play('brush'); }
    if (g.sewn >= 1) { g.sewn = 0; care.mend(g.id); g.set(0); press.sew = null; $('hand').hidden = true; play('heart'); say('Tutto a posto, come nuovo!'); save(); }
  }
  function buyRug(g) {
    play('tap'); const r = BITTEN[g.id], poor = care.home.coins < r.price, c = modal(`<h2>Che disastro!</h2><p>C'è imbottitura dappertutto: per ${r.name} ce ne vuole di nuova. ${poor ? 'Ti mancano un po\' di monete: torna quando le hai.' : 'La prendi?'}</p>${purse(care)}<button class="main"${poor ? ' disabled style="opacity:.45"' : ''}>Sistema tutto per ${r.price}</button><button class="pill">Dopo</button>`), [yes, no] = c.querySelectorAll('button');
    no.onclick = closeModal; yes.onclick = () => { if (!care.mend(g.id)) return; play('coin'); g.set(0); closeModal(); say('Come nuovo!'); save(); };
  }

  // ——— andare a dormire ———
  function goToBed() {
    const both = care.stairs || brain.room !== 'sotto'; closeModal(); if (!free()) { leaveZone(); ui(); return; } play('tap'); tool = open = null;
    if (both) { if (brain.room !== 'camera') brain.place('camera', -0.5, 0.4); brain.wake(); brain.start('notte', brain.night(), true); } zone = 'letto'; moving = true; ui();
    const n = $('night'); n.querySelector('span').innerHTML = ICON.luna; n.querySelector('h2').textContent = both ? `Buonanotte, ${care.name}` : 'Buonanotte';
    setTimeout(() => { n.hidden = false; void n.offsetWidth; n.classList.add('on'); }, both ? 4200 : 900);
    setTimeout(() => { n.classList.remove('on'); brain.morning = true; moving = false; zone = null; ui(); setTimeout(() => { n.hidden = true; }, 900); const first = care.home.slept !== dayNow(); if (first) { care.home.slept = dayNow(); care.gain(20); if (both) care.give('coccole', 25); } say(both ? `Buongiorno! Tu e ${care.name} avete dormito benissimo.` : `Buongiorno! ${care.name} ti aspetta in soggiorno.`); save(); }, both ? 7800 : 4500);
  }

  // ——— bagnetto ———
  const WASH = [['sponge', 'Insaponalo tutto con la spugna', 'Che schiuma!'], ['doccia', 'Sciacqua via la schiuma', 'Tutto sciacquato!'], ['towel', 'Asciugalo con l\'asciugamano', 'Asciutto e morbido!']];
  let wash0 = 0;
  /** Sciacquato: ora tocca a te farlo scendere. Una manina fa vedere come. */
  function askDown() {
    putAway(); at('bagno').using(''); wash = { step: 1, out: 1, pull: 0, v: 0, total: 1 }; $('stir').firstElementChild.textContent = 'Ora fallo scendere: trascina il dito in giù'; bar(0); const mine = wash; setTimeout(() => { if (wash === mine && !wash.wait) { $('down').hidden = false; care.home.taughtDown = 1; } }, care.home.taughtDown ? 5000 : 500);
  }
  function startBath() {
    leaveZone(); if (rooms.bagno && rooms.bagno.draining) { say('Un attimo: la vasca si sta riempiendo di acqua pulita.'); ui(); return; } if (!care.open('bagno')) { say(`Per il bagnetto serve il bagno di sopra: si apre al livello allenatore ${BATH_LEVEL}.`); ui(); return; }
    if (!care.stairs && care.stage && brain.room === 'sotto') { say(`Il bagno è di sopra, e ${care.name} ha ancora paura delle scale. Prima fagli coraggio!`); ui(); return; }
    if (here !== 'bagno') { visit('bagno', { dog: true, then: startBath }); return; } if (!free()) return; tool = open = null; leave(); if (brain.room !== 'bagno') brain.place('bagno', -0.4, 0.3); brain.wake();
    zone = 'vasca'; brain.start('bagnetto', brain.bathe(), true); washStep(0);
  }
  function washStep(step) { $('down').hidden = true; if (!step) { wash0 = dog.dirtU.value; dog.rinsed(0); at('bagno').cloud(0); } wash = { step, v: 0, total: Math.max(1, at('bagno').foam.children.length) }; $('stir').firstElementChild.textContent = `${step + 1} di 3. ${WASH[step][1]}`; bar(0); tackle(); at('bagno').using(WASH[step][0]); ui(); }
  /** Le cose da bagno in mano: spugna, doccetta, asciugamano. */
  function tackle() {
    putAway(); const step = wash.step, sc = at('bagno').scene, [x, z] = PLACES.bagno.tub; if (step === 2) { gear = makeTowel(sc, care.home.towel, 0.62 + 0.62 * dog.size); gear.drop(dog.neck.getWorldPosition(new THREE.Vector3()).lerp(dog.body.getWorldPosition(new THREE.Vector3()), 0.75).setY(dog.headAt().y + 0.16), dog.root.rotation.y); }
    else { gear = step ? makeShower() : makeSponge(care.home.sponge); sc.add(gear.root); gear.root.scale.setScalar(step ? 1.25 : 1.05 + 0.4 * dog.size); gear.root.position.set(x + 0.34, 0.64, z + 0.4); if (gear.foam) gear.foam.visible = true; }
    Object.assign(gear, { step, p: new THREE.Vector3(x + 0.34, 0.64, z + 0.4), n: new THREE.Vector3(0, 0.5, 0.86).normalize(), v: 0, on: false });
  }
  function putAway() { if (rooms.bagno && !wash) rooms.bagno.using(''); if (!gear) return; if (gear.drop0) gear.drop0(); else { gear.root.removeFromParent(); gear.root.traverse((o) => o.geometry && o.geometry.dispose()); } gear = null; }
  /** Fotogramma per fotogramma: segue il dito, si schiaccia, si posa. */
  function soak(dt) {
    if (!wash) { $('down').hidden = true; if (gear) putAway(); return; } if (wash.out && brain.onMat) washStep(2); if (wash.out && brain.getOut && !brain.inTub && !wash.flushed) { wash.flushed = true; at('bagno').flush(); play('drain'); setTimeout(() => here === 'bagno' && play('water'), 2300); } if (!gear || !(brain.inTub || brain.onMat)) return; const held = press && press.wash && !wash.wait, w = gear.want ??= new THREE.Vector3(), n = gear.wn ??= new THREE.Vector3(), [x, z] = brain.onMat ? [brain.pos.x, brain.pos.z + 0.1] : PLACES.bagno.tub;
    if (held) {
      cast({ clientX: press.lx, clientY: press.ly }); const hit = ray.intersectObjects(dog.parts, false)[0], mid = dog.neck.getWorldPosition(new THREE.Vector3()); if (hit) w.copy(hit.point); else ray.ray.closestPointToPoint(mid, w);
      let best = 9; for (const c of solids(dog, gear.pads ??= [])) { const d = depth(w, c); if (d < best) { best = d; n.copy(exit); } } n.lerp(ray.ray.direction, gear.step === 2 ? -0.35 : -0.75).normalize(); gear.hit = !!hit;
    } else { w.set(x + 0.34, 0.6, z + 0.42); n.set(0.1, 0.55, 0.83).normalize(); gear.hit = false; }
    const k = Math.min(1, dt * 18), was = gear.p.clone(); gear.p.lerp(w, k); gear.n.lerp(n, k).normalize(); gear.v += (Math.min(1, was.distanceTo(gear.p) / (dt || 1) / 1.5) - gear.v) * Math.min(1, dt * 10);
    if (gear.step === 2) { gear.update(dt, dog, held ? gear.p : null, gear.n, null); return; }
    const g = gear.root; if (gear.step === 1) { g.position.copy(gear.p); g.position.y += held ? 0.3 : 0.02; g.position.addScaledVector(ray.ray.direction, held ? -0.06 : 0); g.rotation.set(held ? 0.25 : 1.4, 0, held ? Math.sin(now * 3) * 0.06 : 0.4); gear.flow(now, 0.27); g.children[g.children.length - 1].visible = !!held; return; }
    g.position.copy(gear.p).addScaledVector(gear.n, 0.022); g.up.set(0, 1, 0); g.lookAt(gear.look ??= new THREE.Vector3()); gear.look.copy(g.position).add(gear.n); g.lookAt(gear.look); const s = gear.hit ? 0.35 + gear.v * 0.65 : 0; gear.sq = (gear.sq || 0) + (s - (gear.sq || 0)) * Math.min(1, dt * 14); gear.squash(gear.sq, Math.sin(now * 9) * 0.12 * gear.v);
  }
  function washIn(e, d, dy) {
    if (wash.wait || !(brain.inTub || brain.onMat)) return;
    if (wash.out) { wash.pull = Math.max(0, wash.pull - dy); bar(Math.min(1, wash.pull / 130)); if (wash.pull > 130) { wash.wait = 1; $('down').hidden = true; brain.getOut = true; play('yip', pitch()); } return; }
     cast(e); const bath = at('bagno'), hit = ray.intersectObjects(dog.parts, false)[0], slow = now - lastBrush > 0.17; d = Math.min(d, 60);
    if (wash.step === 1) { const left = bath.rinse(ray.ray, 0.09 + 0.07 * dog.size); brain.wet = 0.35; wash.v = left < 2 ? 1 : 1 - left / wash.total; if (hit) dog.wipe(hit, 0.17 + 0.1 * dog.size, 1); bath.cloud(wash0 * Math.min(1, 0.4 + wash.v * 0.6)); if (slow) { lastBrush = now; play('drops'); const g = float('goccia', e.clientX + (Math.random() - 0.5) * 60, e.clientY + 50); if (wash0 > 0.15 && Math.random() < 1.1 - wash.v) g.classList.add('mud'); } }
    else if (hit) { if (wash.step) wash.v += d * 0.0006; else wash.v += (bath.lather(hit.point, 0.04 + 0.045 * dog.size, wash0 > 0.15 && Math.random() < 0.15 + wash0 * 0.6) ? 0.03 : 0) + d * 0.00008; if (!wash.step) dog.wipe(hit, 0.15 + 0.09 * dog.size, 0.5); if (slow) { lastBrush = now; play('brush'); } }
    bar(Math.min(1, wash.v)); if (wash.v < 1) return;
    play('heart'); cheerAt(innerWidth / 2 - 30, innerHeight * 0.3, WASH[wash.step][2]); const mine = wash; wash.wait = 1; if (wash.step === 1) { bath.dry(); care.give('pulito', 100); save(); }
    setTimeout(() => {
      if (wash !== mine) return; if (wash.step < 2) { if (wash.step) askDown(); else washStep(1); return; }
      wash = null; press = null; zone = null; brain.washed = true; setHand(); putAway(); care.give('coccole', 12); say(`${care.name} profuma di pulito!`); setTimeout(() => hearts(6), 2600); save(); ui();
    }, 800);
  }

  function goTo(z) {
    unlock(); if (growing || moving || brain.pour || brain.outside) return; play('tap');
    const way = { uscita: 'corridoio', versoCamera: 'camera', versoBagno: 'bagno', giu: 'sotto' }[z] || (z === 'scale' && care.stairs && 'corridoio');
    if (way) { if (!care.open(way)) say(`Il bagno si apre al livello allenatore ${BATH_LEVEL}. Tu sei al ${care.level}.`); else visit(way); return; }
    if (z === 'finestra') { leaveZone(); sendOut(); return; }
    if (z === 'giochi') { if (inHand().length) stashAll(); else openCrate(); return; }
    if (z === 'armadio') { openWardrobe(); return; }
    leaveZone(); tool = open = null; zone = z; panTo = 0;
    if (z === 'cucina') cookKey = '';
    if (z === 'scale') scaredStairs();
    if (z === 'vasca') { const c = modal(`<h2>Facciamo il bagnetto?</h2><div class="row"><button class="pill">No</button><button class="main">Sì</button></div>`, true), [no, yes] = c.querySelectorAll('button'); no.onclick = () => { closeModal(); leaveZone(); ui(); }; yes.onclick = () => { play('tap'); closeModal(); startBath(); }; }
    if (z === 'letto') { const c = modal(`<h2>Andiamo a dormire?</h2><div class="row"><button class="pill">No</button><button class="main">Sì</button></div>`, true), [no, yes] = c.querySelectorAll('button'); no.onclick = () => { closeModal(); leaveZone(); ui(); }; yes.onclick = goToBed; }
    if (z === 'ciotola') { drawDecor(); openFood(); }
    if (z === 'porta') { const c = modal('<h2>Vuoi uscire?</h2><div class="row"><button class="pill">No</button><button class="main">Sì</button></div>', true), [no, yes] = c.querySelectorAll('button'); no.onclick = () => { closeModal(); leaveZone(); ui(); }; yes.onclick = leaveHome; }
    ui();
  }
  function touch(k) {
    if (THINGS[k][0] !== zone || pot) return; play('tap');
    if (k === 'frigo') openFridge(); else if (k === 'fornelli') openStove(); else if (k === 'bancone') openBook();
  }
  const readyList = () => Object.keys(care.home.ready).filter((k) => care.home.ready[k] > 0);
  const foodTile = (k, n) => `<span>${ICON[k]}</span>${FOODS[k].name}<em>${n}</em>`;
  function openFridge() {
    play('door'); const { food } = care.home, list = Object.keys(FOODS).filter((k) => food[k] > 0), done = readyList();
    const c = modal(`<h2>In frigo</h2>${list.length ? `<div class="food">${list.map((k) => `<div>${foodTile(k, food[k])}</div>`).join('')}</div>` : '<p>Nessun ingrediente. Li trovi al negozietto, uscendo dalla porta di casa.</p>'}${done.length ? `<h4>Pappe pronte</h4><div class="food">${done.map((k) => `<div><span>${plateIcon(k)}</span>${dishOf(k).name}<em>${care.home.ready[k]}</em></div>`).join('')}</div>` : ''}<button class="main">Chiudi</button><button class="pill">Ricettario</button>`);
    c.querySelector('.main').onclick = closeModal; c.querySelector('.pill').onclick = openBook;
  }
  /** Riempie la ciotola dell'acqua: si vede la brocca che versa, poi si torna alla stanza. */
  function pourWater() {
    closeModal(); if (filling || moving) return; tool = open = null; leave(); zone = 'ciotola'; moving = true; filling = 0.01; $('say').classList.remove('on'); ui();
  }
  function flow(dt) {
    const h = care.home; if (filling) {
      const was = filling; filling += dt; if (was < 0.9 && filling >= 0.9) play('water'); if (filling > 0.9) h.water = Math.min(100, h.water + dt * 62);
      if (filling > 2.9) { filling = 0; h.water = 100; moving = false; leaveZone(); play('heart'); brain.thirst = Math.min(brain.thirst, 6); say(`Acqua fresca per ${care.name}!`); save(); ui(); }
    }
    room.water(h.water / 100, filling ? Math.min(1, filling / 0.8, (2.95 - filling) / 0.35) : 0, filling > 0.9 || (brain.lapping && dog.pose === 'eat') ? now * 26 : 0);
  }
  /** Che cosa mettere nella ciotola: a sinistra la pappa, a destra l'acqua. `thirsty`: aperto dalla goccia. */
  function openFood(thirsty) {
    const { ready, tasty } = care.home, list = readyList(), heart = (k) => (k === 'poltiglia' ? '' : '♥'.repeat(1 + (tasty[k] || 1)));
    const w = Math.round(care.home.water), full = w > 96, c = modal(`<h2>Che cosa gli dai?</h2><div class="serve"><button class="kibble" data-d="crocchette"><span>${ICON.crocchette}</span>Crocchette<small>Buone tutti i giorni <span class="hearts">♥</span></small></button><div class="aqua ${thirsty === true ? 'now' : ''}"><b>Acqua</b><svg viewBox="0 0 32 34" aria-label="Acqua: ${w} su 100"><defs><clipPath id="drop"><path d="${DROP}"/></clipPath></defs><path d="${DROP}" fill="#fff"/><rect clip-path="url(#drop)" x="0" width="32" height="34" y="${(31 - w * 0.28).toFixed(1)}" fill="#4aa3cf"/><path d="${DROP}" fill="none" stroke="#4aa3cf" stroke-width="1.800"/></svg><button id="fill" ${full ? 'disabled' : ''}>${full ? 'Piena' : 'Riempi'}</button></div></div>${list.length ? `<h4>Cucinati da te</h4><div class="menu">${list.map((k) => `<button data-d="${k}"><span class="pic">${plateIcon(k)}</span>${dishOf(k).name}<span class="hearts">${heart(k)}</span><em>${ready[k]}</em></button>`).join('')}</div>` : ''}${list.length < 1 ? '<p>Se cucini tu è molto più contento: tocca due volte la cucina.</p>' : ''}${zone === 'ciotola' ? '<button class="pill" id="recolor">Cambia ciotola</button>' : ''}<button class="pill" id="nofood">Niente</button>`);
    c.querySelector('#fill').onclick = pourWater; c.querySelector('#nofood').onclick = () => { closeModal(); if (zone === 'ciotola') leaveZone(); ui(); };
    if (zone === 'ciotola') c.querySelector('#recolor').onclick = () => { play('tap'); closeModal(); };
    for (const b of c.querySelectorAll('[data-d]')) b.onclick = () => { closeModal(); choose('pappa', b.dataset.d); };
  }

  // ——— in cucina: scegli gli ingredienti, li prepari uno alla volta e vedi che cosa viene ———
  function openBook() {
    play('tap'); const { known } = care.home, all = Object.keys(RECIPES);
    const c = modal(`<h2>Ricettario</h2><p>${known.length} ricette su ${all.length}. Le altre si scoprono provando.</p><div class="recipes book">${[...all.filter((k) => known.includes(k)), ...all.filter((k) => !known.includes(k))].map((k) => { const need = RECIPES[k].sets[0], ok = known.includes(k); return ok ? `<button data-r="${k}"><span>${plateIcon(k)}</span>${RECIPES[k].name}<small>${need.map((f) => FOODS[f].name).join(' e ')}${care.has(need) ? '' : ' (da comprare)'}</small></button>` : `<button class="unknown" aria-disabled="true"><span>${plateIcon(k)}</span>???<small>${FOODS[need[0]].name} e qualcos'altro</small></button>`; }).join('')}</div><button class="main">Chiudi</button>`);
    c.querySelector('.main').onclick = closeModal;
    for (const b of c.querySelectorAll('[data-r]')) b.onclick = () => { const need = RECIPES[b.dataset.r].sets[0]; openStove(care.has(need) ? need : []); };
  }
  function openStove(chosen = []) {
    play('tap'); const { food } = care.home, list = Object.keys(FOODS).filter((k) => food[k] > 0); let picked = [...chosen];
    if (list.length < 2) { const c = modal('<h2>Manca la spesa</h2><p>Per cucinare servono almeno due ingredienti diversi. Esci dalla porta di casa e fai un salto al negozietto.</p><button class="main">Ho capito</button>'); c.querySelector('.main').onclick = closeModal; return; }
    const tip = Object.values(care.home.photos).length || chosen.length ? null : Object.values(RECIPES).map((r) => r.sets[0]).find((s) => care.has(s)); const c = modal(`<h2>Che cosa metti in pentola?</h2><p>${tip ? `Per cominciare: <b>${tip.map((k) => FOODS[k].name).join('</b> e <b>')}</b>. Toccali tutti e due, poi «Cuciniamo!».` : 'Tocca due o tre ingredienti, poi «Cuciniamo!».'}</p><div class="food pickfood">${list.map((k) => `<button data-f="${k}">${foodTile(k, food[k])}</button>`).join('')}</div><button class="main">Cuciniamo!</button><button class="pill quick" hidden>Veloce: solo mescola e impiatta</button><div class="row"><button class="pill">Ricettario</button><button class="pill">Non ora</button></div>`), [book, no] = c.querySelectorAll('.row .pill'), go = c.querySelector('.main'), quick = c.querySelector('.quick');
    const draw = () => { for (const b of c.querySelectorAll('[data-f]')) { b.setAttribute('aria-pressed', picked.includes(b.dataset.f)); b.classList.toggle('lit', !!tip && tip.includes(b.dataset.f) && !picked.includes(b.dataset.f)); } go.classList.toggle('lit', !!tip && picked.length > 1); go.disabled = picked.length < 2; go.style.opacity = go.disabled ? 0.45 : 1; quick.hidden = go.disabled || !care.home.known.includes(combine(picked)); };
    for (const b of c.querySelectorAll('[data-f]')) b.onclick = () => { const k = b.dataset.f; play('tap'); picked = picked.includes(k) ? picked.filter((q) => q !== k) : [...picked, k].slice(-3); draw(); };
    book.onclick = openBook; no.onclick = closeModal; draw();
    const begin = (at) => { closeModal(); play('tap'); pot = { keys: picked, dish: combine(picked), at: 0, good: 0, cuts: 0, turn: 0, done: 0, puff: 0, v: 0, all: 0, rough: 0 }; stepTo(at); }; go.onclick = () => begin(0); quick.onclick = () => begin(picked.length);
  }
  const TELL = { chop: (n) => `${n}: fai scendere il dito su ogni segno bianco`, roll: (n) => `${n}: gira il dito su ogni polpetta`, open: (n) => `${n}: strofina il dito sui baccelli`, egg: (n) => `${n}: tocca ogni uovo due volte`, rinse: (n) => `${n}: gira il dito nell'acqua per sciacquarlo` };
  const CLEAR = { chop: 'Tutto affettato!', roll: 'Polpette fatte!', open: 'Sgranati!', egg: 'Aperte bene!', rinse: 'Pulitissimo!' }, SPOT = { roll: 4, open: 4, egg: 2, rinse: 1 };
  function stepTo(at) {
    const food = pot.keys[at], work = food ? FOODS[food].work : 'pot'; Object.assign(pot, { at, work, spots: Array(SPOT[work] || 0).fill(0), x: 0.16, chop: 0, wait: 0 });
    room.prep.show(food || null); room.cooking(food ? null : pot.dish, 0, 0, pot.keys);
    $('stir').firstElementChild.textContent = `${at + 1} di ${pot.keys.length + 2}. ${food ? TELL[work](FOODS[food].name) : 'Gira il dito nella pentola, piano'}`; bar(0); press = null; ui();
  }
  const bar = (v) => $('stir').style.setProperty('--v', v * 100);
  const cheerAt = (x, y, t) => { float('good', x - 40, y - 60, t); };
  /** Punto del tagliere sotto il dito. */
  const boardAt = (e) => { cast(e); const q = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -room.prep.top), new THREE.Vector3()); return q && room.prep.local(q); };
  function next() { pot.wait = 1; const mine = pot; play('heart'); cheerAt(innerWidth / 2 - 30, innerHeight * 0.38, CLEAR[pot.work]); setTimeout(() => { if (pot === mine) toPot(); }, pot.work === 'egg' ? 1350 : 750); }
  /** Il tagliere si sposta sopra la pentola: con il coltello si butta giù tutto. */
  function toPot() { const food = pot.keys[pot.at]; room.prep.slide.start(food, pot.keys.slice(0, pot.at)); care.home.hands[pot.work] = 1; Object.assign(pot, { work: 'sweep', wait: 0, dz: 0 }); $('stir').firstElementChild.textContent = `${pot.at + 1} di ${pot.keys.length + 2}. ${['uovo', 'riso'].includes(food) ? 'Trascina in giù per versare in pentola' : 'Trascina in giù per buttarlo in pentola'}`; bar(0); press = null; ui(); }
  function chop(e) {
    const q = boardAt(e); if (!q || pot.wait) return; const d = room.prep.cut(q.x); pot.x = q.x; pot.chop = 1; play('shake');
    if (d === null) return; const best = d < 0.012; pot.cuts++; if (best) pot.good++; cheerAt(e.clientX, e.clientY, best ? 'Perfetto!' : 'Bene!');
    const n = room.prep.done.filter(Boolean).length; bar(n / room.prep.marks); if (n >= room.prep.marks) next();
  }
  const BALLS = [[-0.12, -0.06], [0.1, -0.07], [-0.1, 0.08], [0.12, 0.07]], EGGS = [[-0.165, 0.09], [0.165, 0.09]];
  const nearest = (q, list, r) => { let i = -1; list.forEach(([x, z], j) => { const d = Math.hypot(q.x - x, q.z - z); if (d < r) { r = d; i = j; } }); return i; };
  function tapEgg(e) {
    const q = boardAt(e), i = q ? nearest(q, EGGS.map((p, j) => (pot.spots[j] >= 1 ? [9, 9] : p)), 0.3) : -1; if (i < 0 || pot.wait) return;
    pot.spots[i] += 0.5; room.prep.crack(i, pot.spots[i] * 2); play('crack'); bar((pot.spots[0] + pot.spots[1]) / 2); if (pot.spots.every((v) => v >= 1)) next();
  }
  const cookIn = {
    down(e) { press = { sx: e.clientX, sy: e.clientY, y0: e.clientY, armed: true, far: 0 }; if (pot.work === 'chop') { const q = boardAt(e); if (q) pot.x = q.x; } else if (pot.work === 'plate') pot.spot = boardAt(e); },
    move(e) {
      const d = Math.hypot(e.clientX - press.sx, e.clientY - press.sy), dy = e.clientY - press.sy; press.sx = e.clientX; press.sy = e.clientY; press.far += d; if (pot.wait) return;
      if (pot.work === 'chop') {
        const q = boardAt(e); if (q && !pot.chop) pot.x = q.x;
        if (dy < 0) press.y0 = press.armed ? Math.min(press.y0, e.clientY) : press.y0; if (!press.armed && press.low - e.clientY > 22) { press.armed = true; press.y0 = e.clientY; }
        if (!press.armed) press.low = Math.max(press.low, e.clientY); else if (e.clientY - press.y0 > 38) { press.armed = false; press.low = e.clientY; chop(e); }
      } else if (pot.work === 'sweep') pot.dz += dy * 0.0015;
      else if (pot.work === 'plate') pot.spot = boardAt(e);
      else if (pot.work === 'pot') { const [x, y] = onScreen(room.potAt); if (Math.hypot(e.clientX - x, e.clientY - y) < 130) stir(Math.min(d, 60), e); }
      else if (pot.work !== 'egg') {
        const q = boardAt(e), rice = pot.work === 'rinse', i = q ? nearest(q, rice ? [[0, 0]] : BALLS, rice ? 0.16 : 0.085) : -1; if (i < 0 || pot.spots[i] >= 1) return;
        let p = pot.spots[i] + Math.min(d, 60) * (rice ? 0.0007 : 0.002); if (p > 0.94) p = 1; pot.spots[i] = p; pot.turn += d * 0.02;
        if (rice) room.prep.rinse(p, pot.turn); else if (pot.work === 'roll') room.prep.roll(i, p, pot.turn); else room.prep.open(i, p);
        if (now - lastBrush > 0.2) { lastBrush = now; play(rice ? 'brush' : 'munch'); } if (p >= 1 && !rice) { play('heart'); cheerAt(e.clientX, e.clientY, pot.work === 'roll' ? 'Tonda!' : 'Aperto!'); }
        const sum = pot.spots.reduce((a, b) => a + b, 0) / pot.spots.length; bar(sum); if (sum >= 1) next();
      }
    },
    up(e) { const p = press; press = null; pot.spot = null; if (p && p.far < 14 && e.type !== 'pointercancel') { if (pot.work === 'chop') chop(e); else if (pot.work === 'egg') tapEgg(e); } },
  };
  function stir(d, e) {
    if (pot.wait) return;
    // Troppo in fretta schizza: conta quanta strada hai fatto con calma
    const t = e.timeStamp, dt = Math.max(4, t - (pot.t || t - 16)); pot.t = t; if (dt < 200) pot.v += (d / dt * 1000 - pot.v) * 0.12; pot.all += d; if (pot.v > 1500) { pot.rough += d; if (!(now - pot.told < 1.4)) { pot.told = now; cheerAt(innerWidth / 2, innerHeight * 0.34, 'Piano!'); } }
    pot.turn += d * 0.02; pot.done = Math.min(1, pot.done + d * 0.0005); room.cooking(pot.dish, pot.turn, pot.done, pot.keys); bar(pot.done);
    if (now - lastBrush > 0.22) { lastBrush = now; play('brush'); }
    if (pot.done >= 1) finish();
  }
  /** La pentola è pronta: si versa nel piatto. */
  function finish() {
    const calm = 1 - pot.rough / pot.all, score = pot.cuts ? 0.6 * pot.good / pot.cuts + 0.4 * calm : calm, stars = score > 0.7 ? 3 : score > 0.4 ? 2 : 1, got = care.cook(pot.keys, stars); save(); if (!got) { leaveZone(); ui(); return; }
    Object.assign(care.home.hands, { sweep: 1, pot: 1 }); Object.assign(pot, { got, stars, wait: 1 }); play('heart'); cheerAt(innerWidth / 2 - 30, innerHeight * 0.34, 'Cotto a puntino!'); const mine = pot;
    setTimeout(() => { if (pot !== mine) return; room.cooking(null); room.prep.plate(pot.keys, got.dish); Object.assign(pot, { work: 'plate', wait: 0, spot: null }); room.prep.plating.land = () => { if (now - lastBrush > 0.09) { lastBrush = now; play('plop'); } }; press = null; $('stir').firstElementChild.textContent = `${pot.keys.length + 2} di ${pot.keys.length + 2}. Tieni il dito sul piatto per versare`; bar(0); ui(); }, 800);
  }
  /** Piatto finito: fogliolina, clic e foto. */
  function snap() {
    const mine = pot, { plating } = room.prep, mush = pot.got.dish === 'poltiglia', neat = plating.neat(); pot.wait = 1; if (pot.stars === 3 && !mush) { plating.garnish(); play('heart'); }
    setTimeout(() => {
      if (pot !== mine) return; const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(27, 1, 0.05, 5), sun = new THREE.DirectionalLight('#fff4e0', 2.5), cloth = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshStandardMaterial({ color: mush ? '#c9c6a8' : '#f2c9a0', roughness: 1 })), home2 = plating.dish.parent; plating.tidy(true); care.home.plates[pot.got.dish] = plating.save(pot.keys, pot.got.dish);
      s.background = new THREE.Color('#f2c9a0'); sun.position.set(-0.7, 1.5, 0.5); sun.castShadow = true; sun.shadow.mapSize.set(512, 512); Object.assign(sun.shadow.camera, { left: -0.3, right: 0.3, top: 0.3, bottom: -0.3, near: 0.1, far: 4 }); sun.shadow.bias = -0.001; cloth.rotation.x = -Math.PI / 2; cloth.receiveShadow = true; s.add(sun, new THREE.HemisphereLight('#fff', '#e6b78c', 1.7), cloth, plating.dish); cam.position.set(0, 0.6, 0.47); cam.lookAt(0, 0.008, 0);
      const pr = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(200, 200, false); renderer.render(s, cam); const url = canvas.toDataURL('image/jpeg', 0.82); renderer.setPixelRatio(pr); resize(); home2.add(plating.dish); plating.tidy(false); sun.shadow.map?.dispose(); cloth.geometry.dispose();
      care.home.photos[pot.got.dish] = url; play('photo'); const f = document.createElement('div'); f.className = 'flash'; document.body.append(f); setTimeout(() => f.remove(), 500); care.home.hands.plate = 1; const { got, stars } = pot; setTimeout(() => { if (pot === mine) served(got, stars, neat); }, 420);
    }, pot.stars === 3 && !mush ? 650 : 250);
  }
  function served({ dish, fresh }, stars, neat) {
    pot = null; press = null; room.cooking(null); room.prep.show(null); save(); ui(); const mush = dish === 'poltiglia', name = dishOf(dish).name; play(mush ? 'splat' : 'grow'); const style = neat > 0.72 ? 'Impiattato da chef' : neat > 0.5 ? 'Impiattato alla buona' : 'Impiattato... con fantasia';
    const c = modal(`<figure class="polaroid"><img src="${care.home.photos[dish]}" alt=""><figcaption>${name}</figcaption></figure>${fresh ? '<h2>Ricetta nuova!</h2>' : ''}${mush ? '<p>Questi ingredienti insieme non ci stanno proprio. Prova a cambiarne uno!</p>' : `<div class="stars">${[1, 2, 3].map((i) => `<span class="${i <= stars ? 'on' : ''}">${ICON.stella}</span>`).join('')}</div><p>${style}. In frigo ci sono tre porzioni.</p>`}<button class="main">${mush ? 'Fagliela assaggiare' : 'Dagliela subito'}</button><button class="pill">Dopo</button>`), [yes, no] = c.querySelectorAll('button');
    yes.onclick = () => { closeModal(); choose('pappa', dish); }; no.onclick = closeModal;
  }
  /** Decora la casa: la stanza resta ferma, un pallino su ogni cosa che si può cambiare. Le porte portano alle altre stanze. */
  let dot = null;
  const DOTS = {
    sotto: [['wall', 'Pareti', [0.42, 1.98, -2.9], [[0.1, 1.9, 1.9], [0.1, 1.1, -2.9], 52]], ['floor', 'Pavimento', [-1.05, 0, 0.25], [[-0.45, 2.3, 3.6], [-0.5, -0.5, 0.2], 52]], ['tint', 'Sgabelli e tappeto', [0.62, 0.62, 0.42], [[0.1, 1.5, 2.6], [0.6, 0.05, 0], 46]], ['cuccia', 'Cuccia', [0.32, 0.22, 2.25], [[0.12, 1.5, 4.2], [0.3, -0.35, 2.25], 42]], ['ciotola', 'Ciotola', [-0.4, 0.16, 0], [[-0.2, 1.1, 1.9], [-0.25, -0.25, 0], 38]], ['yard', 'Giardino', [1.5, 1.25, 1.1], [[2.1, 1.5, 1.6], [5.0, 0.35, 0.72], 50]], ['go', 'corridoio', [-1.95, 1.5, -1.9]]],
    camera: [['wall', 'Pareti', [-0.62, 1.9, -2.4], [[-0.2, 1.7, 1.9], [-0.1, 0.9, -2.4], 50]], ['floor', 'Pavimento', [-0.55, 0, -0.55], [[-0.2, 2.1, 2.7], [-0.2, -0.5, -0.5], 52]], ['tint', 'Coperta', [0.72, 0.55, -1.0], [[-0.05, 1.7, 1.2], [0.62, 0, -1.4], 46]], ['drape', 'Tende', [1.02, 1.62, -2.3], [[0.5, 1.6, 0.5], [0.72, 1.15, -2.3], 42]], ['frame', 'Finestra', [0.72, 1.1, -2.35], [[0.5, 1.6, 0.5], [0.72, 1.15, -2.3], 42]], ['rug', 'Tappetino', [0, 0, 0], null], ['go', 'corridoio', [-1.14, 1.15, -2.4]]],
    bagno: [['wall', 'Pareti', [-0.35, 2.05, -2.4], [[-0.1, 1.7, 1.9], [0, 0.9, -2.4], 50]], ['frame', 'Finestra', [0.72, 1.62, -2.35], [[0.4, 1.6, 0.4], [0.6, 1.15, -2.3], 44]], ['tint', 'Piastrelle', [-0.1, 0, 0.35], [[-0.2, 2.1, 2.8], [-0.2, -0.5, -0.3], 52]], ['towel', 'Asciugamano', [-0.52, 1.3, -2.3], [[-0.4, 1.45, -0.5], [-0.52, 0.98, -2.3], 40]], ['sponge', 'Spugna', [PERCH[0], 0.42, PERCH[2]], [[-0.42, 0.95, -0.45], [-0.5, 0.22, -1.62], 36]], ['go', 'corridoio', [-1.14, 1.15, -2.4]]],
    corridoio: [['wall', 'Pareti', [0.1, 1.75, -2.4], [[-0.1, 1.6, 1.6], [0.1, 0.9, -2.4], 50]], ['floor', 'Pavimento', [0.95, 0, 0.75], [[-0.1, 2.1, 2.5], [0.3, -0.6, 0], 52]], ['tint', 'Passatoia', [-0.1, 0.02, -0.9], [[-0.1, 1.8, 1.5], [0, -0.4, -1], 50]], ['go', 'camera', [-0.62, 1.0, -2.4]], ['go', 'bagno', [1.35, 1.0, -1.5]], ['go', 'sotto', [-1.0, 0.1, 0.1]]],
  };
  /** Tutti i pallini della stanza dove sei, mobili compresi: [che cosa, nome, dove, inquadratura]. */
  const dotList = () => [...DOTS[here].filter(([k]) => k !== 'rug'), ...Object.keys(NOOK).filter((k) => NOOK[k][here]).map((k) => { const [x, y, z] = NOOK[k][here], up = y > 0.5, h = { pianta: 0.62, tappeto: 0.03, pouf: 0.3, lampada: 1.3 }[k] || 0; return [`decor:${k}`, GOODS[`decor:${k}`].name, [x, y + h, z + (up ? 0.12 : 0)], up ? [[x * 0.75, y + 0.05, z + 2.3], [x, y - 0.35, z], 42] : [[x * 0.6 - 0.1, 1.35, z + 2.5], [x, h * 0.55 - 0.32, z], 40]]; })];
  function openDecora(to = here) {
    const go = () => { zone = 'decora'; dot = null; drawDots(); $('wardrobe').innerHTML = ''; ui(); if (!care.home.taught9) { care.home.taught9 = 1; say('Tocca un pallino per cambiare quella cosa. Le frecce portano nelle altre stanze.'); } };
    if (to === 'bagno' && !care.open('bagno')) { say(`Il bagno si apre al livello allenatore ${BATH_LEVEL}. Tu sei al ${care.level}.`); return; } closeModal();
    if (to === here) { if (brain.outside || moving || growing || brain.pour) return; leaveZone(); tool = open = null; leave(); go(); } else visit(to, { then: go, force: true });
  }
  function drawDots() {
    const el = $('spots'); el.innerHTML = dotList().map(([k, n], i) => `<button data-i="${i}" class="${k === 'go' || k === 'yard' ? 'go' : k.startsWith('decor:') && !care.owns(k) ? 'no' : ''}" aria-label="${k === 'go' ? ROOMS[n] : n}">${k === 'go' || k === 'yard' ? `<b>${ICON.avanti}</b>${ROOMS[n] || n}` : '<i></i>'}</button>`).join('');
    for (const b of el.children) b.onclick = () => { const d = dotList()[+b.dataset.i]; play('tap'); if (d[0] === 'go') openDecora(d[1]); else pickDot(d); };
  }
  /** Sceglie un pallino (o torna a vederli tutti). */
  function pickDot(d) { dot = d; $('say').classList.remove('on'); if (d) drawHome(); else drawDots(); ui(); }
  /** In cucina ogni cosa ha la sua etichetta: si capisce subito che cosa toccare. */
  const TAGS = [['frigo', 'Frigo', [1.18, 1.25, -2.2]], ['fornelli', 'Cuciniamo!', [0.1, 1.42, -2.55]], ['bancone', 'Ricettario', [0.5, 1.12, -0.5]]];
  { const el = $('kitchen'); el.innerHTML = TAGS.map(([k, n]) => `<button data-k="${k}">${n}</button>`).join(''); for (const b of el.children) b.onclick = () => { unlock(); touch(b.dataset.k); }; }
  function kitchenTags() {
    const el = $('kitchen'), on = zone === 'cucina' && !pot && !moving && $('modal').hidden; el.hidden = !on; if (!on) return; const v = new THREE.Vector3();
    [...el.children].forEach((b, i) => { const [x, y] = onScreen(v.set(...TAGS[i][2])), h = b.offsetWidth / 2 + 6; b.classList.toggle('lit', i === 1 && !Object.keys(care.home.photos).length && !guiding()); b.style.transform = `translate(${Math.max(h, Math.min(innerWidth - h, x))}px,${y}px) translate(-50%,-50%)`; });
  }
  /** I pallini seguono le cose sullo schermo. */
  function placeDots() {
    const el = $('spots'), on = zone === 'decora' && !dot && !moving && $('modal').hidden; el.hidden = !on; if (!on) return; const list = dotList(), v = new THREE.Vector3(), put = [];
    [...el.children].forEach((b, i) => { let [x, y] = onScreen(v.set(...list[i][2])); const half = b.offsetWidth / 2 + 4; x = Math.max(half, Math.min(innerWidth - half, x)); y = Math.max(96, Math.min(innerHeight - 40, y)); for (const [a, c, h] of put) if (Math.abs(a - x) < h + half - 12 && Math.abs(c - y) < 42) y = c + (y < c ? -43 : 43); put.push([x, y, half]); b.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; });
  }
  /** Il riquadro in basso: solo le scelte per la cosa toccata; in grigio quelle che ancora non hai. */
  function drawHome() {
    if (!dot) return; const h = care.home, w = $('wardrobe'), L = (h.look[here] ||= {}), [part, name] = dot, has = (id) => care.owns(id), lock = `<em>${ICON.lucchetto}</em>`;
    // Ogni scelta: [chiave, nome, disegno, cosa serve per averla, è quella di adesso?]
    const ink = (now2, free, shade = (k) => COLORS[k]) => [...(free ? [['', 'Come prima', '<b>×</b>', null, !now2]] : []), ...Object.keys(COLORS).map((k) => [k, k[0].toUpperCase() + k.slice(1), `<i style="--c:${shade(k)}"></i>`, k === now2 ? null : `color:${k}`, now2 === k])];
    const wood = (k) => { const [a, b, c] = k ? FLOORS[k] : ['#dcb98d', '#e0be93', '#d8b487']; return `<i style="--c:linear-gradient(90deg,${a} 32%,${b} 32% 65%,${c} 65%)"></i>`; }, linen = (all, what) => (shoot(Object.keys(all).map((k) => `${what}:${k}`)), Object.keys(all)).map((k) => [k, all[k][0], `<img alt="" src="${shot(`${what}:${k}`)}">`, k === 'azzurro' || k === 'classica' ? null : `${what}:${k}`, h[what] === k]);
    let list, set, extra = null, pick2 = (k) => { h.shape = k; };
    if (part === 'floor') { list = ['', 'noce', 'grigio', 'ciliegio'].map((k) => [k, k ? k[0].toUpperCase() + k.slice(1) : 'Chiaro', wood(k), k ? `floor:${k}` : null, (L.floor || '') === k]); set = (k) => { L.floor = k || undefined; }; }
    else if (part === 'towel') { list = linen(TOWELS, 'towel'); set = (k) => { h.towel = k; }; } else if (part === 'sponge') { list = linen(SPONGES, 'sponge'); set = (k) => { h.sponge = k; }; }
    else if (part === 'ciotola') { list = ink(h.bowl); set = (k) => { h.bowl = k; }; extra = [['', 'Solo ciotola', '<b>×</b>', null, !care.feeds], ['si', 'Con il distributore', `<b class="icona">${ICON.crocchette}</b>`, 'up:dispenser', care.feeds]]; pick2 = (k) => { h.feeder = !!k; }; }
    else if (part === 'yard') { const have = has('yard:casetta'), k = h.kennel ?? 'corallo'; list = have ? [['', 'Niente', '<b>×</b>', null, !k], ...ink(k)] : [['corallo', 'Cuccia di legno', `<img alt="" src="${shot('yard:casetta')}">`, 'yard:casetta', false]]; set = (q) => { h.kennel = q; }; }
    else if (part === 'cuccia') { list = ink(h.bed); set = (k) => { h.bed = k; }; extra = Object.entries(SHAPES).map(([k, n]) => [k, n, `<b class="bed ${k}"></b>`, k === h.shape ? null : `shape:${k}`, h.shape === k]); }
    else if (part.startsWith('decor:')) {
      const k = part.slice(6), at2 = h.decor[k]; list = has(part) ? [['', 'Niente', '<b>×</b>', null, at2 !== here], [k, name, `<img alt="" src="${shot(part)}">`, null, at2 === here]] : [[k, name, `<img alt="" src="${shot(part)}">`, part, false]];
      set = (q) => { const old = h.decor[k]; if (q) h.decor[k] = here; else if (old === here) delete h.decor[k]; if (q && old && old !== here && rooms[old]) { paintRoom(old, rooms[old]); say(`${name}: era in ${ROOMS[old].toLowerCase()}, adesso è qui.`); } else if (q && k === 'mensola' && !Object.keys(h.finds).length) say('Qui finiscono i tesori che trova in passeggiata.'); };
    } else { list = ink(L[part] || '', true, part === 'wall' ? onWall : undefined); set = (k) => { L[part] = k || undefined; }; }
    const tiles = (all, at) => `<div class="tiles">${all.map(([k, n, art, need, on]) => { const no = need && !has(need); return `<button data-${at}="${k}" class="${no ? 'no' : ''}" aria-pressed="${!!on}" aria-disabled="${!!no}">${art}<span>${n}</span>${no ? lock : ''}</button>`; }).join('')}</div>`;
    const keep = [...w.querySelectorAll('.tiles')].map((e) => e.scrollLeft); w.innerHTML = `<h3>${part === 'yard' ? 'Cuccia in giardino' : name}</h3>${extra ? tiles(extra, 's') : ''}${tiles(list, 'k')}`; w.querySelectorAll('.tiles').forEach((e, i) => { e.scrollLeft = keep[i] || 0; });
    const done = () => { furnish(); paintRoom(here, at(here)); if (here !== 'corridoio' && rooms.corridoio) paintRoom('corridoio', rooms.corridoio); play('heart'); save(); drawHome(); };
    const wire = (all, at, f) => { for (const b of w.querySelectorAll(`[data-${at}]`)) b.onclick = () => { const o = all.find(([k]) => k === b.dataset[at]); if (o[3] && !has(o[3])) { shopOnly(o[3]); return; } f(o[0]); done(); }; };
    wire(list, 'k', set); if (extra) wire(extra, 's', pick2);
  }
  /** La ciotola: i colori. La cuccia si cambia solo da «Decora la casa». */
  function drawDecor() {
    const h = care.home, w = $('wardrobe'), lock = (k) => !care.owns(`color:${k}`) && k !== h.bowl;
    w.innerHTML = `<h3>La ciotola</h3>${dyes(h.bowl, COLORS, 'Ciotola', lock)}<button class="main">Dagli la pappa</button>`;
    for (const b of w.querySelectorAll('[data-c]')) b.onclick = () => { if (lock(b.dataset.c)) { shopOnly(`color:${b.dataset.c}`); return; } h.bowl = b.dataset.c; furnish(); play('heart'); save(); drawDecor(); };
    w.querySelector('.main').onclick = () => openFood();
  }
  const furnish = () => { room.upgrade((k) => (k === 'up:dispenser' ? care.feeds : care.owns(k)), Math.round(Math.min(0.88, Math.max(0.42, dog.duckTop + (care.outfit.head ? 0.21 : 0.11))) * 50) / 50); room.setBed(care.home.shape, care.home.bed); room.parts.bed.scale.setScalar(Math.max(0.74, Math.min(1.14, 0.36 + 0.78 * dog.size))); room.setBowl(care.home.bowl); room.setKennel(care.owns('yard:casetta') ? COLORS[care.home.kennel ?? 'corallo'] || null : null, dog.size); if (rooms.bagno) { rooms.bagno.setTowel(care.home.towel); rooms.bagno.setSponge(care.home.sponge); } };
  /** Dalla porta di casa: dove andiamo? */
  function leaveHome() {
    if (!free()) { closeModal(); leaveZone(); ui(); return; }
    const place = (i, n, later) => `<button data-to="${i}" aria-disabled="${!!later}"><span>${ICON[i]}</span>${n}${later ? '<small>Presto</small>' : ''}</button>`;
    const c = modal(`<h2>Dove andiamo?</h2><div class="places">${place('passeggiata', 'Passeggiata')}${place('negozio', 'Negozietto')}${place('canile', 'Canile')}${place('pensione', 'I tuoi cani')}</div><button class="pill">Resto a casa</button>`);
    const stay = () => { closeModal(); leaveZone(); ui(); }; c.querySelector('.pill').onclick = stay;
    for (const b of c.querySelectorAll('[data-to]')) b.onclick = () => {
      play('tap'); if (b.dataset.to === 'passeggiata') { closeModal(); save(); brain.putDown(); travel('Guinzaglio e via!', care.breed, () => { dropHome(); openWalk(care); }); return; }
const to = b.dataset.to, tell = (h, t) => { const k = modal('<h2></h2><p></p><button class="main">Ho capito</button>'); k.querySelector('h2').textContent = h; k.querySelector('p').textContent = t; k.querySelector('.main').onclick = leaveHome; };
      if (to === 'canile' && !litter(care).length) { const next = Object.keys(BREED_LEVEL).filter((q) => BREED_LEVEL[q] > care.level).sort((p, q) => BREED_LEVEL[p] - BREED_LEVEL[q])[0]; tell(next ? 'Per ora li hai tutti!' : 'Li hai trovati tutti!', next ? `Al livello ${BREED_LEVEL[next]} arriva una razza nuova.` : 'Hai un cane per ogni razza. Che famiglia!'); return; }
      if (to === 'pensione') { openDogs(); return; }
      closeModal(); save(); brain.putDown(); travel(to === 'negozio' ? 'Si va al negozietto' : 'Si va al canile', care.breed, () => { dropHome(); if (to === 'negozio') openMarket(care); else openKennel(care); });
    };
  }

  /** I tuoi cani: sono salvati qui con tutto quello che sanno, e si costruiscono solo quando tornano a casa. */
  function openDogs() {
    const list = [...care.pension].sort((a, b) => BREED_LEVEL[a.breed] - BREED_LEVEL[b.breed]), total = Object.keys(BREED_LEVEL).length;
    const c = modal(`<h2>I tuoi cani</h2><p>${list.length ? 'Tocca chi vuoi riportare a casa.' : 'Quando adotti un altro cane al canile, lo trovi qui e puoi scambiarli quando vuoi.'}</p><div class="album dogs"><button class="mine" data-i="-1"><img alt="" src="${PORTRAITS[care.breed]}"><b></b><small>A casa con te</small></button>${list.map((d, i) => `<button data-i="${i}"><img alt="" src="${PORTRAITS[d.breed]}"><b></b><small>${STAGES[d.stage].name}</small></button>`).join('')}</div><small>${new Set([care, ...list].map((d) => d.breed)).size} razze su ${total}</small><button class="main">Indietro</button>`);
    c.querySelector('.main').onclick = leaveHome;
    for (const q of c.querySelectorAll('[data-i]')) { const d = list[+q.dataset.i]; q.querySelector('b').textContent = (d || care).name; q.onclick = () => { play('tap'); if (d) askSwap(d); }; }
  }
  function askSwap(d) {
    const known = Object.values(d.skills).filter((v) => v >= 100).length, k = modal(`<div class="who-card"><img alt="" src="${PORTRAITS[d.breed]}"><h2></h2><p>${TRAITS[d.breed].breed}, ${STAGES[d.stage].name.toLowerCase()}</p></div><p></p><button class="main">Portalo a casa</button><button class="pill">Indietro</button>`), [ok, no] = k.querySelectorAll('button');
    k.querySelector('h2').textContent = d.name; k.querySelectorAll('p')[1].textContent = `${known ? `Sa ${known === 1 ? 'un comando' : `${known} comandi`}. ` : ''}${care.name} prende il suo posto qui e lo ritrovi com'è adesso.`;
    no.onclick = () => { play('tap'); openDogs(); };
    ok.onclick = () => { play('tap'); closeModal(); save(); brain.putDown(); travel(`Arriva ${d.name}!`, d.breed, () => { dropHome(); openHome(swap(care, d, Date.now()), false); }); };
  }

  function menu() {
    unlock(); play('tap');
    const prova = !!care.home.prova, finta = !!care.home.finta && !!keep.get();
    const c = modal(`${coach()}<p>${purse(care)}</p><button class="main" id="decora">Decora la casa</button><button class="pill" id="breeds">Le razze: ${Object.values(BREED_LEVEL).filter((l) => l <= care.level).length} su ${Object.keys(BREED_LEVEL).length}</button><button class="pill" id="finds">Tesori: ${Object.keys(care.home.finds).length} su ${Object.keys(FINDS).length}</button><div class="row"><button class="pill">Suoni: ${sound.on ? 'sì' : 'no'}</button><button class="pill" id="music">Musica: ${music.on ? 'sì' : 'no'}</button></div><button class="pill" id="help">Rivedi la guida</button><div class="row"><button class="pill" id="all" aria-pressed="${prova || finta}">${finta ? 'Torna alla mia partita' : `Sblocca tutto: ${prova ? 'sì' : 'no'}`}</button>${prova ? '' : '<button class="pill" id="anew">Schermata iniziale</button>'}</div>${finta ? '<p>Questa è una prova: la tua partita vera è al sicuro.</p>' : ''}${prova ? '<p>Stai provando su una copia: quando spegni «Sblocca tutto» torni a com\'eri prima.</p>' : ''}${prova ? '<div class="row"><button class="pill" id="tools-prova">Strumenti di prova</button></div>' : ''}<button class="main">Continua</button><small>Versione 1.${VERSION}</small>`);
    const [album, , snd, mus] = c.querySelectorAll('.pill'), all = c.querySelector('#all'); c.querySelector('#help').onclick = () => { play('tap'); closeModal(); startGuide(); }; if (c.querySelector('#anew')) c.querySelector('#anew').onclick = () => { play('tap'); save(); reopen(false); }; c.querySelector('#decora').onclick = () => { play('tap'); openDecora(); }; c.querySelector('#finds').onclick = () => openFinds(care); album.onclick = openAlbum; c.querySelector('.main:not(#decora)').onclick = closeModal; all.onclick = finta ? () => { play('tap'); backToReal(); } : prova ? lockAgain : unlockAll;
    snd.onclick = () => { sound.on = !sound.on; care.mute = !sound.on; snd.textContent = `Suoni: ${sound.on ? 'sì' : 'no'}`; save(); };
    mus.onclick = () => { setMusic(!music.on); mus.textContent = `Musica: ${music.on ? 'sì' : 'no'}`; };
    if (prova) c.querySelector('#tools-prova').onclick = provaTools;
  }
  /** Chi è: la scheda del cane, toccando la faccina. */
  function dogCard() {
    unlock(); play('tap'); if (growing) return; const t = care.trait, days = Math.max(1, Math.floor((Date.now() - care.born) / 864e5) + 1), known = Object.values(care.skills).filter((v) => v >= 100).length, grown = care.info.grow === Infinity;
    const guess = () => { const c = care.clue || []; return c.length ? `${c.map((q) => FOODS[q].name.toLowerCase()).join(', ')} e...?` : 'da scoprire'; };
    const c = modal(`<div class="who-card"><img alt="" src="${PORTRAITS[care.breed]}"><h2></h2><p>${t.breed}, ${care.info.name.toLowerCase()}</p></div><div class="meters">${care.wants.map((k) => `<span>${NEEDS[k]}</span><i style="--v:${care.needs[k]}${care.needs[k] < 35 ? ';--c:var(--coral)' : ''}"></i>`).join('')}${grown ? '' : `<span>Crescita</span><i style="--v:${care.progress * 100};--c:var(--sun)"></i>`}</div><div class="trait"><b>${t.name}</b>${t.does} In giardino ${t.out}.</div>${care.manners < 100 ? `<div class="meters"><span>Buone maniere</span><i style="--v:${care.manners}"></i></div>` : ''}<p>Scale: <b>${care.stairs ? 'le sa fare' : !care.stage ? 'è ancora piccolo' : care.nerve ? 'sta imparando' : 'ha paura'}</b>. Piatto preferito: <b>${care.loved ? dishOf(t.loves).name.toLowerCase() : guess()}</b></p><small>Insieme da ${days} ${days === 1 ? 'giorno' : 'giorni'}, sa ${known} ${known === 1 ? 'comando' : 'comandi'} su ${Object.keys(SKILLS).length}</small><button class="main">Chiudi</button>`);
    c.querySelector('h2').textContent = care.name; c.querySelector('.main').onclick = closeModal;
  }
  /** L'album delle razze: quelle ancora chiuse sono solo un'ombra. */
  function openAlbum() {
    play('tap'); const list = Object.keys(BREED_LEVEL), mine = (b) => [care, ...care.pension].filter((d) => d.breed === b), open = (b) => care.level >= BREED_LEVEL[b] || mine(b).length;
    const c = modal(`<h2>Le razze</h2><div class="album">${list.map((b) => `<button data-b="${b}" class="${open(b) ? (mine(b).length ? 'mine' : '') : 'shut'}"><img alt="" src="${PORTRAITS[b]}">${open(b) ? TRAITS[b].breed : `Livello ${BREED_LEVEL[b]}`}</button>`).join('')}</div><button class="main">Chiudi</button>`);
    c.querySelector('.main').onclick = closeModal;
    for (const q of c.querySelectorAll('[data-b]')) q.onclick = () => {
      play('tap'); const b = q.dataset.b; if (!open(b)) { say(`Questa razza si sblocca al livello allenatore ${BREED_LEVEL[b]}. Tu sei al ${care.level}.`); return; }
      const t = TRAITS[b], own = mine(b), k = modal(`<div class="who-card"><img alt="" src="${PORTRAITS[b]}"><h2>${t.breed}</h2></div><div class="trait"><b>${t.name}</b>${t.does} In giardino ${t.out}.</div><p>${BREEDS[b].text}</p><small></small><button class="main">Indietro</button>`);
      k.querySelector('small').textContent = own.length ? `È con te: ${own.map((d) => d.name).join(', ')}` : 'Lo trovi al canile, tra i cuccioli del giorno.'; k.querySelector('.main').onclick = openAlbum;
    };
  }
  // ——— «Sblocca tutto»: si gioca su una copia, la partita vera resta da parte ———
  function unlockAll() {
    play('tap'); save();
    if (!keep.set(localStorage.getItem(KEY))) { closeModal(); say('Non riesco a mettere al sicuro la partita: meglio non provare.'); return; }
    closeModal(); dropHome(); openHome(trial(care, Date.now()), false); setTimeout(() => say('Tutto sbloccato! Ripremi il pulsante nel menu per tornare com\'eri.'), 1200);
  }
  function lockAgain() {
    play('tap'); const real = keep.get(); if (!real) { closeModal(); say('Non trovo la partita vera.'); return; }
    fakeHour = null; closeModal(); dropHome(); const back = new Care({ ...real, last: Date.now() }); store.save(back); keep.clear(); openHome(back, false); setTimeout(() => say(`Sei di nuovo al livello ${back.level}, con il vero ${back.name}.`), 1200);
  }
  function provaTools() {
    const c = modal(`<h2>Strumenti di prova</h2><div class="row">${STAGES.map((g, i) => `<button class="pill" data-age="${i}">${g.name}</button>`).join('')}</div><div class="row"><button class="pill" data-do="fame">Affamato e sporco</button><button class="pill" data-do="pipi">Gli scappa</button><button class="pill" data-do="sete">Acqua quasi finita</button><button class="pill" data-do="bene">Sta benissimo</button><button class="pill" data-do="ora">${fakeHour === 23 ? 'Torna l\'ora vera' : fakeHour === null ? 'Fai giorno' : 'Fai notte'}</button><button class="pill" data-do="guaio">Combina un guaio</button><button class="pill" data-do="strano">Fai una cosa strana</button><button class="pill" data-do="liv1">Livello 1</button><button class="pill" data-do="liv10">Livello ${TOP_LEVEL}</button></div><button class="main">Chiudi</button>`);
    c.querySelector('.main').onclick = closeModal; const again = () => { closeModal(); save(); dropHome(); openHome(new Care(JSON.parse(JSON.stringify(care))), false); };
    for (const b of c.querySelectorAll('[data-age]')) b.onclick = () => { care.stage = +b.dataset.age; care.growth = 0; again(); };
    for (const b of c.querySelectorAll('[data-do]')) b.onclick = () => {
      const k = b.dataset.do; play('tap');
      if (k === 'fame') Object.assign(care.needs, { fame: 15, pulito: 8 }); else if (k === 'pipi') { care.bladder = 70; care.toilet = Math.min(care.toilet, 50); } else if (k === 'bene') for (const q in care.needs) care.needs[q] = 95;
      else if (k === 'sete') { care.home.water = 30; brain.thirst = 0; } else if (k === 'guaio') { const id = io.toChew(brain.room); if (id && !brain.busy) { brain.wake(); brain.start('chew', brain.chew(id)); } } else if (k === 'strano') { if (!brain.busy && !brain.outside) { brain.wake(); brain.start('odd', brain.odd(['backflip', 'trottola', 'ballo', 'gambero', 'fantasma', 'starnuto', 'statua'][oddOne++ % 7])); } } else if (k === 'ora') fakeHour = fakeHour === null ? 13 : fakeHour === 13 ? 23 : null; else { care.xp = k === 'liv1' ? 0 : xpFor(TOP_LEVEL); again(); return; }
      closeModal(); save(); ui();
    };
  }

  /** Che cosa aspettarsi a quest'età, e com'è fatta la sua razza. */
  function ageCard(title, then) {
    const t = care.trait, c = modal(`<h2></h2><p>${care.info.intro}</p><ul class="can">${care.info.can.map((q) => `<li>${q}</li>`).join('')}</ul><div class="trait"><b>${t.breed}: ${t.name.toLowerCase()}</b>${t.does} In giardino ${t.out}.</div><button class="main">${then ? 'Che bello!' : 'Ho capito'}</button>`);
    c.querySelector('h2').textContent = title; c.querySelector('button').onclick = () => { closeModal(); if (then) then(); };
  }
  function growUp() {
    growing = true; tool = open = null; leave(); endTask(); brain.wake(); close = brain.close = true;
    brain.start('grow', (function* () { dog.look = camera.position; yield* brain.go(0, 0.5, 1.2); yield* brain.turn(camera.position.x, camera.position.z); dog.pose = 'sit'; dog.joy = 1; dog.pant = 1; yield* brain.wait(1); play('grow'); hearts(10);
      const from = dog.size; care.grow(); dog.build(care.breed, care.stage, care.coat); const to = dog.size; furnish();
      for (let t = 0; t < 0.9; t += brain.dt) { const u = t / 0.9; dog.root.scale.setScalar(from + (to - from) * u + Math.sin(u * Math.PI * 4) * 0.06 * (1 - u)); yield; }
      dog.root.scale.setScalar(to); buildTools(); ui(); 
      let ok = false; ageCard(`${care.name} è ora ${care.stage === 1 ? 'un adolescente' : 'un cane adulto'}!`, () => { ok = true; });
      while (!ok) yield;
      growing = false; close = brain.close = false; save(); ui(); }()), true);
  }

  // Dito o mouse
  const cast = (e) => { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); };
  const hitDog = (e) => { cast(e); if (!sees()) return null; const h = ray.intersectObjects(dog.parts, false)[0]; if (h) return h.object.userData.part;
    const w = new THREE.Vector3(); // coda e zampe si piegano: basta passarci vicino
    if (dog.tail.some((t) => ray.ray.distanceToPoint(t.getWorldPosition(w)) < 0.06 * dog.size)) return 'tail';
    if (dog.legs.some((l) => ray.ray.distanceToPoint(l.lower.getWorldPosition(w)) < 0.08 * dog.size)) return 'leg';
    // Tolleranza per le dita: vicino al cane vale come sul cane
    const c = dog.body.getWorldPosition(new THREE.Vector3()); return ray.ray.distanceToPoint(c) < 0.32 * dog.size ? 'body' : null; };
  const moveHand = (e) => { const h = $('hand'); h.hidden = !(close || (press && (press.scrub || press.sew))) || growing || (e.pointerType === 'touch' && !press); h.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; };

  const floorAt = (e) => { cast(e); return ray.ray.intersectPlane(floor, new THREE.Vector3()); };
  /** La macchia sotto al dito, se ce n'è una: pipì o piatto tornato su. */
  const onPuddle = (e) => {
    if (brain.busy) return null; const q = floorAt(e); if (!q) return null; const hit = (o, big) => Math.hypot(q.x - o.position.x, q.z - o.position.z) < Math.max(0.22, 0.3 * big);
    if (care.sick && room.sick.visible && here === 'sotto' && hit(room.sick, care.sick[2])) return 'sick';
    return room.puddle.visible && care.puddle && (care.puddle[2] || 'sotto') === here && hit(room.puddle, care.puddle[3] || 1) ? 'puddle' : null;
  };
  function scrub(d, what) {
    const o = room[what], full = what === 'sick' ? care.sick[2] : 1, s = o.scale.x - d * 0.0011 * full; o.scale.setScalar(Math.max(0.01, s));
    if (now - lastBrush > 0.16) { lastBrush = now; play('brush'); }
    if (s < 0.2 * full) { o.visible = false; care[what] = null; care.earn(5); say('Pavimento pulito!'); play('heart'); save(); }
  }
  function sendOut() {
    unlock(); if (brain.outside) { if (brain.yard) { play('tap'); leave(); brain.recall = true; ui(); } return; }
    if (!free()) return; if (here !== 'sotto' || brain.room !== 'sotto') { if (here === 'sotto' && brain.trapped) { leftUp(); return; } if (here === 'sotto') brain.place('sotto', -1.0, 1.0); else { visit('sotto', { dog: true, then: sendOut }); return; } } tool = open = null; endTask(); brain.wake(); close = brain.close = false; brain.start('out', care.canLearnFlap && (care.needsOut || care.wantsOut) ? brain.learnFlap() : brain.goOut(), true); ui();
  }

  function petting(e, part, d) {
    if (open) { open = null; ui(); }
    const brush = tool === 'spazzola';
    if (task || brain.name === 'trick') return;
    stroke += d; fun = 0.6;
    if (brush) {
      if (part !== 'body' && part !== 'tail' && part !== 'leg' && part !== 'ear') { dog.tilt = 0.25; return; }
      if (now - lastBrush > 0.16) { lastBrush = now; play('brush'); if (Math.random() < 0.5) float('tuft', e.clientX, e.clientY); }
    }
    const best = part === dog.spot || (brain.name === 'belly' && part === 'body');
    if (brush) care.give('pulito', d * 0.013);
    care.give('coccole', d * (brush ? 0.003 : best ? 0.016 : 0.009));
    dog.joy = best ? 1 : 0.8; dog.shut = part === 'head' || part === 'ear' || best ? 1 : 0; dog.pant = dog.shut ? 0 : 1;
    if (part === 'head' || part === 'ear') { const [x] = onScreen(dog.headAt()); dog.tilt = Math.max(-0.35, Math.min(0.35, (x - e.clientX) / 160)); }
    if ((heartIn -= d) < 0) { heartIn = best ? 150 : 330; float('heart', e.clientX, e.clientY - 40); play('heart'); }
    // Dopo un po' di coccole è felicissimo: pioggia di cuoricini
    if ((love += d * (best ? 1.6 : 1)) > 2200) { love = 0; hearts(7); io.sound('bark'); dog.smile = 1.2; dog.joy = 1; }
    if (part === 'body' && !brush) { back += d; if (back > 1500 && brain.name === 'near') { back = 0; if (brain.outside) brain.flop = true; else brain.start('belly', brain.bellyUp()); say('Pancia all\'aria: si fida di te!'); } }
    if (brain.name === 'belly') brain.rest = Math.max(brain.rest || 0, 1.8);
  }

  /** Il gioco segue il dito, sollevato da terra. */
  function dragToy(t, e) { cast(e); const q = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.3), new THREE.Vector3()), A = PLACES[here].area; if (q) t.g.position.set(Math.max(here === 'sotto' ? -2.15 : A.x0 - 0.2, Math.min(A.x1 + 0.2, q.x)), 0.3, Math.max(A.z0 - 0.3, Math.min(A.z1 + 0.4, q.z))); }
  function dropToy(t, e, path) {
    t.drag = false; const door = thingAt(e), way = { uscita: 'corridoio', uscita2: 'corridoio', versoCamera: 'camera', versoBagno: 'bagno', giu: 'sotto' }[door] || (door === 'scale' && care.stairs && 'corridoio');
    if (way && care.open(way)) { setToy(t, 'hand'); visit(way); return; } // portato alle scale o alla porta: viene con te
    if (path && path.length > 1) { const a = path[0], b = path.at(-1), dt = Math.max(0.04, b[0] - a[0]), v = new THREE.Vector3((b[1] - a[1]) / dt, 0, (b[2] - a[2]) / dt), up = (a[3] - b[3]) / innerHeight / dt; if (v.length() > 1.1) { v.clampLength(0, 3.4).multiplyScalar(0.62); v.y = Math.max(0.6, Math.min(2.4, 0.7 + up * 1.1)); toss(t, v); return; } } const [bx, by] = onScreen(new THREE.Vector3(SPOTS.crate[0], 0.35, SPOTS.crate[1])), p = t.g.position;
    if (here === 'sotto' && (Math.hypot(e.clientX - bx, e.clientY - by) < innerWidth * 0.2 || Math.hypot(p.x - SPOTS.crate[0], p.z - SPOTS.crate[1]) < 0.5)) stash(t); else { const by0 = t.by; setToy(t, here, p.x, p.z); t.by = by0; play('bounce'); save(); }
  }
  view = {
    drop: dropHome,
    down(e) {
      if (moving) return; if (wash || lesson || brain.flap) { press = { wash: 1, lx: e.clientX, ly: e.clientY }; return; }
      if (brain.pour) { press = { ly: e.clientY, px: e.clientX }; return; }
      if (pot) { cookIn.down(e); return; }
      if (close && tool === 'comandi' && !open && !growing) { press = { pts: [[e.clientX, e.clientY]] }; $('demo').innerHTML = ''; trail(press.pts); return; }
      press = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0, part: hitDog(e) }; if (!press.part && !close && !zone && !brain.outside && !tool && !growing && ((press.toy = toyAt(e) || (here === 'sotto' && toyAt(e, 'box', 0.1))) || (press.shoe = shoeAt(e)))) return; if (!press.part && !close && !zone && here === 'camera' && thingAt(e) === 'tende') { cast(e); const q = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 2.3), new THREE.Vector3()); press.drape = q && q.x > 0.72 ? 1 : 0; press.curtain = true; } press.scrub = onPuddle(e); if (press.scrub) setHand(true); else if (!press.part && (press.rug = rugAt(e)) && press.rug.level === 1) { press.sew = press.rug; setHand('ago'); } moveHand(e);
    },
    move(e) {
      if (press && press.wash) {
        const dy = press.ly - e.clientY, px = press.lx, d = Math.hypot(e.clientX - press.lx, dy); press.lx = e.clientX; press.ly = e.clientY; if (wash) { washIn(e, d, dy); return; }
        if (brain.flap) { const right = e.clientX - px; if (right > 0) { brain.courage = Math.min(1, brain.courage + Math.min(60, right) * 0.0011); if ((heartIn -= right) < 0) { heartIn = 150; float('heart', e.clientX, e.clientY - 30); play('heart'); } } return; }
        if (lesson && dy > 0 && brain.scared) { brain.courage = Math.max(0, brain.courage - Math.min(50, dy) * 0.0004); if ((heartIn -= dy) < 0) { heartIn = 260; float('good', e.clientX - 40, e.clientY - 40, 'Aspetta!'); } return; }
        if (lesson && dy > 0) { brain.push = 0.8; brain.courage = Math.min(1, brain.courage + Math.min(50, dy) * 0.00042); if ((heartIn -= dy) < 0) { heartIn = 170; float('heart', e.clientX, e.clientY - 30); play('heart'); } } return;
      }
      if (press && press.pts) { press.pts.push([e.clientX, e.clientY]); trail(press.pts); return; }
      if (press && press.sx !== undefined) { if (pot) cookIn.move(e); return; }
      if (brain.pour || (press && press.lx === undefined)) { if (press) { brain.shake(e.clientY - press.ly, e.clientX - press.px); press.ly = e.clientY; press.px = e.clientX; } return; }
      moveHand(e); if (!press) return;
      const dx = e.clientX - press.lx, dy = e.clientY - press.ly, d = Math.hypot(dx, dy); press.lx = e.clientX; press.ly = e.clientY; press.moved += d;
      if (growing || (brain.outside && !brain.yard)) return;
      if (press.toy) { if (press.moved > 14) { const t = press.toy; if (!t.drag) { if (t.where === 'box') setToy(t, 'sotto'); t.drag = true; t.by = false; press.path = []; if (t.id === 'palla') brain.ball = null; play('tap'); } press.at = [e.clientX, e.clientY]; dragToy(t, e); press.path.push([now, t.g.position.x, t.g.position.z, e.clientY]); while (press.path[0][0] < now - 0.13) press.path.shift(); } return; }
      if (press.shoe) { if (press.moved > 10) { if (!press.lifted) { press.lifted = true; play('cloth'); } dragShoe(press.shoe, e); } return; }
      if (press.curtain) { if (press.moved > 8 && at('camera').slide(press.drape, dx / innerWidth * 1.7) > 0.012 && now - lastBrush > 0.25) { lastBrush = now; play('cloth'); } return; }
      if (press.sew) { sew(press.sew, Math.min(d, 60)); return; }
      if (press.scrub) { const what = onPuddle(e); if (what) scrub(d, what); return; }
      if (close) { const part = hitDog(e); if (part) petting(e, part, Math.min(d, 60)); }
      else panTo = Math.max(-0.75, Math.min(0.75, panTo + dx / innerWidth * 1.6));
    },
    up(e) {
      const p = press; press = null; if (p && p.wash) return; if (p && p.toy) { const t = p.toy; if (t.drag) dropToy(t, e, p.path && p.path.length && now - p.path.at(-1)[0] < 0.09 ? p.path : null); else if (t.where === 'box') { if (e.type !== 'pointercancel') { if (inHand().length) stashAll(); else openCrate(t.id); } } else if (e.type !== 'pointercancel' && t.where === here && brain.held !== t.g) { setToy(t, 'hand'); play('tap'); say(here === 'sotto' ? `${TOYS[t.id].name}: ce l'hai in mano. Tocca la cesta per metterlo via, o portalo dove vuoi.` : `${TOYS[t.id].name}: ce l'hai in mano. Riportalo nella cesta, in soggiorno, o lascialo dove vuoi.`); ui(); } return; } if (p && p.shoe) { if (p.lifted) dropShoe(p.shoe); else { play('squeak'); peek(p.shoe.position.clone()); } return; } if (p && p.rug) { setHand(); $('hand').hidden = true; if (p.moved <= 14 && e.type !== 'pointercancel') { if (p.rug.level === 2) buyRug(p.rug); else if (p.rug.level) say('È morsicato! Strofina avanti e indietro con il dito per rimettere dentro l\'imbottitura.'); } return; } if (p && p.pts) { if (e.type === 'pointercancel') trail(null, 'fade'); else signDone(p.pts); return; } if (p && p.sx !== undefined) { press = p; if (pot) cookIn.up(e); press = null; return; } if (p && p.lx === undefined) return; setHand(); if (p && p.scrub) { $('hand').hidden = true; if (p.moved < 14) say('Strofina avanti e indietro per pulire.'); return; } if (e.pointerType === 'touch') $('hand').hidden = true;
      if (open && p && p.moved <= 14) { open = null; ui(); return; }
      if (!p || p.moved > 14 || growing || e.type === 'pointercancel') return;
      if (brain.outside && !close) { if (!brain.yard || brain.recall) return; if (p.part) { play('tap'); approach(); ui(); return; } cast(e); const near = (x, z, r, y) => ray.ray.distanceToPoint(new THREE.Vector3(x, y, z)) < r, k = near(...TREE, 0.8, 2) || near(...TREE, 0.35, 0.7) ? 'albero' : room.kennel && near(...HOUSE, 0.5, 0.4) ? 'casetta' : null; if (k && brain.name !== k) { brain.call = k; play(k === 'albero' ? 'brush' : 'tap'); } return; }
      if (close) { if (p.part === 'head') { dog.blink = 0; dog.tilt = (Math.random() - 0.5) * 0.7; } return; }
      if (tool === 'palla') {
        if (brain.busy) return; cast(e); const q = ray.ray.intersectPlane(floor, new THREE.Vector3());
        const x = q && q.z < 3 ? q.x : 0, z = q && q.z < 3 ? q.z : -0.4;
        brain.wake(); brain.throwBall(Math.max(AREA.x0, Math.min(AREA.x1, x)), Math.max(AREA.z0, Math.min(1.7, z))); play('tap'); return;
      }
            if (!p.part || zone) {
        const k = thingAt(e), twice = tap && now - tap.t < 0.42 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 48; tap = twice ? null : { t: now, x: e.clientX, y: e.clientY };
        if (zone === 'decora') { pickDot(null); return; } if (k && !zone && (here === 'corridoio' || k === 'giochi' || k === 'armadio')) { goTo(THINGS[k][0]); return; }
        if (k && THINGS[k][0] && twice && THINGS[k][0] !== zone) { goTo(THINGS[k][0]); return; }
        if (k && zone) { if (THINGS[k][0]) touch(k); return; } if (!zone) { if (!k) { tapAt(e); return; } if (poke(k, e) && !(k === 'letto' || k === 'vasca')) return; }
        if (k && !twice && now - hintAt > 25 && !zone) { const mine = tap; setTimeout(() => { if (tap === mine && !zone && !close) { hintAt = now; say('Tocca due volte per avvicinarti.'); } }, 520); }
        return;
      }
      if (brain.naughty) { caught(); return; }
      if (brain.busy) return;
      if (brain.name === 'sleep') wake();
      if (brain.name === 'sock' && brain.held) { brain.start('giveSock', brain.giveSock(), true); return; }
      approach(); ui();
    },
    frame(dt) {
      if (titleOn) {
        const p = dog.root.position, s = dog.size; if (brain.name === 'sleep') brain.update(0.016); else { dog.look = camera.position; dog.pose = 'sit'; dog.joy = 1; dog.pant = 1; dog.update(dt); }
        room.light(hourNow(), dt); aim(new THREE.Vector3(p.x + 0.25, 0.3 + s * 0.75, p.z + 1.1 + s * 1.9), new THREE.Vector3(p.x, 0.12 + s * 0.52, p.z), 42, dt, 9); renderer.render(room.scene, camera); return;
      }
      const paused = !$('modal').hidden && !growing;
      if ((brain.outside && !brain.yard) || brain.flap) panTo = 0;
      if (!paused) { care.tick(dt, brain.asleep); brain.update(dt); }
      if ((fun -= dt) < 0 && close && (brain.name === 'near' || brain.name === 'belly')) { dog.shut = 0; dog.joy += (0.7 - dog.joy) * Math.min(1, dt * 2); }
      at(here).light(hourNow(), dt); if (flying.length) fly(dt); if (tossed.length) flyToys(Math.min(dt, 0.04)); if (wild.length && !wild[0].step(dt, dog)) wild.length = 0; if (dirt) dirt.step(dt); if (apple && apple.visible) { apple.t += dt; apple.v -= dt * 6; apple.position.y = Math.max(0.05, apple.position.y + apple.v * dt); if (apple.t > 2) apple.visible = false; } if (brain.naughty && !wasBad) play('alarm'); wasBad = !!brain.naughty;
      const p = dog.root.position, s = dog.size, base = new THREE.Vector3(...EYE[here]), [fx, fz] = SPOTS.bowl;
      if (brain.focus > 3 && here === 'sotto') { const q = room.sick.position; aim(new THREE.Vector3(q.x + 0.25, 0.85 + s * 0.55, q.z + 1.2 + s * 0.9), new THREE.Vector3((p.x + q.x) / 2 + 0.08, 0.1 + s * 0.2, (p.z + q.z) / 2), 40, dt, 2.8); }
      else if (brain.focus > 2 && here === 'sotto') aim(new THREE.Vector3(p.x * 0.35 - 0.3, 1.3 + s * 0.15, 3.95), new THREE.Vector3(p.x * 0.65 - 0.2, 0.3 + s * 0.12, 1), 44, dt, 3, 80); // tutta la corsa
      else if (brain.focus && here === 'sotto') { const h = dog.headAt(); aim(new THREE.Vector3(p.x + 0.06, h.y + 0.16, p.z + (brain.focus > 1 ? 0.95 + s * 0.5 : 1.3 + s * 0.6)), new THREE.Vector3(p.x, h.y * (brain.focus > 1 ? 0.9 : 0.82), p.z), 32, dt, 2.8); }
      else if (brain.party && here === 'sotto') aim(new THREE.Vector3(p.x * 0.6 + 0.12, 1.15, p.z + 1.75 + s * 0.5), new THREE.Vector3(p.x * 0.9, 0.34 * s + 0.08, p.z), 40, dt, 2.6);
      else if (brain.table && here === 'sotto' && brain.name === 'pappa') { const near = brain.pour ? 0 : 1; aim(new THREE.Vector3(fx + 0.2, 1.2, fz + 2.15 - near * 0.3), new THREE.Vector3(fx - 0.3 - s * 0.06, 0.3, fz + 0.08), 42, dt); }
      else if (brain.name === 'pappa' && here === 'sotto') { if (brain.pour) aim(new THREE.Vector3(fx + 0.32, 1.05, fz + 1.55), new THREE.Vector3(fx - 0.1, 0.4, fz), 30, dt); else aim(new THREE.Vector3(fx + 0.32, 1.0, fz + 1.6), new THREE.Vector3(fx - 0.26, 0.2, fz + 0.1), 40, dt); }
      else if (brain.outside && !close && (brain.recall || p.x < DOOR.x + 0.4)) aim(new THREE.Vector3(0.3, 1.45, SPOTS.door[1] + 0.35), new THREE.Vector3(DOOR.x + 0.4, 0.55, SPOTS.door[1]), 40, dt, 3);
      else if (brain.outside && !close) { pan += (panTo - pan) * Math.min(1, dt * 8); if (!press) panTo *= Math.exp(-dt * 0.25); const [ex, ey, ez] = EYE.yard, a = Math.atan2(p.z - ez, Math.max(1.6, p.x - ex)) * 0.75 - pan; aim(new THREE.Vector3(ex, ey, ez), new THREE.Vector3(ex + Math.cos(a) * 3.2, 0.62, ez + Math.sin(a) * 3.2), 56, dt, 2.2); }
      else if (wash && (brain.inTub || brain.onMat || brain.getOut)) { const c = dog.neck.getWorldPosition(new THREE.Vector3()), q = dog.root.position, k = 0.72 + dog.size * 0.62; aim(new THREE.Vector3(q.x + 0.05, c.y + 0.42 * k, q.z + 1.75 * k), new THREE.Vector3(q.x * 0.6 + c.x * 0.4, q.y + dog.leg * dog.size - 0.12 * k, q.z), 34, dt, 2.6, 80); }
      else if (brain.flap && here === 'sotto') aim(new THREE.Vector3(-0.25, 1.05, room.flapZ + 1.75), new THREE.Vector3(DOOR.x - 0.62, 0.3 * dog.size + 0.05, room.flapZ), 40, dt, 2.6);
      else if (zone === 'decora' && dot && dot[3]) { const [a, b, f] = dot[3]; aim(new THREE.Vector3(...a), new THREE.Vector3(...b), f, dt, 3.2, 80); }
      else if (zone === 'decora') aim(base, new THREE.Vector3(base.x, here === 'sotto' ? 0.18 : -0.12, base.z - 3.7), 50, dt, 3, 80);
      else if (zone === 'armadio' && tool === 'vesti') { const q = brain.pos; aim(new THREE.Vector3(q.x - 0.62 - s * 0.25, 0.62 + s * 0.45, q.z + 1.15 + s * 0.75), new THREE.Vector3(q.x + 0.14, s * 0.12, q.z - 0.1), 38, dt, 3.4, 80); }
      else if (zone && !close) { const [a, b, w] = ZOOM[pot ? ({ pot: 'pentola', sweep: 'tuffo', plate: 'piatto' }[pot.work] || 'tagliere') : zone]; { const up = zone === 'scale' && lesson ? brain.lift || 0 : 0; aim(new THREE.Vector3(...a).add({ x: 0, y: up * 0.08, z: -up * 0.5 }), new THREE.Vector3(...b).add({ x: 0, y: up * 0.62, z: -up * 0.6 }), w, dt, 3.6, 80); } if (pot && pot.work === 'chop') { pot.chop = Math.max(0, pot.chop - dt * 6); room.prep.knife(pot.x, pot.chop); room.prep.tick(dt); } if (pot && pot.work === 'egg') room.prep.eggs(dt); if (pot && pot.work === 'sweep') { const n = room.prep.slide.step(Math.min(dt, 0.04), Math.max(-0.02, Math.min(0.02, pot.dz))); pot.dz *= 0.3; if (n && now - lastBrush > 0.05) { lastBrush = now; play('plop'); } bar(room.prep.slide.done); if (room.prep.slide.done >= 1 && !pot.wait) { pot.wait = 1; const mine = pot; setTimeout(() => { if (pot === mine) stepTo(pot.at + 1); }, 450); } } if (pot && pot.work === 'plate') { const { plating } = room.prep; plating.step(Math.min(dt, 0.05), pot.wait ? null : pot.spot); bar(plating.done); if (plating.settled && !pot.wait) snap(); } if (pot && pot.work === 'pot' && (pot.puff -= dt) < 0) { pot.puff = 0.6; const [x, y] = onScreen(room.potAt); float('vapore', x + (Math.random() - 0.5) * 50, y - 30); } }
      else if (close) {
        const dir = (brain.outside ? new THREE.Vector3(...EYE.yard) : base).clone().sub(p).setY(0).normalize(), far = 0.62 + s * 0.95 + (dog.pose === 'belly' ? 0.95 * s : tool === 'comandi' ? 0.75 * s : tool === 'vesti' ? 0.5 * s : growing ? 0.35 * s : brain.outside ? 0.3 * s : 0);
        const low = growing ? 0.24 : tool === 'comandi' || tool === 'vesti' ? 0.2 : 0.37;
        const c = dog.pose === 'belly' ? dog.headAt().lerp(p, 0.55) : p; // sdraiato: al centro ci va tutto il cane
        aim(new THREE.Vector3(p.x + dir.x * far, 0.16 + s * 0.68, p.z + dir.z * far), new THREE.Vector3(c.x, s * low, c.z), 27, dt);
      } else {
        if (press && press.at) { const m = innerWidth * 0.14, x = press.at[0], side = x < m ? 1 : x > innerWidth - m ? -1 : 0; if (side) { panTo = Math.max(-0.75, Math.min(0.75, panTo + side * dt * 0.7)); dragToy(press.toy, { clientX: x, clientY: press.at[1] }); } }
        pan += (panTo - pan) * Math.min(1, dt * 8);
        const follow = sees() ? (here === 'sotto' ? 0.05 : here === 'corridoio' ? 0.1 : 0.085) + Math.atan2(p.x - base.x, base.z - p.z) * (brain.climbing ? 0.62 : 0.16) : here === 'sotto' ? 0.035 : here === 'corridoio' ? 0.1 : 0.06, a = follow - pan;
        aim(base, new THREE.Vector3(base.x + Math.sin(a) * 3.7, 0.7, base.z - Math.cos(a) * 3.7), 44, dt, 3.2, 80);
        if (!press) panTo *= Math.exp(-dt * 0.25);
      }
      { const to = Math.max(0, (68 - care.needs.pulito) / 68), was = dog.dirtU.value; dog.dirtU.value = to > was ? to : Math.max(to, was - dt * 0.7); if (was && !dog.dirtU.value) { dog.rinsed(0); } }
      const bub = $('bubble'), up = brain.waiting && !brain.naughty && !zone && !moving && !growing && !tool && !close && (sees() || (here === 'sotto' && !brain.outside)), bad = up || ((!!brain.naughty || brain.scared) && sees()), thirsty = bad || ((brain.needy || brain.wish) && !brain.busy && !growing && sees()), kind = bad ? 'bad' : String(brain.needy); if (thirsty && bub.dataset.k !== kind) { bub.dataset.k = kind; bub.classList.toggle('alert', bad); bub.innerHTML = bad ? '!' : brain.needy ? ICON.goccia : ICON.albero; } bub.hidden = !thirsty;
      if (thirsty) { const [x, y] = onScreen(up && here === 'sotto' ? new THREE.Vector3(-1.95, 2.5, -2.7) : dog.headAt()); bub.style.transform = `translate(${Math.max(0, Math.min(innerWidth - 80, x))}px,${Math.max(150, y)}px)`; }
      guide(); placeDots(); kitchenTags(); room.serve.step(dt); flow(dt); soak(Math.min(dt, 0.05)); renderer.render(at(here).scene, camera);
      if ((uiIn -= dt) < 0) { uiIn = 0.3; ui(); }
      if ((saveIn -= dt) < 0) { saveIn = 5; save(); }
      if (care.readyToGrow && sees() && !zone && !growing && !brain.busy && !task && !brain.asleep && !paused && !press) growUp();
    },
    save, back() { if (titleOn) return false; if (!$('modal').hidden) { if (!growing) { closeModal(); if (['porta', 'scale', 'letto', 'vasca', 'armadio'].includes(zone)) leaveZone(); ui(); } return true; } if (moving) return true; if (brain.yard) { if (close) $('back').onclick(); else sendOut(); return true; } if (zone || close || tool || open || brain.pour) { $('back').onclick(); return true; } if (here !== 'sotto') { visit(here === 'corridoio' ? 'sotto' : 'corridoio'); return true; } return false; },
  };
  room.serve.sound = (n) => sees() && play(n);
  at('sotto'); for (const id of care.toys) { const t = T[id] = { id, g: makeToy(id) }, [w, x, z, by] = care.home.toys[id] || []; if (id === 'palla') room.toy.ball = t.g; if (PLACES[w]) { setToy(t, w, x, z); t.by = !!by; } else setToy(t, 'box'); }
  if (!first) care.away(Date.now());
  if (greet) brain.awake = 240; else if (!first && io.night()) { brain.name = 'sleep'; brain.script = brain.sleep(true); }
  if (first) newborn = `Benvenuto, ${care.name}!`; if (first && !care.pension.length && care.home.guide === undefined) startGuide(); else if (first) whenPlaying(() => setTimeout(() => { if (newborn && $('modal').hidden) { newborn = null; ageCard(`Benvenuto, ${care.name}!`); } }, 2600)); guideKey = ''; $('guide').hidden = $('point').hidden = true;
  furnish(); const fresh = care.newDay(dayNow());
  sound.on = !care.mute; $('needs').dataset.stage = ''; buildTools(); ui(); save(); $('kennel').hidden = $('shop').hidden = true; $('home').hidden = false;
  room.sick.visible = !!care.sick; if (care.sick) { const [x, z, big] = care.sick; room.sick.position.set(x, 0.002, z); room.sick.scale.setScalar(big); }
  if (care.puddle) { const [x, z, k = 'sotto'] = care.puddle; at(k).scene.add(room.puddle); room.puddle.position.set(x, 0.003, z); const big = care.puddle[3] || 1; room.pee.scale.set(big, 1, big); room.puddle.visible = true; }
  $('bubble').dataset.k = ''; $('out').onclick = sendOut;
  aim(new THREE.Vector3(...EYE.sotto), new THREE.Vector3(-0.4, 0.7, 1.1), 44, 0, 0, 80);
  whenPlaying(() => setTimeout(() => { if (guiding()) return; say(greet || first ? greet || `Benvenuto a casa, ${care.name}! Tocca il cane per avvicinarti.` : care.news ? `Mentre non c'eri, ${care.name} ha ${care.stage === 2 ? 'disfatto' : 'morsicato'} ${BITTEN[care.news].name}!` : io.night() ? `${care.name} sta dormendo. Se vuoi, toccalo per svegliarlo.` : fresh ? `${care.name} ti stava aspettando! Al negozietto è arrivata merce nuova.` : `${care.name} ti stava aspettando!`); }, greet ? 1900 : 500));
  if (!care.home.taught4 && !first && !guiding()) whenPlaying(() => setTimeout(() => { if (!close && !zone && !brain.outside && !moving) { care.home.taught4 = 1; say('Novità: tocca due volte la porta di casa per la passeggiata.'); } }, 5600));
  if (window.__test) Object.assign(window.__test, { renderer, view: () => view, moves: { perform, strike }, care, brain, dog, room, use, choose, camera, ui, goTo, visit, caught, at, sees, here: () => here, T, toyAt, onScreen, inHand, wash: () => wash, zone: () => zone, get tool() { return tool; } });
}

// ——— ciclo ———
$('steps').innerHTML = [0, 1, 2, 3, 4].map((i) => `<i style="animation-delay:${i * 0.2}s">${ICON.zampa}</i>`).join(''); $('prev').innerHTML = ICON.left; $('next').innerHTML = ICON.right; $('menu').innerHTML = ICON.menu;
canvas.onpointerdown = (e) => { unlock(); try { canvas.setPointerCapture(e.pointerId); } catch { /* puntatore già finito */ } view.down(e); };
canvas.onpointermove = (e) => view.move(e);
canvas.onpointerup = canvas.onpointercancel = (e) => view.up(e);
document.oncontextmenu = (e) => e.preventDefault();
document.addEventListener('visibilitychange', () => { rest(document.hidden); if (document.hidden && view.save) view.save(); });
document.addEventListener('pointerdown', unlock, true); // la musica parte dal primo tocco
addEventListener('pagehide', () => view.save && view.save());
window.onAndroidBack = () => (view.back ? view.back() : !$('modal').hidden && (closeModal(), true));
window.canReload = () => false; // un gioco scaricato si apre al prossimo avvio

// Prima si vede la schermata iniziale, poi si costruisce la partita: intanto le zampette camminano
if (titleOn) start(false); else { $('title').hidden = true; document.body.classList.remove('title'); begin(); }
let last = performance.now();
/** Se il telefono fatica abbassa un po' la nitidezza; se non serve a niente la rimette com'era. */
const pace = { n: 0, sum: 0, from: 0, was: 0, tries: 0, off: false };
function adapt(ms) {
  if (pace.off || ms > 120 || !$('going').hidden || document.hidden) return; pace.sum += ms; if (++pace.n < 50) return;
  const avg = pace.sum / pace.n, r = renderer.getPixelRatio(), set = (v) => { renderer.setPixelRatio(v); resize(); }; pace.n = pace.sum = 0;
  if (pace.from && avg > pace.was * 0.92) { if (++pace.tries >= 2) { set(pace.from); pace.off = true; return; } } else { pace.from = 0; pace.tries = 0; }
  if (avg > 21 && r > 0.95) { if (!pace.from) { pace.from = r; pace.was = avg; } set(Math.max(0.9, r * 0.82)); } else if (pace.from && avg <= 21) pace.from = 0;
}
// Sugli schermi a 120 Hz bastano 60 fotogrammi al secondo: scalda meno e consuma meno
renderer.setAnimationLoop((t) => { if (t - last < 9.5 && !wiped) return; const ms = t - last, dt = Math.min(0.05, Math.max(0, ms / 1000)); last = t; now += dt; if (!view) return; adapt(ms); wiped = false; view.frame(dt); if (titleOn && view.drop && ++drawn2 === 3) { $('title').classList.add('ready'); if (atReady) atReady(); } music.mood = view.mood ? view.mood() : isNight(hourNow()) ? 'notte' : 'casa'; }); // prima la nitidezza, poi il disegno: cambiarla svuota lo schermo
