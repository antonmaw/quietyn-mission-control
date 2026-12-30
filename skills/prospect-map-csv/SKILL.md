---
name: prospect-map-csv
description: Use this when you need to create, read, validate or safely update the prospects CSV that feeds the Mission Control map (the "conquest map"), or when another skill such as outbound-prospecting needs to add prospects or change a prospect's status or notes.
---

# Prospect map CSV

This skill owns the **prospects CSV**: the single file the Mission Control map (the "conquest map") reads to place prospects on the map and colour them by status. It defines the file's columns, the allowed values, who may write which column, and how to write the file safely so the map never reads a half-written file.

It pairs with **`outbound-prospecting`**. That skill decides *who* goes into the file and *what* to say to them. This skill decides *how* the file is created, checked and written. Load both when you add prospects.

## Configure me first

Ask the owner for these values before the first run. Don't guess them.

| Placeholder | What it is |
|---|---|
| `{{CSV_PATH}}` | Path of the prospects CSV the map reads |
| `{{REJECTED_PATH}}` | Path of the rejected-candidates list kept next to the CSV (names, addresses, date, reason) |
| `{{BACKUP_DIR}}` | Folder where backups of the CSV are kept before each write |
| `{{TIMEZONE}}` | Time zone used in `updated_at`, for example `Europe/Madrid` or `UTC` |
| `{{ID_FORMAT}}` | Format of new ids, for example `P0001`, `P0002`… |
| `{{PROSPECTING_AGENT}}` | Who finds and adds prospects (a person or an agent running `outbound-prospecting`) |
| `{{OFFER_AGENT}}` | Optional. Who fills `service`, `price_eur` and `reason` when they are left empty |
| `{{OWNER}}` | The person who reports visit or contact outcomes and whose notes go in `notes` |
| `{{CURRENCY}}` | Currency of `price_eur`. The column name stays `price_eur`; if you use another currency, say which one in your own notes |

Until `{{CSV_PATH}}` is set, stop and ask.

## The file

- UTF-8, comma-separated, one header row, one row per business, no duplicates.
- **Never change the column names or their order.** The map depends on them.

```
id,added_at,name,sector,address,phone,website,lat,lon,maps_url,status,service,price_eur,reason,notes,updated_at
```

### Columns and who fills them

| Column | Who fills it | Rule |
|---|---|---|
| `id` | `{{PROSPECTING_AGENT}}` | Next free id in `{{ID_FORMAT}}`. Stable and unique; never reused |
| `added_at` | `{{PROSPECTING_AGENT}}` | Date the prospect was added, `YYYY-MM-DD` |
| `name`, `sector`, `address`, `phone`, `website` | `{{PROSPECTING_AGENT}}` | From a real source. If not found, leave empty |
| `lat`, `lon` | `{{PROSPECTING_AGENT}}` | Decimal coordinates from the business's own map listing |
| `maps_url` | `{{PROSPECTING_AGENT}}` | Link to the business's own map listing, not to the street. If there is no reliable listing, use a map search for "name, address" and say so in `notes`. Never invent a place id |
| `status` | `{{PROSPECTING_AGENT}}`, from what `{{OWNER}}` reports | One of: `pending`, `visited`, `interested`, `not_interested`, `client`. New rows start as `pending` |
| `service`, `price_eur`, `reason` | `{{PROSPECTING_AGENT}}`, or `{{OFFER_AGENT}}` if used | What you'd offer, the price (or empty) and one sentence on why the business fits |
| `notes` | `{{PROSPECTING_AGENT}}` | Pain signal with its date, source URLs, and later what `{{OWNER}}` reports after a visit or contact |
| `updated_at` | Whoever changes the row | ISO 8601 date and time with the offset of `{{TIMEZONE}}` |

Use the `status` values exactly as written, with an underscore in `not_interested`. Any other value won't show correctly on the map.

To show the legal name on its own line of the card, write `name` as `Name (Legal name)`.

### Files beside the CSV

The map has two views of this file, a street map and a territory map. The street map can also use:

- `pitch.json`, optional: what to say to each prospect, by `id`. Write it with the same safe-write steps. The format is in the "Pitch notes" section of `docs/MAPS.md`.
- `visits.json`: written only by the map. Don't edit it.

When the CSV is `data/prospects.csv`, `{{OWNER}}` can press "Mark visit" on a card. The map then writes `status` and `updated_at` itself, so **always read the CSV again right before you write it**, and never write a copy you read earlier. A `visited` status you didn't write is a visit to ask `{{OWNER}}` about.

## Create the file (first run)

1. If `{{CSV_PATH}}` doesn't exist, create it with only the header row above.
2. Validate it (see "Validate") before anything else writes to it.
3. Point the map at `{{CSV_PATH}}` if it isn't already.

## Safe writes (every change)

1. Copy the current CSV to `{{BACKUP_DIR}}` with a timestamp in the name.
2. Read the CSV, apply the change in memory, and run the validation below on the result.
3. Write the result to a temporary file in the same folder as the CSV (for example `prospects.csv.tmp`).
4. Rename the temporary file over the CSV in one step (an atomic rename on the same filesystem). Never write straight into the CSV.
5. Read the CSV back and check the change is there and the validation still passes. If not, restore the backup and report it.

## Validate

After every write, check:

- the header is exactly the 16 columns above, in that order;
- every `id` is unique and matches `{{ID_FORMAT}}`;
- no duplicate businesses (same non-empty `maps_url`, phone or website, or same normalised name plus address: lower case, no accents, no punctuation, no legal suffix);
- every `status` is one of the five allowed values;
- `lat` and `lon` are numbers within range, or empty;
- every row has the same number of fields as the header.

Report any failure instead of fixing it silently.

## Add new prospects (a batch)

1. Take the verified prospects from `outbound-prospecting`.
2. Skip any business already in the CSV or in `{{REJECTED_PATH}}`. Rejected candidates go only to `{{REJECTED_PATH}}`, with the date and reason, never into the CSV.
3. Add the new rows with `lat`, `lon` and `maps_url` filled and `status` = `pending`.
4. If `service`, `price_eur` or `reason` are empty and you use `{{OFFER_AGENT}}`, ask it for them, passing `id`, `name`, `sector` and `website`. Write its answer with a safe write.
5. Write with the safe-write procedure and validate.

## Update a prospect after contact

When `{{OWNER}}` reports how a visit or contact went:

1. Update `status` and `notes` for that business, and set `updated_at`.
2. Keep earlier notes: append the new note with its date instead of overwriting.
3. Write with the safe-write procedure and validate.

Updating the CSV never means contacting the business, and never changes anything in a CRM.

## Read

When the map, the owner or another skill asks for prospects, read the CSV without modifying it. Filter by `status`, `sector` or date as asked, and say how many rows match.
