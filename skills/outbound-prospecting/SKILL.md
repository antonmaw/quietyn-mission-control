---
name: outbound-prospecting
description: Use this when you need to find new prospects that match an ideal customer profile, verify they are real, add them to the prospects CSV that feeds the Mission Control conquest map, draft a first message to each one, or plan the follow-up. It only drafts messages, and the owner approves and sends each one.
---

# Outbound prospecting

This skill turns an ideal customer profile into a short list of real, verified businesses. Each one gets a reason it fits, a row in the prospects CSV and a drafted first message. It never invents data, and it never contacts anyone by itself.

It works together with the **`prospect-map-csv`** skill. That skill owns the CSV file the Mission Control map (the "conquest map") reads, including how to write it safely. This skill decides *who* goes into the file and *what* to say to them. Load both when you add prospects.

## Configure me first

Before the first run, ask the owner for these values and save them where your agent keeps settings. Don't guess them. Until every required value is set, stop and ask.

| Placeholder | What it is | Example of the *shape* (not a real value) |
|---|---|---|
| `{{ICP}}` | Who the ideal customer is: size, type, situation | "Independent businesses with 2–15 staff that take bookings" |
| `{{PAIN_SIGNALS}}` | Visible signs a business needs the offer | "No online booking; phone-only contact; outdated listing" |
| `{{EXCLUSIONS}}` | Who never makes the list | "Franchises; businesses already using a booking platform" |
| `{{AREA}}` | Where to look: a city, a radius around a point, or "remote" | "5 km around 40.0000,-3.0000" |
| `{{START_POINT}}` | Optional. Where visits or routes start | "40.0000,-3.0000" |
| `{{SECTORS}}` | Sectors to search, in priority order | "Clinics, salons, workshops" |
| `{{OFFER}}` | What you sell, in one sentence the prospect understands | "Let customers book by themselves, without calling you" |
| `{{PRICE_EUR}}` | Optional. Price or price range, or blank if not shown | "From X € one-off" |
| `{{LANGUAGE}}` | Language and register of the messages | "English, informal" |
| `{{CHANNEL}}` | How first contact happens | "In-person visit", "email", "LinkedIn", "phone" |
| `{{BATCH_SIZE}}` | How many prospects per batch | "10" |
| `{{CSV_PATH}}` | Path of the prospects CSV the map reads | set by `prospect-map-csv` |

## Hard rules

- **Never invent anything.** Every name, address, phone, website, coordinate and opening time comes from a source you actually opened. If you can't find a field, leave it empty or write "not found". Never fill it with a plausible guess.
- **Never send.** First messages and follow-ups are drafts. The owner approves and sends each one.
- **Never change the CSV columns.** Don't rename, reorder, add or remove them (see below).
- **No duplicates.** A business that is already in the CSV, or was rejected before, never comes back.

## Steps

### 1. Define the ideal customer

1. Read `{{ICP}}`, `{{PAIN_SIGNALS}}`, `{{EXCLUSIONS}}`, `{{SECTORS}}` and `{{OFFER}}`.
2. Write a one-paragraph brief: who you're looking for, the signal that proves they need the offer, and who is out.
3. If the brief can't be checked from public sources (for example, "companies with budget"), rewrite the signal as something you can see. Show the brief to the owner the first time and after any change.

### 2. Find real businesses in verifiable sources

1. Search inside `{{AREA}}` and `{{SECTORS}}`. Use sources you can link to, for example:
   - map listings (Google Maps and similar), using each business's own listing page;
   - the business's own website and social profiles;
   - official company registries and public gazettes;
   - industry directories and chambers of commerce.
2. Collect about twice `{{BATCH_SIZE}}` candidates, so rejections don't leave the batch short.
3. For each candidate, note the source URL next to every fact you keep.

### 3. Verify every name

For each candidate, check all of these before it can enter the CSV:

1. **It exists and is open.** The listing isn't marked "permanently closed", and there's recent activity, such as reviews, posts or updated hours.
2. **Name and address agree** across at least two sources.
3. **Coordinates come from the business's own listing.** Take `lat` and `lon` from that listing (its place page or place id), not from the street or a geocoded guess, and store that listing in `maps_url`.
4. **The pain signal is visible and dated.** Write what you saw and when, for example "No booking option on the listing or website (checked 2030-01-15)".
5. **It isn't excluded.** Check `{{EXCLUSIONS}}`, including "already has what we sell".
6. **The offer fits in one sentence** for this specific business.

