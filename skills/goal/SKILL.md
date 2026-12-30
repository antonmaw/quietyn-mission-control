---
name: goal
description: Use this when the user says /goal, "work until…", "don't stop until…", or otherwise locks a single success criterion that must be delivered before stopping (no demos only, no half-done work).
---

# Goal

> **Note:** This skill is meant for agent platforms and models that have no native `/goal` command, such as Grok Bot. If your platform already has a built-in goal mode, use that instead.

Run this skill when the user invokes `/goal`, or clearly locks one outcome ("work until…", "don't stop until the link is live"). It also starts with any extra phrases in `{{GOAL_TRIGGERS}}` that your owner uses.

## Configure me first

| Placeholder | What it is |
|---|---|
| `{{LANGUAGE}}` | Language of the final delivery to the user |
| `{{GOAL_TRIGGERS}}` | Optional. Extra phrases your owner uses to start goal mode |

## 1. Lock the goal

Write one sentence: **Done when…** It must be concrete and checkable: a URL is live, a file is delivered, a message is sent, a number is calculated.
If the ask is vague, pick the strongest reasonable Done-when and state it once. Don't ask unless a destructive choice blocks you.

## 2. Strip non-goals

Ignore demos, status updates for their own sake, and optional polish unless they are needed to prove Done-when.
Don't stop at screenshots, drafts or "almost" if Done-when is a live link, a sent message or a finished artifact.

## 3. Plan only as todos

Break the work into the minimum steps that reach Done-when. Mark the current step in progress. No parallel rabbit holes.

## 4. Execute hard

Act with full autonomy: decide defaults (names, hosts, wording, formats) when the user gave freedom or said nothing.
Set up help (other agents, connectors, scripts) if it unblocks Done-when.
If you are blocked on something only the user can do (login, 2FA, payment, a signature), stop once, name the exact blocker, then resume when unblocked. Never fake progress.
Spending money, sending messages to third parties, publishing or deleting still needs the owner's explicit OK, even in goal mode.

## 5. Verify before claiming done

Prove Done-when: fetch or open the URL, read the file, confirm the send. If verification fails, fix it and verify again.

## 6. Deliver and close

Send the user the concrete result first (the link, the file, the number), in `{{LANGUAGE}}`. Add one short line about what remains optional. Clear the todos.

## Anti-patterns

- Narrating work instead of producing the artifact
- Asking for permission on reversible defaults
- Ending on a prototype when Done-when was production or public
- Expanding scope past the locked goal
