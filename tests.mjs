import test from "node:test";
import assert from "node:assert/strict";
import { analyze, sample, pending, accept, replyIssue } from "./analysis.ts";
import { draftEmail, copyText, mailto } from "./email.ts";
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
  // jsdom has no native modal lifecycle. Exercise the same open/close events.
  window.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  window.HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new window.Event("close"));
  };
  const closeEmail = async () =>
    act(async () =>
      document.querySelector('[aria-label="Close email"]').click(),
    );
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
  assert.equal(document.querySelector("#request").value, "");
  assert.equal(all("#samples button").length, 0);
  for (const label of ["Mobile app", "Community workshop"]) {
    await click("Use sample");
    assert.equal(all("#samples button").length, 3);
    assert.equal(document.querySelector("#request").value, "");
    await click(label);
    const request = document.querySelector("#request").value;
    assert.ok(
      request.includes(label === "Mobile app" ? "mobile app" : "workshop"),
    );
    await click("Create draft");
    assert.equal(document.querySelector("blockquote").textContent, request);
    await click("Edit request");
    await click("Clear");
  }
  await click("Create draft");
  assert.ok(document.querySelector("[role=alert]"));
  await type(0, "Hi, thanks");
  await click("Create draft");
  assert.match(
    document.querySelector("[role=alert]").textContent,
    /project details/,
  );
  assert.equal(all("textarea")[0].value, "Hi, thanks");
  await click("Use sample");
  await click("Bike repair website");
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
  await click("Draft client email");
  const email = document.querySelector("dialog.email");
  assert.ok(email.open);
  const subject = email.querySelector("input");
  assert.match(subject.value, /My project/);
  assert.match(email.querySelector("textarea").value, /Who signs off/);
  const customSubject = "Hand-off & prices #1";
  const customBody =
    "Hi Sam,\n\nCan we meet at 10:00 + 30 minutes?\n\nThanks,\nAlex";
  await act(async () => {
    Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      "value",
    ).set.call(subject, customSubject);
    subject.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
  await type(0, customBody);
  await click("Copy email");
  assert.equal(copied, "Subject: " + customSubject + "\n\n" + customBody);
  assert.match(email.textContent, /Copied/);
  const url = new URL(email.querySelector("a").href);
  assert.equal(url.protocol, "mailto:");
  assert.equal(url.pathname, "");
  assert.equal(url.searchParams.get("subject"), customSubject);
  assert.equal(
    url.searchParams.get("body").replaceAll("\r\n", "\n"),
    customBody,
  );
  await closeEmail();
  assert.ok(!email.open);
  await click("Copy");
  assert.equal(copied, questions);
  await click("Brief");
  assert.equal(all("textarea")[0].value, "My project");
  await click("Questions");
  await click("Paste client’s reply");
  await type(1, "Not sure yet, let me check with my partner");
  await click("Review client’s reply");
  assert.match(
    document.querySelector('[role="alert"]').textContent,
    /stays open/,
  );
  assert.equal(
    all("button").find(
      (b) => b.textContent.trim() === "Update brief and checklist",
    )?.disabled,
    true,
  );
  await click("Copy");
  assert.equal(copied, questions);
  await type(1, "Use a callback form.");
  await click("Review client’s reply");
  await click("Reject");
  for (const action of ["Reject", "Update brief and checklist"]) {
    await click("Paste client’s reply");
    await type(1, "Call to confirm each booking.");
    await click("Review client’s reply");
    await click(action);
    await click("Copy");
    if (action === "Reject") assert.equal(copied, questions);
  }
  assert.equal(all("textarea").length, 3);
  assert.match(copied, /Who signs off/);
  await click("Draft client email");
  const regenerated = document.querySelector(".email textarea").value;
  assert.match(regenerated, /Who signs off/);
  assert.doesNotMatch(regenerated, /booking|Sam/i);
  await closeEmail();
  assert.doesNotMatch(copied, /booking/i);
  for (const tab of ["Brief", "Checklist"]) {
    await click(tab);
    await click("Copy");
    assert.match(copied, /Booking: Call to confirm each booking/);
    assert.match(copied, /Launch date: To be confirmed./);
    assert.match(copied, /We’ll send the photos/);
    if (tab === "Brief") assert.match(copied, /My project/);
  }
  await click("Questions");
  const approvalReply = "managr, they will check spare parts availability";
  const addApproval = async () =>
    act(async () =>
      all("button")
        .filter((b) => b.textContent.trim() === "Paste client’s reply")
        .at(-1)
        .click(),
    );
  await addApproval();
  await type(-1, approvalReply);
  await click("Review client’s reply");
  const preview = document.querySelector(".reply-review");
  assert.ok(preview.textContent.includes(approvalReply));
  assert.match(preview.textContent, /Who signs off/);
  assert.deepEqual(
    all(".reply-review dd").map((d) => d.textContent),
    ["Manager", "Spare parts availability"],
  );
  await click("Edit pasted reply");
  assert.equal(all("textarea").at(-1).value, approvalReply);
  await click("Review client’s reply");
  await click("Update brief and checklist");
  assert.equal(all("textarea").length, 2);
  for (const tab of ["Brief", "Checklist"]) {
    await click(tab);
    await click("Copy");
    assert.match(
      copied,
      /Approved by: Manager\nApproval criteria: Spare parts availability/,
    );
    assert.match(copied, /Pages: To be confirmed/);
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
  await click("Paste client’s reply");
  await type(1, "Use a request form.");
  await click("Review client’s reply");
  await click("Update brief and checklist");
  for (const tab of ["Brief", "Checklist"]) {
    await click(tab);
    await click("Copy");
    assert.match(copied, /Feature: see the menu/);
    assert.match(copied, /Feature: place cake orders/);
    assert.match(copied, /Order process: Use a request form\./);
    assert.match(copied, /Payment: To be confirmed\./);
    assert.match(copied, /Fulfilment: To be confirmed\./);
  }
  await click("Edit request");
  await type(0, procession);
  await click("Create draft");
  assert.equal(document.querySelector("blockquote").textContent, procession);
  assert.match(document.body.textContent, /Needs review/);
  await click("Add quote");
  await type(0, "Route");
  await type(1, "invented");
  await type(2, "Which direction?");
  await click("Save item");
  assert.match(
    document.querySelector('[role="alert"]').textContent,
    /exact quote/,
  );
  await type(1, "river path");
  await act(async () => {
    const select = document.querySelector("select");
    select.value = "Confirmed";
    select.dispatchEvent(new window.Event("change", { bubbles: true }));
  });
  await click("Save item");
  await click("Brief");
  await click("Copy");
  assert.match(copied, /Route: river path/);
  await click("Add question");
  await type(0, "Access");
  await type(1, "Who opens the gate?");
  await click("Save item");
  await click("Questions");
  await click("Copy");
  assert.match(copied, /Who opens the gate/);
  await type(-1, "Who has keys?");
  await click("Copy");
  assert.match(copied, /Who has keys/);
  await click("Edit request");
  await type(0, completeRequest);
  await click("Create draft");
  await click("Questions");
  await click("Draft client email");
  const empty = document.querySelector("dialog.email");
  assert.match(empty.textContent, /No open questions/);
  assert.equal(empty.querySelector("textarea, a, input"), null);
  await closeEmail();
  assert.match(document.body.textContent, /All questions answered/);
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
    [
      "Order process",
      "Fulfilment",
      "Payment",
      "Pages",
      "Content",
      "Approval",
    ],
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
  assert.deepEqual(missing(details), ["Launch date", "Pages", "Content", "Approval"]);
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

test("conflicting confirmation methods stay out of all confirmed fields", () => {
  for (const [a, b] of [
    ["call to confirm every booking", "bookings must be confirmed instantly"],
    [
      "Staff must confirm reservations by phone",
      "Automatically confirm every reservation",
    ],
    [
      "We will call customers to confirm",
      "Appointments are immediately confirmed",
    ],
    ["Phone confirmation", "Instant confirmation"],
  ]) {
    const items = analyze("Build a booking web app. " + a + ". " + b + ".");
    const open = items.filter((i) => i.question);
    assert.equal(open[0].label, "Booking");
    assert.deepEqual(open[0].sources, [a, b]);
    for (const quote of [a, b]) assert.ok(open[0].question.includes(quote));
    assert.equal(
      open.filter((i) => /confirm|booking/i.test(i.question)).length,
      1,
    );
    assert.deepEqual(
      items.filter((i) => !i.question).map((i) => i.task),
      ["booking web app"],
    );
    assert.ok(
      items.every(
        (i) => !i.question || (i.brief === pending && i.task === pending),
      ),
    );
  }
});
test("unrelated or tentative confirmations do not force a conflict", () => {
  for (const second of [
    "Orders are confirmed instantly.",
    "We might confirm instantly later.",
  ]) {
    const items = analyze("Call to confirm bookings. " + second);
    assert.ok(
      !items.some((i) => i.label === "Booking" && i.sources.length > 1),
    );
  }
});
test("competing timing preferences are one deadline question, never features", () => {
  for (const [line, dates] of [
    ["We need it before 5 April, ideally 20 April", ["5 April", "20 April"]],
    ["We need this by March 10, preferably March 7", ["March 10", "March 7"]],
  ]) {
    const items = analyze(line);
    const first = items.find((i) => i.question);
    assert.deepEqual(first.sources, dates);
    assert.match(first.question, /actual deadline/);
    assert.ok(items.every((i) => i.brief === pending && i.task === pending));
    assert.equal(items.filter((i) => i.sources.length).length, 1);
  }
});
test("named pilot and public launch remain separate", () => {
  const facts = analyze("Pilot June 10; public launch July 1.").filter(
    (i) => !i.question,
  );
  assert.deepEqual(
    facts.map((i) => i.task),
    ["Pilot June 10", "public launch July 1"],
  );
});
test("courtesies leave the actual request and its exact evidence intact", () => {
  for (const message of [
    "Hi! " + sample + " Thanks.",
    "Hello team, " + sample + "\nKind regards",
    "Hey\n" + sample + " Thank you!",
  ])
    assert.deepEqual(analyze(message), analyze(sample));
  assert.deepEqual(analyze("Hi. Thanks."), analyze(""));
});
test("guard acceptance against uncertain, deferred and empty replies", () => {
  const items = analyze(sample);
  const index = items.findIndex((i) => i.label === "Booking");
  for (const reply of [
    "",
    "Thanks.",
    "Not sure yet, let me check with my partner",
    "We’ll get back to you.",
    "I need to ask the team.",
    "TBD",
    "We haven't decided.",
  ]) {
    assert.ok(replyIssue(reply));
    assert.equal(accept(items, index, reply), items);
  }
  const answer = "We’ll check availability and confirm by phone.";
  const updated = accept(items, index, answer);
  assert.equal(updated[index].brief, answer);
  assert.equal(updated[index].task, answer);
  assert.equal(updated[index].question, "");
  items.forEach((item, i) => {
    if (i !== index) assert.equal(updated[i], item);
  });
});
const procession =
  "Plan a lantern procession for 80 people. Our group will provide the lanterns. Budget: $800. Rehearsal by June 2. Use the river path. No fireworks. If it rains, relocate indoors. Sable plinth protocol.";
test("unfamiliar work, constraints, named event and unsupported jargon", () => {
  const items = analyze(procession);
  const facts = items.filter((i) => !i.question);
  assert.deepEqual(
    facts.map((i) => i.task).sort(),
    [
      "Plan a lantern procession for 80 people",
      "Our group will provide the lanterns",
      "Budget: $800",
      "Rehearsal by June 2",
      "Use the river path",
    ].sort(),
  );
  assert.ok(items.find((i) => i.label === "Deadline").question);
  assert.ok(
    items.find((i) => i.sources.includes("Sable plinth protocol")).review,
  );
  for (const q of ["No fireworks", "If it rains, relocate indoors"])
    assert.ok(items.find((i) => i.sources.includes(q)).question);
  for (const item of items) {
    for (const q of item.sources) assert.ok(procession.includes(q));
    if (item.question) assert.equal(item.task, pending);
  }
});
test("unknown fragments survive recognized wording and courtesies", () => {
  assert.deepEqual(analyze("Hi, thanks,"), analyze(""));
  assert.deepEqual(
    analyze("Hi, thanks, " + sample + " Thanks,"),
    analyze(sample),
  );
  const items = analyze(
    "Build a website, chromatic quills. Our logo is old. Could we add a badge? We might add maps later.",
  );
  assert.deepEqual(
    items.filter((i) => !i.question).map((i) => i.task),
    ["website"],
  );
  assert.ok(
    items.some((i) => i.review && i.sources[0].includes("chromatic quills")),
  );
  assert.ok(
    items.some((i) => i.review && i.sources.includes("Our logo is old")),
  );
});
test("one-sentence conflicts withhold both values and prioritize one question", () => {
  for (const [a, b, join] of [
    [
      "Call to confirm every booking",
      "bookings must be confirmed instantly",
      " and ",
    ],
    [
      "Confirm each reservation by phone",
      "reservations are automatically confirmed",
      ", but ",
    ],
    ["Include printed maps", "Do not include printed maps", ". "],
    ["Budget: $800", "Budget: $950", "; "],
  ]) {
    const items = analyze(a + join + b + ".");
    assert.deepEqual(items[0].sources, [a, b]);
    assert.ok(items[0].question);
    assert.ok(items.every((i) => i.task === pending));
    assert.equal(items.filter((i) => i.sources.length).length, 1);
  }
});
test("opposite actions and incompatible field requirements cannot both be accepted", () => {
  for (const text of [
    "Print 50 tickets. Do not print 50 tickets.",
    "The finish must be matte. The finish must be glossy.",
  ]) {
    const result = analyze(text);
    assert.equal(result[0].label, "Conflict");
    assert.equal(result[0].sources.length, 2);
    assert.ok(result.every((item) => item.question));
  }
});
test("options, conditional wording and preferences stay out of committed work", () => {
  const result = analyze(
    "We need a web app or a poster. Could we include a map? We need 100 banners, ideally by June 10.",
  );
  assert.deepEqual(
    result.filter((i) => !i.question).map((i) => i.task),
    ["We need 100 banners"],
  );
  assert.ok(
    result.some((i) => i.sources.includes("ideally by June 10") && i.question),
  );
});

test("workshop scope and a definite day-first May deadline remain separate", () => {
  const project =
    "Organize a 2-day community solar installation workshop for 18 volunteers";
  for (const separator of ["… ", ", ", ". Everything must be ", " and "]) {
    const text = project + separator + "ready by 15 May.";
    const items = analyze(text);
    const facts = items.filter((i) => !i.question);
    assert.deepEqual(
      facts.map((i) => i.brief),
      [project, "ready by 15 May"],
    );
    assert.equal(facts[1].label, "Deadline");
    assert.ok(!items.some((i) => /Pages|Screens|Feature/.test(i.label)));
    for (const item of items)
      for (const quote of item.sources) assert.ok(text.includes(quote));
  }
});
test("explicit non-digital work is preserved without guessing a product category", () => {
  for (const work of [
    "Host a reading festival",
    "Plan a fundraiser campaign",
    "Provide a weekly cleaning service",
    "Translate a safety manual",
    "Fabricate two display stands",
  ]) {
    const items = analyze(work + " ready by May 25.");
    assert.equal(items.find((i) => i.label === "Project").brief, work);
    assert.equal(
      items.find((i) => i.label === "Deadline").brief,
      "ready by May 25",
    );
    assert.ok(!items.some((i) => /website|screens|pages/i.test(i.question)));
  }
  const unknown = analyze("Azure folio alignment.");
  assert.ok(
    unknown.some(
      (i) =>
        i.label === "Project" &&
        i.question &&
        i.sources.includes("Azure folio alignment"),
    ),
  );
  assert.ok(unknown.every((i) => i.question));
});
test("manual and automatic instructions conflict across active and passive phrasing", () => {
  for (const [a, b] of [
    ["Call to confirm every booking", "Bookings must be confirmed instantly"],
    [
      "Staff must manually confirm appointments",
      "Appointments are auto-confirmed",
    ],
    ["Reservations need manual approval", "Automatically approve reservations"],
    [
      "Bookings are confirmed by staff",
      "Instant booking confirmation is required",
    ],
  ]) {
    for (const separator of [". ", "; ", " and "]) {
      const items = analyze(a + separator + b + ".");
      assert.deepEqual(items[0].sources, [a, b]);
      assert.ok(items[0].question.includes(a) && items[0].question.includes(b));
      assert.ok(
        items.every(
          (i) => i.question && i.brief === pending && i.task === pending,
        ),
      );
    }
  }
  for (const text of [
    "Staff must confirm bookings instantly.",
    "We might approve bookings manually. Auto-confirm bookings.",
    "Bookings require manual approval. Confirm email addresses instantly.",
  ]) {
    assert.ok(!analyze(text).some((i) => i.sources.length > 1));
  }
});
test("only competing dates for one milestone require resolution", () => {
  const items = analyze("We need a pilot June 10 and public launch July 1.");
  assert.deepEqual(
    items.filter((i) => !i.question).map((i) => i.brief),
    ["pilot June 10", "public launch July 1"],
  );
  for (const text of [
    "We need it before 5 April, ideally 20 April.",
    "Ready by 5 May or 20 May.",
    "We need it on 5 April or 20 April.",
    "Pilot on April 5. Pilot on April 20.",
  ]) {
    const result = analyze(text);
    assert.equal(result[0].sources.length, 2);
    for (const q of result[0].sources)
      assert.ok(text.includes(q) && result[0].question.includes(q));
    assert.ok(result.every((i) => i.question && i.label !== "Feature"));
  }
});
test("greetings, pleasantries and closings alone produce no questions", () => {
  for (const text of [
    "Hi, thanks",
    "Hello! Hope you're doing well. Thanks for your time. Kind regards.",
    "Good afternoon, many thanks!",
    "Cheers.",
  ]) {
    assert.deepEqual(analyze(text), []);
    assert.deepEqual(analyze(text + "\n" + sample), analyze(sample));
  }
});
test("tentative dates, future work and deferrals cannot enter the confirmed brief", () => {
  for (const text of [
    "We may add online payments later.",
    "If approved, deliver by 15 May.",
    "We may be ready by May 15.",
    "I’ll check with our partner.",
    "We need something.",
  ]) {
    assert.ok(
      analyze(text).every((i) => i.question && i.brief === pending),
      text,
    );
  }
  const original = analyze(sample);
  const index = original.findIndex((i) => i.label === "Booking");
  for (const answer of [
    "Not sure yet, let me check with my partner",
    "I’ll check",
    "Maybe",
    "Let me ask",
    "I think maybe a form",
    "Probably instant confirmation",
    "What do you suggest?",
  ]) {
    assert.ok(replyIssue(answer), answer);
    assert.equal(accept(original, index, answer), original);
  }
  const updated = accept(original, index, "Confirm each booking by phone.");
  assert.equal(updated[index].question, "");
  assert.ok(original.every((v, i) => index === i || v === updated[i]));
});

const completeRequest =
  "Build a website where visitors can read our news. We’ll supply the text. Launch July 1. Pages: Home and Contact. Jane will approve the site.";
test("email uses the current project name and all open questions, including those below five", () => {
  const items = analyze(clinic);
  const snapshot = structuredClone(items);
  const email = draftEmail(items);
  assert.match(email.subject, /booking web app for three clinics/);
  assert.match(email.body, /^Hi,\n\n.*finalize the scope/);
  assert.match(email.body, /Scope and requirements/);
  assert.match(email.body, /Timing and responsibilities/);
  assert.ok(email.body.endsWith("[Your name]"));
  const questions = items.filter((i) => i.question);
  assert.ok(questions.length > 5);
  questions.forEach((item) => assert.ok(email.body.includes(item.question)));
  assert.doesNotMatch(
    email.body,
    /North Clinic|public launch July|logo and FAQ/,
  );
  email.subject = "New name";
  email.body = "New body";
  assert.deepEqual(items, snapshot);
});
test("fresh emails omit accepted decisions and include current question edits", () => {
  const items = analyze(sample);
  const index = items.findIndex((i) => i.label === "Booking");
  assert.ok(draftEmail(items).body.includes(items[index].question));
  const updated = accept(items, index, "Collect a callback request.");
  updated.find((i) => i.label === "Pages").question =
    "Which pages need translations?";
  const email = draftEmail(updated);
  assert.doesNotMatch(email.body, /booking|callback request/i);
  assert.match(email.body, /Which pages need translations/);
  assert.doesNotMatch(email.body, /We’ll send the photos/);
});
test("email quotes both sides of unresolved conflicts, even after a question edit", () => {
  const items = analyze(
    "Build a website. Call to confirm every booking. Bookings must be confirmed instantly. Launch June 3. Launch June 7.",
  );
  const booking = items.findIndex((i) => i.label === "Booking");
  const original = draftEmail(items).body;
  for (const quote of [
    "Call to confirm every booking",
    "Bookings must be confirmed instantly",
    "Launch June 3",
    "Launch June 7",
  ]) {
    assert.equal(original.split("“" + quote + "”").length, 2);
  }
  items[booking].question = "Which rule should we implement?";
  assert.match(
    draftEmail(items).body,
    /“Call to confirm every booking”.*“Bookings must be confirmed instantly”\s+Which rule should we implement\?/,
  );
  const revised = draftEmail(accept(items, booking, "Call to confirm."));
  assert.doesNotMatch(revised.body, /booking/i);
  assert.match(revised.body, /Launch June 3/);
});
test("no unresolved questions returns no email, including blank and already covered prompts", () => {
  assert.equal(draftEmail(analyze(completeRequest)), null);
  const items = analyze(sample);
  const pages = items.find((i) => i.label === "Pages");
  const covered = { ...pages, question: "", brief: "Home and Contact" };
  assert.equal(
    draftEmail([pages, covered, { ...pages, question: "  " }]),
    null,
  );
  assert.equal(draftEmail([]), null);
});
test("copy includes editable subject and message", () => {
  assert.equal(
    copyText({ subject: "Scope", body: "Hello,\nWhat date?" }),
    "Subject: Scope\n\nHello,\nWhat date?",
  );
});
test("mailto encodes unicode and reserved characters without adding headers or recipients", () => {
  const draft = {
    subject: "A & B? #1 + 50% ☀",
    body: "Hi,\nWhat about café & tea? #2 + ☀\n&bcc=other@example.com",
  };
  const link = mailto(draft);
  assert.ok(link.startsWith("mailto:?subject="));
  const url = new URL(link);
  assert.deepEqual([...url.searchParams.keys()], ["subject", "body"]);
  assert.equal(url.searchParams.get("subject"), draft.subject);
  assert.equal(
    url.searchParams.get("body"),
    draft.body.replaceAll("\n", "\r\n"),
  );
  assert.equal(url.hash, "");
});
test("approval review preserves raw evidence and limits formatting to clear approval replies", () => {
  const items = analyze(sample);
  const approval = items.findIndex((v) => v.label === "Approval");
  const booking = items.findIndex((v) => v.label === "Booking");
  const reply = "Alex will approve. They’ll verify mobile accessibility.";
  const next = accept(items, approval, reply);
  assert.equal(next[approval].reply, reply);
  assert.equal(
    next[approval].brief,
    "Approved by: Alex\nApproval criteria: Mobile accessibility",
  );
  assert.equal(next[approval].task, next[approval].brief);
  assert.ok(items.every((v, i) => i === approval || v === next[i]));
  assert.equal(accept(items, booking, reply)[booking].brief, reply);
  for (const raw of [
    "The design team signs off after testing.",
    "Alex or Kim, they will review the layout.",
    "Jo will approve. They will check pricing. Keep a signed copy.",
  ]) {
    const accepted = accept(items, approval, raw)[approval];
    assert.equal(accepted.reply, raw);
    assert.equal(accepted.brief, raw);
    assert.equal(accepted.task, raw);
  }
});

test("workshop email skips the confirmed readiness deadline", () => {
  const project = "Organize a two-day photography workshop for 20 volunteers";
  const email = draftEmail(analyze(
    project + ". We’ll supply the cameras. Budget: $900. Everything must be ready by 15 May.",
  ));
  assert.equal(email.subject, "Project questions: " + project);
  assert.match(email.body, /Who will approve/);
  assert.doesNotMatch(email.body, /15 May/);
});

test("a deadline named by an event asks for the date, once", () => {
  const items = analyze(
    "Hi, can you make a website for my bakery? Something modern. People should be able to order cakes. I need it before Diwali, and we may add delivery later.",
  );
  const launch = items.filter((i) => i.label === "Launch date");
  assert.equal(launch.length, 1);
  assert.deepEqual(launch[0].sources, ["before Diwali"]);
  assert.match(launch[0].question, /exact date/);
  assert.ok(!items.some((i) => i.label === "Work"));
  // “Something modern” is one vague requirement, not two questions.
  assert.equal(items.filter((i) => /modern/i.test(i.question)).length, 1);
  // “by” can name a method, which is not a deadline.
  const method = analyze("We need a website. We need it by email.");
  assert.deepEqual(method.find((i) => i.label === "Launch date").sources, []);
});
