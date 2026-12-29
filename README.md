# Kettenkrach

Rundenbasiertes Online-Panzerspiel fürs Handy, für 2 bis 6 Panzer.

Spielen: https://bujano.github.io/kettenkrach/

- `index.html` ist das fertige Spiel, gebaut aus `quelle/` mit `node quelle/build.js`.
- `node quelle/test.js` prüft, dass alle Handys denselben Spielverlauf berechnen.
- Online-Räume laufen direkt zwischen den Handys über [PeerJS](https://peerjs.com) (MIT-Lizenz, siehe `peerjs-LICENSE.txt`).
