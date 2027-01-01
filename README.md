<p align="center">
  <img src="./public/brief.webp" width="240" alt="A tangled thread in a speech bubble straightens out into a checklist">
</p>

<h1 align="center">BriefReady</h1>

<p align="center">
  <strong>Know what you're building before you quote.</strong><br>
  <a href="https://briefready-nm18.onrender.com">Open the live site</a> · <a href="./docs/round-2.md">Round 2 notes for judges</a>
</p>

A client writes:

> We need a bike repair shop website with online booking ASAP. We'll send the photos.

Does "online booking" mean a form that someone answers by phone, or a live calendar? Those are very different jobs, and guessing wrong means unpaid work. BriefReady is for freelancers and small teams who want to spot that before they name a price.

Paste the message and you get a draft brief:

| The client said | BriefReady says | So you |
|---|---|---|
| "bike repair shop website" | Confirmed | put it in the brief |
| "online booking" | Unclear | ask how booking should work |
| "ASAP" | Unclear | ask for a date |
| nothing about pages or approval | Missing | ask, and mark both "To be confirmed" |

Every confirmed or unclear item links back to the client's exact words.

## Try it in a minute

Open the [live site](https://briefready-nm18.onrender.com) and choose **Start the guided demo**. It runs in four steps and doesn't need an account. The site is on a free plan, so the first visit can take a minute to load.

Then try your own message:

1. Paste it in, or choose **Use sample**.
2. Tick **Read this message with AI** if you want AI to read it. Leave it unticked and the message stays on your device.
3. Choose **Create draft**, then check the items under **Review**.
4. Copy the questions, or choose **Draft client email**. You send it yourself.
5. When the client answers, paste the reply under its question. Check the change and accept it.

## Three things it does that a summary doesn't

**It shows why a question matters.** Booking is asked first, next to what each possible answer would mean for the work.

**It catches contradictions.** If the client says "call to confirm" and "confirm instantly", you get one question with both quotes. Neither goes into the brief.

**It changes one thing at a time.** Accepting a reply updates that one line. You see it before and after.

The home page has a button for each.

## Run it yourself

You need Node.js 22.13 or later.

```sh
npm ci
npm run dev
```

Open the address shown in the terminal. Everything except AI reading works straight away.

To turn on AI, copy `.env.example` to `.env`, add a [free Gemini key](https://aistudio.google.com/apikey) and restart. An OpenAI key works too. On Gemini's free plan, Google may use the text and people may review it, so stick to made-up requests.

| Command | What it does |
|---|---|
| `npm test` | Runs all the tests. No key needed. |
| `npm run eval` | Runs the 12 test requests on the real AI model. Uses at least 12 API calls. |
| `npm run build` and `npm start` | Builds the site and runs it as it runs in production. |

To deploy, create a Blueprint on Render from [render.yaml](./render.yaml) and enter your `GEMINI_API_KEY` when asked.

## Good to know

- Nothing is saved. Refreshing the page clears your draft, so copy it first.
- BriefReady only understands English.
- Both the rules and the AI can misread a message. Check the quotes before you rely on the brief.

## More

- [Round 2 notes](./docs/round-2.md): how it's built, what we used, progress against our plan, testing, limits and who did what
- [User testing](./docs/user-testing.md): the test script and results sheet

Built for the Code of Duty Hackathon by Hazare Sab and Akash DD. We used AI coding tools, Codex and Claude Code, and [say where](./docs/round-2.md#ai-tools-we-used).
