// These rules describe the wording of a commitment, independent of the deliverable.
export const directive =
  /^(?:please\s+)?(?:(?:(?:we|i) )?(?:need|want|require|would like)|(?:we|i)['’]d like|(?:(?:we|i)(?:['’]re|['’]m| are| am) )?looking for|build|create|design|make|develop|deliver|produce|prepare|organize|organise|plan|write|edit|translate|print|arrange|install|provide|supply|fabricate|record|conduct|assemble|repair|restore|coordinate|run|host|set up)\s+\S/i;
export const exclusion =
  /\b(?:exclude[ds]?|excluding|out of scope|without|omit|never|not|no|mustn['’]t|don['’]t|won['’]t|isn['’]t|cannot|can['’]t|avoid)\b/i;
export const tentative =
  /\b(?:could|might|may(?! \d)|if|unless|possibly|perhaps|consider(?:ing)?|would consider|optional(?:ly)?|maybe|later|future|eventually|subject to|unsure|uncertain|not sure|pending|potentially|probably|ideally|tentative(?:ly)?|tbd|tbc|depends on|depending on|phase (?:two|2) idea|post[- ]launch|someday|would be nice|nice to have|thinking about|hope to|to be decided|to be confirmed|undecided|unconfirmed|not decided)\b|\?/i;
export const constraint =
  /^(?:budget|cost limit|capacity|maximum|minimum|limit|duration|format|quantity|size|dimensions|language|location|venue|audience|users|roles)\s*(?::|is\b|of\b|=|[£€$₹\d])|\b(?:at most|at least|up to \d|capped at|must (?:be|use|fit|stay|remain|support)|cannot exceed|limited to|under [£€$₹\d]|exactly \d)\b/i;
export const commitment =
  /^(?:we|i|our [\w -]+|the [\w -]+|[\w'-]+)(?:['’]ll| will| shall| (?:is|are) responsible for)\s+\S/i;
export const instruction =
  /^(?:include|add|use|ensure|keep|allow|enable|require|send|submit|collect|bring|deliver|finish|schedule|arrange|coordinate|provide|supply|prepare|install|remove|produce|translate|print|write|edit|record|organize|set up|pack|ship)\s+\S/i;

// Compare only like-for-like declarations. Withhold both sides before extraction.
export function disagreements(lines: string[]) {
  const groups = new Map<string, Map<string, string[]>>();
  const indexed = new Map(
    lines.map((line) => [line.replace(/^please /i, "").toLowerCase(), line]),
  );
  const opposite = new Map<string, string[]>();
  for (const line of lines) {
    if (tentative.test(line)) continue;
    const negative = line
      .replace(/^please /i, "")
      .replace(/^(?:do not|don['’]t|never) /i, "")
      .replace(/\b(must|shall|should|will) not /i, "$1 ");
    const positive = indexed.get(negative.toLowerCase());
    if (positive && positive !== line && !tentative.test(positive)) {
      opposite.set(negative.toLowerCase(), [positive, line]);
    }
    const field = line.match(
      /^([\p{L}][\p{L} -]{0,35})\s*(?:[:=]| must be | shall be | is set to )\s*(.+)$/u,
    );
    const polarity = line.match(
      /^(?:please )?(?:(?:we|you) (?:must |should )?)?(include|add|exclude|omit|do not include|don't include|no) (?:the )?(.+)$/i,
    );
    if (!field && !polarity) continue;
    const name = (field?.[1] ?? polarity![2]).trim().toLowerCase();
    if (
      /^(?:features?|requirements?|scope|deliverables|notes?|pages|screens|metrics)$/.test(
        name,
      )
    )
      continue;
    const value = field
      ? field[2].toLowerCase()
      : /^(include|add)$/i.test(polarity![1])
        ? "include"
        : "exclude";
    const values = groups.get(name) ?? new Map<string, string[]>();
    values.set(value, [...(values.get(value) ?? []), line]);
    groups.set(name, values);
  }
  const conflicts = [...groups.entries()]
    .filter(([, values]) => values.size > 1)
    .map(([name, values]) => ({ name, sources: [...values.values()].flat() }));
  for (const [name, sources] of opposite) {
    if (!conflicts.some((c) => c.sources.includes(sources[0])))
      conflicts.push({ name, sources });
  }
  return conflicts;
}

// Account for evidence within a clause, rather than ignoring the entire clause
// whenever a single word matches. The review card quotes the untouched clause.
export function hasRemainder(phrase: string, sources: string[]) {
  const matches = sources
    .filter((q) => q && phrase.includes(q))
    .sort((a, b) => b.length - a.length);
  if (!matches.length) return true;
  let rest = phrase;
  for (const quote of matches) rest = rest.replaceAll(quote, " ");
  if (
    /^everything\s+(?:(?:must|should|will) be|is) ready\s+by\b/i.test(phrase)
  ) {
    rest = rest.replace(/^everything\b/i, " ");
  }
  return !!rest
    .replace(/\b(?:where|so|lets?)\s+[\w-]+\s*(?:can|must|should)?\b/gi, " ")
    .replace(
      /\b(?:we|i|it|this|that|something|the|a|an|our|to|is|be|for|from|in|at|on|with|and|or|by|before|ideally|preferably|where|which|can|should|must|lets?|make|look|feel|need|want|please|build|create|design|develop|launch|deadline|due|ready|public|deliver|go live)\b/gi,
      " ",
    )
    .match(/[\p{L}\p{N}]/u);
}
