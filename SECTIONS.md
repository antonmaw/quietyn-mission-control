# Sections

Each dashboard section reads one JSON file. The demo copies live in `demo-data/`. Runtime copies live in `data/` and are not committed.

| Id | File | Shape |
| --- | --- | --- |
| orgs | `demo-data/orgs.json` | list of fictional organizations |
| city | `demo-data/city.json` | buildings, nodes, rooms, construction milestones |
| bots | `demo-data/bots.json` | bot roster and floor assignment |
| usage | `demo-data/usage.json` | weekly usage figure |
| active_routines | `demo-data/active_routines.json` | active routine count and next run |
| routines | `demo-data/routines.json` | upcoming routines |
| waiting | `demo-data/waiting.json` | items waiting on a person |
| done | `demo-data/done.json` | work finished today |
| parked | `demo-data/parked.json` | parked ideas |
| crm | `demo-data/crm.json` | generic contact list |
| repos | `demo-data/repos.json` | generic repository list |
| dreams | `demo-data/dreams.json` | nightly self-review notes. Files from the `nightly-dream` skill and API reports are merged in |
| office | `data/office.json` | optional names, colours and desks for the pixel office. No demo file |
| prospects | `demo-data/prospects.csv` | prospects of the conquest map, in both views. The street map also reads `pitch.json` and `visits.json` beside it |
| skills | `skills/*/SKILL.md` | name and description of each skill |
| alerts | `demo-data/alerts.json` | operational notices |
| todo | `demo-data/todo.json` | open tasks |
| ideas | `demo-data/ideas.json` | idea list |
| links | `demo-data/links.json` | quick-link chips |
| projects | `demo-data/projects.json` | project chips |
| agents | `demo-data/agents.json` | recent coding agents |
| pipeline | `demo-data/pipeline.json` | fictional deals by stage |
| social | `demo-data/social.json` | fictional audience figures |
| journal | `demo-data/journal.json` | daily note |
| automations | `demo-data/automations.json` | scheduled automations |
| chats | `demo-data/chats.json` | group chat activity |
| watcher | `demo-data/watcher.json` | version, uptime, and checks |

Optional connectors can replace routines, contacts, repos, CSV rows, or the agents roster. If a connector fails, the demo file stays in place.

Agent reports land in `data/reports.json` and are merged into the dashboard payload.
