import { createServer } from "node:http";
import test from "node:test";
import assert from "node:assert/strict";
import { analyze, sample, pending, approve } from "./analysis.ts";
import { careless, cases, committed } from "./cases.ts";
import { createExtractor, ExtractionError } from "./extract.ts";
import { chooseProvider } from "./provider.ts";
import { createApp } from "./server.ts";
import { locate, problem, verify } from "./verify.ts";

const empty = { claims: [], unclear: [], conflicts: [], missing: [] };
const claim = (field, label, claim, quote = claim) => ({
  field,
  label,
  claim,
  quote,
});
for (const [i, { group, text, check }] of cases.entries()) {
  test(`case ${i + 1} (${group}) with local rules`, () => check(analyze(text)));
  test(`case ${i + 1} (${group}) with a careless model`, () =>
    check(verify(text, careless(text))));
}

const good = {
  ...empty,
  claims: [
    claim(
      "project",
      "Project",
      "Build a bike repair shop website.",
      "bike repair shop website",
    ),
    claim(
      "materials",
      "Client photos",
      "We’ll send the photos.",
      "We'll send the photos",
    ),
  ],
  unclear: [
    {
      field: "booking",
      label: "Booking",
      quote: "online booking",
      question: "Should booking collect a request or reserve a slot?",
      why: "A live calendar is more work.",
      impact: "high",
    },
  ],
};

test("asking only for booking is never confirmed by local rules", () => {
  for (const line of [
    "Add online booking.",
    "It should have online booking.",
    "Include a booking system.",
  ]) {
    const items = analyze("Build a salon website. " + line);
    assert.doesNotMatch(committed(items), /booking/i, line);
    assert.ok(
      items.some((i) => i.label === "Booking" && i.question),
      line,
    );
  }
});

test("supported claims wait for approval and keep the client’s exact words", () => {
  const items = verify(sample, good);
  const suggested = items.filter((i) => i.proposed);
  assert.equal(suggested.length, 2);
  assert.ok(items.every((i) => i.brief === pending && i.task === pending));
  assert.ok(items.every((i) => i.sources.every((s) => sample.includes(s))));
  assert.match(items[0].label, /Booking/);
  assert.equal(items.filter((i) => /Booking/.test(i.label)).length, 1);
  for (const label of ["Launch date", "Pages", "Approval"])
    assert.ok(
      items.some((i) => i.label === label && i.question),
      label,
    );
  const index = items.indexOf(suggested[0]);
  const after = approve(items, index);
  assert.equal(after[index].brief, "Build a bike repair shop website.");
  assert.equal(after[index].proposed, undefined);
  assert.equal(after.filter((i) => i.proposed).length, 1);
});

test("booking is asked before an urgent deadline", () => {
  const items = verify(sample, {
    ...good,
    unclear: [
      {
        field: "deadline",
        label: "Deadline",
        quote: "ASAP",
        question: "When?",
        why: "",
        impact: "high",
      },
      ...good.unclear,
    ],
  });
  assert.deepEqual(
    items.slice(0, 2).map((i) => i.label),
    ["Booking", "Launch date"],
  );
});

test("unsupported claims are held for review", () => {
  const text = "Build a shop website with 5 pages. We never want pop-ups.";
  assert.equal(locate(text, "invented words"), "");
  assert.match(problem(text, "Add a blog.", ""), /No matching/);
  assert.match(problem(text, "Build 8 pages.", "5 pages"), /number or date/);
  assert.match(problem(text, "Add pop-ups.", "pop-ups"), /full sentence/);
  assert.match(
    problem(text, "Build a shop website with Stripe.", "shop website"),
    /stripe/,
  );
  assert.equal(problem(text, "Build a shop website.", "shop website"), "");
  assert.equal(
    problem(
      "Can you build a bakery website?",
      "Build a bakery website.",
      "bakery website",
    ),
    "",
  );
  const items = verify(text, {
    ...empty,
    claims: [claim("feature", "Blog", "Add a blog.", "a blog")],
  });
  assert.equal(committed(items), "");
  assert.ok(items.some((i) => i.review && i.question));
});

