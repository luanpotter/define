import type { Lookup } from "../data/lookup.js";

import type z from "zod";

export interface Source<Id extends string = string> {
  readonly id: Id;
  lookup(word: string): Promise<Lookup>;
}

export abstract class HttpSource<Id extends string> implements Source<Id> {
  abstract readonly id: Id;
  abstract lookup(word: string): Promise<Lookup>;

  protected async fetch<T>(url: URL, schema: z.ZodType<T>): Promise<T> {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      throw new Error(`Failed to parse response: ${parsed.error}`);
    }
    return parsed.data;
  }
}
