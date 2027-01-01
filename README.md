<p align="center">
  <img src="./public/brief.webp" width="260" alt="A tangled thread in a speech bubble straightens out into a checklist">
</p>

<h1 align="center">BriefReady</h1>

<p align="center">
  <strong>Turn a vague client message into a project brief you can quote from.</strong>
</p>

<p align="center">
  <a href="#try-it-in-a-minute">Try an example</a>
  &nbsp; · &nbsp; <a href="#under-the-hood">Under the hood</a>
</p>

## What does “online booking” actually mean?

> We need a bike repair shop website with online booking ASAP. We’ll send the photos.

A callback form and a live reservation calendar could both satisfy that message. They take very different amounts of work. BriefReady helps freelancers and small teams spot that difference **before agreeing on a price or deadline**.

| What the client said | How BriefReady reads it | What to do next |
|---|---|---|
| “bike repair shop website” | 🟢 Confirmed | Include the website in the brief. |
| “We’ll send the photos” | 🟢 Confirmed | Record who supplies the photos. |
| “online booking” | 🟠 Unclear | Ask whether customers request a slot or reserve it instantly. |
| “ASAP” | 🟠 Unclear | Ask for a launch date. |
| No page list or approval process | ⚪ Missing | Keep both marked **To be confirmed.** |

## How it works

```mermaid
flowchart TD
    A["Paste a client request"] --> B["Review the draft beside the original"]
    B --> C["Confirmed details"]
    B --> D["Open questions and conflicts"]
    C --> E["Edit the brief and checklist"]
    D --> F["Draft an email or copy questions"]
    F --> G["Preview a client reply"]
    G --> H{"Does it answer the question?"}
    H -->|Yes, accept| E
    H -->|No, keep open| D
    E --> I["Copy the brief or checklist"]

    classDef start fill:#ffdfc9,stroke:#da602f,color:#552711
    classDef confirmed fill:#e0f2e6,stroke:#47815c,color:#173e28
    classDef review fill:#fff3ce,stroke:#bd8a28,color:#543b10
    classDef work fill:#f5f5f0,stroke:#85877b,color:#252923
    class A,I start
    class C,E confirmed
    class D,H review
    class B,F,G work
```

## Try it in a minute

Choose **Start the guided demo** on the home page. It walks through the bike repair example in four steps and needs no API key. To do the same steps yourself:

1. Open BriefReady, choose **Use sample → Bike repair website** and click **Create draft**.
2. In **Review**, select **“online booking”** to highlight the exact words in the original message.
3. In **Questions**, edit and copy the questions to share with your client. They answer in your usual chat or email. For this example, choose **Paste client’s reply** under the booking question and use the answer below.

   > Collect a name, phone number and preferred date. We’ll call to confirm.

4. Choose **Review client’s reply**. Try **Reject** first, then repeat and **Update brief and checklist**. Compare the **Brief** and **Checklist** tabs.

| Decision | Before the reply | After acceptance |
|---|---|---|
| Booking | To be confirmed. | Collect a name, phone number and preferred date. We’ll call to confirm. |
| Photos | We’ll send the photos | We’ll send the photos |
| Launch date, pages and approval | Three open questions | Still open |

**One reply closes one question.** The other decisions stay visible when you copy the brief or checklist. If the client chooses a form, BriefReady adds one follow-up: who should receive it.

Open **Tests** in the header to run the 12 evaluation requests in your browser, once with the local rules and once with a simulated AI that commits to everything.

> [!TIP]
> Try the **Mobile app** or **Community workshop** sample next. Or paste a request from your own field and see which details need a second look.

## Read a request with AI

Local rules run in the browser by default. If the server has a Gemini or OpenAI API key, the start page also offers **Read this message with AI**. Nothing is sent until you tick it, and the page shows the provider and its retention terms first.

1. **Extract.** The model returns claims, unclear wording, conflicts and missing decisions. Zod checks the format.
2. **Check context.** The server finds each quote in the request. It holds a claim for review if the quote is missing, if the claim adds a number, date or word the client did not write, or if the full sentence is optional, conditional or negative.
3. **Check conflicts.** Competing dates or instructions become one question that quotes both.
4. **Ask the user.** Supported claims appear under **Suggested**. Approve, edit or reject each one. Only approved claims enter the brief and checklist.

If the call fails, your message stays in place. Try again, use the local rules or select quotes yourself. A failed call never creates an item.

## Draft a client email

In **Questions**, choose **Draft client email**. The email uses the current project for its subject and includes open questions beyond the first five shown. Conflicts keep the client’s original wording. Accepted answers drop out of the next draft.

Edit the subject and message, replace `[Your name]`, then choose an action.

| Action | What happens |
|---|---|
| **Copy email** | Copies the subject and body together. |
| **Open in email app** | Opens an encoded `mailto:` link with the recipient blank. Add the recipient and review the message in your email app. |

