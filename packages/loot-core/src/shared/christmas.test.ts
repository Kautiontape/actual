import type {
  ChristmasBudgetMonth,
  GiftIdeaEntity,
  GiftPersonEntity,
} from '#types/models';

import {
  daysUntilChristmas,
  estimateDecember,
  ideaCost,
  isPersonDone,
  linkHost,
  matchPurchases,
  normalizeUrl,
  pendingCost,
  personName,
  resolvePeople,
  seasonIdeas,
  seasonYear,
  spentByCategory,
  summarizePerson,
  summarizeSeason,
} from './christmas';

function idea(fields: Partial<GiftIdeaEntity>): GiftIdeaEntity {
  return {
    id: 'i',
    category: 'cat',
    title: 'Thing',
    url: null,
    note: null,
    amount: null,
    bought_year: null,
    paid: null,
    transaction_id: null,
    added_by: null,
    created_at: null,
    ...fields,
  };
}

// Twelve months of a year. `budgeted` lists the monthly amounts from January;
// months past the end of the list are unbudgeted. Balances carry forward.
function year(budgeted: number[], start = 0): ChristmasBudgetMonth[] {
  let balance = start;
  return Array.from({ length: 12 }, (_, i) => {
    const amount = budgeted[i] ?? 0;
    balance += amount;
    return {
      month: `2026-${String(i + 1).padStart(2, '0')}`,
      budgeted: amount,
      balance,
    };
  });
}

describe('personName', () => {
  it('drops the emoji and the trailing Christmas', () => {
    expect(personName("🎅 Brit's Mom Christmas")).toBe("Brit's Mom");
    expect(personName('☃️ Sylvie Christmas')).toBe('Sylvie');
    expect(personName('🎅 Mark & Lyndsay Christmas')).toBe('Mark & Lyndsay');
  });

  it('drops a hidden marker', () => {
    expect(personName('🎅 Lily Christmas (hidden)')).toBe('Lily');
    expect(personName('🎅 Arianna, Tyler & Margot (hidden)')).toBe(
      'Arianna, Tyler & Margot',
    );
  });

  it('keeps Christmas when it is not at the end', () => {
    expect(personName('Christmas Party')).toBe('Christmas Party');
    expect(personName('🎅 Additional Christmas')).toBe('Additional');
  });

  it('falls back to the original when nothing would be left', () => {
    expect(personName('🎅')).toBe('🎅');
  });
});

describe('season dates', () => {
  it('uses the calendar year as the season', () => {
    expect(seasonYear('2026-12-09')).toBe(2026);
    expect(seasonYear('2027-01-01')).toBe(2027);
  });

  it('counts days to 25 December', () => {
    expect(daysUntilChristmas('2026-12-09')).toBe(16);
    expect(daysUntilChristmas('2026-12-25')).toBe(0);
    expect(daysUntilChristmas('2026-12-27')).toBe(-2);
    expect(daysUntilChristmas('2026-01-01')).toBe(358);
  });
});

describe('estimateDecember', () => {
  it('is exact once every remaining month is budgeted', () => {
    const months = year(Array(12).fill(2500));
    expect(estimateDecember(months, '2026-12')).toEqual({
      amount: 30000,
      isEstimate: false,
      savedNow: 30000,
    });
    // Budgeted ahead: still exact, even in August.
    expect(estimateDecember(months, '2026-08')).toEqual({
      amount: 30000,
      isEstimate: false,
      savedNow: 20000,
    });
  });

  it('fills unbudgeted months with the latest monthly amount', () => {
    // Britney in August 2026: $196.06 saved, $25.99 a month, Sep-Dec open.
    const months = year([1413, 2599, 2599, 2599, 2599, 2599, 2599, 2599]);
    const august = months[7];
    expect(august.balance).toBe(19606);
    expect(estimateDecember(months, '2026-08')).toEqual({
      amount: 30000,
      isEstimate: true,
      savedNow: 19606,
    });
  });

  it('estimates the current month too when it is not budgeted yet', () => {
    const months = year([1000, 1000, 1000]);
    // April not budgeted: 9 open months at $10 on top of $30.
    expect(estimateDecember(months, '2026-04')).toEqual({
      amount: 12000,
      isEstimate: true,
      savedNow: 3000,
    });
  });

  it('uses the most recent amount, not an earlier one', () => {
    const months = year([2000, 3000]);
    expect(estimateDecember(months, '2026-02').amount).toBe(35000);
  });

  it('ignores a later amount when estimating from an earlier month', () => {
    const months = year([1000, 0, 0, 5000]);
    // From February: Feb and Mar and May-Dec are open (10 months) at $10,
    // on top of December's real $60.
    expect(estimateDecember(months, '2026-02').amount).toBe(16000);
  });

  it('adds nothing for a category that was never funded', () => {
    expect(estimateDecember(year([]), '2026-06')).toEqual({
      amount: 0,
      isEstimate: false,
      savedNow: 0,
    });
  });

  it('does not treat money moved out as the monthly amount', () => {
    const months = year([1000, -500]);
    expect(estimateDecember(months, '2026-03').amount).toBe(10500);
  });

  it('is exact for a season that is not the current year', () => {
    const months = year([1000, 1000]);
    expect(estimateDecember(months, '2027-03')).toEqual({
      amount: 2000,
      isEstimate: false,
      savedNow: 2000,
    });
  });

  it('handles no data', () => {
    expect(estimateDecember([], '2026-06')).toEqual({
      amount: 0,
      isEstimate: false,
      savedNow: 0,
    });
  });
});

