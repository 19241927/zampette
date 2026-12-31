// I titoli dell'allenatore e il regalo di ogni livello.
export const TITLES = ['', 'Principiante', 'Amico dei cani', 'Mano gentile', 'Naso fino', 'Maestro di trucchi', 'Re delle coccole', 'Cuoco a quattro zampe', 'Capobranco', 'Esperto di code', 'Occhio d\'aquila', 'Cuore grande', 'Campione', 'Grande maestro', 'Leggenda'];
export const titleOf = (level) => TITLES[Math.min(level, TITLES.length - 1)];
/** Le monete in regalo a ogni livello. */
export const giftOf = (level) => 20 + 10 * Math.min(level, 14);
