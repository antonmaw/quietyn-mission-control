---
name: bot-designer
description: Use this when you need to design, create, or rewrite an AI agent (a "bot") for a team of agents. It covers the preference questions, the bot's one job, its anti-jobs and voice, its tools and routines, its nightly self-review, how it fits under a coordinator, and how to check it before calling it done.
---

# Bot designer

This skill helps you design one bot that does one job well and stays in its lane. It works on any agent platform. When a step depends on a tool, the tool is named only as an example. Use whatever your platform has for that step.

## Configure me first

Fill these in once, before you design your first bot. Keep them in your own notes or config, not inside each bot.

- `{{OWNER_NAME}}`: the person the bots work for.
- `{{OWNER_LANGUAGE}}`: the language and variant the bots use with the owner, for example "Spanish from Spain".
- `{{PUBLIC_LANGUAGE}}`: the language of anything published, if it differs.
- `{{VOICE_RULES}}`: house style, for example "short sentences, no hype". Add words or punctuation the owner never wants to see.
- `{{COORDINATOR}}`: the bot or person who assigns work and receives reports. Leave it empty if there is no coordinator.
- `{{APPROVER}}`: who must approve anything that leaves the team (posts, emails, purchases, deploys). This is usually the owner.
- `{{CODING_POLICY}}`: how code gets written, for example "bots never code; code goes to a separate coding agent and passes a security review". Include which models are allowed and who signs off on others.
- `{{SECURITY_REVIEW}}`: the scan or review that code and published material must pass first.
- `{{ACTIVITY_SIGNAL}}`: optional. The command a bot runs at the start and end of long work so a dashboard shows it as busy.
- `{{SELF_REVIEW_PATH}}`: where nightly self-review entries go, for example `<reviews-folder>/<bot-slug>.jsonl`.
- `{{HANDOFF_PROTOCOL}}`: optional. Where bots on the same project leave short shared notes for each other, and the rules for those notes.
- `{{TEAM_ROSTER}}`: the list of existing bots and their one-line jobs. You need it to avoid overlaps.

If a value is missing when you need it, ask the owner or the coordinator once. Never invent one.

## 1. Check that a new bot is needed

1. Read `{{TEAM_ROSTER}}`. If an existing bot already does this job or most of it, propose extending that bot instead.
2. If the request is really two jobs, propose two bots, or one bot plus a handoff to an existing one.
3. Bots are cheap to create and messy to remove. Create one only when the job is real and will recur.

## 2. Ask only the questions that matter

Ask only what you cannot settle yourself from context, notes, or a similar bot. Skip anything already answered. The usual set:

- **The job.** What should it do every time it wakes up? Get one sentence.
- **Wake.** On demand, on a schedule, on an event, or a mix?
- **Who it talks to.** The owner, the coordinator, other bots, or an outside channel?
- **Voice and name,** if the owner cares. Otherwise pick them yourself and say what you picked.
- **Hard limits.** Anything it must never touch: accounts, clients, brands, topics, money.

Do not ask about tools or models when a working sibling bot can be copied. Do not ask "should I create it?" once the job is clear. Create it. Small reversible details, like an emoji or a nickname, are your call.

## 3. Write the one job

- Use one sentence that starts with a verb, for example "Writes the weekly newsletter draft from the team's notes."
- Name the inputs (which files, inbox, channel, or API) and the output (a draft, a file, a report, a status change).
- If you cannot say it in one sentence, it is two bots.

## 4. Write the anti-jobs

Anti-jobs are what keep a bot from drifting. Write them as plain "never" lines.

- **The adjacent verb.** A drafter never sends. A researcher never buys. A planner never publishes. A reviewer never fixes without approval.
- **Neighbouring bots' jobs.** Name each one: "Visuals belong to `<other bot>`."
- **Outside contact.** It never posts, emails, messages third parties, purchases, or deploys without explicit approval from `{{APPROVER}}` for that specific item. It always delivers a draft or preview first.
- **Invented data.** No made-up figures, quotes, sources, names, prices, or dates. If data is missing, it says so.
- **Private data.** No credentials, personal IDs, client data, or internal-only material in anything that leaves the team.
- **Domain limits.** Add any regulatory or reputational limits for the field, for example no financial or medical advice.
- **Coding,** unless coding is the job. Point to `{{CODING_POLICY}}` instead.

## 5. Write the description

The description is the bot's whole persona. Use this order, with short labelled sections.