describe('resolvePeople', () => {
  const categories = [
    { id: 'deb', group: 'xmas', hidden: false },
    { id: 'lily', group: 'xmas', hidden: true },
    { id: 'additional', group: 'xmas', hidden: false },
    { id: 'sylvie', group: 'sylvie', hidden: false },
    { id: 'groceries', group: 'food', hidden: false },
  ];

  function ids(list: Array<{ id: string }>) {
    return list.map(c => c.id);
  }

  it('defaults to the visible categories of the group', () => {
    const result = resolvePeople(categories, 'xmas', []);
    expect(ids(result.included)).toEqual(['deb', 'additional']);
    expect(ids(result.hidden)).toEqual(['lily']);
    expect(ids(result.leftOut)).toEqual([]);
  });

  it('leaves out and pulls in by row', () => {
    const people: GiftPersonEntity[] = [
      { id: 'additional', included: 0, done_year: null },
      { id: 'sylvie', included: 1, done_year: null },
    ];
    const result = resolvePeople(categories, 'xmas', people);
    expect(ids(result.included)).toEqual(['deb', 'sylvie']);
    expect(ids(result.leftOut)).toEqual(['additional']);
  });

  it('never lists a hidden category, even when pulled in', () => {
    const hiddenSylvie = categories.map(c =>
      c.id === 'sylvie' ? { ...c, hidden: true } : c,
    );
    const people: GiftPersonEntity[] = [
      { id: 'sylvie', included: 1, done_year: null },
    ];
    const result = resolvePeople(hiddenSylvie, 'xmas', people);
    expect(ids(result.included)).toEqual(['deb', 'additional']);
    expect(ids(result.hidden)).toEqual(['lily', 'sylvie']);
  });

  it('ignores a left-out row for a category outside the group', () => {
    const people: GiftPersonEntity[] = [
      { id: 'groceries', included: 0, done_year: null },
    ];
    const result = resolvePeople(categories, 'xmas', people);
    expect(ids(result.leftOut)).toEqual([]);
  });

  it('treats a row with no decision as the default', () => {
    const people: GiftPersonEntity[] = [
      { id: 'deb', included: null, done_year: 2026 },
    ];
    expect(ids(resolvePeople(categories, 'xmas', people).included)).toEqual([
      'deb',
      'additional',
    ]);
  });
});

describe('isPersonDone', () => {
  it('is done only for the season it was marked in', () => {
    const person: GiftPersonEntity = {
      id: 'deb',
      included: null,
      done_year: 2026,
    };
    expect(isPersonDone(person, 2026)).toBe(true);
    expect(isPersonDone(person, 2027)).toBe(false);
    expect(isPersonDone(undefined, 2026)).toBe(false);
  });
});

describe('seasonIdeas', () => {
  it("keeps unbought ideas and this season's purchases, unbought first", () => {
    const ideas = [
      idea({ id: 'old', bought_year: 2025 }),
      idea({ id: 'bought', bought_year: 2026, created_at: '2026-01-01' }),
      idea({ id: 'later', created_at: '2026-11-02' }),
      idea({ id: 'earlier', created_at: '2026-03-01' }),
      idea({ id: 'other', category: 'someone-else' }),
    ];
    expect(seasonIdeas(ideas, 'cat', 2026).map(i => i.id)).toEqual([
      'earlier',
      'later',
      'bought',
    ]);
  });
});

