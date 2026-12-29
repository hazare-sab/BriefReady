import test from "node:test";
import assert from "node:assert/strict";
import { analyze, sample, pending } from "./analysis.ts";
import { JSDOM } from "jsdom";
import { act } from "react";

for (const text of [
  sample,
  "Build a bakery website. We may add online payments later.",
  "Create a mobile app with notifications.",
  "We need a sales dashboard.",
  "Help!",
  "Design a logo.",
  "Build a portal. Launch June 3. Launch June 7.",
  "Call to confirm bookings or confirm instantly.",
  "Make a brochure. Pages: Home, Pricing.",
  "No website needed.",
  "We might need a store later.",
  "Create a poster.",
]) {
  test(text, () => {
    const result = analyze(text);
    for (const item of result) {
      for (const q of item.sources) assert.ok(text.includes(q));
      if (item.question) assert.equal(item.task, pending);
      else assert.ok(text.includes(item.brief));
    }
    if (text.includes("later") || text.startsWith("No "))
      assert.ok(
        !result.some(
          (v) => !v.question && /payments|store|website needed/i.test(v.brief),
        ),
      );
    if (text.includes("June") || text.includes("instantly"))
      assert.ok(result.some((v) => v.question && v.sources.length === 2));
    if (text.includes("dashboard"))
      assert.ok(result.some((v) => v.label === "Metrics"));
  });
}
test("paste, highlight, edit, copy, reject and accept, then try a mobile app", async () => {
  const dom = new JSDOM('<div id="root"></div>');
  const { window } = dom;
  Object.assign(globalThis, {
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
    confirm: () => true,
  });
  window.scrollTo = () => {};
  let copied = "";
  Object.defineProperty(navigator, "clipboard", {
    value: {
      writeText: async (s) => {
        copied = s;
      },
    },
  });
  await act(async () => {
    await import("./main.tsx");
  });
  const all = (s) => [...document.querySelectorAll(s)];
  const click = async (label) => {
    const button = all("button").find(
      (b) =>
        b.textContent.trim() === label ||
        (label === "Copy" && b.textContent === "Copied"),
    );
    assert.ok(button, label);
    await act(async () => button.click());
  };
  const type = async (n, s) =>
    act(() => {
      const el = all("textarea").at(n);
      Object.getOwnPropertyDescriptor(
        window.HTMLTextAreaElement.prototype,
        "value",
      ).set.call(el, s);
      el.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
  await click("Clear");
  await click("Create draft");
  assert.ok(document.querySelector("[role=alert]"));
  await click("Use sample");
  await click("Create draft");
  assert.equal(document.querySelector("blockquote").textContent, sample);
  await click("“online booking”");
  assert.equal(document.querySelector("mark").textContent, "online booking");
  await click("Brief");
  await type(0, "My project");
  await click("Copy");
  assert.match(copied, /My project/);
  await click("Questions");
  assert.equal(all("textarea").length, 4);
  await type(-1, "Who signs off?");
  await click("Copy");
  assert.match(copied, /Who signs off/);
  const questions = copied;
  for (const action of ["Reject", "Accept"]) {
    await click("Add reply");
    await type(1, "Call to confirm each booking.");
    await click("Preview changes");
    await click(action);
    await click("Copy");
    if (action === "Reject") assert.equal(copied, questions);
  }
  assert.equal(all("textarea").length, 3);
  assert.match(copied, /Who signs off/);
  for (const tab of ["Brief", "Checklist"]) {
    await click(tab);
    await click("Copy");
    assert.match(copied, /Booking: Call to confirm each booking/);
    assert.match(copied, /Launch date: To be confirmed./);
    assert.match(copied, /We’ll send the photos/);
    if (tab === "Brief") assert.match(copied, /My project/);
  }
  await type(0, "Custom task");
  await click("Copy");
  assert.match(copied, /Custom task/);
  await click("Edit request");
  await type(0, "Build a mobile app with notifications.");
  await click("Create draft");
  await click("Questions");
  await click("Copy");
  assert.match(copied, /screens/);
  assert.doesNotMatch(copied, /site|booking|pages/i);
  await click("Edit request");
  await type(0, bakery);
  await click("Create draft");
  assert.equal(document.querySelector("blockquote").textContent, bakery);
  await click("“place cake orders”");
  assert.equal(document.querySelector("mark").textContent, "place cake orders");
  await click("Questions");
  await click("Add reply");
  await type(1, "Use a request form.");
  await click("Preview changes");
  await click("Accept");
  for (const tab of ["Brief", "Checklist"]) {
    await click(tab);
    await click("Copy");
    assert.match(copied, /Feature: see the menu/);
    assert.match(copied, /Feature: place cake orders/);
    assert.match(copied, /Order process: Use a request form\./);
    assert.match(copied, /Payment: To be confirmed\./);
    assert.match(copied, /Fulfilment: To be confirmed\./);
  }
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 1850));
  });
});
test("separate supply and pilot dates from launch", () => {
  const items = analyze(
    "Create a website. Pilot June 1. Launch May 4. We’ll send photos by June 7.",
  );
  assert.equal(items.find((i) => i.label === "Launch date").brief, "May 4");
});

const bakery =
  "Build a bakery website where customers can see the menu and place cake orders. It should look modern. Launch July 20.";
