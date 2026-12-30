# Zampette

Scegli un cucciolo al canile, portalo nella tua cameretta e prenditene cura mentre cresce.

Tre bisogni: pappa, gioco e coccole. Ogni età ha il suo ritmo e sblocca qualcosa: i comandi da
adolescente, la spazzola da adulto. Di notte, secondo l'ora vera, il cane dorme.

A ogni modifica su `main` GitHub esegue i test, crea l'APK e lo pubblica nelle release.

- `game/`: il gioco (Three.js). Razze in `src/dog.js`, bisogni, cibi, giochi e crescita in `src/logic.js`,
  comportamenti in `src/brain.js`, stanza e canile in `src/room.js`.
- `android/`: l'app che lo contiene e gli aggiornamenti.

Prova sul computer: `cd game && npm ci && npm run build`, poi apri `game/dist/index.html`.

`android/hobby.keystore` è una chiave da hobby, pubblica: per il Play Store ne serve una privata.
