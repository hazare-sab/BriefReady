# BriefReady

[Live BriefReady demo](https://briefready-one-delta.vercel.app/)

The hosted version may differ from your checkout. To test the local rules, run the commands below.

Use Node 22.13+ and npm. Tested with Node 26.13.1.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Run `npm test` for the rules and DOM workflow tests. Run `npm run build` for type checking and a static production build.

## Judge walkthrough

1. Choose **Use sample** and select **Bike repair website**, then create a draft. Select “online booking” to highlight the exact words. Check the two confirmed facts, two ambiguities and two missing decisions.
2. In Questions, edit the approval question. Add a booking reply such as “Collect a name, phone number and preferred date. We’ll call to confirm.” Preview and reject it. Repeat and accept. Verify the other three questions and the photo commitment remain.
3. Edit and copy the brief and checklist separately. The other decisions remain “To be confirmed.” Checkboxes track completed confirmed items. Copy before refreshing or leaving.
4. Edit the request and try “Build a mobile app with notifications.” Look for screens, notification details, launch and approval. Try a sales dashboard, an empty request and “We may add online payments later.”

## Draft a client clarification email

1. Review the draft, edit the questions and accept any replies that resolve them. In **Questions**, select **Draft client email**.
2. BriefReady uses the current project brief for the subject and draws from the full list of open questions, including those beyond the first five. Conflicts include the original wording. If no questions remain, the editor shows an empty state.
3. Review the subject and message, remove any questions the rules missed answers to, and replace `[Your name]`. These edits affect only this email. Closing the editor discards them. Opening it again generates a fresh draft from the current project.
4. **Copy email** copies the subject and body together. **Open in email app** passes both to your device’s email handler through an encoded `mailto:` link with no recipient. Add the recipient and review the message there. If there is no configured handler or a long message is truncated, use **Copy email** instead.

**BriefReady drafts the message but never sends it.** You decide whether to send it from your email app.

## Reviewing unfamiliar work

Check the original message against the draft. **Needs review** keeps wording the rules could not fully interpret next to an editable question. Use **Review quote** to correct the field, wording or status. Select text in the original and choose **Add quote** for a missed detail. Only exact quotes can be saved as confirmed facts. Use **Add question** for a missing decision with no source. Questions shows the highest priorities first. Expand the list to edit or copy all open questions.

## What the rules check

- The analyzer uses English request verbs to find the work, including non-digital projects such as workshops, campaigns, services, documents and fabrication. Only verbatim source text goes into automatically confirmed fields. An unclear project description gets a clarification question.
- A repeated or incompatible instruction can affect the quote. The analyzer checks opposing actions, some incompatible field values and manual versus automatic booking confirmation. It puts detected conflicts first and keeps both options out of confirmed scope.
- The date rules distinguish a month in “15 May” from a possibility in “may add”. They group deadlines by milestone, keep pilots separate from public launches and ask about competing dates. The rules do not validate calendar dates or infer a missing year.
- Messages consisting only of recognized greetings or sign-offs stay in the input box. The app asks for project details before creating a draft.

## Implementation and limits

- The React and TypeScript interface in main.tsx holds one in-memory draft. Plain CSS handles responsive layout. Lucide supplies icons. Vite serves and bundles the app. No storage, analytics, accounts, external API, model, or dataset. No client messages are sent.
- The rules run locally in `analysis.ts` and `evidence.ts`. No model or secret key is required. Missing decisions have no source quote. The Questions tab shows the first five open items by default.
- Rules can miss embedded clauses, misclassify intent, or miss dates and conflicts. Check the evidence, flag a mistaken fact as unclear or select a missed quote to add it. Preview blocks common non-answers such as “Not sure yet” and leaves the question open. These rules can miss evasive wording or flag a valid answer. Check that the reply answers the question before accepting it. Acceptance copies the reply verbatim to the selected field in both outputs. Split multi-topic replies yourself. Editing output wording alone does not resolve questions.
- Tests use Node, tsx and jsdom with a simulated clipboard. They check the generated email text and link without opening a mail client. They do not verify OS clipboard permissions, visual layout or real user feedback.
- Codex assisted with implementation, illustration, documentation and automated tests.