test("the problem statement’s example asks about everything it names", () => {
  const text = "Build a modern website quickly";
  const expected = [
    "Requirement",
    "Launch date",
    "Pages",
    "Features",
    "Content",
    "Approval",
  ];
  const rules = analyze(text);
  assert.equal(committed(rules), "website");
  for (const label of expected)
    assert.ok(
      rules.some((i) => i.label === label && i.question),
      label,
    );
  // The model skipped a word in its quote, so cite the client's full sentence.
  const items = verify(text, {
    ...empty,
    claims: [
      claim("project", "Project", "Build a website.", "Build a website"),
    ],
  });
  const project = items.find((i) => i.label === "Project");
  assert.equal(project.proposed, "Build a website.");
  assert.deepEqual(project.sources, [text]);
  for (const label of [
    "Launch date",
    "Pages",
    "Features",
    "Content",
    "Approval",
  ])
    assert.ok(
      items.some((i) => i.label === label && i.question),
      label,
    );
  assert.equal(locate(text, "website a Build"), "");
});

test("everyday openings are read as requests", () => {
  for (const [text, project] of [
    [
      "Can you build a website for our bike repair shop with online booking?",
      /website for our bike repair shop/,
    ],
    ["Hi, could you please design a logo?", /logo/],
    [
      "We run a small gym. Need an app where members can see class times.",
      /app/,
    ],
    ["We’re looking for a bakery website.", /bakery website/],
  ]) {
    const found = analyze(text).find((i) => i.label === "Project");
    assert.ok(!found.question, text);
    assert.match(found.brief, project);
    assert.ok(text.includes(found.brief));
  }
  assert.doesNotMatch(
    committed(analyze("Build a shop website. Can you also handle refunds?")),
    /refund/,
  );
});

test("a pilot date and a launch date can coexist", () => {
  const text = "Build a clinic website. Pilot June 10. Public launch July 1.";
  const items = verify(text, {
    ...empty,
    claims: [
      claim("milestone", "Pilot", "Pilot June 10"),
      claim("deadline", "Launch date", "Public launch July 1"),
    ],
  });
  assert.equal(items.filter((i) => i.proposed).length, 2);
  assert.ok(!items.some((i) => i.conflictQuotes));
});

const post = (app, payload) =>
  app.inject({ method: "POST", url: "/api/extract", payload });

test("the API needs consent and a sensible message before calling the model", async () => {
  let calls = 0;
  const app = await createApp({ extract: async () => (calls++, good) });
  assert.deepEqual((await app.inject("/api/status")).json(), { ai: true });
  for (const body of [
    { text: sample },
    { text: sample, consent: false },
    { text: "  ", consent: true },
    { text: "a".repeat(6001), consent: true },
  ])
    assert.equal((await post(app, body)).statusCode, 400);
  assert.equal(
    (await post(app, { text: "a".repeat(40000), consent: true })).statusCode,
    413,
  );
  assert.equal(calls, 0);
  const ok = await post(app, { text: sample, consent: true });
  assert.equal(ok.statusCode, 200);
  assert.ok(ok.json().items.some((i) => i.proposed));
  await app.close();
});

test("failed and malformed model calls never return items", async () => {
  for (const [extract, status] of [
    [
      async () => {
        throw new ExtractionError("timeout");
      },
      504,
    ],
    [
      async () => {
        throw new ExtractionError("declined");
      },
      422,
    ],
    [async () => ({ claims: [{ claim: "Build everything" }] }), 502],
    [
      async () => {
        throw new Error("secret detail");
      },
      500,
    ],
    [undefined, 503],
  ]) {
    const app = await createApp({ extract });
    const response = await post(app, { text: sample, consent: true });
    assert.equal(response.statusCode, status);
    assert.equal(response.json().items, undefined);
    assert.ok(response.json().error);
    assert.doesNotMatch(response.body, /secret detail/);
    await app.close();
  }
});

test("request frequency is limited per visitor and per day", async () => {
  for (const limits of [{ perMinute: 2 }, { perDay: 2 }]) {
    const app = await createApp({ extract: async () => good, ...limits });
    const codes = [];
    for (let i = 0; i < 3; i++)
      codes.push((await post(app, { text: sample, consent: true })).statusCode);
    assert.deepEqual(codes, [200, 200, 429]);
    await app.close();
  }
});