test("bakery review separates quoted features, style and missing decisions", () => {
  const result = analyze(bakery);
  const facts = result.filter((i) => !i.question);
  assert.deepEqual(
    facts.map((i) => i.brief).sort(),
    ["bakery website", "see the menu", "place cake orders", "July 20"].sort(),
  );
  for (const i of facts) {
    assert.deepEqual(i.sources, [i.brief]);
    assert.ok(bakery.includes(i.brief));
    assert.equal(i.task, i.brief);
  }
  const open = result.filter((i) => i.question);
  assert.deepEqual(
    open.flatMap((i) => i.sources),
    ["modern"],
  );
  assert.deepEqual(
    open.filter((i) => !i.sources.length).map((i) => i.label),
    ["Order process", "Fulfilment", "Payment", "Pages", "Approval"],
  );
  for (const item of open) {
    assert.equal(item.brief, pending);
    assert.equal(item.task, pending);
    assert.ok(item.why);
  }
});
test("specific order decisions suppress only matching questions", () => {
  const base = "Build a website where people can place orders. ";
  const missing = (details) =>
    analyze(base + details)
      .filter((i) => i.question)
      .map((i) => i.label);
  assert.ok(!missing("Pickup only.").includes("Fulfilment"));
  assert.ok(missing("Pickup only.").includes("Payment"));
  assert.ok(!missing("Customers pay online.").includes("Payment"));
  assert.ok(missing("Customers pay online.").includes("Order process"));
  const details = "Use checkout with payment on pickup.";
  assert.deepEqual(missing(details), ["Launch date", "Pages", "Approval"]);
  assert.ok(
    analyze(base + details).some(
      (i) => i.task === "Use checkout with payment on pickup",
    ),
  );
});
test("keep coordinated dashboard actions apart from a tentative clause", () => {
  const text =
    "Create a dashboard where managers can filter sales, export CSV and share reports, but we may add payments later.";
  const items = analyze(text);
  assert.deepEqual(
    items.filter((i) => !i.question).map((i) => i.task),
    ["dashboard", "filter sales", "export CSV", "share reports"],
  );
  assert.equal(
    items.filter(
      (i) => i.question && i.sources.includes("we may add payments later"),
    ).length,
    1,
  );
});
test("mobile capability lists and future work", () => {
  const items = analyze(
    "Build a mobile app that lets users log meals and track activity. We may add payments and notifications later.",
  );
  assert.deepEqual(
    items.filter((i) => !i.question).map((i) => i.task),
    ["mobile app", "log meals", "track activity"],
  );
  assert.ok(
    !items.some((i) => !i.question && /payment|notification/.test(i.brief)),
  );
});
test("bike repair keeps its original evidence and four questions", () => {
  const items = analyze(sample);
  assert.deepEqual(
    items.filter((i) => !i.question).map((i) => i.brief),
    ["bike repair shop website", "We’ll send the photos"],
  );
  assert.deepEqual(
    items.filter((i) => i.question).map((i) => i.sources),
    [["online booking"], ["ASAP"], [], []],
  );
});

const clinic =
  "Build a booking web app for three clinics. Patients must book and cancel appointments and get SMS reminders 24 hours before; staff need a dashboard to block holidays. We may add online payments later. Pilot at North Clinic by June 10; public launch July 1. Our team provides the logo and FAQ. Make it simple.";
test("preserve scoped project, actor, timing, materials and separate milestones", () => {
  const result = analyze(clinic);
  const confirmed = result.filter((i) => !i.question);
  const expected = [
    "booking web app for three clinics",
    "Patients must book and cancel appointments",
    "get SMS reminders 24 hours before",
    "staff need a dashboard to block holidays",
    "Pilot at North Clinic by June 10",
    "public launch July 1",
    "Our team provides the logo and FAQ",
  ];
  assert.deepEqual(confirmed.map((i) => i.brief).sort(), expected.sort());
  for (const fact of confirmed) {
    assert.deepEqual(fact.sources, [fact.brief]);
    assert.equal(fact.task, fact.brief);
    assert.ok(clinic.includes(fact.brief));
  }
  const open = result.filter((i) => i.question);
  assert.deepEqual(
    open.map((i) => i.label),
    [
      "Booking process",
      "Cancellation rules",
      "Reminder delivery",
      "Availability rules",
      "Requirement",
      "Screens",
      "Approval",
      "Possible later phase",
    ],
  );
  assert.deepEqual(
    open.flatMap((i) => i.sources),
    ["simple", "We may add online payments later"],
  );
  for (const item of open) {
    assert.equal(item.brief, pending);
    assert.equal(item.task, pending);
    assert.ok(item.why);
  }
});
test("dashboard commitments, client asset date and conditional work", () => {
  const result = analyze(
    "Create a sales dashboard for five stores. Analysts must filter revenue and export CSV files. Our team supplies the data by May 1. Beta May 10 and launch June 1. If approved, add forecasts.",
  );
  assert.deepEqual(
    result.filter((i) => !i.question).map((i) => i.task),
    [
      "sales dashboard for five stores",
      "Analysts must filter revenue",
      "export CSV files",
      "Our team supplies the data by May 1",
      "Beta May 10",
      "June 1",
    ],
  );
  assert.ok(
    result.some(
      (i) => i.question && i.sources.includes("If approved, add forecasts"),
    ),
  );
});
test("location-specific milestones stay distinct and conflicting launches stay open", () => {
  const result = analyze(
    "Build a portal. Pilot at East by March 2 and pilot at West by March 4. Launch April 5. Launch April 8.",
  );
  assert.deepEqual(
    result.filter((i) => i.label === "Pilot").map((i) => i.brief),
    ["Pilot at East by March 2", "pilot at West by March 4"],
  );
  assert.deepEqual(
    result.find((i) => i.label === "Deadline" && i.question).sources,
    ["April 5", "April 8"],
  );
});
