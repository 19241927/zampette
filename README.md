# Zampette

Scegli un cucciolo al canile, portalo nella tua cameretta e prenditene cura mentre cresce.

- **Cucciolo**: pappa, nanna, coccole, dentini da far passare con l'ossetto.
- **Adolescente**: pappa, gioco, coccole, comandi da imparare. E calzini da rubare.
- **Adulto**: pappa, gioco, coccole, pelo da spazzolare.

A ogni modifica su `main` GitHub esegue i test, crea l'APK e lo pubblica nelle release.

- `game/`: il gioco (Three.js). Razze in `src/dog.js`, bisogni e crescita in `src/logic.js`,
  comportamenti in `src/brain.js`, stanza e canile in `src/room.js`.
- `android/`: l'app che lo contiene e gli aggiornamenti.

Prova sul computer: `cd game && npm ci && npm run build`, poi apri `game/dist/index.html`.

`android/hobby.keystore` è una chiave da hobby, pubblica: per il Play Store ne serve una privata.
