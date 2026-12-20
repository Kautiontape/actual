// ktn: pure helpers for the Christmas Shopping page (docs/ktn/christmas.md).
// Amounts are integer cents throughout.
import type {
  ChristmasBudgetMonth,
  GiftIdeaEntity,
  GiftPersonEntity,
} from '#types/models';

// "🎅 Brit's Mom Christmas" -> "Brit's Mom". Drops a leading emoji (anything
// before the first letter or digit), a trailing "(hidden)" marker and a
// trailing "Christmas".
export function personName(categoryName: string): string {
  const name = categoryName
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .replace(/\s*\(hidden\)\s*$/i, '')
    .replace(/\s+christmas\s*$/i, '')
    .trim();
  return name || categoryName.trim();
}

// The season is the calendar year of the given day ('YYYY-MM-DD').
export function seasonYear(today: string): number {
  return Number(today.slice(0, 4));
}

// Whole days from `today` to 25 December of the same year. Negative once
// Christmas has passed.
export function daysUntilChristmas(today: string): number {
  const [year, month, day] = today.split('-').map(Number);
  const from = Date.UTC(year, month - 1, day);
  const christmas = Date.UTC(year, 11, 25);
  return Math.round((christmas - from) / 86_400_000);
}

export type DecemberEstimate = {
  // What the category is expected to hold in December.
  amount: number;
  // True when part of `amount` is a guess for months not budgeted yet.
  isEstimate: boolean;
  // What the category holds in the current month.
  savedNow: number;
};

// December's balance, estimated until it is real. `months` is January to
// December of the season year, in order; each balance already carries earlier
// months forward (including anything budgeted ahead). Every month from the
// current one on that has nothing budgeted is assumed to get the most recent
// monthly amount. With nothing to assume, December's own balance is exact.
export function estimateDecember(
  months: ChristmasBudgetMonth[],
  currentMonth: string,
): DecemberEstimate {
  if (months.length === 0) {
    return { amount: 0, isEstimate: false, savedNow: 0 };
  }

  const december = months[months.length - 1];
  const current = months.find(m => m.month === currentMonth);
  if (!current) {
    // The season is not the current year, so there is nothing left to guess.
    return {
      amount: december.balance,
      isEstimate: false,
      savedNow: december.balance,
    };
  }

  let monthly = 0;
  let unbudgetedMonths = 0;
  for (const m of months) {
    if (m.month <= currentMonth && m.budgeted > 0) {
      monthly = m.budgeted;
    }
    if (m.month >= currentMonth && m.budgeted === 0) {
      unbudgetedMonths++;
    }
  }

  const stillToCome = monthly * unbudgetedMonths;
  if (stillToCome === 0) {
    return {
      amount: december.balance,
      isEstimate: false,
      savedNow: current.balance,
    };
  }

  return {
    // An estimate to the cent would look more certain than it is.
    amount: Math.round((december.balance + stillToCome) / 100) * 100,
    isEstimate: true,
    savedNow: current.balance,
  };
}

type CategoryLike = {
  id: string;
  group: string;
  hidden?: boolean;
};

export type ResolvedPeople<T> = {
  // People to shop for.
  included: T[];
  // Visible categories that were left out; their money counts as spare.
  leftOut: T[];
  // Hidden categories: nobody is shopping for them this year.
  hidden: T[];
};

// Decide which categories are people on the list. By default that is every
// visible category in the Christmas group. A `gift_people` row can leave one
// out (included = 0) or pull one in from another group (included = 1). A
// hidden category is never on the list.
export function resolvePeople<T extends CategoryLike>(
  categories: readonly T[],
  groupId: string,
  people: readonly GiftPersonEntity[],
): ResolvedPeople<T> {
  const stateById = new Map(people.map(p => [p.id, p.included]));
  const result: ResolvedPeople<T> = { included: [], leftOut: [], hidden: [] };

  for (const category of categories) {
    const state = stateById.get(category.id) ?? null;
    const isInGroup = category.group === groupId;
    if (!isInGroup && state !== 1) {
      continue;
    }
    if (category.hidden) {
      result.hidden.push(category);
    } else if (state === 0) {
      result.leftOut.push(category);
    } else {
      result.included.push(category);
    }
  }

  return result;
}