**BriefReady never sends email.** Closing the editor discards email-only edits. Reopening it generates a fresh message without changing the brief. If your mail app truncates a long message, use **Copy email** instead.

<details>
<summary><strong>What if the rules miss something?</strong></summary>

- **Needs review** preserves unfamiliar wording with a suggested question. Use **Review quote** to change the field, wording or status.
- **Add quote** lets you select a missed phrase from the original. A confirmed quote must match the request exactly.
- **Add question** records a decision the client never mentioned. Expand the question list to edit or copy all open items.
- **Mark unclear** reopens a detail that needs checking. Editing brief or checklist text alone leaves the question open.

</details>

<details>
<summary><strong>What happens with conflicts, dates and uncertain replies?</strong></summary>

| Example | Expected behavior |
|---|---|
| “Call to confirm every booking” and “Bookings must be confirmed instantly” | Ask which instruction applies and keep both methods out of confirmed scope. |
| “Pilot June 10” and “public launch July 1” | Keep the milestones separate. |
| “Ready by 15 May” | Recognize a deadline. |
| “We may add payments later” | Keep payments outside confirmed launch scope. |
| “Not sure yet, let me check” | Block acceptance and leave the question open. |

The English rules can miss complex clauses, conflicting instructions or hedged replies. They do not validate calendar dates or infer a missing year. Check each quote and split multi-topic replies before accepting them. The preview shows the original reply and the proposed update. For some approval replies, the rules separate the approver from the checks and may suggest a spelling correction. Other replies stay verbatim. Check the proposal before accepting it. Only the selected field changes in the brief and checklist.

</details>

## Run locally

Use **Node.js 22.13+** and **npm**. The project has been tested with Node.js 22.18.0.

```sh
npm ci
npm run dev
```

Open the local URL printed in the terminal. The site and its API share one server.

To turn on AI reading, copy `.env.example` to `.env`, add a `GEMINI_API_KEY` (free from https://aistudio.google.com/apikey) or an `OPENAI_API_KEY`, and restart. If both are set, Gemini is used. On Gemini’s free plan, Google may use submitted text to improve its products and reviewers may read it, so use fictional requests. The server starts with the fast `gemini-3.5-flash-lite` and moves to a backup Gemini model if it is overloaded. Set `GEMINI_PAID=true` only if billing is active for the key. To open the site to other devices on your network, run `HOST=0.0.0.0 npm run dev`.

| Command | Purpose |
|---|---|
| `npm test` | Run the analysis, evidence, API and simulated interface tests. No API key is needed. |
| `npm run eval` | Run the 12 evaluation requests against the live model. Makes 12 API calls. |
| `npm start` | Serve the built site and API in production mode. |
| `npm run build` | Type-check the project and build the static site in `dist/`. |

> [!IMPORTANT]
> Drafts live in browser memory. Copy your work before refreshing. No account or database is required, and the local rules need no API key. The server never logs or stores client messages.

## Under the hood

| File | Responsibility |
|---|---|
| [main.tsx](./main.tsx) | React and TypeScript workspace, editable fields, reply previews and copy controls |
| [analysis.ts](./analysis.ts) | Request analysis, milestone grouping, question priority and reply checks |
| [evidence.ts](./evidence.ts) | Commitment wording, exclusions, contradictions and unrecognized details |
| [email.ts](./email.ts) | Email composition, clipboard formatting and encoded mail links |
| [server.ts](./server.ts) | Fastify API, consent check, size and rate limits, static files |
| [extract.ts](./extract.ts) | Zod response format, prompt and AI call |
| [provider.ts](./provider.ts) | Chooses Gemini or OpenAI and its privacy notice |
| [verify.ts](./verify.ts) | Evidence, context and conflict checks on the model’s answer |
| [cases.ts](./cases.ts) | Draft answer key for the 12 evaluation requests |
| [landing.tsx](./landing.tsx) | Home page, booking impact and the live Tests page |
| [style.css](./style.css) | Tailwind theme, responsive layout and styling |
| [tests.mjs](./tests.mjs), [server.test.mjs](./server.test.mjs), [ai.test.mjs](./ai.test.mjs), [demo.test.mjs](./demo.test.mjs) | Regression tests, API tests and simulated user journeys |

Vite bundles the app and Fastify serves it. Lucide supplies the icons. The API tests use a stand-in model. Tests use Node, tsx and jsdom with a simulated clipboard. They do not verify visual layout or system clipboard permissions.

## Deploy to Render

Push the project to a Git repository, create a Render **Blueprint** from [render.yaml](./render.yaml) and enter `GEMINI_API_KEY` when asked. The endpoint is public, so `AI_DAILY_LIMIT` caps how many AI calls visitors can trigger each day. The count resets when the service restarts. If you use a paid key, set a spend limit with the provider too. Gemini’s terms allow only paid keys for sites offered to users in the EEA, Switzerland or the UK.

Codex and Claude assisted with implementation, illustration, documentation and automated tests.
