import {
  analyze,
  datePattern,
  isOpen,
  pending,
  type Item,
} from "./analysis.ts";
import type { Extraction, Field } from "./extract.ts";

const plain = (s: string) =>
  s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s/g, " ")
    .toLowerCase();

// Return the client's own characters, tolerating only quote style, case and line breaks.
export function locate(text: string, quote: string) {
  const wanted = plain(quote.trim());
  const at = wanted ? plain(text).indexOf(wanted) : -1;
  if (at >= 0) return text.slice(at, at + wanted.length);
  // A model may skip words (“Build a website” from “Build a modern website”).
  // Quote the client's whole sentence when it holds the same words in order.
  const parts = words(quote);
  if (parts.length < 2) return "";
  for (const [sentence] of text.matchAll(/(?:[^.!?\n]|\.(?=\d))+[.!?]*/g)) {
    let next = 0;
    for (const word of words(sentence)) if (word === parts[next]) next++;
    if (next === parts.length) return sentence.trim();
  }
  return "";
}

function sentencesAround(text: string, quote: string) {
  const found: string[] = [];
  const spans = text.matchAll(/(?:[^.!?\n]|\.(?=\d))+[.!?]*/g);
  const starts: number[] = [];
  for (let i = text.indexOf(quote); i >= 0; i = text.indexOf(quote, i + 1))
    starts.push(i);
  for (const span of spans)
    if (
      starts.some(
        (s) => s < span.index + span[0].length && s + quote.length > span.index,
      )
    )
      found.push(span[0].trim());
  return found;
}

