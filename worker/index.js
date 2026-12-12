// Cloudflare Worker: GET /battute restituisce scuse nuove generate da Claude al momento.
// La chiave resta qui come secret (wrangler secret put ANTHROPIC_API_KEY): la pagina non la vede mai.
// La pagina non invia niente: il nome del collega non lascia mai il browser.
import Anthropic from "@anthropic-ai/sdk";
import { richiesta, pulisci, ESEMPI } from "../lib/battute.mjs";

const QUANTE = 4;

function risposta(body, status, cors) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors },
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const ammesse = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const cors = ammesse.includes(origin) ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {};

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: { ...cors, "Access-Control-Allow-Methods": "GET", "Access-Control-Max-Age": "86400" },
      });
    }
    const url = new URL(request.url);
    if (request.method !== "GET" || url.pathname !== "/battute") return risposta({ errore: "non trovato" }, 404, cors);
    if (!ammesse.includes(origin)) return risposta({ errore: "origine non ammessa" }, 403, cors);

    // Limite per indirizzo IP (binding LIMITE in wrangler.toml).
    if (env.LIMITE) {
      const { success } = await env.LIMITE.limit({ key: request.headers.get("CF-Connecting-IP") || "anonimo" });
      if (!success) return risposta({ errore: "troppe richieste" }, 429, cors);
    }

    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    try {
      const msg = await client.messages.parse(richiesta({ quante: QUANTE, evitare: ESEMPI, effort: env.EFFORT || "high" }));
      if (msg.stop_reason === "refusal" || !msg.parsed_output) {
        return risposta({ errore: "nessuna battuta" }, 502, cors);
      }
      const { buone } = pulisci(msg.parsed_output.migliori);
      return risposta({ battute: buone }, 200, cors);
    } catch (err) {
      const status = err instanceof Anthropic.RateLimitError ? 429 : 502;
      console.error("Errore Claude:", err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
      return risposta({ errore: "Claude non disponibile" }, status, cors);
    }
  },
};
