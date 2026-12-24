# Castle Crack

Gioco di strategia 3D per Android: collega le torri, manda i tuoi omini e conquista la mappa.
Offline, senza pubblicità, senza acquisti, open source (MIT).

**Scarica l'APK** dalla pagina [Releases](../../releases/latest) (Android 6 o successivo).

## iPhone
Apri **https://axonaudio91.github.io/Castle-crack/** in Safari, poi **Condividi → Aggiungi alla schermata Home**.
Dopo la prima apertura funziona anche senza internet.

## Come si gioca
- Trascina da una tua torre a un'altra per aprire una strada.
- Passa il dito attraverso una strada per tagliarla.
- Con 10 omini una torre apre 2 strade, con 30 ne apre 3.
- Fabbriche: mandano carri armati. Cannoni: colpiscono i nemici vicini. Mine, ostacoli ed edifici bloccano le strade.

## Ogni settimana
Tutto si sblocca in base alla data del telefono, senza internet e senza aggiornare l'app:

- **10 livelli nuovi** ogni lunedì (da 120 fino a 640, un anno di contenuti)
- **3 missioni** nuove e un baule con una skin
- **vetrina** con 3 skin a rotazione

## Premi
Monete a ogni vittoria, un baule ogni 5 livelli, un regalo al giorno. In Bottega: potenziamenti,
13 skin per gli omini e 5 colori. I nemici si rafforzano coi livelli e insieme ai tuoi potenziamenti.

## Struttura
- `www/` il gioco (HTML + JavaScript, gira anche in un browser)
- `src/scene3d.js` la grafica 3D (three.js, licenza MIT): dopo una modifica `npm install && npm run scena`
- `java/`, `AndroidManifest.xml`, `res/` l'involucro Android
- `build.sh` crea l'APK e la versione web in `docs/` (GitHub Pages); `web/` contiene i file solo web
- `tools/prova.js` un giocatore automatico che controlla che i livelli siano vincibili

## Firma
La chiave in `chiave-firma/` non è nel repository e non va pubblicata. Per aggiornare l'app senza
disinstallarla serve sempre la stessa chiave.

## Esercito

Vincendo i livelli si sbloccano 6 soldati e 5 carri armati più forti (Bottega → Esercito).
Anche i nemici si rinforzano, ma meno di te.
Con le monete si potenziano forza, resistenza e velocità di soldati e carri (Bottega → Potenzia).
Le torri al MAX mandano truppe più fitte e veloci, e chi le raggiunge le attraversa e prosegue.

## Aggiornamenti e salvataggi

Dalla versione 3.4 il gioco si aggiorna da solo: nella schermata iniziale compare il pulsante "Aggiorna".
La prima volta Android chiede il permesso di installare app da Castle Crack: va concesso.
I progressi restano salvati: non serve disinstallare.

Per chi pubblica una versione: alzare versionCode in AndroidManifest.xml, eseguire `./build.sh`
e fare il push della cartella `update/`. L'APK va firmato sempre con la stessa chiave.