test("server logs never contain the client’s message", async () => {
  let logs = "";
  const logger = { level: "trace", stream: { write: (s) => (logs += s) } };
  for (const extract of [
    async () => good,
    async () => {
      throw new ExtractionError("busy");
    },
  ]) {
    const app = await createApp({ extract, logger });
    await post(app, { text: sample, consent: true });
    await app.close();
  }
  assert.match(logs, /api\/extract/);
  assert.doesNotMatch(logs, /bike|photos/);
});

test("the key that is set decides the AI service and its privacy notice", () => {
  assert.equal(chooseProvider({}), undefined);
  assert.equal(
    chooseProvider({ GEMINI_API_KEY: " ", OPENAI_API_KEY: "" }),
    undefined,
  );
  const free = chooseProvider({ GEMINI_API_KEY: "a", OPENAI_API_KEY: "b" });
  assert.match(free.notice.name, /Gemini/);
  assert.match(free.notice.terms, /free plan/);
  const paid = chooseProvider({ GEMINI_API_KEY: "a", GEMINI_PAID: "true" });
  assert.doesNotMatch(paid.notice.terms, /free plan/);
  assert.match(chooseProvider({ OPENAI_API_KEY: "b" }).notice.name, /OpenAI/);
});

test("the extractor sends a schema and maps every kind of bad answer", async (t) => {
  let next;
  let seen;
  const tried = [];
  const ai = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    seen = {
      url: request.url,
      auth: request.headers.authorization,
      body: JSON.parse(body),
    };
    tried.push(seen.body.model);
    const answer = typeof next === "function" ? next(seen.body) : next;
    response.writeHead(answer.status ?? 200, {
      "content-type": "application/json",
      "x-should-retry": "false",
    });
    response.end(
      JSON.stringify(
        answer.status
          ? { error: { message: "no" } }
          : {
              choices: [
                {
                  index: 0,
                  finish_reason: answer.reason ?? "stop",
                  message: {
                    role: "assistant",
                    content: answer.content ?? null,
                    refusal: answer.refusal ?? null,
                  },
                },
              ],
            },
      ),
    );
  });
  t.after(() => {
    ai.close();
    ai.closeAllConnections();
  });
  await new Promise((r) => ai.listen(0, "127.0.0.1", r));
  const extract = createExtractor({
    apiKey: "test-key",
    models: ["test-model"],
    baseURL: `http://127.0.0.1:${ai.address().port}/v1/`,
  });
  next = { content: JSON.stringify(good) };
  assert.deepEqual(await extract(sample), good);
  assert.equal(seen.url, "/v1/chat/completions");
  assert.equal(seen.auth, "Bearer test-key");
  assert.equal(seen.body.model, "test-model");
  assert.equal(seen.body.response_format.type, "json_schema");
  assert.ok(seen.body.messages[1].content.includes(sample));
  const withBackup = createExtractor({
    apiKey: "test-key",
    models: ["first", "second"],
    baseURL: `http://127.0.0.1:${ai.address().port}/v1/`,
  });
  tried.length = 0;
  next = (body) =>
    body.model === "first"
      ? { status: 503 }
      : { content: JSON.stringify(good) };
  assert.deepEqual(await withBackup(sample), good);
  assert.deepEqual(tried, ["first", "second"]);
  tried.length = 0;
  next = { status: 401 };
  await assert.rejects(withBackup(sample), { reason: "setup" });
  assert.deepEqual(tried, ["first"]);
  for (const [answer, reason] of [
    [{ content: "{}" }, "invalid"],
    [{ content: "not json" }, "invalid"],
    [{ content: "{", reason: "length" }, "invalid"],
    [{ refusal: "No." }, "declined"],
    [{ content: "", reason: "content_filter" }, "declined"],
    [{ status: 400 }, "setup"],
    [{ status: 401 }, "setup"],
    [{ status: 404 }, "setup"],
    [{ status: 429 }, "busy"],
    [{ status: 500 }, "busy"],
  ]) {
    next = answer;
    await assert.rejects(extract(sample), { reason }, JSON.stringify(answer));
  }
});
