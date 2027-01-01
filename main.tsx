import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowLeft,
  Mail,
  X,
  Copy,
  Check,
  MessageSquareText,
  ListChecks,
  ClipboardCheck,
  FlaskConical,
  CircleHelp,
  Reply,
  Plus,
  Sparkles,
} from "lucide-react";
import {
  sample,
  analyze,
  accept,
  approve,
  followUp,
  replyIssue,
  proposeReply,
  pending,
  type Item,
} from "./analysis.ts";

import { BookingImpact, Hero, Story, Tests } from "./landing.tsx";
import type { Notice } from "./provider.ts";
import { draftEmail, copyText, mailto, type EmailDraft } from "./email.ts";

function CopyButton({
  value,
  label = "Copy",
}: {
  value: string;
  label?: string;
}) {
  const [status, set] = useState("Copy");
  return (
    <button
      className="soft"
      disabled={!value}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          set("Copied");
          setTimeout(() => set("Copy"), 1800);
        } catch {
          window.prompt("Select the text and copy it manually", value);
        }
      }}
    >
      {status === "Copy" ? <Copy /> : <Check />}
      <span aria-live="polite">{status === "Copy" ? label : status}</span>
    </button>
  );
}

function ClientEmail({ items }: { items: Item[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [email, setEmail] = useState<EmailDraft | null>(null);
  return (
    <>
      <button
        className="soft"
        onClick={() => {
          setEmail(draftEmail(items));
          dialog.current?.showModal();
        }}
      >
        <Mail />
        Draft client email
      </button>
      <dialog
        className="email"
        aria-labelledby="email-title"
        ref={dialog}
        onClose={() => setEmail(null)}
      >
        <div className="row">
          <h2 id="email-title">
            <Mail />
            Client email
          </h2>
          <button
            aria-label="Close email"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        {email ? (
          <>
            <p>
              Includes open questions from the full list. Edits here only change
              this email. Copy it or open it in your email app before closing.
            </p>
            <label>
              Subject
              <input
                type="text"
                value={email.subject}
                onChange={(e) =>
                  setEmail({ ...email, subject: e.target.value })
                }
              />
            </label>
            <label>
              Message
              <textarea
                rows={12}
                value={email.body}
                onChange={(e) => setEmail({ ...email, body: e.target.value })}
              />
            </label>
            <div className="row email-actions">
              <CopyButton
                key={copyText(email)}
                value={copyText(email)}
                label="Copy email"
              />
              <a className="primary" href={mailto(email)}>
                Open in email app <ArrowRight />
              </a>
            </div>
            <p>
              BriefReady never sends email. Add the recipient and review the
              draft in your email app.
            </p>
          </>
        ) : (
          <p role="status">
            No open questions to send. Add a question if you need more
            information from the client.
          </p>
        )}
      </dialog>
    </>
  );
}

const samples = [
  { label: "Bike repair website", request: sample },
  {
    label: "Mobile app",
    request:
      "Build a mobile app for runners. Users must log workouts and track progress. We may add social sharing later. Launch September 10.",
  },
  {
    label: "Community workshop",
    request:
      "Organize a two-day photography workshop for 20 volunteers. We’ll supply the cameras. Budget: $900. Everything must be ready by 15 May.",
  },
];

async function extractItems(text: string): Promise<Item[]> {
  let response: Response;
  try {
    response = await fetch("/api/extract", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, consent: true }),
    });
  } catch {
    throw new Error("Could not reach the BriefReady server.");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(body?.items))
    throw new Error(body?.error ?? "The server returned an unexpected answer.");
  return body.items;
}

const conflictSample =
  "Build a salon website. Call to confirm every booking. Bookings must be confirmed instantly. Launch June 3. Launch June 7.";
// The reply from the Round 1 plan, used by the guided demo.
const demoReply =
  "Just add a form for a name, phone number and preferred date. We’ll call to confirm each booking.";