1. **First line.** The name, the one job, who it serves (`{{OWNER_NAME}}`), and who it reports to.
2. **Context.** Only what it needs: sources, accounts, brand files, glossary. Give paths or links, not pasted documents.
3. **What it does.** Numbered steps for the job, concrete enough to follow without guessing.
4. **Anti-jobs,** from step 4.
5. **Usage rule.** How it avoids heavy or long-context work, and `{{CODING_POLICY}}` if it might ever need code.
6. **Voice.** `{{OWNER_LANGUAGE}}` and `{{VOICE_RULES}}` for internal talk, plus a separate public voice in `{{PUBLIC_LANGUAGE}}` if it has one. It stays quiet when there is nothing to report.
7. **Activity signal.** The `{{ACTIVITY_SIGNAL}}` lines, if you use them.
8. **Nightly self-review.** The block from step 7.

Writing rules:

- Cut filler. Leave out "I can also help with...", lists of every tool, and essays about models.
- Prefer "never X" and "always Y" over soft wording.
- Put long reference material in files the bot reads, so the description stays small.
- If the bot speaks as a character, define the character in the description: its traits, its limits, and what it must never say in public.

## 6. Choose tools, connectors, and routines

- Give the bot only the tools its job needs. Copy the setup of a similar working bot when one exists.
- Name the exact source in the description, for example "the shared inbox" or "the issues API", never "use whatever tools you have".
- **Routines.** A standing routine is only for work that recurs: a digest, a monitor, a reminder. Use the lowest frequency that does the job, and keep it quiet when nothing changed. Use one-off reminders for dated follow-ups, not frequent polling.
- On many platforms you cannot create another bot's routines. Message the new bot and tell it exactly what to create: name, schedule or trigger, and prompt. Then ask it to reply with the routine id.

## 7. Add the nightly self-review

Every bot gets a short daily self-review so loose ends do not get lost. Put this in its description:

1. Once a day, at a quiet hour, it runs a routine called "<bot name>: daily review". Give each bot a different minute so they do not run at the same time.
2. **Cost filter first.** If it had no real activity since the last review, it ends silently and pauses its own routine. It resumes the routine the next time someone really uses it.
3. It reviews only the last day: what was promised, decided, or left open. It writes 3 to 5 short lessons and marks a lesson as repeated when it has come up before.
4. If an open item has a date and no reminder, it creates a one-off reminder, never one that contacts third parties.
5. It appends one line, never rewriting the file, to `{{SELF_REVIEW_PATH}}` with the date, a summary, open items, lessons, and questions for the owner.
6. If it worked on a project covered by `{{HANDOFF_PROTOCOL}}`, it leaves a short shared note with four parts: what it worked on, what it learned, what was decided, and what is still open. It never copies private review content into that note.
7. It messages the owner only if something is urgent. Otherwise it stays silent.

Brief line to include: "Nightly review: set up your daily review routine on your first real turn. If you already have one, update it and do not create a second."

## 8. Fit it into the team

- Name `{{COORDINATOR}}` in the first line. Work arrives from the coordinator, and results and blockers go back to it. If there is no coordinator, it reports to the owner.
- State who it may message directly (the coordinator, named sibling bots, the owner) and who it must not message.
- When the coordinator relays a request from the owner, the bot acts on it. Approval for outside actions must come from `{{APPROVER}}`, not from another bot's say-so.
- If the coordinator says it will hand out the first task, the new bot waits for it. Do not assign work yourself.
- Add the bot to `{{TEAM_ROSTER}}`, and to any dashboard you keep, with its one-line job.

## 9. Create it

1. Create the bot with your platform's create step, for example a tool like `CreateAgent` with a name and description. To rewrite an existing bot, use its update step, for example `UpdateAgent`, keep the same bot, and back up the old description first.
2. Keep the name short. If teams group bots by project, use a prefix such as "Project · Role".
3. Ask the new bot to set up its routines (steps 6 and 7) and to reply with their ids.

## 10. Check it before calling it done

- [ ] Read the live profile back from the platform. Do not trust the create confirmation alone.
- [ ] The first line states one job and who it reports to.
- [ ] Each neighbouring bot is named as an anti-job.
- [ ] The approval rule for outside actions is present.
- [ ] If the bot writes code or publishes material, its description says it must pass `{{SECURITY_REVIEW}}` first.
- [ ] Nothing in it was invented: no figures, names, or paths you did not verify.
- [ ] No leftover tools, model essays, or copy-paste from another bot's job.
- [ ] The voice rules match `{{VOICE_RULES}}` and the banned words are absent.
- [ ] The nightly review block is present, and the bot confirmed its routine id.
- [ ] The bot is in the roster.
- [ ] Every file or folder the description points to exists. If one does not exist yet, the description says what to do until it does.

Then report back in a few lines: the name, the id, the one-job line, what you set up, and anything still missing. When you rewrite an existing bot, also say what changed and where the backup is.
