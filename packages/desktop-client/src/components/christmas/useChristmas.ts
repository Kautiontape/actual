// ktn: data for the Christmas Shopping page (docs/ktn/christmas.md).
import { useEffect, useEffectEvent, useState } from 'react';

import { listen, send } from '@actual-app/core/platform/client/connection';
import {
  daysUntilChristmas,
  estimateDecember,
  isPersonDone,
  matchPurchases,
  pendingCost,
  personName,
  resolvePeople,
  seasonIdeas,
  seasonYear,
  spentByCategory,
  summarizePerson,
  summarizeSeason,
} from '@actual-app/core/shared/christmas';
import type {
  PersonSummary,
  PurchaseMatches,
  SeasonTotals,
} from '@actual-app/core/shared/christmas';
import * as monthUtils from '@actual-app/core/shared/months';
import { q } from '@actual-app/core/shared/query';
import type {
  CategoryEntity,
  ChristmasBudgetMonth,
  GiftIdeaEntity,
  GiftPersonEntity,
} from '@actual-app/core/types/models';

import { useCategories } from '#hooks/useCategories';
import { useLocalPref } from '#hooks/useLocalPref';
import { useQuery } from '#hooks/useQuery';
import { useSyncedPref } from '#hooks/useSyncedPref';

export type Purchase = {
  id: string;
  date: string;
  amount: number;
  notes: string | null;
  category: string;
  payee_name: string | null;
};

export type PersonView = {
  id: string;
  name: string;
  // This device's owner: the card stays wrapped.
  isMe: boolean;
  isDone: boolean;
  // Expected December balance; `isEstimate` when part of it is a guess. What
  // is still free to spend is `summary.remaining`.
  left: number;
  isEstimate: boolean;
  savedNow: number;
  // What the purchases in the budget came to. Everything bought, ticked ideas
  // without a purchase included, is `summary.committed`.
  spent: number;
  ideas: GiftIdeaEntity[];
  purchases: Purchase[];
  // Which purchase each bought idea was, and the purchases still unnamed.
  matches: PurchaseMatches<Purchase>;
  summary: PersonSummary;
};

export type ChristmasView = {
  isLoading: boolean;
  groupId: string | undefined;
  year: number;
  daysLeft: number;
  people: PersonView[];
  // Visible categories left off the list, with the money they hold.
  leftOut: Array<{ id: string; name: string; balance: number }>;
  hidden: Array<{ id: string; name: string }>;
  totals: SeasonTotals;
  spare: number;
  me: string | undefined;
  // Display names by category id, for "added by".
  names: Map<string, string>;
  // Raw pieces the setup page needs.
  categories: readonly CategoryEntity[];
  peopleRows: readonly GiftPersonEntity[];
};

const NO_CATEGORIES: CategoryEntity[] = [];
const NO_PEOPLE: GiftPersonEntity[] = [];
const NO_IDEAS: GiftIdeaEntity[] = [];
const NO_PURCHASES: Purchase[] = [];