const tour = [
  {
    title: "Check the facts",
    text: "The website and photos are clear. “Online booking” isn’t, because it could mean several different jobs. So it’s highlighted, and kept out of the brief.",
    next: "See the questions",
  },
  {
    title: "Ask what changes the quote",
    text: "Booking comes first because its answer changes the work most. Edit the questions however you like, then send them to your client.",
    next: "Add the client’s reply",
  },
  {
    title: "Check the reply",
    text: "It turns out the client only wants a form. Nothing changes until you accept.",
    next: "Accept the reply",
  },
  {
    title: "See what one reply changed",
    text: "Only the booking line changed, and there’s one new question about who gets the forms. You can plan for a form, not a live calendar.",
    next: "Try your own request",
  },
];

function App() {
  const [demo, setDemo] = useState(false);
  const [demoStep, setDemoStep] = useState(0);
  const [text, setText] = useState("");
  const [showSamples, setShowSamples] = useState(false);
  const [draft, setDraft] = useState<Item[] | null>(null);
  const [error, report] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [useAi, chooseAi] = useState(false);
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((status) => setNotice((status.ai && status.notice) || null))
      .catch(() => {});
  }, []);
  function open(items: Item[]) {
    setShowSamples(false);
    setFailed(false);
    setHint("");
    report("");
    setDraft(items);
    window.scrollTo(0, 0);
  }
  function startDemo(at: number) {
    setText(sample);
    setDemoStep(at);
    setDemo(true);
    open(analyze(sample));
  }
  function createWithRules() {
    setFailed(false);
    try {
      const result = analyze(text);
      if (result.length) return open(result);
      report(
        "Add the project details after the greeting, or choose Use sample.",
      );
      input.current?.focus();
    } catch {
      report("Unable to read this message. Try a shorter excerpt.");
    }
  }
  async function pasteRequest() {
    input.current
      ?.closest(".entry")
      ?.scrollIntoView?.({ block: "start", behavior: "smooth" });
    input.current?.focus({ preventScroll: true });
    report("");
    // Never replace something the user has already typed.
    if (text.trim()) return setHint("Your request is in the box below.");
    setHint("Paste your client’s message in the box below (⌘V or Ctrl+V).");
    try {
      const copied = (await navigator.clipboard.readText()).trim();
      if (!copied) return;
      setText((current) => current || copied.slice(0, 6000));
      setHint(
        copied.length > 6000
          ? "Pasted the first 6,000 characters. Check the text, then choose Create draft."
          : "Pasted. Check the text, then choose Create draft.",
      );
    } catch {
      // The browser blocked clipboard access, so the hint above still applies.
    }
  }
  async function createWithAi() {
    setBusy(true);
    setFailed(false);
    report("");
    try {
      open(await extractItems(text));
    } catch (e) {
      report((e as Error).message + " Your message is still here.");
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  const help = useRef<HTMLDialogElement>(null);
  const tests = useRef<HTMLDialogElement>(null);
  const [showTests, setShowTests] = useState(false);
  function openTests() {
    setShowTests(true);
    tests.current?.showModal();
  }
  const input = useRef<HTMLTextAreaElement>(null);
  return (
    <>
      <header>
        <nav>
          <strong>
            <img className="logo" src="/icon.svg" alt="" />
            BriefReady
          </strong>
          <button onClick={openTests}>
            <ClipboardCheck />
            Tests
          </button>
          <button onClick={() => help.current?.showModal()}>
            <CircleHelp />
            How it works
          </button>
        </nav>
      </header>
      <dialog ref={help}>
        <h2>How it works</h2>
        <ol>
          <li>
            <b>Paste what your client wrote.</b> Messy is fine.
          </li>
          <li>
            <b>Check what BriefReady found.</b> Click a quote to see it in the
            original message.
          </li>
          <li>
            <b>Send the questions.</b> Edit them, then copy them into your chat
            or email. BriefReady never contacts your client.
          </li>
          <li>
            <b>Paste each answer back.</b> Only that line of the brief changes.
          </li>
        </ol>
        <p>
          The built-in rules run on your device. If you choose AI, your text
          goes to the service named beside the checkbox, and you approve each
          suggestion yourself. Either one can get things wrong, so read the
          quotes before you quote a price.
        </p>
        <p>Nothing is saved. Copy your brief before you close the page.</p>
        <button className="primary" onClick={() => help.current?.close()}>
          Got it
        </button>
      </dialog>
      <dialog
        className="wide"
        aria-labelledby="tests-title"
        ref={tests}
        onClose={() => setShowTests(false)}
      >
        <div className="row">
          <h2 id="tests-title">Can the brief be trusted?</h2>
          <button
            aria-label="Close tests"
            onClick={() => tests.current?.close()}
          >
            <X />
          </button>
        </div>
        {showTests && <Tests />}
      </dialog>
      {draft ? (
        <Workspace
          demo={demo}
          startAt={demo ? demoStep : 0}
          finish={() => {
            setDraft(null);
            setDemo(false);
            setText("");
            window.scrollTo(0, 0);
            setTimeout(() => input.current?.focus());
          }}
          original={text}
          initial={draft}
          back={() => {
            if (
              demo ||
              confirm("Return to the request and discard this draft and edits?")
            ) {
              setDraft(null);
              setDemo(false);
            }
          }}
        />
      ) : (
        <main className="start">
          <Hero demo={() => startDemo(0)} paste={() => void pasteRequest()} />
          <section className="card entry mx-auto mt-10 w-[min(890px,91%)]">
            <div className="row">
              <h2>
                <MessageSquareText />
                <label htmlFor="request">Client request</label>
              </h2>
              <button
                className="soft"
                disabled={busy}
                aria-expanded={showSamples}
                aria-controls="samples"
                onClick={() => setShowSamples(!showSamples)}
              >
                <FlaskConical />
                Use sample
              </button>
            </div>
            <div
              id="samples"
              hidden={!showSamples}
              role="group"
              aria-label="Choose a sample request"
            >
              {showSamples &&
                samples.map(({ label, request }) => (
                  <button
                    key={label}
                    className="soft"
                    onClick={() => {
                      setText(request);
                      setHint("");
                      report("");
                      setShowSamples(false);
                      input.current?.focus();
                    }}
                  >
                    {label}
                  </button>
                ))}
            </div>
            {hint && (
              <p role="status" className="mt-4 mb-0">
                {hint}
              </p>
            )}
            <div className="box">
              <textarea
                id="request"
                ref={input}
                value={text}
                maxLength={6000}
                readOnly={busy}
                placeholder="Paste your client’s message here…"
                onChange={(e) => {
                  setText(e.target.value);
                  setHint("");
                  report("");
                }}
              />
              <div className="row">
                <button
                  disabled={!text || busy}
                  onClick={() => {
                    setText("");
                    setHint("");
                    input.current?.focus();
                  }}
                >
                  Clear
                </button>
                <span>{text.length} / 6,000</span>
              </div>
            </div>
            {!notice && (
              <p className="text-sm">Your message stays on this device.</p>
            )}
            {notice && (
              <div className="consent">
                <label>
                  <input
                    type="checkbox"
                    checked={useAi}
                    disabled={busy}
                    onChange={(e) => chooseAi(e.target.checked)}
                  />
                  <span>
                    <Sparkles /> Read this message with AI
                  </span>
                </label>
                <p>
                  Sends the text above to {notice.name}. {notice.terms}{" "}
                  <a href={notice.link} target="_blank" rel="noreferrer">
                    Read the terms
                  </a>
                  . Remove names, phone numbers and other private details first.
                </p>
              </div>
            )}
            {error && <p role="alert">{error}</p>}
            {busy && (
              <p role="status">
                Reading the request. This can take up to a minute.
              </p>
            )}
            {failed && (
              <div className="row fallback">
                <button className="soft" onClick={createWithRules}>
                  Use local rules instead
                </button>
                <button className="soft" onClick={() => open([])}>
                  Select quotes myself
                </button>
              </div>
            )}
            <div className="row actions">
              <button
                className="primary"
                disabled={busy}
                onClick={() => {
                  if (!text.trim()) {
                    report(
                      "Paste a client request or choose Use sample to get started.",
                    );
                    input.current?.focus();
                    return;
                  }
                  if (notice && useAi) void createWithAi();
                  else createWithRules();
                }}
              >
                {busy ? "Reading the request…" : "Create draft"} <ArrowRight />
              </button>
            </div>
          </section>
          <Story
            openTests={openTests}
            scope={() => startDemo(1)}
            reply={() => startDemo(2)}
            conflict={() => {
              setText(conflictSample);
              open(analyze(conflictSample));
            }}
          />
        </main>
      )}
    </>
  );
}
const tabs = ["Review", "Questions", "Brief", "Checklist"];
function ReplyReview({
  item,
  reply,
  adds,
  onAccept,
  onReject,
  onEdit,
}: {
  item: Item;
  reply: string;
  adds?: string;
  onAccept: () => void;
  onReject: () => void;
  onEdit: () => void;
}) {
  const { fields } = proposeReply(item, reply);
  const changed = item.brief !== pending || item.task !== pending;
  return (
    <section className="answer reply-review" aria-label="Review client reply">
      <h2>Review client reply</h2>
      <h3>Question you asked</h3>
      <div>{item.question}</div>
      <h3>Client’s reply</h3>
      <blockquote>“{reply}”</blockquote>
      <button className="link" onClick={onEdit}>
        Edit pasted reply
      </button>
      <h3>Current status</h3>
      <div>Awaiting confirmation</div>
      {changed && (
        <details>
          <summary>See the text this will replace</summary>
          <p>Current brief: {item.brief || pending}</p>
          <p>Current checklist: {item.task || pending}</p>
        </details>
      )}
      <h3>Proposed update</h3>
      <dl>
        {fields.map((f) => (
          <div key={f.name}>
            <dt>{f.name}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </dl>
      <h3>What happens if you accept?</h3>
      <ul>
        <li>The brief and checklist will use the update above.</li>
        <li>This question will be marked as answered.</li>
        <li>All other questions will stay as they are.</li>
        {adds && <li>One follow-up question will be added: {adds}</li>}
      </ul>
      <button className="primary" onClick={onAccept}>
        Update brief and checklist
      </button>
      <button onClick={onReject}>Reject</button>
    </section>
  );
}
function Workspace({
  original,
  initial,
  back,
  demo,
  startAt,
  finish,
}: {
  original: string;
  initial: Item[];
  back: () => void;
  demo: boolean;
  startAt: number;
  finish: () => void;
}) {
  const [items, set] = useState(initial);
  // The home page can open the demo at the step that shows one improvement.
  const [tab, show] = useState(startAt ? 1 : 0);
  const [step, setStep] = useState(startAt);
  const [change, setChange] = useState<{
    label: string;
    before: string;
    after: string;
    kept: number;
    added?: string;
  } | null>(null);
  const [quote, highlight] = useState(demo ? "online booking" : "");
  const [active, select] = useState(() =>
    startAt === 2 ? initial.findIndex((i) => i.label === "Booking") : -1,
  );
  const [reply, write] = useState(startAt === 2 ? demoReply : "");
  const [preview, view] = useState(startAt === 2);
  const issue = preview ? replyIssue(reply) : "";
  const [notice, notify] = useState("");
  const [checked, tick] = useState<number[]>([]);
  const update = (n: number, change: Partial<Item>) =>
    set(items.map((v, i) => (i === n ? { ...v, ...change } : v)));
  const waiting = items.filter((i) => i.proposed).length;
  const remove = (n: number) => {
    set(items.filter((_, i) => i !== n));
    if (active > n) select(active - 1);
    tick(checked.filter((i) => i !== n).map((i) => (i > n ? i - 1 : i)));
  };
  const remaining = items.filter((i) => i.question);
  const [expanded, expand] = useState(false);
  const [editor, edit] = useState<{
    index: number;
    initial: Partial<Item>;
  } | null>(null);
  const open = expanded ? remaining : remaining.slice(0, 5);
  const field = tab === 2 ? "brief" : "task";
  const value =
    tab === 1
      ? open
          .filter((v) => v.question.trim())
          .map((v, i) => `${i + 1}. ${v.question}`)
          .join("\n")
      : items
          .map(
            (v, i) =>
              `${tab === 3 ? (checked.includes(i) ? "[x] " : "[ ] ") : ""}${v.label}: ${v[field] || pending}`,
          )
          .join("\n");
  function start(i: number) {
    notify("");
    select(i);
    write("");
    view(false);
  }
  function acceptReply(i: number, answer: string) {
    const next = accept(items, i, answer);
    if (next === items) return;
    set(next);
    setChange({
      label: items[i].label,
      before: items[i].brief || pending,
      after: next[i].brief,
      kept: items.length - 1,
      added: next[items.length]?.question,
    });
    start(-1);
    notify(items[i].label + " updated in the brief and checklist.");
  }
  function advance() {
    const booking = items.findIndex((i) => i.question && i.label === "Booking");
    if (step === 0) show(1);
    if (step === 1) {
      show(1);
      if (booking >= 0) {
        start(booking);
        write(demoReply);
        view(true);
      }
    }
    if (step === 2) {
      if (booking >= 0) acceptReply(booking, demoReply);
      show(2);
    }
    if (step === 3) return finish();
    setStep(step + 1);
  }
  // Bring the part each demo step talks about into view.
  useEffect(() => {
    if (!demo || !step) return;
    document
      .querySelector(step === 2 ? ".reply-review" : ".panel")
      ?.scrollIntoView?.({ block: "start" });
  }, [demo, step]);
  const undecided = remaining.length + waiting;
  const settled = items.length - undecided;
  return (
    <main className={"workspace" + (demo ? " touring" : "")}>
      <button onClick={back}>
        <ArrowLeft />
        Edit request
      </button>
      <h1>
        Project <em>draft</em>
      </h1>
      {items.length > 0 && (
        <section className="readiness" aria-label="Quote readiness">
          <div>
            <b>{undecided ? "Not ready to quote yet" : "Ready to quote"}</b>
            <p>
              {undecided
                ? remaining.length
                  ? `${remaining.length} open ${remaining.length === 1 ? "question" : "questions"}. Start with “${remaining[0].label}”.`
                  : "Approve or reject the remaining suggestions."
                : "Every decision in this brief is settled."}
            </p>
          </div>
          <label>
            {settled} of {items.length} settled
            <progress max={items.length} value={settled} />
          </label>
        </section>
      )}
      <div className="grid">
        <aside className="card">
          <h2>
            <MessageSquareText />
            Original request
          </h2>
          <blockquote>
            {quote
              ? original.split(quote).map((s, i) => (
                  <span key={i}>
                    {i > 0 && <mark>{quote}</mark>}
                    {s}
                  </span>
                ))
              : original}
          </blockquote>
          <p>Something missing? Select it here and choose Add quote.</p>
          {editor ? (
            <EvidenceForm
              key={editor.index}
              original={original}
              initial={editor.initial}
              cancel={() => edit(null)}
              save={(item) => {
                const edited = items[editor.index];
                if (!edited) set([...items, item]);
                // An edited suggestion still needs its own approval.
                else if (edited.proposed && !item.question)
                  update(editor.index, {
                    ...item,
                    brief: pending,
                    task: pending,
                    proposed: item.brief,
                  });
                else update(editor.index, { ...item, proposed: undefined });
                highlight(item.sources[0] ?? "");
                if (item.question) expand(true);
                edit(null);
              }}
            />
          ) : (
            <>
              <button
                className="soft"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  const selection = window.getSelection()?.toString() ?? "";
                  edit({
                    index: -1,
                    initial: {
                      sources: [original.includes(selection) ? selection : ""],
                      review: true,
                    },
                  });
                }}
              >
                <Plus />
                Add quote
              </button>
              <button onClick={() => edit({ index: -1, initial: {} })}>
                <Plus />
                Add question
              </button>
            </>
          )}
        </aside>
        <section className="card panel">
          <div className="tabs">
            {tabs.map((t, i) => (
              <button key={t} aria-pressed={tab === i} onClick={() => show(i)}>
                {t}
              </button>
            ))}
          </div>
          {tab === 0 ? (
            <>
              {!items.some((i) => !i.question) && (
                <p>
                  No clear commitments found. Ask for more detail before
                  quoting.
                </p>
              )}
              {["Confirmed", "Unclear", "Missing", "Needs review", "Suggested"]
                .map((name, g) => [name, g] as const)
                .sort(([, a], [, b]) => Number(b === 4) - Number(a === 4))
                .map(([name, g]) => {
                  const group = items.filter(
                    (v) =>
                      (v.proposed
                        ? 4
                        : !v.question
                          ? 0
                          : v.review
                            ? 3
                            : v.sources.length
                              ? 1
                              : 2) === g,
                  );
                  return group.length ? (
                    <section key={name} className={"review g" + g}>
                      <h3 className="group">
                        {name} <span>{group.length}</span>
                      </h3>
                      {g === 4 && (
                        <p className="group-note">
                          Check each suggestion against its quote. Only approved
                          items enter the brief and checklist.
                        </p>
                      )}
                      {group.map((v) => (
                        <div className="detail" key={items.indexOf(v)}>
                          <b>{v.label}</b>{" "}
                          {v.conflictQuotes && v.question && (
                            <small className="conflict">
                              The client said two different things
                            </small>
                          )}
                          {v.reply ? (
                            <blockquote>Client reply · {v.reply}</blockquote>
                          ) : (
                            v.sources.map((s) => (
                              <button
                                key={s}
                                className="quote"
                                onClick={() => highlight(s)}
                              >
                                “{s}”
                              </button>
                            ))
                          )}
                          {v.proposed && (
                            <>
                              <div className="prompt">{v.proposed}</div>
                              <div className="decide">
                                <button
                                  className="soft"
                                  aria-label={"Approve " + v.proposed}
                                  onClick={() =>
                                    set(approve(items, items.indexOf(v)))
                                  }
                                >
                                  <Check />
                                  Approve
                                </button>
                                <button
                                  aria-label={"Edit " + v.proposed}
                                  onClick={() =>
                                    edit({
                                      index: items.indexOf(v),
                                      initial: v,
                                    })
                                  }
                                >
                                  Edit
                                </button>
                                <button
                                  aria-label={"Reject " + v.proposed}
                                  onClick={() => {
                                    edit(null);
                                    remove(items.indexOf(v));
                                  }}
                                >
                                  Reject
                                </button>
                              </div>
                            </>
                          )}
                          {v.question &&
                            (v.sources.length === 1 || v.review) && (
                              <button
                                className="link"
                                onClick={() =>
                                  edit({ index: items.indexOf(v), initial: v })
                                }
                              >
                                Review quote
                              </button>
                            )}
                          {v.question ? (
                            <>
                              {v.why && <p>{v.why}</p>}
                              <div className="prompt">{v.question}</div>
                            </>
                          ) : v.proposed ? null : (
                            <button
                              className="link"
                              onClick={() => {
                                update(items.indexOf(v), {
                                  question:
                                    "Can you confirm this: “" +
                                    (v.reply || v.sources[0]) +
                                    "”?",
                                  brief: pending,
                                  task: pending,
                                  reply: undefined,
                                  why: "Flagged for review.",
                                });
                              }}
                            >
                              Mark unclear
                            </button>
                          )}
                        </div>
                      ))}
                    </section>
                  ) : null;
                })}
              <button className="primary" onClick={() => show(1)}>
                Review questions for your client <ArrowRight />
              </button>
            </>
          ) : (
            <>
              <div className="row panel-tools">
                <h2>
                  {tab === 1
                    ? "Questions for your client"
                    : tab === 2
                      ? "Project brief"
                      : "Deliverables checklist"}
                </h2>
                {tab === 1 && <ClientEmail items={items} />}
                <CopyButton key={value} value={value} />
              </div>
              {tab !== 1 && (
                <p>
                  Edit any line before copying. Open decisions stay marked until
                  confirmed.
                </p>
              )}
              {tab !== 1 && change && (
                <section className="change" aria-label="Last change">
                  <h3>What the last reply changed</h3>
                  <dl>
                    <div>
                      <dt>Before</dt>
                      <dd>
                        {change.label}: {change.before}
                      </dd>
                    </div>
                    <div>
                      <dt>After</dt>
                      <dd>
                        {change.label}: {change.after}
                      </dd>
                    </div>
                  </dl>
                  <p>
                    {change.kept} other {change.kept === 1 ? "item" : "items"}{" "}
                    stayed the same.
                    {change.added && ` New question: ${change.added}`}
                  </p>
                </section>
              )}
              {tab !== 1 && waiting > 0 && (
                <p role="status">
                  {waiting} suggested {waiting === 1 ? "item is" : "items are"}{" "}
                  waiting for your approval in Review.
                </p>
              )}
              {tab === 1 && remaining.length > 5 && (
                <button className="link" onClick={() => expand(!expanded)}>
                  {expanded
                    ? "Show top five"
                    : "Show all " + remaining.length + " questions"}
                </button>
              )}
              {tab === 1 && notice && <p role="status">{notice}</p>}
              {tab === 1 && !open.length && <p>All questions answered.</p>}
              {items.map((v, i) =>
                tab === 1 ? (
                  open.includes(v) && (
                    <div className="detail question" key={i}>
                      <b>
                        {open.indexOf(v) + 1}. {v.label}
                      </b>
                      {active === i && preview && !issue ? (
                        <ReplyReview
                          item={v}
                          reply={reply}
                          adds={followUp(items, v, reply)?.question}
                          onEdit={() => view(false)}
                          onReject={() => start(-1)}
                          onAccept={() => {
                            acceptReply(i, reply);
                            if (demo) {
                              show(2);
                              setStep(3);
                            }
                          }}
                        />
                      ) : (
                        <>
                          <Edit
                            label={v.label + " question"}
                            value={v.question === " " ? "" : v.question}
                            change={(question) =>
                              update(i, { question: question || " " })
                            }
                          />
                          <p>{v.why}</p>
                          {/\bbooking\b/i.test(v.label) &&
                            !v.conflictQuotes && <BookingImpact />}
                          {active !== i ? (
                            <button className="soft" onClick={() => start(i)}>
                              <Reply />
                              Paste client’s reply
                            </button>
                          ) : (
                            <div className="answer">
                              <label>
                                Your client’s answer
                                <textarea
                                  autoFocus
                                  placeholder="Paste what your client said about this question…"
                                  value={reply}
                                  onChange={(e) => {
                                    write(e.target.value);
                                    view(false);
                                  }}
                                />
                              </label>
                              {issue ? (
                                <>
                                  <p role="alert">{issue}</p>
                                  <button disabled className="primary">
                                    Update brief and checklist
                                  </button>
                                </>
                              ) : (
                                <button
                                  className="primary"
                                  disabled={!reply.trim()}
                                  onClick={() => view(true)}
                                >
                                  Review client’s reply
                                </button>
                              )}
                              <button onClick={() => start(-1)}>Cancel</button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )
                ) : (
                  <div key={i} className="line">
                    {tab === 3 && (
                      <input
                        type="checkbox"
                        aria-label={"Complete " + v.label}
                        disabled={!!v.question || !!v.proposed}
                        checked={!v.question && checked.includes(i)}
                        onChange={(e) =>
                          tick(
                            e.target.checked
                              ? [...checked, i]
                              : checked.filter((x) => x !== i),
                          )
                        }
                      />
                    )}
                    <div>
                      <b>{v.label}</b>
                      {v.question && <small> · Open</small>}
                      {v.proposed && <small> · Needs approval</small>}
                      <Edit
                        label={v.label}
                        value={v[field]}
                        change={(s) => update(i, { [field]: s })}
                      />
                    </div>
                  </div>
                ),
              )}
              {tab < 3 && (
                <button className="primary" onClick={() => show(tab + 1)}>
                  View {tabs[tab + 1].toLowerCase()} <ArrowRight />
                </button>
              )}
            </>
          )}
        </section>
      </div>
      {demo && (
        <section className="tour" aria-label="Guided demo">
          <div aria-live="polite">
            <b>
              {step + 1} of {tour.length}: {tour[step].title}
            </b>
            <p>{tour[step].text}</p>
          </div>
          <div className="tour-actions">
            <button onClick={finish}>Exit demo</button>
            <button className="tour-next" onClick={advance}>
              {tour[step].next} <ArrowRight />
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
function EvidenceForm({
  original,
  initial,
  save,
  cancel,
}: {
  original: string;
  initial: Partial<Item>;
  save: (item: Item) => void;
  cancel: () => void;
}) {
  const [status, choose] = useState(
    !initial.sources?.length
      ? "Missing"
      : initial.review
        ? "Needs review"
        : initial.question
          ? "Unclear"
          : "Confirmed",
  );
  const [error, report] = useState("");
  return (
    <form
      className="evidence"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new window.FormData(event.currentTarget);
        const field = String(data.get("field") ?? "").trim();
        const source = String(data.get("source") ?? "");
        const question = String(data.get("question") ?? "").trim();
        if (!field) return report("Name the field for this item.");
        if (
          status !== "Missing" &&
          (!source.trim() || !original.includes(source))
        )
          return report("Use an exact quote from the original request.");
        if (status !== "Confirmed" && !question)
          return report("Add a question for this open decision.");
        const value = status === "Confirmed" ? source : pending;
        save({
          label: field,
          sources: status === "Missing" ? [] : [source],
          question,
          review: status === "Needs review",
          brief: value,
          task: value,
          why: question ? "Added for client review." : "",
        });
      }}
    >
      <label>
        Field
        <textarea
          name="field"
          rows={1}
          defaultValue={initial.label}
          placeholder="e.g. Materials"
        />
      </label>
      <label>
        Status
        <select
          name="status"
          value={status}
          onChange={(e) => choose(e.target.value)}
        >
          {["Needs review", "Unclear", "Confirmed", "Missing"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      {status !== "Missing" && (
        <label>
          Exact quote
          <textarea
            key="quote"
            name="source"
            defaultValue={initial.sources?.[0]}
          />
        </label>
      )}
      {status !== "Confirmed" && (
        <label>
          Question for your client
          <textarea
            key="question"
            name="question"
            defaultValue={initial.question}
            placeholder="What should we clarify?"
          />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="row">
        <button className="soft" type="submit">
          Save item
        </button>
        <button type="button" onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function Edit({
  value,
  label,
  change,
}: {
  value: string;
  label: string;
  change: (s: string) => void;
}) {
  return (
    <textarea
      aria-label={label}
      rows={1}
      value={value}
      onChange={(e) => change(e.target.value)}
    />
  );
}
createRoot(document.getElementById("root")!).render(<App />);
