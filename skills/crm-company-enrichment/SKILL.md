---
name: crm-company-enrichment
description: Use this when enriching or completing a company record in a CRM such as HubSpot (address, tax id, phone, city, lifecycle or customer type, sector, and the custom fields your CRM requires).
---

# CRM company enrichment

## Configure me first

| Placeholder | What it is |
|---|---|
| `{{CRM}}` | The CRM you use, for example HubSpot |
| `{{CRM_AGENT}}` | Who performs creates and updates in the CRM (a person or an agent). The coordinator only writes the brief |
| `{{REQUIRED_FIELDS}}` | Fields that must never be left empty on a company record |
| `{{CUSTOMER_TYPE_RULES}}` | How to set the customer or lifecycle type, for example "existing or past customer" versus "prospect, not a customer" |
| `{{SECTOR_RULES}}` | How to set the sector from the company's activity |
| `{{ESTIMATION_RULE}}` | Whether a required field may be filled with a marked estimate when there is no evidence, and how |
| `{{TRUSTED_SOURCES}}` | Public sources to check, for example official registries, the company's website, map listings |

## When

A company's data is missing or must be completed in `{{CRM}}`: address, tax id, phone, city, customer type, sector, and any field in `{{REQUIRED_FIELDS}}`.

## Who

`{{CRM_AGENT}}` performs creates and updates. The coordinator only writes the brief.

## Data to fill in

- Address, tax id, phone, city.
- **Customer type:** apply `{{CUSTOMER_TYPE_RULES}}`. For example, if the company comes from a customer list or there are signs it was a customer at some point, mark it as a customer; a new record with no relationship is a prospect.
- **Sector:** apply `{{SECTOR_RULES}}` from what is known about the company's activity.
- **Required fields (`{{REQUIRED_FIELDS}}`):** never empty. With evidence, use the real value. Without evidence, follow `{{ESTIMATION_RULE}}`: either leave it for the owner, or use the best estimate based on activity and size, marked as an estimate in the note.

## Rules

- Check public sources (`{{TRUSTED_SOURCES}}`) when data is missing. Never invent a tax id, phone or address.
- Create a **note** on the record with what changed, the sources, and what is an estimate.
- Don't touch unrelated deals or tasks unless the owner asks.
- Before calling the record complete, check that every field in `{{REQUIRED_FIELDS}}` has a value.
