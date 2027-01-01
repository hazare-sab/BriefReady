import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { act } from "react";
import { sample } from "./analysis.ts";
import { ExtractionError } from "./extract.ts";
import { chooseProvider } from "./provider.ts";
import { createApp } from "./server.ts";

test("consent, a failed call, then approve, edit and reject suggestions", async () => {
  const { window } = new JSDOM('<div id="root"></div>');
  let copied = "";
  let requests = 0;
  let fail = true;
  const claim = (label, claim, quote) => ({
    field: "other",
    label,
    claim,
    quote,
  });
  const app = await createApp({
    notice: chooseProvider({ GEMINI_API_KEY: "test" }).notice,
    extract: async () => {
      if (fail) throw new ExtractionError("timeout");
      return {
        claims: [
          claim(
            "Project",
            "Build a bike repair shop website.",
            "bike repair shop website",
          ),
          claim(
            "Client photos",
            "We’ll send the photos.",
            "We’ll send the photos",
          ),
          claim("Shop", "Bike repair shop.", "bike repair shop"),
        ],
        unclear: [],
        conflicts: [],
        missing: [],
      };
    },
  });
  Object.assign(globalThis, {
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
    confirm: () => true,
    fetch: async (url, options = {}) => {
      if (url === "/api/extract") requests++;
      const r = await app.inject({
        url,
        method: options.method ?? "GET",
        headers: options.headers,
        payload: options.body,
      });
      return new Response(r.body, { status: r.statusCode });
    },
  });
  window.scrollTo = () => {};
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: async (s) => void (copied = s) },
  });
  const settle = () => act(() => new Promise((r) => setTimeout(r, 30)));
  await act(async () => void (await import("./main.tsx")));
  await settle();
  const all = (s) => [...document.querySelectorAll(s)];
  const click = async (label) => {
    const button = all("button").find(
      (b) =>
        b.getAttribute("aria-label") === label ||
        b.textContent.trim() === label,
    );
    assert.ok(button, label);
    await act(async () => button.click());
    await settle();
  };
  const copy = async (tab) => {
    await click(tab);
    await act(async () => document.querySelector(".panel-tools .soft").click());
    return copied;
  };
  const consent = document.querySelector(".consent input");
  assert.equal(consent.checked, false);
  assert.match(
    document.querySelector(".consent").textContent,
    /Gemini.*free plan.*reviewers may read/,
  );

  await click("Use sample");
  await click("Bike repair website");
  await click("Create draft");
  assert.equal(requests, 0, "nothing is sent without consent");
  await click("Edit request");

  await act(async () => document.querySelector(".consent input").click());
  await click("Create draft");
  assert.equal(requests, 1);
  assert.match(
    document.querySelector("[role=alert]").textContent,
    /too long.*still here/,
  );
  assert.equal(document.querySelector("#request").value, sample);
  await click("Select quotes myself");
  assert.equal(all(".detail").length, 0);
  await click("Edit request");

  fail = false;
  await click("Create draft");
  assert.equal(all(".g4 .detail").length, 3);
  assert.doesNotMatch(await copy("Brief"), /bike|send the/i);
  assert.match(document.body.textContent, /3 suggested items are waiting/);
  await click("Checklist");
  assert.ok(all(".line input").every((i) => i.disabled));

  await click("Review");
  await click("Approve Build a bike repair shop website.");
  await click("Reject Bike repair shop.");
  await click("Edit We’ll send the photos.");
  await click("Save item");
  assert.equal(all(".g4 .detail").length, 1, "an edit still needs approval");
  assert.doesNotMatch(await copy("Brief"), /send the photos/i);
  await click("Review");
  await click("Approve We’ll send the photos");
  const brief = await copy("Checklist");
  assert.match(brief, /Project: Build a bike repair shop website\./);
  assert.match(brief, /Client photos: We’ll send the photos/);
  assert.match(brief, /Booking: To be confirmed/);
  assert.doesNotMatch(brief, /Shop:/);
  await app.close();
});
