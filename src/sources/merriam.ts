import { assertNever } from "../assert.js";
import type { Entry } from "../data/entry.js";
import type { Lookup } from "../data/lookup.js";
import { Secrets } from "../secrets.js";
import { HttpSource } from "./source.js";

import { z } from "zod";

const DtItem = z.union([
  z.tuple([z.literal("text"), z.string()]),
  // example sentences
  z.tuple([z.literal("vis"), z.array(z.object({ t: z.string() }))]),
]);
const Dt = z.array(DtItem);

const Sense = z.object({
  // sense number: "1 a", "b", "2"
  sn: z.string().optional(),
  dt: Dt.optional(),
  // status labels: "archaic", "slang", ...
  sls: z.array(z.string()).optional(),
  // general labels: "often capitalized"
  lbs: z.array(z.string()).optional(),
  // "T" (transitive), "I" (intransitive)
  sgram: z.string().optional(),
  // sub-sense: "also: full"
  sdsense: z.object({ sd: z.string(), dt: Dt }).optional(),
});

const SenseTuple = z.tuple([z.literal("sense"), Sense]);
const BindingSenseTuple = z.tuple([
  z.literal("bs"),
  z.object({ sense: Sense }),
]);

/* Sense sequence: nested groups of senses */
const SseqItem = z.union([
  SenseTuple,
  BindingSenseTuple,
  // truncated sense (shared labels)
  z.tuple([z.literal("sen"), Sense]),
  // parenthesized sequence
  z.tuple([
    z.literal("pseq"),
    z.array(z.union([SenseTuple, BindingSenseTuple])),
  ]),
]);

const Def = z.object({
  // "transitive verb" / "intransitive verb"
  vd: z.string().optional(),
  sls: z.array(z.string()).optional(),
  sseq: z.array(z.array(SseqItem)),
});

const MerriamWebsterEntry = z.object({
  meta: z.object({
    // "voluminous", or "fall:2" for homographs
    id: z.string(),
    uuid: z.string(),
    src: z.string().optional(), // "collegiate"
    stems: z.array(z.string()), // every form that matches this entry
    offensive: z.boolean().optional(),
  }),
  hwi: z.object({
    hw: z.string(), // syllables marked with "*": vo*lu*mi*nous
    prs: z.array(z.object({ mw: z.string().optional() })).optional(),
  }),
  fl: z.string().optional(), // part of speech: "adjective", "verb", ...
  // inflections: fell, fallen, falling
  ins: z
    .array(
      z.object({
        if: z.string().optional(),
        ifc: z.string().optional(),
        il: z.string().optional(),
      }),
    )
    .optional(),
  def: z.array(Def).optional(),
  // phrasal verbs, idioms
  dros: z
    .array(z.object({ drp: z.string(), def: z.array(Def).optional() }))
    .optional(),
  // derived words
  uros: z.array(z.object({ ure: z.string(), fl: z.string() })).optional(),
  // etymology
  et: z.array(z.tuple([z.string(), z.unknown()])).optional(),
  // first known use: "1611{ds||3||}"
  date: z.string().optional(),
  suppl: z
    .object({
      ldq: z
        .object({ ldhw: z.string(), fl: z.string(), def: z.array(Def) })
        .optional(),
    })
    .optional(),
  shortdef: z.array(z.string()).default([]),
});

export const MerriamWebsterResponse = z.union([
  z
    .array(MerriamWebsterEntry)
    .transform((entries) => ({ kind: "entries" as const, entries })),
  z.array(z.string()).transform((suggestions) => ({
    kind: "suggestions" as const,
    suggestions,
  })),
]);

const api = `https://www.dictionaryapi.com/api/v3/references/collegiate/json/`;

export class MerriamWebsterSource extends HttpSource<"merriam"> {
  readonly id = "merriam" as const;

  async lookup(word: string): Promise<Lookup> {
    const apiKey = Secrets.MERRIAM_WEBSTER_KEY;

    const url = new URL(`${api}/${encodeURIComponent(word)}?key=${apiKey}`);

    try {
      const response = await this.fetch(url, MerriamWebsterResponse);
      switch (response.kind) {
        case "suggestions": {
          const suggestions = response.suggestions
            .map((s) => `"${s}"`)
            .join(", ");
          return {
            kind: "failure",
            message: `No definitions found - try ${suggestions}.`,
          };
        }
        case "entries": {
          if (response.entries.length === 0) {
            return { kind: "failure", message: "No definitions found" };
          }
          const entries = response.entries.flatMap((entry) =>
            this.toEntry(entry),
          );
          return { kind: "success", entries };
        }
        default:
          return assertNever(response);
      }
    } catch (error) {
      console.error("Merriam Webster lookup failed:", error);
      return { kind: "failure", message: (error as Error).message };
    }
  }

  private toEntry(entry: z.infer<typeof MerriamWebsterEntry>): Entry[] {
    return entry.shortdef.map((def) => ({
      definition: def,
      dictionary: "Merriam-Webster",
    }));
  }
}
