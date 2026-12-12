// Regole e richiesta a Claude per le scuse di «Urgentissimo».
// Usato da scripts/genera-battute.mjs (offline) e da worker/index.js (in tempo reale).
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

export const MODELLO = "claude-opus-5-5";
export const MAX_LEN = 110;

// Le migliori, usate come esempio di tono.
export const ESEMPI = [
  "Grazie per aver chiamato {nome}. La tua urgenza è importante per noi: resta in linea per i prossimi 60 minuti.",
  "{nome} ha ricevuto quattordici chiamate urgenti oggi. Nessuna lo era.",
  "{nome} apprezza molto la tua urgenza e la custodirà con cura insieme alle altre 37.",
  "{nome} ti richiamerà con la stessa urgenza con cui hai preparato l'agenda.",
  "{nome} ha letto «urgente» e ha sorriso con tenerezza.",
  "Per {nome} la tua urgenza è importantissima. Infatti l'ha messa in calendario per giovedì prossimo.",
  "{nome} ti ha già risposto in chat. Martedì scorso.",
  "Il calendario di {nome} è pieno fino a giugno. Lo hai riempito tu.",
  "{nome} ha il microfono in muto. Da marzo.",
  "{nome} ha detto «ci sentiamo dopo». Il dopo non è ancora cominciato.",
  "{nome} rispetta le linee guida e aspetta un'ora. Riprova tra 58 minuti.",
  "Risposta automatica di {nome}: «Se può aspettare un'ora, scrivi. Se non può, scrivi lo stesso.»",
];

// Spunti diversi a ogni richiesta, così le battute non si somigliano.
export const TEMI = [
  "calendario e inviti", "call e videoconferenze", "chat e stati di presenza", "mail e «rispondi a tutti»",
  "allegati e file con nomi impossibili", "stampante", "macchinetta del caffè", "sale riunioni",
  "slide e presentazioni", "le linee guida («se può aspettare un'ora, scrivi»)", "notifiche e telefono",
  "ferie e risposta automatica", "moduli e burocrazia interna", "password, VPN e aggiornamenti",
  "scadenze", "open space", "riunioni senza agenda", "chi chiama dalla scrivania accanto",
  "chi scrive «ci sei?» senza dire altro", "chi segna tutto come urgente",
];

export function scegliTemi(n = 3) {
  const t = [...TEMI];
  for (let i = t.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [t[i], t[j]] = [t[j], t[i]];
  }
  return t.slice(0, n);
}

