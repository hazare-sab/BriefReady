import React, { useState } from "react";
import { ArrowRight, Check, Play, X } from "lucide-react";
import { analyze } from "./analysis.ts";
import {
  careless,
  cases,
  committed,
  expectations,
  outcome,
  type Case,
} from "./cases.ts";
import { verify } from "./verify.ts";

const wrap = "mx-auto w-[min(1120px,91%)]";

export function Hero({ demo, paste }: { demo: () => void; paste: () => void }) {
  return (
    <section className="hero bg-pine text-white">
      <div
        className={`${wrap} grid items-center gap-8 py-10 md:grid-cols-[1.25fr_1fr] md:gap-12 md:py-14`}
      >
        <div>
          <h1 className="m-0 text-[clamp(34px,5.2vw,58px)] leading-[1.08]">
            Know what you’re building before you quote.
          </h1>
          <p className="mt-5 mb-0 max-w-[52ch] text-lg text-mint">
            Client messages leave things out. Paste one in and BriefReady shows
            what’s clear, what isn’t, and what to ask before you name a price.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button
              className="min-h-12 rounded-lg bg-gold px-5 text-base font-bold text-pine enabled:hover:bg-white enabled:hover:text-pine"
              onClick={demo}
            >
              <Play />
              Start the guided demo
            </button>
            <button
              className="min-h-12 rounded-lg border border-solid border-mint px-5 text-base enabled:hover:bg-white/10 enabled:hover:text-white"
              onClick={paste}
            >
              Paste a request
            </button>
          </div>
          <p className="mt-4 mb-0 text-sm text-mint">
            Takes about a minute. No sign-up.
          </p>
        </div>
        <figure className="m-0 overflow-hidden rounded-xl">
          <img
            className="block aspect-[16/10] h-auto w-full object-cover md:aspect-square"
            src="/brief.webp"
            width="900"
            height="900"
            alt="A tangled thread in a speech bubble straightens out into a checklist"
          />
        </figure>
      </div>
    </section>
  );
}

const meanings = [
  {
    name: "Request a date",
    customer: "Sends a preferred date.",
    build: "A form that goes straight to staff, who confirm the booking.",
    source:
      "Freelancer.com, Auto Repair & Used Car Sales Website, project 40672183",
  },
  {
    name: "Embed a page",
    customer: "Books through the shop’s existing system.",
    build: "That system’s booking page inside the new website.",
    source:
      "Freelancer.com, Automotive Repair Website & Booking Integration, contest 2662671",
  },
  {
    name: "Choose a slot",
    customer: "Sees live availability and can change bookings.",
    build: "Availability checks, plus controls for hours and blocked dates.",
    source: "Freelancer.com, Vehicle Repair Booking Site, project 39896849",
  },
];

