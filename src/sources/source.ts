import type { Lookup } from "../data/lookup.js";

export interface Source<Id extends string = string> {
  readonly id: Id;
  lookup(word: string): Promise<Lookup>;
}