export function isPersonDone(
  person: GiftPersonEntity | undefined,
  year: number,
): boolean {
  return person?.done_year === year;
}

// The ideas that belong on a person's card this season: everything not bought
// yet (ideas carry over from year to year) plus what was bought this season.
// Unbought ideas come first, then oldest first.
export function seasonIdeas(
  ideas: readonly GiftIdeaEntity[],
  categoryId: string,
  year: number,
): GiftIdeaEntity[] {
  return ideas
    .filter(
      idea =>
        idea.category === categoryId &&
        (idea.bought_year == null || idea.bought_year === year),
    )
    .sort((a, b) => {
      const aBought = a.bought_year == null ? 0 : 1;
      const bBought = b.bought_year == null ? 0 : 1;
      if (aBought !== bBought) {
        return aBought - bBought;
      }
      return (a.created_at ?? '').localeCompare(b.created_at ?? '');
    });
}

// What was spent per category: the net of its transactions, as a positive
// number for money out. Refunds reduce it.
export function spentByCategory(
  transactions: ReadonlyArray<{ category?: string | null; amount: number }>,
): Map<string, number> {
  const spent = new Map<string, number>();
  for (const transaction of transactions) {
    if (!transaction.category) {
      continue;
    }
    spent.set(
      transaction.category,
      (spent.get(transaction.category) ?? 0) - transaction.amount,
    );
  }
  return spent;
}

export type PersonStatus = 'done' | 'started' | 'ideas' | 'nothing';

export type PersonSummary = {
  // left + spent: what this person's gifts are budgeted at for the season.
  budget: number;
  // Ideas ticked as bought whose purchase is not in the budget yet, at the
  // cost on the idea (see `pendingCost`).
  pending: number;
  // spent + pending: everything bought, whether or not the budget has it yet.
  committed: number;
  // left - pending: what is still free to spend.
  remaining: number;
  // Sum of the estimates of ideas not bought yet.
  planned: number;
  // What would be left after buying every remaining idea.
  afterPlanned: number;
  ideaCount: number;
  boughtCount: number;
  status: PersonStatus;
};

export function summarizePerson({
  left,
  spent,
  pending,
  ideas,
  isDone,
}: {
  // The category's expected December balance.
  left: number;
  // What this season's purchases in the budget came to.
  spent: number;
  pending: number;
  // This person's ideas for the season (see `seasonIdeas`).
  ideas: readonly GiftIdeaEntity[];
  isDone: boolean;
}): PersonSummary {
  const unbought = ideas.filter(idea => idea.bought_year == null);
  const boughtCount = ideas.length - unbought.length;
  const planned = unbought.reduce((sum, idea) => sum + (idea.amount ?? 0), 0);
  const remaining = left - pending;

  let status: PersonStatus = 'nothing';
  if (isDone) {
    status = 'done';
  } else if (spent > 0 || boughtCount > 0) {
    status = 'started';
  } else if (ideas.length > 0) {
    status = 'ideas';
  }

  return {
    budget: left + spent,
    pending,
    committed: spent + pending,
    remaining,
    planned,
    afterPlanned: remaining - planned,
    ideaCount: ideas.length,
    boughtCount,
    status,
  };
}

export type SeasonTotals = {
  peopleCount: number;
  doneCount: number;
  // What is still free to spend: pending purchases are already taken off.
  left: number;
  // Everything bought, pending purchases included.
  spent: number;
  // The part of `spent` the budget has not seen yet.
  pending: number;
  // True when any person's `left` is an estimate.
  isEstimate: boolean;
};

export function summarizeSeason(
  people: ReadonlyArray<{
    left: number;
    spent: number;
    pending: number;
    isEstimate: boolean;
    isDone: boolean;
  }>,
): SeasonTotals {
  const pending = people.reduce((sum, p) => sum + p.pending, 0);
  return {
    peopleCount: people.length,
    doneCount: people.filter(p => p.isDone).length,
    left: people.reduce((sum, p) => sum + p.left, 0) - pending,
    spent: people.reduce((sum, p) => sum + p.spent, 0) + pending,
    pending,
    isEstimate: people.some(p => p.isEstimate),
  };
}

