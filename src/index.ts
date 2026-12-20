import { Hono } from "hono";
import { logger } from "hono/logger";
import { Sources } from "./sources/sources.js";
import { assertNever } from "./assert.js";

const app = new Hono();
app.use(logger());

app.get("/", (c) => c.text("Hello, hono!"));
app.get("/define/:word", async (c) => {
  const word = c.req.param("word");
  if (!word) {
    return c.json({ error: "Missing `word` parameter" }, 400);
  }
  const wordnik = Sources.wordnik;
  const result = await wordnik.lookup(word);
  switch (result.kind) {
    case "success":
      return c.json({ word, entry: result.entry });
    case "failure":
      return c.json({ error: result.message }, 404);
    default:
      assertNever(result);
  }
});

export default app;
