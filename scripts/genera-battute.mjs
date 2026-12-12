// Genera nuove scuse con l'API di Claude e le aggiunge a battute.json.
// Uso: node scripts/genera-battute.mjs [quante]   (default 15, massimo 40)
// Credenziali: `ant auth login` oppure la variabile ANTHROPIC_API_KEY.
import { readFile, writeFile } from "node:fs/promises";
import Anthropic from "@anthropic-ai/sdk";
import { richiesta, pulisci, normalizza } from "../lib/battute.mjs";

const FILE = new URL("../battute.json", import.meta.url);
const QUANTE = Math.min(Math.max(parseInt(process.argv[2] ?? "15", 10) || 15, 1), 40);

const { battute: esistenti } = JSON.parse(await readFile(FILE, "utf8"));
const client = new Anthropic();

let response;
try {
  response = await client.messages.parse(richiesta({ quante: QUANTE, evitare: esistenti }));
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

const { buone, scartate } = pulisci(response.parsed_output.migliori, new Set(esistenti.map(normalizza)));
await writeFile(FILE, JSON.stringify({ battute: [...esistenti, ...buone] }, null, 2) + "\n");

console.log(`Aggiunte ${buone.length} battute (totale ${esistenti.length + buone.length}):`);
for (const b of buone) console.log(`  + ${b.replaceAll("{nome}", "Luca")}`);
if (scartate.length) {
  console.log(`Scartate ${scartate.length}:`);
  for (const s of scartate) console.log(`  - ${s.battuta}  (${s.motivo})`);
}
console.log(`Token: ${response.usage.input_tokens} in, ${response.usage.output_tokens} out.`);
