# Urgentissimo

Pulsante di emergenza per chiamare un collega. Premere solo in caso di urgenza.

Si scrive il nome del collega, si preme il fungo rosso e si attende la risposta.

## Contenuto

- `index.html`: l'app, in un solo file (logo e stili inclusi; i caratteri arrivano da Google Fonts).
- `battute.json`: le scuse che l'app mostra dopo «Non disponibile». `{nome}` viene sostituito con il nome scritto.
- `scripts/genera-battute.mjs`: genera battute nuove con l'API di Claude e le aggiunge a `battute.json`.
- `manifesto-A4.pdf`: il manifesto di sicurezza da stampare in A4.

## Sito

Il sito è pubblicato con GitHub Pages dal ramo `main`, cartella principale. Ogni modifica su `main` aggiorna il sito.

## Generare battute nuove

### Dal computer

```bash
npm install
ant auth login   # oppure imposta ANTHROPIC_API_KEY
npm run battute -- 20
```

Lo script chiede a Claude 20 battute nuove (da 1 a 60), scarta doppioni e frasi senza `{nome}`, aggiunge le altre a `battute.json` e le stampa. Poi rileggi il file, togli quelle che non ti piacciono e fai commit e push.

### Da GitHub

1. In **Settings → Secrets and variables → Actions** aggiungi il secret `ANTHROPIC_API_KEY`.
2. In **Actions → Genera battute → Run workflow** scegli quante battute generare.

Il workflow aggiunge le battute a `battute.json` e fa commit su `main`.

La chiave resta nel computer o nei secret di GitHub: la pagina pubblicata legge solo `battute.json` e non chiama mai l'API.

Il nome scritto nel campo resta nella pagina: non viene salvato né inviato.

Per tutto il resto vale la regola di sempre: se può aspettare un'ora, scrivi.
