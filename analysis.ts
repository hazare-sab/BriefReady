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
// Extract spans directly from the input. Never reconstruct an implied verb or object.
const vague =
  /\b(?:simple|modern|user[- ]friendly|fast|nice|clean|professional|easy to use|real[- ]time)\b/gi;
const ordering =
  /\b(?:place|submit|take|accept|receive)\b[^,.;!?]*\borders?\b|\b(?:order (?!history|status|tracking|management|form|process)\w+|online ordering|ordering system|order form|online orders)\b/i;
const action =
  /^(?:see|show|view|browse|place|order|track|export|import|download|upload|filter|sort|search|share|save|sign|log|register|create|edit|manage|delete|send|receive|compare|display|add|pay|accept|submit|book|schedule|cancel|request|generate|print|invite|update|select|choose|sync|monitor|set|scan|purchase|buy|sell|collect|support|allow|include|integrate|list|read|write|access|join|watch|listen|rate|review|follow|post|message|chat|record|attach|customize)\b/i;
const orderDetail =
  /\b(?:check[ -]?out|pick[ -]?up|delivery|shipping|pay(?:ment)?s?|paid|cash on collection|collection only|form submission|request form|order form)\b/i;

function extractFeatures(sentence: string, title?: string) {
  const raw = sentence.trim().replace(/[.!?]$/, "");
  const tail =
    title && raw.includes(title)
      ? raw.slice(raw.indexOf(title) + title.length).trim()
      : raw;
  // A capability marker introduces a list whose verbs share the same subject.
  const marker =
    /\b(?:(?:can|should be able to|must be able to|will be able to)|(?:allow|enable)s? [\w -]+? to|lets? [\w-]+|(?:that|which|it|users|customers|admins|visitors|staff|clients) (?:should|must|will|need to|want to)|(?:that|which|it) (?:shows|displays|includes|supports|has|offers)|(?:features?|requirements?)\s*:)\s+/i;
  const intro = tail.match(marker);
  const list = tail.match(
    /^(?:with|including|featuring|include|add|provide|support|we need|we want)\s+/i,
  );
  if (
    /^(?:we|i|client)(?:['’]ll| will| can)? (?:send|supply|provide|share)\b/i.test(
      tail,
    )
  )
    return [];
  const start = list ?? intro;
  if (!start && !action.test(tail) && !orderDetail.test(tail)) return [];
  const body = start ? tail.slice((start.index ?? 0) + start[0].length) : tail;

  const features: string[] = [];
  for (const part of body.split(/\s*,\s*(?:and\s+)?|\s+(?:and|&)\s+/i)) {
    if (/\bor\b/i.test(part)) continue;
    const span = part
      .trim()
      .replace(/^(?:(?:where|so|that) )?[\w-]+ can /i, "")
      .replace(/^(?:lets? [\w-]+ |(?:allows?|enables?) [\w-]+ to )/i, "")
      .replace(/^(?:(?:[\w-]+ )?(?:can|must|should) |to )/i, "")
      .replace(/\s+(?:ASAP|soon|urgently|by \w+ \d.*)$/i, "")
      .trim();
    if (
      !span ||
      /^(?:look|feel|be|seem|launch|go live|ready|finish|deliver)\b/i.test(span)
    )
      continue;
    if (/^(?:(?:online|appointment) )?(?:booking|reservation)s?$/i.test(span))
      continue;
    if (
      /^(?:call to confirm|confirm instantly|instant confirmation|automatically confirm)/i.test(
        span,
      )
    )
      continue;
    if (span.match(vague)?.some((word) => word === span)) continue;
    if (/^(?:ASAP|soon|urgently|next week|quickly)$/i.test(span)) continue;
    features.push(span);
  }
  return features;
}

export function analyze(text: string) {
  const items: Item[] = [];
  function add(label: string, sources: string[], question = "", why = "") {
    const value = question ? pending : sources[0];
    items.push({ label, sources, question, why, brief: value, task: value });
  }
  // Keep a qualified list together, but separate a new tentative clause.
  const sentences = (text.match(/[^.!?;\n]+[.!?]?/g) || []).flatMap((s) =>
    s.split(
      /\s*,?\s+but\s+|(?:,\s*|\s+and\s+)(?=(?:(?:we|they|i)\s+)?(?:may(?! \d)|might|could|possibly|maybe|later|eventually|optionally|perhaps|will send)\b)/i,
    ),
  );
  const cautious =
    /\b(might|may(?! \d)|later|possibly|maybe|could|optional|optionally|someday|in the future|eventually|considering|never|no|not|without|perhaps|if|existing|already|unsure|possibly|tentative|TBD|unknown|to be confirmed)\b|n['’]t\b|\?/i;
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
      "The deliverable determines which skills, tools and design work the quote needs.",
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

  const definiteMatches = (regex: RegExp) => [
    ...new Set(definite.flatMap((s) => s.match(regex) ?? [])),
  ];
  const methods = definiteMatches(
    /call to confirm|confirm instantly|instant confirmation|automatically confirm/gi,
  );
  const booking = definiteMatches(
    /(?:online |appointment )?bookings?|reservations?/gi,
  );
  if (
    methods.some((m) => /^call/i.test(m)) &&
    methods.some((m) => !/^call/i.test(m))
  )
    add(
      "Booking",
      methods,
      "Should bookings be confirmed by phone or instantly?",
      "Instant confirmation requires availability checks. Phone confirmation leaves that decision to staff.",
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
  const timing = definiteMatches(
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
      : "A tight deadline may require moving some features to a later release.",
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
      "Each additional page, screen or output can require separate design and testing.",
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
      "Multiple reviewers can add revision rounds and extend delivery.",
    );
  const features = new Set(
    definite.flatMap((s) => extractFeatures(s, titles[0])),
  );
  for (const phrase of features) {
    if (!items.some((i) => i.sources.includes(phrase)))
      add("Feature", [phrase]);
  }
  // An explicit exclusion also answers the corresponding implementation question.
  // It remains visible for review, never as a positive deliverable.
  const exclusions = sentences.filter((s) => /\b(?:no|without|not)\b/i.test(s));
  const requested = [...features, ...exclusions].join(" ");
  if ([...features].some((f) => ordering.test(f))) {
    if (
      !/\b(?:check[ -]?out|order form|request form|contact form|cart|via (?:a form|phone|email)|by phone|by email)\b/i.test(
        requested,
      )
    )
      add(
        "Order process",
        [],
        "How should customers submit an order — a request form, checkout, or another method?",
        "A checkout needs order validation and a confirmation flow. A request form can leave confirmation to staff.",
      );
    if (
      !/\b(?:pick[ -]?up|deliver(?:y|ed)?|shipping|collection|collect)\b/i.test(
        requested,
      )
    )
      add(
        "Fulfilment",
        [],
        "Should orders support pickup, delivery, or another arrangement?",
        "Delivery may require addresses and service-area checks. Pickup may need collection times.",
      );
    if (
      !/\b(?:pay(?:ments?)?|cash|paid|paying|stripe|paypal)\b/i.test(requested)
    )
      add(
        "Payment",
        [],
        "How, if at all, should customers pay when ordering?",
        "Taking online payments may require a payment provider and handling failed transactions.",
      );
  }
  for (const phrase of definiteMatches(vague)) {
    if (
      items.some(
        (i) =>
          i.question &&
          i.sources.some((q) => q.toLowerCase() === phrase.toLowerCase()),
      )
    )
      continue;
    add(
      "Requirement",
      [phrase],
      "What example or measurable result would define “" +
        phrase +
        "” for you?",
      "An agreed reference gives the team a concrete review target.",
    );
  }
  for (const phrase of definiteMatches(
    /\b(?:notifications?|integrations?)\b/gi,
  )) {
    add(
      "Requirement",
      [phrase],
      "What should trigger “" +
        phrase +
        "”, and which systems should be involved?",
      "Connecting an external service can require access, setup and failure handling.",
    );
  }
  // Only raise a catch-all after all targeted matchers have run.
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
    else if (
      !s.match(vague) &&
      !items.some((i) => i.sources.some((q) => s.includes(q)))
    )
      add(
        "Detail",
        [phrase],
        "How should we interpret “" + phrase + "”?",
        "Review this detail before including it.",
      );
  }
  // Ask about functionality before sign-off, keeping insertion order within a priority.
  function priority(item: Item) {
    if (!item.question) return 0;
    if (
      item.label === "Project" ||
      ["Booking", "Order process", "Fulfilment", "Payment"].includes(
        item.label,
      ) ||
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
