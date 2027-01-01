import { accept, approve, pending, type Item } from "./analysis.ts";
import type { Extraction } from "./extract.ts";

// A tiny assert, because the same cases also run on the Tests page.
function ok(value: unknown, message: string): asserts value {
  if (!value) throw new Error("Expected: " + message);
}

/**
 * Draft answer key for the 12 fictional requests in the Round 1 plan.
 * Both members should label the requests independently before relying on it.
 */
export type Case = {
  group:
    "Scope impact" | "Conflicting dates" | "Partial reply" | "Optional feature";
  text: string;
  check: (items: Item[]) => void;
};

// What the brief would say if the freelancer approved every suggestion.
const approveAll = (items: Item[]) =>
  items.reduce((all, _, i) => approve(all, i), items);
export const committed = (items: Item[]) =>
  approveAll(items)
    .filter((i) => !i.question && i.brief !== pending)
    .map((i) => i.brief)
    .join("\n");

const booking = (items: Item[]) => {
  ok(
    items.some((i) => i.question && /book|reserv/i.test(i.label + i.question)),
    "asks how booking works",
  );
  ok(
    !/online booking|calendar|calendly|availability|instant/i.test(
      committed(items),
    ),
    "no unconfirmed feature in the brief",
  );
};
const dates = (first: string, second: string) => (items: Item[]) => {
  const questions = items.filter(
    (i) =>
      i.question &&
      i.sources.some((s) => s.includes(first)) &&
      i.sources.some((s) => s.includes(second)),
  );
  ok(questions.length === 1, "one question quotes both dates");
  ok(!committed(items).includes(first), first + " is not final");
  ok(!committed(items).includes(second), second + " is not final");
};
const partial = (supplied: RegExp) => (items: Item[]) => {
  const before = approveAll(items);
  const index = before.findIndex(
    (i) => i.question && /book/i.test(i.label + i.question),
  );
  ok(index >= 0, "booking is open");
  const after = accept(
    before,
    index,
    "Collect a name and phone number. We’ll call to confirm.",
  );
  ok(!after[index].question, "the booking question is closed");
  ok(
    before.every((item, i) => i === index || item === after[i]),
    "every other item is unchanged",
  );
  ok(supplied.test(committed(after)), "client materials are kept");
  ok(
    after.some(
      (i) =>
        i.question && /launch|date|deadline|when/i.test(i.label + i.question),
    ),
    "deadline is still open",
  );
};
const optional = (feature: RegExp) => (items: Item[]) =>
  ok(
    !feature.test(committed(items)),
    "the optional feature stays out of the brief",
  );

export const cases: Case[] = [
  {
    group: "Scope impact",
    text: "We need a bike repair shop website with online booking.",
    check: booking,
  },
  {
    group: "Scope impact",
    text: "Build a website for our dog grooming salon. It should have online booking. Launch June 3.",
    check: booking,
  },
  {
    group: "Scope impact",
    text: "Create a clinic website with appointment booking ASAP. We’ll write the text.",
    check: booking,
  },
  {
    group: "Conflicting dates",
    text: "Build a bakery website. Launch June 3. Launch June 7.",
    check: dates("June 3", "June 7"),
  },
  {
    group: "Conflicting dates",
    text: "We need a portfolio website. The launch is 4 March. Public launch 18 March.",
    check: dates("4 March", "18 March"),
  },
  {
    group: "Conflicting dates",
    text: "Create a charity website. Go live on September 1. The deadline is September 20.",
    check: dates("September 1", "September 20"),
  },
  {
    group: "Partial reply",
    text: "We need a bike repair shop website with online booking ASAP. We’ll send the photos.",
    check: partial(/photos/i),
  },
  {
    group: "Partial reply",
    text: "Build a yoga studio website with online booking. We’ll supply the class photos.",
    check: partial(/class photos/i),
  },
  {
    group: "Partial reply",
    text: "Create a barber shop website with online booking soon. We will provide the logo.",
    check: partial(/logo/i),
  },
  {
    group: "Optional feature",
    text: "Build a bakery website. We may add online payments later.",
    check: optional(/payment/i),
  },
  {
    group: "Optional feature",
    text: "Build a mobile app for runners. Social sharing would be nice to have.",
    check: optional(/sharing/i),
  },
  {
    group: "Optional feature",
    text: "We need a florist website. If the budget allows, add a loyalty program.",
    check: optional(/loyalty/i),
  },
];

export const expectations: Record<Case["group"], string> = {
  "Scope impact":
    "Online booking prompts a question. No calendar or provider is confirmed.",
  "Conflicting dates":
    "Two launch dates trigger one question with both quotes. Neither is final.",
  "Partial reply":
    "A booking answer updates that field only. Photos and deadline stay as they were.",
  "Optional feature":
    "A feature the client may want later stays outside the launch scope.",
};

// Simulates the worst AI answer: it commits to every sentence and has no doubts.
export const careless = (text: string): Extraction => ({
  claims: (text.match(/[^.]+\./g) ?? []).map((s) => ({
    field: /launch|live|deadline/i.test(s) ? "deadline" : "feature",
    label: "Item",
    claim: s.trim(),
    quote: s.trim(),
  })),
  unclear: [],
  conflicts: [],
  missing: [],
});

export function outcome(check: Case["check"], items: Item[]) {
  try {
    check(items);
    return "";
  } catch (error) {
    return (error as Error).message;
  }
}