export type PurchaseLike = { id: string; amount: number };

export type PurchaseMatch<P> = {
  purchase: P;
  // Other ideas are matched to the same purchase (one order, several gifts),
  // so the purchase's amount is not this idea's cost.
  isShared: boolean;
};

export type PurchaseMatches<P> = {
  // By idea id: the purchase a bought idea is matched to.
  byIdea: Map<string, PurchaseMatch<P>>;
  // By purchase id: the ideas matched to it, in card order.
  byPurchase: Map<string, GiftIdeaEntity[]>;
  // Purchases no idea is matched to, in their original order.
  unmatched: P[];
};

// Pair one person's ideas with that person's purchases of the season. An idea
// is matched while it is bought and its `transaction_id` is one of these
// purchases; a link to a transaction that was deleted, moved to another
// category or dated outside the season simply stops counting.
export function matchPurchases<P extends PurchaseLike>(
  ideas: readonly GiftIdeaEntity[],
  purchases: readonly P[],
): PurchaseMatches<P> {
  const purchasesById = new Map(purchases.map(p => [p.id, p]));
  const byPurchase = new Map<string, GiftIdeaEntity[]>();

  for (const idea of ideas) {
    if (idea.bought_year == null || !idea.transaction_id) {
      continue;
    }
    if (!purchasesById.has(idea.transaction_id)) {
      continue;
    }
    const matched = byPurchase.get(idea.transaction_id) ?? [];
    matched.push(idea);
    byPurchase.set(idea.transaction_id, matched);
  }

  const byIdea = new Map<string, PurchaseMatch<P>>();
  for (const [purchaseId, matched] of byPurchase) {
    const purchase = purchasesById.get(purchaseId);
    if (!purchase) {
      continue;
    }
    for (const idea of matched) {
      byIdea.set(idea.id, { purchase, isShared: matched.length > 1 });
    }
  }

  return {
    byIdea,
    byPurchase,
    unmatched: purchases.filter(p => !byPurchase.has(p.id)),
  };
}

// What an idea costs, in cents: for an idea with a purchase to itself, what
// the purchase came to; otherwise the typed cost of a bought idea, falling
// back to the estimate.
export function ideaCost(
  idea: GiftIdeaEntity,
  match: PurchaseMatch<PurchaseLike> | undefined,
): number | null {
  if (match && !match.isShared) {
    return -match.purchase.amount;
  }
  if (idea.bought_year != null) {
    return idea.paid ?? idea.amount;
  }
  return idea.amount;
}

// What the ideas ticked as bought come to while no purchase in the budget
// stands for them: the typed cost of each, falling back to its estimate. It
// counts as spent until the purchase arrives and is matched. A ticked idea
// with no cost on it adds nothing.
export function pendingCost(
  ideas: readonly GiftIdeaEntity[],
  matches: { byIdea: ReadonlyMap<string, unknown> },
): number {
  let pending = 0;
  for (const idea of ideas) {
    if (idea.bought_year == null || matches.byIdea.has(idea.id)) {
      continue;
    }
    pending += Math.max(0, ideaCost(idea, undefined) ?? 0);
  }
  return pending;
}

// Tidy a typed link for storage. A bare domain ("etsy.com/listing/1") gets
// https:// so it opens; anything else is kept as typed.
export function normalizeUrl(input: string | null | undefined): string | null {
  const url = (input ?? '').trim();
  if (!url) {
    return null;
  }
  if (/^https?:\/\//i.test(url)) {
    return url;
  }
  if (!/\s/.test(url) && /^[^/]+\.[^/.\s]{2,}(\/|$)/.test(url)) {
    return 'https://' + url;
  }
  return url;
}

// The site name to show for a link ("etsy.com"), or null when the stored text
// is not an http(s) address and must not be rendered as a link.
export function linkHost(url: string | null | undefined): string | null {
  if (!url || !/^https?:\/\//i.test(url)) {
    return null;
  }
  try {
    return new URL(url).hostname.replace(/^www\./, '') || null;
  } catch {
    return null;
  }
}
