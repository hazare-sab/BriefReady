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
| "We'll send the photos" | Confirmed | list it as the client's job |
| "online booking" | Unclear | ask how booking should work |
| "ASAP" | Unclear | ask for a launch date |
| nothing about pages or approval | Missing | ask, and mark both "To be confirmed" |

Every confirmed or unclear item quotes the client's own words. Booking is the example we use most, but you can also paste requests for other work, such as an app or a workshop.

## Try it in a minute

Open the [live site](https://briefready-nm18.onrender.com) and choose **Start the guided demo**. It has four steps and doesn't need an account. The site is on a free plan, so the first visit can take a minute to load.

Then try your own message:

1. Paste it in, or choose **Use sample**.
2. Tick **Read this message with AI** if you want AI to read it. Leave it unticked and the message stays on your device.
3. Choose **Create draft**, then check the items under **Review**. With AI, approve, edit or reject each suggestion.
4. Under **Questions**, copy the list or choose **Draft client email**. You send it yourself.
5. When the client answers, paste the reply under its question. Check the change and accept it.
6. Copy the finished **Brief** and **Checklist**.

## What a plain summary misses

**Which question to ask first.** An open booking question goes near the top, next to what each possible answer would mean for the work. Only contradictions come before it.

**Quotes that conflict.** If the client says "call to confirm" and "confirm instantly", you get one question with both quotes. Neither goes into the brief.

**What a reply changes.** Accepting a reply updates that one line, and you see it before and after. If the client picks a form but doesn't say who receives it, BriefReady adds that question.

The home page has a button for each.

## How it works

There are two ways to read a message. Both lead to the same brief, checklist and questions.

- **Built-in rules** run in your browser. They need no key and send the message nowhere.
- **AI** is optional. The message goes through our server to Google's Gemini API, or to OpenAI if that's the key you set.

We don't take the AI's answer on trust. For each point it says the client agreed to, the server finds the quote in the message and reads the whole sentence around it. The point becomes a question instead of a suggestion if:

- the quote isn't in the message
- it adds a number, date or word the client didn't write
- the sentence says something like "may", "later" or "not"
- the wording could mean different amounts of work, such as "online booking"

The rules also add conflicts and key questions that the AI missed. Nothing the AI suggests enters the brief until you approve it. If the AI fails, you can carry on with the rules or pick quotes by hand.

The [Round 2 notes](./docs/round-2.md#how-its-built) have a diagram and the reasons behind these choices.

## Run it yourself

You need Node.js 22.13 or later.

```sh
git clone https://github.com/hazare-sab/BriefReady.git
cd BriefReady
npm ci
npm run dev
```

Open the address shown in the terminal. Everything except AI reading works straight away.

To turn on AI, copy `.env.example` to `.env`, add a [free Gemini key](https://aistudio.google.com/apikey) and restart. On Gemini's free plan, Google may use the text and people may review it, so stick to made-up requests.

| Setting | What it does |
|---|---|
| `GEMINI_API_KEY` | Turns on AI with Gemini. Used first if both keys are set. |
| `OPENAI_API_KEY` | Turns on AI with OpenAI. We haven't tested this with a live key. |
| `GEMINI_PAID` | Set to `true` only if your Gemini key has billing. It changes the privacy note visitors see. |
| `AI_MODEL` | Uses one model of your choice, with no backups. |
| `AI_DAILY_LIMIT` | The most AI requests per day, across all visitors. The default is 200. |

| Command | What it does |
|---|---|
| `npm test` | Runs all the tests. No key needed. |
| `npm run eval` | Runs the 12 test requests on the real AI model. Uses at least 12 API calls. |
| `npm run build` and `npm start` | Builds the site and runs it as it runs in production. |

To deploy, create a Blueprint on Render from [render.yaml](./render.yaml) and enter your `GEMINI_API_KEY` when asked.

## Find your way around the code

The site is React and Tailwind CSS. The server is Fastify, and serves both the site and the API. There's no database.

| File | What's in it |
|---|---|
| [main.tsx](./main.tsx) | The request box, draft screens and guided demo |
| [landing.tsx](./landing.tsx) | The rest of the home page, and the Tests page |
| [analysis.ts](./analysis.ts), [evidence.ts](./evidence.ts) | The built-in rules, and what happens when you accept a reply |
| [server.ts](./server.ts) | The API, its limits and error messages |
| [extract.ts](./extract.ts), [provider.ts](./provider.ts) | The AI prompt and answer format, and the choice of AI service |
| [verify.ts](./verify.ts) | The checks on the AI's answer |
| [email.ts](./email.ts) | The client email draft |
| [cases.ts](./cases.ts), [eval.ts](./eval.ts) | The 12 test requests, and the script that runs them on the real AI |

The automated tests are in the `.mjs` files.

## Good to know

- Nothing is saved. Refreshing the page clears your draft, so copy it first.
- BriefReady only understands English.
- A message can be up to 6,000 characters.
- Both the rules and the AI can misread a message. Check the quotes before you rely on the brief.
- We haven't tested it with real freelancers yet, so we don't claim that it saves time.

## More

- [Round 2 notes](./docs/round-2.md): how it's built, what we used, progress against our plan, testing, limits and who did what
- [User testing](./docs/user-testing.md): the test script and results sheet

Built for the Code of Duty Hackathon by Hazare Sab and Akash DD. We used AI coding tools, Codex and Claude Code, and [say where](./docs/round-2.md#ai-tools-we-used).
