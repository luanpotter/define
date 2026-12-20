import type { Entry } from "./entry.js";

export type Lookup =
  { kind: "success"; entry: Entry } | { kind: "failure"; message: string };
