# Kettenkrach

Rundenbasiertes Online-Panzerspiel fürs Handy, für 2 bis 6 Panzer.

Spielen: https://bujano.github.io/kettenkrach/

- `index.html` ist das fertige Spiel, gebaut aus `quelle/` mit `node quelle/build.js`.
- `node quelle/test.js` prüft, dass alle Handys denselben Spielverlauf berechnen.
- Online-Räume laufen über die Firebase-Datenbank, sobald deren Regeln `rooms` erlauben (`quelle/firebase-regeln.json`). Sonst laufen sie direkt zwischen den Handys über [PeerJS](https://peerjs.com) (MIT-Lizenz, siehe `peerjs-LICENSE.txt`).
- Level, Schrauben und Upgrades stehen in `quelle/save.js`. Dort kommt in `CLOUD` die Adresse der Firebase Realtime Database hinein, die Regeln dazu liegen in `quelle/firebase-regeln.json`.
