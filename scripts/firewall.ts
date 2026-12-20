#!/usr/bin/env bun
import { $ } from "bun";

const name = "x-define-key";
const key = process.env['DEFINE_SECRET'];
if (!key) {
    throw new Error("DEFINE_SECRET is not set");
}

const vc = (args: string[]) => $`bun x vercel ${args}`;
const rules = (args: string[]) => vc(["firewall", "rules", ...args]);

async function upsert(name: string, args: string[]) {
  const inspect = await rules(["inspect", name, "--json"]).nothrow().quiet();
  const exists = inspect.exitCode === 0;
  await rules([exists ? "update" : "add", name, ...args, "--yes"]);
}

const cond = (c: object) => ["--condition", JSON.stringify(c)];

await upsert(`Require ${name}`, [
  ...cond({ type: "header", op: "nex", key: name }),
  "--or",
  ...cond({ type: "header", op: "eq", key: name, value: key, neg: true }),
  "--action", "deny",
]);

await upsert("Rate limit define", [
  ...cond({ type: "path", op: "pre", value: "/define" }),
  "--action", "rate_limit", //
  "--rate-limit-window", "60", //
  "--rate-limit-requests", "30", //
  "--rate-limit-keys", "ip", //
]);

await rules(["move", `Require ${name}`, "--first", "--yes"]);
await vc(["firewall", "diff"]);