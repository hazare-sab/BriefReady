import {
  commitment,
  constraint,
  directive,
  disagreements,
  exclusion,
  hasRemainder,
  instruction,
  tentative,
} from "./evidence.ts";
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
  review?: boolean;
  conflictQuotes?: string[];
  missingPrompt?: string;
  // An AI suggestion waiting for the freelancer. It is not a confirmed fact,
  // so brief and task stay pending until it is approved.
  proposed?: string;
};
// Extract spans directly from the input. Never reconstruct an implied verb or object.
export const vague =
  /\b(?:simple|modern|user[- ]friendly|fast|nice|clean|professional|easy to use|real[- ]time)\b/gi;
const ordering =
  /\b(?:place|submit|take|accept|receive)\b[^,.;!?]*\borders?\b|\b(?:order (?!history|status|tracking|management|form|process)\w+|online ordering|ordering system|order form|online orders)\b/i;
const action =
  /^(?:see|show|view|browse|place|order|track|export|import|download|upload|filter|sort|search|share|save|sign|log|register|create|edit|manage|delete|send|receive|compare|display|add|pay|accept|submit|book|schedule|cancel|request|generate|print|invite|update|select|choose|sync|monitor|set|scan|purchase|buy|sell|collect|support|allow|include|integrate|list|read|write|access|join|watch|listen|rate|review|follow|post|message|chat|record|attach|customize)\b/i;
const orderDetail =
  /\b(?:check[ -]?out|pick[ -]?up|delivery|shipping|pay(?:ment)?s?|paid|cash on collection|collection only|form submission|request form|order form)\b/i;

// Asking for booking alone does not say how a booking works.
const bareBooking =
  /^(?:(?:have|has|include|offer|support|add|need|provide) )?(?:an? )?(?:(?:online|appointment) )?(?:booking|reservation)s?(?: (?:system|feature|option))?$/i;

function extractFeatures(sentence: string, title?: string) {
  const raw = sentence.trim().replace(/[.!?]$/, "");
  const tail =
    title && raw.includes(title)
      ? raw
          .slice(raw.indexOf(title) + title.length)
          .trim()
          .replace(/^,\s*/, "")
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
    if (bareBooking.test(span)) continue;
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

const responsibility =
  /^(?:we|i|(?:our|the|client['’]s) [\w -]{1,40}|client)(?:['’]ll| will| shall| agree to| is responsible for)? (?:sends?|suppl(?:y|ies)|provides?|shares?|delivers?|prepares?|writes?|submits?|uploads?|furnishes?|hand(?:s)? over|providing|supplying)\b/i;
const roleRequirement =
  /^([\w'-]+(?: [\w'-]+){0,3}) (?:must|should|shall|can|needs?|requires?|will be able to)\s+/i;
export const datePattern =
  /\b(?:\d{4}-\d\d-\d\d|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2}(?:,? \d{4})?|\d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*(?: \d{4})?)\b/gi;
const phasePattern =
  /\b(?:(?:project )?kick[- ]?off|pilot|alpha|beta|prototype|mockups?|demo|first draft|draft|review|testing|(?:final )?handoff|phase \w+|(?:public |final |soft |internal )?(?:launch|rollout|release|delivery)|go live|deadline|due|deliver|finish|ready)\b/i;
const clean = (s: string) => s.trim().replace(/[.!?]$/, "");

// Keep the original wording, including the subject of passive instructions.
const manualConfirmation =
  /\b(?:(?:call|phone|ring)(?:s|ing)?\b[^,;.!?]{0,50}?\bconfirm(?:ation|ed)?|confirm(?:ation|ed|s)?\b[^,;.!?]{0,50}?\b(?:by|via|over|with) (?:a |the )?(?:phone|call|telephone)|(?:phone|telephone|manual|staff) (?:(?:booking|reservation|appointment) )?(?:confirmation|approval|review)|manually (?:confirm|approve)|(?:confirm(?:ed)?|approv(?:ed|al))\b[^,;.!?]{0,35}\b(?:manually|by (?:a |our )?(?:staff|person|human|agent))|(?:staff|agent|human) (?:must |will |should )?(?:approve|confirm))\b/i;
