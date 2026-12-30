# Skills

Each skill is a folder with a `SKILL.md` file. The frontmatter has `name` and `description`.

The full list, with authors, licences, and platform marks, is in [skills/CATALOG.md](../skills/CATALOG.md).

## Claude Code

```bash
mkdir -p ~/.claude/skills
cp -R skills/mission-control-install ~/.claude/skills/
```

## Cursor

Copy the skill folder into the project's `.cursor/skills/` directory, or into the user skills directory your Cursor install uses. Cursor reads `SKILL.md` with the same frontmatter.

## Grok Bot

Upload the skill folder, or save `SKILL.md` as a skill in the Grok Bot skill library.

## npx skills

```bash
npx skills add ./skills/mission-control-install
```

## Codex

Codex reads `AGENTS.md` at the repository root. That file points at the Mission Control skills and the reporting API.

## The skills panel

The dashboard reads `skills/*/SKILL.md` and lists each name and description. A folder with only a `README.md` is listed as linked. The panel never runs a skill.

## Mission Control

- `mission-control-install`
- `mission-control-customize`
- `mission-control-add-panel`
- `mission-control-add-connector`
- `mission-control-build-map` — builds your own map with your agents, projects and colours
- `mission-control-report`

## Skills that feed the dashboard

- `nightly-dream` — each agent's nightly review, shown when you click it on a map
- `prospect-map-csv` — the CSV behind the conquest map
- `outbound-prospecting` — finds the prospects that go into that CSV

## Agents and work

- `bot-designer`
- `multi-agent-app-build`
- `idea-strategist`
- `goal`
- `find-skills`

## Content, sales and CRM

- `linkedin-weekly`
- `youtube-transcripts`
- `crm-company-enrichment` — HubSpot is one example
- `crm-log-engagements` — HubSpot is one example

## Finance

- `stock-analyst-voice` — an analyst's voice. It needs AI Berkshire for its research
- `ai-berkshire` — link only, to the framework by [xbtlin](https://github.com/xbtlin/ai-berkshire)

They are not financial advice.

## Community

This edition vendors 28 community skills in `skills/vendor/`. Each folder keeps the upstream licence and a `SOURCE.md` note. The grouped list, with the collections that are linked and not copied, is in `skills/CATALOG.md`.
