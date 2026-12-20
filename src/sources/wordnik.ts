import type { Lookup } from "../data/lookup.js";
import { Secrets } from "../secrets.js";
import type { Source } from "./source.js";

import { z } from "zod";

const WordnikDefinition = z.object({
  word: z.string(),
  text: z.string().optional(),
  partOfSpeech: z.string().optional(),
  // 'ahd-5' | 'century' | 'wiktionary' | 'webster' | 'wordnet'
  sourceDictionary: z.string().optional(),
  attributionText: z.string().optional(),
  wordnikUrl: z.string().optional(),
});
const WordnikResponse = z.array(WordnikDefinition);
type WordnikDefinition = z.infer<typeof WordnikDefinition>;

const stripMarkup = (str: string) => {
  return str
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
};
const api = `https://api.wordnik.com/v4/word.json`;

export class WordnikSource implements Source<"wordnik"> {
  readonly id = "wordnik" as const;

  async lookup(word: string): Promise<Lookup> {
    const apiKey = Secrets.WORDNIK_KEY;

    const url = new URL(`${api}/${encodeURIComponent(word)}/definitions`);
    url.search = new URLSearchParams({
      limit: "200",
      sourceDictionaries: "all",
      includeRelated: "false",
      useCanonical: "false",
      includeTags: "false",
      api_key: apiKey,
    }).toString();

    try {
      const response = await this.fetch(url);
      const words = response.map((d) => {
        return {
          definition: stripMarkup(d.text ?? ""),
          dictionary: d.sourceDictionary ?? "Wordnik",
        };
      });
      const entry = words[0];
      if (!entry) {
        return { kind: "failure", message: "No definitions found" };
      }
      return { kind: "success", entry };
    } catch (error) {
      console.error("Wordnik lookup failed:", error);
      return { kind: "failure", message: (error as Error).message };
    }
  }

  private async fetch(url: URL): Promise<WordnikDefinition[]> {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    const parsed = WordnikResponse.safeParse(data);
    if (!parsed.success) {
      throw new Error(`Failed to parse Wordnik response`);
    }
    return parsed.data;
  }
}
