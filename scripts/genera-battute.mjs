// Genera nuove scuse assurde con l'API di Claude e le aggiunge a battute.json.
// Uso: node scripts/genera-battute.mjs [quante]   (default 20)
// Credenziali: `ant auth login` oppure la variabile ANTHROPIC_API_KEY.
import { readFile, writeFile } from "node:fs/promises";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

const FILE = new URL("../battute.json", import.meta.url);
const QUANTE = Math.min(Math.max(parseInt(process.argv[2] ?? "20", 10) || 20, 1), 60);
const MAX_LEN = 110;

const { battute: esistenti } = JSON.parse(await readFile(FILE, "utf8"));

const Risposta = z.object({ battute: z.array(z.string()) });

const system = `Sei l'autore comico di «Urgentissimo», un gioco interno di un'azienda italiana.
La pagina ha un grande pulsante rosso di emergenza: un collega scrive il nome di chi vuole chiamare con urgenza e preme il pulsante.
La chiamata "squilla" e poi arriva il timbro «Non disponibile» seguito da una riga: la scusa assurda per cui il collega cercato non può rispondere. Tu scrivi quelle righe.

Il senso dello scherzo: in azienda si chiama solo per emergenze vere. Se può aspettare un'ora, si scrive.

Come deve essere una battuta:
- Contiene il segnaposto letterale {nome} esattamente una volta.
- Funziona per una persona di qualsiasi genere: nessun participio, aggettivo o pronome concordato con {nome}. Usa il presente, verbi con l'ausiliare avere, oppure {nome} come complemento.
- Tono serissimo da comunicato ufficiale applicato a una situazione surreale: il contrasto fa ridere. Un dettaglio preciso e inaspettato (un orario, un numero, un oggetto banale) vale più di un aggettivo.
- Fantasia libera e innocua: animali, creature mitiche, spazio, oggetti dell'ufficio che prendono vita, burocrazia assurda, imprese inutili, la vita d'ufficio (riunioni senza agenda, allegati, stampanti, caffè).
- Una o due frasi brevi, al massimo ${MAX_LEN} caratteri.
- Niente emoji, niente punti esclamativi, niente giochi di parole che funzionano solo in inglese.
- Nessuna persona, azienda o cliente reali. Niente malattie, incidenti, morte, reati, vita privata o sentimentale, aspetto fisico, età, origine, religione, soldi, politica; niente che metta in cattiva luce il collega; niente volgarità.
- Ogni battuta usa un'idea diversa dalle altre e da quelle già esistenti.`;

const user = `Battute già esistenti, da non ripetere né parafrasare:
${esistenti.map((b) => `- ${b}`).join("\n")}

Scrivi ${QUANTE} battute nuove, più divertenti di queste.`;

const client = new Anthropic();

let response;
try {
  response = await client.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort: "high", format: zodOutputFormat(Risposta) },
    system,
    messages: [{ role: "user", content: user }],
  });
} catch (err) {
  if (err instanceof Anthropic.AuthenticationError) {
    console.error("Credenziali mancanti o non valide: esegui `ant auth login` oppure imposta ANTHROPIC_API_KEY.");
  } else if (err instanceof Anthropic.RateLimitError) {
    console.error("Limite di richieste raggiunto: riprova tra poco.");
  } else if (err instanceof Anthropic.APIError) {
    console.error(`Errore dell'API (${err.status}): ${err.message}`);
  } else {
    console.error(err);
  }
  process.exit(1);
}

if (response.stop_reason === "refusal") {
  console.error("Claude ha rifiutato la richiesta:", response.stop_details?.explanation ?? "nessun dettaglio");
  process.exit(1);
}
if (!response.parsed_output) {
  console.error(`Risposta non valida (stop_reason: ${response.stop_reason}).`);
  process.exit(1);
}

const norm = (s) => s.toLowerCase().replace(/[^a-zàèéìòù0-9]+/g, " ").trim();
const visti = new Set(esistenti.map(norm));
const scartate = [];
const nuove = [];
for (const raw of response.parsed_output.battute) {
  const b = raw.replace(/\s+/g, " ").trim();
  let motivo = null;
  if (b.split("{nome}").length !== 2) motivo = "{nome} non compare una volta sola";
  else if (b.length > MAX_LEN + 20) motivo = "troppo lunga";
  else if (/[!]/.test(b) || /\p{Extended_Pictographic}/u.test(b)) motivo = "punto esclamativo o emoji";
  else if (visti.has(norm(b))) motivo = "doppione";
  if (motivo) { scartate.push(`${b}  (${motivo})`); continue; }
  visti.add(norm(b));
  nuove.push(b);
}

await writeFile(FILE, JSON.stringify({ battute: [...esistenti, ...nuove] }, null, 2) + "\n");

console.log(`Aggiunte ${nuove.length} battute (totale ${esistenti.length + nuove.length}):`);
for (const b of nuove) console.log(`  + ${b.replaceAll("{nome}", "Luca")}`);
if (scartate.length) {
  console.log(`Scartate ${scartate.length}:`);
  for (const b of scartate) console.log(`  - ${b}`);
}
console.log(`Token: ${response.usage.input_tokens} in, ${response.usage.output_tokens} out.`);
