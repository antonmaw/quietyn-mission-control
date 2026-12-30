# Skills catalog

Each skill is a folder with `SKILL.md`. Platform marks mean the skill can be installed on that platform. Codex also reads the root `AGENTS.md`.

The finance entries are not financial advice.

Vendored community skills keep the upstream licence file and a `SOURCE.md` note. Linked collections are not copied.

The dashboard marketplace reads `skills/catalog.json` and filters this same list by category and platform.

## Mission Control

| Skill | What it does | Author | Licence | Platforms | In this repo |
| --- | --- | --- | --- | --- | --- |
| [mission-control-install](mission-control-install/SKILL.md) | Install, wizard, and first run. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [mission-control-customize](mission-control-customize/SKILL.md) | Set organization, theme, panels, and map. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [mission-control-add-panel](mission-control-add-panel/SKILL.md) | Add a panel folder to the dashboard. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [mission-control-add-connector](mission-control-add-connector/SKILL.md) | Add a GitHub, JSON, CSV, or agents connector. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [mission-control-build-map](mission-control-build-map/SKILL.md) | Build the user's own map with their agents, projects and colours. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [mission-control-report](mission-control-report/SKILL.md) | Post heartbeat, task, dream, usage, and idea reports. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |

## Agents and review

| Skill | What it does | Author | Licence | Platforms | In this repo |
| --- | --- | --- | --- | --- | --- |
| [goal](goal/SKILL.md) | Lock one outcome and keep going until it is delivered. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [find-skills](find-skills/SKILL.md) | Find an existing skill before writing a new one. | Adapted from vercel-labs/skills | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [nightly-dream](nightly-dream/SKILL.md) | Nightly self-review: loose ends, lessons and pending items, shown on the maps. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [bot-designer](bot-designer/SKILL.md) | Design one bot with one job, its limits, its voice and its nightly review. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [youtube-transcripts](youtube-transcripts/SKILL.md) | Get the text of YouTube videos for free, on your own machine. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [vendor/diagnosing-superpowers](vendor/diagnosing-superpowers/SKILL.md) | Explain why a skills session went wrong. | Jesse Vincent | MIT | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/using-superpowers](vendor/using-superpowers/SKILL.md) | Find and invoke the right skill at the start of a task. | Jesse Vincent | MIT | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/writing-skills](vendor/writing-skills/SKILL.md) | Create, edit, and verify agent skills. | Jesse Vincent | MIT | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/skill-creator](vendor/skill-creator/SKILL.md) | Create, edit, and measure agent skills. | Anthropic | Apache-2.0 | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/discernment-nudge](vendor/discernment-nudge/SKILL.md) | Add a short check of facts and assumptions after a substantive answer. | Anthropic | Apache-2.0 | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vercel-labs/skills](https://github.com/vercel-labs/skills) | CLI that finds and installs SKILL.md folders. | Vercel Labs | MIT | Claude, Cursor, Grok Bot, Codex | Link only |
| [openai/skills](https://github.com/openai/skills) | Skills catalog for Codex. The repository licence field is empty. | OpenAI | No licence declared | Codex | Link only |
| [github/awesome-copilot](https://github.com/github/awesome-copilot) | Community instructions, agents, and skills for Copilot. | GitHub | MIT | Codex, Cursor | Link only |

## Writing

| Skill | What it does | Author | Licence | Platforms | In this repo |
| --- | --- | --- | --- | --- | --- |
| [linkedin-weekly](linkedin-weekly/SKILL.md) | Prepare the weekly LinkedIn pack: reminders, drafts and one metric. It never publishes. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [vendor/internal-comms](vendor/internal-comms/SKILL.md) | Draft internal updates, FAQs, and incident notes. | Anthropic | Apache-2.0 | Claude, Cursor, Grok Bot, Codex | Vendored |
| [anthropics/skills doc-coauthoring](https://github.com/anthropics/skills/tree/main/skills/doc-coauthoring) | Co-author a document with a structured review pass. | Anthropic | No LICENSE.txt in the skill folder | Claude | Link only |

## Engineering

| Skill | What it does | Author | Licence | Platforms | In this repo |
| --- | --- | --- | --- | --- | --- |
| [multi-agent-app-build](multi-agent-app-build/SKILL.md) | Build an app with a team of agents: written plan, reviewers, simulation and small pull requests. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [vendor/dispatching-parallel-agents](vendor/dispatching-parallel-agents/SKILL.md) | Split independent tasks across parallel agents. | Jesse Vincent | MIT | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/finishing-a-development-branch](vendor/finishing-a-development-branch/SKILL.md) | Decide how to integrate finished branch work. | Jesse Vincent | MIT | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/receiving-code-review](vendor/receiving-code-review/SKILL.md) | Handle review feedback with verification, not blind agreement. | Jesse Vincent | MIT | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/requesting-code-review](vendor/requesting-code-review/SKILL.md) | Ask for a review before merging a finished change. | Jesse Vincent | MIT | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/subagent-driven-development](vendor/subagent-driven-development/SKILL.md) | Execute a plan with independent subagent tasks. | Jesse Vincent | MIT | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/systematic-debugging](vendor/systematic-debugging/SKILL.md) | Find the cause before proposing a fix. | Jesse Vincent | MIT | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/test-driven-development](vendor/test-driven-development/SKILL.md) | Write the failing test before the implementation. | Jesse Vincent | MIT | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/using-git-worktrees](vendor/using-git-worktrees/SKILL.md) | Isolate feature work in a separate worktree. | Jesse Vincent | MIT | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/verification-before-completion](vendor/verification-before-completion/SKILL.md) | Run verification before claiming the work is done. | Jesse Vincent | MIT | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/webapp-testing](vendor/webapp-testing/SKILL.md) | Test a local web app with Playwright. | Anthropic | Apache-2.0 | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/mcp-builder](vendor/mcp-builder/SKILL.md) | Build an MCP server for an external service. | Anthropic | Apache-2.0 | Claude, Cursor, Grok Bot, Codex | Vendored |
| [anthropics/skills claude-api](https://github.com/anthropics/skills/tree/main/skills/claude-api) | Build applications on the Claude API. | Anthropic | Apache-2.0 skill licence; linked to keep this tree smaller | Claude | Link only |
| [obra/superpowers](https://github.com/obra/superpowers) | Full skills framework. This edition vendors the skill folders and leaves the installer upstream. | Jesse Vincent | MIT | Claude, Cursor, Grok Bot, Codex | Link only |
| [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | Production engineering skills for coding agents. | Addy Osmani | MIT | Claude, Cursor, Grok Bot, Codex | Link only |
| [mattpocock/skills](https://github.com/mattpocock/skills) | Engineering and productivity skills from a working agents directory. | Matt Pocock | MIT | Claude, Cursor, Grok Bot, Codex | Link only |
| [microsoft/skills](https://github.com/microsoft/skills) | Skills and MCP servers for Microsoft SDKs. | Microsoft | MIT | Claude, Cursor, Grok Bot, Codex | Link only |
| [google/skills](https://github.com/google/skills) | Skills for Google products and developer platforms. | Google | Apache-2.0 | Claude, Cursor, Grok Bot, Codex | Link only |

## Sales and CRM

| Skill | What it does | Author | Licence | Platforms | In this repo |
| --- | --- | --- | --- | --- | --- |
| [crm-company-enrichment](crm-company-enrichment/SKILL.md) | Fill a company record from public sources. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [crm-log-engagements](crm-log-engagements/SKILL.md) | Log an email, note or call and link it to the right records. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [outbound-prospecting](outbound-prospecting/SKILL.md) | Find real prospects that fit your ideal customer and draft the messages. It never sends them. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [prospect-map-csv](prospect-map-csv/SKILL.md) | Keep the prospects CSV that the conquest map reads. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |

## Finance

| Skill | What it does | Author | Licence | Platforms | In this repo |
| --- | --- | --- | --- | --- | --- |
| [stock-analyst-voice](stock-analyst-voice/SKILL.md) | Voice of a long-term investing analyst. Needs AI Berkshire. Not financial advice. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [ai-berkshire](ai-berkshire/README.md) | Investment research framework by xbtlin. This folder only links to the original. Not financial advice. | xbtlin | MIT | Claude, Cursor, Grok Bot, Codex | Link only |

## Planning

| Skill | What it does | Author | Licence | Platforms | In this repo |
| --- | --- | --- | --- | --- | --- |
| [idea-strategist](idea-strategist/SKILL.md) | Challenge a raw idea, score it, and turn it into a plan or park it. | This project | MIT | Claude, Cursor, Grok Bot, Codex | Included |
| [vendor/brainstorming](vendor/brainstorming/SKILL.md) | Explore the idea before any creative build. | Jesse Vincent | MIT | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/executing-plans](vendor/executing-plans/SKILL.md) | Carry out a written implementation plan. | Jesse Vincent | MIT | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/writing-plans](vendor/writing-plans/SKILL.md) | Write a multi-step plan before touching code. | Jesse Vincent | MIT | Claude, Cursor, Grok Bot, Codex | Vendored |

## Design

| Skill | What it does | Author | Licence | Platforms | In this repo |
| --- | --- | --- | --- | --- | --- |
| [vendor/frontend-design](vendor/frontend-design/SKILL.md) | Give a new interface a distinctive visual direction. | Anthropic | Apache-2.0 | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/brand-guidelines](vendor/brand-guidelines/SKILL.md) | Apply Anthropic brand colours and type to an artifact. | Anthropic | Apache-2.0 | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/theme-factory](vendor/theme-factory/SKILL.md) | Style slides, docs, and pages with a chosen theme. | Anthropic | Apache-2.0 | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/web-artifacts-builder](vendor/web-artifacts-builder/SKILL.md) | Build a multi-component HTML artifact. | Anthropic | Apache-2.0 | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/algorithmic-art](vendor/algorithmic-art/SKILL.md) | Create seeded generative art with p5.js. | Anthropic | Apache-2.0 | Claude, Cursor, Grok Bot, Codex | Vendored |
| [vendor/slack-gif-creator](vendor/slack-gif-creator/SKILL.md) | Make animated GIFs sized for Slack. | Anthropic | Apache-2.0 | Claude, Cursor, Grok Bot, Codex | Vendored |
| [anthropics/skills canvas-design](https://github.com/anthropics/skills/tree/main/skills/canvas-design) | Design a static visual canvas. Font notices include personal email addresses, so this edition links it. | Anthropic | Apache-2.0 skill licence; not vendored here | Claude | Link only |
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | Vercel skills for React, Next.js, and deployment. The repository declares no licence. | Vercel Labs | No licence declared | Claude, Cursor, Codex | Link only |

## Documents

| Skill | What it does | Author | Licence | Platforms | In this repo |
| --- | --- | --- | --- | --- | --- |
| [vendor/pdf](vendor/pdf/SKILL.md) | Read, split, merge, and fill PDF files. | Anthropic | Apache-2.0 | Claude, Cursor, Grok Bot, Codex | Vendored |
| [anthropics/skills docx](https://github.com/anthropics/skills/tree/main/skills/docx) | Create and edit Word documents. | Anthropic | Apache-2.0 skill licence; linked to keep this tree smaller | Claude | Link only |
| [anthropics/skills pptx](https://github.com/anthropics/skills/tree/main/skills/pptx) | Create and edit slide decks. | Anthropic | Apache-2.0 skill licence; linked to keep this tree smaller | Claude | Link only |
| [anthropics/skills xlsx](https://github.com/anthropics/skills/tree/main/skills/xlsx) | Create and edit spreadsheets. | Anthropic | Apache-2.0 skill licence; linked to keep this tree smaller | Claude | Link only |

## Learning

| Skill | What it does | Author | Licence | Platforms | In this repo |
| --- | --- | --- | --- | --- | --- |
| [vendor/academy-guide](vendor/academy-guide/SKILL.md) | Point a learner to matching Claude Academy material. | Anthropic | Apache-2.0 | Claude, Cursor, Grok Bot, Codex | Vendored |

## Lists

| Skill | What it does | Author | Licence | Platforms | In this repo |
| --- | --- | --- | --- | --- | --- |
| [travisvn/awesome-claude-skills](https://github.com/travisvn/awesome-claude-skills) | Curated list of Claude skills and resources. No licence declared. | travisvn | No licence declared | Claude | Link only |
| [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills) | Large curated list of Claude skills. No licence declared. | Composio | No licence declared | Claude | Link only |
| [BehiSecc/awesome-claude-skills](https://github.com/BehiSecc/awesome-claude-skills) | Curated list of Claude skills. No licence declared. | BehiSecc | No licence declared | Claude | Link only |
| [karanb192/awesome-claude-skills](https://github.com/karanb192/awesome-claude-skills) | Verified list of Claude skills. | karanb192 | MIT | Claude | Link only |
| [VoltAgent/awesome-agent-skills](https://github.com/VoltAgent/awesome-agent-skills) | Directory of agent skills from official and community sources. | VoltAgent | MIT | Claude, Cursor, Grok Bot, Codex | Link only |
| [heilcheng/awesome-agent-skills](https://github.com/heilcheng/awesome-agent-skills) | Tutorials and directories of agent skills. | heilcheng | MIT | Claude, Cursor, Grok Bot, Codex | Link only |
| [sickn33/antigravity-awesome-skills](https://github.com/sickn33/antigravity-awesome-skills) | Large library of reusable agent skills. | sickn33 | MIT | Claude, Cursor, Grok Bot, Codex | Link only |
| [hesreallyhim/awesome-claude-code](https://github.com/hesreallyhim/awesome-claude-code) | Hand-picked Claude Code resources. Licence is not a standard SPDX id. | hesreallyhim | NOASSERTION | Claude | Link only |

## Cursor rules

| Skill | What it does | Author | Licence | Platforms | In this repo |
| --- | --- | --- | --- | --- | --- |
| [PatrickJS/awesome-cursorrules](https://github.com/PatrickJS/awesome-cursorrules) | Collection of Cursor rules files. A list, not a SKILL.md pack. | PatrickJS | CC0-1.0 | Cursor | Link only |
| [sanjeed5/awesome-cursor-rules-mdc](https://github.com/sanjeed5/awesome-cursor-rules-mdc) | Curated Cursor .mdc rule files. | sanjeed5 | MIT | Cursor | Link only |
| [grapeot/devin.cursorrules](https://github.com/grapeot/devin.cursorrules) | Cursor and Windsurf rules aimed at longer autonomous runs. | grapeot | MIT | Cursor | Link only |

## Link only

`ai-berkshire` is a folder with a README and no copy of the original. It credits xbtlin and links to the repository. The skills panel lists it as linked.
