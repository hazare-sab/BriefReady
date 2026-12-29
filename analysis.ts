export const sample =
  "We need a bike repair shop website with online booking ASAP. We’ll send the photos.";
export const pending = "To be confirmed.";
export type Item = {
  label: string;
  sources: string[];
  question: string;
  why: string;
  brief: string;
  task: string;
  reply?: string;
};
export function analyze(text: string) {
  const items: Item[] = [];
  function add(label: string, sources: string[], question = "", why = "") {
    const value = question ? pending : sources[0];
    items.push({ label, sources, question, why, brief: value, task: value });
  }
  const sentences = text.match(/[^.!?;\n]+[.!?]?/g) || [];
  const cautious =
    /\b(might|may(?! \d)|later|possibly|maybe|could|optional|eventually|considering|never|no|not|without|perhaps|if|existing|already|unsure|possibly|tentative|TBD|unknown|to be confirmed)\b|n['’]t\b|\?/i;
  const definite = sentences.filter((s) => !cautious.test(s));
  const project =
    /\b(?:[\w-]+ ){0,4}(?:web\s?site|web app|mobile app|app(?:lication)?|dashboard|logo|brochure|video|poster|landing page|platform|newsletter|presentation|brand identity|report|store|portal)\b/i;
  const clean = (s: string) => s.trim().replace(/[.!?]$/, "");
  const titles = definite
    .map(
      (s) =>
        s
          .trim()
          .replace(
            /^.*?\b(?:need|want|build|create|design|make|develop|looking for|like)\s+/i,
            "",
          )
          .replace(/^(?:an?|the|our) /i, "")
          .replace(
            /^(?:(?:simple|modern|fast|nice|clean|professional|user-friendly) )+/i,
            "",
          )
          .match(project)?.[0],
    )
    .filter((s): s is string => !!s);
  if (titles.length) add("Project", [titles[0]]);
  else
    add(
      "Project",
      [],
      "What should we deliver, and who will use it?",
      "The main deliverable needs a clear description.",
    );
  const site = /site|landing page/i.test(titles[0] || "");
  const app = /app/i.test(titles[0] || "");
  const dashboard = /dashboard/i.test(titles[0] || "");
  for (const s of definite) {
    const materials = s.match(
      /\b(?:we|I|client)(?:['’]ll| will| can)? (?:send|supply|provide|share) [^.!?,;]+/i,
    );
    if (materials && !/ can /i.test(materials[0]))
      add("Client materials", [materials[0]]);
  }
  const matches = (regex: RegExp) => [
    ...new Set([...text.matchAll(regex)].map((m) => m[0])),
  ];
  const methods = matches(
    /call to confirm|confirm instantly|instant confirmation|automatically confirm/gi,
  );
  const booking = matches(/(?:online |appointment )?bookings?|reservations?/gi);
  if (
    methods.some((m) => /^call/i.test(m)) &&
    methods.some((m) => !/^call/i.test(m))
  )
    add(
      "Booking",
      methods,
      "Should bookings be confirmed by phone or instantly?",
      "These instructions conflict. Which one applies?",
    );
  else if (booking.length)
    add(
      "Booking",
      [booking[0]],
      "What should booking do — collect a request, link to an existing system, or reserve a slot?",
      "Live reservations require availability checks. A request form may only need a callback.",
    );
  // A date for supplying assets or a pilot is not a launch commitment.
  const schedule = definite.filter(
    (s) =>
      /\b(?:launch|deadline|due|deliver|finish|go live|ready)\b/i.test(s) &&
      !/\b(?:pilot|photos?|assets?|content|mockups?|draft)\b/i.test(s),
  );
  const dates = [
    ...new Set(
      schedule.flatMap(
        (s) =>
          s.match(
            /\b(?:\d{4}-\d\d-\d\d|\d{1,2}[/.-]\d{1,2}(?:[/.-]\d{2,4})?|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2}(?:,? \d{4})?|\d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*(?: \d{4})?)\b/gi,
          ) || [],
      ),
    ),
  ];
  const timing = matches(
    /\b(?:ASAP|soon|urgent(?:ly)?|quickly|as soon as possible|next week)\b/gi,
  );
  const launch = site || app;
  add(
    launch ? "Launch date" : "Deadline",
    dates.length ? dates : timing,
    dates.length === 1
      ? ""
      : launch
        ? "When should the " + (site ? "site" : "app") + " launch?"
        : "What is the delivery deadline?",
    dates.length > 1
      ? "Multiple dates appear. Confirm which one applies."
      : "A specific date helps set the schedule.",
  );
  const scope = definite.find((s) =>
    /^(?:pages|screens|metrics|deliverables)\s*[:–-]\s*\w/i.test(s.trim()),
  );
  if (scope) add("Scope", [clean(scope)]);
  else
    add(
      site ? "Pages" : app ? "Screens" : dashboard ? "Metrics" : "Scope",
      [],
      site
        ? "Which pages are needed at launch?"
        : app
          ? "Which screens and actions are essential for the first release?"
          : dashboard
            ? "Which metrics and data sources should the dashboard use?"
            : "Which deliverables and formats are required?",
      "The scope determines the amount of work.",
    );
  const approval = definite.find((s) =>
    /\bwill (?:approve|sign off)|approval criteria:\s*\w/i.test(s),
  );
  if (approval) add("Approval", [clean(approval)]);
  else
    add(
      "Approval",
      [],
      "Who will approve the work, and what will they check?",
      "Agree on what counts as finished.",
    );
  for (const s of sentences) {
    const phrase = clean(s);
    if (!phrase) continue;
    if (cautious.test(s))
      add(
        "Scope check",
        [phrase],
        "What, if anything, should be included now from “" + phrase + "”?",
        "This wording may describe a possibility or exclusion.",
      );
    else if (!items.some((i) => i.sources.some((q) => s.includes(q))))
      add(
        "Detail",
        [phrase],
        "How should we interpret “" + phrase + "”?",
        "Review this detail before including it.",
      );
  }
  for (const phrase of matches(
    /\b(?:simple|modern|user[- ]friendly|fast|nice|clean|professional|easy to use|(?:online )?payments?|notifications?|real[- ]time|integrations?)\b/gi,
  )) {
    if (!definite.some((s) => s.includes(phrase))) continue;
    add(
      "Requirement",
      [phrase],
      "What would “" + phrase + "” need to include?",
      "The wording leaves room for different interpretations.",
    );
  }
  // Ask about functionality before sign-off, keeping insertion order within a priority.
  function priority(item: Item) {
    if (!item.question) return 0;
    if (
      item.label === "Project" ||
      item.label === "Booking" ||
      item.sources.length > 1
    )
      return 1;
    if (item.label === "Requirement") return 2;
    if (["Detail", "Scope check"].includes(item.label)) return 4;
    return 3;
  }
  return items.sort((a, b) => priority(a) - priority(b));
}
export function accept(items: Item[], index: number, reply: string) {
  if (!reply.trim()) return items;
  return items.map((item, i) =>
    i === index
      ? { ...item, reply, brief: reply, task: reply, question: "" }
      : item,
  );
}
