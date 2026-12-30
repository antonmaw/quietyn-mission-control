---
name: multi-agent-app-build
description: "Use this when a team of AI agents is going to build or keep developing a software app and needs a method: a versioned written plan, reviewer agents with separate roles that score each version, simulation before real use, small pull requests reviewed for security, a coordinator, a daily usage budget, daily diary notes, and human sign-off on risky steps."
---

# Multi-agent app build

A method for building a software app with a team of AI agents. It is strictly about process. It works with whatever tools you have or want: any coding agent, any git host, any CI, any chat or shared folder for coordination. Where a step needs a tool, it says "your coding agent" or "your CI"; use your own.

The core idea: write the idea down as one versioned plan, have independent reviewers attack it until it passes a written threshold, then build it in small reviewed changes, test it in simulation before anything real, keep a daily record, and leave every risky decision to a human.

## Configure me first

Agree these with the human owner before starting. Don't guess them.

| Placeholder | What it is |
|---|---|
| `{{OWNER}}` | The human who decides and signs off on risky steps |
| `{{COORDINATOR}}` | The agent that runs the project day to day |
| `{{REVIEWERS}}` | The reviewer roles you will use (see section 2) and who plays each one |
| `{{SCORE_THRESHOLD}}` | Minimum score a version needs from each reviewer to pass, for example 9/10 |
| `{{PROJECT_DIR}}` | Folder for the brief, plan versions, reviews and diary |
| `{{REPO}}` | The code repository |
| `{{DAILY_BUDGET}}` | How much agent usage, time or money the team may spend per day |
| `{{TIMEZONE}}` | Time zone used in every dated record |
| `{{LANGUAGE}}` | Language of plans, reviews and diary |
| `{{RISKY_STEPS}}` | The list of steps that always need `{{OWNER}}`'s sign-off (see section 9) |
| `{{SIMULATION}}` | What "simulation" means for this app: a staging environment, a sandbox, test accounts, recorded data, and so on |

## 1. Roles

- **Owner (`{{OWNER}}`).** Sets the goal and the constraints, answers the critical questions, and signs off on risky steps. Talks to the coordinator, not to every agent.
- **Coordinator (`{{COORDINATOR}}`).** Writes and versions the plan, hands out work, collects reviews, decides what goes into the next version, keeps the diary, watches the daily budget, and is the only one who brings decisions to the owner.
- **Builders.** One or more coding agents that implement small tasks from the plan.
- **Reviewers (`{{REVIEWERS}}`).** Independent roles that score the plan, the design and the progress. They don't build what they review.

Separation of duties: whoever researches or builds doesn't validate their own work, and the auditor doesn't design the thing it audits. The owner decides.

## 2. Reviewer roles

Use the roles that fit your app. A small team can merge roles, but keep "builds" and "reviews" separate.

| Role | Looks at | Typical score |
|---|---|---|
| Architect | Can this be designed and built cleanly? Components, interfaces, states | Designability 0–10 |
| Security reviewer | Secrets, permissions, injection, unsafe defaults, supply chain | Security 0–10, plus APPROVED / APPROVED WITH CONDITIONS / NOT APPROVED |
| Auditor | Is the plan coherent and feasible? Are there serious open findings? | Plan 0–10, feasibility 0–10 |
| Devil's advocate | What is missing, contradictory or assumed without proof? | Overall 0–10 |
| Data / viability researcher | Are the data sources real and good enough? Does the app's core bet hold up against evidence? | Data 0–10, viability 0–10 |

Each review is a short written report: findings (marked serious, medium or minor), a concrete proposal for each, risks, and the reviewer's own score. Every claim in a review needs evidence; anything not checked is marked "unconfirmed".

## 3. Start with a brief

1. Write the brief, plans, reviews and diary in `{{LANGUAGE}}`. The coordinator writes `{{PROJECT_DIR}}/BRIEF.md`: the goal, the owner's decisions with date and time, the constraints, and the working rules.
2. Working rules to include:
   - Don't assume anything. Every statement is checked with a source, data or a test; what isn't verified is marked "unconfirmed".
   - No secrets in chats, logs, plans or the diary.
   - Don't install anything without reading its code.
   - Don't create accounts, repositories or paid services without the owner's OK.
3. Fix the order of work and don't skip steps: idea closed and audited → technical design → build in parts with tests → review → tests on historical or recorded data → simulation → simulation with human approval of each action → automatic simulation → limited real use → scale up.

## 4. A versioned written plan

1. The coordinator publishes `{{PROJECT_DIR}}/PLAN-v1.md`: one unified, auditable idea before any design or code.
2. Every new version is a new file (`PLAN-v2.md`, `PLAN-v2.1.md`…). Old versions are never edited or deleted.
3. Each version starts with a change table: **finding → where it is closed in this version**, listing every finding from the previous review round.
4. Record a checksum (for example sha256) of each published version, so reviewers know exactly which text they scored.
5. Once the plan passes (section 5) and the owner approves it, **freeze it**. After that, a non-serious finding becomes a design note or a task, not a new plan version. Only a serious finding (money, secrets, safety controls) reopens the plan, with the coordinator's OK.

## 5. Review rounds and the threshold

