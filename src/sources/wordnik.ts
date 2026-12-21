import type { Lookup } from "../data/lookup.js";
import { Secrets } from "../secrets.js";
import { HttpSource } from "./source.js";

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

export class WordnikSource extends HttpSource<"wordnik"> {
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
      const response = await this.fetch(url, WordnikResponse);
      const entries = response.map((d) => {
        return {
          definition: stripMarkup(d.text ?? ""),
          dictionary: d.sourceDictionary ?? "Wordnik",
        };
      });
      if (entries.length === 0) {
        return { kind: "failure", message: "No definitions found" };
      }
      return { kind: "success", entries };
    } catch (error) {
      console.error("Wordnik lookup failed:", error);
      return { kind: "failure", message: (error as Error).message };
    }
  }
}
