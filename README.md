# Zampette

Scegli un cucciolo al canile, portalo nella tua cameretta e prenditene cura mentre cresce.

Quattro bisogni: pappa, gioco, coccole e pulizia. In più bisogna insegnargli a fare la pipì in
giardino. Crescendo sblocca nuovi comandi. Di notte, secondo l'ora vera, il cane dorme.

Le voci segnate `later` in `game/src/logic.js` si vedono come «???»: manca ancora il modo di sbloccarle.

A ogni modifica su `main` GitHub esegue i test, crea l'APK e lo pubblica nelle release.

- `game/`: il gioco (Three.js). Razze in `src/dog.js`, bisogni, menu, comandi e crescita in `src/logic.js`,
  comportamenti in `src/brain.js`, salotto, giardino e canile in `src/room.js`.
- `android/`: l'app che lo contiene e gli aggiornamenti.

Prova sul computer: `cd game && npm ci && npm run build`, poi apri `game/dist/index.html`.

`android/hobby.keystore` è una chiave da hobby, pubblica: per il Play Store ne serve una privata.

## Modelli per Blender

`modelli/zampette-cani-blender.zip` contiene cucciolo e adulto di ogni razza in formato `.glb` (File → Import → glTF 2.0), con colori e scheletro.
Si rigenerano con `npm run blender` in `game/` (serve Playwright). Il gioco per ora costruisce i cani da `src/dog.js` e non legge questi file.
