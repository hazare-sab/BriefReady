# Round 2 notes for judges

**Live site:** https://briefready-nm18.onrender.com (free hosting, so the first visit can take a minute)
**Fastest way in:** choose **Start the guided demo**. Then open **Tests** in the header.

## The core workflow

| The problem statement asks for | Where to see it |
|---|---|
| Accept one pasted request and show the original beside the review | Home page, then the left side of the draft |
| Extract deliverables, features, constraints, dates and responsibilities | **Review** tab |
| Label points Confirmed, Unclear or Missing, and cite the words | **Review** tab. Click a quote to highlight it. |
| Flag vague words such as "modern" and "ASAP" | Try "Build a modern website quickly" |
| An editable brief and checklist, with open items marked "To be confirmed" | **Brief** and **Checklist** tabs |
| A short, ordered list of questions to copy | **Questions** tab. It shows five first. |

With AI on, supported points start as **Suggested**. They become Confirmed when the user approves them.

## Our three improvements

| Improvement from our plan | What we built | How to check |
|---|---|---|
| Scope impact | Booking is asked first, with what each answer means for the work | Home page, **See the booking question** |
| Conflict detection | Two statements that disagree become one question with both quotes | Home page, **See a contradiction** |
| Updates after a reply | A preview, then only the chosen line changes | Home page, **See a reply come in** |

## How it's built

```mermaid
flowchart LR
    A["Client message"] --> B{"AI ticked?"}
    B -->|No| C["Rules in the browser"]
    B -->|Yes| D["Our server"]
    D --> E["Gemini"]
    E --> F["Check the format"]
    F --> G["Check quotes, context and conflicts"]
    G --> H["User approves, edits or rejects"]
    C --> I["Brief, checklist and questions"]
    H --> I
```

One Node.js service on Render serves the React site and the API. There's no database.

### Decisions we made, and why

**We don't trust the AI's answer.** A model can quote a real phrase and still get the meaning wrong. So [verify.ts](../verify.ts) looks for each quote in the message, then reads the whole sentence around it. A claim is held for review if the quote isn't there, if it adds a number or word the client didn't write, or if the sentence says something like "may", "later" or "never".

**The rules work without AI.** They run in the browser ([analysis.ts](../analysis.ts), [evidence.ts](../evidence.ts)). If the AI is down, the user can carry on with the rules or pick quotes by hand.

**The same rules check the AI.** If the AI misses a conflict, or forgets to ask about the launch date, pages, content or approval, the rules add the question.

**A busy model isn't the end.** During testing, one Gemini model took 30 seconds and another refused requests. The server now starts with a faster model and moves to a backup if needed.

**We save nothing.** Drafts stay in the browser's memory, so we don't have to store anyone's client messages.

## Progress against our Round 1 plan

| We planned | Status |
|---|---|
| React site and Fastify API in one service on Render | Done |
| AI extraction, with Zod checking the format | Done, with Gemini |
| Context and conflict checks | Done |
| Approve, edit or reject each suggestion | Done |
| Consent before sending, with the provider's terms shown | Done |
| Size and frequency limits, no message text in logs, key kept on the server | Done and tested |
| Manual fallback if the AI fails | Done |
| Tailwind | Done. It sits beside our own CSS. |
| 12 test requests, run until all pass | Done. Our two separate sets of labels are still to do, so the answer key is a draft. |
| Time six freelancers with and without BriefReady | Not done yet. We make no claim about time saved. |

## Testing

| Test | Result |
|---|---|
| Automated tests (`npm test`) | 87 of 87 pass |
| The 12 requests with our rules | 12 of 12 pass |
| The 12 requests with a pretend AI that says yes to everything | 12 of 12 are caught |
| The 12 requests with live Gemini 3.5 Flash-Lite (`npm run eval`) | 12 of 12 passed in the latest run, on 1 January 2027 |

Anyone can run rows two and three from **Tests** on the site. We wrote the 12 requests ourselves and fixed bugs they exposed, so they show the known cases work. They don't measure accuracy on new messages.

**Bugs our testing found and we fixed**

- "It should have online booking" was confirmed as a feature. It now raises a question.
- For "Build a modern website quickly", a correct AI answer was held back because the AI skipped a word in its quote. We now show the client's whole sentence.
- That same example didn't ask who provides the content or what the site should do. It now asks both.
- "Can you build…" and "Need an app…" weren't read as requests by the rules. Now they are.
- **Paste a request** only moved the cursor. We removed it, because the message box is just below.
- "I need it before Diwali" was ignored as a deadline. We now ask for the exact date.

**User testing:** not done with people yet. Claude Code walked through the same script in a browser and found two faults, which we fixed. The [script, empty results sheet and AI walkthrough](./user-testing.md) are in one place.

## What we used

| For | Service or library | Licence |
|---|---|---|
| AI model | Google Gemini API: `gemini-3.5-flash-lite`, with `gemini-3.1-flash-lite` and `gemini-3.8-flash` as backups | Google's terms |
| Optional AI model | OpenAI API: `gpt-6-luna`. Supported, but not tested with a live key. | OpenAI's terms |
| Hosting | Render | Free plan |
| Site | React, Vite, Tailwind CSS | MIT |
| Icons | Lucide | ISC |
| Fonts | DM Sans, Merriweather | OFL 1.1 |
| Server | Fastify and its static and rate-limit plugins, tsx | MIT |
| AI client | openai (also used to call Gemini) | Apache 2.0 |
| Format checks | Zod | MIT |
| Development | TypeScript (Apache 2.0), jsdom, Prettier | MIT |

We used no datasets and no site template. The three booking examples come from public Freelancer.com posts, named on the home page. All sample requests are made up.

## AI tools we used

- **Codex** helped with the rules, interface, illustration, documentation and tests in the earlier pull requests.
- **Claude Code** wrote much of pull request #12 and the Round 2 changes after it, under Akash's direction: the server, AI checks, guided demo, redesign, tests and documentation.

## Who did what

| | Role | Work |
|---|---|---|
| **Hazare Sab** | Product & Experience Lead | The first working version: the rules, review screens, client replies, conflict handling, email drafts, tests and documentation. [Pull requests #1 to #11](https://github.com/hazare-sab/BriefReady/pulls?q=is%3Apr+author%3Ahazare-sab). |
| **Akash DD** | Intelligence & Quality Lead | All the work from [pull request #12](https://github.com/hazare-sab/BriefReady/pull/12) onwards, on 1 January 2027: AI reading and its checks, the server, guided demo, Round 1 design on the site, the 12 test requests, Render setup, and the Round 2 fixes and documents. Built with Claude Code, as noted above. |

## Privacy and safety

- AI is off until the user ticks the box. The text beside it names the provider and says how the message may be used.
- We use Gemini's free plan. Google may use submitted text to improve its products, and people may review it. That's why we ask users to remove private details.
- Gemini's terms require a paid plan before we offer the site to users in the EEA, UK or Switzerland.
- BriefReady never contacts the client.

## Known limits

- English only.
- The rules can miss long or unusual sentences. The AI is better at these but can vary between runs.
- Dates aren't checked against a calendar, and a missing year isn't guessed.
- We've checked phone and desktop layouts in Chrome. We haven't tested with a screen reader.
- The daily AI limit resets when the server restarts.

## Next

1. Run the user tests and fix what people trip over.
2. Label the 12 requests separately, then add real requests that we haven't seen before.
3. Test with a keyboard only and with a screen reader.
