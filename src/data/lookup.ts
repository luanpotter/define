import type { Entry } from "./entry.js";

export type Lookup =
  { kind: "success"; entries: Entry[] } | { kind: "failure"; message: string };
