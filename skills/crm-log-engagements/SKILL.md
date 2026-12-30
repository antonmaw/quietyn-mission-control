---
name: crm-log-engagements
description: "Use this when registering or associating CRM engagements such as emails, notes or calls (for example in HubSpot): link the company, contact and deal or deals according to the context (one or many of each)."
---

# Log and associate CRM engagements (email, note, call…)

## Configure me first

| Placeholder | What it is |
|---|---|
| `{{CRM}}` | The CRM you use, for example HubSpot |
| `{{AUTO_LOG_PERMISSION}}` | Whether the owner has already authorised logging engagements of a given kind without asking each time |
| `{{DEAL_STAGES}}` | The deal stages that count as open in your pipeline |

## When

When **creating or logging** an engagement (especially an email that a salesperson sends and only records in the CRM).

## Principle

Associate **everything relevant in the context**, not a fixed minimum:

| Type | Rule |
|---|---|
| **Company** | Always the company or companies in the thread. Several if the message affects more than one (a group, a sole trader and its parent company, and so on) |
| **Contact** | The recipient or main counterpart. Several if the email goes to more than one person, or the owner, operations and purchasing are in the same thread |
| **Deal** | The open deal the conversation belongs to. Several if there are offers or quotes in different deals, or the thread touches more than one open deal |

## How to choose

1. Read the brief (subject, body, ids you are given).
2. Search `{{CRM}}`: company or companies, contacts by email or phone, related open deals (name, stage in `{{DEAL_STAGES}}`, quotes mentioned).
3. Associate **all** that fit. Don't leave an email linked only to company and contact if there is an open deal for that offer.
4. If there is no clear open deal, associate company and contact, and don't invent a deal.
5. Old closed-lost deals: only if the brief mentions them or the thread is explicitly about that deal.

## Confirmations

If `{{AUTO_LOG_PERMISSION}}` says the owner already authorised logging the engagements the coordinator requests, don't ask for an OK each time. Create them directly.
For a different high-impact create or update (deleting, changing a stage, creating a deal), do ask for confirmation.

## Don't

- Invent tax ids, emails or deals.
- Complete future tasks unless asked.
- Associate partially "to go faster" when the context already names several records.