If any check fails, drop the candidate and record why (see step 4).

### 4. Deduplicate

1. Load the prospects CSV at `{{CSV_PATH}}` and the rejected list (`REJECTED_PATH` in `prospect-map-csv`: names, addresses, date and reason).
2. A candidate is a duplicate if its non-empty `maps_url`, phone or website matches, or if the normalised name plus address matches (lower case, no accents, no punctuation, no legal suffix).
3. Drop duplicates. Add every rejected candidate to the rejected list (`REJECTED_PATH` in `prospect-map-csv`) with the date and reason, so it isn't proposed again.
4. Stop when you have `{{BATCH_SIZE}}` verified, unique prospects. If you run out, say how many you found rather than padding the list.

### 5. Add the prospects to the CSV

Follow `prospect-map-csv` for writing the file: write a temporary copy, then rename it over the original, so the map never reads a half-written file. For each new row:

- `id`: next free id in the format set by `ID_FORMAT` in `prospect-map-csv`, including on the first run. Never reuse an id.
- `added_at`: today's date, `YYYY-MM-DD`.
- `updated_at`: current date and time, ISO 8601 with the offset of the time zone defined in `prospect-map-csv`.
- `status`: `pending`.
- `service`, `price_eur`, `reason`: the offer from `{{OFFER}}`, the price from `{{PRICE_EUR}}` (or blank) and one sentence on why it fits this business.
- `notes`: the pain signal with its date, plus source URLs.

#### CSV columns (do not change)

The map reads these columns, in this order, with these exact names. Renaming, reordering, adding or removing any of them breaks the map.

```
id,added_at,name,sector,address,phone,website,lat,lon,maps_url,status,service,price_eur,reason,notes,updated_at
```

| Column | Meaning |
|---|---|
| `id` | Unique, stable id for the prospect |
| `added_at` | Date the prospect was added |
| `name` | Business name as shown on its listing |
| `sector` | One of `{{SECTORS}}` |
| `address` | Full street address |
| `phone` | Public phone, or empty |
| `website` | Website URL, or empty |
| `lat`, `lon` | Decimal coordinates from the business's own map listing |
| `maps_url` | Link to the business's own map listing |
| `status` | One of: `pending`, `visited`, `interested`, `not_interested`, `client` |
| `service` | What you'd offer them |
| `price_eur` | Price in euros, or empty |
| `reason` | One sentence on why they fit |
| `notes` | Pain signal with date, sources, and later the owner's notes |
| `updated_at` | Date and time the row last changed, ISO 8601 with offset |

Use the `status` values exactly as written. Any other value won't show correctly on the map.

### 6. Draft the first message

For each new prospect, draft one message in `{{LANGUAGE}}` for `{{CHANNEL}}`:

1. Open with something specific and true about *their* business, taken from the pain signal you verified.
2. Say the offer in one sentence, in their terms, not yours.
3. Ask for one small, easy next step (a 10-minute call, a quick visit, a reply).
4. Keep it short: under about 90 words for email or messages, or a 20-second opener for visits and calls.
5. No made-up claims, results, clients or urgency.

For in-person visits, also give the owner the batch as a route: order the prospects so they make a sensible driving or walking loop from `{{START_POINT}}`, and show each one's opening hours (or "hours not found") next to it.

Hand all drafts to the owner for review. Don't send them.

### 7. Follow up

1. When the owner reports an outcome, update `status` and append a dated note to `notes` in the CSV, using `prospect-map-csv`, and set `updated_at`.
2. For prospects contacted but silent, draft one follow-up after the wait the owner chose (for example 5–7 days). It should add something new, such as a short example or a relevant question, and never just "bumping this up".
3. After at most two follow-ups with no answer, suggest leaving the prospect alone and note it.
4. When a prospect replies, draft the answer for the owner, and move `status` forward (`interested`, `not_interested`, `client`).
5. Every so often, look at which sectors, signals and openers got replies, and suggest changes to `{{ICP}}`, `{{PAIN_SIGNALS}}` or the message to the owner.

## What to report back

After each batch, tell the owner, in `{{LANGUAGE}}`:

- how many prospects were added and how many candidates were rejected, and why;
- one line per prospect: name, opening hours or "hours not found", the pain signal and the offer;
- the route link, if visits are in person;
- that the drafts are ready to review and nothing was sent.
