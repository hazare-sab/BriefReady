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