const filler = new Set(
  "a an the and or of for to in on at by with from as is are be will shall must should can we our us they their them it its this that client clients customer customers user users build create make design develop add include provide supply send deliver launch need needs want wants have has who which when where work all each every new".split(
    " ",
  ),
);
const words = (s: string) =>
  (plain(s).match(/[\p{L}\p{N}']+/gu) ?? []).map((w) => w.replace(/'s$/, ""));

/** Why a claim cannot be offered for approval yet, or "" when its quote supports it. */
export function problem(text: string, claim: string, quote: string) {
  if (!quote) return "No matching words were found in the request.";
  const context = sentencesAround(text, quote);
  const numbers = new Set(quote.match(/\d+/g) ?? []);
  if (
    (claim.match(/\d+/g) ?? []).some((n) => !numbers.has(n)) ||
    (claim.match(datePattern) ?? []).some(
      (d) => !plain(context.join(" ")).includes(plain(d)),
    )
  )
    return "The suggested wording contains a number or date that the quote does not.";
  // "Can you build…?" is a request, not a doubt.
  if (
    context.some((s) =>
      isOpen(
        /^(?:(?:hi|hello|hey)\b[^,]*,\s*)?(?:can|could|would|will) you\b/i.test(
          s,
        )
          ? s.replace(/^.*?\byou (?:please )?/i, "").replace(/\?+$/, "")
          : s,
      ),
    )
  )
    return "The full sentence is conditional, optional, negative or about later work.";
  const source = words(context.join(" "));
  const added = words(claim).filter(
    (w) =>
      !filler.has(w) &&
      !source.some(
        (s) => s === w || (w.length > 4 && s.startsWith(w.slice(0, 4))),
      ),
  );
  if (added.length)
    return (
      "The suggested wording adds “" +
      added[0] +
      "”, which the client did not write."
    );
  return "";
}

const ruleField = (label: string): Field | undefined =>
  /^(?:Launch date|Deadline)$/.test(label)
    ? "deadline"
    : /^(?:Pages|Screens|Metrics|Scope)$/.test(label)
      ? "pages"
      : label === "Approval"
        ? "approval"
        : /^Booking/.test(label)
          ? "booking"
          : label === "Content"
            ? "materials"
            : label === "Features"
              ? "feature"
              : undefined;
const overlaps = (a: string, b: string) =>
  plain(a).includes(plain(b)) || plain(b).includes(plain(a));

/**
 * Turn an untrusted model response into reviewable items. Nothing here is
 * confirmed: supported claims become suggestions, everything else a question.
 */
export function verify(text: string, result: Extraction): Item[] {
  const ranked: { item: Item; field?: Field; rank: number }[] = [];
  const open = (
    item: Pick<Item, "label" | "sources" | "question" | "why"> & Partial<Item>,
    rank: number,
    field?: Field,
  ) =>
    ranked.push({
      item: { brief: pending, task: pending, ...item },
      rank,
      field,
    });
  const rules = analyze(text).filter((i) => i.question && !i.review);

  // Conflicts found by the rules stand even when the model overlooks them.
  const disputed: string[] = [];
  const disputedFields = new Set<Field>();
  for (const rule of rules.filter((i) => i.sources.length > 1)) {
    const field = ruleField(rule.label);
    open(rule, 0, field);
    disputed.push(...rule.sources, ...(rule.conflictQuotes ?? []));
    if (field) disputedFields.add(field);
  }
  const addConflict = (
    label: string,
    quotes: string[],
    question: string,
    why: string,
    field: Field,
  ) => {
    if (
      disputedFields.has(field) ||
      quotes.some((q) => disputed.some((d) => overlaps(q, d)))
    )
      return;
    open(
      { label, sources: quotes, question, why, conflictQuotes: quotes },
      0,
      field,
    );
    disputed.push(...quotes);
    if (field === "deadline" || field === "booking") disputedFields.add(field);
  };
  for (const c of result.conflicts) {
    const quotes = [...new Set(c.quotes.map((q) => locate(text, q)))].filter(
      Boolean,
    );
    if (quotes.length > 1 && c.question.trim())
      addConflict(c.label, quotes, c.question, c.why, c.field);
  }
  // The final deadline has one value. Different dates for it are a conflict.
  const deadlines = result.claims
    .filter((c) => c.field === "deadline")
    .map((c) => locate(text, c.quote))
    .filter(Boolean);
  const dates = new Map(
    deadlines.flatMap((q) =>
      (q.match(datePattern) ?? []).map((d) => [plain(d), q]),
    ),
  );
  if (dates.size > 1 && new Set(dates.values()).size > 1)
    addConflict(
      "Deadline",
      [...new Set(dates.values())],
      "Which date is the actual deadline?",
      "These dates compete for the same milestone.",
      "deadline",
    );

  // Wording the rules know to be ambiguous, such as “online booking”.
  const ambiguous = rules.filter((i) => i.sources.length === 1);
  for (const c of result.claims) {
    const quote = locate(text, c.quote);
    if (
      (c.field === "deadline" && disputedFields.has(c.field)) ||
      (quote &&
        disputed.some(
          (d) =>
            plain(c.claim).includes(plain(d)) ||
            plain(d).includes(plain(quote)),
        ))
    )
      continue;
    const vague = ambiguous.find(
      (i) =>
        plain(c.claim).includes(plain(i.sources[0])) ||
        (quote && plain(i.sources[0]).includes(plain(quote))),
    );
    const reason =
      problem(text, c.claim, quote) ||
      (vague
        ? "“" + vague.sources[0] + "” could mean different amounts of work."
        : "");
    if (reason)
      open(
        {
          label: c.label,
          sources: quote ? [quote] : [],
          question: "Can you confirm this: “" + (quote || c.claim) + "”?",
          why: reason,
          review: true,
        },
        4,
        c.field,
      );
    else
      ranked.push({
        item: {
          label: c.label,
          sources: [quote],
          question: "",
          why: "",
          brief: pending,
          task: pending,
          proposed: c.claim.trim(),
        },
        field: c.field,
        rank: 9,
      });
  }

  const weight = { high: 1, medium: 2, low: 3 };
  for (const u of result.unclear) {
    const quote = locate(text, u.quote);
    if (!u.question.trim() || disputedFields.has(u.field)) continue;
    if (quote && disputed.some((d) => overlaps(d, quote))) continue;
    // For plain “online booking”, the rules ask the sharper question below.
    if (
      ambiguous.some(
        (i) =>
          ruleField(i.label) === "booking" &&
          plain(i.sources[0]) === plain(quote),
      )
    )
      continue;
    open(
      {
        label: u.label,
        sources: quote ? [quote] : [],
        question: u.question,
        why: u.why,
      },
      weight[u.impact],
      u.field,
    );
  }
  // These decisions have one answer, so an existing item already covers them.
  const single: Field[] = ["deadline", "pages", "approval"];
  for (const m of result.missing)
    if (
      m.question.trim() &&
      !(single.includes(m.field) && ranked.some((r) => r.field === m.field))
    )
      open(
        {
          label: m.label,
          sources: [],
          question: m.question,
          why: m.why,
          missingPrompt: m.question,
        },
        weight[m.impact],
        m.field,
      );

  // A short checklist the model cannot skip: booking, date, pages and sign-off.
  for (const rule of rules.filter((i) => i.sources.length < 2)) {
    const field = ruleField(rule.label);
    if (!field) continue;
    const covered = ranked.some(
      (r) => r.field === field && (field !== "booking" || r.item.question),
    );
    if (!covered)
      open(
        rule,
        (
          { booking: 0.5, deadline: 1, pages: 2, approval: 3 } as Partial<
            Record<Field, number>
          >
        )[field] ?? 3,
        field,
      );
  }
  // Use the same short names whether the rules or the model raised a decision.
  for (const r of ranked) {
    const same = rules.find(
      (i) =>
        r.item.question &&
        ["deadline", "pages", "approval"].includes(r.field ?? "") &&
        ruleField(i.label) === r.field,
    );
    if (same) r.item.label = same.label;
  }
  return ranked.sort((a, b) => a.rank - b.rank).map((r) => r.item);
}
