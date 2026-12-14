import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { SCAN_PROMPT } from "./prompt";
import { scanResultaatSchema, type ScanResultaat } from "./schema";

// Stuurt de afbeeldingen naar het model. Draait alleen op de server.

export type Afbeelding = { data: Buffer; type: "image/jpeg" | "image/png" | "image/webp" };
export type ScanLezer = (afbeeldingen: Afbeelding[]) => Promise<ScanResultaat | null>;

// Hoe diep het model nadenkt. Sonnet 5.5 denkt standaard op "high"; voor het overnemen van een
// rooster is "low" genoeg en veel sneller. Instelbaar via ANTHROPIC_EFFORT zonder nieuwe code.
export type Denkniveau = "low" | "medium" | "high";
export function leesDenkniveau(waarde: string | undefined): Denkniveau {
  return waarde === "medium" || waarde === "high" ? waarde : "low";
}

export function maakClaudeLezer(apiSleutel: string, model: string, denkniveau: Denkniveau = "low"): ScanLezer {
  return async (afbeeldingen) => {
    // De sleutel wordt expliciet meegegeven, zodat de app nooit andere inloggegevens van de server oppakt.
    const client = new Anthropic({ apiKey: apiSleutel, timeout: 55_000, maxRetries: 1 });
    const antwoord = await client.beta.messages.parse({
      model,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SCAN_PROMPT,
      output_config: { format: betaZodOutputFormat(scanResultaatSchema), effort: denkniveau },
      messages: [
        {
          role: "user",
          content: [
            ...afbeeldingen.map((afbeelding) => ({
              type: "image" as const,
              source: { type: "base64" as const, media_type: afbeelding.type, data: afbeelding.data.toString("base64") },
            })),
            { type: "text" as const, text: "Lees dit rooster uit." },
          ],
        },
      ],
    });

    // Geweigerd of afgekapt: dan is er geen betrouwbare uitkomst.
    if (antwoord.stop_reason === "refusal" || antwoord.stop_reason === "max_tokens") return null;
    return antwoord.parsed_output;
  };
}