const instantConfirmation =
  /\b(?:(?:instant(?:ly)?|immediate(?:ly)?|automatic(?:ally)?|auto[- ]?)\s*(?:(?:booking|reservation|appointment) )?(?:confirm(?:ation|ed|s)?|approv(?:e|ed|al))|(?:confirm(?:ed|ation|s)?|approv(?:e|ed|al))(?:\s+(?:all|each|every|the|a|new|bookings?|appointments?|reservations?)){0,4}\s+(?:instantly|immediately|automatically))\b/i;
function instructions(line: string) {
  return clean(line)
    .split(/\s+(?:and|or|yet|while|whereas|however)\s+|,\s*/i)
    .map((part) => part.trim());
}
function confirmationMethods(lines: string[]) {
  const manual = new Set<string>(),
    instant = new Set<string>();
  for (const line of lines) {
    for (const quote of instructions(line)) {
      if (
        /\b(?:orders?|payments?|emails?|addresses?)\b/i.test(quote) &&
        !/\b(?:bookings?|reservations?|appointments?)\b/i.test(quote)
      )
        continue;
      if (instantConfirmation.test(quote)) instant.add(quote);
      else if (manualConfirmation.test(quote)) manual.add(quote);
    }
  }
  return {
    quotes: [...new Set([...manual, ...instant])],
    conflict: manual.size > 0 && instant.size > 0,
  };
}

