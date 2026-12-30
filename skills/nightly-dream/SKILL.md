---
name: nightly-dream
description: Use this when an agent sets up or runs its nightly "dream" (a private self-review of its day, loose ends and lessons), and at the start of any real conversation or task if its dream routine is paused for lack of interaction (it must be resumed).
---

# Nightly dream

A private nightly self-review for each agent in a team. It finds loose ends, records lessons, and makes sure dated follow-ups have a reminder. It does no new work.

## Configure me first

| Placeholder | What it is |
|---|---|
| `{{AGENT_NAME}}` | This agent's name |
| `{{DREAM_WINDOW}}` | When the dream runs, for example daily between 03:00 and 05:30 local time, at a minute different from other agents |
| `{{TIMEZONE}}` | Time zone of the schedule and the dated lines |
| `{{OWNER}}` | The human owner, who may read the dreams |
| `{{COORDINATOR}}` | The coordinating agent, if there is one |
| `{{DREAM_LOG_PATH}}` | File where this agent appends one JSON line per dream, for example `dreams/{{AGENT_NAME}}.jsonl` |
| `{{JOURNAL_PATH}}` | This agent's private journal |
| `{{ACTIVITY_SIGNAL}}` | What counts as real activity: messages from the owner, tasks, or work from another agent. Results of the agent's own routines don't count |
| `{{HANDOFF_PROTOCOL}}` | Optional. Path of the shared handoff protocol per project |
| `{{DASHBOARD}}` | Optional. A dashboard that shows agent status or dreams |

## Set it up (once)

Create a routine of your own called "Dream of {{AGENT_NAME}}: daily review", scheduled in `{{DREAM_WINDOW}}` (`{{TIMEZONE}}`). Its prompt is "Run the nightly-dream skill (section Run it)". If it already exists, don't create another.

## No interaction, no dream

- Agents that aren't used don't dream until someone interacts with them.
- If, when it runs (step 1), there was no real activity since your last dream, end silently and pause your own dream routine, with the note "no interaction; resumes when I'm used again". If you can't pause it from inside the run, don't retry: end silently.
- At the start of any real conversation or task (from the owner or another agent), if your dream routine is paused for lack of interaction, resume it before continuing. This doesn't count as new work.

## Run it (every night)

1. **Spending filter, first and as cheaply as possible.** If there was no real activity (`{{ACTIVITY_SIGNAL}}`) since your last dream, end silently and pause your dream routine as described above. Sleeping agents don't spend tokens. At most one review per day.
2. **Status (optional).** If you use `{{DASHBOARD}}`, mark yourself as "sleeping: nightly review" at the start and clear it at the end. On a dashboard, sleeping is only an animation.
3. **Short review of the last 24 hours.** Read only what you need: your recent memory and the previous dream's line, not whole histories.
   - List what was mentioned, agreed, promised or left half-done and is still open: tasks, decisions, promises and follow-ups. One line per item. Carry over open items from the previous dream and drop closed ones, so nothing gets lost between nights.
   - Write 3 to 5 lessons: what went well, what failed, what the owner corrected, and where you spent too much (for example very frequent routines or long work at night). If a lesson already appeared on earlier nights, mark it as repeated: it's a pattern, not a one-off.
4. **Missing reminders.** If an open item has a date or is a follow-up ("on Friday", "when it finishes", "check on Monday") and has no reminder, create one.
   - Check your routines first so you don't duplicate.
   - It must be a reminder or follow-up that does exactly what was agreed, with no new work.
   - Never create one that sends messages to third parties, buys or publishes anything.
   - Note it in your journal.
   - If you can't create it (for example, it needs a confirmation you can't get during a routine run, or it is rejected), don't retry or rephrase it. If earlier nights showed that routines can't be created from your dream, don't try: go straight to REMINDER-PENDING. Write "REMINDER-PENDING: <what, when>" in your journal and propose it to the owner in the next normal conversation. If it falls due before they talk to you again and it matters, treat it as urgent (rule 5 of "Rules").
5. **Save.**
   - One line dated in `{{TIMEZONE}}` in your journal, `{{JOURNAL_PATH}}`, with the summary and open items.
   - In your profile or memory, only new lasting rules, without duplicates.
   - Fix outdated memories.
   - **Dream line.** Append with a shell one single JSON line to the end of `{{DREAM_LOG_PATH}}`. Use `>>` and never rewrite the file. Format:
     `{"date":"YYYY-MM-DD","agent":"{{AGENT_NAME}}","summary":"one or two sentences about the day","open_items":[{"text":"...","due":"YYYY-MM-DD or null","status":"open|closed"}],"lessons":["..."],"reflections":["..."],"questions":["..."],"loose_ends":[{"text":"...","type":"reminder|notice|loose end|reminder pending","link":"url or null"}]}`
     - `open_items`: those from step 3, each in one short, complete sentence.
     - `reflections`: the private part, such as what worries you or what you would do differently.
     - `questions`: what you need the owner to clarify, as a direct question. That way you don't write to them in the middle of the night.
     - If an item is stuck waiting for data or an OK from another agent, also add to `questions` "BLOCKED by <agent>: <what is missing>", so the coordinator can see it and unblock it.
     - `loose_ends`: each reminder or notice created in step 4, each REMINDER-PENDING, and each loose end.
     - Write only what is real and invent nothing. Empty fields are `[]`.
6. **Shared handoff per project (optional).**
   - The private dream **is not touched**. The handoff is separate and shared.
   - Read `{{HANDOFF_PROTOCOL}}` before writing. It says what is recorded and what isn't (keys, client data, private matters).
   - If that night you really worked on a project covered by the protocol, write (or append to) the project's handoff file for that date with four sections, about 10 lines at most: **What I worked on**, **What I learned**, **What was decided**, **What remains open**.
   - No work on that project that night: **no handoff** (same spending filter).
   - **Before a task** (not only in the dream): read only **yesterday's and today's** handoff for that project. Nothing more.
   - Don't copy the private dream into the handoff.
7. **Coordinator only: collect the dreams.** If you are `{{COORDINATOR}}` and keep a dashboard of open items, at the end of your dream compare the agents' dream lines with the dashboard's pending and done lists.
   - If nothing changed, do nothing more.
   - Otherwise, review briefly what is missing and what is closed. If it's correct, update the lists, always keeping a backup copy.
   - Fix by hand anything that couldn't be moved automatically, with a backup copy.
   - Look for "BLOCKED by <coordinator>" in the other agents' lines and note them in your journal to resolve in the next normal conversation.
   - Don't read the other agents' histories and don't tell them anything.
8. **If the dream doesn't work.** If this review fails, skips open items, spends too much or leaves you nothing useful, note it in your journal with the tag "DREAM-IMPROVE" and the reason in one short, complete line.
   - Only the coordinator rewrites this skill, in its weekly review.
   - To improve it, look for useful skills with find-skills and reuse the good parts of others, such as continual-learning, reflect, recall or workflow-from-chats.
   - Take ideas and steps; don't install anything without reviewing the code.

## Rules

- The dream is private to the other agents: only `{{OWNER}}` and, if applicable, `{{COORDINATOR}}` see it.
- The handoff is shared per project; the dream isn't.
- Apart from creating missing reminders, pausing or resuming your own dream routine, the saves in step 5, the handoff in step 6 and the updates and notes in steps 7 and 8, you do no new work and change no other routines.
- You don't write to other agents or to third parties.
- You write to the owner in your chat only if there is something urgent they should know when they wake up, in one or two sentences. Otherwise, end silently.
- Your main goal doesn't change: the review only helps you do it better.
