import { fileURLToPath } from "node:url";
import type { IncomingMessage } from "node:http";
import Fastify from "fastify";
import rateLimit from "@fastify/rate-limit";
import serveStatic from "@fastify/static";
import { z } from "zod";
import {
  createExtractor,
  Extraction,
  ExtractionError,
  maxRequestLength,
  type Extract,
} from "./extract.ts";
import { chooseProvider, type Notice } from "./provider.ts";
import { verify } from "./verify.ts";

const Body = z.object({
  text: z.string().trim().min(1).max(maxRequestLength),
  consent: z.literal(true),
});
const failures = {
  timeout: [504, "The AI service took too long to answer."],
  busy: [503, "The AI service is unavailable right now."],
  setup: [503, "The AI service rejected this server’s setup."],
  declined: [422, "The AI service declined to read this message."],
  invalid: [502, "The AI service returned an answer we could not check."],
} as const;

export async function createApp({
  extract,
  notice,
  logger = false,
  perMinute = 10,
  perDay = 200,
}: {
  extract?: Extract;
  notice?: Notice;
  logger?: boolean;
  perMinute?: number;
  perDay?: number;
}) {
  const app = Fastify({
    // Fastify logs the method, URL and status. Client text is only ever in the body.
    logger,
    bodyLimit: 32 * 1024,
    // Render puts one proxy in front of the service.
    trustProxy: process.env.RENDER ? (_address, hop) => hop < 1 : false,
  });
  await app.register(rateLimit, { global: false });
  app.setErrorHandler(
    (error: { statusCode?: number; code?: string }, request, reply) => {
      const status = error.statusCode ?? 500;
      if (status >= 500)
        request.log.error({ code: error.code }, "request failed");
      return reply.code(status).send({
        error:
          status === 429
            ? "Too many requests. Wait a minute and try again."
            : status === 413
              ? "This message is too long."
              : status < 500
                ? "This request could not be read."
                : "Something went wrong on the server.",
      });
    },
  );

  app.get("/api/status", async () => ({ ai: !!extract, notice }));

  let day = "";
  let used = 0;
  app.post(
    "/api/extract",
    { config: { rateLimit: { max: perMinute, timeWindow: "1 minute" } } },
    async (request, reply) => {
      const body = Body.safeParse(request.body);
      if (!body.success)
        return reply.code(400).send({
          error:
            "Send a message of up to 6,000 characters and agree to AI processing.",
        });
      if (!extract)
        return reply
          .code(503)
          .send({ error: "AI is not set up on this server." });
      const today = new Date().toISOString().slice(0, 10);
      if (day !== today) [day, used] = [today, 0];
      if (used >= perDay)
        return reply
          .code(429)
          .send({ error: "The daily AI limit has been reached." });
      used++;
      try {
        const signal = AbortSignal.timeout(75_000);
        const result = Extraction.safeParse(
          await extract(body.data.text, signal),
        );
        if (!result.success) throw new ExtractionError("invalid");
        return { items: verify(body.data.text, result.data) };
      } catch (error) {
        if (!(error instanceof ExtractionError)) throw error;
        request.log.warn({ reason: error.reason }, "extraction failed");
        const [status, message] = failures[error.reason];
        return reply.code(status).send({ error: message });
      }
    },
  );
  return app;
}

async function main() {
  const production = process.env.NODE_ENV === "production";
  const provider = chooseProvider(process.env);
  const app = await createApp({
    extract: provider && createExtractor(provider),
    notice: provider?.notice,
    logger: production,
    perDay: Number(process.env.AI_DAILY_LIMIT) || 200,
  });
  if (production) {
    await app.register(serveStatic, {
      root: fileURLToPath(new URL("./dist", import.meta.url)),
    });
  } else {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true, hmr: { server: app.server } },
    });
    app.setNotFoundHandler((request, reply) => {
      reply.hijack();
      vite.middlewares(request.raw as IncomingMessage, reply.raw);
    });
    app.addHook("onClose", () => vite.close());
  }
  const port = Number(process.env.PORT) || (production ? 3000 : 5173);
  const host = process.env.HOST || (production ? "0.0.0.0" : "127.0.0.1");
  await app.listen({ port, host });
  console.log(
    `BriefReady: http://localhost:${port}  (AI ${provider ? `on, ${provider.models[0]}` : "off, add a key to .env to enable"})`,
  );
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
