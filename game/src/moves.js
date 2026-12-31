// Le mosse speciali: si imparano vincendo le battaglie di ballo. Qui c'è solo il movimento, senza grafica.
export const SPECIALS = {
  idrante: { name: 'L\'idrante', text: 'Una zampa dietro la testa, l\'altra annaffia tutto il quartiere.' },
  doggie: { name: 'Il Doggie', text: 'Ondeggia e si liscia il ciuffo. Lo stile non si insegna, o forse sì.' },
  lunare: { name: 'Passo lunare', text: 'Va avanti, ma va indietro.' },
  trottola: { name: 'La trottola', text: 'Sulla schiena, a tutta velocità.' },
  verme: { name: 'Il verme', text: 'Un\'onda dal muso alla coda. Lucida anche i pavimenti.' },
  robot: { name: 'Robodog', text: 'Bip. Bop. Bau.' },
  backflip: { name: 'Doppio backflip', text: 'Due giri in aria. Atterraggio quasi sempre in piedi.' },
};
/** Quella che sanno fare tutti fin dal primo giorno. */
export const FIRST = 'piroetta';
export const ALL = { [FIRST]: { name: 'La piroetta', text: 'Vola girando su sé stesso. La sanno fare tutti, ma lui di più.' }, ...SPECIALS };
/** Punti che servono per ogni mossa nuova: la prima arriva subito, poi ci vuole di più. */
export const NEED = [1, 3, 3, 4, 4, 5, 5];

const smooth = (u) => u * u * (3 - 2 * u), wave = (u) => Math.sin(u * Math.PI * 2);
/**
 * Com'è messo il cane a un certo punto della mossa: `u` da 0 a 1, `n` quante battute dura.
 * `arms`: zampe davanti (sinistra e destra), ognuna con [di lato, in avanti, piega].
 */
export function perform(id, u, n = 4) {
  const b = u * n, beat = Math.floor(b), e = b - beat, snap = smooth(Math.min(1, e * 2.6));
  if (id === FIRST) { const h = u * 2 % 1, k = Math.max(0, Math.min(1, (h - 0.12) / 0.7)); return { pose: 'su', rot: smooth(k) * Math.PI * 6, y: Math.sin(k * Math.PI) * 0.55, arms: [[-2.5, 0.1, -0.5], [2.5, 0.1, 0.5]] }; }
  if (id === 'idrante') { // la zampa tesa va a scatti e poi torna indietro di colpo
    const half = u * 2 % 1, sweep = half < 0.8 ? -0.95 + 1.9 * (Math.floor(half / 0.8 * 7) + smooth(Math.min(1, half / 0.8 * 7 % 1 * 2))) / 7 : 0.95 - 1.9 * smooth((half - 0.8) / 0.2);
    return { pose: 'su', rot: sweep * 0.85, tilt: -0.22, arms: [[-2.35, 0.2, -2.0], [1.5, -0.35, 0.05]], y: Math.abs(Math.sin(b * Math.PI)) * 0.02 };
  }
  if (id === 'doggie') { const s = beat % 2 ? 1 : -1, k = Math.sin(e * Math.PI); return { pose: 'su', rot: s * 0.34 * snap, x: s * 0.07 * snap, tilt: s * (0.38 - k * 0.2), arms: s > 0 ? [[-0.7, -0.6, -0.9], [2.3 - k * 0.5, -0.3, 1.5 + k * 0.6]] : [[-2.3 + k * 0.5, -0.3, -1.5 - k * 0.6], [0.7, -0.6, 0.9]], y: -k * 0.015 }; }
  if (id === 'lunare') { const s = Math.floor(u * 2) % 2 ? 1 : -1, h = u * 2 % 1; return { pose: 'stand', rot: s * 1.35, x: -s * (h - 0.5) * 0.6, gait: -9, run: 0.55, tilt: 0.12 * wave(b / 2) }; }
  if (id === 'trottola') return { pose: 'belly', rot: Math.PI * 2 * Math.round(n * 1.75) * (u < 0.85 ? smooth(u / 0.85) : 1), y: 0 };
  if (id === 'verme') { const w = wave(b / 1.5); return { pose: 'lie', rot: 0.95, pitch: w * 0.42, y: 0.06 + Math.abs(w) * 0.07, x: (u - 0.5) * 0.35 }; }
  if (id === 'robot') { const p = [[0.5, 0.25, 1.45, -1.5, 1.4, 1.5], [-0.5, -0.25, 1.45, 1.5, 1.4, -1.5], [0, 0.3, 1.45, 1.5, 0.3, 0], [0.25, -0.3, 0.3, 0, 1.45, 1.5]], q = p[(beat * 2 + (e > 0.5 ? 1 : 0)) % 4]; return { pose: 'su', rot: q[0], tilt: q[1], arms: [[-q[2], 0, -q[3]], [q[4], 0, q[5]]], stiff: 1 }; }
  if (id === 'backflip') { const h = u * 2 % 1, k = Math.max(0, Math.min(1, (h - 0.2) / 0.62)); return { pose: h < 0.2 || h > 0.86 ? 'bow' : 'stand', rot: -0.85, y: Math.sin(k * Math.PI) * 0.6, flip: smooth(k) }; }
  return { pose: 'stand', rot: 0 };
}
/** Mette il cane nella posizione data da `perform`. */
export function strike(dog, p, face, dt) {
  Object.assign(dog, { pose: p.pose, tilt: p.tilt || 0, flip: p.flip || 0, hop: p.y || 0, bend: p.pitch || 0, arms: p.arms || null, joy: 1, look: null }); dog.root.rotation.y = face + p.rot; if (p.gait) dog.gait += p.gait * dt; dog.speed = p.run || 0;
}
export const relax = (dog) => Object.assign(dog, { tilt: 0, flip: 0, hop: 0, bend: 0, arms: null });
