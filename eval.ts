// Runs the 12 cases against the live model. This makes at least 12 API calls.
import { cases, outcome } from "./cases.ts";
import { createExtractor, Extraction, ExtractionError } from "./extract.ts";
import { chooseProvider } from "./provider.ts";
import { verify } from "./verify.ts";

const provider = chooseProvider(process.env);
if (!provider) {
  console.error("Add GEMINI_API_KEY or OPENAI_API_KEY to .env first.");
  process.exit(1);
}
console.log(`Testing ${provider.models.join(", then ")}`);
const extract = createExtractor(provider);
const queue = [...cases.entries()];
let passed = 0;
let unanswered = 0;
// A few at a time keeps the run short without flooding a free key.
async function worker() {
  for (let next = queue.shift(); next; next = queue.shift()) {
    const [i, { group, text, check }] = next;
    const start = Date.now();
    try {
      const items = verify(text, Extraction.parse(await extract(text)));
      const problem = outcome(check, items);
      if (!problem) passed++;
      console.log(
        `${problem ? "FAIL" : "PASS"} ${i + 1} ${group} (${Date.now() - start} ms)`,
      );
      if (problem) {
        console.log(`  ${text}\n  ${problem}`);
        for (const item of items)
          console.log(
            `  ${item.proposed ? "suggested" : "open"} | ${item.label} | ${item.proposed ?? item.question} | ${item.why}`,
          );
      }
    } catch (error) {
      unanswered++;
      const reason =
        error instanceof ExtractionError ? error.reason : String(error);
      console.log(`NO ANSWER ${i + 1} ${group}: ${reason}`);
    }
  }
}
await Promise.all([worker(), worker(), worker()]);
console.log(
  `${passed} of ${cases.length} passed, ${unanswered} got no answer from the AI service.`,
);
process.exitCode = passed === cases.length ? 0 : 1;
