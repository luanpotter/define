import type { Lookup } from "../data/lookup.js";
import { WordnikSource } from "./wordnik.js";
import { MerriamWebsterSource } from "./merriam.js";
import { LlmSource } from "./llm.js";

const wordnik = new WordnikSource();
const merriam = new MerriamWebsterSource();
const llm = new LlmSource();

const sources = [wordnik, merriam, llm];

export const Sources = Object.fromEntries(
  sources.map((source) => [source.id, source]),
);

export async function lookup(word: string): Promise<Lookup> {
  const results = await Promise.all(
    sources.map((source) => source.lookup(word)),
  );
  const successes = results.filter((result) => result.kind === "success");
  if (successes.length === 0) {
    const failures = results.filter((result) => result.kind === "failure");
    throw new Error(
      `All sources failed to lookup word: ${word}. Failures: ${JSON.stringify(failures)}`,
    );
  }
  return {
    kind: "success",
    entries: successes.flatMap((result) => result.entries),
  };
}
