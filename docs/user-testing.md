# User testing

**Status:** not done with people yet, so the results table is empty. An AI tool has walked through the same script (see [AI walkthrough](#ai-walkthrough)). That finds faults, but it can't tell us what a real person finds confusing.

We want to know two things. Can someone use BriefReady without help? And does the brief match what the client actually said?

## Who to ask

Three to six people who do freelance or client work. Each session takes about 10 minutes. Ask permission to write down what they say, and use made-up requests only.

## What to do

1. Open the live site. Say: "This helps you work out what a client wants before you give a price. Please think out loud." Don't explain the buttons.
2. Give them this message: *"Hi, can you make a website for my bakery? Something modern. People should be able to order cakes. I need it before Diwali, and we may add delivery later."*
3. Ask them to get a list of questions they would really send to this client. Start a timer.
4. Stop the timer when they copy the questions. Note where they got stuck, and don't help unless they give up.
5. Give them this reply: *"Just a form is fine. We'll call to confirm each order."* Ask them to update the brief.
6. Ask the four questions below.

## What to ask

1. What did you think "Unclear" meant?
2. Was anything in the brief something the client didn't say?
3. What was the most confusing part?
4. Would you use this for your next client? Why, or why not?

## Results

Use initials or a number, not full names.

| Person | Work they do | Date | Time to copy the questions | Finished without help? | Where they got stuck | Best quote |
|---|---|---|---|---|---|---|
| | | | | | | |
| | | | | | | |
| | | | | | | |

## What we changed because of this

| What we saw | What we changed | Commit |
|---|---|---|
| | | |

## AI walkthrough

On 1 January 2027, Claude Code ran the script above in Chrome with an automated script. This is not user testing. No person took part, so there are no timings or quotes.

It used the bakery message with the rules and with live Gemini, at desktop size (1280 × 800) and phone size (390 × 844).

| Check | Result |
|---|---|
| Get from the message to copied questions | Worked in all four runs |
| Paste the client's reply and update the brief | Worked in all four runs |
| Page too wide for the screen | No, at either size |
| Buttons or fields without a name for screen readers | None on the draft screen |
| Guided demo with only Tab and Enter | Worked from start to finish |

| What it found | What we changed |
|---|---|
| The rules treated "I need it before Diwali" as work, then asked for a launch date as if none was given | They now quote "before Diwali" and ask for the exact date |
| The rules asked about "modern" twice | They now ask once |

We ran it again after the changes, and both faults were gone.
