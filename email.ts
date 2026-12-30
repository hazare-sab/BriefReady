import { pending, type Item } from "./analysis.ts";

export type EmailDraft = { subject: string; body: string };

function subjectFor(items: readonly Item[]) {
  const confirmed = items.filter(
    (i) => !i.question && i.brief.trim() && i.brief !== pending,
  );
  const project =
    confirmed.find((i) => i.label === "Project") ??
    confirmed.find((i) => ["Work", "Scope", "Feature"].includes(i.label));
  const name = project?.brief.trim().replace(/\s+/g, " ");
  if (!name) return "Questions about the project scope";
  return (
    "Scope questions — " +
    (name.length > 70 ? name.slice(0, 67).trimEnd() + "…" : name)
  );
}

function topic(item: Item) {
  if (item.conflictQuotes) return "Decisions to confirm";
  if (
    [
      "Deadline",
      "Launch date",
      "Approval",
      "Responsibilities",
      "Process",
      "Client materials",
    ].includes(item.label)
  )
    return "Timing and responsibilities";
  return "Scope and requirements";
}

function clientQuestion(item: Item) {
  const question = item.question.trim();
  const quotes = item.conflictQuotes;
  if (!quotes?.length || quotes.every((q) => question.includes("“" + q + "”")))
    return question;
  // Retain the evidence even if a freelancer shortened the question.
  return quotes.map((q) => "“" + q + "”").join(" / ") + "\n   " + question;
}

export function draftEmail(items: readonly Item[]): EmailDraft | null {
  const answered = new Set(
    items
      .filter((i) => !i.question && i.brief.trim() && i.brief !== pending)
      .map((i) => i.label.toLowerCase()),
  );
  const questions = new Map<string, Item>();
  for (const item of items) {
    if (!item.question.trim() || item.reply) continue;
    // An added confirmed field can fill a gap originally flagged by the analyzer.
    if (
      item.missingPrompt === item.question &&
      answered.has(item.label.toLowerCase())
    )
      continue;
    const line = clientQuestion(item);
    if (!questions.has(line)) questions.set(line, item);
  }
  if (!questions.size) return null;

  const groups = new Map<string, string[]>();
  for (const [line, item] of questions) {
    const heading = questions.size > 4 ? topic(item) : "";
    const group = groups.get(heading) ?? [];
    group.push(line);
    groups.set(heading, group);
  }
  let number = 0;
  const sections = [...groups].map(([heading, lines]) => {
    const list = lines.map((line) => ++number + ". " + line).join("\n");
    return heading && groups.size > 1 ? heading + "\n" + list : list;
  });
  return {
    subject: subjectFor(items),
    body: [
      "Hi,",
      "Thanks for sharing the project details. Before I finalize the scope, could you clarify the following?",
      ...sections,
      "Thanks for your help,\n[Your name]",
    ].join("\n\n"),
  };
}

export function copyText({ subject, body }: EmailDraft) {
  return "Subject: " + subject + "\n\n" + body;
}

export function mailto({ subject, body }: EmailDraft) {
  const encode = (value: string) =>
    encodeURIComponent(value.replace(/[\uD800-\uDFFF]/gu, "�"));
  return (
    "mailto:?subject=" +
    encode(subject.replace(/[\r\n]+/g, " ")) +
    "&body=" +
    encode(body.replace(/\r?\n/g, "\r\n"))
  );
}