describe('spentByCategory', () => {
  it('nets spending per category, counting refunds', () => {
    const spent = spentByCategory([
      { category: 'deb', amount: -3074 },
      { category: 'deb', amount: -1000 },
      { category: 'deb', amount: 500 },
      { category: 'tony', amount: -5690 },
      { category: null, amount: -100 },
    ]);
    expect(spent.get('deb')).toBe(3574);
    expect(spent.get('tony')).toBe(5690);
    expect(spent.size).toBe(2);
  });
});

describe('summarizePerson', () => {
  it('derives budget, plan and counts', () => {
    const summary = summarizePerson({
      left: 4926,
      spent: 3074,
      pending: 0,
      isDone: false,
      ideas: [
        idea({ id: 'a', amount: 1800 }),
        idea({ id: 'b', amount: 2500 }),
        idea({ id: 'c', amount: null }),
        idea({ id: 'd', bought_year: 2026, amount: 3000 }),
      ],
    });
    expect(summary).toEqual({
      budget: 8000,
      pending: 0,
      committed: 3074,
      remaining: 4926,
      planned: 4300,
      afterPlanned: 626,
      ideaCount: 4,
      boughtCount: 1,
      status: 'started',
    });
  });

  it('counts a pending purchase as spent without changing the budget', () => {
    const summary = summarizePerson({
      left: 6644,
      spent: 3356,
      pending: 4698,
      isDone: true,
      ideas: [
        idea({ id: 'a', bought_year: 2026, transaction_id: 't1' }),
        idea({ id: 'b', bought_year: 2026, paid: 4698 }),
        idea({ id: 'c', amount: 2500 }),
      ],
    });
    expect(summary).toMatchObject({
      budget: 10000,
      pending: 4698,
      committed: 8054,
      remaining: 1946,
      planned: 2500,
      afterPlanned: -554,
    });
  });

  it('derives the status', () => {
    const base = {
      left: 1000,
      spent: 0,
      pending: 0,
      ideas: [],
      isDone: false,
    };
    expect(summarizePerson(base).status).toBe('nothing');
    expect(summarizePerson({ ...base, ideas: [idea({})] }).status).toBe(
      'ideas',
    );
    expect(summarizePerson({ ...base, spent: 1 }).status).toBe('started');
    expect(
      summarizePerson({ ...base, ideas: [idea({ bought_year: 2026 })] }).status,
    ).toBe('started');
    expect(summarizePerson({ ...base, isDone: true }).status).toBe('done');
  });
});

describe('summarizeSeason', () => {
  it('adds people up and flags any estimate', () => {
    expect(
      summarizeSeason([
        { left: 100, spent: 50, pending: 30, isEstimate: false, isDone: true },
        { left: 300, spent: 0, pending: 0, isEstimate: true, isDone: false },
      ]),
    ).toEqual({
      peopleCount: 2,
      doneCount: 1,
      left: 370,
      spent: 80,
      pending: 30,
      isEstimate: true,
    });
  });
});

describe('matchPurchases', () => {
  const amazon = { id: 't-amazon', amount: -4500 };
  const etsy = { id: 't-etsy', amount: -1800 };
  const target = { id: 't-target', amount: -999 };

  it('pairs a bought idea with its purchase and leaves the rest unmatched', () => {
    const ornaments = idea({
      id: 'ornaments',
      bought_year: 2026,
      transaction_id: 't-etsy',
    });
    const mug = idea({ id: 'mug' });

    const matches = matchPurchases([ornaments, mug], [amazon, etsy, target]);

    expect(matches.byIdea.get('ornaments')).toEqual({
      purchase: etsy,
      isShared: false,
    });
    expect(matches.byIdea.has('mug')).toBe(false);
    expect(matches.byPurchase.get('t-etsy')).toEqual([ornaments]);
    expect(matches.unmatched).toEqual([amazon, target]);
  });

  it('marks ideas that share one purchase', () => {
    const mouse = idea({
      id: 'mouse',
      bought_year: 2026,
      transaction_id: 't-amazon',
    });
    const pad = idea({
      id: 'pad',
      bought_year: 2026,
      transaction_id: 't-amazon',
    });

    const matches = matchPurchases([mouse, pad], [amazon]);

    expect(matches.byIdea.get('mouse')?.isShared).toBe(true);
    expect(matches.byIdea.get('pad')?.isShared).toBe(true);
    expect(matches.byPurchase.get('t-amazon')).toEqual([mouse, pad]);
    expect(matches.unmatched).toEqual([]);
  });

  it('ignores a link to a purchase that is no longer on the card', () => {
    const gone = idea({
      id: 'gone',
      bought_year: 2026,
      transaction_id: 't-deleted',
    });

    const matches = matchPurchases([gone], [amazon]);

    expect(matches.byIdea.size).toBe(0);
    expect(matches.unmatched).toEqual([amazon]);
  });

  it('ignores a link left on an idea that is not bought', () => {
    const unticked = idea({ id: 'unticked', transaction_id: 't-amazon' });

    const matches = matchPurchases([unticked], [amazon]);

    expect(matches.byIdea.size).toBe(0);
    expect(matches.unmatched).toEqual([amazon]);
  });
});

