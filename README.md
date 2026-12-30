<p align="center">
  <img src="./public/plane.svg" width="172" alt="An orange paper plane following a looping path">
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

**One reply closes one question.** The other decisions stay visible when you copy the brief or checklist.

> [!TIP]
> Try the **Mobile app** or **Community workshop** sample next. Or paste a request from your own field and see which details need a second look.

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

Use **Node.js 22.13+** and **npm**. The project has been tested with Node.js 26.13.1.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite.

| Command | Purpose |
|---|---|
| `npm test` | Run the analysis, reply, email and simulated interface tests. |
| `npm run build` | Type-check the project and build the static site in `dist/`. |

> [!IMPORTANT]
> Drafts live in browser memory. Copy your work before refreshing. No account, database, model API or secret key is required.

## Under the hood

| File | Responsibility |
|---|---|
| [main.tsx](./main.tsx) | React and TypeScript workspace, editable fields, reply previews and copy controls |
| [analysis.ts](./analysis.ts) | Request analysis, milestone grouping, question priority and reply checks |
| [evidence.ts](./evidence.ts) | Commitment wording, exclusions, contradictions and unrecognized details |
| [email.ts](./email.ts) | Email composition, clipboard formatting and encoded mail links |
| [style.css](./style.css) | Responsive layout and styling |
| [tests.mjs](./tests.mjs) | Regression tests and simulated user journeys |

Vite serves and bundles the app. Lucide supplies the icons. The rules run in the browser without an AI service. Tests use Node, tsx and jsdom with a simulated clipboard. They do not verify visual layout or system clipboard permissions.

Codex assisted with implementation, illustration, documentation and automated tests.
