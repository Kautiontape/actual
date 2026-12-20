# Christmas Shopping page

**Commit:** `ktn: christmas` (this file rides in it; revert the commit to drop the feature)
**What:** A page at `/christmas` driven by one category group, where each
category is a person to buy gifts for. It shows a countdown, who is still to
shop for, and per person the money left, what was spent this year, a shared
list of gift ideas (name, link, estimated or paid cost, bought tick) and the
year's purchases from that category. People can be marked done, left out, or
pulled in from another group at `/christmas/setup`. A device can be told which
person its owner is; that card stays "wrapped" until the owner chooses to peek, and wraps again
when it is closed.

"Left" is the category's December balance. Before December is fully budgeted,
every unbudgeted month from the current one on is assumed to get the most
recent monthly amount, and the figure is shown as "about". A person's budget is
left + spent this calendar year.

A bought idea can be matched to the purchase it was
(`gift_ideas.transaction_id`); an idea with a purchase to itself shows what the
purchase came to, and purchases no idea is matched to are listed separately.
A purchase can be turned into an idea in one step; the transaction's note is
offered as its name.
A match to a transaction that is later deleted, recategorized or re-dated out
of the season stops counting on its own.

An idea ticked as bought with no purchase matched to it is "pending": it
counts as spent at the cost on the idea (typed cost, else the estimate) and
comes off the money left, on the person's row, the page totals and the order
of the list. The category's budget figure is unchanged, and the row's bar
draws the pending part lighter. A ticked idea with no cost counts for nothing.

Ideas and per-person state live in two synced tables, `gift_ideas` and
`gift_people`, added by one additive SQL migration. The Christmas group is the
synced pref `christmas-group`; "which one is you" is the local pref
`christmas.me` and never syncs.
**Surface:** new — `packages/loot-core/migrations/1796840100000_christmas.sql`,
`packages/loot-core/src/shared/christmas.ts` (+ test),
`packages/loot-core/src/server/christmas/app.ts` (+ test),
`packages/loot-core/src/types/models/christmas.ts`,
`packages/desktop-client/src/components/christmas/*`,
`packages/desktop-client/src/components/sidebar/redesign/ChristmasNav.tsx`.
Upstream files touched: AQL schema entries in
`loot-core/src/server/aql/schema/index.ts`, `Db*` types in
`server/db/types/index.ts`, `server/main.ts`, `types/handlers.ts`,
`types/models/index.ts`, `types/prefs.ts` (one synced key, one local key);
routes in `FinancesApp.tsx` (desktop routes and the mobile nav route block),
sidebar entries in `sidebar/PrimaryButtons.tsx` and
`sidebar/redesign/PrimaryNav.tsx`, and a tab in `mobile/MobileNavTabs.tsx` (in November and December it is
moved into the always-visible row, and Accounts into the drawer).
**Conflict history:** None yet. Expect the same registration points as Saved
Queries to be the friction (`FinancesApp.tsx`, the AQL schema, `main.ts`,
`handlers.ts`). After a sync, diff the migration list: a fork migration must
stay additive and keep a present-day id.
**Known gaps:** Matching an idea to its purchase is done by hand (tick the idea
and pick the purchase, or "Add to ideas" on a purchase); nothing is guessed
from payee or amount. So when the purchase for a pending idea
reaches the budget it is counted twice until the two are matched; the open
card says so while a pending idea and an unnamed purchase are both on it. When several ideas share one purchase, each keeps its
own typed cost. Envelope budgets only. The banner uses fixed colors (`festive.ts`)
because it is drawn the same in every theme; everything else uses theme tokens.
**Upstream potential:** No — a household-specific page; stays fork-only.
