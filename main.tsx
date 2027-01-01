import React, { useState, useRef } from "react";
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
  ScanText,
  FlaskConical,
  CircleHelp,
  Reply,
  Plus,
} from "lucide-react";
import {
  sample,
  analyze,
  accept,
  replyIssue,
  proposeReply,
  pending,
  type Item,
} from "./analysis.ts";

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

function firstFlight() {
  try {
    const key = "briefready:plane";
    if (window.sessionStorage.getItem(key)) return false;
    window.sessionStorage.setItem(key, "seen");
    return true;
  } catch {
    return true;
  }
}

function App() {
  const [animatePlane, setAnimatePlane] = useState(firstFlight);
  const [text, setText] = useState("");
  const [showSamples, setShowSamples] = useState(false);
  const [draft, setDraft] = useState<Item[] | null>(null);
  const [error, report] = useState("");
  const help = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  return (
    <>
      <header>
        <nav>
          <strong>
            <svg className="logo" viewBox="0 0 40 40" aria-hidden="true">
              <g strokeLinejoin="round" strokeWidth="2">
                <path fill="#292621" stroke="#292621" d="M13 17 12 34 23 26 36 4Z" />
                <path fill="#c56333" stroke="#c56333" d="M2 13 37 3 14 19Z" />
                <path fill="currentColor" stroke="currentColor" d="M17 22 37 3 29 36Z" />
              </g>
              <path fill="#f6c7a3" d="M14 18 37 3 17 22 12 34Z" />
            </svg>
            BriefReady
          </strong>
          <button onClick={() => help.current?.showModal()}>
            <CircleHelp />
            How it works
          </button>
        </nav>
      </header>
      <dialog ref={help}>
        <h2>How it works</h2>
        <p>
          Paste a request. Local English rules look for common project types,
          dates and ambiguous wording. They can miss details or misread context.
          No AI or external service is used.
        </p>
        <p>
          Check the quotes against the original, then edit your questions, brief
          and checklist. Send the questions to your client outside BriefReady.
          When they respond, paste each answer under its question.
        </p>
        <p>
          Copy your work before refreshing. Drafts stay in this browser session.
        </p>
        <button className="primary" onClick={() => help.current?.close()}>
          Got it
        </button>
      </dialog>
      {draft ? (
        <Workspace
          original={text}
          initial={draft}
          back={() => {
            if (
              confirm("Return to the request and discard this draft and edits?")
            )
              setDraft(null);
          }}
        />
      ) : (
        <main className="start">
          <section className="intro">
            <img src={animatePlane ? "/plane.svg#fly" : "/plane.svg"} alt="" />
            <div className="eyebrow">Project brief builder</div>
            <h1>
              From request to <em>brief.</em>
            </h1>
            <p>
              Turn a client message into a clear scope, follow-up questions,
              <br className="wide" /> and an editable project brief.
            </p>
          </section>
          <section className="card entry">
            <div className="row">
              <h2>
                <MessageSquareText />
                <label htmlFor="request">Client request</label>
              </h2>
              <button
                className="soft"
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
                      report("");
                      setShowSamples(false);
                      input.current?.focus();
                    }}
                  >
                    {label}
                  </button>
                ))}
            </div>
            <div className="box">
              <textarea
                id="request"
                ref={input}
                value={text}
                maxLength={6000}
                placeholder="Paste your client’s message here…"
                onChange={(e) => {
                  setText(e.target.value);
                  report("");
                }}
              />
              <div className="row">
                <button
                  disabled={!text}
                  onClick={() => {
                    setText("");
                    input.current?.focus();
                  }}
                >
                  Clear
                </button>
                <span>{text.length} / 6,000</span>
              </div>
            </div>
            {error && <p role="alert">{error}</p>}
            <div className="row actions">
              <button
                className="primary"
                onClick={() => {
                  if (!text.trim()) {
                    report(
                      "Paste a client request or choose Use sample to get started.",
                    );
                    input.current?.focus();
                    return;
                  }
                  try {
                    const result = analyze(text);
                    if (!result.length) {
                      report(
                        "Add the project details after the greeting, or choose Use sample.",
                      );
                      input.current?.focus();
                      return;
                    }
                    setShowSamples(false);
                    setAnimatePlane(false);
                    setDraft(result);
                    window.scrollTo(0, 0);
                  } catch {
                    report(
                      "Unable to read this message. Try a shorter excerpt.",
                    );
                  }
                }}
              >
                Create draft <ArrowRight />
              </button>
            </div>
          </section>
          <section className="steps">
            <div>
              <ScanText />
              <div>
                <b>Check the facts</b>
                <p>Trace details to exact quotes.</p>
              </div>
            </div>
            <div>
              <CircleHelp />
              <div>
                <b>Clarify gaps</b>
                <p>Decide what to ask your client.</p>
              </div>
            </div>
            <div>
              <ListChecks />
              <div>
                <b>Get your brief</b>
                <p>Edit and copy your scope.</p>
              </div>
            </div>
          </section>
        </main>
      )}
    </>
  );
}
const tabs = ["Review", "Questions", "Brief", "Checklist"];
function ReplyReview({
  item,
  reply,
  onAccept,
  onReject,
  onEdit,
}: {
  item: Item;
  reply: string;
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
          <p>Current brief — {item.brief || pending}</p>
          <p>Current checklist — {item.task || pending}</p>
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
}: {
  original: string;
  initial: Item[];
  back: () => void;
}) {
  const [items, set] = useState(initial);
  const [tab, show] = useState(0);
  const [quote, highlight] = useState("");
  const [active, select] = useState(-1);
  const [reply, write] = useState("");
  const [preview, view] = useState(false);
  const issue = preview ? replyIssue(reply) : "";
  const [notice, notify] = useState("");
  const [checked, tick] = useState<number[]>([]);
  const update = (n: number, change: Partial<Item>) =>
    set(items.map((v, i) => (i === n ? { ...v, ...change } : v)));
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
  return (
    <main className="workspace">
      <button onClick={back}>
        <ArrowLeft />
        Edit request
      </button>
      <h1>
        Project <em>draft.</em>
      </h1>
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
          <p>
            Local rules can miss or misread details. Check the original wording,
            especially items marked Needs review. Select text here to add a
            quote.
          </p>
          {editor ? (
            <EvidenceForm
              key={editor.index}
              original={original}
              initial={editor.initial}
              cancel={() => edit(null)}
              save={(item) => {
                if (editor.index === -1) set([...items, item]);
                else update(editor.index, item);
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
              {["Confirmed", "Unclear", "Missing", "Needs review"].map(
                (name, g) => {
                  const group = items.filter(
                    (v) =>
                      (!v.question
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
                      {group.map((v) => (
                        <div className="detail" key={items.indexOf(v)}>
                          <b>{v.label}</b>{" "}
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
                          {v.question && v.sources.length === 1 && (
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
                          ) : (
                            <button
                              className="link"
                              onClick={() => {
                                update(items.indexOf(v), {
                                  question:
                                    "Can you confirm this detail — " +
                                    (v.reply || v.sources[0]) +
                                    "?",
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
                },
              )}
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
                          onEdit={() => view(false)}
                          onReject={() => start(-1)}
                          onAccept={() => {
                            set(accept(items, i, reply));
                            start(-1);
                            notify(
                              v.label + " updated in the brief and checklist.",
                            );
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
                        disabled={!!v.question}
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