// Strip only standalone courtesies or punctuation-delimited greetings.
// The original message remains unchanged for source highlighting.
const courtesy =
  /^(?:(?:hi|hello|hey)(?: there| team| everyone)?|good (?:morning|afternoon|evening)|(?:thanks|thank you)(?: a lot| in advance| so much| again| very much| for your time| for your help)?|many thanks|much appreciated|hope you(?: are|[’']re) (?:doing )?well|have a (?:good|great|nice) day|sincerely|take care|(?:best |kind )?regards|cheers|best wishes)(?=\s*[,!:.-]|$)\s*[,!:.-]?\s*/i;
function stripCourtesy(s: string) {
  let text = s.trim();
  while (courtesy.test(text)) text = text.replace(courtesy, "").trim();
  return text.replace(/,\s*(?:thanks|thank you|cheers)[,.!]?$/i, "").trim();
}
const timingCue =
  /\b(?:before|by|ideally|preferably|on|on or before|no later than)\b/i;

// Only strip a timing suffix adjacent to a date. Keep quoted work intact,
// including quantities, durations and responsibility statements.
function withoutTiming(line: string) {
  const s = clean(line);
  const date = s.search(datePattern);
  if (date < 0) return s;
  const prefix = s.slice(0, date);
  const cue = prefix.match(
    /\b(?:(?:must be |should be |to be |is )?(?:ready|due|finished|completed|delivered|launch(?:ing)?|released?|go live|deadline)\s*[:–-]?\s*(?:(?:is )?(?:on|by|before)\s+)?|before\s+|by\s+|on\s+|on or before\s+|no later than\s+)$/i,
  );
  if (!cue) {
    // A dated milestone is already handled by milestones(). Never turn it into a feature.
    if (date === 0 || phasePattern.test(prefix)) return "";
    return s;
  }
  const rest = prefix
    .slice(0, cue.index)
    .replace(/[,\s…–—]+$/, "")
    .replace(/\s+and$/i, "");
  return /^(?:(?:we|i) (?:need|want|require) (?:it|this|that|the project)|it|this|everything|the project|it['’]s)?$/i.test(
    rest,
  )
    ? ""
    : rest;
}

// Split only when the next clause introduces a new decision, actor or phase.
// Keep an optional list under its qualifier, and never split the comma in a date.
function clauses(text: string) {
  return (text.match(/(?:[^.!?;…\n]|\.(?=\d))+[.!?]?/g) ?? [])
    .map((s) => s.trim().replace(/^[-•*]\s+/, ""))
    .map((s) => {
      // “Can you build a website?” is a polite request, not an open question.
      const request = stripCourtesy(s).replace(
        /^(?:can|could|would|will) you (?:please )?/i,
        "",
      );
      return s.endsWith("?") &&
        request !== stripCourtesy(s) &&
        directive.test(request)
        ? request.replace(/\?+$/, "")
        : s;
    })
    .flatMap((s) =>
      !s.endsWith("?") && (s.match(datePattern)?.length ?? 0) < 2
        ? s.split(/,\s*(?=ideally\b|preferably\b)/i)
        : [s],
    )
    .flatMap((s) =>
      s.endsWith("?")
        ? [s]
        : s.split(
            /,?\s+(?=without\b|excluding\b)|(?:,\s*|\s+and\s+)(?=(?:do not|don['’]t|exclude|omit|no |optional|if |unless |subject to|maybe |possibly |we['’]ll |our team will )\b)/i,
          ),
    )
    .flatMap((sentence) =>
      sentence.endsWith("?")
        ? [sentence]
        : sentence.split(
            /\s*,?\s+but\s+|(?:,\s*(?:and\s+)?|\s+and\s+)(?=(?:(?:we|they|i|our team)\s+)?(?:may(?! \d)|might|could|possibly|maybe|later|eventually|optionally|perhaps|will send|will provide)\b)/i,
          ),
    )
    .flatMap((s) => {
      if (isOpen(s)) return [s.trim()];
      return s
        .split(
          /(?:,\s*(?:and\s+)?|\s+(?:and|then)\s+)(?=(?:(?:public|soft|internal|final) )?(?:pilot|alpha|beta|launch|release|rollout|handoff|phase \w+|go live|deadline)\b|(?:our |the )?[\w'-]+ (?:must|needs?|shall|provides?|supplies|will (?:send|share|supply|provide))\b)/i,
        )
        .map((part) => part.trim());
    })
    .map(stripCourtesy)
    .filter(Boolean);
}
const deferredDecision =
  /\b(?:let me|let us|(?:i|we)(?:['’]ll| will| need to| have to| must)|need to) (?:first )?(?:check(?! availability| the calendar| each booking)|ask|discuss|consult|find out|think|decide|get back|circle back|follow up)\b|^(?:maybe|perhaps|possibly|later|pending|not yet|will confirm|will check|we['’]ll see)\b/i;

export function isOpen(s: string) {
  // Ignore month names inside dates when testing modality ("15 May" vs "may add").
  // A tentative verb elsewhere in the sentence still applies.
  const dates = s.match(datePattern) ?? [];
  const wording = s
    .replace(datePattern, "DATE")
    .replace(/\bno later than\s+DATE/gi, "by DATE");
  const candidate =
    dates.length > 1
      ? wording.replace(/\b(?:ideally|preferably)\b/gi, "")
      : wording;
  return (
    (/\bor\b/i.test(candidate) &&
      !/\bon or before\b/i.test(candidate) &&
      !confirmationMethods([candidate]).conflict &&
      dates.length < 2) ||
    tentative.test(candidate) ||
    deferredDecision.test(candidate) ||
    /\b(?:aiming for|aim to|hoping to|likely|hopefully|preferably|i think|we think|estimated|provisional|provisionally|would prefer|we expect to)\b/i.test(
      candidate,
    ) ||
    exclusion.test(candidate) ||
    /\b(?:already|unknown|would you|can you|should we|can we|do you|is it possible|are you able|have not)\b|n['’]t\b/i.test(
      candidate,
    )
  );
}

type Add = (
  label: string,
  sources: string[],
  question?: string,
  why?: string,
  conflictQuotes?: string[],
) => void;
// “I need it before Diwali” sets a deadline without giving a calendar date.
// “by” also introduces methods (“by email”), so it needs a name or a time word.
const eventDeadline =
  /^(?:(?:[Ww]e|[Ii]) )?(?:[Nn]eed|[Ww]ant|[Rr]equire) (?:it|this|that)(?: \w+){0,2}? (before [^,;.!?]+|by (?:[A-Z]|the end\b|end\b|next\b|tomorrow\b|tonight\b)[^,;.!?]*)/;

function milestones(lines: string[], launch: string, add: Add) {
  const groups = new Map<string, Map<string, string>>();
  const contexts = new Map<string, Set<string>>();
  const main = launch ? "Launch date" : "Deadline";
  for (const line of lines) {
    // Non-final events can be named by the client rather than our phase vocabulary.
    const named =
      !directive.test(line) && !roleRequirement.test(line)
        ? line.match(
            /^[\p{L}][\p{L} &'’-]{0,40}?(?= (?:by|on) (?:\d|[A-Za-z]+ \d))/u,
          )
        : null;
    const phase = line.match(phasePattern) ?? named;
    const dates = line.match(datePattern);
    if (!dates || responsibility.test(line)) continue;
    if (!phase && !timingCue.test(line) && dates.length < 2) continue;
    const name = phase?.[0] ?? "";
    const delivery =
      /^(?:public |final )?(?:launch|rollout|release|delivery|go live|deadline|due|deliver|finish|ready)$/i.test(
        name,
      );
    const key =
      !phase || delivery
        ? main
        : name[0].toUpperCase() + name.slice(1).toLowerCase();
    // A pilot at another location is a separate event, not a revised date.
    const location =
      phase &&
      line
        .slice((phase.index ?? 0) + name.length)
        .match(/^ (?:at|in|for) .+?(?= (?:on|by|from)\b| \d|$)/i)?.[0];
    const group = location ? key + location.toLowerCase() : key;
    const context = contexts.get(group) ?? new Set<string>();
    context.add(clean(line));
    contexts.set(group, context);
    const values = groups.get(group) ?? new Map<string, string>();
    for (const date of dates) {
      // Keep named milestones and locations in the quote, not just their dates.
      const quote =
        phase &&
        (key !== main || /^(?:public |final |ready|due|deadline)/i.test(name))
          ? clean(line).slice(phase.index)
          : date;
      values.set(date, quote);
    }
    groups.set(group, values);
  }
  for (const [key, values] of groups) {
    if (values.size === 1)
      add(key.split(/ (?:at|in|for) /)[0], [...values.values()]);
    else
      add(
        key,
        [...values.keys()],
        key === main
          ? "Which date is the actual deadline: " +
              [...values.keys()].join(" or ") +
              "?"
          : "Which date should we use for " +
              key.toLowerCase() +
              ": " +
              [...values.keys()].join(" or ") +
              "?",
        [...contexts.get(key)!].map((q) => "“" + q + "”").join(" / ") +
          ". These dates compete for the same milestone. An earlier deadline could reduce the time for review.",
        [...contexts.get(key)!],
      );
  }
  if (!groups.has(main)) {
    const event = lines
      .filter((s) => !s.match(datePattern))
      .map((s) => s.trim().match(eventDeadline)?.[1].trim())
      .find(Boolean);
    if (event) {
      add(
        main,
        [event],
        "You said “" + event + "”. What exact date should we plan for?",
        "A calendar date shows how much time there is for building and review.",
      );
      return;
    }
    const timing = [
      ...new Set(
        lines.flatMap(
          (s) =>
            s.match(
              /\b(?:ASAP|soon|urgent(?:ly)?|quickly|as soon as possible|next week)\b/gi,
            ) ?? [],
        ),
      ),
    ];
    add(
      main,
      timing,
      launch
        ? "When should the " + launch + " launch?"
        : "What is the delivery deadline?",
      "A tight deadline may require moving some features to a later release.",
    );
  }
}

export function analyze(text: string) {
  const items: Item[] = [];
  function add(
    label: string,
    sources: string[],
    question = "",
    why = "",
    conflictQuotes?: string[],
  ) {
    const value = question ? pending : sources[0];
    items.push({
      label,
      sources,
      question,
      why,
      brief: value,
      task: value,
      conflictQuotes,
      missingPrompt: sources.length ? undefined : question,
    });
  }
  const all = clauses(text);
  if (!all.length) return [];
  const conflicts = disagreements(
    all.filter((s) => !s.endsWith("?")).map(clean),
  );
  const withheld = new Set(conflicts.flatMap((c) => c.sources));
  for (const { name, sources } of conflicts)
    add(
      "Conflict",
      sources,
      "We found two different instructions about " +
        name +
        ". Which one is right: " +
        sources.map((q) => "“" + q + "”").join(" or ") +
        "?",
      "These instructions disagree. The choice changes the work to quote.",
      sources,
    );
  const sentences = all.filter((s) => !withheld.has(clean(s)));
  const definite = sentences.filter((s) => !isOpen(s));
  const methods = confirmationMethods(definite);
  const features = new Set<string>();
  // Keep unaffected spans verbatim rather than joining text around a disputed method.
  const disputed = new Set(methods.conflict ? methods.quotes : []);
  const featureLines = definite.flatMap((line) => {
    if (!disputed.size) return [line];
    const parts = instructions(line);
    return parts.some((part) => disputed.has(part))
      ? parts.filter((part) => !disputed.has(part))
      : [line];
  });
  // Identify the requested work before interpreting implementation details.
  // A directive supplies the evidence even when the object is unfamiliar.
  const candidates = featureLines
    .filter((s) => !responsibility.test(s))
    .map(withoutTiming)
    .filter(
      (s) =>
        directive.test(s) &&
        !/^(?:we|i) (?:need|want) (?:it|this|that)\b/i.test(s),
    );
  let title: string | undefined;
  const project =
    /\b(?:[\w-]+ ){0,4}(?:web\s?site|web app|mobile app|app(?:lication)?|dashboard|logo|brochure|video|poster|landing page|platform|newsletter|presentation|brand identity|report|store|portal)\b/i;
  for (const candidate of candidates) {
    const work = candidate
      .split(/,|\s+(?:where|with|including|and (?:we|our))\s+/i)[0]
      .trim();
    if (!directive.test(work)) continue;
    const object = work
      .replace(
        /^(?:please )?(?:(?:we|i) (?:need|want|require|would like)|(?:we|i)['’]d like|(?:(?:we|i)(?:['’]re|['’]m| are| am) )?looking for|\S+)\s+/i,
        "",
      )
      .replace(/^(?:an?|the|our) /i, "")
      .replace(
        /^(?:(?:simple|modern|fast|nice|clean|professional|user-friendly) )+/i,
        "",
      );
    const type = object.match(project);
    if (type && type.index === 0) {
      const context = object
        .slice(type[0].length)
        .match(
          /^ for [^,.;!?]+?(?= (?:with|that|where|which|including|by|so|and|to|launch)\b|[,.;!?]|$)/i,
        );
      title = type[0] + (context?.[0] ?? "");
    } else if (
      !work.match(vague) &&
      !work.match(datePattern) &&
      !/^\s*(?:it|this|that|something|anything|help|stuff|things|a project|a|an)$/i.test(
        object,
      )
    ) {
      title = work;
    }
    if (title) break;
  }
  if (title) add("Project", [title]);
  else {
    const unknown = definite.find(
      (s) =>
        !responsibility.test(s) &&
        !s.match(datePattern) &&
        !s.match(phasePattern) &&
        !methods.quotes.some((q) => s.includes(q)) &&
        !s.match(vague) &&
        !constraint.test(s) &&
        !instruction.test(s) &&
        (!roleRequirement.test(s) || directive.test(s)) &&
        !action.test(s),
    );
    add(
      "Project",
      unknown ? [clean(unknown)] : [],
      unknown
        ? "What should we deliver for “" +
            clean(unknown) +
            "”, and who will use it?"
        : "What should we deliver, and who will use it?",
      "The deliverable determines which skills, tools and design work the quote needs.",
    );
  }
  const typeName = title?.split(/ for /i)[0] ?? "";
  const site = /(?:web\s?site|landing page)$/i.test(typeName);
  const app = /\bapp(?:lication)?$/i.test(typeName);
  const dashboard = /dashboard$/i.test(typeName);
  for (const rest of featureLines) {
    const s = responsibility.test(rest) ? rest : withoutTiming(rest);
    if (!s) continue;
    if (responsibility.test(s)) {
      add("Client materials", [clean(s)]);
      continue;
    }
    const phrase = clean(s);
    if (
      phrase === title ||
      items.some((i) => i.label === "Project" && i.sources.includes(phrase))
    )
      continue;
    if (!directive.test(phrase) && /^(?:we|i) can\b/i.test(phrase)) continue;
    if (
      commitment.test(phrase) &&
      !/will (?:approve|sign off|be able to)/i.test(phrase)
    ) {
      add("Responsibility", [phrase]);
      continue;
    }
    if (
      constraint.test(phrase) &&
      (!title || !s.includes(title)) &&
      !s.match(datePattern) &&
      !s.match(vague)
    ) {
      add("Constraint", [phrase]);
      continue;
    }
    const role = s.match(roleRequirement);
    const direct =
      role &&
      !/^(it|we|i|this|the app|the site)$/i.test(role[1]) &&
      (!title || !s.includes(title));
    if (direct && !/\bor\b/i.test(phrase)) {
      // Keep coordinated verbs with a shared object together, e.g. “view and edit reports”.
      const parts = clean(s).split(
        /,\s*(?:and )?| and (?=(?:get|receive|send|track|export|download|manage|upload|view|create|share|filter|generate|pay|update|schedule|see)\s+)/i,
      );
      for (const part of parts)
        if (part.trim()) {
          features.add(part.trim());
          add("Feature (" + role[1] + ")", [part.trim()]);
        }
      continue;
    }
    const extracted = extractFeatures(s, title);
    if (
      !extracted.length &&
      !bareBooking.test(phrase) &&
      !eventDeadline.test(phrase) &&
      !phrase.match(vague) &&
      !phrase.match(phasePattern) &&
      (!title || !phrase.includes(title)) &&
      (instruction.test(phrase) || directive.test(phrase))
    ) {
      add("Work", [phrase]);
      features.add(phrase);
      continue;
    }
    for (const phrase of extracted) {
      if (!features.has(phrase)) add("Feature", [phrase]);
      features.add(phrase);
    }
  }
  const definiteMatches = (regex: RegExp) => [
    ...new Set(definite.flatMap((s) => s.match(regex) ?? [])),
  ];
  const booking = definiteMatches(
    /(?:online |appointment )?bookings?|reservations?/gi,
  );
  if (methods.conflict)
    add(
      "Booking",
      methods.quotes,
      "How should bookings be confirmed: " +
        methods.quotes.map((q) => "“" + q + "”").join(" or ") +
        "?",
      "Automatic confirmation needs availability checks. Manual confirmation needs a staff review step.",
      methods.quotes,
    );
  else if (
    [...features, title ?? ""].some((f) =>
      /\b(?:book|reserve|schedule appointments?|make (?:a )?booking|manage bookings?|booking system|booking (?:web |mobile )?app)\b/i.test(
        f,
      ),
    )
  ) {
    if (!methods.quotes.length)
      add(
        "Booking process",
        [],
        "How should availability be checked and a booking confirmed?",
        "Real-time confirmation needs availability checks. Manual approval needs a way for staff to respond.",
      );
  } else if (booking.length)
    add(
      "Booking",
      [booking[0]],
      "How should booking work? Should it collect a request, link to a system you already use, or reserve a slot right away?",
      "Live reservations require availability checks. A request form may only need a callback.",
    );
  const capabilities = [...features].join(" ");
  if (/\b(?:cancel|cancellation|cancellations)\b/i.test(capabilities))
    add(
      "Cancellation rules",
      [],
      "What cancellation limits and notifications should apply?",
      "A cutoff requires time checks and may need an override for staff.",
    );
  if (/\breminders?\b/i.test(capabilities))
    add(
      "Reminder delivery",
      [],
      "Which service should send reminders, and how should failed deliveries be handled?",
      "Provider setup and retries affect integration and testing work.",
    );
  if (
    /\b(?:block|close|disable|black out|exclude)\b.*\b(?:holidays?|dates?|days?|availability|time slots?|hours?)\b/i.test(
      capabilities,
    )
  )
    add(
      "Availability rules",
      [],
      "Who can block time, where do blocks apply, and what happens to existing bookings?",
      "Shared versus individual calendars change permission checks and conflict handling.",
    );
  milestones(definite, site ? "site" : app ? "app" : "", add);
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
  if ((site || app) && !features.size && !booking.length)
    add(
      "Features",
      [],
      site
        ? "What should visitors be able to do on the site?"
        : "What should people be able to do in the app?",
      "An information page and an interactive tool are very different jobs.",
    );
  if (
    site &&
    !items.some((i) => ["Client materials", "Responsibility"].includes(i.label))
  )
    add(
      "Content",
      [],
      "Who will provide the text and images?",
      "Writing and sourcing content can take as long as building the pages.",
    );
  const approval = definite.find((s) =>
    /\bwill (?:approve|sign off)|approval criteria:\s*\w/i.test(s),
  );
  if (approval) add("Approval", [clean(approval)]);
  else
    add(
      "Approval",
      [],
      "Who will approve the work, and what will they check before saying yes?",
      "Multiple reviewers can add revision rounds and extend delivery.",
    );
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
        "How should customers order? Through a request form, an online checkout, or another way?",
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
      phrase + " setup",
      [...features].some((f) => f.includes(phrase)) ? [] : [phrase],
      "What should trigger “" +
        phrase +
        "”, and which systems should be involved?",
      "Connecting an external service can require access, setup and failure handling.",
    );
  }
  const general = !site && !app && !dashboard;
  if (general && sentences.length) {
    const context = definite.join(" ");
    if (
      !/\b(?:for|audience|users?|roles?|attendees?|participants?)\b/i.test(
        context,
      )
    )
      add(
        "Audience",
        [],
        "Who will use or receive the work, and what do they need from it?",
        "Different audiences can require different versions or handoffs.",
      );
    if (
      !items.some((i) =>
        ["Client materials", "Responsibility"].includes(i.label),
      )
    )
      add(
        "Responsibilities",
        [],
        "Which inputs will you supply, and who handles each step?",
        "Missing inputs can delay the start or add work.",
      );
    if (!items.some((i) => i.label === "Constraint"))
      add(
        "Constraints",
        [],
        "Are there limits on cost, quantity, materials or format?",
        "Limits affect the available production methods.",
      );
    if (!/\b(?:process|steps|workflow|procedure)\b/i.test(context))
      add(
        "Process",
        [],
        "What steps or reviews must happen before delivery?",
        "Extra review stages may affect the schedule.",
      );
  }
  const evidence = items.flatMap((i) => i.sources);
  if (methods.conflict) evidence.push(...booking);
  // Only raise a catch-all after all targeted matchers have run.
  for (const s of sentences) {
    const phrase = clean(s);
    if (!phrase) continue;
    if (
      isOpen(s) &&
      /\b(?:later|future|eventually|post[- ]launch|someday)\b/i.test(s)
    )
      add(
        "Possible later phase",
        [phrase],
        "Should we keep “" + phrase + "” outside the initial scope?",
        "This is unconfirmed. Including it now could change the launch estimate.",
      );
    else if (isOpen(s) && exclusion.test(s) && !tentative.test(s))
      add(
        "Exclusion",
        [phrase],
        "What should stay outside the scope given “" + phrase + "”?",
        "This was not included as a deliverable.",
      );
    else if (isOpen(s))
      add(
        "Scope check",
        [phrase],
        "What, if anything, should be included now from “" + phrase + "”?",
        "This wording may describe a possibility or exclusion.",
      );
    else if (hasRemainder(phrase, evidence)) {
      add(
        "Detail",
        [phrase],
        "What outcome or acceptance check should we use for “" + phrase + "”?",
        "The rules could not interpret all of this wording. Check it before quoting.",
      );
      items[items.length - 1].review = true;
    }
  }
  // Ask about functionality before sign-off, keeping insertion order within a priority.
  function priority(item: Item) {
    if (!item.question) return 0;
    if (item.sources.length > 1) return 1;
    if (
      item.label === "Project" ||
      [
        "Booking",
        "Booking process",
        "Cancellation rules",
        "Reminder delivery",
        "Availability rules",
        "Features",
        "Order process",
        "Fulfilment",
        "Payment",
      ].includes(item.label)
    )
      return 2;
    if (
      item.review ||
      ["Requirement", "Scope", "Constraints"].includes(item.label)
    )
      return 3;
    if (["Detail", "Scope check", "Possible later phase"].includes(item.label))
      return 5;
    return 4;
  }
  return items.sort((a, b) => priority(a) - priority(b));
}
export function approve(items: Item[], index: number) {
  return items.map((item, i) =>
    i === index && item.proposed
      ? {
          ...item,
          brief: item.proposed,
          task: item.proposed,
          proposed: undefined,
        }
      : item,
  );
}
// Use the same guard at preview and commit so a deferred decision cannot close a question.
export function replyIssue(reply: string) {
  const text = stripCourtesy(reply)
    .replace(/[.!?]+$/, "")
    .trim();
  if (!text) return "Enter a client decision. This question is still open.";
  const uncertain =
    /\b(?:not (?:quite |really )?(?:sure|certain|decided|confirmed|ready)|unsure|undecided|unknown|tbd|tbc|to be (?:decided|confirmed|determined)|(?:do not|don['’]t) know|haven['’]t decided|no idea|no decision|can['’]t (?:say|confirm)|still deciding)\b/i;
  if (
    uncertain.test(text) ||
    /\b(?:maybe|perhaps|probably|possibly|might|likely|hopefully|tentatively|not yet|not decided|not final|not confirmed|not clear|i guess|i think|we think|we believe|still considering|need to decide|subject to|depends on|pending approval|to be discussed|will let you know|(?:i|we)['’]ll (?:let you know|confirm later|decide later|look into|verify with))\b/i.test(
      text,
    ) ||
    /\?\s*$/.test(reply) ||
    deferredDecision.test(text) ||
    /^(?:I |we )?(?:will )?(?:check with|ask my|let you know|still waiting|waiting for|awaiting|need more time|no answer|not decided|to be discussed)\b/i.test(
      text,
    )
  )
    return "The client hasn’t given a definite answer yet. This question stays open. Enter a confirmed decision to preview changes.";
  return "";
}
// Use the same proposal for the review screen and the two saved outputs.
// Keep the original client wording in item.reply, including spelling mistakes.
export function proposeReply(item: Item, reply: string) {
  if (item.label === "Approval") {
    const match = reply
      .trim()
      .match(
        /^([^,.;!?\n]{1,60}?)(?:\s+will\s+(?:approve|sign off))?\s*(?:[,.;]\s*|\s+and\s+)(?:they|he|she)(?:['’]ll| will)?\s+(?:check|verify|review|inspect)\s+([^.!?\n]+)\.?$/i,
      );
    if (match && !/\b(?:not|or|if|unless|won['’]t|might)\b/i.test(reply)) {
      const person = match[1].trim().replace(/\bmanagr\b/i, "manager");
      const criteria = match[2].trim();
      if (person && criteria) {
        const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1);
        const fields = [
          { name: "Approved by", value: capitalize(person) },
          { name: "Approval criteria", value: capitalize(criteria) },
        ];
        return {
          fields,
          text: fields.map((f) => f.name + ": " + f.value).join("\n"),
        };
      }
    }
  }
  return { fields: [{ name: item.label, value: reply }], text: reply };
}

// A form needs someone to receive it. Ask only when the reply does not say.
export function followUp(items: Item[], item: Item, reply: string) {
  if (
    !/\bbooking\b/i.test(item.label) ||
    !/\b(?:form|collect|submit)\b/i.test(reply) ||
    /\b(?:e-?mail(?:ed)? (?:it|them|us|to)|inbox|sent? (?:it |them )?to|goes? to|recipient)\b/i.test(
      reply,
    ) ||
    items.some((i) => i.label === "Form recipient")
  )
    return null;
  const question = "Who should receive the completed forms, and how?";
  return {
    label: "Form recipient",
    sources: [],
    question,
    why: "Email alerts and a shared calendar need different setup.",
    brief: pending,
    task: pending,
    missingPrompt: question,
  } satisfies Item;
}

export function accept(items: Item[], index: number, reply: string) {
  if (!items[index]?.question || replyIssue(reply)) return items;
  const { text } = proposeReply(items[index], reply);
  const next = followUp(items, items[index], reply);
  const updated = items.map((item, i) =>
    i === index
      ? { ...item, reply, brief: text, task: text, question: "" }
      : item,
  );
  return next ? [...updated, next] : updated;
}
