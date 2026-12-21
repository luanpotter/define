import { generateText } from "ai";
import type { Lookup } from "../data/lookup.js";
import type { Source } from "./source.js";

export class LlmSource implements Source<"llm"> {
  readonly id = "llm" as const;

  async lookup(word: string): Promise<Lookup> {
    const { text } = await generateText({
      model: "google/gemini-2.5-flash-lite",
      prompt: `Give a dictionary definition for the word "${word}".`,
    });

    if (!text) {
      return { kind: "failure", message: "No definition found" };
    }

    return {
      kind: "success",
      entries: [
        {
          definition: text,
          dictionary: "LLM",
        },
      ],
    };
  }
}
