# Urgentissimo

Pulsante di emergenza per chiamare un collega. Premere solo in caso di urgenza.

Si scrive il nome del collega, si preme il fungo rosso e si attende la risposta.

## Contenuto

- `index.html`: l'app, in un solo file (logo e stili inclusi; i caratteri arrivano da Google Fonts).
- `battute.json`: le scuse che l'app mostra dopo «Non disponibile». `{nome}` viene sostituito con il nome scritto.
- `config.json`: l'indirizzo della funzione che genera battute in tempo reale (vuoto = si usano solo quelle di `battute.json`).
- `lib/battute.mjs`: le regole di tono e la richiesta a Claude, condivise da script e funzione.
- `worker/index.js` e `wrangler.toml`: la funzione Cloudflare per le battute in tempo reale.
- `scripts/genera-battute.mjs`: genera battute nuove e le aggiunge a `battute.json`.
- `manifesto-A4.pdf`: il manifesto di sicurezza da stampare in A4, con il QR verso il sito.

## Sito

Il sito è pubblicato con GitHub Pages dal ramo `main`, cartella principale: https://gzileni.github.io/urgentissimo/

## Il tono delle battute

Ironia da segreteria: cortesia impeccabile con la stoccata in fondo. Il bersaglio è l'urgenza finta di chi chiama e le manie dell'ufficio, mai il collega cercato. Le regole complete, con esempi buoni e cattivi, sono in `lib/battute.mjs`: per cambiare il tono si modifica lì.

## Battute in tempo reale

La pagina pubblica non può contenere la chiave API, quindi una piccola funzione Cloudflare la tiene come secret e chiama Claude per conto della pagina. All'apertura la pagina chiede subito 4 battute nuove; se la funzione non risponde entro 8 secondi usa quelle di `battute.json`. La pagina non invia niente: il nome scritto non lascia il browser.

```bash
npm install
npx wrangler login
npx wrangler secret put ANTHROPIC_API_KEY
npx wrangler deploy
```

`wrangler deploy` stampa l'indirizzo della funzione, per esempio `https://urgentissimo.<tuo-sottodominio>.workers.dev`. Scrivilo in `config.json` aggiungendo `/battute`:

```json
{ "api": "https://urgentissimo.<tuo-sottodominio>.workers.dev/battute" }
```

Poi commit e push. Protezioni già attive: risponde solo al sito `https://gzileni.github.io`, al massimo 6 richieste al minuto per indirizzo IP, nessun dato dalla pagina. Conviene anche impostare un limite di spesa nella Claude Console. Modello e impegno (`EFFORT` in `wrangler.toml`) decidono qualità, velocità e costo.

## Generare battute da tenere

### Dal computer

```bash
npm install
ant auth login   # oppure imposta ANTHROPIC_API_KEY
npm run battute -- 15
```

Lo script chiede a Claude 45 bozze, tiene le 15 più ironiche, scarta doppioni e frasi senza `{nome}`, le aggiunge a `battute.json` e le stampa. Rileggi il file, togli quelle che non ti piacciono e fai commit e push.

### Da GitHub

1. In **Settings → Secrets and variables → Actions** aggiungi il secret `ANTHROPIC_API_KEY`.
2. In **Actions → Genera battute → Run workflow** scegli quante battute generare.

Il workflow aggiunge le battute a `battute.json` e fa commit su `main`.

Il nome scritto nel campo resta nella pagina: non viene salvato né inviato.

Per tutto il resto vale la regola di sempre: se può aspettare un'ora, scrivi.
