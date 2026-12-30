// I tesori della passeggiata: `coins` quante monete valgono, `rare` quanto è facile trovarli.
export const FINDS = {
  bastone: { name: 'Bastone perfetto', text: 'Dritto, leggero, croccante al punto giusto.', coins: 2, rare: 10 },
  pigna: { name: 'Pigna', text: 'Dice che è un riccio. Non lo contraddire.', coins: 2, rare: 10 },
  piuma: { name: 'Piuma', text: 'Il piccione la rivuole indietro.', coins: 3, rare: 9 },
  calzino: { name: 'Calzino spaiato', text: 'Ecco dove finiscono tutti.', coins: 4, rare: 8 },
  tennis: { name: 'Pallina da tennis', text: 'Un po\' bavosa. Ora ancora di più.', coins: 5, rare: 7 },
  ciambella: { name: 'Mezza ciambella', text: 'L\'altra metà è misteriosamente sparita.', coins: 3, rare: 7 },
  soldo: { name: 'Moneta con la zampa', text: 'Una moneta per cani. Al negozietto la accettano.', coins: 15, rare: 5 },
  chiave: { name: 'Chiave misteriosa', text: 'Non apre niente di casa tua. Hai controllato.', coins: 6, rare: 4 },
  gnomo: { name: 'Cappello da gnomo', text: 'Da qualche parte c\'è uno gnomo con la testa fredda.', coins: 8, rare: 4 },
  quadrifoglio: { name: 'Quadrifoglio', text: 'Porta fortuna. Prima che se lo mangi.', coins: 10, rare: 3 },
  dentiera: { name: 'Dentiera', text: 'Qualcuno la sta cercando. Laviamola bene.', coins: 9, rare: 3 },
  antenna: { name: 'Antenne da alieno', text: 'Meglio non fare domande.', coins: 20, rare: 1.5 },
};
/** Sceglie un tesoro: quelli che non hai ancora escono un po' più spesso. */
export function pickFind(have, rnd = Math.random) {
  const list = Object.keys(FINDS), w = list.map((k) => FINDS[k].rare * (have[k] ? 1 : 1.6)); let r = rnd() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) if ((r -= w[i]) < 0) return list[i]; return list[0];
}