describe('ideaCost', () => {
  const purchase = { id: 't', amount: -2199 };

  it('is what the purchase came to when the idea has it to itself', () => {
    const bought = idea({ amount: 2500, paid: 2500, bought_year: 2026 });
    expect(ideaCost(bought, { purchase, isShared: false })).toBe(2199);
  });

  it('is the typed cost, then the estimate, when the purchase is shared', () => {
    const typed = idea({ amount: 2500, paid: 2000, bought_year: 2026 });
    const untyped = idea({ amount: 2500, bought_year: 2026 });
    expect(ideaCost(typed, { purchase, isShared: true })).toBe(2000);
    expect(ideaCost(untyped, { purchase, isShared: true })).toBe(2500);
  });

  it('is the typed cost of a bought idea with no purchase', () => {
    expect(
      ideaCost(
        idea({ amount: 2500, paid: 2000, bought_year: 2026 }),
        undefined,
      ),
    ).toBe(2000);
  });

  it('is the estimate of an idea that is not bought, or nothing', () => {
    expect(ideaCost(idea({ amount: 2500, paid: 2000 }), undefined)).toBe(2500);
    expect(ideaCost(idea({}), undefined)).toBeNull();
  });
});

describe('pendingCost', () => {
  const purchases = [{ id: 't1', amount: -3356 }];

  it('adds up bought ideas that have no purchase in the budget', () => {
    const ideas = [
      idea({ id: 'a', bought_year: 2026, transaction_id: 't1', paid: 3000 }),
      idea({ id: 'b', bought_year: 2026, paid: 4698, amount: 4500 }),
      idea({ id: 'c', bought_year: 2026, amount: 1200 }),
      idea({ id: 'd', bought_year: 2026 }),
      idea({ id: 'e', amount: 9900 }),
    ];
    expect(pendingCost(ideas, matchPurchases(ideas, purchases))).toBe(5898);
  });

  it('counts an idea again once its purchase is gone from the card', () => {
    const ideas = [
      idea({ id: 'a', bought_year: 2026, transaction_id: 'gone', paid: 3000 }),
    ];
    expect(pendingCost(ideas, matchPurchases(ideas, purchases))).toBe(3000);
  });

  it('is nothing when every bought idea is matched', () => {
    const ideas = [
      idea({ id: 'a', bought_year: 2026, transaction_id: 't1', paid: 3000 }),
      idea({ id: 'b', bought_year: 2026, transaction_id: 't1', paid: 500 }),
    ];
    expect(pendingCost(ideas, matchPurchases(ideas, purchases))).toBe(0);
  });
});

describe('links', () => {
  it('adds https to a bare domain', () => {
    expect(normalizeUrl('etsy.com/listing/1')).toBe(
      'https://etsy.com/listing/1',
    );
    expect(normalizeUrl(' www.amazon.com ')).toBe('https://www.amazon.com');
  });

  it('keeps full addresses and plain text as typed', () => {
    expect(normalizeUrl('http://example.com/a')).toBe('http://example.com/a');
    expect(normalizeUrl('the shop on Main St.')).toBe('the shop on Main St.');
    expect(normalizeUrl('  ')).toBe(null);
    expect(normalizeUrl(null)).toBe(null);
  });

  it('names the site for http(s) links only', () => {
    expect(linkHost('https://www.etsy.com/listing/1')).toBe('etsy.com');
    expect(linkHost('data:text/html,hello')).toBe(null);
    expect(linkHost('ftp://example.com/file')).toBe(null);
    expect(linkHost('the shop on Main St.')).toBe(null);
    expect(linkHost(null)).toBe(null);
  });
});