/** Shown beside an open booking question: each answer is a different job. */
export function BookingImpact() {
  return (
    <div className="my-4 rounded-lg bg-mist p-4">
      <b className="text-[15px]">What each answer means for the quote</b>
      <dl className="m-0 mt-3 grid gap-3 sm:grid-cols-3">
        {meanings.map((m) => (
          <div key={m.name}>
            <dt className="text-[15px] font-bold text-leaf">{m.name}</dt>
            <dd className="m-0 mt-1 text-sm leading-normal">{m.build}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Story({
  openTests,
  scope,
  conflict,
  reply,
}: {
  openTests: () => void;
  scope: () => void;
  conflict: () => void;
  reply: () => void;
}) {
  const improvements = [
    {
      name: "Shows why a question matters",
      text: "Booking comes first because a live calendar is a different job from a callback form. You see what each answer would mean before you send the question.",
      action: "See the booking question",
      run: scope,
    },
    {
      name: "Catches contradictions",
      text: "“Call to confirm” and “confirm instantly” can’t both be right. You get one question with both quotes, and neither goes into the brief.",
      action: "See a contradiction",
      run: conflict,
    },
    {
      name: "Changes one thing at a time",
      text: "Paste your client’s reply and check the update first. Accept it and only that line changes. Everything else stays put.",
      action: "See a reply come in",
      run: reply,
    },
  ];
  return (
    <>
      <section className={`${wrap} py-14`}>
        <h2 className="text-[clamp(26px,3.4vw,36px)]">
          What does “online booking” mean?
        </h2>
        <p className="mt-3 max-w-[68ch]">
          We read three public job posts from repair businesses that wanted
          booking. Each one turned out to be a different job.
        </p>
        <div className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-3">
          {meanings.map((m) => (
            <div
              key={m.name}
              className="border-0 border-t-2 border-solid border-leaf pt-4"
            >
              <h3 className="m-0 text-xl text-leaf">{m.name}</h3>
              <p className="mt-3 mb-0">
                <b className="text-pine">The customer</b>
                <br />
                {m.customer}
              </p>
              <p className="mt-3 mb-0">
                <b className="text-pine">The developer builds</b>
                <br />
                {m.build}
              </p>
              <p className="mt-4 mb-0 text-[13px]">Source: {m.source}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="bg-mist">
        <div className={`${wrap} py-14`}>
          <h2 className="text-[clamp(26px,3.4vw,36px)]">
            Three things a plain summary won’t do
          </h2>
          <div className="mt-8 grid gap-10 md:grid-cols-3">
            {improvements.map((item) => (
              <div key={item.name} className="flex flex-col items-start">
                <h3 className="m-0 text-xl text-leaf">{item.name}</h3>
                <p className="mt-3 mb-5">{item.text}</p>
                <button className="soft mt-auto" onClick={item.run}>
                  {item.action} <ArrowRight />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className={`${wrap} py-14`}>
        <h2 className="text-[clamp(26px,3.4vw,36px)]">
          “We may add online payments later.”
        </h2>
        <p className="mt-3 max-w-[68ch]">
          Search that sentence and you’ll find “online payments”. Put it on the
          launch checklist and you’ve promised work nobody asked for. BriefReady
          reads the whole sentence, so “may” and “later” keep it out. We wrote
          12 tricky requests to check that it does.
        </p>
        <button className="primary mt-3" onClick={openTests}>
          Run the 12 tests <ArrowRight />
        </button>
      </section>
      <footer className="bg-pine text-white">
        <div
          className={`${wrap} flex flex-wrap justify-between gap-x-10 gap-y-3 py-8 text-sm`}
        >
          <span>Code of Duty Hackathon</span>
          <span>Hazare Sab, Product &amp; Experience Lead</span>
          <span>Akash DD, Intelligence &amp; Quality Lead</span>
        </div>
      </footer>
    </>
  );
}

function run({ text, check }: Case) {
  const rules = analyze(text);
  const checked = verify(text, careless(text));
  return {
    rules: outcome(check, rules),
    careless: outcome(check, checked),
    confirmed: committed(rules).split("\n").filter(Boolean),
    asked: rules.filter((i) => i.question).map((i) => i.question),
  };
}

function Result({ problem }: { problem: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-bold ${problem ? "text-[#98262d]" : "text-leaf"}`}
      title={problem}
    >
      {problem ? <X /> : <Check />}
      {problem ? "Failed" : "Passed"}
    </span>
  );
}

export function Tests() {
  const [results] = useState(() => cases.map(run));
  const passed = (key: "rules" | "careless") =>
    results.filter((r) => !r[key]).length;
  return (
    <>
      <p>
        These 12 made-up requests just ran in your browser, twice each. Once
        with our built-in rules, and once with a pretend AI that says yes to
        everything, to see if BriefReady stops it. The real AI isn’t used here.
      </p>
      <p className="test-summary text-lg font-bold text-pine">
        Built-in rules: {passed("rules")} of {cases.length} passed. Careless AI:{" "}
        {passed("careless")} of {cases.length} caught.
      </p>
      {(Object.keys(expectations) as Case["group"][]).map((group) => (
        <section key={group} className="mt-7">
          <h3 className="m-0 text-lg text-leaf">{group}</h3>
          <p className="mt-1 mb-2">{expectations[group]}</p>
          {cases.map((c, i) =>
            c.group === group ? (
              <details
                key={c.text}
                className="border-0 border-t border-solid border-rule py-3"
              >
                <summary className="cursor-pointer">
                  <span className="font-quote text-[15px] leading-relaxed italic">
                    “{c.text}”
                  </span>
                  <span className="mt-2 flex flex-wrap gap-x-6 text-sm">
                    <span className="flex items-center gap-2">
                      Rules <Result problem={results[i].rules} />
                    </span>
                    <span className="flex items-center gap-2">
                      Careless AI <Result problem={results[i].careless} />
                    </span>
                  </span>
                </summary>
                <div className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <b>In the brief</b>
                    <ul className="mt-1 mb-0 pl-5">
                      {results[i].confirmed.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <b>Still to ask</b>
                    <ul className="mt-1 mb-0 pl-5">
                      {results[i].asked.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </details>
            ) : null,
          )}
        </section>
      ))}
    </>
  );
}
