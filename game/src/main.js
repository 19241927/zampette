import * as THREE from 'three';
import './style.css';
import { Care, NEEDS, SKILLS, STAGES } from './logic.js';
import { Dog, BREEDS } from './dog.js';
import { makeRoom, makeKennel, PEN, AREA } from './room.js';
import { Brain } from './brain.js';
import { ICON } from './icons.js';
import { play, sound, unlock } from './sound.js';

const $ = (id) => document.getElementById(id);
const KEY = 'zampette';
const store = {
  load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  save(v) { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch { /* senza memoria si gioca lo stesso */ } },
};

const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 40);
const eyeAt = new THREE.Vector3(0, 1.4, 3.3), lookAt = new THREE.Vector3(0, 0.55, 0);
let fov = 44, view = null, now = 0;

function resize() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h;
}
addEventListener('resize', resize); resize();

/** `wide`: gradi orizzontali da tenere sempre in vista, anche a schermo verticale. */
function aim(eye, at, wide, dt, k = 3.2) {
  const u = dt ? 1 - Math.exp(-k * dt) : 1;
  eyeAt.lerp(eye, u); lookAt.lerp(at, u); fov += (wide - fov) * u;
  const v = 2 * Math.atan(Math.tan(fov * Math.PI / 360) / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(38, Math.min(72, v)); camera.position.copy(eyeAt); camera.lookAt(lookAt); camera.updateProjectionMatrix();
}

// ——— effetti e messaggi ———
function float(kind, x, y, text) {
  const e = document.createElement('div'); e.className = kind; e.style.left = `${x}px`; e.style.top = `${y}px`;
  e.style.setProperty('--dx', `${(Math.random() - 0.5) * 70}px`);
  if (text) e.textContent = text; else e.innerHTML = ICON[kind];
  $('fx').append(e); setTimeout(() => e.remove(), kind === 'z' ? 2200 : 1300);
}
function onScreen(p) { const v = p.clone().project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
let sayTimer;
function say(t) { const e = $('say'); e.textContent = t; e.classList.add('on'); clearTimeout(sayTimer); sayTimer = setTimeout(() => e.classList.remove('on'), 4200); }
function modal(html, clear) { const m = $('modal'); m.classList.toggle('clear', !!clear); m.firstElementChild.innerHTML = html; m.hidden = false; return m.firstElementChild; }
const closeModal = () => { $('modal').hidden = true; };

// ——— canile ———
function openKennel() {
  const list = Object.keys(BREEDS), scene = makeKennel(list.length);
  const pups = list.map((b, i) => { const d = new Dog(b, 0); d.root.position.set(i * PEN, 0, 0.1); d.root.rotation.y = 0.15; d.next = i; scene.add(d.root); return d; });
  let at = 0, down = null;
  const look = new THREE.Vector3();
  $('home').hidden = true; $('kennel').hidden = false; closeModal();
  $('dots').innerHTML = list.map(() => '<i></i>').join('');
  const show = (i) => {
    at = (i + list.length) % list.length; const b = BREEDS[list[at]];
    $('kname').textContent = b.name; $('ktext').textContent = b.text;
    [...$('dots').children].forEach((d, j) => d.classList.toggle('on', j === at));
    pups[at].hop = 1.2; play('tap');
  };
  $('prev').onclick = () => show(at - 1); $('next').onclick = () => show(at + 1);
  $('adopt').onclick = () => {
    play('bark', 1.5);
    const c = modal('<h2>Come lo chiami?</h2><input id="newname" maxlength="14" autocomplete="off" aria-label="Nome del cane"><button class="main">Andiamo a casa</button><button class="pill">Ci penso ancora</button>');
    const input = c.querySelector('input'), [ok, no] = c.querySelectorAll('button'); input.value = BREEDS[list[at]].name;
    ok.onclick = () => { closeModal(); $('kennel').hidden = true; openHome(Care.adopt(list[at], input.value, Date.now()), true); };
    input.onkeydown = (e) => { if (e.key === 'Enter') ok.click(); }; no.onclick = closeModal;
  };
  view = {
    down: (e) => { down = e.clientX; }, move() {},
    up: (e) => { if (down !== null && Math.abs(e.clientX - down) > 40) show(at + (e.clientX < down ? 1 : -1)); down = null; },
    frame(dt) {
      const x = at * PEN;
      aim(new THREE.Vector3(x, 0.85, 3), new THREE.Vector3(x, 0.3, 0), 36, dt, 4); look.copy(camera.position);
      pups.forEach((d, i) => {
        const near = i === at; d.look = near ? look : null; d.joy = near ? 1 : 0.35; d.pant = near ? 1 : 0;
        if ((d.next -= dt) < 0) { d.next = 2 + Math.random() * 3; d.pose = near ? ['stand', 'sit', 'paw', 'bow'][Math.random() * 4 | 0] : ['sit', 'lie', 'sleep', 'stand'][Math.random() * 4 | 0]; d.tilt = (Math.random() - 0.5) * 0.6; }
        if (d.hop > 0) { d.hop -= dt; d.pose = 'stand'; d.next = 1; d.root.position.y = Math.abs(Math.sin(d.hop * 7.85)) * 0.09; } else d.root.position.y = 0;
        d.update(dt);
      });
      renderer.render(scene, camera);
    },
  };
  aim(new THREE.Vector3(0, 0.85, 3), new THREE.Vector3(0, 0.3, 0), 36, 0); show(0);
}

// ——— cameretta ———
const TOOLS = {
  pappa: ['Pappa', 'fame'], palla: ['Palla', 'gioco'], osso: ['Ossetto', 'denti'], nanna: ['Nanna', 'sonno'], comandi: ['Comandi', 'impara'], spazzola: ['Spazzola', 'pelo'],
};
const BY_AGE = [['pappa', 'palla', 'osso', 'nanna'], ['pappa', 'palla', 'comandi'], ['pappa', 'palla', 'comandi', 'spazzola']];

function openHome(care, first) {
  const room = makeRoom(), dog = new Dog(care.breed, care.stage);
  room.scene.add(dog.root); dog.root.position.set(0.1, 0, 0.2); dog.root.rotation.y = 0.2;
  const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let tool = null, close = false, pan = 0, panTo = 0, press = null, stroke = 0, back = 0, fun = 0, heartIn = 0, task = null, saveIn = 5, growing = false, uiIn = 0, lastBrush = 0;
  const pitch = () => [1.55, 1.15, 0.9][care.stage];
  const save = () => { care.last = Date.now(); store.save(care); };
  const hearts = (n) => { for (let i = 0; i < n; i++) setTimeout(() => { const [x, y] = onScreen(dog.headAt()); float('heart', x + (Math.random() - 0.5) * 60, y - 20); play('heart'); }, i * 140); };
  const io = { camera, care, room, say, hearts, sound: (n) => play(n, pitch()), zzz: (p) => { const [x, y] = onScreen(p); float('z', x + 14, y - 20, 'z'); }, changed: () => { ui(); save(); } };
  const brain = new Brain(dog, io);

  function ui() {
    $('name').textContent = care.name; $('age').textContent = care.info.name;
    $('grow').firstElementChild.style.width = `${care.progress * 100}%`;
    const n = $('needs');
    if (n.dataset.stage !== String(care.stage)) { n.dataset.stage = care.stage; n.innerHTML = care.info.needs.map((k) => `<div class="need" data-k="${k}"><span>${ICON[k]}</span>${NEEDS[k]}<i></i></div>`).join(''); }
    for (const e of n.children) { const v = care.needs[e.dataset.k]; e.style.setProperty('--v', v); e.classList.toggle('low', v < 35); }
    for (const e of $('tools').children) { const on = e.dataset.t === tool; e.classList.toggle('on', on); e.setAttribute('aria-pressed', on); }
    for (const e of $('tricks').children) e.style.setProperty('--v', care.skills[e.dataset.s]);
    $('back').hidden = !close || growing; $('menu').hidden = close; $('needs').hidden = growing; $('tricks').hidden = tool !== 'comandi'; $('home').classList.toggle('trick', tool === 'comandi');
    canvas.classList.toggle('near', close);
    if (!close) $('hand').hidden = true;
  }
  function buildTools() {
    $('tools').innerHTML = BY_AGE[care.stage].map((t) => `<button class="tool" data-t="${t}"><span>${ICON[TOOLS[t][1]]}</span>${TOOLS[t][0]}</button>`).join('');
    for (const b of $('tools').children) b.onclick = () => use(b.dataset.t);
    $('tricks').innerHTML = Object.entries(SKILLS).map(([k, v]) => `<button data-s="${k}">${v}<i></i></button>`).join('');
    for (const b of $('tricks').children) b.onclick = () => ask(b.dataset.s);
  }
  function setHand() { $('hand').innerHTML = tool === 'spazzola' ? ICON.brush : ICON.hand; }
  function approach() {
    if (close) return;
    close = brain.close = true; brain.start('near', brain.near()); setHand();
    if (!store.seen) { store.seen = 1; say('Trascina il dito sul cane per accarezzarlo. Ha un punto preferito: trovalo!'); }
  }
  function leave() { if (close) { close = brain.close = false; brain.start('idle', brain.idle()); } endTask(); }
  function endTask() { task = null; $('bravo').hidden = true; for (const b of $('tricks').children) b.disabled = false; }

  function use(t) {
    unlock(); play('tap');
    if (growing) return;
    if (brain.busy) { say(`Un attimo, ${care.name} è occupato.`); return; }
    endTask();
    if (tool === t) { tool = null; setHand(); ui(); return; }
    tool = null;
    if (brain.name === 'sleep' && t !== 'nanna') say(`Hai svegliato ${care.name}.`);
    brain.asleep = false;
    if (t === 'pappa' || t === 'osso' || t === 'nanna') {
      const need = TOOLS[t][1];
      if (care.needs[need] > 92) { say({ fame: `${care.name} è sazio.`, denti: `${care.name} ha già masticato abbastanza.`, sonno: `${care.name} non ha per niente sonno!` }[need]); ui(); return; }
      if (brain.name === 'sleep') { ui(); return; }
      leave(); brain.start(t === 'nanna' ? 'sleep' : t, t === 'pappa' ? brain.eat() : t === 'osso' ? brain.gnaw() : brain.sleep(true), t !== 'nanna');
    } else if (t === 'palla') { leave(); tool = t; say('Tocca il pavimento dove vuoi lanciarla.'); }
    else { tool = t; approach(); setHand(); say(t === 'comandi' ? 'Scegli un comando. Se lo fa giusto, premi subito Bravo!' : 'Passa la spazzola su tutto il pelo.'); }
    ui();
  }

  function ask(skill) {
    unlock(); if (task || growing) return;
    const did = care.obey(skill); task = { skill, did };
    for (const b of $('tricks').children) b.disabled = true;
    say(`«${care.name}, ${SKILLS[skill].toLowerCase()}!»`);
    const mine = task;
    brain.start('trick', brain.trick(skill, did, () => {
      if (task !== mine) return;
      $('bravo').hidden = false;
      setTimeout(() => { if (task === mine) { endTask(); if (did !== skill) say('Giusto non premiarlo: gli avevi chiesto altro. Riprova!'); } }, 3200);
    }));
  }
  $('bravo').onclick = () => {
    if (!task) return; const { skill, did } = task, ok = care.praise(skill, did); endTask();
    brain.start('cheer', brain.cheer(ok)); if (ok) hearts(4);
    say(ok ? (care.skills[skill] >= 100 ? `${care.name} ha imparato «${SKILLS[skill]}»!` : 'Bravissimo! Ha capito un po\' meglio.') : `Gli avevi chiesto «${SKILLS[skill]}», ma ha fatto «${SKILLS[did]}». Così si confonde.`);
    io.changed();
  };
  $('back').onclick = () => { play('tap'); tool = null; leave(); ui(); };
  $('menu').onclick = menu;

  function menu() {
    unlock(); play('tap');
    const days = Math.max(1, Math.floor((Date.now() - care.born) / 864e5) + 1);
    const c = modal(`<h2></h2><p></p><div class="row"><button class="pill">Suoni: ${sound.on ? 'sì' : 'no'}</button><button class="pill">Torna al canile</button></div><button class="main">Continua</button><small>Versione 1.${VERSION}</small>`);
    c.querySelector('h2').textContent = care.name; c.querySelector('p').textContent = `Insieme da ${days} ${days === 1 ? 'giorno' : 'giorni'}. ${care.info.intro}`;
    const [snd, bye, go] = c.querySelectorAll('button'); go.onclick = closeModal;
    snd.onclick = () => { sound.on = !sound.on; care.mute = !sound.on; snd.textContent = `Suoni: ${sound.on ? 'sì' : 'no'}`; save(); };
    bye.onclick = () => {
      const q = modal('<h2></h2><p>Troverà un\'altra famiglia e tu ricomincerai con un nuovo cucciolo. Non si può annullare.</p><button class="main">Resta con me</button><button class="pill">Lascialo al canile</button>');
      q.querySelector('h2').textContent = `Vuoi salutare ${care.name}?`; const [stay, leaveIt] = q.querySelectorAll('button');
      stay.onclick = closeModal; leaveIt.onclick = () => { store.save(null); openKennel(); };
    };
  }

  function growUp() {
    growing = true; tool = null; leave(); endTask(); brain.asleep = false; close = brain.close = true;
    brain.start('grow', (function* () { dog.look = camera.position; yield* brain.go(0, 0.5, 1.2); yield* brain.turn(camera.position.x, camera.position.z); dog.pose = 'sit'; dog.joy = 1; dog.pant = 1; yield* brain.wait(1); play('grow'); hearts(10);
      const from = dog.size; care.grow(); dog.build(care.breed, care.stage); const to = dog.size;
      for (let t = 0; t < 0.9; t += brain.dt) { const u = t / 0.9; dog.root.scale.setScalar(from + (to - from) * u + Math.sin(u * Math.PI * 4) * 0.06 * (1 - u)); yield; }
      dog.root.scale.setScalar(to); buildTools(); ui(); $('tools').hidden = true;
      const c = modal('<h2></h2><p></p><button class="main">Che bello!</button>', true);
      c.querySelector('h2').textContent = `${care.name} è ora ${care.stage === 1 ? 'un adolescente' : 'un cane adulto'}!`; c.querySelector('p').textContent = care.info.intro;
      let ok = false; c.querySelector('button').onclick = () => { ok = true; closeModal(); };
      while (!ok) yield;
      $('tools').hidden = false; growing = false; close = brain.close = false; save(); ui(); }()), true);
  }

  // Dito o mouse
  const cast = (e) => { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); };
  const hitDog = (e) => { cast(e); const h = ray.intersectObjects(dog.parts, false)[0]; if (h) return h.object.userData.part;
    // Tolleranza per le dita: vicino al cane vale come sul cane
    const c = dog.body.getWorldPosition(new THREE.Vector3()); return ray.ray.distanceToPoint(c) < 0.32 * dog.size ? 'body' : null; };
  const moveHand = (e) => { const h = $('hand'); h.hidden = !close || growing || (e.pointerType === 'touch' && !press); h.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; };

  function petting(e, part, d) {
    const brush = tool === 'spazzola';
    if (task || brain.name === 'trick') return;
    stroke += d; fun = 0.6;
    if (brush) {
      if (part !== 'body' && part !== 'tail' && part !== 'leg' && part !== 'ear') { dog.tilt = 0.25; return; }
      care.give('pelo', d * 0.012); if (now - lastBrush > 0.16) { lastBrush = now; play('brush'); if (Math.random() < 0.5) float('tuft', e.clientX, e.clientY); }
    }
    const best = part === dog.spot || (brain.name === 'belly' && part === 'body');
    care.give('coccole', d * (brush ? 0.003 : best ? 0.016 : 0.008));
    dog.joy = best ? 1 : 0.8; dog.shut = part === 'head' || part === 'ear' || best ? 1 : 0; dog.pant = dog.shut ? 0 : 1;
    if (part === 'head' || part === 'ear') { const [x] = onScreen(dog.headAt()); dog.tilt = Math.max(-0.35, Math.min(0.35, (x - e.clientX) / 160)); }
    if ((heartIn -= d) < 0) { heartIn = best ? 150 : 330; float('heart', e.clientX, e.clientY - 40); play('heart'); }
    if (part === 'body' && !brush) { back += d; if (back > 1500 && brain.name === 'near') { back = 0; brain.start('belly', brain.bellyUp()); say('Pancia all\'aria: si fida di te!'); } }
    if (brain.name === 'belly') brain.rest = Math.max(brain.rest || 0, 1.8);
  }

  view = {
    down(e) {
      press = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0, part: hitDog(e) }; moveHand(e);
    },
    move(e) {
      moveHand(e); if (!press) return;
      const dx = e.clientX - press.lx, dy = e.clientY - press.ly, d = Math.hypot(dx, dy); press.lx = e.clientX; press.ly = e.clientY; press.moved += d;
      if (growing) return;
      if (close) { const part = hitDog(e); if (part) petting(e, part, Math.min(d, 60)); }
      else panTo = Math.max(-0.75, Math.min(0.75, panTo + dx / innerWidth * 1.6));
    },
    up(e) {
      const p = press; press = null; if (e.pointerType === 'touch') $('hand').hidden = true;
      if (!p || p.moved > 14 || growing || e.type === 'pointercancel') return;
      if (close) { if (p.part === 'head') { dog.blink = 0; dog.tilt = (Math.random() - 0.5) * 0.7; } return; }
      if (tool === 'palla') {
        if (brain.busy) return; cast(e); const q = ray.ray.intersectPlane(floor, new THREE.Vector3());
        const x = q && q.z < 2.4 ? q.x : 0, z = q && q.z < 2.4 ? q.z : -0.8;
        brain.asleep = false; brain.throwBall(Math.max(AREA.x0, Math.min(AREA.x1, x)), Math.max(AREA.z0, Math.min(0.9, z))); play('tap'); return;
      }
      if (!p.part || brain.busy) return;
      if (brain.name === 'sleep' && brain.asleep) { say(`Shh, ${care.name} sta dormendo.`); return; }
      if (brain.name === 'sock' && brain.held) { brain.start('giveSock', brain.giveSock(), true); return; }
      approach(); ui();
    },
    frame(dt) {
      const paused = !$('modal').hidden && !growing;
      if (!paused) { care.tick(dt, brain.asleep); brain.update(dt); }
      if ((fun -= dt) < 0 && close && (brain.name === 'near' || brain.name === 'belly')) { dog.shut = 0; dog.joy += (0.7 - dog.joy) * Math.min(1, dt * 2); }
      const h = new Date(); room.light(h.getHours() + h.getMinutes() / 60, brain.asleep, dt);
      const p = dog.root.position, s = dog.size, base = new THREE.Vector3(0, 1.42, 3.35);
      if (close) {
        const dir = base.clone().sub(p).setY(0).normalize(), far = 0.62 + s * 0.95 + (brain.name === 'belly' ? 0.6 * s : tool === 'comandi' ? 0.75 * s : growing ? 0.35 * s : 0);
        const low = growing ? 0.24 : tool === 'comandi' ? 0.2 : 0.37;
        aim(new THREE.Vector3(p.x + dir.x * far, 0.16 + s * 0.68, p.z + dir.z * far), new THREE.Vector3(p.x, s * low, p.z), 27, dt);
      } else {
        pan += (panTo - pan) * Math.min(1, dt * 8);
        const follow = Math.atan2(p.x, 3.35 - p.z) * 0.45, a = follow - pan;
        aim(base, new THREE.Vector3(Math.sin(a) * 3.4, 0.5, 3.35 - Math.cos(a) * 3.4), 41, dt);
        if (!press) panTo *= Math.exp(-dt * 0.25);
      }
      renderer.render(room.scene, camera);
      if ((uiIn -= dt) < 0) { uiIn = 0.3; ui(); }
      if ((saveIn -= dt) < 0) { saveIn = 5; save(); }
      if (care.readyToGrow && !growing && !brain.busy && !task && !brain.asleep && !paused && !press) growUp();
    },
    save, back() { if (!$('modal').hidden) { if (!growing) closeModal(); return true; } if (close || tool) { $('back').onclick(); return true; } return false; },
  };
  if (!first) care.away(Date.now());
  sound.on = !care.mute; $('needs').dataset.stage = ''; buildTools(); ui(); save(); $('kennel').hidden = true; $('home').hidden = false; $('bravo').hidden = true; $('tools').hidden = false;
  aim(new THREE.Vector3(0, 1.42, 3.35), new THREE.Vector3(0, 0.5, 0), 41, 0);
  setTimeout(() => say(first ? `Benvenuto a casa, ${care.name}! Tocca il cane per avvicinarti.` : `${care.name} ti stava aspettando!`), 500);
  if (window.__test) Object.assign(window.__test, { care, brain, dog, use, camera, ui });
}

// ——— ciclo ———
$('prev').innerHTML = ICON.left; $('next').innerHTML = ICON.right; $('menu').innerHTML = ICON.menu;
canvas.onpointerdown = (e) => { unlock(); try { canvas.setPointerCapture(e.pointerId); } catch { /* puntatore già finito */ } view.down(e); };
canvas.onpointermove = (e) => view.move(e);
canvas.onpointerup = canvas.onpointercancel = (e) => view.up(e);
document.oncontextmenu = (e) => e.preventDefault();
document.addEventListener('visibilitychange', () => { if (document.hidden && view.save) view.save(); });
addEventListener('pagehide', () => view.save && view.save());
window.onAndroidBack = () => (view.back ? view.back() : !$('modal').hidden && (closeModal(), true));
window.canReload = () => false; // un gioco scaricato si apre al prossimo avvio

const saved = store.load();
if (saved && BREEDS[saved.breed]) openHome(new Care(saved), false); else openKennel();
let last = performance.now();
renderer.setAnimationLoop((t) => { const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t; now += dt; view.frame(dt); });
