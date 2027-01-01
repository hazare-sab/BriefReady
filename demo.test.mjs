import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { act } from "react";

test("the guided demo and the live tests work without a server or API key", async () => {
  const { window } = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, {
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
    confirm: () => true,
    fetch: async () => {
      throw new Error("offline");
    },
  });
  window.scrollTo = () => {};
  window.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  await act(async () => void (await import("./main.tsx")));
  const body = () => document.body.textContent;
  const click = async (label) => {
    const button = [...document.querySelectorAll("button")].find(
      (b) => b.textContent.trim() === label,
    );
    assert.ok(button, label);
    await act(async () => button.click());
  };
  // Paste a request: blocked, allowed, then never over existing text.
  let clipboard = async () => {
    throw new Error("blocked");
  };
  Object.defineProperty(navigator, "clipboard", {
    value: { readText: () => clipboard() },
  });
  const request = () => document.querySelector("#request").value;
  await click("Paste a request");
  assert.equal(document.activeElement.id, "request");
  assert.match(body(), /Paste your client’s message in the box/);
  clipboard = async () => " Build a candle shop website. ";
  await click("Paste a request");
  assert.equal(request(), "Build a candle shop website.");
  assert.match(body(), /Pasted\. Check the text/);
  clipboard = async () => "Something else";
  await click("Paste a request");
  assert.equal(request(), "Build a candle shop website.");
  await click("Clear");
  await click("Start the guided demo");
  assert.match(body(), /Not ready to quote yet/);
  assert.equal(document.querySelector("mark").textContent, "online booking");
  await click("See the questions");
  assert.match(body(), /What each answer means for the quote/);
  await click("Add the client’s reply");
  assert.match(
    document.querySelector(".reply-review").textContent,
    /follow-up question will be added: Who should receive/,
  );
  await click("Accept the reply");
  const change = document.querySelector(".change").textContent;
  assert.match(change, /Booking: To be confirmed.*Booking: Just add a form/s);
  assert.match(change, /other items stayed the same/);
  await click("Questions");
  assert.match(body(), /Form recipient/);
  await click("Try your own request");
  assert.equal(document.querySelector("#request").value, "");
  // Each named improvement opens from the home page.
  await click("See a contradiction");
  assert.equal(document.querySelectorAll(".conflict").length, 2);
  await click("Edit request");
  await click("See a reply come in");
  assert.match(
    document.querySelector(".reply-review").textContent,
    /Just add a form/,
  );
  await click("Exit demo");
  await click("See the booking question");
  assert.match(body(), /What each answer means for the quote/);
  await click("Exit demo");
  await click("Tests");
  assert.match(
    document.querySelector(".test-summary").textContent,
    /12 of 12 passed.*12 of 12 caught/,
  );
});