1. For each plan or design version, every reviewer reads the same version (check the checksum) and writes its report.
2. The coordinator collects the scores and findings into one table per version.
3. A version passes only when:
   - every reviewer's score is at least `{{SCORE_THRESHOLD}}`; and
   - no reviewer has a serious finding open.
4. If it doesn't pass, the coordinator writes the next version closing each finding, and the round repeats.
5. Reviewers may approve "with conditions". Conditions are tracked as tasks and checked before the related code is merged.
6. Scores measure the written plan or design, not a system already proven in use. Say so whenever scores are shown.

## 6. Technical design

1. After the plan is frozen, the architect turns it into versioned design documents: components, order or state flows, data model, tests and build order.
2. Design documents go through the same review rounds and threshold as the plan.
3. Keep a short `{{PROJECT_DIR}}/STATE.md` with what is done, in progress and blocked, updated by the coordinator.

## 7. Build in small pull requests

1. Split the work into small tasks, each with an id, a clear "done when", and the tests that prove it.
2. One task per pull request (PR) in `{{REPO}}`. Small PRs are easier to review and to revert.
3. Every PR must pass, before merge:
   - your CI: build, tests and linters green;
   - a security review of the diff by the security reviewer;
   - any conditions from earlier rounds that apply to it.
4. No bypassing branch protection or required checks. If a bypass is ever unavoidable, only the owner can order it, and it is recorded with the reason and the time.
5. No rebase or force-push on branches the owner has signed or approved.
6. A PR closed without merging is recorded too, with the reason.
7. Process fixes (the checks themselves) are reviewed like any other change.

## 8. Simulation before real use

1. Run the app first in `{{SIMULATION}}`, never against real users, real money or production data.
2. Keep simulation and real use strictly separate: separate credentials, separate configuration, separate records.
3. Move up the ladder in section 3 only when written, measurable criteria are met, and only with the owner's sign-off.
4. Compare what the simulation promised with what real use delivers, and label clearly which is which. Never present a simulation result as a real result.
5. Where it makes sense, compare the app against a neutral baseline, so you know the app adds something.

## 9. Human sign-off on risky steps

`{{OWNER}}` signs off, in writing, on every step in `{{RISKY_STEPS}}`. Typical entries:

- freezing or reopening the plan;
- merging changes to safety controls, permissions or secrets handling;
- moving from simulation to real use, or increasing real exposure;
- spending money or enabling a paid service;
- bypassing a protection;
- publishing anything.

Agents prepare the decision: what is proposed, why, the risks, and the reviewers' verdicts. They never sign for the owner. When a signature is needed, explain in one or two sentences what it authorises.

## 10. Daily usage budget

1. Agree `{{DAILY_BUDGET}}` (agent usage, time or cost) and how to read it.
2. The coordinator checks usage during the day. When the day's budget is reached, finish what is half-done without going far over, then stop.
3. Prefer cheap checks: scripts, CI and tests over agents reading everything again. Anything repetitive should be automated.
4. Don't start paid services or paid generations without the owner's explicit OK for that call.

## 11. Daily diary: internal and public

Keep two diaries in `{{PROJECT_DIR}}`:

- **Internal diary** (`DIARY-FULL.md`): everything, including sensitive details, which are wrapped in markers such as `<!--PRIVATE-->…<!--/PRIVATE-->`.
- **Public diary** (`DIARY-PUBLIC.md`): generated from the internal one by a script that replaces every private block with "[private]". Never edit it by hand. Check it before showing it.

**When to write.** After the day's work has ended: after the coordinator stops and after the last merge of the day, never before. Record at least: a new plan or design version or a review of it, an owner decision, a merged PR, a simulation or real-use result, and any milestone.

**What each entry has:**

1. Date and time, with the `{{TIMEZONE}}` label.
2. What was done, in plain language.
3. Why.
4. The owner's decisions, briefly.
5. The plan or design version, and the reviewers' scores at that point.
6. Evidence: file paths, PR links, commit ids, checksums.
7. A screenshot, if it applies.
8. What remains open.

**Rules:**

- The past is not rewritten. To correct an old entry, add a new dated entry that refers to it.
- Never write secrets, passwords or keys, not even in the internal diary.
- Performance or result figures are written only from real measurements, with source and time.
- Reviewers may each write a short daily note and annotation; the coordinator merges them into the diary entry.

## 12. Daily loop

1. Coordinator checks the budget and the open tasks.
2. Builders open small PRs; CI and the security reviewer check each one; approved PRs are merged.
3. Risky steps wait for the owner's sign-off.
4. When the day's work is over and the last merge is in, reviewers write their notes.
5. Coordinator writes the diary entry and regenerates the public diary.
6. If the budget is used up, stop until the next day.

## Checklist before calling a phase done

- [ ] The plan or design version passed the threshold with no serious findings open.
- [ ] Every merged PR had green CI and a security review, with no unrecorded bypass.
- [ ] Simulation results exist and are labelled as simulation.
- [ ] Every risky step in this phase has the owner's written sign-off.
- [ ] The diary has an entry for every milestone, written after the last merge.
- [ ] The public diary shows no private block and no secret.