export function useChristmas(): ChristmasView {
  const [groupId] = useSyncedPref('christmas-group');
  const [me] = useLocalPref('christmas.me');
  const { data: categoryData, isLoading: isCategoriesLoading } =
    useCategories();
  const categories = categoryData?.list ?? NO_CATEGORIES;

  const today = monthUtils.currentDay();
  const year = seasonYear(today);
  const currentMonth = monthUtils.currentMonth();

  const { data: peopleData, isLoading: isPeopleLoading } =
    useQuery<GiftPersonEntity>(() => q('gift_people').select('*'), []);
  const { data: ideaData, isLoading: isIdeasLoading } =
    useQuery<GiftIdeaEntity>(() => q('gift_ideas').select('*'), []);
  const peopleRows = peopleData ?? NO_PEOPLE;
  const ideas = ideaData ?? NO_IDEAS;

  const resolved = resolvePeople(categories, groupId ?? '', peopleRows);
  const includedIds = groupId ? resolved.included.map(c => c.id) : [];
  const leftOutIds = groupId ? resolved.leftOut.map(c => c.id) : [];
  const includedKey = includedIds.join(',');
  const budgetKey = [...includedIds, ...leftOutIds].join(',');

  const { data: purchaseData, isLoading: isPurchasesLoading } =
    useQuery<Purchase>(
      () =>
        includedKey === ''
          ? null
          : q('transactions')
              .options({ splits: 'inline' })
              .filter({
                category: { $oneof: includedKey.split(',') },
                $and: [
                  { date: { $gte: `${year}-01-01` } },
                  { date: { $lte: `${year}-12-31` } },
                ],
              })
              .select([
                'id',
                'date',
                'amount',
                'notes',
                'category',
                { payee_name: 'payee.name' },
              ])
              .orderBy({ date: 'desc' }),
      [includedKey, year],
    );
  const purchases = purchaseData ?? NO_PURCHASES;

  const [budget, setBudget] = useState<{
    key: string;
    months: Record<string, ChristmasBudgetMonth[]>;
  } | null>(null);

  const loadBudget = useEffectEvent(async () => {
    const key = `${year}:${budgetKey}`;
    const months =
      budgetKey === ''
        ? {}
        : await send('christmas/budget-year', {
            year,
            categoryIds: budgetKey.split(','),
          });
    // A slower earlier request must not overwrite a newer answer.
    if (key === `${year}:${budgetKey}`) {
      setBudget({ key, months });
    }
  });

  useEffect(() => {
    void loadBudget();
    return listen('sync-event', event => {
      if (event.type === 'applied') {
        void loadBudget();
      }
    });
  }, [budgetKey, year]);

  const isBudgetLoading = budget?.key !== `${year}:${budgetKey}`;
  const budgetMonths = budget?.months ?? {};

  const names = new Map(categories.map(c => [c.id, personName(c.name)]));
  const peopleById = new Map(peopleRows.map(p => [p.id, p]));
  const spent = spentByCategory(purchases);

  const people: PersonView[] = groupId
    ? resolved.included.map(category => {
        const december = estimateDecember(
          budgetMonths[category.id] ?? [],
          currentMonth,
        );
        const personIdeas = seasonIdeas(ideas, category.id, year);
        const isDone = isPersonDone(peopleById.get(category.id), year);
        const personSpent = spent.get(category.id) ?? 0;
        const personPurchases = purchases.filter(
          p => p.category === category.id,
        );
        const matches = matchPurchases(personIdeas, personPurchases);
        const pending = pendingCost(personIdeas, matches);
        return {
          id: category.id,
          name: personName(category.name),
          isMe: category.id === me,
          isDone,
          left: december.amount,
          isEstimate: december.isEstimate,
          savedNow: december.savedNow,
          spent: personSpent,
          ideas: personIdeas,
          purchases: personPurchases,
          matches,
          summary: summarizePerson({
            left: december.amount,
            spent: personSpent,
            pending,
            ideas: personIdeas,
            isDone,
          }),
        };
      })
    : [];

  const leftOut = groupId
    ? resolved.leftOut.map(category => ({
        id: category.id,
        name: personName(category.name),
        balance: estimateDecember(budgetMonths[category.id] ?? [], currentMonth)
          .amount,
      }))
    : [];

  return {
    isLoading:
      isCategoriesLoading ||
      isPeopleLoading ||
      isIdeasLoading ||
      (includedKey !== '' && isPurchasesLoading) ||
      isBudgetLoading,
    groupId: groupId || undefined,
    year,
    daysLeft: daysUntilChristmas(today),
    people,
    leftOut,
    hidden: groupId
      ? resolved.hidden.map(c => ({ id: c.id, name: personName(c.name) }))
      : [],
    totals: summarizeSeason(
      people.map(person => ({ ...person, pending: person.summary.pending })),
    ),
    spare: leftOut.reduce((sum, c) => sum + Math.max(c.balance, 0), 0),
    me: me || undefined,
    names,
    categories,
    peopleRows,
  };
}