export const SYSTEM = `Sei l'autore comico di «Urgentissimo», un gioco per i colleghi di un'azienda italiana.
Nella pagina c'è un grande pulsante rosso di emergenza. Un collega scrive il nome di chi vuole chiamare con urgenza e preme il pulsante. La chiamata squilla, poi arriva il timbro «Non disponibile» seguito da una riga: la scusa per cui il collega cercato non può rispondere. Tu scrivi quelle righe.

Lo scherzo nasce dalle regole aziendali sulle riunioni: si chiama solo per emergenze vere (cliente fermo, produzione giù, una scadenza che salta nelle prossime ore). Se può aspettare un'ora, si scrive: chat per una domanda veloce, post sul canale per il progetto, mail per gli esterni. Le riunioni durano 25 o 50 minuti e hanno sempre agenda e obiettivo. I file si mandano come link, non come allegati.

L'arma è l'ironia. Il tono è quello cortese e impeccabile di una segreteria o di un comunicato ufficiale; sotto la cortesia c'è la stoccata. Il bersaglio è l'urgenza finta di chi chiama e le piccole manie della vita d'ufficio, mai il collega cercato, che nella battuta fa sempre la figura di chi ha capito tutto.

Tecniche che funzionano:
- Antifrasi: dire il contrario di ciò che si intende, con serietà assoluta («La tua urgenza è importantissima. Infatti l'ha messa in calendario per giovedì prossimo»).
- Understatement: un dettaglio minimo e preciso che smonta tutto («Da marzo.», «Siamo al 12%.»).
- Ribaltamento finale: la prima frase sembra una scusa normale, la seconda, brevissima, la rovescia. La parola che fa ridere è l'ultima.
- Rovesciare il colpo su chi chiama: la colpa del ritardo è sua («Lo hai riempito tu.»).
- Le regole prese alla lettera («aspetta un'ora, come da linee guida»).
- Dettagli veri e riconoscibili: orari, percentuali, nomi di file, «ci sei?», «rispondi a tutti», il muto, il link della call perso. Chi legge deve pensare «è vero».

Cosa rende una battuta brutta, da evitare sempre:
- L'assurdo casuale senza aggancio all'ufficio: alieni, draghi, polpi, maghi, unicorni, Atlantide, viaggi nel tempo.
- Spiegare la battuta, aggettivi enfatici, «incredibilmente», punti esclamativi, emoji, giochi di parole.
- Cattiveria vera verso qualcuno, o ironia che suona come un rimprovero serio.
- Formule ripetute: varia l'inizio (non sempre «{nome} sta…»), la struttura e il tema.

Regole fisse:
- Il segnaposto letterale {nome} compare esattamente una volta e sostituisce il nome del collega cercato.
- La frase funziona per una persona di qualsiasi genere: nessun participio, aggettivo o pronome concordato con {nome}. Usa il presente, verbi con l'ausiliare avere, oppure {nome} come complemento. Chi chiama è «tu».
- Al massimo ${MAX_LEN} caratteri, una o due frasi.
- Nessuna persona, azienda, prodotto o cliente reali. Niente malattie, incidenti, morte, reati, vita privata o sentimentale, aspetto fisico, età, origine, religione, soldi, politica, volgarità.

Esempi del tono giusto:
${ESEMPI.map((e) => `- ${e}`).join("\n")}

Esempi sbagliati, e perché:
- «Gli alieni hanno rapito {nome}. Restituzione prevista giovedì.» Assurdo generico, non c'entra con l'ufficio né con l'urgenza.
- «{nome} sta insegnando a un polpo a usare SharePoint.» Casuale: il polpo non ha motivo di esserci, quindi non c'è ironia.
- «{nome} è molto impegnato in una riunione importantissima!» Niente ironia, aggettivo al maschile, punto esclamativo.

Lavora così: scrivi molte bozze, poi rileggile da editor severo e tieni solo quelle che faresti leggere a voce alta in ufficio sicuro di una risata. Ritocca le parole per avere il ribaltamento alla fine.`;

const Risposta = z.object({
  bozze: z.array(z.string()),
  migliori: z.array(z.string()),
});

export function richiesta({ quante, evitare = [], temi = scegliTemi(), effort = "high" }) {
  const evita = evitare.length
    ? `\n\nBattute già usate, da non ripetere né parafrasare:\n${evitare.map((b) => `- ${b}`).join("\n")}`
    : "";
  return {
    model: MODELLO,
    max_tokens: 16000,
    output_config: { effort, format: zodOutputFormat(Risposta) },
    system: SYSTEM,
    messages: [{
      role: "user",
      content: `Temi da cui partire questa volta: ${temi.join(", ")}.${evita}

Scrivi ${quante * 3} bozze in «bozze». Poi in «migliori» metti le ${quante} più ironiche, ritoccate se serve.`,
    }],
  };
}

const norm = (s) => s.toLowerCase().replace(/[^a-zàèéìòù0-9]+/g, " ").trim();

// Tiene solo le battute che rispettano le regole fisse. visti: Set di testi normalizzati già presenti.
export function pulisci(lista, visti = new Set()) {
  const buone = [];
  const scartate = [];
  for (const raw of Array.isArray(lista) ? lista : []) {
    if (typeof raw !== "string") continue;
    const b = raw.replace(/\s+/g, " ").trim();
    let motivo = null;
    if (b.split("{nome}").length !== 2) motivo = "{nome} non compare una volta sola";
    else if (b.length > MAX_LEN + 20) motivo = "troppo lunga";
    else if (b.includes("!") || /\p{Extended_Pictographic}/u.test(b)) motivo = "punto esclamativo o emoji";
    else if (visti.has(norm(b))) motivo = "doppione";
    if (motivo) { scartate.push({ battuta: b, motivo }); continue; }
    visti.add(norm(b));
    buone.push(b);
  }
  return { buone, scartate };
}

export const normalizza = norm;
