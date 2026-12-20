import { Hono } from "hono";
import { logger } from "hono/logger";

const app = new Hono();
app.use(logger());

app.get("/", (c) => c.text("Hello, hono!"));
app.get("/echo", (c) => {
  const message = c.req.query("message");
  if (!message) {
    return c.json({ error: "Missing `message` query parameter" }, 400);
  }
  return c.json({ message });
});

export default app;
